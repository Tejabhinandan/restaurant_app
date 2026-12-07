import { useState, useEffect, useMemo, useContext, useCallback } from "react";
import { AlertTriangle, XCircle, X } from "lucide-react";
import { OrderContext } from "./OrderContext";
import { InventoryContext } from "./InventoryContext";
import { MenuContext } from "./MenuContext";
import { formatStock } from "@/utils/unitFormat";
import api from "@/api/axiosClient";

const PENDING_STORAGE_KEY = "restaurant_pro_pending_orders";

const emptyCart = {
  existingOrderId: null,
  items: [],
  orderType: "Dine-in",
  selectedTable: "Table 01",
  customerName: "",
  discountType: "FLAT",
  discountValue: "",
};

export function OrderProvider({ children }) {
  const [completedOrders, setCompletedOrders] = useState([]);
  const [pendingOrders, setPendingOrders] = useState(() => {
    try {
      const saved = localStorage.getItem(PENDING_STORAGE_KEY);
      return saved ? JSON.parse(saved) : [];
    } catch {
      return [];
    }
  });
  const [activeCart, setActiveCart] = useState(emptyCart);
  const [loading, setLoading] = useState(true);
  const [toasts, setToasts] = useState([]);

  const inventoryCtx = useContext(InventoryContext);
  const menuCtx = useContext(MenuContext);

  const pushToast = useCallback((type, title, message) => {
    const id = `${Date.now()}-${Math.random()}`;
    setToasts((prev) => [...prev, { id, type, title, message }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 6000);
  }, []);

  // Fetch completed orders from DB
  useEffect(() => {
    const loadOrders = async () => {
      try {
        const { data } = await api.get("/orders");
        setCompletedOrders(Array.isArray(data) ? data : []);
      } catch (err) {
        console.error("Failed to fetch orders:", err);
      } finally {
        setLoading(false);
      }
    };
    loadOrders();
  }, []);

  // Sync pending orders to localStorage so open table tabs survive page refreshes
  useEffect(() => {
    try {
      localStorage.setItem(PENDING_STORAGE_KEY, JSON.stringify(pendingOrders));
    } catch (err) {
      console.error("Failed to save pending orders:", err);
    }
  }, [pendingOrders]);

  const orders = useMemo(
    () => [...pendingOrders, ...completedOrders],
    [pendingOrders, completedOrders]
  );

  // Handle inventory deduction side effects returned by POST /api/orders
  const handleOrderSideEffects = async (responsePayload) => {
    const { lowStockAlerts = [], soldOutDishes = [] } = responsePayload || {};

    if (inventoryCtx?.fetchInventory) {
      await inventoryCtx.fetchInventory();
    }

    if (soldOutDishes.length > 0 && menuCtx?.markDishesSoldOut) {
      menuCtx.markDishesSoldOut(soldOutDishes.map((d) => d._id));
      soldOutDishes.forEach((dish) => {
        pushToast(
          "soldout",
          "Dish Marked Sold Out",
          `${dish.name} is now Sold Out because a required ingredient reached 0.`
        );
      });
    }

    if (lowStockAlerts.length > 0) {
      lowStockAlerts.forEach((item) => {
        if (item.currentStock > 0) {
          pushToast(
            "lowstock",
            "Low Inventory Alert",
            `${item.name} is down to ${formatStock(item.currentStock, item.unitType)} (min: ${formatStock(item.minStock, item.unitType)}).`
          );
        }
      });
    }
  };

  const addOrder = async (newOrder) => {
    if (newOrder.status === "Pending") {
      setPendingOrders((prev) => [
        newOrder,
        ...prev.filter((o) => o.id !== newOrder.id),
      ]);
      return newOrder;
    }

    const { data } = await api.post("/orders", newOrder);
    const savedOrder = data.order || data;
    setCompletedOrders((prev) => [savedOrder, ...prev]);
    await handleOrderSideEffects(data);
    return savedOrder;
  };

  const updateOrder = async (id, updateFields) => {
    if (updateFields.status === "Pending") {
      setPendingOrders((prev) =>
        prev.map((order) =>
          order.id === id ? { ...order, ...updateFields } : order
        )
      );
      return;
    }

    const existingPending = pendingOrders.find((o) => o.id === id);
    const finalPayload = existingPending
      ? { ...existingPending, ...updateFields }
      : updateFields;

    const { data } = await api.post("/orders", finalPayload);
    const savedOrder = data.order || data;
    setPendingOrders((prev) => prev.filter((o) => o.id !== id));
    setCompletedOrders((prev) => [savedOrder, ...prev]);
    await handleOrderSideEffects(data);
    return savedOrder;
  };

  const updateOrderStatus = async (id, status) => {
    const isPendingTab = pendingOrders.some((o) => o.id === id);

    if (isPendingTab) {
      if (status === "Cancelled") {
        setPendingOrders((prev) => prev.filter((o) => o.id !== id));
      } else {
        setPendingOrders((prev) =>
          prev.map((order) =>
            order.id === id ? { ...order, status } : order
          )
        );
      }
      return;
    }

    const { data: updated } = await api.patch(
      `/orders/${encodeURIComponent(id)}/status`,
      { status }
    );
    setCompletedOrders((prev) =>
      prev.map((order) => (order.id === id ? updated : order))
    );
  };

  const loadOrderIntoCart = (order) => {
    const isTakeaway = order.table === "Takeaway";
    setActiveCart({
      existingOrderId: order.id,
      items: (order.lineItems || []).map((item) => ({
        ...item,
        _id: item._id || item.menuItemId,
      })),
      orderType: isTakeaway ? "Takeaway" : "Dine-in",
      selectedTable: isTakeaway ? "Table 01" : order.table || "Table 01",
      customerName:
        order.customer === "Walk-in customer" ? "" : order.customer || "",
      discountType: "FLAT",
      discountValue: order.discountAmount ? String(order.discountAmount) : "",
    });
  };

  const clearActiveCart = () => {
    setActiveCart(emptyCart);
  };

  return (
    <OrderContext.Provider
      value={{
        orders,
        addOrder,
        updateOrderStatus,
        activeCart,
        loading,
        updateOrder,
        loadOrderIntoCart,
        setActiveCart,
        clearActiveCart,
      }}
    >
      {children}

      {/* Live Low-Stock & Sold-Out Toast Stack */}
      {toasts.length > 0 && (
        <div className="fixed bottom-5 right-5 z-50 flex max-w-sm flex-col gap-2.5">
          {toasts.map((toast) => (
            <div
              key={toast.id}
              className={`flex items-start gap-3 rounded-2xl border p-4 shadow-2xl backdrop-blur-md ${
                toast.type === "soldout"
                  ? "border-rose-500/40 bg-[#1e1212]/95 text-rose-100"
                  : "border-amber-500/40 bg-[#1e1812]/95 text-amber-100"
              }`}
            >
              {toast.type === "soldout" ? (
                <XCircle className="mt-0.5 h-5 w-5 shrink-0 text-rose-400" />
              ) : (
                <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-amber-400" />
              )}
              <div className="flex-1 text-xs">
                <p className="font-bold">{toast.title}</p>
                <p className="mt-0.5 opacity-85">{toast.message}</p>
              </div>
              <button
                type="button"
                onClick={() =>
                  setToasts((prev) => prev.filter((t) => t.id !== toast.id))
                }
                className="text-stone-400 hover:text-white"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          ))}
        </div>
      )}
    </OrderContext.Provider>
  );
}