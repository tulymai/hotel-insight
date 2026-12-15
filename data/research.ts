import { aspects, sources, type Review } from "./service";
export const runs = 200;
export function ranking(rows: Review[]) {
  const stats = aspects.map((name, i) => ({ name, i, n: 0, bad: 0 }));
  for (const r of rows)
    for (const t of r.mentions) {
      const a = stats[t.aspect];
      a.n++;
      if (t.sentiment === 1) a.bad++;
    }
  return stats.sort(
    (a, b) => b.bad * a.n - a.bad * b.n || b.n - a.n || a.i - b.i,
  );
}
type Rank = ReturnType<typeof ranking>;
export function contrast(base: Rank, other: Rank, k: number) {
  if ([...base, ...other].some((a) => !a.n)) return null;
  const positions = base.map((x) => other.findIndex((y) => x.i === y.i));
  const overlap = positions.slice(0, k).filter((x) => x < k).length;
  const reversed = positions.reduce(
    (n, x, i) => n + positions.slice(i + 1).filter((y) => y < x).length,
    0,
  );
  return { positions, overlap, reversed };
}
export function stability(rows: Review[]) {
  let seed = 42;
  function random() {
    seed = (seed * 16807) % 2147483647;
    return seed / 2147483647;
  }
  const groups = sources.map((_, i) => rows.filter((r) => r.source === i));
  const trials: number[][] = [];
  for (let i = 0; i < runs; i++) {
    const set = groups.flatMap((g) =>
      g.map(() => g[Math.floor(random() * g.length)]),
    );
    const sorted = ranking(set);
    if (sorted.every((a) => a.n)) trials.push(sorted.map((x) => x.i));
  }
  return trials;
}
// Hold out entire normalized text groups so repeated mock sentences cannot cross folds.
export function compareModels(rows: Review[]) {
  const keys = Array.from(new Set(rows.map((r) => r.normalized))).sort();
  const ids = new Map(keys.map((x, i) => [x, i % 5]));
  const predictions = [[], []] as number[][];
  let evaluated = 0;
  for (let fold = 0; fold < 5; fold++) {
    const train = rows.filter((r) => ids.get(r.normalized) !== fold),
      test = rows.filter((r) => ids.get(r.normalized) === fold);
    const fits = [fit(train, false), fit(train, true)];
    if (fits.some((x) => !x) || !test.length) continue;
    evaluated++;
    for (const r of test)
      fits.forEach((f, j) => predictions[j].push(f!(r) - r.score));
  }
  return {
    evaluated,
    n: predictions[0].length,
    keys: keys.length,
    metrics: predictions.map((errors) =>
      errors.length
        ? {
            mae: errors.reduce((a, v) => a + Math.abs(v), 0) / errors.length,
            rmse: Math.sqrt(
              errors.reduce((a, v) => a + v * v, 0) / errors.length,
            ),
          }
        : null,
    ),
  };
}
function fit(train: Review[], separate: boolean) {
  const n = 1 + aspects.length * (separate ? 2 : 1);
  function features(r: Review) {
    const v = Array(n).fill(0) as number[];
    v[0] = 1;
    for (const t of r.mentions)
      if (t.sentiment < 2) {
        if (separate) v[1 + 2 * t.aspect + t.sentiment] = 1;
        else v[1 + t.aspect] = t.sentiment === 0 ? 1 : -1;
      }
    return v;
  }
  const a = Array.from({ length: n }, () => Array(n + 1).fill(0) as number[]);
  for (const r of train) {
    const v = features(r);
    for (let i = 0; i < n; i++)
      if (v[i]) {
        for (let j = 0; j < n; j++) a[i][j] += v[i] * v[j];
        a[i][n] += v[i] * r.score;
      }
  }
  for (let j = 0; j < n; j++) {
    let pivot = j;
    for (let i = j + 1; i < n; i++)
      if (Math.abs(a[i][j]) > Math.abs(a[pivot][j])) pivot = i;
    if (Math.abs(a[pivot][j]) < 1e-8) return null;
    [a[j], a[pivot]] = [a[pivot], a[j]];
    const d = a[j][j];
    for (let k = j; k <= n; k++) a[j][k] /= d;
    for (let i = 0; i < n; i++)
      if (i !== j) {
        const w = a[i][j];
        for (let k = j; k <= n; k++) a[i][k] -= w * a[j][k];
      }
  }
  return (r: Review) => features(r).reduce((s, v, i) => s + v * a[i][n], 0);
}
