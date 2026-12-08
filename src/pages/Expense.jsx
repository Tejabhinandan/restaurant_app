import { useState, useEffect, useMemo, useCallback } from "react";
import { BarChart2, Calendar, CircleDollarSign, FileText, Plus, Search, Trash2 } from "lucide-react";
import api from "@/api/axiosClient";
import DataTable from "@/components/ui/DataTable";

const EXPENSE_CATEGORIES = [
  "Purchases",
  "Electricity",
  "Gas & Fuel",
  "Packaging",
  "Staff & Wages",
  "Rent & Maintenance",
  "Miscellaneous",
];

const PAYMENT_MODES = ["Cash", "UPI", "Card", "Bank Transfer"];

export default function Expenses() {
  const [expenses, setExpenses] = useState([]);
  const [loading, setLoading] = useState(true);
  const [dateFilter, setDateFilter] = useState("today"); // "today" | "week" | "month" | "all"
  const [searchQuery, setSearchQuery] = useState("");

  // Add / Edit Modal State
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingExpense, setEditingExpense] = useState(null);
  const [description, setDescription] = useState("");
  const [category, setCategory] = useState("Purchases");
  const [amount, setAmount] = useState("");
  const [paymentMode, setPaymentMode] = useState("Cash");
  const [expenseDate, setExpenseDate] = useState(
    () => new Date().toISOString().split("T")[0]
  );

  const fetchExpenses = useCallback(async () => {
    try {
      const { data } = await api.get("/expenses");
      setExpenses(Array.isArray(data) ? data : []);
    } catch (err) {
      console.error("Failed to fetch expenses:", err);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchExpenses();
  }, [fetchExpenses]);

  // Formatted today label for dropdown (e.g., "Today, 08 Dec 2026")
  const todayLabel = useMemo(() => {
    const formatted = new Date().toLocaleDateString("en-GB", {
      day: "2-digit",
      month: "short",
      year: "numeric",
    });
    return `Today, ${formatted}`;
  }, []);

  // Filter by selected date range + search query
  const filteredExpenses = useMemo(() => {
    const now = new Date();
    const todayStr = now.toDateString();

    const startOfWeek = new Date(now);
    startOfWeek.setDate(now.getDate() - 7);
    startOfWeek.setHours(0, 0, 0, 0);

    const q = searchQuery.trim().toLowerCase();

    return expenses.filter((exp) => {
      const d = new Date(exp.expenseDate);

      let matchesDate = true;
      if (dateFilter === "today") {
        matchesDate = d.toDateString() === todayStr;
      } else if (dateFilter === "week") {
        matchesDate = d >= startOfWeek;
      } else if (dateFilter === "month") {
        matchesDate =
          d.getMonth() === now.getMonth() && d.getFullYear() === now.getFullYear();
      }

      const matchesSearch =
        !q ||
        (exp.description || "").toLowerCase().includes(q) ||
        (exp.category || "").toLowerCase().includes(q);

      return matchesDate && matchesSearch;
    });
  }, [expenses, dateFilter, searchQuery]);

  // 3 KPI Cards: Total expenses, Entries, Largest category
  const kpis = useMemo(() => {
  const now = new Date();
  const todayStr = now.toDateString();

  const startOfWeek = new Date(now);
  startOfWeek.setDate(now.getDate() - 7);
  startOfWeek.setHours(0, 0, 0, 0);

  const curMonth = now.getMonth();
  const curYear = now.getFullYear();

  const prevMonthDate = new Date(curYear, curMonth - 1, 1);
  const prevMonth = prevMonthDate.getMonth();
  const prevYear = prevMonthDate.getFullYear();

  let todayTotal = 0;
  let weekTotal = 0;
  let monthTotal = 0;
  let lastMonthTotal = 0;

  expenses.forEach((item) => {
    const d = new Date(item.expenseDate);
    const amt = Number(item.amount) || 0;

    if (d.toDateString() === todayStr) {
      todayTotal += amt;
    }
    if (d >= startOfWeek) {
      weekTotal += amt;
    }
    if (d.getMonth() === curMonth && d.getFullYear() === curYear) {
      monthTotal += amt;
    }
    if (d.getMonth() === prevMonth && d.getFullYear() === prevYear) {
      lastMonthTotal += amt;
    }
  });

  let vsLastMonthLabel = "0.0%";
  if (lastMonthTotal > 0) {
    const pct = ((monthTotal - lastMonthTotal) / lastMonthTotal) * 100;
    const sign = pct > 0 ? "+" : "";
    vsLastMonthLabel = `${sign}${pct.toFixed(1)}%`;
  } else if (monthTotal > 0) {
    vsLastMonthLabel = "+100.0%";
  }

  return {
    todayTotal,
    weekTotal,
    monthTotal,
    vsLastMonthLabel,
  };
}, [expenses]);

  // Modal Open Helpers
  const openAddModal = () => {
    setEditingExpense(null);
    setDescription("");
    setCategory("Purchases");
    setAmount("");
    setPaymentMode("Cash");
    setExpenseDate(new Date().toISOString().split("T")[0]);
    setIsModalOpen(true);
  };

  const openEditModal = (row) => {
    setEditingExpense(row);
    setDescription(row.description || "");
    setCategory(row.category || "Purchases");
    setAmount(String(row.amount || ""));
    setPaymentMode(row.paymentMode || "Cash");
    setExpenseDate(
      row.expenseDate
        ? new Date(row.expenseDate).toISOString().split("T")[0]
        : new Date().toISOString().split("T")[0]
    );
    setIsModalOpen(true);
  };

  const handleSave = async (e) => {
    e.preventDefault();
    const payload = {
      description: description.trim(),
      category,
      amount: Number(amount),
      paymentMode,
      expenseDate,
    };

    if (editingExpense) {
      const { data: updated } = await api.put(
        `/expenses/${editingExpense._id}`,
        payload
      );
      setExpenses((prev) =>
        prev.map((item) => (item._id === updated._id ? updated : item))
      );
    } else {
      const { data: created } = await api.post("/expenses", payload);
      setExpenses((prev) =>
        [created, ...prev].sort(
          (a, b) => new Date(b.expenseDate) - new Date(a.expenseDate)
        )
      );
    }

    setIsModalOpen(false);
  };

  const handleDelete = async () => {
    if (!editingExpense) return;
    await api.delete(`/expenses/${editingExpense._id}`);
    setExpenses((prev) => prev.filter((item) => item._id !== editingExpense._id));
    setIsModalOpen(false);
  };

  const columns = [
    {
      key: "date",
      header: "DATE",
      render: (row) => (
        <span className="text-xs text-stone-400">
          {row.expenseDate
            ? new Date(row.expenseDate).toLocaleDateString("en-IN", {
                day: "2-digit",
                month: "short",
                year: "numeric",
              })
            : "—"}
        </span>
      ),
    },
    {
      key: "description",
      header: "DESCRIPTION",
      render: (row) => (
        <span className="font-semibold text-stone-100">{row.description}</span>
      ),
    },
    {
      key: "category",
      header: "CATEGORY",
      render: (row) => <span className="text-stone-300">{row.category}</span>,
    },
    {
      key: "amount",
      header: "AMOUNT",
      render: (row) => (
        <span className="font-semibold tabular-nums text-[#f0643b]">
          ₹{(Number(row.amount) || 0).toLocaleString("en-IN")}
        </span>
      ),
    },
    {
      key: "actions",
      header: "",
      render: (row) => (
        <div className="flex justify-end">
          {row.isAutoSynced ? (
            <span className="text-xs text-stone-500">Inventory</span>
          ) : (
            <button
              type="button"
              onClick={() => openEditModal(row)}
              className="text-xs font-semibold text-[#f0643b] transition hover:text-[#ff7e59]"
            >
              Edit
            </button>
          )}
        </div>
      ),
    },
  ];

  return (
    <div className="space-y-6">
     {/* Page Header */}
   <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
     <div>
       <h1 className="text-2xl font-bold text-stone-100">Expenses</h1>
       <p className="mt-1 text-sm text-stone-400">
         Track restaurant operating expenses and vendor payments.
       </p>
     </div>

     <div className="flex items-center gap-3">
       {/* Date Range Dropdown */}
       <div className="relative">
         <Calendar className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-stone-400" />
         <select
           value={dateFilter}
           onChange={(e) => setDateFilter(e.target.value)}
           className="appearance-none rounded-xl border border-white/10 bg-[#161210] py-2.5 pl-10 pr-8 text-xs font-semibold text-stone-200 focus:border-[#f0643b] focus:outline-none"
         >
           <option value="today">{todayLabel}</option>
           <option value="week">Last 7 Days</option>
           <option value="month">This Month</option>
           <option value="all">All Time</option>
         </select>
       </div>

       {/* Add Expense Button */}
       <button
         type="button"
         onClick={openAddModal}
         className="inline-flex items-center gap-2 rounded-xl bg-[#f0643b] px-4 py-2.5 text-xs font-semibold text-white transition hover:bg-[#d9532c]"
       >
         <Plus className="h-4 w-4" />
         <span>Add expense</span>
       </button>
     </div>
   </div>

   {/* 4 Icon-Badged KPI Summary Cards */}
   <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
     <div className="flex items-center gap-4 rounded-2xl border border-white/10 bg-[#161210] p-5">
       <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-rose-500/15 text-rose-400">
         <CircleDollarSign className="h-6 w-6" />
       </div>
       <div>
         <p className="text-xs font-medium text-stone-400">Expenses Today</p>
         <p className="mt-1 text-2xl font-bold tabular-nums text-stone-100">
           ₹{Math.round(kpis.todayTotal).toLocaleString("en-IN")}
         </p>
       </div>
     </div>

     <div className="flex items-center gap-4 rounded-2xl border border-white/10 bg-[#161210] p-5">
       <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-[#f0643b]/15 text-[#f0643b]">
         <Calendar className="h-6 w-6" />
       </div>
       <div>
         <p className="text-xs font-medium text-stone-400">This Week</p>
         <p className="mt-1 text-2xl font-bold tabular-nums text-stone-100">
           ₹{Math.round(kpis.weekTotal).toLocaleString("en-IN")}
         </p>
       </div>
     </div>

     <div className="flex items-center gap-4 rounded-2xl border border-white/10 bg-[#161210] p-5">
       <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-sky-500/15 text-sky-400">
         <FileText className="h-6 w-6" />
       </div>
       <div>
         <p className="text-xs font-medium text-stone-400">This Month</p>
         <p className="mt-1 text-2xl font-bold tabular-nums text-stone-100">
           ₹{Math.round(kpis.monthTotal).toLocaleString("en-IN")}
         </p>
       </div>
     </div>

     <div className="flex items-center gap-4 rounded-2xl border border-white/10 bg-[#161210] p-5">
       <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-rose-500/15 text-rose-400">
         <BarChart2 className="h-6 w-6" />
       </div>
       <div>
         <p className="text-xs font-medium text-stone-400">vs Last Month</p>
         <p className="mt-1 text-2xl font-bold tabular-nums text-stone-100">
           {kpis.vsLastMonthLabel}
         </p>
       </div>
     </div>
   </div>

      {/* Expense Register Card */}
      <div className="overflow-hidden rounded-2xl border border-white/10 bg-[#161210]">
        <div className="flex flex-col justify-between gap-4 border-b border-white/10 px-6 py-4 sm:flex-row sm:items-center">
          <h2 className="text-base font-bold text-stone-100">Expense register</h2>

          <div className="relative">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-stone-400" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search..."
              className="w-full rounded-xl border border-white/10 bg-[#120e0c] py-2 pl-9 pr-4 text-sm text-stone-200 placeholder-stone-500 focus:border-[#f0643b] focus:outline-none sm:w-64"
            />
          </div>
        </div>

        <DataTable
          key={`${dateFilter}-${searchQuery}`}
          columns={columns}
          data={filteredExpenses}
          emptyMessage={
            loading ? "Loading expenses..." : "No expenses recorded for this period."
          }
        />
      </div>

      {/* Add / Edit Expense Modal */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4">
          <form
            onSubmit={handleSave}
            className="w-full max-w-md space-y-4 rounded-2xl border border-white/10 bg-[#161210] p-6"
          >
            <h2 className="text-lg font-bold text-stone-100">
              {editingExpense ? "Edit Expense" : "Add Expense"}
            </h2>

            <div>
              <label className="text-xs text-stone-400">Description</label>
              <input
                type="text"
                required
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="e.g., Electricity, Kitchen supplies, Fresh vegetables"
                className="mt-1 w-full rounded-xl border border-white/10 bg-[#120e0c] px-3.5 py-2.5 text-sm text-stone-100 focus:border-[#f0643b] focus:outline-none"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="text-xs text-stone-400">Category</label>
                <select
                  value={category}
                  onChange={(e) => setCategory(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-white/10 bg-[#120e0c] px-3 py-2.5 text-sm text-stone-100 focus:outline-none"
                >
                  {EXPENSE_CATEGORIES.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="text-xs text-stone-400">Amount (₹)</label>
                <input
                  type="number"
                  step="any"
                  min="1"
                  required
                  value={amount}
                  onChange={(e) => setAmount(e.target.value)}
                  placeholder="850"
                  className="mt-1 w-full rounded-xl border border-white/10 bg-[#120e0c] px-3.5 py-2.5 text-sm text-stone-100 focus:border-[#f0643b] focus:outline-none"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="text-xs text-stone-400">Payment Mode</label>
                <select
                  value={paymentMode}
                  onChange={(e) => setPaymentMode(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-white/10 bg-[#120e0c] px-3 py-2.5 text-sm text-stone-100 focus:outline-none"
                >
                  {PAYMENT_MODES.map((m) => (
                    <option key={m} value={m}>
                      {m}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="text-xs text-stone-400">Date</label>
                <input
                  type="date"
                  required
                  value={expenseDate}
                  onChange={(e) => setExpenseDate(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-white/10 bg-[#120e0c] px-3 py-2.5 text-sm text-stone-100 focus:outline-none"
                />
              </div>
            </div>

            <div className="flex items-center justify-between pt-2">
              {editingExpense ? (
                <button
                  type="button"
                  onClick={handleDelete}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-rose-500/30 bg-rose-500/10 px-3.5 py-2 text-xs font-semibold text-rose-400 hover:bg-rose-500/20"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                  <span>Delete</span>
                </button>
              ) : (
                <div />
              )}

              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="rounded-xl border border-white/10 px-4 py-2 text-xs font-semibold text-stone-300"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="rounded-xl bg-[#f0643b] px-4 py-2 text-xs font-semibold text-white"
                >
                  {editingExpense ? "Update" : "Save"}
                </button>
              </div>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}