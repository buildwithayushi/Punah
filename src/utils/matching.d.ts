/**
 * Types for the pure JS matching mirror in matching.js. Keep in sync with the
 * SQL functions public.match_keywords / match_score / request_matches_listing.
 */

export interface MatchRequest {
  title: string;
  description?: string;
  categoryId?: string | null;
  budget?: number | null;
}

export interface MatchListing {
  title: string;
  description?: string;
  categoryId?: string | null;
  categoryName?: string;
  category?: string;
  price?: number | null;
  status?: string;
}

export declare function matchKeywords(text: string | null | undefined): string[];

export declare function similarity(a: string, b: string): number;

export declare function matchScore(req: MatchRequest, item: MatchListing): number;

export declare function requestMatchesListing(
  req: MatchRequest,
  item: MatchListing
): boolean;

export declare function findMatchingListings<
  TReq extends MatchRequest,
  TItem extends MatchListing
>(request: TReq, listings: TItem[]): TItem[];
