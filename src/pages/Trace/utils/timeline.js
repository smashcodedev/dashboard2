import { formatPkTime, pkDay, toDate, toMillis } from "../../../utils/pkTime";
import { rs } from "../../../api/trace/describe";

const VERBS = { add: "Added", edit: "Edited", delete: "Deleted" };

/** saleQuantity → Sale quantity, ad_id → Ad id */
export const fieldName = (f) => {
  const s = f.replace(/_/g, " ").replace(/([a-z])([A-Z])/g, "$1 $2").toLowerCase();
  return s.charAt(0).toUpperCase() + s.slice(1);
};

export const showValue = (v) => (v === null || v === undefined ? "empty" : typeof v === "object" && toDate(v) ? pkDay(v) : String(v));

const short = (v) => {
  const s = showValue(v);
  return s.length > 30 ? `${s.slice(0, 30)}…` : s;
};
/** "Order status: Packed → In-Progress": the first changes, without dates and lists. */
export const changeText = ({ action, collection, count, label, changes = [] }) => {
  if (count) return label;
  if (action !== "edit") return "";
  const plain = changes.filter((c) =>
    collection === "users"
      ? c.field === "role"
      : ![c.before, c.after].some((v) => (v && typeof v === "object") || /^[[{]/.test(v)));
  if (!plain.length) return "";
  const more = plain.length > 2 ? `, and ${plain.length - 2} more` : "";
  return plain.slice(0, 2).map((c) => `${fieldName(c.field)}: ${short(c.before)} → ${short(c.after)}`).join(", ") + more;
};

/** The line as a sentence, e.g. "Added Sale ORD-123, Magic Mug x2, Rs 2,400". */
export const sentence = (line) => {
  if (!VERBS[line.action] || line.count) return line.label;
  const change = line.collection === "users" ? "" : changeText(line);
  return `${VERBS[line.action]} ${line.label}${change && ` (${change})`}`;
};

const storyKey = (l) =>
  l.count ? l.id : l.action === "sign-in" ? `sign-in/${l.uid}` : `${l.collection}/${l.recordId}`;

/** [main text, rest], e.g. ["Sale ORD-123", "Magic Mug x2, Rs 2,400"] */
const titleOf = (line, nameOf) => {
  if (line.action === "sign-in") return ["Sign-ins", ""];
  if (line.count) return [line.subTab || line.tab, ""];
  if (line.collection === "users") return ["Account of", nameOf({ uid: line.recordId, email: line.label.match(/[^\s:]+@[^\s:]+/)?.[0] ?? line.email })];
  const [main, ...rest] = line.label.split(", ");
  return [main, rest.join(", ")];
};

/**
 * Newest day first → stories. A story is everything that happened to one record
 * that day, in time order, so "added, then deleted" reads the way it happened.
 * Bulk actions are their own story; a person's sign-ins are one story.
 * oneStory: true joins the days, for the full history of a record.
 */
export const groupStories = (lines, nameOf, oneStory = false) => {
  const days = new Map();
  [...lines]
    .sort((a, b) => toMillis(a.at) - toMillis(b.at))
    .forEach((line) => {
      const day = oneStory ? "all" : pkDay(line.at);
      if (!days.has(day)) days.set(day, new Map());
      const stories = days.get(day);
      const key = storyKey(line);
      const steps = [...(stories.get(key)?.steps || []), line];
      stories.delete(key); // re-added last, so the story with the latest step is on top
      stories.set(key, {
        key, steps, tab: line.tab, recordId: line.recordId, collection: line.collection,
        title: titleOf(line, nameOf),
        signIns: line.action === "sign-in",
        hasHistory: !line.count && line.collection !== "users",
      });
    });
  return [...days.entries()]
    .sort(([a], [b]) => b.localeCompare(a))
    .map(([day, stories]) => ({ day, stories: [...stories.values()].reverse() }));
};

export const amount = (n, unit) =>
  n === null || n === undefined
    ? "not measured"
    : unit === "Rs"
      ? n < 0 ? `−${rs(-n)}` : rs(n)
      : `${n < 0 ? "−" : ""}${Math.abs(n).toLocaleString("en-US")} ${Math.abs(n) === 1 ? unit.replace(/s$/, "") : unit}`;

export const signed = (n, unit) => (n > 0 ? `+${amount(n, unit)}` : amount(n, unit));

export const effectText = (effect) => {
  if (!effect) return "";
  const parts = (effect.items || []).map((i) => `${i.tab}: ${i.stat} ${signed(i.change, i.unit)}`);
  (effect.notMeasured || []).forEach((m) => parts.push(`${m}: not measured`));
  if (!parts.length) parts.push("No numbers changed");
  return [...parts, ...(effect.notes || [])].join("; ");
};

/** Quotes a cell; a leading = + - @ would run as a formula in Excel, so it gets an apostrophe. */
const cell = (v) => {
  const s = String(v ?? "");
  return `"${(/^[=+\-@\t\r]/.test(s) ? `'${s}` : s).replace(/"/g, '""')}"`;
};

export const pkTime = (v) => formatPkTime(v);

export const toCsv = (lines) => {
  const rows = [...lines].sort((a, b) => toMillis(a.at) - toMillis(b.at)).map((l) => [
    pkDay(l.at), pkTime(l.at), l.email, l.tab, l.subTab || "", l.action, sentence(l), l.recordId,
    (l.changes || []).map((c) => `${c.field}: ${showValue(c.before)} → ${showValue(c.after)}`).join("; "),
    effectText(l.effect),
  ]);
  const header = ["Date", "Time (Pakistan)", "User", "Tab", "Sub-tab", "Action", "What happened", "Record id", "Changed fields", "Effect"];
  // The BOM makes Excel read it as UTF-8
  return `\uFEFF${[header, ...rows].map((r) => r.map(cell).join(",")).join("\r\n")}`;
};
