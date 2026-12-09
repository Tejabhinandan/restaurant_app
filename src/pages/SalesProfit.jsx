import { useState, useEffect, useCallback } from "react";
import {
  BarChart2,
  Wallet,
  FileText,
  Receipt,
  Calendar,
} from "lucide-react";
import api from "@/api/axiosClient";
import DataTable from "@/components/ui/DataTable";

export default function SalesProfit() {
  const [range, setRange] = useState("month");
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  const fetchAnalytics = useCallback(async (selectedRange) => {
    setLoading(true);
    try {
      const res = await api.get(`/analytics/sales-profit?range=${selectedRange}`);
      setData(res.data);
    } catch (err) {
      console.error("Failed to fetch sales & profit analytics:", err);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchAnalytics(range);
  }, [range, fetchAnalytics]);

  const comp = data?.composition || { grossProfitPct: 0, cogsPct: 0, expensesPct: 0 };
  const profitMargin = data?.profitMargin ?? 0;

  // Build smooth SVG wave points from daily trend data
  const trend = data?.trend || [];
  const chartPoints =
    trend.length >= 2
      ? trend
      : [
          { label: "Start", revenue: 0 },
          { label: "Current", revenue: data?.netRevenue || 0 },
        ];
  const maxRev = Math.max(1, ...chartPoints.map((p) => p.revenue));

  const svgCoords = chartPoints.map((pt, idx) => {
    const x = (idx / Math.max(1, chartPoints.length - 1)) * 600;
    const y = 155 - (pt.revenue / maxRev) * 125;
    return { x, y, label: pt.label };
  });

  const linePath = svgCoords
    .map((pt, i) => {
      if (i === 0) return `M ${pt.x} ${pt.y}`;
      const prev = svgCoords[i - 1];
      const cx = (prev.x + pt.x) / 2;
      return `C ${cx} ${prev.y}, ${cx} ${pt.y}, ${pt.x} ${pt.y}`;
    })
    .join(" ");

  const areaPath = `${linePath} L 600 170 L 0 170 Z`;

  // Donut stroke-dasharray math (circumference = 2 * pi * 54 ≈ 339.29)
  const C = 339.29;
  const gpLen = (comp.grossProfitPct / 100) * C;
  const cogsLen = (comp.cogsPct / 100) * C;
  const expLen = (comp.expensesPct / 100) * C;

  const productColumns = [
    {
      key: "name",
      header: "PRODUCT",
      render: (row) => <span className="font-semibold text-stone-100">{row.name}</span>,
    },
    {
      key: "unitsSold",
      header: "UNITS SOLD",
      render: (row) => <span className="tabular-nums text-stone-300">{row.unitsSold}</span>,
    },
    {
      key: "revenue",
      header: "REVENUE",
      render: (row) => (
        <span className="font-semibold tabular-nums text-stone-100">
          ₹{row.revenue.toLocaleString("en-IN")}
        </span>
      ),
    },
    {
      key: "foodCost",
      header: "FOOD COST",
      render: (row) => (
        <span className="tabular-nums text-stone-300">
          ₹{row.foodCost.toLocaleString("en-IN")}
        </span>
      ),
    },
    {
      key: "grossProfit",
      header: "GROSS PROFIT",
      render: (row) => (
        <span className="font-semibold tabular-nums text-emerald-400">
          ₹{row.grossProfit.toLocaleString("en-IN")}
        </span>
      ),
    },
    {
      key: "margin",
      header: "MARGIN",
      render: (row) => (
        <span className="font-semibold tabular-nums text-stone-200">{row.margin}%</span>
      ),
    },
  ];

  return (
    <div className="space-y-6">
      {/* Header (No Export Button) */}
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-bold text-stone-100">
            Sales &amp; Profit Analytics
          </h1>
          <p className="mt-1 text-sm text-stone-400">
            Understand revenue, costs and restaurant profitability.
          </p>
        </div>

        <div className="relative">
          <Calendar className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-stone-400" />
          <select
            value={range}
            onChange={(e) => setRange(e.target.value)}
            className="appearance-none rounded-xl border border-white/10 bg-[#161210] py-2.5 pl-10 pr-8 text-xs font-semibold text-stone-200 focus:border-[#f0643b] focus:outline-none"
          >
            <option value="today">Today</option>
            <option value="week">Last 7 Days</option>
            <option value="month">This Month</option>
            <option value="all">All Time</option>
          </select>
        </div>
      </div>

      {/* 4 KPI Cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <div className="flex items-center gap-4 rounded-2xl border border-white/10 bg-[#161210] p-5">
          <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-emerald-500/15 text-emerald-400">
            <BarChart2 className="h-6 w-6" />
          </div>
          <div>
            <p className="text-xs font-medium text-stone-400">Net Revenue</p>
            <p className="mt-1 text-2xl font-bold tabular-nums text-stone-100">
              ₹{(data?.netRevenue || 0).toLocaleString("en-IN")}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-4 rounded-2xl border border-white/10 bg-[#161210] p-5">
          <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-emerald-500/15 text-emerald-400">
            <Wallet className="h-6 w-6" />
          </div>
          <div>
            <p className="text-xs font-medium text-stone-400">Gross Profit</p>
            <p className="mt-1 text-2xl font-bold tabular-nums text-stone-100">
              ₹{(data?.grossProfit || 0).toLocaleString("en-IN")}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-4 rounded-2xl border border-white/10 bg-[#161210] p-5">
          <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-sky-500/15 text-sky-400">
            <FileText className="h-6 w-6" />
          </div>
          <div>
            <p className="text-xs font-medium text-stone-400">Profit Margin</p>
            <p className="mt-1 text-2xl font-bold tabular-nums text-stone-100">
              {profitMargin}%
            </p>
          </div>
        </div>

        <div className="flex items-center gap-4 rounded-2xl border border-white/10 bg-[#161210] p-5">
          <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-[#f0643b]/15 text-[#f0643b]">
            <Receipt className="h-6 w-6" />
          </div>
          <div>
            <p className="text-xs font-medium text-stone-400">Avg. Order Value</p>
            <p className="mt-1 text-2xl font-bold tabular-nums text-stone-100">
              ₹{(data?.avgOrderValue || 0).toLocaleString("en-IN")}
            </p>
          </div>
        </div>
      </div>

      {/* Charts Row */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Left: Revenue vs Profit Area Chart (8 cols) */}
        <div className="rounded-2xl border border-white/10 bg-[#161210] p-6 lg:col-span-8">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-base font-bold text-stone-100">
                Revenue vs profit
              </h2>
              <p className="mt-0.5 text-xs text-stone-400">Daily performance</p>
            </div>
            <div className="flex items-center gap-4 text-xs text-stone-400">
              <span className="flex items-center gap-1.5">
                <span className="h-2 w-2 rounded-full bg-[#f0643b]" />
                Revenue
              </span>
              <span className="flex items-center gap-1.5">
                <span className="h-2 w-2 rounded-full bg-emerald-400" />
                Profit
              </span>
            </div>
          </div>

          <div className="mt-6">
            <svg viewBox="0 0 600 185" className="h-52 w-full overflow-visible">
              <defs>
                <linearGradient id="revGrad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#f0643b" stopOpacity="0.35" />
                  <stop offset="100%" stopColor="#f0643b" stopOpacity="0.0" />
                </linearGradient>
              </defs>

              {[35, 80, 125, 170].map((y) => (
                <line
                  key={y}
                  x1="0"
                  y1={y}
                  x2="600"
                  y2={y}
                  stroke="rgba(255,255,255,0.05)"
                  strokeWidth="1"
                />
              ))}

              <path d={areaPath} fill="url(#revGrad)" />
              <path
                d={linePath}
                fill="none"
                stroke="#f0643b"
                strokeWidth="3"
                strokeLinecap="round"
              />

              {svgCoords.map((pt, i) => (
                <text
                  key={i}
                  x={pt.x}
                  y="184"
                  textAnchor={i === 0 ? "start" : i === svgCoords.length - 1 ? "end" : "middle"}
                  fill="#78716c"
                  fontSize="10"
                >
                  {pt.label}
                </text>
              ))}
            </svg>
          </div>
        </div>

        {/* Right: Profit Composition Donut (4 cols) */}
        <div className="rounded-2xl border border-white/10 bg-[#161210] p-6 lg:col-span-4">
          <h2 className="text-base font-bold text-stone-100">Profit composition</h2>
          <p className="mt-0.5 text-xs text-stone-400">From net revenue</p>

          <div className="mt-6 flex flex-col items-center justify-center gap-6 sm:flex-row lg:flex-col xl:flex-row">
            <div className="relative h-36 w-36 shrink-0">
              <svg viewBox="0 0 140 140" className="h-full w-full -rotate-90">
                <circle
                  cx="70"
                  cy="70"
                  r="54"
                  fill="none"
                  stroke="rgba(255,255,255,0.06)"
                  strokeWidth="16"
                />
                {/* Gross Profit (Green) */}
                <circle
                  cx="70"
                  cy="70"
                  r="54"
                  fill="none"
                  stroke="#10b981"
                  strokeWidth="16"
                  strokeDasharray={`${gpLen} ${C}`}
                  strokeDashoffset="0"
                />
                {/* COGS (Coral) */}
                <circle
                  cx="70"
                  cy="70"
                  r="54"
                  fill="none"
                  stroke="#f0643b"
                  strokeWidth="16"
                  strokeDasharray={`${cogsLen} ${C}`}
                  strokeDashoffset={-gpLen}
                />
                {/* Expenses (Blue) */}
                <circle
                  cx="70"
                  cy="70"
                  r="54"
                  fill="none"
                  stroke="#3b82f6"
                  strokeWidth="16"
                  strokeDasharray={`${expLen} ${C}`}
                  strokeDashoffset={-(gpLen + cogsLen)}
                />
              </svg>

              <div className="absolute inset-0 flex flex-col items-center justify-center">
                <span className="text-lg font-bold text-stone-100">{profitMargin}%</span>
                <span className="text-[10px] text-stone-400">Net margin</span>
              </div>
            </div>

            <div className="w-full space-y-3 text-xs">
              <div className="flex items-center justify-between border-b border-white/5 pb-2">
                <span className="flex items-center gap-2 text-stone-300">
                  <span className="h-2.5 w-2.5 rounded-full bg-emerald-500" />
                  Gross profit
                </span>
                <span className="font-bold text-stone-100">{comp.grossProfitPct}%</span>
              </div>

              <div className="flex items-center justify-between border-b border-white/5 pb-2">
                <span className="flex items-center gap-2 text-stone-300">
                  <span className="h-2.5 w-2.5 rounded-full bg-[#f0643b]" />
                  COGS
                </span>
                <span className="font-bold text-stone-100">{comp.cogsPct}%</span>
              </div>

              <div className="flex items-center justify-between">
                <span className="flex items-center gap-2 text-stone-300">
                  <span className="h-2.5 w-2.5 rounded-full bg-blue-500" />
                  Expenses
                </span>
                <span className="font-bold text-stone-100">{comp.expensesPct}%</span>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Product Performance Table */}
      <div className="overflow-hidden rounded-2xl border border-white/10 bg-[#161210]">
        <div className="border-b border-white/10 px-6 py-4">
          <h2 className="text-base font-bold text-stone-100">Product performance</h2>
          <p className="mt-0.5 text-xs text-stone-400">
            Top products by revenue and margin
          </p>
        </div>

        <DataTable
          key={range}
          columns={productColumns}
          data={data?.products || []}
          emptyMessage={
            loading ? "Loading product analytics..." : "No completed sales in this period."
          }
        />
      </div>
    </div>
  );
}