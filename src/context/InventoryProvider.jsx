import { useState, useEffect, useMemo, useCallback } from "react";
import { InventoryContext } from "./InventoryContext";
import api from "@/api/axiosClient";

export function InventoryProvider({ children }) {
  const [inventoryItems, setInventoryItems] = useState([]);
  const [loading, setLoading] = useState(true);

  const fetchInventory = useCallback(async () => {
    try {
      const { data } = await api.get("/inventory");
      setInventoryItems(Array.isArray(data) ? data : []);
    } catch (err) {
      console.error("Failed to fetch inventory:", err);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchInventory();
  }, [fetchInventory]);

  const addInventoryItem = async (newItem) => {
    try {
      const { data: created } = await api.post("/inventory", newItem);
      setInventoryItems((prev) => [...prev, created]);
      return created;
    } catch (err) {
      console.error("Failed to add inventory item:", err.response?.data || err.message);
      throw err;
    }
  };

  const adjustStock = async (id, deltaBaseUnits = 0, minStockBaseUnits) => {
    try {

        const payload = {delta: deltaBaseUnits}
        if(minStockBaseUnits !==undefined){
            payload.minStock = minStockBaseUnits
        }
      const { data: updated } = await api.patch(`/inventory/${id}/adjust`, payload);
      setInventoryItems((prev) =>
        prev.map((item) => (item._id === id ? updated : item))
      );
      return updated;
    } catch (err) {
      console.error("Failed to adjust stock:", err.response?.data || err.message);
      throw err;
    }
  };

  const deleteInventoryItem = async (id) => {
    try {
      await api.delete(`/inventory/${id}`);
      setInventoryItems((prev) => prev.filter((item) => item._id !== id));
    } catch (err) {
      console.error("Failed to delete inventory item:", err.response?.data || err.message);
      throw err;
    }
  };

  // Live low-stock list (powers Inventory badges + Header notification bell)
  const lowStockItems = useMemo(
    () => inventoryItems.filter((item) => item.currentStock <= item.minStock),
    [inventoryItems]
  );

  return (
    <InventoryContext.Provider
      value={{
        inventoryItems,
        lowStockItems,
        loading,
        fetchInventory,
        addInventoryItem,
        adjustStock,
        deleteInventoryItem,
      }}
    >
      {children}
    </InventoryContext.Provider>
  );
}