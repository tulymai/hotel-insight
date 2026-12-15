"use client";
import { useState, useMemo, useEffect, useRef, Fragment } from "react";
import {
  PanelLeft,
  CalendarDays,
  ChevronDown,
  LayoutGrid,
  MessageCircleMore,
  Layers,
  ChartColumn,
  Scale,
  Target,
  FlaskConical,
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
import Research from "./Research";
import Priorities from "./Priorities";
import Impact from "./Impact";
import Platforms from "./Platforms";
import AspectView from "./AspectView";
import Explorer from "./Explorer";
const pages = [
  "Tổng quan",
  "Đánh giá",
  "Khía cạnh dịch vụ",
  "So sánh nền tảng",
  "Tác động phi đối xứng",
  "Ưu tiên cải thiện",
  "Thực nghiệm",
];
const icons = [
  LayoutGrid,
  MessageCircleMore,
  Layers,
  ChartColumn,
  Scale,
  Target,
  FlaskConical,
];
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
      const groups = Array.from({ length: 10 }, (_, i) =>
        rows.filter((r) => Math.min(9, Math.floor((r.day - 1) / 3)) === i),
      );
      chart.setOption({
        color: ["#03885d", "#ec7055", "#9ba7ad"],
        tooltip: { trigger: "axis", valueFormatter: (n: number) => n + "%" },
        legend: { bottom: 0, icon: "circle" },
        grid: { left: 45, right: 55, top: 15, bottom: 58 },
        xAxis: {
          type: "category",
          boundaryGap: false,
          data: groups.map((_, i) => 1 + i * 3 + "/" + rows[0].month),
        },
        yAxis: {
          type: "value",
          max: 100,
          axisLabel: { formatter: "{value}%" },
          splitLine: { lineStyle: { type: "dashed" } },
        },
        series: labels.map((name, i) => ({
          name,
          type: "line",
          smooth: 0.25,
          endLabel: {
            show: true,
            formatter: (v: { value: number }) => fmt(v.value) + "%",
            fontWeight: "bold",
            color: ["#08754f", "#b3432a", "#566674"][i],
          },
          labelLayout: { moveOverlap: "shiftY" },
          showSymbol: false,
          lineStyle: { width: 3 },
          areaStyle: i ? undefined : { opacity: 0.08 },
          data: groups.map((g) =>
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
  const [mini, toggle] = useState(false);
  const [p, go] = useState(0),
    [h, H] = useState(0),
    [m, M] = useState(11),
    [s, S] = useState(-1),
    [a, A] = useState(-1),
    [sent, F] = useState(-1);
  const all = useMemo(() => getReviews(h, m), [h, m]);
  const rows = useMemo(
    () => all.filter((r) => s < 0 || r.source === s),
    [all, s],
  );
  const rank = analyze(rows).sort(
      (a, b) =>
        b.counts[1] * a.total - a.counts[1] * b.total || b.total - a.total,
    ),
    n = rows.length;
  const values = metrics(rows);
  const prev = useMemo(
    () =>
      m === 9
        ? null
        : metrics(getReviews(h, m - 1).filter((r) => s < 0 || r.source === s)),
    [h, m, s],
  );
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
        so với T{m - 1}
      </small>
    );
  }
  const shares = sources.map(
    (_, i) => (100 * rows.filter((r) => r.source === i).length) / n,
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
          <button onClick={() => nav(5, r.aspect)}>{aspects[r.aspect]}</button>
        </div>
      ))}
      {!reviews.length && "Không có đánh giá phù hợp."}
    </>
  );
  const priority = (
    <section className="dark">
      <h2>Ưu tiên cải thiện</h2>
      {rank.slice(0, 3).map((r, j) => (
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
          {r.priority}%
          <small>
            {j === 0 ? "Ưu tiên 1" : j < 3 ? "Tiếp theo" : "Theo dõi"}
          </small>
        </button>
      ))}
      <small>
        Tỷ lệ tiêu cực trên số lượt đề cập từng dịch vụ · Xếp hạng tạm
      </small>
      {!p && (
        <button className="cta" onClick={() => nav(5)}>
          Xem lý do và bằng chứng →
        </button>
      )}
    </section>
  );
  return (
    <>
      <aside className={mini ? "mini" : ""}>
        <strong>
          <em>H</em> <span>HotelInsight</span>
        </strong>
        <button
          className="toggle"
          aria-label={mini ? "Mở rộng menu" : "Thu gọn menu"}
          onClick={() => toggle(!mini)}
        >
          <PanelLeft size={18} />
        </button>
        {icons.map((Icon, i) => (
          <Fragment key={i}>
            {(i === 1 || i === 5) && (
              <label>{i === 1 ? "PHÂN TÍCH" : "QUYẾT ĐỊNH"}</label>
            )}
            <button
              title={pages[i]}
              aria-label={pages[i]}
              aria-current={i === p ? "page" : undefined}
              onClick={() => nav(i)}
            >
              <Icon size={19} />
              <span>{pages[i]}</span>
            </button>
          </Fragment>
        ))}
        <footer>
          <b>MA</b>
          <span>
            Mai Anh<small>Quản lý khách sạn</small>
          </span>
        </footer>
      </aside>
      <main key={p}>
        <header
          style={{ backgroundPosition: "center " + [65, 38, 80][h] + "%" }}
        >
          <div>
            {pages[p].toUpperCase()}
            <select
              aria-label="Khách sạn"
              value={h}
              onChange={(e) => H(+e.target.value)}
            >
              {hotels.map((x, i) => (
                <option key={x} value={i}>
                  {x}
                </option>
              ))}
            </select>
            <span>Dữ liệu mô phỏng</span>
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
              value={m}
              onChange={(e) => M(+e.target.value)}
            >
              {[11, 10, 9].map((x) => (
                <option key={x} value={x}>
                  Tháng {x}, 2026
                </option>
              ))}
            </select>
            <ChevronDown size={15} />
          </label>
        </header>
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
                <h2>Xu hướng cảm xúc</h2>
                <small>Nhóm theo 3 ngày · đpt = điểm phần trăm</small>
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
                      <button key={x} onClick={() => S(s === i ? -1 : i)}>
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
        {p === 5 && (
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
        )}
        {p === 6 && (
          <Research
            rows={all}
            open={(i) => {
              S(-1);
              nav(1, i);
              F(1);
            }}
          />
        )}
      </main>
    </>
  );
}
