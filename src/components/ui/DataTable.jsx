import { useState, useMemo } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";

export default function DataTable({
  columns = [],
  data = [],
  defaultPageSize = 10,
  emptyMessage = "No records found.",
}) {
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(defaultPageSize);

  const totalItems = data.length;
  const totalPages = Math.max(1, Math.ceil(totalItems / pageSize));
  const safePage = Math.min(currentPage, totalPages);

  const paginatedData = useMemo(() => {
    const startIndex = (safePage - 1) * pageSize;
    return data.slice(startIndex, startIndex + pageSize);
  }, [data, safePage, pageSize]);

  const startItem = totalItems === 0 ? 0 : (safePage - 1) * pageSize + 1;
  const endItem = Math.min(safePage * pageSize, totalItems);

  const handlePageSizeChange = (e) => {
    setPageSize(Number(e.target.value));
    setCurrentPage(1);
  };

  return (
    <div className="w-full">
      <div className="overflow-x-auto">
        <table className="w-full text-left text-sm">
          <thead className="border-b border-white/10 bg-[#1c1714] text-xs uppercase text-stone-400">
            <tr>
              {columns.map((col, colIndex) => (
                <th key={col.key || colIndex} className="px-5 py-3.5 font-semibold">
                  {col.header}
                </th>
              ))}
            </tr>
          </thead>

          <tbody className="divide-y divide-white/5">
            {paginatedData.length === 0 ? (
              <tr>
                <td
                  colSpan={columns.length}
                  className="px-5 py-10 text-center text-sm text-stone-400"
                >
                  {emptyMessage}
                </td>
              </tr>
            ) : (
              paginatedData.map((row, rowIndex) => (
                <tr
                  key={row._id || row.id || `${safePage}-${rowIndex}`}
                  className="transition hover:bg-white/[0.02]"
                >
                  {columns.map((col, colIndex) => (
                    <td key={col.key || colIndex} className="px-5 py-3.5">
                      {col.render ? col.render(row) : row[col.key]}
                    </td>
                  ))}
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {/* Pagination Footer */}
      {totalItems > 0 && (
        <div className="flex flex-col items-center justify-between gap-3 border-t border-white/10 bg-[#14100e] px-5 py-3 text-xs text-stone-400 sm:flex-row">
          <div className="flex items-center gap-3">
            <span>
              Showing <span className="font-semibold text-stone-200">{startItem}</span>–
              <span className="font-semibold text-stone-200">{endItem}</span> of{" "}
              <span className="font-semibold text-stone-200">{totalItems}</span>
            </span>

            <select
              value={pageSize}
              onChange={handlePageSizeChange}
              className="rounded-lg border border-white/10 bg-[#1c1714] px-2 py-1 text-xs text-stone-200 focus:border-[#f0643b] focus:outline-none"
            >
              {[10, 20, 50].map((size) => (
                <option key={size} value={size}>
                  {size} / page
                </option>
              ))}
            </select>
          </div>

          <div className="flex items-center gap-1.5">
            <button
              type="button"
              disabled={safePage <= 1}
              onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
              className="inline-flex items-center gap-1 rounded-lg border border-white/10 bg-[#1c1714] px-2.5 py-1.5 font-medium text-stone-300 transition hover:bg-white/5 disabled:cursor-not-allowed disabled:opacity-40"
            >
              <ChevronLeft className="h-3.5 w-3.5" />
              <span>Prev</span>
            </button>

            <span className="px-2.5 font-semibold text-stone-200">
              Page {safePage} of {totalPages}
            </span>

            <button
              type="button"
              disabled={safePage >= totalPages}
              onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
              className="inline-flex items-center gap-1 rounded-lg border border-white/10 bg-[#1c1714] px-2.5 py-1.5 font-medium text-stone-300 transition hover:bg-white/5 disabled:cursor-not-allowed disabled:opacity-40"
            >
              <span>Next</span>
              <ChevronRight className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      )}
    </div>
  );
}