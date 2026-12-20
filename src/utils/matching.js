/**
 * Pure keyword-matching mirror for SpotDeal buyer requests.
 *
 * This is a 1:1 mirror of the SQL functions in
 * `supabase/migrations/20261222010000_matching_reviews_reports.sql`:
 *
 *   match_keywords()            -> matchKeywords()
 *   match_score()               -> matchScore()
 *   request_matches_listing()   -> requestMatchesListing()
 *
 * The database is the source of truth (a trigger runs it on every new listing
 * and writes the `request_matched` notifications). This file exists so the same
 * logic can be explained and reused on the client. Change both together.
 */

/* Stop words, identical to the array in public.match_keywords(). */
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

/**
 * Normalise free text into distinct keywords: lowercase, split on anything
 * that is not a letter/digit, keep words of length >= 2, drop stop words.
 * Mirrors public.match_keywords().
 */
export function matchKeywords(text) {
  const words = String(text || "")
    .toLowerCase()
    .split(/[^a-z0-9]+/)
    .filter((w) => w.length >= 2 && !STOP_WORDS.has(w));
  return Array.from(new Set(words));
}

/** Trigram set of a string, the same way pg_trgm tokenises it (words padded
 *  with two leading and one trailing space). Used for the fuzzy title check. */
function trigrams(text) {
  const set = new Set();
  const words = String(text || "")
    .toLowerCase()
    .split(/[^a-z0-9]+/)
    .filter(Boolean);
  for (const word of words) {
    const padded = `  ${word} `;
    for (let i = 0; i + 3 <= padded.length; i += 1) {
      set.add(padded.slice(i, i + 3));
    }
  }
  return set;
}

/** A close JS approximation of pg_trgm's similarity(): |intersection| / |union|. */
export function similarity(a, b) {
  const ta = trigrams(a);
  const tb = trigrams(b);
  if (ta.size === 0 && tb.size === 0) return 1;
  if (ta.size === 0 || tb.size === 0) return 0;
  let inter = 0;
  for (const t of ta) if (tb.has(t)) inter += 1;
  const union = ta.size + tb.size - inter;
  return union === 0 ? 0 : inter / union;
}

/**
 * Deterministic part of the match: number of shared normalised keywords plus a
 * 1.5 bonus when the request and the listing are in the same category.
 * Mirrors public.match_score().
 *
 * @param {object} req   { title, description, categoryId }
 * @param {object} item  { title, description, categoryId, categoryName }
 */
export function matchScore(req, item) {
  const reqTokens = matchKeywords(
    `${req.title || ""} ${req.description || ""}`
  );
  const itemTokens = matchKeywords(
    `${item.title || ""} ${item.categoryName || item.category || ""} ${item.description || ""}`
  );

  const reqSet = new Set(reqTokens);
  let overlap = 0;
  for (const tok of itemTokens) if (reqSet.has(tok)) overlap += 1;

  const categoryBonus =
    req.categoryId && item.categoryId && req.categoryId === item.categoryId
      ? 1.5
      : 0;

  return overlap + categoryBonus;
}

/**
 * Full rule: inside budget AND (keyword score >= 2 OR the titles are fuzzy
 * similar). Mirrors public.request_matches_listing().
 *
 * @param {object} req   { title, description, categoryId, budget }
 * @param {object} item  { title, description, categoryId, categoryName, price }
 */
export function requestMatchesListing(req, item) {
  const withinBudget =
    req.budget == null || item.price == null || item.price <= req.budget;
  if (!withinBudget) return false;

  const score = matchScore(req, item);
  const fuzzyTitle = similarity(req.title || "", item.title || "") > 0.45;
  return score >= 2 || fuzzyTitle;
}

/**
 * Convenience helper: all matching listings, best match first. Sold / paused
 * items are skipped. Uses exactly the rules above.
 */
export function findMatchingListings(request, listings) {
  return listings
    .filter((item) => item.status !== "sold" && item.status !== "paused")
    .filter((item) => requestMatchesListing(request, item))
    .map((item) => ({ item, score: matchScore(request, item) }))
    .sort((a, b) => b.score - a.score)
    .map((entry) => entry.item);
}
