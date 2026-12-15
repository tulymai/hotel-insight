"use client";
import { useState } from "react";
import {
  ArrowUpRight,
  MessagesSquare,
  ChartNoAxesCombined,
  Layers,
} from "lucide-react";
import { analyze, labels, Review, sources } from "../data/service";
import "./aspects.css";
const tones = [0, 2, 1];
const fmt = (v: number) =>
  v.toLocaleString("vi-VN", { maximumFractionDigits: 1 });
const percent = (n: number, d: number) => (d ? fmt((100 * n) / d) + "%" : "—");
export default function AspectView({
  rows,
  month,
  open,
  priority,
}: {
  rows: Review[];
  month: number;
  open: (i: number, t: number) => void;
  priority: (i: number) => void;
}) {
  const [chosen, choose] = useState(-1),
    [sort, order] = useState(0),
    [counts, mode] = useState(false);
  const data = analyze(rows).filter((x) => x.total);
  if (!data.length)
    return <section>Chưa có lượt đề cập trong khoảng thời gian này.</section>;
  const volume = [...data].sort((a, b) => b.total - a.total);
  const worst = [...data].sort(
    (a, b) => b.counts[1] / b.total - a.counts[1] / a.total,
  );
  const best = [...data].sort(
    (a, b) => b.counts[0] / b.total - a.counts[0] / a.total,
  );
  const selected = data.find((x) => x.i === chosen) ?? worst[0];
  const entries = rows.flatMap((r) =>
    r.mentions
      .filter((t) => t.aspect === selected.i)
      .map((t) => ({ ...t, review: r })),
  );
  const negative = entries.filter((t) => t.sentiment === 1);
  const periods = Array.from({ length: 5 }, (_, i) => {
    const start = 1 + 6 * i,
      end =
        i === 4
          ? new Date(rows[0].year ?? 2026, month, 0).getDate()
          : start + 5;
    const part = entries.filter(
      (t) => t.review.day >= start && t.review.day <= end,
    );
    const n = part.filter((t) => t.sentiment === 1).length;
    return { start, end, n, total: part.length };
  });
  return (
    <div className="av">
      <div className="avStats">
        <section>
          <MessagesSquare />
          <div>
            Tổng lượt đề cập
            <strong>{fmt(data.reduce((s, x) => s + x.total, 0))}</strong>
            <small>Trong {fmt(rows.length)} đánh giá</small>
          </div>
        </section>
        <section>
          <Layers />
          <div>
            Được nhắc nhiều nhất<strong>{volume[0].name}</strong>
            <small>{volume[0].total} lượt đề cập</small>
          </div>
        </section>
        <section>
          <ChartNoAxesCombined />
          <div>
            Tỷ lệ tiêu cực cao nhất<strong>{worst[0].name}</strong>
            <small>
              {percent(worst[0].counts[1], worst[0].total)} ·{" "}
              {worst[0].counts[1]}/{worst[0].total} lượt
            </small>
          </div>
        </section>
      </div>
      <div className="avBody">
        <section>
          <h2>Cảm xúc theo dịch vụ</h2>
          <div className="avTools">
            <select
              aria-label="Sắp xếp dịch vụ"
              value={sort}
              onChange={(e) => order(+e.target.value)}
            >
              {[
                "Tỷ lệ tiêu cực cao nhất",
                "Nhiều lượt đề cập nhất",
                "Tỷ lệ tích cực cao nhất",
              ].map((x, i) => (
                <option key={x} value={i}>
                  {x}
                </option>
              ))}
            </select>
            <div>
              {["Tỷ lệ", "Số lượt"].map((x, i) => (
                <button
                  key={x}
                  aria-pressed={counts === !!i}
                  onClick={() => mode(!!i)}
                >
                  {x}
                </button>
              ))}
            </div>
          </div>
          <div className="avLegend">
            {tones.map((t) => (
              <span key={t}>
                <i data-t={t} />
                {labels[t]}
              </span>
            ))}
          </div>
          {[worst, volume, best][sort].map((r) => (
            <div
              key={r.i}
              className={"avRow " + (selected.i === r.i ? "picked" : "")}
            >
              <button
                className="avName"
                aria-pressed={selected.i === r.i}
                onClick={() => choose(r.i)}
              >
                {r.name}
                <small>{r.total} lượt</small>
              </button>
              <div className="avStack">
                {tones.map((t) => {
                  const value = counts
                    ? fmt(r.counts[t])
                    : percent(r.counts[t], r.total);
                  const w =
                    (r.counts[t] * 100) / (counts ? volume[0].total : r.total);
                  const desc =
                    r.name +
                    " · " +
                    labels[t] +
                    " · " +
                    r.counts[t] +
                    " lượt (" +
                    percent(r.counts[t], r.total) +
                    ")";
                  return r.counts[t] ? (
                    <button
                      key={t}
                      data-t={t}
                      title={desc}
                      aria-label={desc}
                      style={{ width: w + "%" }}
                      onClick={() => open(r.i, t)}
                    >
                      {w > 14 ? value : ""}
                    </button>
                  ) : null;
                })}
              </div>
            </div>
          ))}
          <small>
            Chọn tên dịch vụ để xem chi tiết. Bấm vào một phần màu để đọc đánh
            giá tương ứng.
          </small>
        </section>
        <section className="avDetail">
          <div className="avTitle">
            <small>CHI TIẾT DỊCH VỤ</small>
            <h2>{selected.name}</h2>
            <span>{entries.length} lượt đề cập</span>
          </div>
          <div className="avNumbers">
            {tones.map((t) => (
              <button key={t} onClick={() => open(selected.i, t)}>
                <i data-t={t} />
                {labels[t]}
                <b>{selected.counts[t]}</b>
                {percent(selected.counts[t], selected.total)}
              </button>
            ))}
          </div>
          <h3>Tỷ lệ tiêu cực trong tháng {month}</h3>
          <div className="avTrend">
            {periods.map((d) => (
              <div
                key={d.start}
                title={d.n + " / " + d.total + " lượt tiêu cực"}
              >
                <b>{percent(d.n, d.total)}</b>
                <div>
                  <i
                    style={{
                      height: (d.total ? (100 * d.n) / d.total : 0) + "%",
                    }}
                  />
                </div>
                {d.start}–{d.end}
              </div>
            ))}
          </div>
          <small>Ngày trong tháng · Tỷ lệ tính riêng cho từng khoảng</small>
          <h3>Phản hồi tiêu cực</h3>
          {negative.length ? (
            <blockquote>
              “{negative[0].quote}”
              <small>
                {sources[negative[0].review.source]} · {negative[0].review.day}/
                {month}/{rows[0].year ?? 2026}
              </small>
            </blockquote>
          ) : (
            <p>Chưa ghi nhận phản hồi tiêu cực.</p>
          )}
          <button className="avLink" onClick={() => open(selected.i, 1)}>
            Xem đánh giá tiêu cực (
            {new Set(negative.map((t) => t.review.id)).size}){" "}
            <ArrowUpRight size={16} />
          </button>
          <button className="avNext" onClick={() => priority(selected.i)}>
            Xem ưu tiên cải thiện →
          </button>
        </section>
      </div>
      <section className="avTable">
        <h2>Số liệu theo khía cạnh</h2>
        <small>
          Mỗi đánh giá có thể nhắc đến nhiều dịch vụ. Tỷ lệ được tính trên tổng
          lượt đề cập của từng dịch vụ.
        </small>
        <table>
          <thead>
            <tr>
              {[
                "Dịch vụ",
                "Tổng lượt",
                "Tích cực",
                "Trung lập",
                "Tiêu cực",
              ].map((x) => (
                <th key={x}>{x}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {[worst, volume, best][sort].map((r) => (
              <tr key={r.i}>
                <td>{r.name}</td>
                <td>
                  <button onClick={() => open(r.i, -1)}>{r.total}</button>
                </td>
                {tones.map((t) => (
                  <td key={t}>
                    <button onClick={() => open(r.i, t)}>
                      {r.counts[t]} · {percent(r.counts[t], r.total)}
                    </button>
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </section>
    </div>
  );
}
