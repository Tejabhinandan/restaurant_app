import { useState, useEffect, useCallback } from "react";
import { InventoryContext } from "./InventoryContext";
import api from "@/api/axiosClient";

export function InventoryProvider({ children }) {
  const [inventoryItems, setInventoryItems] = useState([]);
  const [logs, setLogs] = useState([]);
  const [monthUsageValue, setMonthUsageValue] = useState(0);
  const [monthWastageValue, setMonthWastageValue] = useState(0);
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

  const fetchLogs = useCallback(async () => {
    try {
      const { data } = await api.get("/inventory/logs");
      setLogs(data.logs || []);
      setMonthUsageValue(data.monthUsageValue || 0);
      setMonthWastageValue(data.monthWastageValue || 0);
    } catch (err) {
      console.error("Failed to fetch inventory logs:", err);
    }
  }, []);

  useEffect(() => {
    fetchInventory();
    fetchLogs();
  }, [fetchInventory, fetchLogs]);

  const addInventoryItem = async (payload) => {
    const { data: created } = await api.post("/inventory", payload);
    setInventoryItems((prev) => [...prev, created].sort((a, b) => a.name.localeCompare(b.name)));
    fetchLogs();
    return created;
  };

  const adjustStock = async (id, deltaBaseUnits = 0, minStockBaseUnits, costPerBaseUnit, reference) => {
    const payload = { delta: deltaBaseUnits, reference };
    if (minStockBaseUnits !== undefined) payload.minStock = minStockBaseUnits;
    if (costPerBaseUnit !== undefined) payload.costPerBaseUnit = costPerBaseUnit;

    const { data: updated } = await api.patch(`/inventory/${id}/adjust`, payload);
    setInventoryItems((prev) => prev.map((item) => (item._id === id ? updated : item)));
    fetchLogs();
    return updated;
  };

  const logWastage = async (id, qtyBaseUnits, reason) => {
    const { data: updated } = await api.post(`/inventory/${id}/wastage`, {
      qty: qtyBaseUnits,
      reason,
    });
    setInventoryItems((prev) => prev.map((item) => (item._id === id ? updated : item)));
    fetchLogs();
    return updated;
  };

  const deleteInventoryItem = async (id) => {
    await api.delete(`/inventory/${id}`);
    setInventoryItems((prev) => prev.filter((item) => item._id !== id));
  };

  return (
    <InventoryContext.Provider
      value={{
        inventoryItems,
        logs,
        monthUsageValue,
        monthWastageValue,
        loading,
        fetchInventory,
        fetchLogs,
        addInventoryItem,
        adjustStock,
        logWastage,
        deleteInventoryItem,
      }}
    >
      {children}
    </InventoryContext.Provider>
  );
}