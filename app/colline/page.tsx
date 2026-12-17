"use client";
import { useState, useRef, useEffect } from "react";
import { labels, loadColline, names } from "../../data/colline";
import "./view.css";
import Sidebar, { pages } from "../Sidebar";

const fmt = (v: string | number, n = 3) =>
  v === "" || v == null
    ? "—"
    : Number(v).toLocaleString("vi-VN", { maximumFractionDigits: n });
const pct = (v: string) => fmt(+v * 100, 1) + "%";
const platforms: Record<string, string> = {
  google_maps: "Google Maps",
  booking: "Booking.com",
  agoda: "Agoda",
};
type Files = Record<string, string>;
function Storage({
  files,
  open,
}: {
  files?: Files;
  open?: (files: Files, id: string) => void;
}) {
  const [msg, M] = useState(""),
    [busy, B] = useState(false);
  const input = useRef<HTMLInputElement>(null);
  if (process.env.NODE_ENV !== "development") return null;
  async function submit() {
    if (busy || !input.current?.reportValidity()) return;
    const key = input.current.value.trim();
    input.current.value = "";
    B(true);
    M("");
    try {
      const res = await fetch("/api/colline", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: "Bearer " + key,
        },
        body: JSON.stringify({ action: files ? "save" : "load", files }),
      });
      const result = await res.json();
      if (!res.ok) {
        M(result.error || "Yêu cầu thất bại.");
        return;
      }

      if (open) open(result.files, result.id);
      else
        M(
          "Đã lưu phiên bản #" +
            result.id +
            ". Dữ liệu vẫn còn trong PostgreSQL sau khi đóng trang.",
        );
    } catch {
      M("Không thể kết nối hoặc dữ liệu không hợp lệ.");
    } finally {
      B(false);
    }
  }
  return (
    <div className="coDB">
      <h3>PostgreSQL · Chỉ dùng tại máy phát triển</h3>
      <p>
        {files
          ? "Lưu cả 7 CSV, bao gồm nội dung đánh giá, vào cơ sở dữ liệu đã cấu hình."
          : "Mở phiên bản được thêm gần nhất bằng mã HOTEL_LOCAL_KEY."}
      </p>
      <input
        type="password"
        ref={input}
        onKeyDown={(e) => {
          if (e.key === "Enter") {
            e.preventDefault();
            void submit();
          }
        }}
        placeholder="Mã truy cập cục bộ"
        aria-label="Mã truy cập cục bộ"
        autoComplete="off"
        required
        minLength={32}
      />
      <button type="button" onClick={submit} disabled={busy}>
        {busy ? "Đang xử lý…" : files ? "Lưu 7 CSV" : "Mở bản mới nhất"}
      </button>
      <p role="status">{msg}</p>
    </div>
  );
}
export default function Colline() {
  useEffect(() => {
    const u = new URL(window.location.href);
    if (u.searchParams.has("key")) {
      u.searchParams.delete("key");
      window.history.replaceState(null, "", u.pathname + u.search + u.hash);
    }
  }, []);

  const [data, setData] = useState<ReturnType<typeof loadColline>>();
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [files, F] = useState<Files>();
  const [version, V] = useState("");
  function open(input: Files, id = "") {
    setData(loadColline(input));
    F(input);
    V(id);
    setError("");
  }
  async function read(files: File[]) {
    setBusy(true);
    setError("");
    setData(undefined);
    try {
      const input: Record<string, string> = {};
      for (const f of files) {
        if (!names.some((n) => f.name === n + ".csv")) continue;
        if (f.name in input || f.size > 10 * 1024 * 1024)
          throw Error("Tệp trùng hoặc vượt 10 MB · " + f.name);
        input[f.name] = await f.text();
      }
      open(input);
    } catch (err) {
      setError(String(err));
    } finally {
      setBusy(false);
    }
  }
  if (data)
    return (
      <Report
        d={data}
        files={files}
        version={version}
        close={() => {
          setData(undefined);
          F(undefined);
          V("");
        }}
      />
    );
  return (
    <div className="colline">
      <a href="/">← HotelInsight · Trang chính</a>
      <div className="coHero">
        <small>HOTELINSIGHT　 /　 DL001　 •　 ĐÀ LẠT</small>
        <h1>Colline Hotel</h1>
        <>
          <p>
            Chọn thư mục HotelInsight đã giải nén chứa các thư mục 02, 03 và 04.
            Bảy tệp CSV được đọc trong trình duyệt và không được lưu khi tải lại
            trang.
          </p>
          <input
            aria-label="Chọn thư mục"
            type="file"
            multiple
            {...{ webkitdirectory: "" }}
            disabled={busy}
            onChange={(ev) => {
              read(Array.from(ev.target.files || []));
              ev.target.value = "";
            }}
          />
        </>
      </div>
      <Storage open={open} />
      {error && <p role="alert">{error}</p>}
    </div>
  );
}
function Report({
  d,
  files,
  version,
  close,
}: {
  d: ReturnType<typeof loadColline>;
  files: Files;
  version: string;
  close: () => void;
}) {
  const [p, P] = useState(0),
    [query, Q] = useState("");
  function nav(i: number) {
    P(i);
    window.scrollTo(0, 0);
  }
  function explore(group = "", platform = "", sentiment = "") {
    A(group);
    S(platform);
    L(sentiment);
    Q("");
    N(10);
    nav(1);
  }
  const { r, a, groups, e, mentions } = d;
  const [aspect, A] = useState(""),
    [source, S] = useState(""),
    [label, L] = useState(""),
    [limit, N] = useState(10);
  const sources = Array.from(new Set(r.map((x) => x.platform)));
  const mean = (rows: typeof r) =>
    fmt(
      rows.reduce((sum, x) => sum + +x.normalized_rating, 0) / rows.length,
      2,
    );
  const filtered = r.filter(
    (x) =>
      [x.original_text, x.normalized_text, x.review_id]
        .join(" ")
        .toLowerCase()
        .includes(query.trim().toLowerCase()) &&
      (!source || x.platform === source) &&
      ((!aspect && !label) ||
        mentions
          .get(x.review_id)
          ?.some(
            (y) =>
              (!aspect || y.aspect === aspect) &&
              (!label || y.sentiment === label),
          )),
  );

  return (
    <>
      <Sidebar p={p} nav={nav} />
      <main className="coDash">
        <header>
          <div>
            {pages[p].toUpperCase()}
            <h1>Colline Hotel</h1>
            <span>
              DL001 · Đà Lạt · {version ? "PostgreSQL #" + version : "7 CSV"}
            </span>
          </div>
          <button onClick={() => nav(7)}>Quản lý dữ liệu</button>
        </header>
        {p === 0 && (
          <>
            <div className="coGrid">
              {[
                [r.length, "Đánh giá"],
                [mean(r) + " / 5", "Điểm trung bình"],
                [fmt(a.length), "Lượt đề cập"],
                [mentions.size + " / " + r.length, "Đánh giá có ABSA"],
              ].map(([v, k]) => (
                <div key={k}>
                  {k}
                  <strong>{v}</strong>
                </div>
              ))}
            </div>
            <p>
              Toàn bộ dữ liệu · {r.filter((x) => !x.review_date).length} đánh
              giá thiếu ngày. Cảm xúc được tính theo lượt đề cập. Bộ lọc ở trang
              Đánh giá chỉ áp dụng cho danh sách đánh giá.
            </p>

            <article>
              <section>
                <h2>Cảm xúc theo khía cạnh</h2>
                <p>Số lượt đề cập theo nhóm</p>
                {groups.map((g) => {
                  const rows = a.filter((x) => x.aspect === g.aspect);
                  return (
                    <button
                      className="coStack"
                      key={g.aspect}
                      onClick={() => explore(g.aspect)}
                    >
                      {g.aspect}
                      <b>{rows.length}</b>
                      <div>
                        {labels.map((l, i) => {
                          const n = rows.filter(
                            (y) => y.sentiment === l,
                          ).length;
                          return (
                            <i
                              key={l}
                              title={l + " · " + n}
                              style={{
                                width: (n * 100) / (rows.length || 1) + "%",
                                background: colors[i],
                              }}
                            />
                          );
                        })}
                      </div>
                    </button>
                  );
                })}
                <p>
                  {labels.map((l, i) => (
                    <span key={l} style={{ marginRight: 12 }}>
                      <b style={{ color: colors[i] }}>● </b>
                      {l}
                    </span>
                  ))}
                </p>
              </section>
              <section className="dark">
                <h2>Ưu tiên cải thiện</h2>
                <p>Điểm ưu tiên · Mô hình Direct</p>
                {groups.slice(0, 3).map((g) => (
                  <button
                    className="coStack"
                    key={g.aspect}
                    onClick={() => explore(g.aspect, "", "Tiêu cực")}
                  >
                    0{g.rank}　{g.aspect}
                    <b>{fmt(g.priority_score)}</b>
                    <div>
                      <i
                        style={{
                          background: "#edcb8d",
                          width:
                            (100 * Number(g.priority_score)) /
                              (Number(groups[0].priority_score) || 1) +
                            "%",
                        }}
                      />
                    </div>
                  </button>
                ))}
                <p>{groups[0].recommendation}</p>
                <button className="cta" onClick={() => nav(5)}>
                  Xem lý do và bằng chứng →
                </button>
              </section>
            </article>
          </>
        )}
        {p === 5 && (
          <>
            {" "}
            <div className="coPanel">
              <h2>Ưu tiên cải thiện</h2>
              <p>
                Direct · {groups[0].boot.n_bootstrap} lần lấy mẫu bootstrap. Top
                1 và Top 3 là tần suất xuất hiện ở vị trí đầu và trong ba vị trí
                đầu.
              </p>
              {groups.map((x) => (
                <div className="coRow" key={x.aspect}>
                  <b>
                    0{x.rank}　{x.aspect}
                  </b>
                  　 Điểm {fmt(x.priority_score)}　·　Top 1　
                  {pct(x.boot.top1_frequency)}　·　Top 3　
                  {pct(x.boot.top_k_frequency)}
                  <p>{x.recommendation}</p>
                  <button onClick={() => explore(x.aspect, "", "Tiêu cực")}>
                    Xem đánh giá tiêu cực →
                  </button>
                </div>
              ))}
            </div>
          </>
        )}
        {p === 4 && (
          <>
            {" "}
            <div className="coPanel">
              <h2>Tác động phi đối xứng</h2>
              <table>
                <thead>
                  <tr>
                    {[
                      "Khía cạnh",
                      "Reward",
                      "Penalty",
                      "IA",
                      "RIOS",
                      "Hiệu suất",
                      "Phân loại",
                      "Vùng",
                    ].map((t) => (
                      <th key={t}>{t}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {groups.map(({ impact: x }) => (
                    <tr key={x.aspect}>
                      <td>{x.aspect}</td>
                      {[x.reward, x.penalty, x.IA, x.RIOS].map((v, j) => (
                        <td key={j}>{fmt(v)}</td>
                      ))}
                      <td>{pct(x.performance)}</td>
                      <td>{x.category}</td>
                      <td>{x.quadrant}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </>
        )}
        {p === 2 && (
          <>
            {" "}
            <div className="coPanel">
              <h2>Cảm xúc theo khía cạnh</h2>
              <table>
                <thead>
                  <tr>
                    <th>Nhóm</th>
                    {labels.map((l) => (
                      <th key={l}>{l}</th>
                    ))}
                    <th>Tổng lượt</th>
                  </tr>
                </thead>
                <tbody>
                  {groups.map((g) => {
                    const rows = a.filter((x) => x.aspect === g.aspect);
                    return (
                      <tr key={g.aspect}>
                        <td>{g.aspect}</td>
                        {labels.map((l) => (
                          <td key={l}>
                            {rows.filter((x) => x.sentiment === l).length}
                          </td>
                        ))}
                        <td>{rows.length}</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </>
        )}
        {p === 3 && (
          <>
            {" "}
            <h2>So sánh nền tảng</h2>
            <div className="coGrid">
              {sources.map((s) => {
                const rows = r.filter((x) => x.platform === s);
                return (
                  <div key={s}>
                    {platforms[s] || s}
                    <strong>{mean(rows)} / 5</strong>
                    {rows.length} đánh giá{" "}
                    <p>
                      <button onClick={() => explore("", s)}>
                        Xem đánh giá →
                      </button>
                    </p>
                  </div>
                );
              })}
            </div>
          </>
        )}
        {p === 1 && (
          <>
            {" "}
            <div className="coPanel" id="reviews">
              <h2>Đánh giá · {filtered.length}</h2>
              <p>
                Hiển thị toàn văn. Nhãn dự đoán áp dụng cho từng khía cạnh,
                không xác định vị trí câu trích.
              </p>
              <input
                aria-label="Tìm đánh giá"
                placeholder="Nội dung hoặc mã đánh giá"
                value={query}
                onChange={(ev) => Q(ev.target.value)}
              />
              <button onClick={() => explore()}>Đặt lại</button>
              <select
                aria-label="Nền tảng"
                value={source}
                onChange={(ev) => S(ev.target.value)}
              >
                <option value="">Mọi nền tảng</option>
                {sources.map((s) => (
                  <option key={s} value={s}>
                    {platforms[s] || s}
                  </option>
                ))}
              </select>
              <select
                aria-label="Khía cạnh"
                value={aspect}
                onChange={(ev) => A(ev.target.value)}
              >
                <option value="">Mọi khía cạnh</option>
                {groups.map((g) => (
                  <option key={g.aspect}>{g.aspect}</option>
                ))}
              </select>
              <select
                aria-label="Cảm xúc"
                value={label}
                onChange={(ev) => L(ev.target.value)}
              >
                <option value="">Mọi cảm xúc</option>
                {labels.map((l) => (
                  <option key={l}>{l}</option>
                ))}
              </select>
              {filtered.slice(0, limit).map((x) => (
                <div className="coRow" key={x.review_id}>
                  <b>
                    {platforms[x.platform] || x.platform} ·{" "}
                    {fmt(x.normalized_rating)}
                    /5
                  </b>
                  　{x.review_date || "Thiếu ngày"} · {x.review_id}
                  <p>{x.original_text}</p>
                  {mentions.get(x.review_id)?.map((m) => (
                    <span
                      key={m.aspect}
                      className={m.sentiment === labels[1] ? "neg" : ""}
                    >
                      {m.aspect} · {m.sentiment}
                    </span>
                  )) || "Chưa có ABSA"}
                </div>
              ))}
              {filtered.length > limit && (
                <button onClick={() => N(limit + 10)}>Xem thêm</button>
              )}
            </div>
          </>
        )}
        {p === 6 && (
          <>
            {" "}
            <div className="coPanel">
              <h2>Thực nghiệm</h2>
              <p>
                Đối chiếu theo tác vụ và phiên bản nhãn huấn luyện. Dấu — biểu
                thị chỉ số chưa được báo cáo.
              </p>
              <table>
                <thead>
                  <tr>
                    {[
                      "Thí nghiệm",
                      "Tác vụ",
                      "Mô hình",
                      "Nhãn",
                      "Tập",
                      "Precision",
                      "Recall",
                      "Average",
                      "Macro F1",
                      "Micro F1",
                    ].map((t) => (
                      <th key={t}>{t}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {e.map((x) => (
                    <tr key={x.experiment_id}>
                      {[
                        x.experiment_id,
                        x.task,
                        x.model,
                        x.training_labels,
                        x.dataset,
                        fmt(x.precision),
                        fmt(x.recall),
                        x.average,
                        fmt(x.macro_f1),
                        fmt(x.micro_f1),
                      ].map((v, j) => (
                        <td key={j}>{v}</td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </>
        )}
        {p === 7 && (
          <div className="coPanel">
            <h2>Quản lý dữ liệu</h2>
            <p>
              {r.length} đánh giá · {r.length - mentions.size} chưa có ABSA ·{" "}
              {r.filter((x) => !x.review_date).length} thiếu ngày
            </p>
            <p>
              {version
                ? "Đang xem phiên bản #" +
                  version +
                  ". Đóng trang không xóa bản đã lưu."
                : "Dữ liệu nhập từ máy sẽ mất khi tải lại nếu chưa lưu."}
            </p>
            {!version && <Storage files={files} />}
            <button onClick={close}>Đóng dữ liệu</button>　
            <a href="/">Về trang chính</a>
          </div>
        )}
      </main>
    </>
  );
}
const colors = ["#18775e", "#dd6955", "#98aba5", "#d5a545"];
