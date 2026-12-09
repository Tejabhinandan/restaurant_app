import express from "express";
import dotenv from "dotenv";
import cors from "cors";
import process from "node:process";
import { connectDB } from "./config/db.js";
import menuRoutes from "./routes/MenuRoutes.js";
import orderRoutes from "./routes/orderRoutes.js";
import inventoryRoutes from "./routes/inventoryRoutes.js";
import expenseRoutes from "./routes/expenseRoutes.js";
import analysticsRoutes from "./routes/analyticsRoutes.js"
import settingsRoutes from "./routes/settingsRoutes.js"


dotenv.config();
connectDB()

const app = express();

app.use(
  cors({
    origin: process.env.CLIENT_URL,
    credentials:true,
  })
);
app.use(express.json());

app.get("/api/health",(req, res)=>{
  res.json({status: "ok", service: "Restaurant API"})
})

app.use("/api/menu", menuRoutes);
app.use("/api/orders", orderRoutes);
app.use("/api/inventory", inventoryRoutes);
app.use("/api/expenses", expenseRoutes);
app.use("/api/analytics", analysticsRoutes);
app.use("/api/setings", settingsRoutes);

const PORT= process.env.PORT || 5000;
app.listen(PORT,()=>{
  console.log(`Server running on http://localhost:${PORT}`);
});