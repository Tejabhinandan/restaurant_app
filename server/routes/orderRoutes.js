import express from "express";
import Order from "../models/Order.js";
import MenuItems from "../models/MenuItems.js";
import InventoryItem from "../models/InventoryItem.js";
import Counter from "../models/Counter.js";

const router = express.Router();

const getNextOrderId = async () => {
  const orderCount = await Order.countDocuments();

  if (orderCount === 0) {
    // Database has 0 orders -> reset counter back to 1000 so next order is #RP-1001
    await Counter.findByIdAndUpdate(
      "orderId",
      { $set: { seq: 1000 } },
      { upsert: true }
    );
  } else {
    // Ensure counter exists starting at 1000 if not already present
    await Counter.updateOne(
      { _id: "orderId" },
      { $setOnInsert: { seq: 1000 } },
      { upsert: true }
    );
  }

  const counter = await Counter.findByIdAndUpdate(
    "orderId",
    { $inc: { seq: 1 } },
    { new: true }
  );

  return `#RP-${counter.seq}`;
};

const formatLineItems = (items = []) =>
  items.map((item) => ({
    menuItemId: item._id?.length === 24 ? item._id : item.menuItemId || undefined,
    name: item.name,
    price: item.price,
    qty: item.qty,
    taxRate: item.taxRate || 5,
  }));

router.get("/",async (req,res) => {
    try{
        const orders = await Order.find().sort({ createdAt: -1 });
        res.json(orders)
    }catch(err){
        res.status(500).json({message: err.message})
    }
})

router.post("/", async (req, res) => {
  try {
    const nextId = await getNextOrderId();
    const orderPayload = {
      ...req.body,
      id: nextId,
      lineItems: formatLineItems(req.body.lineItems),
    };

    const created = await Order.create(orderPayload);

    const lowStockAlerts = [];
    const soldOutDishes = [];

    if (created.status === "Completed") {
      const depletedInventoryIds = new Set();

      for (const line of created.lineItems) {
        if (!line.menuItemId) continue;

        const menuDoc = await MenuItems.findById(line.menuItemId);
        if (!menuDoc?.recipe?.length) continue;

        for (const ing of menuDoc.recipe) {
          const totalUsed = ing.qtyRequired * line.qty;
          const invItem = await InventoryItem.findById(ing.inventoryItemId);
          if (!invItem) continue;

          invItem.currentStock = Math.max(0, invItem.currentStock - totalUsed);
          await invItem.save();

          if (invItem.currentStock <= invItem.minStock) {
            lowStockAlerts.push({
              id: invItem._id,
              name: invItem.name,
              currentStock: invItem.currentStock,
              minStock: invItem.minStock,
              unitType: invItem.unitType,
            });
          }

          if (invItem.currentStock === 0) {
            depletedInventoryIds.add(String(invItem._id));
          }
        }
      }

      // Check all menu items using any depleted ingredient and mark them Sold Out
      if (depletedInventoryIds.size > 0) {
        const affectedDishes = await MenuItems.find({
          "recipe.inventoryItemId": { $in: Array.from(depletedInventoryIds) },
          isAvailable: true,
        });

        for (const dish of affectedDishes) {
          dish.isAvailable = false;
          await dish.save();
          soldOutDishes.push({ _id: dish._id, name: dish.name });
        }
      }
    }

    res.status(201).json({
      order: created,
      lowStockAlerts,
      soldOutDishes,
    });
  } catch (err) {
    res.status(400).json({ message: err.message });
  }
});

router.patch("/:id/status", async (req, res) => {
  try {
    const orderId = decodeURIComponent(req.params.id);
    const updated = await Order.findOneAndUpdate(
      { id: orderId },
      { status: req.body.status },
      { new: true }
    );
    if (!updated) return res.status(404).json({ message: "Order not found" });
    res.json(updated);
  } catch (err) {
    res.status(400).json({ message: err.message });
  }
});



export default router;