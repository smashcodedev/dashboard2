// Reproduces SmartTable's sort (components/Table/Table.jsx lines 87-97) with real Firestore Timestamp objects
import { Timestamp } from "firebase/firestore";
const T = (iso) => Timestamp.fromDate(new Date(iso));
const rows = [
  { id: "Nov 1 2025", date: T("2025-11-01T10:00:00+05:00") }, { id: "Oct 31 2025", date: T("2025-10-31T10:00:00+05:00") },
  { id: "Dec 1 2025", date: T("2025-12-01T10:00:00+05:00") }, { id: "Nov 30 2025", date: T("2025-11-30T10:00:00+05:00") },
  { id: "Jan 1 2026", date: T("2026-01-01T10:00:00+05:00") }, { id: "Dec 31 2025", date: T("2025-12-31T10:00:00+05:00") },
  { id: "Feb 29 2028", date: T("2028-02-29T10:00:00+05:00") },
  { id: "NUMBER date (24 Nov 2026 as ms)", date: new Date("2026-11-24T10:00:00+05:00").getTime() },
  { id: "NO date", date: undefined },
];
const sortLikeApp = (data, dir) => [...data].sort((a, b) => { const A = a.date, B = b.date, f = dir === "asc" ? 1 : -1; if (!isNaN(A) && !isNaN(B)) return (Number(A) - Number(B)) * f; return A > B ? f : -f; });
for (const dir of ["desc", "asc"]) { console.log("\n" + dir.toUpperCase() + " (top to bottom):"); sortLikeApp(rows, dir).forEach((r, i) => console.log(" ", i + 1, r.id)); }
console.log("\nwhat Number(date) is for a Timestamp vs a number date:", Number(T("2026-11-24T10:00:00+05:00")), "vs", Number(rows[7].date));
const withoutNoDate = rows.filter((r) => r.date !== undefined);
console.log("\nSame rows WITHOUT the 'NO date' row, DESC:"); sortLikeApp(withoutNoDate, "desc").forEach((r, i) => console.log(" ", i + 1, r.id));
