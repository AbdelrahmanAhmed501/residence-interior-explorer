/** Assumed vertical dimensions: the plan gives none of these. */
export const CEILING = 2.9;
export const HEIGHTS = {
  window: { sill: 0.9, head: 2.25 },
  high: { sill: 1.6, head: 2.25 },
  door: { sill: 0, head: 2.1 },
  slider: { sill: 0, head: 2.1 },
  double: { sill: 0, head: 2.25 },
  balcony: { sill: 0, head: 2.35 },
} as const;
