/**
 * Pure keyword-matching function for SpotDeal buyer requests.
 * Kept framework-agnostic so it can be reused directly in the Node/Express backend.
 */
const STOP_WORDS = new Set([
  "the",
  "and",
  "for",
  "with",
  "need",
  "want",
  "looking",
  "any",
  "from",
  "near",
  "good",
  "used",
  "clean",
  "urgent",
]);

function tokenize(text) {
  return String(text || "")
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, " ")
    .split(/\s+/)
    .filter((w) => w.length >= 2 && !STOP_WORDS.has(w));
}

/**
 * Returns listings that match a buyer request by keyword overlap, category,
 * and optional budget ceiling.
 */
export function findMatchingListings(request, listings) {
  const reqTokens = new Set(tokenize(`${request.item} ${request.description || ""}`));
  if (reqTokens.size === 0) return [];

  return listings
    .filter((item) => item.status !== "sold")
    .filter((item) => !request.budget || item.price <= request.budget)
    .map((item) => {
      const itemTokens = tokenize(`${item.title} ${item.category} ${item.description || ""}`);
      let overlap = 0;
      for (const tok of itemTokens) {
        if (reqTokens.has(tok)) overlap += 1;
      }
      const categoryBonus =
        request.category && item.category === request.category ? 1.5 : 0;
      const score = overlap + categoryBonus;
      return { item, score };
    })
    .filter((entry) => entry.score >= 2)
    .sort((a, b) => b.score - a.score)
    .map((entry) => entry.item);
}
