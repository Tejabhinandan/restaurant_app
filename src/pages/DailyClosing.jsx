import { useState, useEffect, useCallback, useMemo } from "react";
import {
  Wallet,
  Banknote,
  QrCode,
  CreditCard,
  CircleDollarSign,
  Clock,
  Bell,
  Calendar,
} from "lucide-react";
import api from "@/api/axiosClient";

export default function DailyClosing() {
  const [selectedDate, setSelectedDate] = useState(
    () => new Date().toISOString().split("T")[0]
  );
  const [summary, setSummary] = useState(null);
  const [loading, setLoading] = useState(true);

  const [openingCash, setOpeningCash] = useState("5000");
  const [actualCashCounted, setActualCashCounted] = useState("");
  const [notes, setNotes] = useState("");

  const fetchSummary = useCallback(async (dateStr) => {
    setLoading(true);
    try {
      const { data } = await api.get(`/closings/summary?date=${dateStr}`);
      setSummary(data);

      if (data.existingClosing) {
        setOpeningCash(String(data.existingClosing.openingCash ?? 0));
        setActualCashCounted(String(data.existingClosing.actualCashCounted ?? ""));
        setNotes(data.existingClosing.notes || "");
      } else {
        setOpeningCash("0");
        setActualCashCounted("");
        setNotes("");
      }
    } catch (err) {
      console.error("Failed to fetch closing summary:", err);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchSummary(selectedDate);
  }, [selectedDate, fetchSummary]);

  const formattedLongDate = useMemo(() => {
    return new Date(`${selectedDate}T00:00:00`).toLocaleDateString("en-GB", {
      weekday: "long",
      day: "numeric",
      month: "long",
      year: "numeric",
    });
  }, [selectedDate]);

  const expectedCash = useMemo(() => {
    if (!summary) return 0;
    return (
      (Number(openingCash) || 0) +
      (summary.cashSales || 0) -
      (summary.cashExpenses || 0)
    );
  }, [summary, openingCash]);

  const difference = useMemo(() => {
    const actual = actualCashCounted === "" ? 0 : Number(actualCashCounted);
    return actual - expectedCash;
  }, [actualCashCounted, expectedCash]);

  const handleConfirmClose = async (e) => {
    e.preventDefault();
    if (!summary || actualCashCounted === "") return;

    await api.post("/closings", {
      closingDate: selectedDate,
      openingCash: Number(openingCash) || 0,
      cashSales: summary.cashSales,
      upiSales: summary.upiSales,
      cardSales: summary.cardSales,
      totalSales: summary.totalSales,
      ordersCount: summary.ordersCount,
      cashExpenses: summary.cashExpenses,
      totalExpenses: summary.totalExpenses,
      actualCashCounted: Number(actualCashCounted),
      notes: notes.trim(),
    });

    fetchSummary(selectedDate);
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-bold text-stone-100">Daily Cash Closing</h1>
          <p className="mt-1 text-sm text-stone-400">
            Reconcile collections for {formattedLongDate}.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <div className="relative">
            <Calendar className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-stone-400" />
            <input
              type="date"
              value={selectedDate}
              onChange={(e) => setSelectedDate(e.target.value)}
              className="rounded-xl border border-white/10 bg-[#161210] py-2 pl-10 pr-3 text-xs font-semibold text-stone-200 focus:border-[#f0643b] focus:outline-none"
            />
          </div>

          <div className="inline-flex items-center gap-2 rounded-full border border-[#f0643b]/30 bg-[#2a1912] px-4 py-2 text-xs font-semibold text-[#f0643b]">
            <Clock className="h-3.5 w-3.5" />
            <span>
              {summary?.existingClosing ? "Shift closed" : "Shift open since 10:00 AM"}
            </span>
          </div>
        </div>
      </div>

      {/* Main Two-Column Grid (No Cash Denominations Card) */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Left: Sales Summary (7 cols) */}
        <div className="rounded-2xl border border-white/10 bg-[#161210] p-6 lg:col-span-7">
          <h2 className="text-base font-bold text-stone-100">Sales summary</h2>
          <p className="mt-1 text-xs text-stone-400">
            Automatically calculated from completed orders
          </p>

          <div className="mt-6 divide-y divide-white/5 text-sm">
            {/* Opening Cash (Editable inline) */}
            <div className="flex items-center justify-between py-4">
              <div className="flex items-center gap-3 text-stone-400">
                <Wallet className="h-4 w-4 text-stone-500" />
                <span>Opening cash</span>
              </div>
              <div className="flex items-center gap-1 font-semibold text-stone-100">
                <span>₹</span>
                <input
                  type="number"
                  min="0"
                  step="any"
                  value={openingCash}
                  onChange={(e) => setOpeningCash(e.target.value)}
                  className="w-24 rounded-lg border border-white/10 bg-[#120e0c] px-2.5 py-1 text-right text-sm font-semibold tabular-nums text-stone-100 focus:border-[#f0643b] focus:outline-none"
                />
              </div>
            </div>

            {/* Cash Sales */}
            <div className="flex items-center justify-between py-4">
              <div className="flex items-center gap-3 text-stone-400">
                <Banknote className="h-4 w-4 text-stone-500" />
                <span>Cash sales</span>
              </div>
              <span className="font-semibold tabular-nums text-emerald-400">
                + ₹{Math.round(summary?.cashSales || 0).toLocaleString("en-IN")}
              </span>
            </div>

            {/* UPI Sales */}
            <div className="flex items-center justify-between py-4">
              <div className="flex items-center gap-3 text-stone-400">
                <QrCode className="h-4 w-4 text-stone-500" />
                <span>UPI sales</span>
              </div>
              <span className="font-semibold tabular-nums text-stone-100">
                ₹{Math.round(summary?.upiSales || 0).toLocaleString("en-IN")}
              </span>
            </div>

            {/* Card Sales */}
            <div className="flex items-center justify-between py-4">
              <div className="flex items-center gap-3 text-stone-400">
                <CreditCard className="h-4 w-4 text-stone-500" />
                <span>Card sales</span>
              </div>
              <span className="font-semibold tabular-nums text-stone-100">
                ₹{Math.round(summary?.cardSales || 0).toLocaleString("en-IN")}
              </span>
            </div>

            {/* Cash Expenses */}
            <div className="flex items-center justify-between py-4">
              <div className="flex items-center gap-3 text-stone-400">
                <CircleDollarSign className="h-4 w-4 text-stone-500" />
                <span>Cash expenses</span>
              </div>
              <span className="font-semibold tabular-nums text-[#f0643b]">
                - ₹{Math.round(summary?.cashExpenses || 0).toLocaleString("en-IN")}
              </span>
            </div>

            {/* Expected Cash Balance */}
            <div className="flex items-center justify-between pt-5">
              <span className="text-base font-bold text-stone-100">
                Expected cash balance
              </span>
              <span className="text-lg font-bold tabular-nums text-stone-100">
                ₹{Math.round(expectedCash).toLocaleString("en-IN")}
              </span>
            </div>
          </div>
        </div>

        {/* Right: Close Cash Drawer (5 cols) */}
        <form
          onSubmit={handleConfirmClose}
          className="flex flex-col justify-between rounded-2xl border border-white/10 bg-[#161210] p-6 lg:col-span-5"
        >
          <div className="space-y-5">
            <div>
              <h2 className="text-base font-bold text-stone-100">Close cash drawer</h2>
              <p className="mt-1 text-xs text-stone-400">
                Enter actual amount and verify
              </p>
            </div>

            <div>
              <label className="text-xs font-medium text-stone-400">
                Actual cash balance
              </label>
              <input
                type="number"
                step="any"
                min="0"
                required
                value={actualCashCounted}
                onChange={(e) => setActualCashCounted(e.target.value)}
                placeholder="28500"
                className="mt-2 w-full rounded-xl border border-white/10 bg-[#120e0c] px-4 py-3.5 text-xl font-bold tabular-nums text-stone-100 focus:border-[#f0643b] focus:outline-none"
              />
            </div>

            {/* Cash Difference Highlight Box */}
            <div
              className={`flex items-center justify-between rounded-xl px-4 py-4 ${
                actualCashCounted === ""
                  ? "border border-white/10 bg-[#120e0c] text-stone-400"
                  : difference === 0
                  ? "bg-emerald-500/15 text-emerald-300"
                  : difference > 0
                  ? "bg-sky-500/15 text-sky-300"
                  : "bg-[#f6e8e6] text-rose-700"
              }`}
            >
              <div>
                <p className="text-xs font-semibold">Cash difference</p>
                <p className="mt-0.5 text-[11px] opacity-80">
                  {actualCashCounted === ""
                    ? "Enter counted cash"
                    : difference === 0
                    ? "Cash balanced"
                    : difference > 0
                    ? "Cash excess"
                    : "Cash short"}
                </p>
              </div>
              <span className="text-xl font-bold tabular-nums">
                {actualCashCounted === ""
                  ? "₹0"
                  : `${difference > 0 ? "+" : difference < 0 ? "-" : ""}₹${Math.abs(
                      Math.round(difference)
                    ).toLocaleString("en-IN")}`}
              </span>
            </div>

            <div>
              <label className="text-xs font-medium text-stone-400">Closing note</label>
              <textarea
                rows={3}
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Add any notes about the shift..."
                className="mt-2 w-full rounded-xl border border-white/10 bg-[#120e0c] p-3.5 text-sm text-stone-100 placeholder-stone-500 focus:border-[#f0643b] focus:outline-none"
              />
            </div>
          </div>

          <div className="mt-6 space-y-3">
            <button
              type="submit"
              disabled={loading}
              className="w-full rounded-xl bg-[#f0643b] py-3.5 text-sm font-semibold text-white transition hover:bg-[#d9532c] disabled:opacity-40"
            >
              Confirm &amp; close day
            </button>
            <p className="flex items-center justify-center gap-1.5 text-[11px] text-stone-500">
              <Bell className="h-3 w-3" />
              <span>Closing will lock today&apos;s cash transactions.</span>
            </p>
          </div>
        </form>
      </div>
    </div>
  );
}