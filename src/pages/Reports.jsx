import { useState, useEffect, useCallback } from "react";
import { Calendar } from "lucide-react";
import api from "@/api/axiosClient";

const PERIOD_TABS = [
  { id: "daily", label: "Daily" },
  { id: "weekly", label: "Weekly" },
  { id: "monthly", label: "Monthly" },
];

export default function Reports() {
  const [period, setPeriod] = useState("daily");
  const [selectedDate, setSelectedDate] = useState(
    () => new Date().toISOString().split("T")[0]
  );
  const [report, setReport] = useState(null);

  const fetchReport = useCallback(async (p, d) => {
    try {
      const { data } = await api.get(`/analytics/reports?period=${p}&date=${d}`);
      setReport(data);
    } catch (err) {
      console.error("Failed to fetch report:", err);
    }
  }, []);

  useEffect(() => {
    fetchReport(period, selectedDate);
  }, [period, selectedDate, fetchReport]);

  const orderTypes = report?.orderTypes || [
    { label: "Dine-in", amount: 0, percent: 0 },
    { label: "Takeaway", amount: 0, percent: 0 },
  ];

  return (
    <div className="space-y-6">
      {/* Header (No Export Report Button) */}
      <div>
        <h1 className="text-2xl font-bold text-stone-100">Reports</h1>
        <p className="mt-1 text-sm text-stone-400">
          Detailed business reports for accounting and decision-making.
        </p>
      </div>

      {/* Period Filter Tabs + Date Picker */}
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div className="flex gap-2">
          {PERIOD_TABS.map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setPeriod(tab.id)}
              className={`rounded-xl px-4 py-2 text-xs font-semibold transition ${
                period === tab.id
                  ? "border border-[#f0643b]/60 bg-[#3a2218] text-[#f0643b]"
                  : "border border-white/10 bg-[#161210] text-stone-400 hover:text-stone-200"
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <div className="relative">
          <Calendar className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-stone-400" />
          <input
            type="date"
            value={selectedDate}
            onChange={(e) => setSelectedDate(e.target.value)}
            className="rounded-xl border border-white/10 bg-[#161210] py-2 pl-10 pr-4 text-xs font-semibold text-stone-200 focus:border-[#f0643b] focus:outline-none"
          />
        </div>
      </div>

      {/* Unified Horizontal Summary Card (Net sales, Orders, Avg. bill, Discount, Expenses) */}
      <div className="grid grid-cols-2 divide-y divide-white/10 rounded-2xl border border-white/10 bg-[#161210] sm:grid-cols-5 sm:divide-x sm:divide-y-0">
        <div className="p-6">
          <p className="text-xs font-medium text-stone-400">Net sales</p>
          <p className="mt-2 text-2xl font-bold tabular-nums text-stone-100">
            ₹{(report?.netSales || 0).toLocaleString("en-IN")}
          </p>
        </div>

        <div className="p-6">
          <p className="text-xs font-medium text-stone-400">Orders</p>
          <p className="mt-2 text-2xl font-bold tabular-nums text-stone-100">
            {report?.ordersCount || 0}
          </p>
        </div>

        <div className="p-6">
          <p className="text-xs font-medium text-stone-400">Avg. bill</p>
          <p className="mt-2 text-2xl font-bold tabular-nums text-stone-100">
            ₹{(report?.avgBill || 0).toLocaleString("en-IN")}
          </p>
        </div>

        <div className="p-6">
          <p className="text-xs font-medium text-stone-400">Discount</p>
          <p className="mt-2 text-2xl font-bold tabular-nums text-stone-100">
            ₹{(report?.discount || 0).toLocaleString("en-IN")}
          </p>
        </div>

        <div className="p-6">
          <p className="text-xs font-medium text-stone-400">Expenses</p>
          <p className="mt-2 text-2xl font-bold tabular-nums text-stone-100">
            ₹{(report?.expenses || 0).toLocaleString("en-IN")}
          </p>
        </div>
      </div>

      {/* Order Type Card (Dine-in & Takeaway Only) */}
      <div className="rounded-2xl border border-white/10 bg-[#161210] p-6">
        <h2 className="text-base font-bold text-stone-100">Order type</h2>
        <p className="mt-0.5 text-xs text-stone-400">Revenue contribution</p>

        <div className="mt-6 divide-y divide-white/5">
          {orderTypes.map((item, idx) => (
            <div key={item.label} className="flex items-center justify-between py-4">
              <div className="flex items-center gap-3">
                <span
                  className={`h-2.5 w-2.5 rounded-full ${
                    idx === 0 ? "bg-[#f0643b]" : "bg-emerald-500"
                  }`}
                />
                <span className="text-sm font-semibold text-stone-100">
                  {item.label}
                </span>
              </div>

              <div className="flex items-center gap-4">
                <span className="text-sm font-bold tabular-nums text-stone-100">
                  ₹{item.amount.toLocaleString("en-IN")}
                </span>
                <span className="w-10 text-right text-xs font-medium tabular-nums text-stone-400">
                  {item.percent}%
                </span>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}