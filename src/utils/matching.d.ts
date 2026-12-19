export declare function findMatchingListings<
  TReq extends { item: string; description?: string; category?: string; budget?: number },
  TItem extends { status: string; price: number; title: string; category: string; description?: string }
>(request: TReq, listings: TItem[]): TItem[];
