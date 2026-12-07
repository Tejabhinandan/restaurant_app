import express from "express";
import InventoryItem from "../models/InventoryItem.js";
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

// POST /api/inventory
router.post("/", async (req, res) => {
  try {
    const cleanName = (req.body.name || "").trim();
    if (!cleanName) {
      return res.status(400).json({ message: "Ingredient name is required." });
    }

    // Escape regex special characters & check case-insensitively
    const escaped = cleanName.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    const existing = await InventoryItem.findOne({
      name: { $regex: new RegExp(`^${escaped}$`, "i") },
    });

    if (existing) {
      return res.status(409).json({
        message: `"${existing.name}" already exists in Inventory. Use Restock to add more stock.`,
      });
    }

    const created = await InventoryItem.create({
      ...req.body,
      name: cleanName,
    });
    res.status(201).json(created);
  } catch (err) {
    res.status(400).json({ message: err.message });
  }
});

// PATCH /api/inventory/:id/adjust (Restock + and/or update Min Alert Limit)
router.patch("/:id/adjust", async (req, res) => {
  try {
    const { delta = 0, minStock } = req.body;

    const existing = await InventoryItem.findById(req.params.id);
    if (!existing) {
      return res.status(404).json({ message: "Inventory item not found" });
    }

    const nextStock = Math.max(0, existing.currentStock + (Number(delta) || 0));
    const updateFields = { currentStock: nextStock };

    if (minStock !== undefined && minStock !== null && !Number.isNaN(Number(minStock))) {
      updateFields.minStock = Math.max(0, Number(minStock));
    }

    const updated = await InventoryItem.findByIdAndUpdate(
      req.params.id,
      { $set: updateFields },
      { new: true }
    );

    // Auto-restore any sold-out dishes if all their ingredients are back in stock
    if (updated.currentStock > 0) {
      const candidateDishes = await MenuItems.find({
        "recipe.inventoryItemId": updated._id,
        isAvailable: false,
      }).populate("recipe.inventoryItemId");

      for (const dish of candidateDishes) {
        const allIngredientsInStock = dish.recipe.every(
          (r) => r.inventoryItemId && r.inventoryItemId.currentStock > 0
        );
        if (allIngredientsInStock) {
          dish.isAvailable = true;
          await dish.save();
        }
      }
    }

    res.json(updated);
  } catch (err) {
    console.error("Adjust inventory error:", err);
    res.status(400).json({ message: err.message });
  }
});
// DELETE /api/inventory/:id
router.delete("/:id", async (req, res) => {
  try {
    await InventoryItem.findByIdAndDelete(req.params.id);
    res.json({ message: "Deleted" });
  } catch (err) {
    res.status(400).json({ message: err.message });
  }
});

export default router;