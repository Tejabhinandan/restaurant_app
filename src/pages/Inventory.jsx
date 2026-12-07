import { useState, useContext, useMemo } from "react";
import { Plus, AlertTriangle, PackagePlus, Trash2, Search } from "lucide-react";
import { InventoryContext } from "@/context/InventoryContext";
import { formatStock, toBaseUnit } from "@/utils/unitFormat";
import DataTable from "@/components/ui/DataTable";

const DEFAULT_CATEGORIES = [
  "Chicken",
  "Veg",
  "Paneer",
  "Dairy",
  "Dry Goods",
  "Packaging",
  "Beverages",
];

export default function Inventory() {
  const {
    inventoryItems,
    lowStockItems,
    loading,
    addInventoryItem,
    adjustStock,
    deleteInventoryItem,
  } = useContext(InventoryContext);

  const [selectedCategory, setSelectedCategory] = useState("All");
  const [search, setSearch] = useState("");
  const [isAddOpen, setIsAddOpen] = useState(false);

  // Add Ingredient Form State
  const [name, setName] = useState("");
  const [category, setCategory] = useState("Chicken");
  const [isCustomCategory, setIsCustomCategory] = useState(false);
  const [customCategoryInput, setCustomCategoryInput] = useState("");
  const [unitType, setUnitType] = useState("WEIGHT");
  const [stockUnit, setStockUnit] = useState("kg");
  const [currentInput, setCurrentInput] = useState("");
  const [minInput, setMinInput] = useState("");

  // Quick Restock Modal State
  const [restockItem, setRestockItem] = useState(null);
  const [restockQty, setRestockQty] = useState("");
  const [restockMinQty, setRestockMinQty] = useState("");
  const [restockUnit, setRestockUnit] = useState("kg");

  // Merge default categories with any custom categories saved in MongoDB
  const availableCategories = useMemo(() => {
    const dbCategories = inventoryItems
      .map((item) => item.category?.trim())
      .filter(Boolean);
    return Array.from(new Set([...DEFAULT_CATEGORIES, ...dbCategories]));
  }, [inventoryItems]);

  const handleUnitTypeChange = (type) => {
    setUnitType(type);
    if (type === "WEIGHT") setStockUnit("kg");
    else if (type === "VOLUME") setStockUnit("L");
    else setStockUnit("pcs");
  };

  const duplicateIngredient = useMemo(() => {
  const trimmed = name.trim().toLowerCase();
  if (!trimmed) return null;
  return inventoryItems.find(
    (item) => item.name.trim().toLowerCase() === trimmed
  );
}, [name, inventoryItems]);

  const handleCreate = async (e) => {
    e.preventDefault();
    if(duplicateIngredient) return;
    const finalCategory = isCustomCategory
      ? customCategoryInput.trim()
      : category;

    if (!name.trim() || !finalCategory) return;

    await addInventoryItem({
      name: name.trim(),
      category: finalCategory,
      unitType,
      currentStock: toBaseUnit(currentInput, stockUnit),
      minStock: toBaseUnit(minInput, stockUnit),
    });

    // Reset form & select the newly added category
    setName("");
    setCategory(finalCategory);
    setIsCustomCategory(false);
    setCustomCategoryInput("");
    setCurrentInput("");
    setMinInput("");
    setIsAddOpen(false);
  };

  

 const openRestockModal = (item) => {
  let defaultUnit = "pcs";
  if (item.unitType === "WEIGHT") {
    defaultUnit = item.minStock >= 1000 ? "kg" : "g";
  } else if (item.unitType === "VOLUME") {
    defaultUnit = item.minStock >= 1000 ? "L" : "ml";
  }

  setRestockItem(item);
  setRestockQty("");
  setRestockUnit(defaultUnit);

  const displayMin =
    defaultUnit === "kg" || defaultUnit === "L"
      ? item.minStock / 1000
      : item.minStock;
  setRestockMinQty(String(displayMin));
};

 const handleRestockUnitToggle = (newUnit) => {
  if (newUnit.toLowerCase() === restockUnit.toLowerCase()) return;

  const currentMinNum = Number(restockMinQty) || 0;
  const isToSmallUnit = newUnit === "g" || newUnit === "ml";

  const convertedMin = isToSmallUnit
    ? Math.round(currentMinNum * 1000)
    : Number((currentMinNum / 1000).toFixed(3));

  setRestockUnit(newUnit);
  setRestockMinQty(String(convertedMin));
};

  const handleRestockSubmit = async (e) => {
  e.preventDefault();
  if (!restockItem) return;

  const deltaBase = restockQty ? toBaseUnit(restockQty, restockUnit) : 0;
  const minBase =
    restockMinQty !== "" ? toBaseUnit(restockMinQty, restockUnit) : undefined;

  await adjustStock(restockItem._id, deltaBase, minBase);
  setRestockItem(null);
};

  const filteredItems = inventoryItems.filter((item) => {
    const matchesCat =
      selectedCategory === "All" ||
      item.category?.toLowerCase() === selectedCategory.toLowerCase();
    const matchesSearch = item.name.toLowerCase().includes(search.toLowerCase());
    return matchesCat && matchesSearch;
  });

  const inventoryColumns = [
  {
    key: "name",
    header: "Ingredient",
    render: (item) => (
      <span className="font-semibold text-stone-100">{item.name}</span>
    ),
  },
  {
    key: "category",
    header: "Category",
    render: (item) => (
      <span className="text-xs text-stone-400">{item.category}</span>
    ),
  },
  {
    key: "currentStock",
    header: "Available Stock",
    render: (item) => (
      <span className="font-bold tabular-nums text-stone-100">
        {formatStock(item.currentStock, item.unitType)}
      </span>
    ),
  },
  {
    key: "minStock",
    header: "Min Limit",
    render: (item) => (
      <span className="tabular-nums text-stone-400">
        {formatStock(item.minStock, item.unitType)}
      </span>
    ),
  },
  {
    key: "status",
    header: "Status",
    render: (item) => {
      const isLow = item.currentStock <= item.minStock;
      return (
        <span
          className={`rounded-full px-2.5 py-1 text-[11px] font-semibold ${
            isLow
              ? "bg-rose-500/15 text-rose-400"
              : "bg-emerald-500/15 text-emerald-400"
          }`}
        >
          {isLow ? "Low Stock" : "In Stock"}
        </span>
      );
    },
  },
  {
    key: "actions",
    header: <div className="text-right">Actions</div>,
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
          title="Delete ingredient"
        >
          <Trash2 className="h-4 w-4" />
        </button>
      </div>
    ),
  },
];

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-stone-100">Inventory</h1>
          <p className="mt-1 text-sm text-stone-400">
            Track raw ingredients & automatic kitchen stock deductions
          </p>
        </div>

        <button
          type="button"
          onClick={() => setIsAddOpen(true)}
          className="inline-flex items-center gap-2 rounded-xl bg-[#f0643b] px-4 py-2.5 text-xs font-semibold text-white transition hover:bg-[#d9532c]"
        >
          <Plus className="h-4 w-4" />
          <span>Add Ingredient</span>
        </button>
      </div>

      {/* Low Stock Banner */}
      {lowStockItems.length > 0 && (
        <div className="flex items-center justify-between rounded-2xl border border-amber-500/30 bg-amber-500/10 px-5 py-3.5">
          <div className="flex items-center gap-3">
            <AlertTriangle className="h-5 w-5 shrink-0 text-amber-400" />
            <p className="text-xs font-medium text-amber-200 sm:text-sm">
              <span className="font-bold">{lowStockItems.length} ingredient(s)</span>{" "}
              reached minimum stock limit:{" "}
              <span className="text-amber-300">
                {lowStockItems.map((i) => i.name).join(", ")}
              </span>
            </p>
          </div>
        </div>
      )}

      {/* Dynamic Category Pills + Search */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap gap-2">
          {["All", ...availableCategories].map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setSelectedCategory(cat)}
              className={`rounded-full px-3.5 py-1.5 text-xs font-semibold transition ${
                selectedCategory === cat
                  ? "bg-[#f0643b] text-white"
                  : "border border-white/10 bg-[#161210] text-stone-400 hover:text-stone-200"
              }`}
            >
              {cat}
            </button>
          ))}
        </div>

        <div className="relative w-full sm:w-64">
          <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-stone-500" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search ingredient..."
            className="w-full rounded-xl border border-white/10 bg-[#161210] py-2 pl-9 pr-3 text-xs text-stone-200 placeholder-stone-500 focus:border-[#f0643b] focus:outline-none"
          />
        </div>
      </div>

      {/* Inventory Table */}
      <div className="overflow-hidden rounded-2xl border border-white/10 bg-[#161210]">
        {/* <table className="w-full text-left text-sm">
          <thead className="border-b border-white/10 bg-[#1c1714] text-xs uppercase text-stone-400">
            <tr>
              <th className="px-5 py-3.5">Ingredient</th>
              <th className="px-5 py-3.5">Category</th>
              <th className="px-5 py-3.5">Available Stock</th>
              <th className="px-5 py-3.5">Min Limit</th>
              <th className="px-5 py-3.5">Status</th>
              <th className="px-5 py-3.5 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-white/5">
            {loading ? (
              <tr>
                <td colSpan="6" className="px-5 py-8 text-center text-stone-400">
                  Loading inventory...
                </td>
              </tr>
            ) : filteredItems.length === 0 ? (
              <tr>
                <td colSpan="6" className="px-5 py-8 text-center text-stone-400">
                  No ingredients found. Add your raw materials to track kitchen usage.
                </td>
              </tr>
            ) : (
              filteredItems.map((item) => {
                const isLow = item.currentStock <= item.minStock;
                return (
                  <tr key={item._id} className="hover:bg-white/[0.02]">
                    <td className="px-5 py-3.5 font-semibold text-stone-100">
                      {item.name}
                    </td>
                    <td className="px-5 py-3.5 text-xs text-stone-400">
                      {item.category}
                    </td>
                    <td className="px-5 py-3.5 font-bold tabular-nums text-stone-100">
                      {formatStock(item.currentStock, item.unitType)}
                    </td>
                    <td className="px-5 py-3.5 tabular-nums text-stone-400">
                      {formatStock(item.minStock, item.unitType)}
                    </td>
                    <td className="px-5 py-3.5">
                      <span
                        className={`rounded-full px-2.5 py-1 text-[11px] font-semibold ${
                          isLow
                            ? "bg-rose-500/15 text-rose-400"
                            : "bg-emerald-500/15 text-emerald-400"
                        }`}
                      >
                        {isLow ? "Low Stock" : "In Stock"}
                      </span>
                    </td>
                    <td className="px-5 py-3.5 text-right">
                      <div className="inline-flex items-center gap-2">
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
                          title="Delete ingredient"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table> */}
        <DataTable key= {`${selectedCategory}-${search}`} columns={inventoryColumns} data={filteredItems} />
      </div>

      {/* Add Ingredient Modal */}
      {isAddOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4">
          <form
            onSubmit={handleCreate}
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
                placeholder="e.g., Boneless Chicken, Malai Paneer, Capsicum"
                className={`mt-1 w-full rounded-xl border bg-[#120e0c] px-3.5 py-2.5 text-sm text-stone-100 focus:outline-none ${
                duplicateIngredient ? "border-amber-500/60" : "border-white/10"
            }`}
              />
            {duplicateIngredient && (
            <div className="mt-1.5 flex items-center justify-between rounded-lg bg-amber-500/10 px-3 py-1.5 text-xs text-amber-300">
            <span>"{duplicateIngredient.name}" already exists.</span>
            <button
                type="button"
                onClick={() => {
                setIsAddOpen(false);
                setName("");
                openRestockModal(duplicateIngredient);
                }}
                className="font-semibold text-[#f0643b] hover:underline"
            >
                Restock instead →
            </button>
    </div>
  )}
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <div className="flex items-center justify-between">
                  <label className="text-xs text-stone-400">Category</label>
                  <button
                    type="button"
                    onClick={() => setIsCustomCategory((prev) => !prev)}
                    className="text-[11px] font-semibold text-[#f0643b] hover:underline"
                  >
                    {isCustomCategory ? "Select Existing" : "+ New Category"}
                  </button>
                </div>

                {isCustomCategory ? (
                  <input
                    type="text"
                    required
                    value={customCategoryInput}
                    onChange={(e) => setCustomCategoryInput(e.target.value)}
                    placeholder="e.g., Sauces, Mutton"
                    className="mt-1 w-full rounded-xl border border-[#f0643b]/50 bg-[#120e0c] px-3 py-2.5 text-sm text-stone-100 focus:outline-none"
                  />
                ) : (
                  <select
                    value={category}
                    onChange={(e) => setCategory(e.target.value)}
                    className="mt-1 w-full rounded-xl border border-white/10 bg-[#120e0c] px-3 py-2.5 text-sm text-stone-100"
                  >
                    {availableCategories.map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </select>
                )}
              </div>

              <div>
                <label className="text-xs text-stone-400">Measure Type</label>
                <select
                  value={unitType}
                  onChange={(e) => handleUnitTypeChange(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-white/10 bg-[#120e0c] px-3 py-2.5 text-sm text-stone-100"
                >
                  <option value="WEIGHT">Weight (kg / g)</option>
                  <option value="VOLUME">Volume (L / ml)</option>
                  <option value="COUNT">Pieces (pcs)</option>
                </select>
              </div>
            </div>

            {/* Unit Toggle (kg/g or L/ml) */}
            {unitType !== "COUNT" && (
              <div className="flex items-center justify-between rounded-xl border border-white/10 bg-[#120e0c] px-3.5 py-2">
                <span className="text-xs text-stone-400">Entry Unit</span>
                <div className="flex rounded-lg border border-white/10 bg-[#161210] p-0.5 text-xs">
                  {(unitType === "WEIGHT" ? ["kg", "g"] : ["L", "ml"]).map((u) => (
                    <button
                      key={u}
                      type="button"
                      onClick={() => setStockUnit(u)}
                      className={`rounded-md px-3 py-1 font-semibold transition ${
                        stockUnit === u
                          ? "bg-[#3a2218] text-white"
                          : "text-stone-400 hover:text-stone-200"
                      }`}
                    >
                      {u}
                    </button>
                  ))}
                </div>
              </div>
            )}

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="text-xs text-stone-400">
                  Opening Stock ({stockUnit})
                </label>
                <input
                  type="number"
                  step="any"
                  min="0"
                  required
                  value={currentInput}
                  onChange={(e) => setCurrentInput(e.target.value)}
                  placeholder="e.g., 10"
                  className="mt-1 w-full rounded-xl border border-white/10 bg-[#120e0c] px-3.5 py-2.5 text-sm text-stone-100"
                />
              </div>

              <div>
                <label className="text-xs text-stone-400">
                  Min Alert Limit ({stockUnit})
                </label>
                <input
                  type="number"
                  step="any"
                  min="0"
                  required
                  value={minInput}
                  onChange={(e) => setMinInput(e.target.value)}
                  placeholder="e.g., 2"
                  className="mt-1 w-full rounded-xl border border-white/10 bg-[#120e0c] px-3.5 py-2.5 text-sm text-stone-100"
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
                disabled={Boolean(duplicateIngredient)}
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

        {/* Unit Toggle (kg/g or L/ml) */}
        {restockItem.unitType !== "COUNT" && (
          <div className="flex shrink-0 rounded-xl border border-white/10 bg-[#120e0c] p-1 text-xs">
            {(restockItem.unitType === "WEIGHT" ? ["kg", "g"] : ["L", "ml"]).map(
              (u) => (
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
              )
            )}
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

      <div>
        <label className="text-xs text-stone-400">
          Min Alert Limit ({restockUnit})
        </label>
        <input
          type="number"
          step="any"
          min="0"
          required
          value={restockMinQty}
          onChange={(e) => setRestockMinQty(e.target.value)}
          placeholder={`Min alert threshold (${restockUnit})`}
          className="mt-1 w-full rounded-xl border border-white/10 bg-[#120e0c] px-3.5 py-2.5 text-sm text-stone-100 focus:border-[#f0643b] focus:outline-none"
        />
      </div>

      <div className="flex justify-end gap-2 pt-2">
        <button
          type="button"
          onClick={() => setRestockItem(null)}
          className="rounded-xl border border-white/10 px-4 py-2 text-xs font-semibold text-stone-300 hover:bg-white/5"
        >
          Cancel
        </button>
        <button
          type="submit"
          className="rounded-xl bg-[#f0643b] px-4 py-2 text-xs font-semibold text-white hover:bg-[#d9532c]"
        >
          Save Update
        </button>
      </div>
    </form>
  </div>
)}
    </div>
  );
}