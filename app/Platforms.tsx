"use client";
import { useMemo, useState } from "react";
import { ArrowUpRight, ChartNoAxesColumn, Info } from "lucide-react";
import { Review, analyze, aspects, sources, labels } from "../data/service";
import "./platforms.css";
import { eligible, minimum } from "../data/evidence";
const fmt = (v: number) =>
  v.toLocaleString("vi-VN", { maximumFractionDigits: 1 });
function summarize(rows: Review[]) {
  const sorted = analyze(rows);
  const byAspect = [...sorted].sort((a, b) => a.i - b.i);
  const qualified = sorted.filter(eligible);
  const ranks = byAspect.map((x) =>
    eligible(x) ? qualified.indexOf(x) + 1 : null,
  );
  return {
    byAspect,
    ranks,
    n: rows.length,
    score: rows.length
      ? fmt(rows.reduce((s, r) => s + r.score, 0) / rows.length)
      : "—",
  };
}
const names = [...sources, "Tổng hợp"];
export default function Platforms({
  rows,
  open,
}: {
  rows: Review[];
  open: (s: number, a: number, t: number) => void;
}) {
  const [tone, setTone] = useState(1),
    [focus, setFocus] = useState(-1),
    [source, setSource] = useState(0);
  const groups = useMemo(
    () => [
      ...sources.map((_, i) => summarize(rows.filter((r) => r.source === i))),
      summarize(rows),
    ],
    [rows],
  );
  const combined = groups[3];
  const details = aspects
    .map((name, i) => {
      const cells = groups.map((g, j) => {
        const item = g.byAspect[i],
          n = item.counts[tone];
        return {
          j,
          n,
          total: item.total,
          v: item.total ? (100 * n) / item.total : null,
        };
      });
      const ordered = cells
        .slice(0, 3)
        .filter((c) => c.v !== null)
        .sort((a, b) => b.v! - a.v!);
      const high = ordered[0],
        low = ordered.at(-1);
      return {
        i,
        name,
        cells,
        high,
        low,
        gap: ordered.length >= 2 ? high.v! - low!.v! : null,
      };
    })
    .sort((a, b) => (b.gap ?? -1) - (a.gap ?? -1));
  const detail = details.find((d) => d.i === focus) ?? details[0];
  const color = ["26,122,84", "196,77,41", "78,102,146"][tone];
  const sorted = aspects
    .map((name, i) => ({
      name,
      i,
      b: combined.ranks[i],
      a: groups[source].ranks[i],
    }))
    .sort((x, y) => (x.b ?? 99) - (y.b ?? 99));
  const small = details
    .flatMap((d) => d.cells.slice(0, 3))
    .filter((c) => c.total > 0 && c.total < 30).length;
  return (
    <div className="pc">
      <div className="pcCards">
        {groups.slice(0, 3).map((g, i) => (
          <section key={i}>
            <div className="pcLogo">
              <b>{["G", "a", "B."][i]}</b>
              {sources[i]}
              <span>
                {rows.length ? fmt((g.n * 100) / rows.length) + "%" : "—"}
              </span>
            </div>
            <div className="pcMetrics">
              <div>
                <strong>{fmt(g.n)}</strong> đánh giá
              </div>
              <div>
                <strong>{g.score}</strong> / 10
              </div>
            </div>
            <div className="pcTrack">
              <div
                style={{
                  width: rows.length ? (g.n * 100) / rows.length + "%" : "0%",
                }}
              />
            </div>
          </section>
        ))}
      </div>
      <div className="pcGrid">
        <section>
          <div className="pcHead">
            <h2>Cảm xúc theo nền tảng</h2>
            <div>
              {[1, 0, 2].map((t) => (
                <button
                  key={t}
                  aria-pressed={tone === t}
                  onClick={() => {
                    setTone(t);
                    setFocus(-1);
                  }}
                >
                  {labels[t]}
                </button>
              ))}
            </div>
          </div>
          <p>Chọn tên dịch vụ để so sánh. Bấm vào ô màu để đọc đánh giá.</p>
          <div className="pcScroll">
            <table>
              <thead>
                <tr>
                  <th>Dịch vụ</th>
                  {names.map((x) => (
                    <th key={x}>{x}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {details.map((d) => (
                  <tr key={d.i}>
                    <th>
                      <button
                        aria-pressed={detail.i === d.i}
                        onClick={() => setFocus(d.i)}
                      >
                        {d.name}
                      </button>
                    </th>
                    {d.cells.map((c) => (
                      <td key={c.j}>
                        <button
                          disabled={!c.total}
                          aria-label={
                            d.name +
                            " · " +
                            names[c.j] +
                            " · " +
                            labels[tone] +
                            " · " +
                            c.n +
                            " / " +
                            c.total
                          }
                          style={{
                            background:
                              "rgba(" +
                              color +
                              "," +
                              (c.v === null ? 0 : 0.035 + (0.43 * c.v) / 100) +
                              ")",
                          }}
                          onClick={() => open(c.j === 3 ? -1 : c.j, d.i, tone)}
                        >
                          {c.v === null ? "—" : fmt(c.v) + "%"}
                          <small>
                            {c.n}/{c.total}
                            {c.total > 0 && c.total < 30 ? " *" : ""}
                          </small>
                        </button>
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div className="pcKey">
            0%{" "}
            <i
              style={{
                background:
                  "linear-gradient(90deg,rgba(" +
                  color +
                  ",.035),rgba(" +
                  color +
                  ",.465))",
              }}
            />{" "}
            100%{" "}
            <span>Số lượt {labels[tone].toLowerCase()} / tổng lượt đề cập</span>
          </div>
          {small > 0 && (
            <small>
              * {small} ô có dưới 30 lượt đề cập. Đây là ngưỡng cảnh báo minh
              họa.
            </small>
          )}
        </section>
        <section className="pcInsight">
          <div className="pcTop">
            <div>
              <ChartNoAxesColumn size={18} />
              {focus < 0 ? "CHÊNH LỆCH LỚN NHẤT" : "DỊCH VỤ ĐANG XEM"}
            </div>
            <h2>{detail.name}</h2>
            {detail.gap !== null ? (
              <>
                <strong>{fmt(detail.gap)}</strong> điểm phần trăm
                <p>
                  Chênh lệch tỷ lệ {labels[tone].toLowerCase()} giữa{" "}
                  {names[detail.high.j]} và {names[detail.low!.j]}.
                </p>
              </>
            ) : (
              "Chưa đủ nguồn để so sánh."
            )}
          </div>
          {detail.cells.map((c) => (
            <button
              className="pcLine"
              key={c.j}
              disabled={!c.total}
              onClick={() => open(c.j === 3 ? -1 : c.j, detail.i, tone)}
            >
              <span>{names[c.j]}</span>
              <b>{c.v === null ? "—" : fmt(c.v) + "%"}</b>
              <ArrowUpRight size={15} />
              <i>
                <em style={{ width: (c.v ?? 0) + "%" }} />
              </i>
            </button>
          ))}
          <p>
            <Info size={15} /> Tỷ lệ gộp tính trên toàn bộ lượt đề cập. Nguồn có
            nhiều lượt đề cập đóng góp nhiều hơn.
          </p>
        </section>
      </div>
      <section>
        <div className="pcHead">
          <h2>Thứ hạng ưu tiên thay đổi thế nào?</h2>
          <select
            aria-label="Nguồn đối chiếu"
            value={source}
            onChange={(e) => setSource(+e.target.value)}
          >
            {sources.map((x, i) => (
              <option key={x} value={i}>
                {x}
              </option>
            ))}
          </select>
        </div>
        <p>
          Xếp hạng tạm theo tỷ lệ tiêu cực giảm dần, độc lập với bộ lọc cảm xúc
          phía trên. Cần ít nhất {minimum} lượt đề cập và có lời chê. Nếu bằng
          tỷ lệ, ưu tiên nhiều lượt đề cập hơn rồi đến thứ tự dịch vụ.
        </p>
        <div className="pcScroll">
          <table className="pcRanks">
            <thead>
              <tr>
                <th>Dịch vụ</th>
                <th>{sources[source]}</th>
                <th>Tổng hợp</th>
                <th>Sau khi gộp</th>
              </tr>
            </thead>
            <tbody>
              {sorted.map((x) => (
                <tr key={x.i}>
                  <th>{x.name}</th>
                  {[source, 3].map((j) => (
                    <td key={j}>
                      <button
                        disabled={!groups[j].ranks[x.i]}
                        onClick={() => open(j === 3 ? -1 : j, x.i, 1)}
                      >
                        {groups[j].ranks[x.i]
                          ? "#" + groups[j].ranks[x.i]
                          : "—"}
                      </button>
                    </td>
                  ))}
                  <td>
                    {!x.a || !x.b
                      ? "—"
                      : x.a === x.b
                        ? "Giữ nguyên"
                        : x.a > x.b
                          ? "↑ Tăng " + (x.a - x.b)
                          : "↓ Giảm " + (x.b - x.a)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
