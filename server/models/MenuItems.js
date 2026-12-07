import mongoose from "mongoose";

const recipeIngredientSchema = new mongoose.Schema(
  {
    inventoryItemId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "InventoryItem",
      required: true,
    },
    name: { type: String, required: true },
    unitType: {
      type: String,
      enum: ["WEIGHT", "VOLUME", "COUNT"],
      default: "WEIGHT",
    },
    qtyRequired: { type: Number, required: true, min: 0 }, // always stored in base unit (g, ml, pcs)
  },
  { _id: false }
);

const menuItemSchema =new mongoose.Schema(
    {
        name:{
            type:String,
            required:true,
            trim:true,
        },
        category: {
            type:String,
            required:true,
            enum:["Starters", "Rolls", "Mains", "Breads", "Beverages", "Desserts"]
        },
        price:{
            type: Number,
            required:true,
            min:0
        },
        taxRate:{
            type:Number,
            default:5
        },
        isVeg:{
            type:Boolean,
            default:true
        },
        isAvailable :{
            type: Boolean,
            default:true,
        },
        recipe: {type: [recipeIngredientSchema],default: []}
    },
    {timestamps:true}
)

export default mongoose.model("MenuItems",menuItemSchema)