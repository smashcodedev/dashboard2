import { toMillis, formatPkDateTime } from "../../../utils/pkTime";

/** Message when a delivered date is earlier than the order date, otherwise "". Used to warn before saving (never blocks). */
export function deliveredBeforeOrderMessage(orderDate, deliveredAt) {
  const o = toMillis(orderDate), d = toMillis(deliveredAt);
  if (o === null || d === null || d >= o) return "";
  return `The delivered date (${formatPkDateTime(deliveredAt)}) is earlier than the order date (${formatPkDateTime(orderDate)}). Save anyway?`;
}
