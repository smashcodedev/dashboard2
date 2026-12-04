import { endOfDay, startOfDay } from "../../pages/Marketing/utils/adRange";

/**
 * Cleans form values before saving a marketing record.
 * startDate / endDate are stored as the start and end of their days,
 * or null when the ad has no order-date range.
 */
export const normalizeMarketingInput = (data) => ({
  ...data,
  adId: String(data.adId || "").trim(),
  amount: Number(data.amount) || 0,
  startDate: data.startDate ? startOfDay(data.startDate) : null,
  endDate: data.endDate ? endOfDay(data.endDate) : null,
});
