"use client";
import { useState, useMemo, useEffect, useRef } from "react";
import {
  CalendarDays,
  ChevronDown,
  MessageCircleMore,
  Layers,
  Star,
  ThumbsUp,
  ThumbsDown,
} from "lucide-react";
import {
  getReviews,
  analyze,
  hotels,
  sources,
  aspects,
  labels,
  Review,
} from "../data/service";
import { useCatalog } from "./useCatalog";
import { eligible, minimum, periodsFor } from "../data/evidence";
import Manager from "./Manager";
import type { Dataset } from "../data/importer";

import Research from "./Research";
import Priorities from "./Priorities";
import Impact from "./Impact";
import Platforms from "./Platforms";
import AspectView from "./AspectView";
import Explorer from "./Explorer";
import Sidebar, { pages } from "./Sidebar";
const fmt = (n: number) =>
  n.toLocaleString("vi-VN", { maximumFractionDigits: 1 });
function metrics(list: Review[]) {
  return [
    list.length,
    list.reduce((t, r) => t + r.score, 0) / list.length,
    ...[0, 1].map(
      (i) => (100 * list.filter((r) => r.sentiment === i).length) / list.length,
    ),
  ];
}
function Trend({ rows }: { rows: Review[] }) {
  const el = useRef<HTMLDivElement>(null);
  useEffect(() => {
    el.current?.classList.add("loading");
    let active = true,
      clean = () => {};
    import("echarts").then((e) => {
      if (!active || !el.current) return;
      el.current.classList.remove("loading");
      const chart = e.init(el.current);
      const periods = periodsFor(rows);
      const tiny = rows.length < minimum;
      const groups = periods.map((p) => p.items);
      chart.setOption({
        color: ["#03885d", "#ec7055", "#9ba7ad"],
        tooltip: {
          trigger: "axis",
          valueFormatter: (n: number) => (tiny ? n + " lượt" : n + "%"),
        },
        legend: { bottom: 0, icon: "circle" },
        grid: { left: 45, right: 55, top: 15, bottom: 58 },
        xAxis: {
          type: "category",
          boundaryGap: tiny || groups.length === 1,
          data: periods.map(
            ({ start, end }) =>
              (start === end ? start : start + "–" + end) + "/" + rows[0].month,
          ),
        },
        yAxis: {
          type: "value",
          max: tiny ? undefined : 100,
          minInterval: 1,
          axisLabel: { formatter: tiny ? "{value}" : "{value}%" },
          splitLine: { lineStyle: { type: "dashed" } },
        },
        series: labels.map((name, i) => ({
          name,
          type: tiny ? "bar" : "line",
          barMaxWidth: 42,
          stack: tiny ? "count" : undefined,
          smooth: false,
          endLabel: {
            show: !tiny,
            formatter: (v: { value: number }) => fmt(v.value) + "%",
            fontWeight: "bold",
            color: ["#08754f", "#b3432a", "#566674"][i],
          },
          labelLayout: { moveOverlap: "shiftY" },
          showSymbol: true,
          symbolSize: 6,
          lineStyle: { width: 3 },
          areaStyle: i ? undefined : { opacity: 0.08 },
          data: tiny
            ? groups.map((g) =>
                g.length ? g.filter((r) => r.sentiment === i).length : null,
              )
            : groups.map((g) =>
                g.length
                  ? +(
                      (100 * g.filter((r) => r.sentiment === i).length) /
                      g.length
                    ).toFixed(1)
                  : null,
              ),
        })),
      });
      const ro = new ResizeObserver(() => chart.resize());
      ro.observe(el.current);
      clean = () => {
        ro.disconnect();
        chart.dispose();
      };
    });
    return () => {
      active = false;
      clean();
    };
  }, [rows]);
  return <div className="trend" ref={el} />;
}
export default function Home() {
  const [p, go] = useState(0),
    [h, H] = useState(0),
    [period, M] = useState(202611),
    [s, S] = useState(-1),
    [a, A] = useState(-1),
    [sent, F] = useState(-1);
  const [dataset, setDataset] = useState<Dataset | null>(null);
  const names = dataset?.names ?? hotels;
  const periods = dataset?.periods[h] ?? [202611, 202610, 202609];
  const m = period % 100,
    year = Math.floor(period / 100);
  function reset(d: Dataset | null) {
    const first = d ? d.periods.findIndex((x) => x.length > 0) : 0;
    H(first);
    M(d?.periods[first][0] ?? 202611);
    S(-1);
    A(-1);
    F(-1);
  }
  const library = useCatalog((d, route) => {
    setDataset(d);
    reset(d);
    if (route) nav(0);
  });
  function mock() {
    if (library.temp && !library.current) library.temporary(null);
    else void library.run({ type: "use", id: "" });
  }
  const all = useMemo(
    () =>
      dataset
        ? dataset.reviews.filter(
            (r) => r.hotel === h && r.year === year && r.month === m,
          )
        : getReviews(h, m),
    [h, m, year, dataset],
  );
  const rows = useMemo(
    () => all.filter((r) => s < 0 || r.source === s),
    [all, s],
  );
  const rank = useMemo(() => analyze(rows).filter((r) => r.total), [rows]),
    n = rows.length;
  const values = n ? metrics(rows) : [0, 0, 0, 0];
  const prev = useMemo(() => {
    const last = m === 1 ? (year - 1) * 100 + 12 : period - 1;
    if (!periods.includes(last)) return null;
    const before = (
      dataset
        ? dataset.reviews.filter(
            (r) => r.hotel === h && r.year! * 100 + r.month === last,
          )
        : getReviews(h, last % 100)
    ).filter((r) => s < 0 || r.source === s);
    return before.length ? metrics(before) : null;
  }, [dataset, h, period, s]);
  function change(i: number) {
    if (!prev) return <small>Chưa có tháng trước</small>;
    const d = +(
      i === 0 ? (values[i] / prev[i] - 1) * 100 : values[i] - prev[i]
    ).toFixed(1);
    return (
      <small className={!d ? "" : (i === 3 ? d < 0 : d > 0) ? "up" : "down"}>
        {!d
          ? "Ổn định"
          : (d > 0 ? "+" : "") +
            fmt(d) +
            ["%", " điểm", " đpt", " đpt"][i]}{" "}
        so với T{m === 1 ? 12 : m - 1}
      </small>
    );
  }
  const shares = sources.map(
    (_, i) => (100 * rows.filter((r) => r.source === i).length) / (n || 1),
  );
  const reviews = rows.filter((r) => r.sentiment === 1);
  function nav(i: number, aspect = -1) {
    go(i);
    A(aspect);

    F(-1);

    window.scrollTo(0, 0);
  }
  const list = (
    <>
      {reviews.slice(0, 2).map((r) => (
        <div className="review" key={r.id}>
          <small className="platform">
            <b data-brand={r.source}>{["G", "a", "B."][r.source]}</b>
            <span>{sources[r.source]}</span>
            <time>
              {r.day}/{m}
            </time>
          </small>
          <div>{r.text}</div>
          {r.aspect >= 0 && (
            <button onClick={() => nav(5, r.aspect)}>
              {aspects[r.aspect]}
            </button>
          )}
        </div>
      ))}
      {!reviews.length && "Không có đánh giá phù hợp."}
    </>
  );
  const qualified = rank.filter(eligible);
  const insufficient = rank.filter((r) => r.total < minimum && r.counts[1]);
  if (!library.ready) return <div className="restore">Đang mở bộ dữ liệu…</div>;
  const priority = (
    <section className="dark">
      <h2>Ưu tiên cải thiện</h2>
      {!qualified.length && (
        <p>
          {insufficient.length
            ? "Chưa đủ bằng chứng để xếp hạng."
            : "Chưa có lời chê theo khía cạnh."}
        </p>
      )}
      {qualified.slice(0, 3).map((r, j) => (
        <button
          className="bar"
          title={r.counts[1] + " / " + r.total + " lượt đề cập tiêu cực"}
          key={r.i}
          onClick={() => nav(5, r.i)}
        >
          <span>0{j + 1}</span>
          {r.name}
          <i>
            <b style={{ width: r.priority + "%" }} />
          </i>
          {fmt(r.priority)}%
          <small>
            {r.counts[1]}/{r.total} lượt
          </small>{" "}
        </button>
      ))}
      <small>
        Tỷ lệ lượt chê · Cần ít nhất {minimum} lượt đề cập mỗi dịch vụ để xếp
        hạng thử nghiệm.
      </small>
      {insufficient.length > 0 && (
        <div className="thinList">
          {insufficient.slice(0, 3).map((r) => (
            <button key={r.i} onClick={() => nav(5, r.i)}>
              {r.name} · {r.counts[1]}/{r.total} lượt chê
            </button>
          ))}
        </div>
      )}
      {!p && (
        <button className="cta" onClick={() => nav(5)}>
          Xem lý do và bằng chứng →
        </button>
      )}
    </section>
  );
  return (
    <>
      <Sidebar p={p} nav={(i) => nav(i)} />
      <main key={p} className={p ? "innerPage" : ""}>
        <a
          href="/colline"
          style={{
            display: "inline-block",
            marginBottom: 12,
            color: "#16543d",
          }}
        >
          Colline · Nhập 7 CSV và xem kết quả mô hình →
        </a>
        {library.error && (
          <div role="alert" className="csvNote">
            {library.error}
          </div>
        )}
        {p === 7 ? (
          <Manager library={library} mock={mock} />
        ) : (
          <>
            <header
              style={{
                backgroundPosition: "center " + [65, 38, 80][h % 3] + "%",
              }}
            >
              <div>
                {pages[p].toUpperCase()}
                <select
                  aria-label="Khách sạn"
                  value={h}
                  onChange={(e) => {
                    const i = +e.target.value;
                    H(i);
                    M(
                      dataset?.periods[i].includes(period)
                        ? period
                        : (dataset?.periods[i][0] ?? 202611),
                    );
                    S(-1);
                  }}
                >
                  {names.map((x, i) => (
                    <option
                      key={x}
                      value={i}
                      disabled={dataset?.periods[i].length === 0}
                    >
                      {x}
                    </option>
                  ))}
                </select>
                <span>
                  {dataset
                    ? library.temp
                      ? "CSV tạm · Chỉ trong tab"
                      : "CSV · " + library.current?.entry.name
                    : "Dữ liệu mô phỏng"}
                </span>
              </div>
              {p !== 3 && p !== 6 && (
                <label className="filter">
                  <Layers size={16} />
                  <select
                    aria-label="Nền tảng"
                    value={s}
                    onChange={(e) => S(+e.target.value)}
                  >
                    <option value={-1}>Tất cả nền tảng</option>
                    {sources.map((x, i) => (
                      <option key={x} value={i}>
                        {x}
                      </option>
                    ))}
                  </select>
                  <ChevronDown size={15} />
                </label>
              )}
              <label className="filter">
                <CalendarDays size={16} />
                <select
                  aria-label="Tháng"
                  value={period}
                  onChange={(e) => M(+e.target.value)}
                >
                  {periods.map((x) => (
                    <option key={x} value={x}>
                      Tháng {x % 100}, {Math.floor(x / 100)}
                    </option>
                  ))}
                </select>
                <ChevronDown size={15} />
              </label>
            </header>
            <div className="scope">
              <span>
                {names[h]} · Tháng {m}/{year} ·{" "}
                {p === 3 || p === 6
                  ? "Tất cả nguồn có dữ liệu"
                  : sources[s] || "Tất cả nền tảng"}
              </span>
              <strong>
                {fmt(p === 3 || p === 6 ? all.length : n)} đánh giá
              </strong>
              <button
                onClick={() => {
                  reset(dataset);
                  nav(p);
                }}
              >
                Đặt lại phạm vi
              </button>
              {dataset && (
                <button disabled={library.busy} onClick={mock}>
                  {library.busy ? "Đang chuyển…" : "Dùng dữ liệu mẫu"}
                </button>
              )}
            </div>
            {dataset && (
              <div className="csvNote">
                CSV ·{" "}
                {
                  (p === 3 || p === 6 ? all : rows).filter(
                    (r) => !r.mentions.length,
                  ).length
                }{" "}
                đánh giá chưa có ABSA. Phân tích và xếp hạng tính tại trình
                duyệt, chưa có kết quả chính thức của partner.
              </div>
            )}
            {!n && p !== 3 && p !== 6 ? (
              <section>
                Không có đánh giá cho nguồn này.{" "}
                <button onClick={() => S(-1)}>Xem tất cả nguồn</button>
              </section>
            ) : (
              <>
                {!p && (
                  <>
                    <div className="stats">
                      {[MessageCircleMore, Star, ThumbsUp, ThumbsDown].map(
                        (Icon, i) => (
                          <section key={i}>
                            <Icon />
                            <div>
                              {
                                [
                                  "Tổng đánh giá",
                                  "Điểm trung bình",
                                  "Tỷ lệ tích cực",
                                  "Tỷ lệ tiêu cực",
                                ][i]
                              }
                              <strong>
                                {fmt(values[i]) + ["", "/10", "%", "%"][i]}
                              </strong>
                              {change(i)}
                            </div>
                          </section>
                        ),
                      )}
                    </div>
                    <article>
                      <section>
                        <h2>
                          {rows.length < minimum
                            ? "Số đánh giá theo cảm xúc"
                            : "Xu hướng cảm xúc"}
                        </h2>
                        <small>
                          {periodsFor(rows)[0]?.start ===
                          periodsFor(rows)[0]?.end
                            ? "Theo ngày"
                            : "Nhóm 3 ngày"}{" "}
                          · {rows.length} đánh giá{" "}
                          {rows.length < minimum
                            ? "· Mẫu nhỏ, chưa nên suy rộng"
                            : ""}
                        </small>
                        <Trend rows={rows} />
                      </section>
                      {priority}
                      <section>
                        <h2>
                          Đánh giá tiêu cực gần đây
                          <button
                            className="more"
                            onClick={() => {
                              nav(1);
                              F(1);
                            }}
                          >
                            Xem tất cả →
                          </button>
                        </h2>
                        {list}
                      </section>
                      <section>
                        <h2>Nguồn đánh giá</h2>
                        <div className="pie">
                          <div
                            style={{
                              background:
                                "conic-gradient(#175236 " +
                                shares[0] +
                                "%,#dfad56 0 " +
                                (shares[0] + shares[1]) +
                                "%,#9cb69c 0)",
                            }}
                          >
                            <b>{fmt(n)}</b>
                          </div>
                          <div>
                            {sources.map((x, i) => (
                              <button
                                key={x}
                                onClick={() => S(s === i ? -1 : i)}
                              >
                                <span
                                  style={{
                                    color: ["#175236", "#dfad56", "#9cb69c"][i],
                                  }}
                                >
                                  ●
                                </span>{" "}
                                {x} <b>{fmt(shares[i])}%</b>
                              </button>
                            ))}
                          </div>
                        </div>
                      </section>
                    </article>
                  </>
                )}
                {p === 1 && (
                  <Explorer
                    key={[h, m, s, a, sent].join("-")}
                    rows={rows}
                    initialAspect={a}
                    negativeOnly={sent === 1 && a === -1}
                    initialSentiment={a >= 0 ? sent : -1}
                    openPriority={(i) => nav(5, i)}
                  />
                )}
                {p === 2 && (
                  <AspectView
                    rows={rows}
                    month={m}
                    open={(i, t) => {
                      nav(1, i);
                      F(t);
                    }}
                    priority={(i) => nav(5, i)}
                  />
                )}
                {p === 3 && (
                  <Platforms
                    rows={all}
                    open={(source, i, t) => {
                      S(source);
                      nav(1, i);
                      F(t);
                    }}
                  />
                )}
                {p === 4 && (
                  <Impact
                    initial={a}
                    rows={rows}
                    open={(i, t) => {
                      nav(1, i);
                      F(t);
                    }}
                    priority={(i) => nav(5, i)}
                  />
                )}
                {p === 5 &&
                  (!rank.length || !rank[0].counts[1] ? (
                    <section>
                      Chưa có lời chê theo khía cạnh để xếp hạng trong phạm vi
                      này.
                    </section>
                  ) : (
                    <Priorities
                      key={[h, m, s].join("-")}
                      rows={rows}
                      rank={rank}
                      hotel={h}
                      initial={a}
                      open={(i) => {
                        nav(1, i);
                        F(1);
                      }}
                      showImpact={(i) => nav(4, i)}
                    />
                  ))}
                {p === 6 && dataset && (
                  <section>
                    <h2>Đối chiếu dữ liệu nhập</h2>
                    <p>
                      {all.length} đánh giá ·{" "}
                      {all.filter((r) => r.text !== r.normalized).length} văn
                      bản thay đổi ·{" "}
                      {all.reduce((s, r) => s + r.mentions.length, 0)} lượt đề
                      cập.
                    </p>
                    <p>
                      Chưa có nhãn thủ công, dự đoán trước và sau chuẩn hóa hoặc
                      tập kiểm thử độc lập. Các phép thử mô phỏng được tắt cho
                      CSV nhập.
                    </p>
                    <button
                      onClick={() => {
                        S(-1);
                        nav(1);
                      }}
                    >
                      Xem đánh giá ↗
                    </button>
                  </section>
                )}
                {p === 6 && !dataset && (
                  <Research
                    rows={all}
                    open={(i) => {
                      S(-1);
                      nav(1, i);
                      F(1);
                    }}
                  />
                )}
              </>
            )}
          </>
        )}{" "}
      </main>
    </>
  );
}
