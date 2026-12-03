import { doc, writeBatch } from "firebase/firestore";
import { db } from "../../firebase/firebase";
import { fetchSales } from "../Sales/getSales";
import {
  getAdRange,
  isSaleInAdRange,
  platformMatchesExpenseType,
} from "../../pages/Marketing/utils/adRange";

const BATCH_LIMIT = 450;

const hasAd = (sale) => !!String(sale?.ad_id || "").trim();

/**
 * Applies an ad to sales by ORDER DATE.
 *
 * 1. Sales with no ad_id, placed inside the ad's range and on a platform
 *    that matches the expense type, get this ad_id.
 * 2. Sales that already have a different ad_id are never overwritten.
 * 3. Sales already on this ad (or on its previous Ad ID, when the ID was
 *    edited) that are now outside the range, or on a non-matching
 *    platform, are untagged.
 * 4. adCost is recalculated for every sale left on this ad:
 *    ad amount ÷ number of sales on the ad.
 *
 * Ads without a range only get step 4 (and an ID rename if it changed).
 */
export const tagSalesWithAd = async ({ ad, previousAdId }) => {
  const adId = String(ad?.adId || "").trim();
  const result = { tagged: 0, untagged: 0, skipped: 0, otherPlatform: 0, onAd: 0, adCost: 0 };
  if (!adId) return result;

  const sales = await fetchSales();
  const range = getAdRange(ad);
  const ownIds = new Set([adId, String(previousAdId || "").trim()].filter(Boolean));
  const eligible = (s) =>
    isSaleInAdRange(s, range) && platformMatchesExpenseType(s, ad.expenseType);

  // saleId → { ad_id, adCost } (only fields that change)
  const changes = new Map();
  const finalAdId = new Map(); // saleId → ad_id after this run

  sales.forEach((s) => {
    const current = String(s.ad_id || "").trim();
    let next = current;

    if (ownIds.has(current)) {
      if (!range || eligible(s)) {
        next = adId; // keep (rename if the Ad ID was edited)
      } else {
        next = ""; // now outside the range → untag
        result.untagged += 1;
      }
    } else if (range && eligible(s)) {
      if (hasAd(s)) {
        result.skipped += 1; // belongs to another ad → never overwrite
      } else {
        next = adId;
        result.tagged += 1;
      }
    } else if (range && isSaleInAdRange(s, range) && !hasAd(s)) {
      result.otherPlatform += 1; // in range, but this expense type doesn't cover its platform
    }

    finalAdId.set(s.id, next);
    if (next !== current) {
      changes.set(s.id, { ad_id: next, ...(next ? {} : { adCost: 0 }) });
    }
  });

  // Recalculate adCost for every sale on this ad
  const onAd = sales.filter((s) => finalAdId.get(s.id) === adId);
  const amount = Number(ad.amount) || 0;
  const adCost = onAd.length ? amount / onAd.length : 0;
  onAd.forEach((s) => {
    if (Number(s.adCost) !== adCost || changes.has(s.id)) {
      changes.set(s.id, { ...(changes.get(s.id) || {}), ad_id: adId, adCost });
    }
  });

  result.onAd = onAd.length;
  result.adCost = adCost;

  const entries = [...changes.entries()];
  for (let i = 0; i < entries.length; i += BATCH_LIMIT) {
    const batch = writeBatch(db);
    entries.slice(i, i + BATCH_LIMIT).forEach(([saleId, update]) => {
      batch.update(doc(db, "sales", saleId), update);
    });
    await batch.commit();
  }

  return result;
};
