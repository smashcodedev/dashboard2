import React, { useState, useMemo } from "react";
import {
  ArrowUpDown,
  Search,
  Filter,
  ChevronDown,
  Inbox,
  Loader2,
} from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";

/* ---------------------------
   Safe Highlight Helper
--------------------------- */
const escapeRegExp = (str) => str.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

const highlightText = (text, searchTerm) => {
  if (!searchTerm) return text;

  const safe = escapeRegExp(searchTerm);
  const regex = new RegExp(`(${safe})`, "gi");

  return text
    .toString()
    .split(regex)
    .map((part, i) =>
      regex.test(part) ? (
        <span key={i} className="bg-yellow-200/70 font-semibold">
          {part}
        </span>
      ) : (
        part
      ),
    );
};

/* ---------------------------
   Sort Value Helper
   Turns Firestore Timestamps, {seconds} objects, Date objects,
   date strings and numeric strings into numbers so they compare
   correctly. Everything else is returned as-is.
--------------------------- */
const DATE_STRING = /^\d{4}-\d{2}-\d{2}|^[A-Za-z]{3,9} \d{1,2},? \d{4}|^\d{1,2}[/-]\d{1,2}[/-]\d{2,4}/;

const toSortable = (val) => {
  if (val === null || val === undefined || val === "") return null;
  if (typeof val === "number") return val;
  if (val instanceof Date) return val.getTime();
  if (typeof val?.toMillis === "function") return val.toMillis();
  if (typeof val?.seconds === "number") {
    return val.seconds * 1000 + Math.floor((val.nanoseconds || 0) / 1e6);
  }
  if (typeof val === "string") {
    const trimmed = val.trim();
    if (trimmed !== "" && !isNaN(trimmed)) return Number(trimmed);
    if (DATE_STRING.test(trimmed)) {
      const t = Date.parse(trimmed);
      if (!isNaN(t)) return t;
    }
    return trimmed.toLowerCase();
  }
  return val;
};

/* ---------------------------
   SmartTable Component
--------------------------- */
export const SmartTable = ({
  columns,
  data,
  searchKey,
  searchKeys,
  filterKey,
  filterName,
  isLoading,
  filterOptions = [],
  highlightTerm = "",
  showSerialNumber = true,
  enablePagination = true,
  pageSize = 10,
}) => {
  const [searchTerm, setSearchTerm] = useState("");
  const [activeFilter, setActiveFilter] = useState("All");
  // Newest first by default.
  const [sort, setSort] = useState({ key: columns[0]?.key, dir: "desc" });
  const [currentPage, setCurrentPage] = useState(1);
  

  /* ---------------------------
     Filter + Search + Sort
  --------------------------- */
  const filteredData = useMemo(() => {
    let result = [...data];

    const keysToSearch = Array.isArray(searchKeys)
      ? searchKeys
      : typeof searchKeys === "string"
        ? searchKeys.split(",").map((k) => k.trim())
        : [searchKey];

    if (activeFilter !== "All" && filterKey) {
      result = result.filter(
        (item) => item[filterKey]?.toString() === activeFilter,
      );
    }

    if (searchTerm) {
      const lower = searchTerm.toLowerCase();
      result = result.filter((item) =>
        keysToSearch.some((key) =>
          (item[key]?.toString().toLowerCase() || "").includes(lower),
        ),
      );
    }

    result.sort((a, b) => {
      const valA = toSortable(a[sort.key]);
      const valB = toSortable(b[sort.key]);
      const factor = sort.dir === "asc" ? 1 : -1;

      // Empty values always go to the end.
      const emptyA = valA === null || valA === undefined || valA === "";
      const emptyB = valB === null || valB === undefined || valB === "";
      if (emptyA || emptyB) return emptyA === emptyB ? 0 : emptyA ? 1 : -1;

      if (typeof valA === "number" && typeof valB === "number") {
        return (valA - valB) * factor;
      }

      return String(valA).localeCompare(String(valB)) * factor;
    });

    return result;
  }, [data, searchTerm, searchKey, searchKeys, activeFilter, filterKey, sort]);

  /* ---------------------------
     Pagination
  --------------------------- */
  const totalPages = Math.ceil(filteredData.length / pageSize);

  const processedData = useMemo(() => {
    if (!enablePagination) return filteredData;
    const start = (currentPage - 1) * pageSize;
    return filteredData.slice(start, start + pageSize);
  }, [filteredData, currentPage, enablePagination, pageSize]);

  const handleSort = (key, sortable) => {
    if (!sortable) return;
    setSort((prev) => ({
      key,
      dir: prev.key === key && prev.dir === "asc" ? "desc" : "asc",
    }));
  };

  /* ---------------------------
     Serial Number Column
  --------------------------- */
  const columnsWithSerial = useMemo(() => {
    if (!showSerialNumber) return columns;

    return [
      {
        key: "__serial",
        label: "#",
        sort: false,
        minWidth: "80px",
        render: (_, __, index) =>
          enablePagination
            ? (currentPage - 1) * pageSize + index + 1
            : index + 1,
      },
      ...columns,
    ];
  }, [columns, showSerialNumber, currentPage, pageSize, enablePagination]);

  return (
    <div className="w-full space-y-4 bg-white">
      {/* Toolbar */}
      <div className="flex flex-col md:flex-row gap-3">
        {(searchKey || searchKeys) && (
          <div className="relative flex-1">
            <Search
              className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400"
              size={16}
            />
            <input
              className="w-full pl-11 pr-4 py-3.5 bg-white border border-slate-200 rounded-xl text-sm text-black"
              placeholder="Search..."
              value={searchTerm}
              onChange={(e) => {
                setSearchTerm(e.target.value);
                setCurrentPage(1);
              }}
            />
          </div>
        )}

        {filterOptions.length > 0 && (
          <div className="relative min-w-[220px]">
            <Filter
              className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400"
              size={14}
            />
            <select
              value={activeFilter}
              onChange={(e) => {
                setActiveFilter(e.target.value);
                setCurrentPage(1);
              }}
              className="w-full pl-10 pr-10 py-3 bg-white border border-slate-200 text-black rounded-xl text-sm appearance-none"
            >
              <option value="All">{filterName || "All"}</option>
              {filterOptions.map((opt) => (
                <option key={opt} value={opt}>
                  {opt}
                </option>
              ))}
            </select>
            <ChevronDown
              className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-400"
              size={14}
            />
          </div>
        )}
      </div>

      {/* Table */}
      <div className="border border-slate-200 rounded-xl bg-white overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full min-w-max text-sm">
            <thead className="bg-slate-50">
              <tr>
                {columnsWithSerial.map((col) => (
                  <th
                    key={col.key}
                    onClick={() => handleSort(col.key, col.sort)}
                    className="px-6 py-4 text-left cursor-pointer border-b text-slate-500"
                    style={{ minWidth: col.minWidth || "140px" }}
                  >
                    <div className="flex items-center gap-2 font-semibold text-xs uppercase">
                      {col.label}
                      {col.sort && <ArrowUpDown size={12} />}
                    </div>
                  </th>
                ))}
              </tr>
            </thead>

            <tbody className="divide-y">
              <AnimatePresence>
                {processedData.map((row, rowIndex) => (
                  <motion.tr
                    key={row.id ?? rowIndex}
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    exit={{ opacity: 0 }}
                    className="hover:bg-slate-50"
                  >
                    {columnsWithSerial.map((col) => {
                      const value = col.render
                        ? col.render(row[col.key], row, rowIndex)
                        : row[col.key];

                      return (
                        <td key={col.key} className="px-6 py-4 text-slate-700">
                          {typeof value === "string" ||
                          typeof value === "number"
                            ? highlightText(value, searchTerm || highlightTerm)
                            : value}
                        </td>
                      );
                    })}
                  </motion.tr>
                ))}
              </AnimatePresence>
            </tbody>
          </table>
        </div>

        {/* Pagination Numbers */}
        {/* {enablePagination && totalPages > 1 && (
          <div className="flex justify-center gap-2 p-4 border-t">
            {Array.from({ length: totalPages }).map((_, i) => (
              <button
                key={i}
                onClick={() => setCurrentPage(i + 1)}
                className={`px-3 py-1.5 rounded-lg text-sm border ${
                  currentPage === i + 1
                    ? "bg-blue-600 text-white border-blue-600"
                    : "bg-white text-slate-600"
                }`}
              >
                {i + 1}
              </button>
            ))}
          </div>
        )} */}

        {enablePagination && totalPages > 1 && (
          <div className="flex justify-between items-center px-4 py-3 border-t bg-white">
            {/* Page info */}
            <span className="text-sm text-slate-600">
              Page{" "}
              <span className="font-medium text-slate-800">{currentPage}</span>{" "}
              of{" "}
              <span className="font-medium text-slate-800">{totalPages}</span>
            </span>

            {/* Pagination controls */}
            <div className="flex items-center gap-1">
              {/* Previous button */}
              <button
                onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                disabled={currentPage === 1}
                className={`px-3 py-1.5 rounded-lg border text-sm transition ${
                  currentPage === 1
                    ? "text-slate-300 border-slate-200 cursor-not-allowed"
                    : "text-slate-600 border-slate-300 hover:bg-slate-100"
                }`}
              >
                Previous
              </button>

              {/* Page numbers with dots */}
              {Array.from({ length: totalPages }, (_, i) => i + 1).map(
                (page) => {
                  const total = totalPages;

                  // Always show first 2, last 2, and +/-1 around current
                  if (
                    page === 1 ||
                    page === 2 ||
                    page === total - 1 ||
                    page === total ||
                    Math.abs(page - currentPage) <= 1
                  ) {
                    return (
                      <button
                        key={page}
                        onClick={() => setCurrentPage(page)}
                        className={`px-3 py-1.5 rounded-lg border text-sm transition ${
                          currentPage === page
                            ? "bg-blue-600 text-white border-blue-600"
                            : "text-slate-600 border-slate-300 hover:bg-slate-100"
                        }`}
                      >
                        {page}
                      </button>
                    );
                  }

                  // Show dots only once
                  if (
                    (page === 3 && currentPage > 4) ||
                    (page === total - 2 && currentPage < total - 3)
                  ) {
                    return (
                      <span
                        key={`dots-${page}`}
                        className="px-2 text-slate-400"
                      >
                        …
                      </span>
                    );
                  }

                  return null;
                },
              )}

              {/* Next button */}
              <button
                onClick={() =>
                  setCurrentPage((p) => Math.min(totalPages, p + 1))
                }
                disabled={currentPage === totalPages}
                className={`px-3 py-1.5 rounded-lg border text-sm transition ${
                  currentPage === totalPages
                    ? "text-slate-300 border-slate-200 cursor-not-allowed"
                    : "text-slate-600 border-slate-300 hover:bg-slate-100"
                }`}
              >
                Next
              </button>
            </div>
          </div>
        )}

        {isLoading && (
          <div className="py-20 text-center">
            <Loader2 className="animate-spin mx-auto mb-2" />
            <p className="text-xs text-slate-500">Loading...</p>
          </div>
        )}

        {!isLoading && processedData.length === 0 && (
          <div className="py-20 text-center">
            <Inbox className="mx-auto mb-2 text-slate-400" />
            <p className="text-xs text-slate-500">No records found</p>
          </div>
        )}
      </div>
    </div>
  );
};

/* ---------------------------
   EditableSmartTable
--------------------------- */
export const EditableSmartTable = ({
  columns,
  data,
  editableColumns = [],
  onUpdate,
  ...props
}) => {
  const [editingCell, setEditingCell] = useState(null);
  const [editingValue, setEditingValue] = useState("");

  const columnsWithEdit = useMemo(
    () =>
      columns.map((col) =>
        editableColumns.includes(col.key)
          ? {
              ...col,
              render: (val, row) =>
                editingCell === `${row.id}-${col.key}` ? (
                  <input
                    value={editingValue}
                    onChange={(e) => setEditingValue(e.target.value)}
                    onBlur={() => {
                      setEditingCell(null);
                      onUpdate?.(row.id, col.key, editingValue);
                    }}
                    autoFocus
                    className="border px-3 py-2 rounded-lg w-full"
                  />
                ) : (
                  <span
                    className="text-blue-600 underline cursor-pointer"
                    onDoubleClick={() => {
                      setEditingCell(`${row.id}-${col.key}`);
                      setEditingValue(val || "");
                    }}
                  >
                    {val || "Edit"}
                  </span>
                ),
            }
          : col,
      ),
    [columns, editableColumns, editingCell, editingValue, onUpdate],
  );

  return <SmartTable columns={columnsWithEdit} data={data} {...props} />;
};
