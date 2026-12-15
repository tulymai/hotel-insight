"use client";
import { useState, useMemo, useRef } from "react";
import {
  Search,
  RotateCcw,
  ChevronLeft,
  ChevronRight,
  ArrowUpRight,
  MessagesSquare,
  CheckCheck,
} from "lucide-react";
import { Review, aspects, sources, labels } from "../data/service";
import "./explorer.css";

function fold(s: string) {
  return s
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/đ/g, "d")
    .trim();
}
function date(r: Review) {
  return [r.day, r.month, r.year ?? 2026].join("/");
}
function marked(r: Review, after = false) {
  const text = after ? r.normalized : r.text;
  if (r.normalized === r.text) return text;
  const words: string[] = r.text.match(/\b(nv|ks|ko)\b/gi) || [];
  const pieces = text.split(
    after ? /(nhân viên|khách sạn|không)/gi : /(\b(?:nv|ks|ko)\b)/gi,
  );
  return pieces.map((x, i) =>
    i % 2 &&
    (!after ||
      words.some(
        (w) =>
          (
            ({ nv: "nhân viên", ks: "khách sạn", ko: "không" }) as Record<
              string,
              string
            >
          )[w.toLowerCase()] === x.toLowerCase(),
      )) ? (
      <mark key={i}>{x}</mark>
    ) : (
      x
    ),
  );
}
const size = 6;
export default function Explorer({
  rows,
  initialAspect,
  negativeOnly,
  initialSentiment = -1,
  openPriority,
}: {
  rows: Review[];
  initialAspect: number;
  negativeOnly: boolean;
  initialSentiment?: number;
  openPriority: (i: number) => void;
}) {
  const [q, Q] = useState(""),
    [aspect, A] = useState(initialAspect),
    [sent, S] = useState(initialSentiment),
    [negative, N] = useState(negativeOnly),
    [normalized, T] = useState(false),
    [order, O] = useState(0),
    [page, P] = useState(0),
    [id, I] = useState("");
  const panel = useRef<HTMLDivElement>(null);
  function reset() {
    P(0);
    I("");
  }
  function clear() {
    reset();
    Q("");
    A(-1);
    S(-1);
    N(false);
    T(false);
    O(0);
  }
  const filtered = useMemo(() => {
    const term = fold(q);
    const items = rows.filter(
      (r) =>
        (!negative || r.sentiment === 1) &&
        (!normalized || r.text !== r.normalized) &&
        r.mentions.some(
          (t) =>
            (aspect < 0 || t.aspect === aspect) &&
            (sent < 0 || t.sentiment === sent),
        ) &&
        (!term || fold(r.text + " " + r.normalized).includes(term)),
    );
    return items.sort(
      (a, b) =>
        [b.day - a.day, a.day - b.day, a.score - b.score, b.score - a.score][
          order
        ],
    );
  }, [rows, q, negative, normalized, aspect, sent, order]);
  const visible = filtered.slice(page * size, (page + 1) * size);
  const active = visible.find((r) => r.id === id) || visible[0];
  const pages = Math.ceil(filtered.length / size);
  return (
    <div className="rx">
      <section className="rxTools">
        <div className="rxHead">
          <h2>
            Khám phá đánh giá{" "}
            <span>{filtered.length.toLocaleString("vi-VN")}</span>
          </h2>
          <button onClick={clear}>
            <RotateCcw size={15} /> Đặt lại bộ lọc trang
          </button>
        </div>
        <div className="rxFields">
          <div>
            <Search size={17} />
            <input
              type="search"
              aria-label="Tìm đánh giá"
              placeholder="Tìm trong câu gốc và câu chuẩn hóa…"
              value={q}
              onChange={(e) => {
                Q(e.target.value);
                reset();
              }}
            />
          </div>
          {[
            aspects,
            labels,
            ["Mới nhất", "Cũ nhất", "Điểm thấp trước", "Điểm cao trước"],
          ].map((options, i) => (
            <select
              key={i}
              aria-label={["Khía cạnh", "Cảm xúc theo khía cạnh", "Sắp xếp"][i]}
              value={[aspect, sent, order][i]}
              onChange={(e) => {
                [A, S, O][i](+e.target.value);
                reset();
              }}
            >
              {i < 2 && (
                <option value={-1}>
                  {i ? "Mọi cảm xúc" : "Mọi khía cạnh"}
                </option>
              )}
              {options.map((x, j) => (
                <option key={x} value={j}>
                  {x}
                </option>
              ))}
            </select>
          ))}
        </div>
        <div className="rxChoices">
          <label>
            <input
              type="checkbox"
              checked={normalized}
              onChange={(e) => {
                T(e.target.checked);
                reset();
              }}
            />{" "}
            Có từ được chuẩn hóa
          </label>
          <label>
            <input
              type="checkbox"
              checked={negative}
              onChange={(e) => {
                N(e.target.checked);
                reset();
              }}
            />{" "}
            Đánh giá tổng thể tiêu cực
          </label>
        </div>
      </section>
      {active ? (
        <div className="rxGrid">
          <section className="rxList">
            {visible.map((r) => (
              <button
                className="rxRow"
                key={r.id}
                aria-pressed={r === active}
                onClick={() => {
                  I(r.id);
                  if (window.innerWidth <= 1000)
                    panel.current?.scrollIntoView({ block: "start" });
                }}
              >
                <span className="rxMeta">
                  <b>{sources[r.source]}</b> · {date(r)}{" "}
                  <strong>{r.score}/10</strong>
                </span>
                <span className="rxText">{r.text}</span>
                <span className="rxTags">
                  {r.mentions.map((t) => (
                    <span key={t.aspect} data-tone={t.sentiment}>
                      {aspects[t.aspect]} · {labels[t.sentiment]}
                    </span>
                  ))}
                  {r.text !== r.normalized && (
                    <CheckCheck size={16} aria-label="Đã chuẩn hóa" />
                  )}
                </span>
              </button>
            ))}
            <div className="rxPager">
              <span>
                {page * size + 1}–{page * size + visible.length} /{" "}
                {filtered.length}
              </span>
              <button
                aria-label="Trang trước"
                disabled={!page}
                onClick={() => {
                  I("");
                  P(page - 1);
                }}
              >
                <ChevronLeft size={17} />
              </button>
              Trang {page + 1}/{pages}
              <button
                aria-label="Trang sau"
                disabled={page + 1 >= pages}
                onClick={() => {
                  I("");
                  P(page + 1);
                }}
              >
                <ChevronRight size={17} />
              </button>
            </div>
          </section>
          <div ref={panel} className="rxSide">
            <section>
              <div className="rxTitle">
                <MessagesSquare size={20} /> Chi tiết đánh giá{" "}
                <span>#{active.id}</span>
              </div>
              <p className="rxMeta">
                {sources[active.source]} · {date(active)} · {active.score}/10
              </p>
              <div className="rxTags">
                Tổng thể{" "}
                <span data-tone={active.sentiment}>
                  {labels[active.sentiment]}
                </span>
              </div>
              <div className="rxCompare">
                <b>Đánh giá gốc</b>
                <p>{marked(active)}</p>
                <b>Sau chuẩn hóa</b>
                <p>{marked(active, true)}</p>
                {active.text === active.normalized && (
                  <small>Không có từ cần thay đổi.</small>
                )}
              </div>
              <h3>Cảm xúc theo khía cạnh</h3>
              {active.mentions.map((t) => (
                <div key={t.aspect} className="rxEvidence">
                  <div className="rxTags">
                    <b>{aspects[t.aspect]}</b>
                    <span data-tone={t.sentiment}>{labels[t.sentiment]}</span>
                  </div>
                  <p>“{t.quote}”</p>
                  <button onClick={() => openPriority(t.aspect)}>
                    Xem ưu tiên dịch vụ <ArrowUpRight size={15} />
                  </button>
                </div>
              ))}
              <small>
                {active.year
                  ? "Dữ liệu CSV đã nhập."
                  : "Điểm tổng thể và nhãn từng khía cạnh là dữ liệu mô phỏng."}{" "}
                Một đánh giá có thể nhắc đến nhiều dịch vụ.
              </small>
            </section>
          </div>
        </div>
      ) : (
        <section className="rxEmpty">
          <h2>Không tìm thấy đánh giá phù hợp</h2>
          <p>Thử từ khóa ngắn hơn hoặc bỏ bớt điều kiện lọc.</p>
          <button onClick={clear}>Xóa bộ lọc trang</button>
        </section>
      )}
    </div>
  );
}
