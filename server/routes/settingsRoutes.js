import express from "express";
import Settings from "../models/Settings.js";

const router = express.Router();

// GET /api/settings (Auto-creates default config on first load)
router.get("/", async (req, res) => {
  try {
    const config = await Settings.findByIdAndUpdate(
      "restaurant_config",
      { $setOnInsert: { _id: "restaurant_config" } },
      { new: true, upsert: true, setDefaultsOnInsert: true }
    );
    res.json(config);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// PUT /api/settings
router.put("/", async (req, res) => {
  try {
    const updated = await Settings.findByIdAndUpdate(
      "restaurant_config",
      { $set: req.body },
      { new: true, upsert: true, runValidators: true }
    );
    res.json({
      ...updated.toObject(),
      message: "Restaurant settings saved.",
    });
  } catch (err) {
    res.status(400).json({ message: err.message });
  }
});

export default router;