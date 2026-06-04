import { useMemo, useState, type ReactNode } from 'react';
import { ChevronLeft, ChevronRight, Search, X } from 'lucide-react';

export interface DataTableColumn<T> {
  key: string;
  header: string;
  align?: 'left' | 'center' | 'right';
  className?: string;
  render: (row: T) => ReactNode;
}

export interface DataTableFilter<T> {
  key: string;
  label: string;
  predicate?: (row: T) => boolean;
}

interface DataTableProps<T> {
  data: T[];
  columns: DataTableColumn<T>[];
  rowKey: (row: T) => string | number;
  searchPlaceholder?: string;
  searchFilter?: (row: T, query: string) => boolean;
  filters?: DataTableFilter<T>[];
  filterVariant?: 'tabs' | 'select';
  filterLabel?: string;
  showFilterCount?: boolean;
  pageSize?: number;
  emptyMessage?: string;
}

/** Reusable table with client-side search, tab or dropdown filters, and pagination. */
export function DataTable<T>({
  data,
  columns,
  rowKey,
  searchPlaceholder = 'Search...',
  searchFilter,
  filters,
  filterVariant = 'tabs',
  filterLabel,
  showFilterCount = true,
  pageSize = 6,
  emptyMessage = 'No matching records found.',
}: DataTableProps<T>) {
  const [query, setQuery] = useState('');
  const [activeFilter, setActiveFilter] = useState<string>(
    filters?.[0]?.key ?? 'all'
  );
  const [page, setPage] = useState(1);

  const filteredData = useMemo(() => {
    const activeTab = filters?.find((f) => f.key === activeFilter);
    const q = query.trim().toLowerCase();

    return data.filter((row) => {
      if (activeTab?.predicate && !activeTab.predicate(row)) {
        return false;
      }
      if (q && searchFilter && !searchFilter(row, q)) {
        return false;
      }
      return true;
    });
  }, [activeFilter, data, filters, query, searchFilter]);

  const totalPages = Math.max(1, Math.ceil(filteredData.length / pageSize));
  const safePage = Math.min(page, totalPages);
  const startIndex = (safePage - 1) * pageSize;
  const paginatedRows = filteredData.slice(startIndex, startIndex + pageSize);
  const placeholderCount = Math.max(0, pageSize - paginatedRows.length);

  const showFrom = filteredData.length === 0 ? 0 : startIndex + 1;
  const showTo = Math.min(startIndex + pageSize, filteredData.length);

  const alignClass = (align?: 'left' | 'center' | 'right') => {
    if (align === 'center') return 'text-center';
    if (align === 'right') return 'text-right';
    return 'text-left';
  };

  return (
    <div className="bg-white rounded-2xl border border-slate-200/90 shadow-2xs overflow-hidden">
      {/* Toolbar: Search + Filters */}
      {(searchFilter || (filters && filters.length > 0)) && (
        <div className="p-4 sm:px-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          {searchFilter ? (
            <div className="w-full sm:w-72 flex items-center gap-2 bg-white border border-slate-300 rounded-lg px-3 py-2 focus-within:border-primary focus-within:ring-2 focus-within:ring-primary/15 transition-all">
              <Search size={15} className="text-slate-400 shrink-0" />
              <input
                type="text"
                value={query}
                onChange={(e) => {
                  setQuery(e.target.value);
                  setPage(1);
                }}
                placeholder={searchPlaceholder}
                className="w-full bg-transparent border-0 outline-none text-xs sm:text-sm text-slate-900 placeholder:text-slate-400"
              />
              {query && (
                <button
                  type="button"
                  onClick={() => {
                    setQuery('');
                    setPage(1);
                  }}
                  aria-label="Clear search"
                  className="text-slate-400 hover:text-slate-600"
                >
                  <X size={14} />
                </button>
              )}
            </div>
          ) : (
            <div />
          )}

          {filters && filters.length > 0 && (
            <div className="flex items-center gap-3 self-end sm:self-auto">
              {filterVariant === 'select' ? (
                <label className="flex items-center gap-2 text-sm text-slate-500">
                  {filterLabel && <span>{filterLabel}</span>}
                  <select
                    value={activeFilter}
                    onChange={(event) => {
                      setActiveFilter(event.target.value);
                      setPage(1);
                    }}
                    className="min-w-36 rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-700 outline-none focus:border-primary focus:ring-2 focus:ring-primary/15"
                  >
                    {filters.map((filter) => (
                      <option key={filter.key} value={filter.key}>
                        {filter.label}
                      </option>
                    ))}
                  </select>
                </label>
              ) : (
                <div className="inline-flex items-center bg-slate-100 p-1 rounded-xl">
                  {filters.map((filter) => {
                    const isActive = activeFilter === filter.key;
                    return (
                      <button
                        key={filter.key}
                        type="button"
                        onClick={() => {
                          setActiveFilter(filter.key);
                          setPage(1);
                        }}
                        className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-all ${
                          isActive
                            ? 'bg-white text-primary shadow-2xs'
                            : 'text-slate-500 hover:text-slate-800'
                        }`}
                      >
                        {filter.label}
                      </button>
                    );
                  })}
                </div>
              )}
              {showFilterCount && (
                <span className="text-xs font-medium text-slate-400 whitespace-nowrap">
                  {filteredData.length} of {data.length}
                </span>
              )}
            </div>
          )}
        </div>
      )}

      {/* Table */}
      <div className="overflow-x-auto">
        <table className="w-full text-sm border-collapse">
          <thead className="bg-slate-50/80 border-y border-slate-200/80 text-[11px] font-bold uppercase tracking-wider text-slate-500">
            <tr>
              {columns.map((col) => (
                <th
                  key={col.key}
                  className={`px-5 py-3 ${alignClass(col.align)} ${col.className ?? ''}`}
                >
                  {col.header}
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {paginatedRows.length === 0 ? (
              <tr>
                <td
                  colSpan={columns.length}
                  style={{ height: `${pageSize * 56}px` }}
                  className="px-5 text-center align-middle text-sm text-slate-400"
                >
                  {emptyMessage}
                </td>
              </tr>
            ) : (
              <>
                {paginatedRows.map((row) => (
                  <tr
                    key={rowKey(row)}
                    className="hover:bg-slate-50/70 transition-colors"
                  >
                    {columns.map((col) => (
                      <td
                        key={col.key}
                        className={`px-5 py-3.5 align-middle ${alignClass(col.align)} ${col.className ?? ''}`}
                      >
                        {col.render(row)}
                      </td>
                    ))}
                  </tr>
                ))}
                {Array.from({ length: placeholderCount }, (_, index) => (
                  <tr
                    key={`empty-slot-${index}`}
                    aria-hidden="true"
                    className="h-14"
                  >
                    <td colSpan={columns.length} className="p-0" />
                  </tr>
                ))}
              </>
            )}
          </tbody>
        </table>
      </div>

      {/* Pagination Footer */}
      <div className="px-5 py-3.5 border-t border-slate-100 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-slate-500">
        <span>
          Showing {showFrom} to {showTo} of {filteredData.length} entries
        </span>

        <div className="flex items-center gap-1.5">
          <button
            type="button"
            disabled={safePage <= 1}
            onClick={() => setPage((p) => Math.max(1, p - 1))}
            aria-label="Previous page"
            className="w-8 h-8 rounded-lg flex items-center justify-center text-slate-500 hover:bg-slate-100 disabled:opacity-40 disabled:pointer-events-none transition-colors"
          >
            <ChevronLeft size={15} />
          </button>

          {Array.from({ length: totalPages }, (_, i) => i + 1).map((p) => (
            <button
              key={p}
              type="button"
              onClick={() => setPage(p)}
              className={`w-8 h-8 rounded-lg text-xs font-semibold transition-colors ${
                p === safePage
                  ? 'bg-primary text-white shadow-2xs'
                  : 'text-slate-600 hover:bg-slate-100'
              }`}
            >
              {p}
            </button>
          ))}

          <button
            type="button"
            disabled={safePage >= totalPages}
            onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
            aria-label="Next page"
            className="w-8 h-8 rounded-lg flex items-center justify-center text-slate-500 hover:bg-slate-100 disabled:opacity-40 disabled:pointer-events-none transition-colors"
          >
            <ChevronRight size={15} />
          </button>
        </div>
      </div>
    </div>
  );
}

export default DataTable;
