import { collection, getDocs, limit, orderBy, query, startAfter, Timestamp, where } from "firebase/firestore";
import { db } from "../../firebase/firebase";
import { addDaysStr, startOfPkDayStr } from "../../utils/pkTime";

export const PAGE_SIZE = 50;
const EQUAL = ["uid", "tab", "subTab", "action"];

/** The database looks up one word; the longest is the most specific. */
const mainWord = (search) =>
  (search || "").toLowerCase().trim().split(/\s+/).sort((a, b) => b.length - a.length)[0] || "";

const matchesAll = (line, search) =>
  (search || "").toLowerCase().trim().split(/\s+/).filter(Boolean)
    .every((w) => line.keywords?.includes(w) || line.label?.toLowerCase().includes(w));

/**
 * One page of lines, newest first.
 * filters: { from, to, uid, tab, subTab, action, search }, days as "YYYY-MM-DD" (Pakistan days)
 * Returns { lines, next } where next is the cursor for the following page, or null.
 */
export const fetchTrace = async (filters, cursor = null, size = PAGE_SIZE) => {
  const { from, to, search } = filters;
  const word = mainWord(search);

  const snap = await getDocs(
    query(
      collection(db, "trace"),
      ...EQUAL.filter((k) => filters[k]).map((k) => where(k, "==", filters[k])),
      ...(word ? [where("keywords", "array-contains", word)] : []),
      ...(from ? [where("at", ">=", Timestamp.fromDate(startOfPkDayStr(from)))] : []),
      ...(to ? [where("at", "<", Timestamp.fromDate(startOfPkDayStr(addDaysStr(to, 1))))] : []),
      orderBy("at", "desc"),
      ...(cursor ? [startAfter(cursor)] : []),
      limit(size)
    )
  );
  return {
    lines: snap.docs.map((d) => ({ ...d.data(), id: d.id })).filter((l) => matchesAll(l, search)),
    next: snap.size === size ? snap.docs[snap.size - 1] : null,
  };
};

/** Every line of one day with the same filters, for the CSV. */
export const fetchTraceDay = async (filters, day) => {
  const lines = [];
  let cursor = null;
  do {
    // eslint-disable-next-line no-await-in-loop
    const page = await fetchTrace({ ...filters, from: day, to: day }, cursor, 300);
    lines.push(...page.lines);
    cursor = page.next;
  } while (cursor);
  return lines;
};
