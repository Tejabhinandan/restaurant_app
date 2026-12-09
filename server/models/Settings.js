import mongoose from "mongoose";

const settingsSchema = new mongoose.Schema(
  {
    _id: { type: String, default: "restaurant_config" },
    restaurantName: { type: String, default: "RestaurantPro", trim: true },
    branchName: { type: String, default: "Main Outlet", trim: true },
    ownerName: { type: String, default: "Admin", trim: true },
    phone: { type: String, default: "", trim: true },
    email: { type: String, default: "", trim: true },
    address: { type: String, default: "", trim: true },
    gstin: { type: String, default: "", trim: true },
    taxRate: { type: Number, default: 5, min: 0, max: 100 },
    isRestaurantOpen: { type: Boolean, default: true },
    shiftStartTime: { type: String, default: "10:00 AM" },
    receiptHeader: {
      type: String,
      default: "Welcome! Freshly prepared to order.",
      trim: true,
    },
    receiptFooter: {
      type: String,
      default: "Thank you for dining with us! Visit again.",
      trim: true,
    },
  },
  { timestamps: true }
);

export default mongoose.model("Settings", settingsSchema);