import { toMillis } from "../../utils/pkTime";

export const MARKETING_TYPES = ["Meta Ad", "Daraz Ad", "Other"];

/**
 * Checks one marketing (ad spend) entry. Returns a list of plain messages; an empty list means it is fine.
 * requireDate=false is for the Add form, which saves the server time when no date is given (as before).
 */
export function validateMarketing(data, { requireDate = true } = {}) {
  const errors = [];
  const raw = data?.amount;
  const amount = Number(raw);
  if (raw === "" || raw === undefined || raw === null || !Number.isFinite(amount) || amount <= 0) {
    errors.push("Amount must be more than 0.");
  }
  const hasDate = data?.date !== undefined && data?.date !== null && data?.date !== "";
  if ((requireDate || hasDate) && toMillis(data?.date) === null) errors.push("Choose a valid date.");
  if (!MARKETING_TYPES.includes(data?.expenseType)) errors.push("Choose the expense type.");
  if (!String(data?.adId ?? "").trim()) errors.push("Ad ID is required.");
  // Optional order-date range for auto-tagging sales: both or neither, From on or before To
  const hasStart = !!data?.startDate, hasEnd = !!data?.endDate;
  if (hasStart !== hasEnd) errors.push("Pick both From and To order dates, or leave both empty.");
  else if (hasStart && toMillis(data.startDate) > toMillis(data.endDate)) errors.push("The From date must be on or before the To date.");
  return errors;
}
