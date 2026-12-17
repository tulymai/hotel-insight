import { parse } from "papaparse";
export const names = [
  "hotels",
  "reviews",
  "absa_results",
  "priority_results",
  "asymmetric_results",
  "stability_results",
  "experiment_results",
];
export const labels = ["Tích cực", "Tiêu cực", "Trung tính", "Trái chiều"];
type Row = Record<string, string>;
export function loadColline(files: Record<string, string>) {
  const tables = names.map((name) => {
    const csv = files[name + ".csv"];
    if (!csv) throw Error("Thiếu " + name + ".csv");
    const result = parse<Row>(csv, { header: true, skipEmptyLines: "greedy" });
    if (result.errors.length || !result.data.length)
      throw Error("CSV lỗi hoặc trống · " + name);
    return result.data;
  });
  const [h, r, a, p, i, s, e] = tables;
  function check(ok: unknown, msg: string) {
    if (!ok) throw Error("Kiểm tra lại " + msg);
  }
  function unique(rows: Row[], key: string) {
    return (
      rows.every((x) => x[key]) &&
      new Set(rows.map((x) => x[key])).size === rows.length
    );
  }
  function num(v: string, min = -Infinity, max = Infinity) {
    return !!v?.trim() && Number.isFinite(+v) && +v >= min && +v <= max;
  }
  check(
    h.length === 1 &&
      [h, r, a, p, i, s].flat().every((x) => x.hotel_id === "DL001"),
    "hotel_id · chỉ hỗ trợ DL001",
  );
  check(
    unique(r, "review_id") &&
      r.every(
        (x) =>
          x.original_text &&
          x.platform &&
          num(x.normalized_rating, 0, 5) &&
          Math.abs(
            +x.normalized_rating - (5 * +x.original_rating) / +x.rating_scale,
          ) < 0.001,
      ),
    "reviews.csv",
  );
  const ids = new Map(r.map((x) => [x.review_id, x]));
  check(
    [p, i, s].every((t) => t.length === 5 && unique(t, "aspect")) &&
      unique(p, "rank"),
    "5 nhóm và thứ hạng",
  );
  const groups = p
    .sort((x, y) => +x.rank - +y.rank)
    .map((x, j) => {
      const impact = i.find((y) => y.aspect === x.aspect),
        boot = s.find((y) => y.aspect === x.aspect);
      if (!impact || !boot) throw Error("Thiếu nhóm " + x.aspect);
      check(
        +x.rank === j + 1 &&
          x.rank === boot.rank &&
          [x, impact, boot].every((y) => y.model === "Direct") &&
          num(x.priority_score) &&
          num(impact.reward) &&
          num(impact.penalty) &&
          num(impact.IA, -1, 1) &&
          num(impact.RIOS) &&
          num(impact.performance, 0, 1) &&
          num(boot.top1_frequency, 0, 1) &&
          num(boot.top_k_frequency, 0, 1) &&
          boot.k === "3" &&
          boot.n_bootstrap === s[0].n_bootstrap &&
          num(boot.n_bootstrap, 1),
        x.aspect,
      );
      return {
        ...x,
        impact,
        boot,
        aspect: x.aspect,
        rank: x.rank,
        priority_score: x.priority_score,
        recommendation: x.recommendation,
      };
    });
  check(
    new Set(a.map((x) => JSON.stringify([x.review_id, x.aspect]))).size ===
      a.length &&
      a.every(
        (x) =>
          ids.has(x.review_id) &&
          labels.includes(x.sentiment) &&
          p.some((y) => y.aspect === x.aspect),
      ),
    "absa_results.csv",
  );
  check(
    unique(e, "experiment_id") &&
      e.every(
        (x) =>
          x.task &&
          x.model &&
          [x.macro_f1, x.micro_f1].some((v) => num(v, 0, 1)),
      ),
    "experiment_results.csv",
  );
  const mentions = new Map<string, Row[]>();
  for (const x of a)
    mentions.set(x.review_id, [...(mentions.get(x.review_id) || []), x]);
  return { hotel: h[0], r, a, groups, e, mentions };
}
