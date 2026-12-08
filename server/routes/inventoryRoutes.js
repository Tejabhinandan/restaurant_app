import express from "express";
import InventoryItem from "../models/InventoryItem.js";
import InventoryLog from "../models/InventoryLog.js";
import MenuItems from "../models/MenuItems.js";

const router = express.Router();

// GET /api/inventory
router.get("/", async (req, res) => {
  try {
    const items = await InventoryItem.find().sort({ name: 1 });
    res.json(items);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// GET /api/inventory/logs (Purchases, Usage, Wastage + Month KPIs)
router.get("/logs", async (req, res) => {
  try {
    const logs = await InventoryLog.find().sort({ createdAt: -1 }).limit(300);

    const startOfMonth = new Date();
    startOfMonth.setDate(1);
    startOfMonth.setHours(0, 0, 0, 0);

    const monthLogs = await InventoryLog.find({
      createdAt: { $gte: startOfMonth },
    });

    const monthUsageValue = monthLogs
      .filter((l) => l.type === "USAGE")
      .reduce((sum, l) => sum + (l.totalValue || 0), 0);

    const monthWastageValue = monthLogs
      .filter((l) => l.type === "WASTAGE")
      .reduce((sum, l) => sum + (l.totalValue || 0), 0);

    res.json({ logs, monthUsageValue, monthWastageValue });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// POST /api/inventory (Create ingredient + initial purchase log if stock > 0)
router.post("/", async (req, res) => {
  try {
    const cleanName = (req.body.name || "").trim();
    if (!cleanName) {
      return res.status(400).json({ message: "Ingredient name is required." });
    }

    const escaped = cleanName.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    const existing = await InventoryItem.findOne({
      name: { $regex: new RegExp(`^${escaped}$`, "i") },
    });

    if (existing) {
      return res.status(409).json({
        message: `"${existing.name}" already exists in Inventory. Use Restock instead.`,
      });
    }

    const created = await InventoryItem.create({
      ...req.body,
      name: cleanName,
    });

    if (created.currentStock > 0) {
      await InventoryLog.create({
        inventoryItemId: created._id,
        ingredientName: created.name,
        unitType: created.unitType,
        type: "PURCHASE",
        qty: created.currentStock,
        unitCost: created.costPerBaseUnit || 0,
        totalValue: created.currentStock * (created.costPerBaseUnit || 0),
        reference: "Opening Stock",
      });
    }

    res.status(201).json(created);
  } catch (err) {
    res.status(400).json({ message: err.message });
  }
});

// PATCH /api/inventory/:id/adjust (Restock + update Min Limit + optional costPerBaseUnit)
router.patch("/:id/adjust", async (req, res) => {
  try {
    const { delta = 0, minStock, costPerBaseUnit, reference = "Restock Purchase" } = req.body;
    const existing = await InventoryItem.findById(req.params.id);
    if (!existing) return res.status(404).json({ message: "Inventory item not found" });

    const deltaNum = Number(delta) || 0;
    const nextCost =
      costPerBaseUnit !== undefined && !Number.isNaN(Number(costPerBaseUnit))
        ? Math.max(0, Number(costPerBaseUnit))
        : existing.costPerBaseUnit || 0;

    const updateFields = {
      currentStock: Math.max(0, existing.currentStock + deltaNum),
      costPerBaseUnit: nextCost,
    };

    if (minStock !== undefined && minStock !== null && !Number.isNaN(Number(minStock))) {
      updateFields.minStock = Math.max(0, Number(minStock));
    }

    const updated = await InventoryItem.findByIdAndUpdate(
      req.params.id,
      { $set: updateFields },
      { new: true }
    );

    if (deltaNum > 0) {
      await InventoryLog.create({
        inventoryItemId: updated._id,
        ingredientName: updated.name,
        unitType: updated.unitType,
        type: "PURCHASE",
        qty: deltaNum,
        unitCost: nextCost,
        totalValue: deltaNum * nextCost,
        reference,
      });
    }

    // Auto-restore sold-out dishes if all ingredients are back in stock
    if (updated.currentStock > 0) {
      const candidateDishes = await MenuItems.find({
        "recipe.inventoryItemId": updated._id,
        isAvailable: false,
      }).populate("recipe.inventoryItemId");

      for (const dish of candidateDishes) {
        const allInStock = dish.recipe.every(
          (r) => r.inventoryItemId && r.inventoryItemId.currentStock > 0
        );
        if (allInStock) {
          dish.isAvailable = true;
          await dish.save();
        }
      }
    }

    res.json(updated);
  } catch (err) {
    res.status(400).json({ message: err.message });
  }
});

// POST /api/inventory/:id/wastage (Deduct spoiled/wasted stock + log wastage)
router.post("/:id/wastage", async (req, res) => {
  try {
    const { qty, reason = "Kitchen Wastage" } = req.body;
    const wasteQty = Number(qty) || 0;
    if (wasteQty <= 0) {
      return res.status(400).json({ message: "Wastage quantity must be greater than 0." });
    }

    const existing = await InventoryItem.findById(req.params.id);
    if (!existing) return res.status(404).json({ message: "Inventory item not found" });

    const actualDeducted = Math.min(existing.currentStock, wasteQty);
    existing.currentStock = Math.max(0, existing.currentStock - wasteQty);
    await existing.save();

    await InventoryLog.create({
      inventoryItemId: existing._id,
      ingredientName: existing.name,
      unitType: existing.unitType,
      type: "WASTAGE",
      qty: actualDeducted,
      unitCost: existing.costPerBaseUnit || 0,
      totalValue: actualDeducted * (existing.costPerBaseUnit || 0),
      reference: reason,
    });

    if (existing.currentStock === 0) {
      await MenuItems.updateMany(
        { "recipe.inventoryItemId": existing._id },
        { $set: { isAvailable: false } }
      );
    }

    res.json(existing);
  } catch (err) {
    res.status(400).json({ message: err.message });
  }
});

// DELETE /api/inventory/:id
router.delete("/:id", async (req, res) => {
  try {
    await InventoryItem.findByIdAndDelete(req.params.id);
    res.json({ message: "Ingredient deleted." });
  } catch (err) {
    res.status(400).json({ message: err.message });
  }
});

export default router;