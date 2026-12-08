import express from "express";
import Expense from "../models/Expense.js";
import InventoryLog from "../models/InventoryLog.js";

const router = express.Router();

// GET /api/expenses (Manual expenses + auto-synced Inventory Purchases)
router.get("/", async (req, res) => {
  try {
    const manualExpenses = await Expense.find().sort({ expenseDate: -1, createdAt: -1 });
    const purchaseLogs = await InventoryLog.find({
      type: "PURCHASE",
      totalValue: { $gt: 0 },
    })
      .sort({ createdAt: -1 })
      .limit(200);

    const mappedPurchases = purchaseLogs.map((log) => ({
      _id: `inv-${log._id}`,
      description: `${log.ingredientName} (${log.reference || "Stock Purchase"})`,
      category: "Purchases",
      amount: Math.round(log.totalValue || 0),
      paymentMode: "UPI",
      expenseDate: log.createdAt,
      isAutoSynced: true,
    }));

    const combined = [
      ...manualExpenses.map((e) => ({ ...e.toObject(), isAutoSynced: false })),
      ...mappedPurchases,
    ].sort((a, b) => new Date(b.expenseDate) - new Date(a.expenseDate));

    res.json(combined);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// POST /api/expenses
router.post("/", async (req, res) => {
  try {
    const created = await Expense.create(req.body);
    res.status(201).json({ ...created.toObject(), isAutoSynced: false });
  } catch (err) {
    res.status(400).json({ message: err.message });
  }
});

// PUT /api/expenses/:id
router.put("/:id", async (req, res) => {
  try {
    const updated = await Expense.findByIdAndUpdate(
      req.params.id,
      { $set: req.body },
      { new: true, runValidators: true }
    );
    if (!updated) return res.status(404).json({ message: "Expense not found" });
    res.json({ ...updated.toObject(), isAutoSynced: false });
  } catch (err) {
    res.status(400).json({ message: err.message });
  }
});

// DELETE /api/expenses/:id
router.delete("/:id", async (req, res) => {
  try {
    await Expense.findByIdAndDelete(req.params.id);
    res.json({ message: "Expense deleted." });
  } catch (err) {
    res.status(400).json({ message: err.message });
  }
});

export default router;