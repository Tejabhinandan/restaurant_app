import express from "express";
import Order from "../models/Order.js";
import MenuItems from "../models/MenuItems.js";
import InventoryItem from "../models/InventoryItem.js";
import Expense from "../models/Expense.js";
import mongoose from "mongoose";

const router = express.Router();

// Helper: parse date range bounds
const getRangeBounds = (range = "month", customDate) => {
  const now = customDate ? new Date(`${customDate}T12:00:00`) : new Date();
  const end = new Date(now);
  end.setHours(23, 59, 59, 999);

  const start = new Date(now);
  start.setHours(0, 0, 0, 0);

  if (range === "weekly" || range === "week") {
    start.setDate(start.getDate() - 6);
  } else if (range === "monthly" || range === "month") {
    start.setDate(1);
  }
  return { start, end };
};

// GET /api/analytics/sales-profit?range=today|week|month|all
router.get("/sales-profit", async (req, res) => {
  try {
    const { range = "month" } = req.query;
    const { start, end } = getRangeBounds(range);

    const dateQuery = range === "all" ? {} : { createdAt: { $gte: start, $lte: end } };
    const expDateQuery = range === "all" ? {} : { expenseDate: { $gte: start, $lte: end } };

    const [orders, menuItems, inventoryItems, expenses] = await Promise.all([
      Order.find({ status: "Completed", ...dateQuery }).sort({ createdAt: 1 }),
      MenuItems.find(),
      InventoryItem.find(),
      Expense.find(expDateQuery),
    ]);

    // Map ingredient cost per base unit
    const invCostMap = new Map();
    inventoryItems.forEach((inv) => {
      invCostMap.set(String(inv._id), Number(inv.costPerBaseUnit) || 0);
    });

    // Map dish recipe food cost per serving
    const dishCostMap = new Map();
    menuItems.forEach((dish) => {
      const unitFoodCost = (dish.recipe || []).reduce((sum, r) => {
        const unitCost = invCostMap.get(String(r.inventoryItemId)) || 0;
        return sum + (Number(r.qtyRequired) || 0) * unitCost;
      }, 0);
      dishCostMap.set(dish.name.toLowerCase(), unitFoodCost);
    });

    let netRevenue = 0;
    let totalCOGS = 0;
    const productStats = new Map();
    const dailyMap = new Map();

    orders.forEach((order) => {
      const orderAmt = Number(order.amount) || 0;
      netRevenue += orderAmt;

      let orderCOGS = 0;
      (order.lineItems || []).forEach((li) => {
        const qty = Number(li.qty) || 1;
        const unitPrice = Number(li.price) || 0;
        const itemRev = qty * unitPrice;
        const unitCost = dishCostMap.get((li.name || "").toLowerCase()) || 0;
        const itemCost = qty * unitCost;
        orderCOGS += itemCost;

        const key = li.name || "Unknown Dish";
        const prev = productStats.get(key) || {
          name: key,
          unitsSold: 0,
          revenue: 0,
          foodCost: 0,
        };
        prev.unitsSold += qty;
        prev.revenue += itemRev;
        prev.foodCost += itemCost;
        productStats.set(key, prev);
      });

      totalCOGS += orderCOGS;

      const dayKey = new Date(order.createdAt).toLocaleDateString("en-IN", {
        day: "2-digit",
        month: "short",
      });
      const dayEntry = dailyMap.get(dayKey) || { label: dayKey, revenue: 0, profit: 0 };
      dayEntry.revenue += orderAmt;
      dayEntry.profit += Math.max(0, orderAmt - orderCOGS);
      dailyMap.set(dayKey, dayEntry);
    });

    const totalExpenses = expenses.reduce((sum, e) => sum + (Number(e.amount) || 0), 0);
    const grossProfit = Math.max(0, netRevenue - totalCOGS);
    const netProfit = netRevenue - totalCOGS - totalExpenses;
    const profitMargin = netRevenue > 0 ? (grossProfit / netRevenue) * 100 : 0;
    const avgOrderValue = orders.length > 0 ? netRevenue / orders.length : 0;

    // Composition percentages
    const cogsPct = netRevenue > 0 ? Math.min(100, (totalCOGS / netRevenue) * 100) : 0;
    const expPct = netRevenue > 0 ? Math.min(100, (totalExpenses / netRevenue) * 100) : 0;
    const grossPct = netRevenue > 0 ? Math.max(0, 100 - cogsPct - expPct) : 0;

    const products = Array.from(productStats.values())
      .map((p) => {
        const gp = p.revenue - p.foodCost;
        const margin = p.revenue > 0 ? Math.round((gp / p.revenue) * 100) : 0;
        return {
          ...p,
          revenue: Math.round(p.revenue),
          foodCost: Math.round(p.foodCost),
          grossProfit: Math.round(gp),
          margin,
        };
      })
      .sort((a, b) => b.revenue - a.revenue);

    res.json({
      netRevenue: Math.round(netRevenue),
      grossProfit: Math.round(grossProfit),
      netProfit: Math.round(netProfit),
      profitMargin: Number(profitMargin.toFixed(1)),
      avgOrderValue: Math.round(avgOrderValue),
      composition: {
        grossProfitPct: Number(grossPct.toFixed(1)),
        cogsPct: Number(cogsPct.toFixed(1)),
        expensesPct: Number(expPct.toFixed(1)),
      },
      trend: Array.from(dailyMap.values()).map((d) => ({
        label: d.label,
        revenue: Math.round(d.revenue),
        profit: Math.round(d.profit),
      })),
      products,
    });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// GET /api/analytics/reports?period=daily|weekly|monthly&date=YYYY-MM-DD
router.get("/reports", async (req, res) => {
  try {
    const { period = "daily", date } = req.query;
    const { start, end } = getRangeBounds(period, date);

    const [orders, expenses] = await Promise.all([
      Order.find({ status: "Completed", createdAt: { $gte: start, $lte: end } }),
      Expense.find({ expenseDate: { $gte: start, $lte: end } }),
    ]);

    let netSales = 0;
    let totalDiscount = 0;
    let dineInSales = 0;
    let takeawaySales = 0;

    orders.forEach((o) => {
      const amt = Number(o.amount) || 0;
      netSales += amt;
      totalDiscount += Number(o.discount) || 0;

      const type = (o.orderType || o.type || "Dine-in").toLowerCase();
      if (type.includes("takeaway") || type.includes("parcel")) {
        takeawaySales += amt;
      } else {
        dineInSales += amt;
      }
    });

    const totalExpenses = expenses.reduce((sum, e) => sum + (Number(e.amount) || 0), 0);
    const avgBill = orders.length > 0 ? netSales / orders.length : 0;
    const combinedTypeSales = dineInSales + takeawaySales;

    res.json({
      netSales: Math.round(netSales),
      ordersCount: orders.length,
      avgBill: Math.round(avgBill),
      discount: Math.round(totalDiscount),
      expenses: Math.round(totalExpenses),
      orderTypes: [
        {
          label: "Dine-in",
          amount: Math.round(dineInSales),
          percent:
            combinedTypeSales > 0 ? Math.round((dineInSales / combinedTypeSales) * 100) : 0,
        },
        {
          label: "Takeaway",
          amount: Math.round(takeawaySales),
          percent:
            combinedTypeSales > 0 ? Math.round((takeawaySales / combinedTypeSales) * 100) : 0,
        },
      ],
    });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// GET /api/analytics/dashboard?range=today|week|month
router.get("/dashboard", async (req, res) => {
  try {
    const { range = "today" } = req.query;
    const now = new Date();

    const startOfToday = new Date(now);
    startOfToday.setHours(0, 0, 0, 0);

    const startOfYesterday = new Date(startOfToday);
    startOfYesterday.setDate(startOfYesterday.getDate() - 1);

    let currentStart = new Date(startOfToday);
    if (range === "week") {
      currentStart.setDate(currentStart.getDate() - 6);
    } else if (range === "month") {
      currentStart.setDate(1);
    }

    const [
      periodOrders,
      yesterdayOrders,
      recentOrders,
      periodExpenses,
      menuItems,
      inventoryItems,
      settingsDoc,
    ] = await Promise.all([
      Order.find({ createdAt: { $gte: currentStart } }).sort({ createdAt: 1 }),
      Order.find({
        status: "Completed",
        createdAt: { $gte: startOfYesterday,$lt: startOfToday },
      }),
      Order.find().sort({ createdAt: -1 }).limit(8),
      Expense.find({ expenseDate: { $gte: currentStart } }),
      MenuItems.find(),
      InventoryItem.find(),
      mongoose.model("Settings").findById("restaurant_config").catch(() => null),
    ]);

    // Map ingredient cost -> dish recipe COGS
    const invCostMap = new Map();
    inventoryItems.forEach((inv) => {
      invCostMap.set(String(inv._id), Number(inv.costPerBaseUnit) || 0);
    });

    const dishCostMap = new Map();
    menuItems.forEach((dish) => {
      const unitCost = (dish.recipe || []).reduce((sum, r) => {
        const c = invCostMap.get(String(r.inventoryItemId)) || 0;
        return sum + (Number(r.qtyRequired) || 0) * c;
      }, 0);
      dishCostMap.set(dish.name.toLowerCase(), unitCost);
    });

    const completedOrders = periodOrders.filter((o) => o.status === "Completed");

    let salesTotal = 0;
    let totalDiscounts = 0;
    let totalTax = 0;
    let totalCOGS = 0;

    let upiAmount = 0;
    let cashAmount = 0;
    let cardAmount = 0;

    const dishStats = new Map();
    const chartBuckets = new Map();

    completedOrders.forEach((order) => {
      const amt = Number(order.amount) || 0;
      salesTotal += amt;
      totalDiscounts += Number(order.discount) || 0;
      totalTax += Number(order.tax) || 0;

      const payMode = (order.payment || "UPI").toLowerCase();
      if (payMode === "cash") cashAmount += amt;
      else if (payMode === "card") cardAmount += amt;
      else upiAmount += amt;

      (order.lineItems || []).forEach((li) => {
        const qty = Number(li.qty) || 1;
        const rev = qty * (Number(li.price) || 0);
        const unitCost = dishCostMap.get((li.name || "").toLowerCase()) || 0;
        totalCOGS += qty * unitCost;

        const name = li.name || "Item";
        const prev = dishStats.get(name) || { name, orders: 0, revenue: 0 };
        prev.orders += qty;
        prev.revenue += rev;
        dishStats.set(name, prev);
      });

      const d = new Date(order.createdAt);
      const bucketLabel =
        range === "today"
          ? d.toLocaleTimeString("en-US", { hour: "numeric", hour12: true })
          : d.toLocaleDateString("en-IN", { day: "2-digit", month: "short" });

      const prevVal = chartBuckets.get(bucketLabel) || 0;
      chartBuckets.set(bucketLabel, prevVal + amt);
    });

    const expensesTotal = periodExpenses.reduce(
      (sum, e) => sum + (Number(e.amount) || 0),
      0
    );
    const estimatedProfit = salesTotal - expensesTotal;

    const yesterdaySales = yesterdayOrders.reduce(
      (sum, o) => sum + (Number(o.amount) || 0),
      0
    );

    const calcPct = (curr, prev) => {
      if (prev > 0) return Number((((curr - prev) / prev) * 100).toFixed(1));
      return curr > 0 ? 100 : 0;
    };

    const paySum = upiAmount + cashAmount + cardAmount;
    const paymentBreakdown = [
      {
        label: "UPI",
        amount: Math.round(upiAmount),
        percent: paySum > 0 ? Math.round((upiAmount / paySum) * 100) : 0,
        color: "#f0643b",
      },
      {
        label: "Cash",
        amount: Math.round(cashAmount),
        percent: paySum > 0 ? Math.round((cashAmount / paySum) * 100) : 0,
        color: "#10b981",
      },
      {
        label: "Card",
        amount: Math.round(cardAmount),
        percent: paySum > 0 ? Math.round((cardAmount / paySum) * 100) : 0,
        color: "#9ca3af",
      },
    ];

    const bestSelling = Array.from(dishStats.values())
      .map((d) => ({ ...d, revenue: Math.round(d.revenue) }))
      .sort((a, b) => b.orders - a.orders)
      .slice(0, 5);

    res.json({
      restaurantName: settingsDoc?.restaurantName || "The Spice Kitchen",
      salesTotal: Math.round(salesTotal),
      salesVsYesterdayPct: calcPct(salesTotal, yesterdaySales),
      ordersCount: completedOrders.length,
      ordersVsYesterdayPct: calcPct(completedOrders.length, yesterdayOrders.length),
      expensesTotal: Math.round(expensesTotal),
      estimatedProfit: Math.round(estimatedProfit),
      chartSeries: Array.from(chartBuckets.entries()).map(([label, value]) => ({
        label,
        value: Math.round(value),
      })),
      paymentBreakdown,
      summaryStrip: {
        discounts: Math.round(totalDiscounts),
        taxCollected: Math.round(totalTax),
        expenses: Math.round(expensesTotal),
        costOfGoods: Math.round(totalCOGS),
      },
      recentOrders,
      bestSelling,
    });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

export default router;