import { useState, useMemo, useContext } from "react";
import {
  Box,
  Bell,
  Archive,
  Trash2,
  Search,
  Plus,
  PackagePlus,
  AlertOctagon,
} from "lucide-react";
import { InventoryContext } from "@/context/InventoryContext";
import { MenuContext } from "@/context/MenuContext";
import DataTable from "@/components/ui/DataTable";
import { formatStock, toBaseUnit } from "@/utils/unitFormat";

const VIEW_TABS = ["Stock", "Purchases", "Usage & Wastage", "Recipe Mapping"];
const CATEGORIES = [
  "Chicken",
  "Paneer",
  "Meat",
  "Dairy",
  "Grains",
  "Oils",
  "Vegetables",
  "Dry Goods",
  "Packaging",
  "Beverages",
];

export default function Inventory() {
  const {
    inventoryItems,
    logs,
    monthUsageValue,
    monthWastageValue,
    loading,
    addInventoryItem,
    adjustStock,
    logWastage,
    deleteInventoryItem,
  } = useContext(InventoryContext);

  const menuCtx = useContext(MenuContext);
  const menuItems = menuCtx?.menuItems || [];

  const [activeTab, setActiveTab] = useState("Stock");
  const [selectedCategory, setSelectedCategory] = useState("All");
  const [searchQuery, setSearchQuery] = useState("");

  // Add Ingredient Modal
  const [isAddOpen, setIsAddOpen] = useState(false);
  const [name, setName] = useState("");
  const [category, setCategory] = useState("Chicken");
  const [unitType, setUnitType] = useState("WEIGHT");
  const [displayUnit, setDisplayUnit] = useState("kg");
  const [initialQty, setInitialQty] = useState("");
  const [minQty, setMinQty] = useState("");
  const [unitPrice, setUnitPrice] = useState(""); // price per kg / L / pc

  // Restock & Min Limit Modal
  const [restockItem, setRestockItem] = useState(null);
  const [restockQty, setRestockQty] = useState("");
  const [restockMinQty, setRestockMinQty] = useState("");
  const [restockUnitPrice, setRestockUnitPrice] = useState("");
  const [restockUnit, setRestockUnit] = useState("kg");

  // Wastage Modal
  const [isWasteOpen, setIsWasteOpen] = useState(false);
  const [wasteItemId, setWasteItemId] = useState("");
  const [wasteUnit, setWasteUnit] = useState("g");
  const [wasteQty, setWasteQty] = useState("");
  const [wasteReason, setWasteReason] = useState("Spoiled / Expired");

  // --- KPI Calculations ---
  const totalStockValue = useMemo(
    () =>
      inventoryItems.reduce(
        (sum, item) => sum + (item.currentStock || 0) * (item.costPerBaseUnit || 0),
        0
      ),
    [inventoryItems]
  );

  const lowStockCount = useMemo(
    () =>
      inventoryItems.filter((item) => item.currentStock <= item.minStock).length,
    [inventoryItems]
  );

  // Convert price per display unit (e.g., ₹400/kg) to costPerBaseUnit (₹0.4/g)
  const toCostPerBaseUnit = (pricePerDisplayUnit, unit) => {
    const num = Number(pricePerDisplayUnit) || 0;
    return unit === "kg" || unit === "L" ? num / 1000 : num;
  };

  // --- Filtered Data per Tab ---
  const filteredStock = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return inventoryItems.filter((item) => {
      const matchCat = selectedCategory === "All" || item.category === selectedCategory;
      const matchSearch =
        !q ||
        item.name.toLowerCase().includes(q) ||
        item.category.toLowerCase().includes(q);
      return matchCat && matchSearch;
    });
  }, [inventoryItems, selectedCategory, searchQuery]);

  const purchaseLogs = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return logs.filter(
      (l) =>
        l.type === "PURCHASE" &&
        (!q ||
          l.ingredientName.toLowerCase().includes(q) ||
          (l.reference || "").toLowerCase().includes(q))
    );
  }, [logs, searchQuery]);

  const usageAndWastageLogs = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return logs.filter(
      (l) =>
        (l.type === "USAGE" || l.type === "WASTAGE") &&
        (!q ||
          l.ingredientName.toLowerCase().includes(q) ||
          (l.reference || "").toLowerCase().includes(q))
    );
  }, [logs, searchQuery]);

  const mappedRecipes = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return menuItems
      .filter((dish) => dish.recipe && dish.recipe.length > 0)
      .filter(
        (dish) =>
          !q ||
          dish.name.toLowerCase().includes(q) ||
          dish.category.toLowerCase().includes(q)
      );
  }, [menuItems, searchQuery]);

  // --- Handlers ---
  const handleUnitTypeChange = (type) => {
    setUnitType(type);
    setDisplayUnit(type === "WEIGHT" ? "kg" : type === "VOLUME" ? "L" : "pcs");
  };

  const handleCreateSubmit = async (e) => {
    e.preventDefault();
    await addInventoryItem({
      name: name.trim(),
      category,
      unitType,
      currentStock: toBaseUnit(initialQty || 0, displayUnit),
      minStock: toBaseUnit(minQty || 0, displayUnit),
      costPerBaseUnit: toCostPerBaseUnit(unitPrice, displayUnit),
    });
    setIsAddOpen(false);
    setName("");
    setInitialQty("");
    setMinQty("");
    setUnitPrice("");
  };

  const openRestockModal = (item) => {
    let defaultUnit = "pcs";
    if (item.unitType === "WEIGHT") defaultUnit = item.minStock >= 1000 ? "kg" : "g";
    else if (item.unitType === "VOLUME") defaultUnit = item.minStock >= 1000 ? "L" : "ml";

    const displayMin =
      defaultUnit === "kg" || defaultUnit === "L" ? item.minStock / 1000 : item.minStock;
    const displayCost =
      defaultUnit === "kg" || defaultUnit === "L"
        ? (item.costPerBaseUnit || 0) * 1000
        : item.costPerBaseUnit || 0;

    setRestockItem(item);
    setRestockQty("");
    setRestockUnit(defaultUnit);
    setRestockMinQty(String(displayMin));
    setRestockUnitPrice(displayCost ? String(Math.round(displayCost * 100) / 100) : "");
  };

  const handleRestockUnitToggle = (newUnit) => {
    if (newUnit.toLowerCase() === restockUnit.toLowerCase()) return;
    const isToSmall = newUnit === "g" || newUnit === "ml";
    const curMin = Number(restockMinQty) || 0;
    const curPrice = Number(restockUnitPrice) || 0;

    setRestockUnit(newUnit);
    setRestockMinQty(
      String(isToSmall ? Math.round(curMin * 1000) : Number((curMin / 1000).toFixed(3)))
    );
    if (restockUnitPrice !== "") {
      setRestockUnitPrice(
        String(isToSmall ? Number((curPrice / 1000).toFixed(4)) : Math.round(curPrice * 100) / 100)
      );
    }
  };

  const handleRestockSubmit = async (e) => {
    e.preventDefault();
    if (!restockItem) return;
    const deltaBase = restockQty ? toBaseUnit(restockQty, restockUnit) : 0;
    const minBase = restockMinQty !== "" ? toBaseUnit(restockMinQty, restockUnit) : undefined;
    const costBase =
      restockUnitPrice !== "" ? toCostPerBaseUnit(restockUnitPrice, restockUnit) : undefined;

    await adjustStock(restockItem._id, deltaBase, minBase, costBase, "Vendor Restock");
    setRestockItem(null);
  };

  const openWastageModal = () => {
    const first = inventoryItems[0];
    setWasteItemId(first?._id || "");
    setWasteUnit(first?.unitType === "WEIGHT" ? "g" : first?.unitType === "VOLUME" ? "ml" : "pcs");
    setWasteQty("");
    setWasteReason("Spoiled / Expired");
    setIsWasteOpen(true);
  };

  const handleWastageSubmit = async (e) => {
    e.preventDefault();
    if (!wasteItemId || !wasteQty) return;
    await logWastage(wasteItemId, toBaseUnit(wasteQty, wasteUnit), wasteReason);
    setIsWasteOpen(false);
  };

  // --- Table Columns ---
  const stockColumns = [
    {
      key: "name",
      header: "INGREDIENT",
      render: (item) => <span className="font-semibold text-stone-100">{item.name}</span>,
    },
    {
      key: "category",
      header: "CATEGORY",
      render: (item) => <span className="text-stone-400">{item.category}</span>,
    },
    {
      key: "currentStock",
      header: "CURRENT STOCK",
      render: (item) => (
        <span className="font-semibold tabular-nums text-stone-200">
          {formatStock(item.currentStock, item.unitType)}
        </span>
      ),
    },
    {
      key: "minStock",
      header: "REORDER AT",
      render: (item) => (
        <span className="tabular-nums text-stone-300">
          {formatStock(item.minStock, item.unitType)}
        </span>
      ),
    },
    {
      key: "stockValue",
      header: "STOCK VALUE",
      render: (item) => {
        const val = Math.round((item.currentStock || 0) * (item.costPerBaseUnit || 0));
        return (
          <span className="font-semibold tabular-nums text-stone-100">
            ₹{val.toLocaleString("en-IN")}
          </span>
        );
      },
    },
    {
      key: "status",
      header: "STATUS",
      render: (item) => {
        const isLow = item.currentStock <= item.minStock;
        return (
          <span
            className={`inline-flex rounded-full px-3 py-1 text-xs font-semibold ${
              isLow
                ? "bg-rose-500/15 text-rose-400"
                : "bg-emerald-500/15 text-emerald-400"
            }`}
          >
            {isLow ? "Low stock" : "In stock"}
          </span>
        );
      },
    },
    {
      key: "actions",
      header: <div className="text-right">ACTIONS</div>,
      render: (item) => (
        <div className="flex justify-end gap-2">
          <button
            type="button"
            onClick={() => openRestockModal(item)}
            className="inline-flex items-center gap-1 rounded-lg border border-white/10 bg-[#1e1815] px-2.5 py-1.5 text-xs font-semibold text-stone-200 hover:bg-white/10"
          >
            <PackagePlus className="h-3.5 w-3.5 text-[#f0643b]" />
            <span>Restock</span>
          </button>
          <button
            type="button"
            onClick={() => deleteInventoryItem(item._id)}
            className="rounded-lg p-1.5 text-stone-500 hover:bg-rose-500/10 hover:text-rose-400"
          >
            <Trash2 className="h-4 w-4" />
          </button>
        </div>
      ),
    },
  ];

  const logColumns = [
    {
      key: "date",
      header: "DATE & TIME",
      render: (row) => (
        <span className="text-xs text-stone-400">
          {new Date(row.createdAt).toLocaleString("en-IN", {
            day: "2-digit",
            month: "short",
            hour: "2-digit",
            minute: "2-digit",
          })}
        </span>
      ),
    },
    {
      key: "ingredientName",
      header: "INGREDIENT",
      render: (row) => <span className="font-semibold text-stone-100">{row.ingredientName}</span>,
    },
    {
      key: "type",
      header: "TYPE",
      render: (row) => (
        <span
          className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${
            row.type === "PURCHASE"
              ? "bg-emerald-500/15 text-emerald-400"
              : row.type === "WASTAGE"
              ? "bg-rose-500/15 text-rose-400"
              : "bg-sky-500/15 text-sky-400"
          }`}
        >
          {row.type}
        </span>
      ),
    },
    {
      key: "qty",
      header: "QUANTITY",
      render: (row) => (
        <span className="font-semibold tabular-nums text-stone-200">
          {row.type === "PURCHASE" ? "+" : "-"}
          {formatStock(row.qty, row.unitType)}
        </span>
      ),
    },
    {
      key: "totalValue",
      header: "VALUE",
      render: (row) => (
        <span className="font-semibold tabular-nums text-stone-100">
          ₹{Math.round(row.totalValue || 0).toLocaleString("en-IN")}
        </span>
      ),
    },
    {
      key: "reference",
      header: "REFERENCE / NOTE",
      render: (row) => <span className="text-xs text-stone-400">{row.reference || "—"}</span>,
    },
  ];

  const recipeColumns = [
    {
      key: "name",
      header: "MENU DISH",
      render: (dish) => <span className="font-semibold text-stone-100">{dish.name}</span>,
    },
    {
      key: "category",
      header: "CATEGORY",
      render: (dish) => <span className="text-stone-400">{dish.category}</span>,
    },
    {
      key: "ingredients",
      header: "MAPPED INGREDIENTS",
      render: (dish) => (
        <div className="flex flex-wrap gap-1.5">
          {dish.recipe.map((r, i) => {
            const inv = inventoryItems.find(
              (item) => String(item._id) === String(r.inventoryItemId?._id || r.inventoryItemId)
            );
            return (
              <span
                key={i}
                className="rounded-lg border border-white/10 bg-[#1e1815] px-2 py-0.5 text-xs text-stone-300"
              >
                {inv?.name || "Ingredient"}:{" "}
                <strong className="text-stone-100">
                  {inv ? formatStock(r.qtyRequired, inv.unitType) : r.qtyRequired}
                </strong>
              </span>
            );
          })}
        </div>
      ),
    },
    {
      key: "makingCost",
      header: "RECIPE COST",
      render: (dish) => {
        const cost = dish.recipe.reduce((sum, r) => {
          const inv = inventoryItems.find(
            (item) => String(item._id) === String(r.inventoryItemId?._id || r.inventoryItemId)
          );
          return sum + r.qtyRequired * (inv?.costPerBaseUnit || 0);
        }, 0);
        return (
          <span className="font-semibold tabular-nums text-stone-200">
            ₹{Math.round(cost).toLocaleString("en-IN")}
          </span>
        );
      },
    },
    {
      key: "price",
      header: "SELLING PRICE",
      render: (dish) => (
        <span className="font-semibold tabular-nums text-emerald-400">
          ₹{dish.price.toLocaleString("en-IN")}
        </span>
      ),
    },
  ];

  const selectedWasteItem = inventoryItems.find((i) => i._id === wasteItemId);

  return (
    <div className="space-y-6">
      {/* Header (No Export Button) */}
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-bold text-stone-100">Inventory &amp; Ingredients</h1>
          <p className="mt-1 text-sm text-stone-400">
            Track stock levels, consumption, purchase and wastage.
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={openWastageModal}
            disabled={inventoryItems.length === 0}
            className="inline-flex items-center gap-2 rounded-xl border border-white/10 bg-[#161210] px-4 py-2.5 text-xs font-semibold text-stone-200 transition hover:bg-white/5 disabled:opacity-40"
          >
            <AlertOctagon className="h-4 w-4 text-rose-400" />
            <span>Log Wastage</span>
          </button>

          <button
            type="button"
            onClick={() => setIsAddOpen(true)}
            className="inline-flex items-center gap-2 rounded-xl bg-[#f0643b] px-4 py-2.5 text-xs font-semibold text-white transition hover:bg-[#d9532c]"
          >
            <Plus className="h-4 w-4" />
            <span>Add Ingredient</span>
          </button>
        </div>
      </div>

      {/* Top 4 KPI Cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <div className="flex items-center gap-4 rounded-2xl border border-white/10 bg-[#161210] p-5">
          <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-emerald-500/15 text-emerald-400">
            <Box className="h-6 w-6" />
          </div>
          <div>
            <p className="text-xs font-medium text-stone-400">Stock Value</p>
            <p className="mt-1 text-2xl font-bold tabular-nums text-stone-100">
              ₹{Math.round(totalStockValue).toLocaleString("en-IN")}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-4 rounded-2xl border border-white/10 bg-[#161210] p-5">
          <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-rose-500/15 text-rose-400">
            <Bell className="h-6 w-6" />
          </div>
          <div>
            <p className="text-xs font-medium text-stone-400">Low Stock Items</p>
            <p className="mt-1 text-2xl font-bold tabular-nums text-stone-100">
              {lowStockCount}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-4 rounded-2xl border border-white/10 bg-[#161210] p-5">
          <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-sky-500/15 text-sky-400">
            <Archive className="h-6 w-6" />
          </div>
          <div>
            <p className="text-xs font-medium text-stone-400">This Month Usage</p>
            <p className="mt-1 text-2xl font-bold tabular-nums text-stone-100">
              ₹{Math.round(monthUsageValue).toLocaleString("en-IN")}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-4 rounded-2xl border border-white/10 bg-[#161210] p-5">
          <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-amber-500/15 text-amber-400">
            <Trash2 className="h-6 w-6" />
          </div>
          <div>
            <p className="text-xs font-medium text-stone-400">Wastage Value</p>
            <p className="mt-1 text-2xl font-bold tabular-nums text-stone-100">
              ₹{Math.round(monthWastageValue).toLocaleString("en-IN")}
            </p>
          </div>
        </div>
      </div>

      {/* Main Card Container (Tabs + Search + Table) */}
      <div className="overflow-hidden rounded-2xl border border-white/10 bg-[#161210]">
        {/* Top Toolbar inside card */}
        <div className="flex flex-col justify-between gap-4 border-b border-white/10 p-4 sm:flex-row sm:items-center">
          <div className="flex flex-wrap gap-2">
            {VIEW_TABS.map((tab) => (
              <button
                key={tab}
                type="button"
                onClick={() => setActiveTab(tab)}
                className={`rounded-xl px-4 py-2 text-xs font-semibold transition ${
                  activeTab === tab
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
              placeholder="Search..."
              className="w-full rounded-xl border border-white/10 bg-[#120e0c] py-2 pl-9 pr-4 text-sm text-stone-200 placeholder-stone-500 focus:border-[#f0643b] focus:outline-none sm:w-64"
            />
          </div>
        </div>

        {/* Category Filter Strip (Only on Stock tab) */}
        {activeTab === "Stock" && (
          <div className="flex flex-wrap gap-2 border-b border-white/10 bg-[#130f0d] px-4 py-3">
            {["All", ...CATEGORIES].map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => setSelectedCategory(cat)}
                className={`rounded-full px-3 py-1 text-xs font-medium transition ${
                  selectedCategory === cat
                    ? "bg-[#f0643b] text-white"
                    : "border border-white/10 bg-[#181310] text-stone-400 hover:text-stone-200"
                }`}
              >
                {cat}
              </button>
            ))}
          </div>
        )}

        {/* Active Tab Table */}
        {activeTab === "Stock" && (
          <DataTable
            key={`stock-${selectedCategory}-${searchQuery}`}
            columns={stockColumns}
            data={filteredStock}
            emptyMessage={loading ? "Loading inventory..." : "No ingredients found."}
          />
        )}

        {activeTab === "Purchases" && (
          <DataTable
            key={`purchases-${searchQuery}`}
            columns={logColumns}
            data={purchaseLogs}
            emptyMessage="No purchase logs recorded yet."
          />
        )}

        {activeTab === "Usage & Wastage" && (
          <DataTable
            key={`usage-${searchQuery}`}
            columns={logColumns}
            data={usageAndWastageLogs}
            emptyMessage="No kitchen consumption or wastage logged yet."
          />
        )}

        {activeTab === "Recipe Mapping" && (
          <DataTable
            key={`recipes-${searchQuery}`}
            columns={recipeColumns}
            data={mappedRecipes}
            emptyMessage="No dishes have mapped recipes yet. Link ingredients in Menu Management."
          />
        )}
      </div>

      {/* Add Ingredient Modal */}
      {isAddOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4">
          <form
            onSubmit={handleCreateSubmit}
            className="w-full max-w-md space-y-4 rounded-2xl border border-white/10 bg-[#161210] p-6"
          >
            <h2 className="text-lg font-bold text-stone-100">Add Raw Ingredient</h2>

            <div>
              <label className="text-xs text-stone-400">Ingredient Name</label>
              <input
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="e.g., Basmati Rice, Paneer, Cooking Oil"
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
                  {CATEGORIES.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="text-xs text-stone-400">Measurement Type</label>
                <select
                  value={unitType}
                  onChange={(e) => handleUnitTypeChange(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-white/10 bg-[#120e0c] px-3 py-2.5 text-sm text-stone-100 focus:outline-none"
                >
                  <option value="WEIGHT">Weight (kg / g)</option>
                  <option value="VOLUME">Volume (L / ml)</option>
                  <option value="COUNT">Count (pcs)</option>
                </select>
              </div>
            </div>

            {unitType !== "COUNT" && (
              <div className="flex gap-2">
                {(unitType === "WEIGHT" ? ["kg", "g"] : ["L", "ml"]).map((u) => (
                  <button
                    key={u}
                    type="button"
                    onClick={() => setDisplayUnit(u)}
                    className={`rounded-lg px-3 py-1 text-xs font-semibold ${
                      displayUnit === u
                        ? "bg-[#3a2218] text-white ring-1 ring-[#f0643b]/50"
                        : "border border-white/10 text-stone-400"
                    }`}
                  >
                    Enter in {u}
                  </button>
                ))}
              </div>
            )}

            <div className="grid grid-cols-3 gap-3">
              <div>
                <label className="text-xs text-stone-400">Opening ({displayUnit})</label>
                <input
                  type="number"
                  step="any"
                  min="0"
                  required
                  value={initialQty}
                  onChange={(e) => setInitialQty(e.target.value)}
                  placeholder="10"
                  className="mt-1 w-full rounded-xl border border-white/10 bg-[#120e0c] px-3 py-2 text-sm text-stone-100 focus:outline-none"
                />
              </div>

              <div>
                <label className="text-xs text-stone-400">Reorder At ({displayUnit})</label>
                <input
                  type="number"
                  step="any"
                  min="0"
                  required
                  value={minQty}
                  onChange={(e) => setMinQty(e.target.value)}
                  placeholder="2"
                  className="mt-1 w-full rounded-xl border border-white/10 bg-[#120e0c] px-3 py-2 text-sm text-stone-100 focus:outline-none"
                />
              </div>

              <div>
                <label className="text-xs text-stone-400">Rate (₹/{displayUnit})</label>
                <input
                  type="number"
                  step="any"
                  min="0"
                  required
                  value={unitPrice}
                  onChange={(e) => setUnitPrice(e.target.value)}
                  placeholder="250"
                  className="mt-1 w-full rounded-xl border border-white/10 bg-[#120e0c] px-3 py-2 text-sm text-stone-100 focus:outline-none"
                />
              </div>
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setIsAddOpen(false)}
                className="rounded-xl border border-white/10 px-4 py-2 text-xs font-semibold text-stone-300"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="rounded-xl bg-[#f0643b] px-4 py-2 text-xs font-semibold text-white"
              >
                Save Ingredient
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Restock & Min Limit Modal */}
      {restockItem && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4">
          <form
            onSubmit={handleRestockSubmit}
            className="w-full max-w-sm space-y-4 rounded-2xl border border-white/10 bg-[#161210] p-6"
          >
            <div className="flex items-start justify-between">
              <div>
                <h2 className="text-lg font-bold text-stone-100">
                  Update {restockItem.name}
                </h2>
                <p className="mt-0.5 text-xs text-stone-400">
                  Current stock:{" "}
                  <span className="font-semibold text-stone-200">
                    {formatStock(restockItem.currentStock, restockItem.unitType)}
                  </span>
                </p>
              </div>

              {restockItem.unitType !== "COUNT" && (
                <div className="flex shrink-0 rounded-xl border border-white/10 bg-[#120e0c] p-1 text-xs">
                  {(restockItem.unitType === "WEIGHT" ? ["kg", "g"] : ["L", "ml"]).map((u) => (
                    <button
                      key={u}
                      type="button"
                      onClick={() => handleRestockUnitToggle(u)}
                      className={`rounded-lg px-2.5 py-1 font-semibold transition ${
                        restockUnit === u
                          ? "bg-[#3a2218] text-white"
                          : "text-stone-400 hover:text-stone-200"
                      }`}
                    >
                      {u}
                    </button>
                  ))}
                </div>
              )}
            </div>

            <div>
              <label className="text-xs text-stone-400">
                Add Stock Quantity ({restockUnit}) — <span className="text-stone-500">optional</span>
              </label>
              <input
                type="number"
                step="any"
                min="0"
                value={restockQty}
                onChange={(e) => setRestockQty(e.target.value)}
                placeholder={`e.g., 5 (${restockUnit})`}
                className="mt-1 w-full rounded-xl border border-white/10 bg-[#120e0c] px-3.5 py-2.5 text-sm text-stone-100 focus:border-[#f0643b] focus:outline-none"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="text-xs text-stone-400">Reorder At ({restockUnit})</label>
                <input
                  type="number"
                  step="any"
                  min="0"
                  required
                  value={restockMinQty}
                  onChange={(e) => setRestockMinQty(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-white/10 bg-[#120e0c] px-3 py-2.5 text-sm text-stone-100 focus:border-[#f0643b] focus:outline-none"
                />
              </div>

              <div>
                <label className="text-xs text-stone-400">Rate (₹/{restockUnit})</label>
                <input
                  type="number"
                  step="any"
                  min="0"
                  value={restockUnitPrice}
                  onChange={(e) => setRestockUnitPrice(e.target.value)}
                  placeholder="250"
                  className="mt-1 w-full rounded-xl border border-white/10 bg-[#120e0c] px-3 py-2.5 text-sm text-stone-100 focus:border-[#f0643b] focus:outline-none"
                />
              </div>
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setRestockItem(null)}
                className="rounded-xl border border-white/10 px-4 py-2 text-xs font-semibold text-stone-300"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="rounded-xl bg-[#f0643b] px-4 py-2 text-xs font-semibold text-white"
              >
                Save Update
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Log Wastage Modal */}
      {isWasteOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4">
          <form
            onSubmit={handleWastageSubmit}
            className="w-full max-w-sm space-y-4 rounded-2xl border border-white/10 bg-[#161210] p-6"
          >
            <h2 className="text-lg font-bold text-stone-100">Log Kitchen Wastage</h2>

            <div>
              <label className="text-xs text-stone-400">Ingredient</label>
              <select
                value={wasteItemId}
                onChange={(e) => {
                  const chosen = inventoryItems.find((i) => i._id === e.target.value);
                  setWasteItemId(e.target.value);
                  setWasteUnit(
                    chosen?.unitType === "WEIGHT"
                      ? "g"
                      : chosen?.unitType === "VOLUME"
                      ? "ml"
                      : "pcs"
                  );
                }}
                className="mt-1 w-full rounded-xl border border-white/10 bg-[#120e0c] px-3 py-2.5 text-sm text-stone-100 focus:outline-none"
              >
                {inventoryItems.map((item) => (
                  <option key={item._id} value={item._id}>
                    {item.name} ({formatStock(item.currentStock, item.unitType)} left)
                  </option>
                ))}
              </select>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="text-xs text-stone-400">Wasted Qty</label>
                <input
                  type="number"
                  step="any"
                  min="0.01"
                  required
                  value={wasteQty}
                  onChange={(e) => setWasteQty(e.target.value)}
                  placeholder="e.g., 250"
                  className="mt-1 w-full rounded-xl border border-white/10 bg-[#120e0c] px-3 py-2.5 text-sm text-stone-100 focus:outline-none"
                />
              </div>

              <div>
                <label className="text-xs text-stone-400">Unit</label>
                <select
                  value={wasteUnit}
                  onChange={(e) => setWasteUnit(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-white/10 bg-[#120e0c] px-3 py-2.5 text-sm text-stone-100 focus:outline-none"
                >
                  {selectedWasteItem?.unitType === "WEIGHT" && (
                    <>
                      <option value="g">g</option>
                      <option value="kg">kg</option>
                    </>
                  )}
                  {selectedWasteItem?.unitType === "VOLUME" && (
                    <>
                      <option value="ml">ml</option>
                      <option value="L">L</option>
                    </>
                  )}
                  {selectedWasteItem?.unitType === "COUNT" && <option value="pcs">pcs</option>}
                </select>
              </div>
            </div>

            <div>
              <label className="text-xs text-stone-400">Reason</label>
              <input
                type="text"
                required
                value={wasteReason}
                onChange={(e) => setWasteReason(e.target.value)}
                placeholder="Spoiled, Spilled, Burned..."
                className="mt-1 w-full rounded-xl border border-white/10 bg-[#120e0c] px-3.5 py-2.5 text-sm text-stone-100 focus:outline-none"
              />
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setIsWasteOpen(false)}
                className="rounded-xl border border-white/10 px-4 py-2 text-xs font-semibold text-stone-300"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="rounded-xl bg-rose-600 px-4 py-2 text-xs font-semibold text-white hover:bg-rose-500"
              >
                Record Wastage
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}