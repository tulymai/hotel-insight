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
export const detailNames = ["recommendation_details", "dashboard_evidence"];
export const optionalNames = [...detailNames, "model_comparison"];
export const labels = ["Tích cực", "Tiêu cực", "Trung tính", "Trái chiều"];
type RowWithEvidence = { [key: string]: any; evidence: Row[] };
type Row = Record<string, string>;
export function loadColline(files: Record<string, string>) {
  const extended = detailNames.some(n => files[n + ".csv"] !== undefined);
  const compare = files["model_comparison.csv"] !== undefined;
  if (compare && !extended) throw Error("Cần thêm 2 CSV Top 3 khi nhập model_comparison.csv");
  const tables = (compare ? [...names, ...optionalNames] : extended ? [...names, ...detailNames] : names).map((name) => {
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
  const details = tables[7] || [];
  const examples = tables[8] || [];
  const issues = details.map((x): RowWithEvidence => {
    const evidence = examples.filter(y => y.aspect_group === x.aspect_group && y.aspect === x.aspect);
    check(x.hotel_id === "DL001" && x.aspect?.trim() && ((+x.issue_rank > 3 && !x.action && !x.department && !x.kpi) || (x.action?.trim() && x.department?.trim() && x.kpi?.trim()))
      && /^[1-9]$/.test(x.issue_rank) && groups.some(g => g.aspect === x.aspect_group)
      && /^[1-9]\d*$/.test(x.total_reviews) && /^(0|[1-9]\d*)$/.test(x.negative_count)
      && +x.negative_count <= +x.total_reviews && +x.total_reviews <= r.length
      && Math.abs(+x.negative_rate - +x.negative_count / +x.total_reviews) < 0.0001,
      "recommendation_details.csv");
    check(evidence.length === +x.example_count && evidence.length <= 3 && unique(evidence, "review_id") &&
      evidence.every(y => y.hotel_id === x.hotel_id && y.issue_rank === x.issue_rank &&
        y.evidence_text?.trim() && y.sentiment === "Tiêu cực" &&
        r.some(z => z.review_id === y.review_id && z.platform === y.platform)), "dashboard_evidence.csv");
    return { ...x, evidence };
  }).sort((x,y) => +x["issue_rank"] - +y["issue_rank"]);
  if (extended) {
    for (const g of groups) {
      const list = details.filter(x => x.aspect_group === g.aspect);
      check(list.length >= 3 && list.every(x=>+x.issue_rank<=list.length) && unique(list,"issue_rank") && unique(list,"aspect"), "Top 3 · " + g.aspect);
    }
    check(issues.reduce((n,x) => n+x.evidence.length,0) === examples.length, "dashboard_evidence.csv");
  }
  const comparison = tables[9] || [];
  const balanced: typeof groups = [];
  if (compare) {
    const valid = (condition: unknown) => check(condition, "model_comparison.csv · cần 5 nhóm khớp với Direct và 5 nhóm Balanced");
    valid(comparison.length === 10);
    for (const model of ["Direct", "Balanced"]) {
      const rows = comparison.filter(x => x.model === model).sort((a,b) => +a.rank - +b.rank);
      valid(rows.length === 5 && unique(rows,"aspect"));
      rows.forEach((x,j) => {
        const ref = groups.find(g => g.aspect === x.aspect);
        if (!ref) throw Error("Nhóm không khớp trong model_comparison.csv");
        valid(x.hotel_id === h[0].hotel_id && x.aspect_group === x.aspect &&
          +x.rank === j+1 && num(x.priority_score,0) && (!j || +x.priority_score <= +rows[j-1].priority_score) &&
          num(x.performance,0,1) && num(x.IA,-1,1) && num(x.RIOS,0) && num(x.penalty) && num(x.reward) &&
          x.category && x.quadrant && x.n_bootstrap === ref.boot.n_bootstrap &&
          num(x.top1_frequency,0,1) && num(x.top3_frequency,+x.top1_frequency,1));
        if (model === "Direct") {
          valid(x.rank === ref.rank && Math.abs(+x.priority_score - +ref.priority_score)<1e-6 &&
            +x.top1_frequency === +ref.boot.top1_frequency && +x.top3_frequency === +ref.boot.top_k_frequency);
        } else {
          balanced.push({ aspect:x.aspect, rank:x.rank, priority_score:x.priority_score,
            recommendation:ref.recommendation,
            impact:{aspect:x.aspect,model,reward:x.reward,penalty:x.penalty,IA:x.IA,RIOS:x.RIOS,
              performance:x.performance,category:x.category,quadrant:x.quadrant},
            boot:{model,rank:x.rank,n_bootstrap:x.n_bootstrap,top1_frequency:x.top1_frequency,top_k_frequency:x.top3_frequency,k:"3"} });
        }
      });
    }
  }
  // Earlier uploads may have only the baseline or lack alternate scores.
  const fields = ["priority_score","S2","S3","S4"];
  const scenarios = comparison.length && comparison.every(x => fields.every(k => num(x[k],0)))
    ? comparison.map(x => ({
        model:x.model, aspect:x.aspect, scores:fields.map(k => Number(x[k])),
      })) : [];
  return { hotel: h[0], r, a, groups, balanced, e, mentions, issues, scenarios };
}
