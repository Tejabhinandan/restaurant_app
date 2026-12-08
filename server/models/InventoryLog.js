import mongoose from "mongoose";

const inventoryLogSchema = new mongoose.Schema(
    {
        inventoryItemId: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "InventoryItem",
            required: true,
        },
        ingredientName: {type: String, required: true},
        unitType:{
            type: String,
            enum: ["WEIGHT", "VOLUMME", "COUNT"],
            required: true,
        },
        type:{
            type: String,
            enum: ["PURCHASE", "USAGE", "WASTAGE"],
            required: true,
        },
        qty: {
            type: Number,
            required: true
        },
        unitCost :{
            type: Number,
            default: 0
        },
        totalValue :{
            type: Number,
            default: 0
        },
        reference: {
            type: String,
            default: ""
        }
    },
    {
        timestamps: true
    }
)

export default mongoose.model("InventoryLog", inventoryLogSchema);