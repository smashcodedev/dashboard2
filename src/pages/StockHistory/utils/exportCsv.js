import { formatPkDateTime } from "../../../utils/pkTime";
import { TYPE_LABELS } from "./filterMovements";

const esc = (v) => { const s = String(v ?? ""); return /[",\n\r]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s; };

/** CSV text (opens in Excel) of exactly the rows on screen. */
export function movementsToCsv(rows) {
  const head = ["Date and time (Pakistan)", "Who", "What happened", "Product", "Quantity change", "Before", "After", "Reason", "Order or record"];
  const lines = (rows || []).map((m) => [formatPkDateTime(m.createdAt, ""), m.userEmail || m.userId, TYPE_LABELS[m.type] || m.type, m.product, m.qtyChange, m.before, m.after, m.reason, m.orderId || m.refId || ""].map(esc).join(","));
  return "﻿" + [head.map(esc).join(","), ...lines].join("\r\n");
}

export function downloadCsv(text, name = "stock-history.csv") {
  const url = URL.createObjectURL(new Blob([text], { type: "text/csv;charset=utf-8" }));
  const a = document.createElement("a");
  a.href = url; a.download = name; a.click();
  URL.revokeObjectURL(url);
}
