import { useState, useEffect, useCallback, useContext } from "react";
import { Link } from "react-router-dom";
import {
  ShoppingBag,
  FileText,
  Receipt,
  TrendingUp,
  Calendar,
  Utensils,
  ChevronRight,
} from "lucide-react";
import api from "@/api/axiosClient";
import { OrderContext } from "@/context/OrderContext";

export default function Dashboard() {
  const orderCtx = useContext(OrderContext);

  const [globalRange, setGlobalRange] = useState("today"); // "today" | "week" | "month"
  const [chartRange, setChartRange] = useState("today"); // "today" | "week" | "month"
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  const fetchDashboard = useCallback(async (selectedRange) => {
    setLoading(true);
    try {
      const res = await api.get(`/analytics/dashboard?range=${selectedRange}`);
      setData(res.data);
    } catch (err) {
      console.error("Failed to fetch dashboard:", err);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchDashboard(globalRange);
  }, [globalRange, fetchDashboard, orderCtx?.orders?.length]);

  const handleChartTabChange = (tab) => {
    setChartRange(tab);
    setGlobalRange(tab);
  };

  // Smooth SVG Revenue Wave
  const rawSeries = data?.chartSeries || [];
  const points =
    rawSeries.length >= 2
      ? rawSeries
      : [
          { label: "10 AM", value: 0 },
          { label: "Now", value: data?.salesTotal || 0 },
        ];
  const maxVal = Math.max(1, ...points.map((p) => p.value));

  const coords = points.map((p, idx) => {
    const x = (idx / Math.max(1, points.length - 1)) * 640;
    const y = 145 - (p.value / maxVal) * 115;
    return { x, y, label: p.label };
  });

  const linePath = coords
    .map((pt, i) => {
      if (i === 0) return `M ${pt.x} ${pt.y}`;
      const prev = coords[i - 1];
      const cx = (prev.x + pt.x) / 2;
      return `C ${cx} ${prev.y}, ${cx} ${pt.y}, ${pt.x} ${pt.y}`;
    })
    .join(" ");

  const areaPath = `${linePath} L 640 160 L 0 160 Z`;

  // Payment Donut Segments (circumference = 2 * pi * 52 ≈ 326.73)
  const payments = data?.paymentBreakdown || [
    { label: "UPI", amount: 0, percent: 0, color: "#f0643b" },
    { label: "Cash", amount: 0, percent: 0, color: "#10b981" },
    { label: "Card", amount: 0, percent: 0, color: "#9ca3af" },
  ];
  const C = 326.73;
  let cumulativeOffset = 0;

  const strip = data?.summaryStrip || {
    discounts: 0,
    taxCollected: 0,
    expenses: 0,
    costOfGoods: 0,
  };

  return (
    <div className="space-y-5">
      {/* Page Header */}
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <div className="flex items-center gap-3">
            <h1 className="text-2xl font-bold text-stone-100">Dashboard overview</h1>
            <span className="rounded-md bg-[#3a2218] px-2.5 py-0.5 text-[10px] font-bold tracking-wider text-[#f0643b]">
              OWNER OVERVIEW
            </span>
          </div>
          <p className="mt-1 text-xs text-stone-400">
            Here&apos;s what&apos;s happening at {data?.restaurantName || "The Spice Kitchen"} today.
          </p>
        </div>

        {/* Period Dropdown */}
        <div className="relative">
          <Calendar className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-stone-400" />
          <select
            value={globalRange}
            onChange={(e) => {
              setGlobalRange(e.target.value);
              setChartRange(e.target.value);
            }}
            className="appearance-none rounded-xl border border-white/10 bg-[#161210] py-2 pl-10 pr-8 text-xs font-semibold text-stone-200 focus:border-[#f0643b] focus:outline-none"
          >
            <option value="today">Today</option>
            <option value="week">This week</option>
            <option value="month">This month</option>
          </select>
        </div>
      </div>

      {/* Row 1: 4 KPI Cards with Mini Sparklines */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {/* Card 1: Sales */}
        <div className="rounded-2xl border border-white/10 bg-[#161210] p-5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-stone-400">
              {globalRange === "today"
                ? "Today's sales"
                : globalRange === "week"
                ? "This week's sales"
                : "This month's sales"}
            </span>
            <div className="flex h-7 w-7 items-center justify-center rounded-lg border border-white/10 bg-[#1e1815] text-stone-400">
              <ShoppingBag className="h-3.5 w-3.5" />
            </div>
          </div>

          <p className="mt-3 text-2xl font-bold tabular-nums text-stone-100">
            ₹{(data?.salesTotal || 0).toLocaleString("en-IN")}
          </p>

          <div className="mt-2 flex items-end justify-between">
            <span className="text-[11px] font-medium text-emerald-400">
              ↗ {Math.abs(data?.salesVsYesterdayPct || 0)}%{" "}
              <span className="text-stone-500">vs. yesterday</span>
            </span>
            <svg viewBox="0 0 60 20" className="h-4 w-12 text-stone-500">
              <path
                d="M2 16 L14 11 L26 14 L38 7 L48 11 L58 4"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.5"
                strokeLinecap="round"
              />
            </svg>
          </div>
        </div>

        {/* Card 2: Total Orders */}
        <div className="rounded-2xl border border-white/10 bg-[#161210] p-5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-stone-400">Total orders</span>
            <div className="flex h-7 w-7 items-center justify-center rounded-lg border border-white/10 bg-[#1e1815] text-stone-400">
              <FileText className="h-3.5 w-3.5" />
            </div>
          </div>

          <p className="mt-3 text-2xl font-bold tabular-nums text-stone-100">
            {data?.ordersCount || 0}
          </p>

          <div className="mt-2 flex items-end justify-between">
            <span className="text-[11px] font-medium text-emerald-400">
              ↗ {Math.abs(data?.ordersVsYesterdayPct || 0)}%{" "}
              <span className="text-stone-500">vs. yesterday</span>
            </span>
            <svg viewBox="0 0 60 20" className="h-4 w-12 text-stone-500">
              <path
                d="M2 15 L15 12 L27 15 L40 9 L50 12 L58 6"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.5"
                strokeLinecap="round"
              />
            </svg>
          </div>
        </div>

        {/* Card 3: Expenses */}
        <div className="rounded-2xl border border-white/10 bg-[#161210] p-5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-stone-400">
              {globalRange === "today" ? "Today's expenses" : "Total expenses"}
            </span>
            <div className="flex h-7 w-7 items-center justify-center rounded-lg border border-white/10 bg-[#1e1815] text-stone-400">
              <Receipt className="h-3.5 w-3.5" />
            </div>
          </div>

          <p className="mt-3 text-2xl font-bold tabular-nums text-stone-100">
            ₹{(data?.expensesTotal || 0).toLocaleString("en-IN")}
          </p>

          <div className="mt-2 flex items-end justify-between">
            <span className="text-[11px] font-medium text-stone-400">
              Logged payouts
            </span>
            <svg viewBox="0 0 60 20" className="h-4 w-12 text-stone-500">
              <path
                d="M2 14 L14 10 L26 13 L38 8 L48 11 L58 5"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.5"
                strokeLinecap="round"
              />
            </svg>
          </div>
        </div>

        {/* Card 4: Estimated Profit */}
        <div className="rounded-2xl border border-white/10 bg-[#161210] p-5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-stone-400">Estimated profit</span>
            <div className="flex h-7 w-7 items-center justify-center rounded-lg border border-white/10 bg-[#1e1815] text-stone-400">
              <TrendingUp className="h-3.5 w-3.5" />
            </div>
          </div>

          <p className="mt-3 text-2xl font-bold tabular-nums text-stone-100">
            ₹{(data?.estimatedProfit || 0).toLocaleString("en-IN")}
          </p>

          <div className="mt-2 flex items-end justify-between">
            <span className="text-[11px] font-medium text-emerald-400">
              Sales − Expenses
            </span>
            <svg viewBox="0 0 60 20" className="h-4 w-12 text-stone-500">
              <path
                d="M2 16 L16 12 L28 14 L40 7 L50 10 L58 3"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.5"
                strokeLinecap="round"
              />
            </svg>
          </div>
        </div>
      </div>

      {/* Row 2: Total Revenue Chart (8 cols) + Payment Breakdown Donut (4 cols) — Kitchen Spotlight Removed */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
        {/* Total Revenue Area Chart */}
        <div className="rounded-2xl border border-white/10 bg-[#161210] p-6 lg:col-span-8">
          <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-start">
            <div>
              <h2 className="text-sm font-bold text-stone-100">Total revenue</h2>
              <p className="mt-0.5 text-[11px] text-stone-400">
                A little perspective on your performance
              </p>

              <div className="mt-3 flex items-baseline gap-2.5">
                <span className="text-2xl font-bold tabular-nums text-stone-100">
                  ₹{(data?.salesTotal || 0).toLocaleString("en-IN")}
                </span>
                <span className="text-xs font-semibold text-emerald-400">
                  ↗ {Math.abs(data?.salesVsYesterdayPct || 0)}%
                </span>
              </div>
            </div>

            {/* Today / Week / Month Pills */}
            <div className="flex rounded-xl border border-white/10 bg-[#120e0c] p-1 text-xs">
              {[
                { id: "today", label: "Today" },
                { id: "week", label: "Week" },
                { id: "month", label: "Month" },
              ].map((t) => (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => handleChartTabChange(t.id)}
                  className={`rounded-lg px-3 py-1 font-semibold transition ${
                    chartRange === t.id
                      ? "bg-[#3a2218] text-[#f0643b]"
                      : "text-stone-400 hover:text-stone-200"
                  }`}
                >
                  {t.label}
                </button>
              ))}
            </div>
          </div>

          <div className="mt-5">
            <svg viewBox="0 0 640 175" className="h-48 w-full overflow-visible">
              <defs>
                <linearGradient id="dashRevGrad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#f0643b" stopOpacity="0.32" />
                  <stop offset="100%" stopColor="#f0643b" stopOpacity="0.0" />
                </linearGradient>
              </defs>

              {[30, 75, 120, 160].map((y) => (
                <line
                  key={y}
                  x1="0"
                  y1={y}
                  x2="640"
                  y2={y}
                  stroke="rgba(255,255,255,0.05)"
                  strokeWidth="1"
                />
              ))}

              <path d={areaPath} fill="url(#dashRevGrad)" />
              <path
                d={linePath}
                fill="none"
                stroke="#f0643b"
                strokeWidth="3"
                strokeLinecap="round"
              />

              {coords.map((pt, i) => (
                <text
                  key={i}
                  x={pt.x}
                  y="174"
                  textAnchor={i === 0 ? "start" : i === coords.length - 1 ? "end" : "middle"}
                  fill="#78716c"
                  fontSize="10"
                >
                  {pt.label}
                </text>
              ))}
            </svg>
          </div>
        </div>

        {/* Payment Breakdown Donut Card */}
        <div className="flex flex-col justify-between rounded-2xl border border-white/10 bg-[#161210] p-6 lg:col-span-4">
          <div>
            <h2 className="text-sm font-bold text-stone-100">Payment breakdown</h2>
            <p className="mt-0.5 text-[11px] text-stone-400">
              The ways your customers pay
            </p>
          </div>

          {/* Center Donut Ring */}
          <div className="my-4 flex justify-center">
            <div className="relative h-40 w-40">
              <svg viewBox="0 0 140 140" className="h-full w-full -rotate-90">
                <circle
                  cx="70"
                  cy="70"
                  r="52"
                  fill="none"
                  stroke="rgba(255,255,255,0.06)"
                  strokeWidth="16"
                />
                {payments.map((p) => {
                  const segLen = (p.percent / 100) * C;
                  const dashOffset = -cumulativeOffset;
                  cumulativeOffset += segLen;
                  return (
                    <circle
                      key={p.label}
                      cx="70"
                      cy="70"
                      r="52"
                      fill="none"
                      stroke={p.color}
                      strokeWidth="16"
                      strokeDasharray={`${segLen} ${C}`}
                      strokeDashoffset={dashOffset}
                    />
                  );
                })}
              </svg>

              <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
                <span className="text-[10px] text-stone-400">Total received</span>
                <span className="text-base font-bold tabular-nums text-stone-100">
                  ₹{(data?.salesTotal || 0).toLocaleString("en-IN")}
                </span>
                <span className="text-[9px] text-stone-500">Across all payments</span>
              </div>
            </div>
          </div>

          {/* Payment Legend Rows */}
          <div className="divide-y divide-white/5 text-xs">
            {payments.map((p) => (
              <div key={p.label} className="flex items-center justify-between py-2">
                <span className="flex items-center gap-2 text-stone-300">
                  <span
                    className="h-2 w-2 rounded-full"
                    style={{ backgroundColor: p.color }}
                  />
                  {p.label}
                </span>
                <div className="flex items-center gap-3 tabular-nums">
                  <span className="font-semibold text-stone-100">
                    ₹{p.amount.toLocaleString("en-IN")}
                  </span>
                  <span className="w-8 text-right text-stone-500">{p.percent}%</span>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Row 3: 4-Metric Summary Strip (Discounts, Tax collected, Expenses, Cost of goods) */}
      <div className="grid grid-cols-2 divide-y divide-white/10 rounded-2xl border border-white/10 bg-[#161210] lg:grid-cols-4 lg:divide-x lg:divide-y-0">
        <div className="flex items-center justify-between px-6 py-4">
          <span className="text-xs text-stone-400">Discounts</span>
          <span className="text-sm font-bold tabular-nums text-stone-100">
            ₹{strip.discounts.toLocaleString("en-IN")}
          </span>
        </div>

        <div className="flex items-center justify-between px-6 py-4">
          <span className="text-xs text-stone-400">Tax collected</span>
          <span className="text-sm font-bold tabular-nums text-stone-100">
            ₹{strip.taxCollected.toLocaleString("en-IN")}
          </span>
        </div>

        <div className="flex items-center justify-between px-6 py-4">
          <span className="text-xs text-stone-400">Expenses</span>
          <span className="text-sm font-bold tabular-nums text-rose-500">
            ₹{strip.expenses.toLocaleString("en-IN")}
          </span>
        </div>

        <div className="flex items-center justify-between px-6 py-4">
          <span className="text-xs text-stone-400">Cost of goods</span>
          <span className="text-sm font-bold tabular-nums text-stone-100">
            ₹{strip.costOfGoods.toLocaleString("en-IN")}
          </span>
        </div>
      </div>

      {/* Row 4: Recent Orders Table (8 cols) + Best-Selling Items (4 cols) */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
        {/* Recent Orders */}
        <div className="overflow-hidden rounded-2xl border border-white/10 bg-[#161210] lg:col-span-8">
          <div className="flex items-center justify-between border-b border-white/10 px-6 py-4">
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-sm font-bold text-stone-100">Recent orders</h2>
                <span className="rounded-full bg-white/10 px-2 py-0.5 text-[11px] font-semibold text-stone-300">
                  {(data?.recentOrders || []).length}
                </span>
              </div>
              <p className="mt-0.5 text-[11px] text-stone-400">
                Fresh from your restaurant floor
              </p>
            </div>

            <Link
              to="/orders"
              className="inline-flex items-center gap-1 text-xs font-semibold text-[#f0643b] hover:underline"
            >
              <span>View all orders</span>
              <ChevronRight className="h-3.5 w-3.5" />
            </Link>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-white/5 bg-[#120e0c] text-[10px] uppercase tracking-wider text-stone-500">
                <tr>
                  <th className="px-6 py-3 font-semibold">ORDER ID</th>
                  <th className="px-6 py-3 font-semibold">CUSTOMER / TABLE</th>
                  <th className="px-6 py-3 font-semibold">AMOUNT</th>
                  <th className="px-6 py-3 font-semibold">PAYMENT</th>
                  <th className="px-6 py-3 font-semibold">STATUS</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/5">
                {(data?.recentOrders || []).length === 0 ? (
                  <tr>
                    <td colSpan={5} className="px-6 py-10 text-center text-stone-500">
                      {loading ? "Loading recent orders..." : "No recent orders yet."}
                    </td>
                  </tr>
                ) : (
                  data.recentOrders.map((order) => (
                    <tr
                      key={order._id || order.id}
                      className="transition hover:bg-white/[0.02]"
                    >
                      <td className="px-6 py-3.5 font-bold text-[#f0643b]">
                        {order.id}
                      </td>
                      <td className="px-6 py-3.5 text-stone-200">
                        {order.customer || "Walk-in"}
                        {order.table ? ` • ${order.table}` : ""}
                      </td>
                      <td className="px-6 py-3.5 font-semibold tabular-nums text-stone-100">
                        ₹{Math.round(Number(order.amount) || 0).toLocaleString("en-IN")}
                      </td>
                      <td className="px-6 py-3.5 text-stone-300">
                        {order.payment || "UPI"}
                      </td>
                      <td className="px-6 py-3.5">
                        <span
                          className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
                            order.status === "Completed"
                              ? "bg-emerald-500/15 text-emerald-400"
                              : "bg-amber-500/15 text-amber-400"
                          }`}
                        >
                          {order.status}
                        </span>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>

        {/* Best-Selling Items */}
        <div className="rounded-2xl border border-white/10 bg-[#161210] p-6 lg:col-span-4">
          <div className="flex items-start justify-between">
            <div>
              <h2 className="text-sm font-bold text-stone-100">Best-selling items</h2>
              <p className="mt-0.5 text-[11px] text-stone-400">
                The dishes your customers love
              </p>
            </div>
            <span className="text-[11px] capitalize text-stone-400">{globalRange}</span>
          </div>

          <div className="mt-5 divide-y divide-white/5">
            {(data?.bestSelling || []).length === 0 ? (
              <p className="py-10 text-center text-xs text-stone-500">
                No completed item sales yet.
              </p>
            ) : (
              data.bestSelling.map((item, idx) => (
                <div key={item.name} className="flex items-center justify-between py-3">
                  <div className="flex items-center gap-3">
                    <span className="w-4 text-xs font-semibold tabular-nums text-stone-500">
                      {String(idx + 1).padStart(2, "0")}
                    </span>
                    <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#2a1912] text-[#f0643b]">
                      <Utensils className="h-3.5 w-3.5" />
                    </div>
                    <div>
                      <p className="text-xs font-semibold text-stone-100">{item.name}</p>
                      <p className="text-[11px] text-stone-400">{item.orders} orders</p>
                    </div>
                  </div>
                  <span className="text-xs font-bold tabular-nums text-stone-100">
                    ₹{item.revenue.toLocaleString("en-IN")}
                  </span>
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </div>
  );
}