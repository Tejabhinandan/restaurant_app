import mongoose from "mongoose";

const expenseSchema = new mongoose.Schema(
    {
        description :{
            type: String,
            required :true,
            trim: true
        },
        category :{
            type: String,
            enum: ["Purchases", "Electricity", "Gas & Fuel", "Packing", "Staff & Wages", "Rent & Maintenance", "Miscellaneous"],
            required: true,
        },
        amount :{
            type: Number,
            required: true,
            min:0
        },
        paymentMode :{
            type: String,
            enum: ["Cash", "UPI", "Card", "Bank Transfer"],
            default: "Cash"
        },
        expenseDate: {
            type: Date,
            default: Date.now
        }
    },
    {
        timestamps: true
    },
)

export default mongoose.model("Expense", expenseSchema);