import { parse } from "papaparse";
import { aspects, sources, type Review } from "./service";
export const fields = {
  hotels: "hotel_id hotel_name",
  reviews:
    "review_id hotel_id platform review_date original_text normalized_text original_rating rating_scale normalized_rating overall_sentiment",
  absa_results: "review_id aspect sentiment evidence_text",
};
export type Kind = keyof typeof fields;
export const kinds = Object.keys(fields) as Kind[];
export type Table = {
  kind: Kind;
  headers: string[];
  mapping: Record<string, string>;
  rows: string[][];
};
export type Dataset = {
  names: string[];
  periods: number[][];
  reviews: Review[];
  missing: number;
  mentions: number;
};
export function readCSV(kind: Kind, text: string): Table {
  const result = parse<string[]>(text.replace(/^\uFEFF/, ""), {
    skipEmptyLines: "greedy",
    delimitersToGuess: [",", ";", "\t"],
  });
  if (result.errors.length)
    throw Error(kind + ".csv · " + result.errors[0].message);
  const [head, ...rows] = result.data;
  if (!head || !rows.length) throw Error(kind + ".csv không có dữ liệu");
  const headers = head.map((s) => s.trim());
  if (headers.some((x) => !x) || new Set(headers).size !== headers.length)
    throw Error(kind + ".csv có tên cột trống hoặc trùng");
  const bad = rows.findIndex((r) => r.length !== headers.length);
  if (bad >= 0)
    throw Error(kind + ".csv · bản ghi " + (bad + 1) + " sai số cột");
  const mapping = Object.fromEntries(
    fields[kind]
      .split(" ")
      .map((k) => [k, headers.find((h) => h.toLowerCase() === k) || ""]),
  );
  return { kind, headers, rows, mapping };
}
function each(t: Table, cb: (v: Record<string, string>, pos: string) => void) {
  const keys = fields[t.kind].split(" ");
  const idx = keys.map((k) => t.headers.indexOf(t.mapping[k]));
  if (idx.includes(-1) || new Set(idx).size !== idx.length)
    throw Error(
      t.kind + ".csv · cần ghép đủ các cột và không dùng lại cùng một cột",
    );
  t.rows.forEach((row, i) => {
    const pos = t.kind + ".csv · bản ghi " + (i + 1) + " · ";
    const v: Record<string, string> = {};
    keys.forEach((k, j) => {
      v[k] = row[idx[j]].trim();
      if (!v[k]) throw Error(pos + "trống " + k);
    });
    if (t.kind === "absa_results") {
      const c = row[t.headers.indexOf("confidence")]?.trim();
      if (c) number(c, pos + "confidence", 1);
    }
    cb(v, pos);
  });
}
function number(s: string, pos: string, max: number) {
  if (!/^\d+(\.\d+)?$/.test(s) || !Number.isFinite(+s) || +s > max)
    throw Error(pos + " cần số từ 0 đến " + max);
  return +s;
}
function find(options: string[], s: string, pos: string) {
  const i = options.findIndex((x) => x.toLowerCase() === s.toLowerCase());
  if (i < 0) throw Error(pos + " chỉ nhận " + options.join(", "));
  return i;
}
const labels = ["positive", "negative", "neutral"];
export function validate(files: Partial<Record<Kind, Table>>): Dataset {
  for (const k of kinds) if (!files[k]) throw Error("Còn thiếu " + k + ".csv");
  const names: string[] = [],
    ids = new Map<string, number>(),
    map = new Map<string, Review>(),
    periods: Set<number>[] = [];
  each(files.hotels!, ({ hotel_id, hotel_name }, p) => {
    if (ids.has(hotel_id)) throw Error(p + "trùng hotel_id");
    ids.set(hotel_id, names.length);
    names.push(hotel_name + " · " + hotel_id);
    periods.push(new Set());
  });
  each(files.reviews!, (v, p) => {
    const id = v.review_id,
      hotel = ids.get(v.hotel_id);
    if (map.has(id)) throw Error(p + "trùng review_id");
    if (hotel === undefined)
      throw Error(p + "hotel_id không có trong hotels.csv");
    const d = v.review_date;
    if (
      !/^\d{4}-\d{2}-\d{2}$/.test(d) ||
      !Number.isFinite(Date.parse(d)) ||
      new Date(d).toISOString().slice(0, 10) !== d
    )
      throw Error(p + "review_date cần ngày hợp lệ YYYY-MM-DD");
    const [year, month, day] = d.split("-").map(Number);
    const scale = number(v.rating_scale, p + "rating_scale", 10000);
    if (!scale) throw Error(p + "rating_scale phải lớn hơn 0");
    number(v.original_rating, p + "original_rating", scale);
    periods[hotel].add(year * 100 + month);
    map.set(id, {
      id,
      hotel,
      year,
      month,
      day,
      text: v.original_text,
      normalized: v.normalized_text,
      score: number(v.normalized_rating, p + "normalized_rating", 10),
      source: find(sources, v.platform, p + "platform"),
      aspect: -1,
      sentiment: find(labels, v.overall_sentiment, p + "overall_sentiment"),
      mentions: [],
    });
  });
  each(files.absa_results!, (v, p) => {
    const r = map.get(v.review_id);
    if (!r) throw Error(p + "review_id không có trong reviews.csv");
    const aspect = find(aspects, v.aspect, p + "aspect"),
      sentiment = find(labels, v.sentiment, p + "sentiment");
    if (r.mentions.some((t) => t.aspect === aspect))
      throw Error(p + "trùng cặp review_id và aspect");
    if (!r.text.includes(v.evidence_text))
      throw Error(p + "evidence_text không nằm trong câu gốc");
    r.mentions.push({ aspect, sentiment, quote: v.evidence_text });
    if (sentiment === 1 && r.aspect === -1) r.aspect = aspect;
  });
  const reviews = [...map.values()].sort((a, b) => b.day - a.day);
  return {
    names,
    periods: periods.map((x) => [...x].sort((a, b) => b - a)),
    reviews,
    missing: reviews.filter((r) => !r.mentions.length).length,
    mentions: files.absa_results!.rows.length,
  };
}
