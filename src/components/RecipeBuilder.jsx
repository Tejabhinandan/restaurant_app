import { useState, useContext } from "react";
import { Plus, Trash2, UtensilsCrossed } from "lucide-react";
import { InventoryContext } from "@/context/InventoryContext";
import { formatStock, toBaseUnit } from "@/utils/unitFormat";

export default function RecipeBuilder({ recipe = [], onChange }) {
  const { inventoryItems } = useContext(InventoryContext);

  const [selectedInvId, setSelectedInvId] = useState("");
  const [qtyInput, setQtyInput] = useState("");
  const [unit, setUnit] = useState("g"); // defaults to grams for recipes

  const selectedInvItem = inventoryItems.find((i) => i._id === selectedInvId);

  const handleSelectIngredient = (invId) => {
    setSelectedInvId(invId);
    const found = inventoryItems.find((i) => i._id === invId);
    if (!found) return;
    // Default to smaller recipe units (g / ml / pcs)
    if (found.unitType === "WEIGHT") setUnit("g");
    else if (found.unitType === "VOLUME") setUnit("ml");
    else setUnit("pcs");
  };

  const handleAddIngredient = () => {
    if (!selectedInvItem || !qtyInput || Number(qtyInput) <= 0) return;

    const baseQty = toBaseUnit(qtyInput, unit);
    const existingIndex = recipe.findIndex(
      (r) => r.inventoryItemId === selectedInvItem._id
    );

    if (existingIndex > -1) {
      const updated = [...recipe];
      updated[existingIndex] = {
        ...updated[existingIndex],
        qtyRequired: baseQty,
      };
      onChange(updated);
    } else {
      onChange([
        ...recipe,
        {
          inventoryItemId: selectedInvItem._id,
          name: selectedInvItem.name,
          unitType: selectedInvItem.unitType,
          qtyRequired: baseQty,
        },
      ]);
    }

    setSelectedInvId("");
    setQtyInput("");
  };

  const handleRemoveIngredient = (invId) => {
    onChange(recipe.filter((r) => r.inventoryItemId !== invId));
  };

  return (
    <div className="space-y-3 rounded-xl border border-white/10 bg-[#120e0c] p-3.5">
      <div className="flex items-center justify-between">
        <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-stone-200">
          <UtensilsCrossed className="h-3.5 w-3.5 text-[#f0643b]" />
          <span>Ingredients Used (Optional)</span>
        </span>
        <span className="text-[11px] text-stone-500">Auto-deducted on sale</span>
      </div>

      {/* Add Ingredient Row */}
      <div className="flex flex-wrap items-center gap-2">
        <select
          value={selectedInvId}
          onChange={(e) => handleSelectIngredient(e.target.value)}
          className="min-w-[140px] flex-1 rounded-xl border border-white/10 bg-[#161210] px-3 py-2 text-xs text-stone-200 focus:border-[#f0643b] focus:outline-none"
        >
          <option value="">Select ingredient...</option>
          {inventoryItems.map((inv) => (
            <option key={inv._id} value={inv._id}>
              {inv.name} ({formatStock(inv.currentStock, inv.unitType)} left)
            </option>
          ))}
        </select>

        {/* kg/g or L/ml Toggle */}
        {selectedInvItem && selectedInvItem.unitType !== "COUNT" && (
          <div className="flex shrink-0 rounded-xl border border-white/10 bg-[#161210] p-0.5 text-[11px]">
            {(selectedInvItem.unitType === "WEIGHT"
              ? ["g", "kg"]
              : ["ml", "L"]
            ).map((u) => (
              <button
                key={u}
                type="button"
                onClick={() => setUnit(u)}
                className={`rounded-lg px-2 py-1 font-semibold transition ${
                  unit === u
                    ? "bg-[#3a2218] text-white"
                    : "text-stone-400 hover:text-stone-200"
                }`}
              >
                {u}
              </button>
            ))}
          </div>
        )}

        <input
          type="number"
          step="any"
          min="0"
          value={qtyInput}
          onChange={(e) => setQtyInput(e.target.value)}
          placeholder={`Qty (${selectedInvItem ? unit : "g/pcs"})`}
          className="w-24 rounded-xl border border-white/10 bg-[#161210] px-2.5 py-2 text-xs text-stone-200 placeholder-stone-500 focus:border-[#f0643b] focus:outline-none"
        />

        <button
          type="button"
          onClick={handleAddIngredient}
          disabled={!selectedInvItem || !qtyInput}
          className="inline-flex items-center gap-1 rounded-xl bg-[#f0643b] px-3 py-2 text-xs font-semibold text-white transition hover:bg-[#d9532c] disabled:opacity-40"
        >
          <Plus className="h-3.5 w-3.5" />
          <span>Add</span>
        </button>
      </div>

      {/* Added Recipe Ingredients List */}
      {recipe.length > 0 && (
        <div className="divide-y divide-white/5 rounded-xl border border-white/5 bg-[#161210] px-3">
          {recipe.map((item) => (
            <div
              key={item.inventoryItemId}
              className="flex items-center justify-between py-2 text-xs"
            >
              <span className="font-medium text-stone-200">{item.name}</span>
              <div className="flex items-center gap-3">
                <span className="rounded-md bg-[#3a2218]/60 px-2 py-0.5 font-semibold text-[#f0643b]">
                  {formatStock(item.qtyRequired, item.unitType)} / item
                </span>
                <button
                  type="button"
                  onClick={() => handleRemoveIngredient(item.inventoryItemId)}
                  className="text-stone-500 hover:text-rose-400"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}