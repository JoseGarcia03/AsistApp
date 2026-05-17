// features/reportes/utils/filter-helpers.ts
// Pure functions for filter draft state — no side effects, easy to test.

import type { FilterDraftState } from "@/features/reportes/types";

/**
 * Build URLSearchParams from a FilterDraftState.
 * Omits empty strings, undefined, and "all" values.
 *
 * Pure function — does not depend on React or Next.js context.
 */
export function buildFilterParams(
  draft: FilterDraftState,
): URLSearchParams {
  const params = new URLSearchParams();

  for (const [key, value] of Object.entries(draft)) {
    if (
      value !== undefined &&
      value !== "" &&
      value !== "all"
    ) {
      params.set(key, value);
    }
  }

  return params;
}

/**
 * Compare two FilterDraftState objects for equality.
 * Returns true if they differ (draft is dirty).
 *
 * Pure function — uses JSON.stringify for deep comparison.
 */
export function isFilterDirty(
  draft: FilterDraftState,
  initial: FilterDraftState,
): boolean {
  return JSON.stringify(draft) !== JSON.stringify(initial);
}

/**
 * Default attendance report filters (current month).
 * Requires getDefaultDateFrom and getDefaultDateTo to be passed in
 * since those functions depend on the current date.
 */
export function getDefaultAttendanceFilters(
  dateFrom: string,
  dateTo: string,
): FilterDraftState {
  return { dateFrom, dateTo };
}

/**
 * Default audit report filters (last 7 days).
 */
export function getDefaultAuditFilters(
  dateFrom: string,
  dateTo: string,
): FilterDraftState {
  return { dateFrom, dateTo };
}
