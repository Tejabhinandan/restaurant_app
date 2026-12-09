import mongoose from "mongoose";

const inventoryItemSchema = new mongoose.Schema(
    {
        name: {type:String, required: true, trim: true},
        category: {
            type: String,
            required:true,
            trim: true,
            default: "Dry Goods"
        },
        unitType: {
            type: String,
            required:true,
            enum: ["WEIGHT", "VOLUME", "COUNT"],
            default:"WEIGHT"
        },
        currentStock: {type: Number, required: true, min:0, default:0},
        minStock: {type:Number, required:true, min:0, default:0},
        costPerBaseUnit: {type: Number, default:0},
    },
    {timestamps:true}
);

export default mongoose.model("InventoryItem", inventoryItemSchema)