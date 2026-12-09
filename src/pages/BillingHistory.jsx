import { useState, useMemo, useContext } from "react";
import {
  Receipt,
  Search,
  Calendar,
  Eye,
  Printer,
  X,
  CreditCard,
  Banknote,
  QrCode,
} from "lucide-react";
import { OrderContext } from "@/context/OrderContext";
import DataTable from "@/components/ui/DataTable";

const PAYMENT_TABS = ["All", "Cash", "UPI", "Card"];

export default function BillHistory() {
  const { orders, loading } = useContext(OrderContext);

  const [paymentFilter, setPaymentFilter] = useState("All");
  const [dateFilter, setDateFilter] = useState(""); // YYYY-MM-DD optional
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedBill, setSelectedBill] = useState(null);

  // Completed bills sorted newest first
  const completedBills = useMemo(() => {
    return (orders || [])
      .filter((o) => (o.status || "").toLowerCase() === "completed")
      .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
  }, [orders]);

  // Apply payment mode, date, and search filters
  const filteredBills = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();

    return completedBills.filter((bill) => {
      const payMode = (bill.payment || "UPI").toLowerCase();
      const matchPay =
        paymentFilter === "All" || payMode === paymentFilter.toLowerCase();

      const matchDate =
        !dateFilter ||
        new Date(bill.createdAt).toISOString().split("T")[0] === dateFilter;

      const matchSearch =
        !q ||
        (bill.id || "").toLowerCase().includes(q) ||
        (bill.customer || "").toLowerCase().includes(q) ||
        (bill.table || "").toLowerCase().includes(q);

      return matchPay && matchDate && matchSearch;
    });
  }, [completedBills, paymentFilter, dateFilter, searchQuery]);

  // Summary metrics for the filtered bills
  const summary = useMemo(() => {
    let totalAmount = 0;
    let cashTotal = 0;
    let digitalTotal = 0;

    filteredBills.forEach((b) => {
      const amt = Number(b.amount) || 0;
      totalAmount += amt;
      if ((b.payment || "").toLowerCase() === "cash") cashTotal += amt;
      else digitalTotal += amt;
    });

    return {
      count: filteredBills.length,
      totalAmount,
      cashTotal,
      digitalTotal,
    };
  }, [filteredBills]);

  const columns = [
    {
      key: "id",
      header: "BILL NO.",
      render: (row) => (
        <span className="font-bold text-[#f0643b]">{row.id}</span>
      ),
    },
    {
      key: "date",
      header: "DATE & TIME",
      render: (row) => (
        <span className="text-xs text-stone-400">
          {new Date(row.createdAt).toLocaleString("en-IN", {
            day: "2-digit",
            month: "short",
            year: "numeric",
            hour: "2-digit",
            minute: "2-digit",
          })}
        </span>
      ),
    },
    {
      key: "customer",
      header: "CUSTOMER / TABLE",
      render: (row) => (
        <div>
          <p className="font-semibold text-stone-100">
            {row.customer || "Walk-in"}
          </p>
          <p className="text-xs text-stone-500">
            {row.orderType || "Dine-in"}
            {row.table ? ` • ${row.table}` : ""}
          </p>
        </div>
      ),
    },
    {
      key: "items",
      header: "ITEMS",
      render: (row) => (
        <span className="text-xs text-stone-300">
          {(row.lineItems || []).reduce((sum, i) => sum + (i.qty || 1), 0)} items
        </span>
      ),
    },
    {
      key: "payment",
      header: "PAYMENT",
      render: (row) => (
        <span className="rounded-lg border border-white/10 bg-[#1e1815] px-2.5 py-1 text-xs font-medium text-stone-200">
          {row.payment || "UPI"}
        </span>
      ),
    },
    {
      key: "amount",
      header: "TOTAL",
      render: (row) => (
        <span className="font-bold tabular-nums text-stone-100">
          ₹{Math.round(Number(row.amount) || 0).toLocaleString("en-IN")}
        </span>
      ),
    },
    {
      key: "actions",
      header: <div className="text-right">RECEIPT</div>,
      render: (row) => (
        <div className="flex justify-end">
          <button
            type="button"
            onClick={() => setSelectedBill(row)}
            className="inline-flex items-center gap-1.5 rounded-lg border border-white/10 bg-[#1e1815] px-3 py-1.5 text-xs font-semibold text-stone-200 transition hover:bg-white/10"
          >
            <Eye className="h-3.5 w-3.5 text-[#f0643b]" />
            <span>View</span>
          </button>
        </div>
      ),
    },
  ];

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-bold text-stone-100">Bill History</h1>
          <p className="mt-1 text-sm text-stone-400">
            Search past settled invoices and reprint customer receipts.
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          <div className="relative">
            <Calendar className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-stone-400" />
            <input
              type="date"
              value={dateFilter}
              onChange={(e) => setDateFilter(e.target.value)}
              className="rounded-xl border border-white/10 bg-[#161210] py-2 pl-10 pr-3 text-xs font-semibold text-stone-200 focus:border-[#f0643b] focus:outline-none"
            />
          </div>
          {dateFilter && (
            <button
              type="button"
              onClick={() => setDateFilter("")}
              className="rounded-xl border border-white/10 bg-[#161210] px-3 py-2 text-xs text-stone-400 hover:text-stone-200"
            >
              Clear
            </button>
          )}
        </div>
      </div>

      {/* 4 KPI Cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <div className="flex items-center gap-4 rounded-2xl border border-white/10 bg-[#161210] p-5">
          <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-[#f0643b]/15 text-[#f0643b]">
            <Receipt className="h-6 w-6" />
          </div>
          <div>
            <p className="text-xs font-medium text-stone-400">Settled Bills</p>
            <p className="mt-1 text-2xl font-bold tabular-nums text-stone-100">
              {summary.count}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-4 rounded-2xl border border-white/10 bg-[#161210] p-5">
          <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-emerald-500/15 text-emerald-400">
            <CreditCard className="h-6 w-6" />
          </div>
          <div>
            <p className="text-xs font-medium text-stone-400">Billed Value</p>
            <p className="mt-1 text-2xl font-bold tabular-nums text-stone-100">
              ₹{Math.round(summary.totalAmount).toLocaleString("en-IN")}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-4 rounded-2xl border border-white/10 bg-[#161210] p-5">
          <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-amber-500/15 text-amber-400">
            <Banknote className="h-6 w-6" />
          </div>
          <div>
            <p className="text-xs font-medium text-stone-400">Cash Collected</p>
            <p className="mt-1 text-2xl font-bold tabular-nums text-stone-100">
              ₹{Math.round(summary.cashTotal).toLocaleString("en-IN")}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-4 rounded-2xl border border-white/10 bg-[#161210] p-5">
          <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-sky-500/15 text-sky-400">
            <QrCode className="h-6 w-6" />
          </div>
          <div>
            <p className="text-xs font-medium text-stone-400">UPI / Card Collected</p>
            <p className="mt-1 text-2xl font-bold tabular-nums text-stone-100">
              ₹{Math.round(summary.digitalTotal).toLocaleString("en-IN")}
            </p>
          </div>
        </div>
      </div>

      {/* Filters + Table */}
      <div className="overflow-hidden rounded-2xl border border-white/10 bg-[#161210]">
        <div className="flex flex-col justify-between gap-4 border-b border-white/10 p-4 sm:flex-row sm:items-center">
          <div className="flex flex-wrap gap-2">
            {PAYMENT_TABS.map((tab) => (
              <button
                key={tab}
                type="button"
                onClick={() => setPaymentFilter(tab)}
                className={`rounded-xl px-4 py-2 text-xs font-semibold transition ${
                  paymentFilter === tab
                    ? "border border-[#f0643b]/60 bg-[#3a2218] text-[#f0643b]"
                    : "border border-white/10 bg-[#120e0c] text-stone-400 hover:text-stone-200"
                }`}
              >
                {tab}
              </button>
            ))}
          </div>

          <div className="relative">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-stone-400" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search #RP- ID, customer, table..."
              className="w-full rounded-xl border border-white/10 bg-[#120e0c] py-2 pl-9 pr-4 text-sm text-stone-200 placeholder-stone-500 focus:border-[#f0643b] focus:outline-none sm:w-72"
            />
          </div>
        </div>

        <DataTable
          key={`${paymentFilter}-${dateFilter}-${searchQuery}`}
          columns={columns}
          data={filteredBills}
          emptyMessage={
            loading ? "Loading bill history..." : "No settled bills found."
          }
        />
      </div>

      {/* Receipt Preview & Print Modal */}
      {selectedBill && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4">
          <div className="w-full max-w-sm rounded-2xl border border-white/10 bg-[#161210] p-6 text-stone-100">
            <div className="flex items-start justify-between border-b border-white/10 pb-4">
              <div>
                <p className="text-xs font-semibold uppercase tracking-wider text-[#f0643b]">
                  Invoice {selectedBill.id}
                </p>
                <p className="mt-1 text-xs text-stone-400">
                  {new Date(selectedBill.createdAt).toLocaleString("en-IN")}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSelectedBill(null)}
                className="rounded-lg p-1 text-stone-400 hover:bg-white/10 hover:text-white"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="mt-4 space-y-1 text-xs text-stone-400">
              <p>
                Customer:{" "}
                <span className="font-semibold text-stone-200">
                  {selectedBill.customer || "Walk-in"}
                </span>
              </p>
              <p>
                Order Type:{" "}
                <span className="font-semibold text-stone-200">
                  {selectedBill.orderType || "Dine-in"}
                  {selectedBill.table ? ` (${selectedBill.table})` : ""}
                </span>
              </p>
              <p>
                Payment:{" "}
                <span className="font-semibold text-stone-200">
                  {selectedBill.payment || "UPI"}
                </span>
              </p>
            </div>

            <div className="mt-4 divide-y divide-white/5 border-y border-white/10 py-2 text-xs">
              {(selectedBill.lineItems || []).map((item, idx) => (
                <div key={idx} className="flex justify-between py-2">
                  <span className="text-stone-200">
                    {item.name} × {item.qty}
                  </span>
                  <span className="font-semibold tabular-nums text-stone-100">
                    ₹{((item.price || 0) * (item.qty || 1)).toLocaleString("en-IN")}
                  </span>
                </div>
              ))}
            </div>

            <div className="mt-4 flex items-center justify-between text-base font-bold">
              <span>Grand Total</span>
              <span className="tabular-nums text-emerald-400">
                ₹{Math.round(Number(selectedBill.amount) || 0).toLocaleString("en-IN")}
              </span>
            </div>

            <div className="mt-6 flex gap-2">
              <button
                type="button"
                onClick={() => setSelectedBill(null)}
                className="flex-1 rounded-xl border border-white/10 py-2.5 text-xs font-semibold text-stone-300 hover:bg-white/5"
              >
                Close
              </button>
              <button
                type="button"
                onClick={() => window.print()}
                className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl bg-[#f0643b] py-2.5 text-xs font-semibold text-white hover:bg-[#d9532c]"
              >
                <Printer className="h-3.5 w-3.5" />
                <span>Print Receipt</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}