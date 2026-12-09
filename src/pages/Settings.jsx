import { useState, useEffect } from "react";
import { Store, Receipt, Percent, Save, CheckCircle2 } from "lucide-react";
import api from "@/api/axiosClient";

export default function Settings() {
  const [form, setForm] = useState({
    restaurantName: "RestaurantPro",
    branchName: "Main Outlet",
    ownerName: "Admin",
    phone: "",
    email: "",
    address: "",
    gstin: "",
    taxRate: 5,
    isRestaurantOpen: true,
    shiftStartTime: "10:00 AM",
    receiptHeader: "Welcome! Freshly prepared to order.",
    receiptFooter: "Thank you for dining with us! Visit again.",
  });
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    const loadSettings = async () => {
      try {
        const { data } = await api.get("/settings");
        if (data) {
          setForm((prev) => ({ ...prev, ...data }));
        }
      } catch (err) {
        console.error("Failed to load settings:", err);
      } finally {
        setLoading(false);
      }
    };
    loadSettings();
  }, []);

  const handleChange = (field, value) => {
    setForm((prev) => ({ ...prev, [field]: value }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const { data } = await api.put("/settings", {
        ...form,
        taxRate: Number(form.taxRate) || 0,
      });
      setForm((prev) => ({ ...prev, ...data }));
    } finally {
      setSaving(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      {/* Header */}
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-bold text-stone-100">Restaurant Settings</h1>
          <p className="mt-1 text-sm text-stone-400">
            Configure outlet identity, GST tax rates, and customer receipt formatting.
          </p>
        </div>

        <button
          type="submit"
          disabled={loading || saving}
          className="inline-flex items-center gap-2 rounded-xl bg-[#f0643b] px-5 py-2.5 text-xs font-semibold text-white transition hover:bg-[#d9532c] disabled:opacity-40"
        >
          <Save className="h-4 w-4" />
          <span>{saving ? "Saving..." : "Save Settings"}</span>
        </button>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Left 7 Cols: Outlet & Tax Settings */}
        <div className="space-y-6 lg:col-span-7">
          {/* Outlet Profile Card */}
          <div className="space-y-4 rounded-2xl border border-white/10 bg-[#161210] p-6">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#f0643b]/15 text-[#f0643b]">
                  <Store className="h-5 w-5" />
                </div>
                <div>
                  <h2 className="text-base font-bold text-stone-100">Outlet Profile</h2>
                  <p className="text-xs text-stone-400">
                    Shown on dashboards, reports, and printed bills
                  </p>
                </div>
              </div>

              {/* Restaurant Open/Closed Toggle */}
              <button
                type="button"
                onClick={() =>
                  handleChange("isRestaurantOpen", !form.isRestaurantOpen)
                }
                className={`inline-flex items-center gap-2 rounded-full border px-3.5 py-1.5 text-xs font-semibold transition ${
                  form.isRestaurantOpen
                    ? "border-emerald-500/30 bg-emerald-500/15 text-emerald-400"
                    : "border-rose-500/30 bg-rose-500/15 text-rose-400"
                }`}
              >
                <span
                  className={`h-2 w-2 rounded-full ${
                    form.isRestaurantOpen ? "bg-emerald-400" : "bg-rose-400"
                  }`}
                />
                <span>
                  {form.isRestaurantOpen ? "Restaurant Open" : "Restaurant Closed"}
                </span>
              </button>
            </div>

            <div className="grid grid-cols-1 gap-4 pt-2 sm:grid-cols-2">
              <div>
                <label className="text-xs text-stone-400">Restaurant Name</label>
                <input
                  type="text"
                  required
                  value={form.restaurantName}
                  onChange={(e) => handleChange("restaurantName", e.target.value)}
                  className="mt-1 w-full rounded-xl border border-white/10 bg-[#120e0c] px-3.5 py-2.5 text-sm text-stone-100 focus:border-[#f0643b] focus:outline-none"
                />
              </div>

              <div>
                <label className="text-xs text-stone-400">Branch / Outlet</label>
                <input
                  type="text"
                  value={form.branchName}
                  onChange={(e) => handleChange("branchName", e.target.value)}
                  className="mt-1 w-full rounded-xl border border-white/10 bg-[#120e0c] px-3.5 py-2.5 text-sm text-stone-100 focus:border-[#f0643b] focus:outline-none"
                />
              </div>

              <div>
                <label className="text-xs text-stone-400">Owner / Manager Name</label>
                <input
                  type="text"
                  value={form.ownerName}
                  onChange={(e) => handleChange("ownerName", e.target.value)}
                  className="mt-1 w-full rounded-xl border border-white/10 bg-[#120e0c] px-3.5 py-2.5 text-sm text-stone-100 focus:border-[#f0643b] focus:outline-none"
                />
              </div>

              <div>
                <label className="text-xs text-stone-400">Contact Phone</label>
                <input
                  type="text"
                  value={form.phone}
                  onChange={(e) => handleChange("phone", e.target.value)}
                  placeholder="+91 98765 43210"
                  className="mt-1 w-full rounded-xl border border-white/10 bg-[#120e0c] px-3.5 py-2.5 text-sm text-stone-100 focus:border-[#f0643b] focus:outline-none"
                />
              </div>

              <div className="sm:col-span-2">
                <label className="text-xs text-stone-400">Outlet Address</label>
                <input
                  type="text"
                  value={form.address}
                  onChange={(e) => handleChange("address", e.target.value)}
                  placeholder="Street, Area, Bengaluru, Karnataka"
                  className="mt-1 w-full rounded-xl border border-white/10 bg-[#120e0c] px-3.5 py-2.5 text-sm text-stone-100 focus:border-[#f0643b] focus:outline-none"
                />
              </div>
            </div>
          </div>

          {/* Tax & Shift Settings Card */}
          <div className="space-y-4 rounded-2xl border border-white/10 bg-[#161210] p-6">
            <div className="flex items-center gap-2.5">
              <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-sky-500/15 text-sky-400">
                <Percent className="h-5 w-5" />
              </div>
              <div>
                <h2 className="text-base font-bold text-stone-100">
                  Tax &amp; Shift Operations
                </h2>
                <p className="text-xs text-stone-400">
                  GST registration and daily opening hours
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 gap-4 pt-2 sm:grid-cols-3">
              <div>
                <label className="text-xs text-stone-400">GSTIN (Optional)</label>
                <input
                  type="text"
                  value={form.gstin}
                  onChange={(e) =>
                    handleChange("gstin", e.target.value.toUpperCase())
                  }
                  placeholder="29ABCDE1234F1Z5"
                  className="mt-1 w-full rounded-xl border border-white/10 bg-[#120e0c] px-3.5 py-2.5 text-sm uppercase text-stone-100 focus:border-[#f0643b] focus:outline-none"
                />
              </div>

              <div>
                <label className="text-xs text-stone-400">Default GST (%)</label>
                <input
                  type="number"
                  step="any"
                  min="0"
                  max="100"
                  value={form.taxRate}
                  onChange={(e) => handleChange("taxRate", e.target.value)}
                  className="mt-1 w-full rounded-xl border border-white/10 bg-[#120e0c] px-3.5 py-2.5 text-sm text-stone-100 focus:border-[#f0643b] focus:outline-none"
                />
              </div>

              <div>
                <label className="text-xs text-stone-400">Shift Start Time</label>
                <input
                  type="text"
                  value={form.shiftStartTime}
                  onChange={(e) => handleChange("shiftStartTime", e.target.value)}
                  placeholder="10:00 AM"
                  className="mt-1 w-full rounded-xl border border-white/10 bg-[#120e0c] px-3.5 py-2.5 text-sm text-stone-100 focus:border-[#f0643b] focus:outline-none"
                />
              </div>
            </div>
          </div>
        </div>

        {/* Right 5 Cols: Receipt Customization & Live Preview */}
        <div className="space-y-6 lg:col-span-5">
          <div className="space-y-4 rounded-2xl border border-white/10 bg-[#161210] p-6">
            <div className="flex items-center gap-2.5">
              <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-500/15 text-emerald-400">
                <Receipt className="h-5 w-5" />
              </div>
              <div>
                <h2 className="text-base font-bold text-stone-100">
                  Receipt Customization
                </h2>
                <p className="text-xs text-stone-400">
                  Header &amp; footer notes printed on customer invoices
                </p>
              </div>
            </div>

            <div>
              <label className="text-xs text-stone-400">Receipt Top Tagline</label>
              <input
                type="text"
                value={form.receiptHeader}
                onChange={(e) => handleChange("receiptHeader", e.target.value)}
                className="mt-1 w-full rounded-xl border border-white/10 bg-[#120e0c] px-3.5 py-2.5 text-sm text-stone-100 focus:border-[#f0643b] focus:outline-none"
              />
            </div>

            <div>
              <label className="text-xs text-stone-400">Receipt Footer Message</label>
              <textarea
                rows={2}
                value={form.receiptFooter}
                onChange={(e) => handleChange("receiptFooter", e.target.value)}
                className="mt-1 w-full rounded-xl border border-white/10 bg-[#120e0c] p-3 text-sm text-stone-100 focus:border-[#f0643b] focus:outline-none"
              />
            </div>

            {/* Live Thermal Receipt Preview */}
            <div className="rounded-xl border border-dashed border-white/15 bg-[#120e0c] p-5 text-center font-mono text-xs text-stone-300">
              <p className="text-sm font-bold uppercase text-stone-100">
                {form.restaurantName || "RestaurantPro"}
              </p>
              {form.branchName && (
                <p className="text-[11px] text-stone-400">{form.branchName}</p>
              )}
              {form.address && (
                <p className="mt-0.5 text-[11px] text-stone-500">{form.address}</p>
              )}
              {form.phone && (
                <p className="text-[11px] text-stone-500">Tel: {form.phone}</p>
              )}
              {form.gstin && (
                <p className="mt-1 text-[11px] text-stone-400">
                  GSTIN: {form.gstin}
                </p>
              )}

              <div className="my-3 border-t border-dashed border-white/15 pt-2 text-[11px] text-stone-400">
                {form.receiptHeader}
              </div>

              <div className="flex justify-between py-1 text-[11px]">
                <span>Sample Bill #RP-1001</span>
                <span>₹420</span>
              </div>

              <div className="mt-3 border-t border-dashed border-white/15 pt-3 text-[11px] text-stone-400">
                {form.receiptFooter}
              </div>

              <div className="mt-3 inline-flex items-center gap-1 text-[10px] text-emerald-400">
                <CheckCircle2 className="h-3 w-3" />
                <span>Live Receipt Preview</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </form>
  );
}