/** Same-origin Host routes owned by the marketplace bundle. */
export const SEARCH_ROUTE = '/dsh-plugin-marketplace/search'
export const ADD_ROUTE = '/dsh-plugin-marketplace/add'

/** Manifest-validated public GitHub bundle rendered as one marketplace card. */
export interface MarketplaceEntry {
  readonly repository: string
  readonly packageName: string
  readonly description: string | null
  readonly htmlUrl: string
  readonly defaultBranch: string
  readonly stars: number
  readonly forks: number
  readonly license: string | null
  readonly updatedAt: string
  readonly installSpec: string
}

/** Search result plus the anonymous GitHub search allowance. */
export interface MarketplaceSearchResult {
  readonly entries: readonly MarketplaceEntry[]
  readonly rateLimitRemaining: number | null
}

/** Successful profile mutation returned to the browser. */
export interface MarketplaceAddReceipt {
  readonly repository: string
  readonly packageName: string
  readonly restartRequired: true
}

/** JSON response shared by both routes. */
export type MarketplaceResponse<T> =
  | { readonly ok: true; readonly value: T }
  | { readonly ok: false; readonly error: string }
