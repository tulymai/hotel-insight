import { aspects, type Review } from "./service";
// OLS on mock reviews only. One row per review; positive and negative indicators
// for each aspect. Neutral and absent both have zero on both indicators.
export function impact(rows: Review[]) {
  const n = 1 + 2 * aspects.length;
  const a = Array.from({ length: n }, () => Array(n + 1).fill(0) as number[]);
  const counts = aspects.map(() => [0, 0, 0]);
  for (const r of rows) {
    const x = Array(n).fill(0);
    x[0] = 1;
    for (const t of r.mentions) {
      counts[t.aspect][t.sentiment]++;
      if (t.sentiment < 2) x[1 + 2 * t.aspect + t.sentiment] = 1;
    }
    for (let i = 0; i < n; i++)
      if (x[i]) {
        for (let j = 0; j < n; j++) a[i][j] += x[j];
        a[i][n] += r.score;
      }
  }
  // Solve normal equations with partial pivoting. Reject unidentified fits.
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
  return aspects.map((name, i) => {
    const reward = a[1 + i * 2][n],
      penalty = a[2 + i * 2][n];
    const regular = reward >= 0 && penalty <= 0;
    const span = reward - penalty;
    const total = counts[i].reduce((s, v) => s + v, 0);
    return {
      i,
      name,
      reward,
      penalty,
      counts: counts[i],
      total,
      performance: (100 * counts[i][0]) / total,
      ia: regular && span > 1e-8 ? (reward + penalty) / span : null,
      sparse: Math.min(...counts[i].slice(0, 2)) < 10,
    };
  });
}
