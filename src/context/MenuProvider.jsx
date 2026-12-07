import { useEffect, useState } from "react";
import { MenuContext } from "./MenuContext";
import api from "@/api/axiosClient";

export function MenuProvider({ children }) {
  const [menuItems, setMenuItems] = useState([]);
  const [loading, setLoading] = useState(true)

  useEffect(()=>{
    
      const loadMenu = async ()=>{

    try {
      let { data } = await api.get("/menu")
      if(Array.isArray(data) && data?.length === 0){
        const {data: seededData } = await api.post("/menu/seed");
        data = seededData
      }
      setMenuItems(Array.isArray(data)? data :[])
    }catch(err){
      console.error("Failed to fetch menu: ",err)
    }finally {
      setLoading(false)
    }

  }
  
    loadMenu()
  },[])


  const addMenuItem = async (newItem) => {
    try {
      const { data: created } = await api.post("/menu", {
        ...newItem,
        price: Number(newItem?.price),
        taxRate: Number(newItem?.taxRate ?? 5),
        recipe: newItem?.recipe || [],
      });
      setMenuItems((prev) => [created, ...prev]);
      return created;
    } catch (err) {
      console.error("Failed to add menu item:", err.response?.data || err.message);
      throw err;
    }
  };

  const updateMenuItem = async (id, updatedFields) => {
    try {
      const { data: updated } = await api.put(`/menu/${id}`, {
        ...updatedFields,
        price: Number(updatedFields.price),
        taxRate: Number(updatedFields.taxRate ?? 5),
        recipe: updatedFields.recipe || [],
      });
      setMenuItems((prev) =>
        prev.map((item) => (item._id === id ? updated : item))
      );
      return updated;
    } catch (err) {
      console.error("Failed to update menu item:", err.response?.data || err.message);
      throw err;
    }
  };

  const toggleAvailability = async (id) => {
    try {
      const { data: updated } = await api.patch(`/menu/${id}/availability`);
      setMenuItems((prev) =>
        prev.map((item) => (item._id === id ? updated : item))
      );
    } catch (err) {
      console.error("Failed to toggle availability:", err.response?.data || err.message);
    }
  };

  const deleteMenuItem = async (id) => {
    try {
      await api.delete(`/menu/${id}`);
      setMenuItems((prev) => prev.filter((item) => item._id !== id));
    } catch (err) {
      console.error("Failed to delete menu item:", err.response?.data || err.message);
    }
  };
  const refreshMenu = async () => {
    try {
      const { data } = await api.get("/menu");
      setMenuItems(Array.isArray(data) ? data : []);
    } catch (err) {
      console.error("Failed to refresh menu:", err);
    }
  };

  const markDishesSoldOut = (soldOutIds = []) => {
    if (!soldOutIds.length) return;
    const idSet = new Set(soldOutIds.map(String));
    setMenuItems((prev) =>
      prev.map((item) =>
        idSet.has(String(item._id)) ? { ...item, isAvailable: false } : item
      )
    );
  };

  return (
    <MenuContext.Provider
      value={{
        menuItems,
        addMenuItem,
        loading,
        updateMenuItem,
        toggleAvailability,
        deleteMenuItem,
        refreshMenu,
        markDishesSoldOut
      }}
    >
      {children}
    </MenuContext.Provider>
  );
}