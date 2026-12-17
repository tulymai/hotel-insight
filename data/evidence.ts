import type { Review } from "./service";
// Demo policy, not a statistical confidence threshold.
export const minimum = 10;
export function eligible(x: { total: number; counts: number[] }) {
  return x.total >= minimum && x.counts[1] > 0;
}
export function periodsFor(rows: Review[]) {
  if (!rows.length) return [];
  const first = rows.reduce((d, r) => Math.min(d, r.day), 32);
  const last = rows.reduce((d, r) => Math.max(d, r.day), 0);
  const step = last - first < 10 ? 1 : 3;
  return Array.from(
    { length: Math.ceil((last - first + 1) / step) },
    (_, i) => {
      const start = first + i * step,
        end = Math.min(last, start + step - 1);
      return {
        start,
        end,
        items: rows.filter((r) => r.day >= start && r.day <= end),
      };
    },
  );
}
