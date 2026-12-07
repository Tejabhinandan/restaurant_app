export function formatStock(baseQty, unitType) {
  const qty = Number(baseQty) || 0;
  if (unitType === "WEIGHT") {
    return qty >= 1000 ? `${(qty / 1000).toFixed(2).replace(/\.00$/, "")} kg` : `${qty} g`;
  }
  if (unitType === "VOLUME") {
    return qty >= 1000 ? `${(qty / 1000).toFixed(2).replace(/\.00$/, "")} L` : `${qty} ml`;
  }
  return `${qty} pcs`;
}

export function toBaseUnit(value, selectedUnit) {
  const num = Number(value) || 0;
  if (selectedUnit === "kg" || selectedUnit === "L") return Math.round(num * 1000);
  return Math.round(num);
}