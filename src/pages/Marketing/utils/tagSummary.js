const PLATFORM_NOTE = {
  "Meta Ad": "a Meta Ad only tags Website & WhatsApp sales",
  "Daraz Ad": "a Daraz Ad only tags Daraz sales",
};

/** Plain-text summary of what auto-tagging did, for the alert after saving. */
export const tagSummary = ({ tagged, untagged, skipped, otherPlatform, onAd, adCost }, expenseType) => {
  const s = (n) => (n === 1 ? "" : "s");
  const lines = [`Tagged ${tagged} new sale${s(tagged)} with this Ad ID.`];
  if (untagged) lines.push(`Removed this Ad ID from ${untagged} sale${s(untagged)} now outside the range.`);
  if (skipped) lines.push(`Skipped ${skipped} sale${s(skipped)} that already had another ad.`);
  if (otherPlatform) {
    lines.push(`Not tagged: ${otherPlatform} sale${s(otherPlatform)} in this range on other platforms (${PLATFORM_NOTE[expenseType] || "platform rule"}).`);
  }
  lines.push(`${onAd} sale${s(onAd)} now on this ad · Ad cost per sale: Rs. ${adCost.toFixed(2)}`);
  return lines.join("\n");
};
