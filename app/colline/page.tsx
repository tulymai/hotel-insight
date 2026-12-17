"use client";
import Scenarios from "./Scenarios";
import Comparison from "./Comparison";
import Issues from "./Issues";
import Pending from "./Pending";
import { useState, useEffect, useRef, useCallback } from "react";
import { labels, loadColline, names, optionalNames } from "../../data/colline";
import "./view.css";
import "./reviews.css";
import { Search, RotateCcw, Star, ChartColumn } from "lucide-react";
import Users from "./Users";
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
import { auth, call } from "../auth";
import { AccountButton, AccountDialog } from "./Account";
export type Profile = {
  name: string;
  avatar: string;
  emailLogin: boolean;
  email: string;
  id: string;
  role: "admin" | "manager";
};
async function logout() {
  try {
    await auth().signOut({ scope: "local" });
  } finally {
    location.replace("/login");
  }
}
import "./history.css";
function Datasets({
  load,
  current,
}: {
  current?: string;
  load: (v?: string) => void;
}) {
  const [versions, V] = useState<
      Array<{
        id: string;
        created_at: string;
        review_count: number;
        mention_count: number;
        uploader: string | null;
      }>
    >([]),
    [query, search] = useState(""),
    [page, move] = useState(0),
    [msg, M] = useState(""),
    [busy, B] = useState(false);
  async function refresh() {
    const v = await call("versions");
    V(v.versions);
    move(0);
  }
  useEffect(() => {
    act(async () => {});
  }, []);
  async function act(task: () => Promise<void>) {
    B(true);
    M("");
    try {
      await task();
      await refresh();
    } catch (e) {
      M(e.message);
    } finally {
      B(false);
    }
  }
  const rows = versions.filter((v) =>
    ("#" + v.id + " " + (v.uploader || ""))
      .toLowerCase()
      .includes(query.toLowerCase().trim()),
  );
  const pages = Math.max(1, Math.ceil(rows.length / 6));
  return (
    <div className="coPanel hiHistory">
      <div className="hiImport">
        <div>
          <h2>Nhập dữ liệu Colline</h2>
          <p>
            Chọn thư mục chứa 7 CSV gốc. Để xem chi tiết, thêm recommendation_details.csv và dashboard_evidence.csv. Để so sánh Direct và Balanced, nhập đủ 10 CSV gồm model_comparison.csv. Sau khi lưu, bản mới nhất sẽ được dùng khi
            mở lại Dashboard.
          </p>
        </div>
        <input
          aria-label="Chọn thư mục"
          type="file"
          multiple
          {...{ webkitdirectory: "" }}
          disabled={busy}
          onChange={(ev) => {
            const list = Array.from(ev.target.files || []);
            ev.target.value = "";
            act(async () => {
              const files: Record<string, string> = {};
              for (const f of list) {
                if (![...names, ...optionalNames].some((n) => n + ".csv" === f.name)) continue;
                if (files[f.name] !== undefined || f.size > 4 * 1024 * 1024)
                  throw Error("Tệp trùng hoặc quá lớn.");
                files[f.name] = await f.text();
              }
              const d = loadColline(files);
              if (
                !confirm(
                  "Lưu " +
                    d.r.length +
                    " đánh giá và " +
                    d.a.length +
                    " lượt đề cập vào PostgreSQL? " + (d.issues.length ? "Có " + d.issues.length + " vấn đề chi tiết." + (d.balanced.length ? " Có so sánh Direct và Balanced." : " Chỉ có Direct.") : "Bản này không có dữ liệu chi tiết."),
                )
              )
                return;
              const res = await call("save", { files });
              M(
                (res.duplicate ? "Dữ liệu đã có ở bản #" : "Đã lưu bản #") +
                  res.id +
                  ". Chọn Mở để xem phiên bản này.",
              );
            });
          }}
        />
      </div>
      <p role="status">{busy ? "Đang xử lý…" : msg}</p>
      <div className="hiTools">
        <h2>Lịch sử phiên bản ({versions.length})</h2>
        <input
          type="search"
          aria-label="Tìm phiên bản"
          placeholder="Tìm theo mã hoặc email"
          value={query}
          onChange={(e) => {
            search(e.target.value);
            move(0);
          }}
        />
        <button disabled={busy} onClick={() => act(async () => {})}>
          Làm mới
        </button>
      </div>
      <p>Mở bản cũ chỉ thay đổi dữ liệu bạn đang xem trong tab này.</p>
      {rows.slice(page * 6, page * 6 + 6).map((v) => {
        const active = String(current) === String(v.id);
        return (
          <div key={v.id} className="hiRevision" data-active={active}>
            <div>
              <strong>Bản #{v.id}</strong>{" "}
              {v.id === versions[0].id && <small>Mới nhất</small>}
              <div>
                {new Date(v.created_at).toLocaleString("vi-VN", {
                  timeZone: "Asia/Ho_Chi_Minh",
                })}{" "}
                (VN)
              </div>
            </div>
            <div>
              Người nhập<b>{v.uploader || "Chưa có thông tin"}</b>
            </div>
            <div>
              Đánh giá<b>{fmt(v.review_count)}</b>
            </div>
            <div>
              Lượt đề cập<b>{fmt(v.mention_count)}</b>
            </div>
            <button disabled={busy || active} onClick={() => load(v.id)}>
              {active ? "Đang xem" : "Mở bản #" + v.id}
            </button>
          </div>
        );
      })}
      {!rows.length && !busy && !msg && (
        <p>
          {versions.length
            ? "Không tìm thấy phiên bản phù hợp."
            : "Chưa có phiên bản nào."}
        </p>
      )}
      {pages > 1 && (
        <div className="hiTools">
          <button disabled={!page} onClick={() => move(page - 1)}>
            Trước
          </button>{" "}
          Trang {page + 1} / {pages}{" "}
          <button disabled={page + 1 >= pages} onClick={() => move(page + 1)}>
            Sau
          </button>
        </div>
      )}
    </div>
  );
}
export default function Colline() {
  const [result, R] = useState<any>(),
    [error, E] = useState("");
  const [checking, setChecking] = useState(false);
  const request = useRef(0);
  const load = useCallback(async (version?: string, background = false) => {
    const id = ++request.current;
    if (!background) R(undefined);
    setChecking(true);
    E("");
    try {
      const data = await call("open", { version });
      if (id !== request.current) return;
      if (data.report) data.report.mentions = new Map(data.report.mentions);
      R(data);
    } catch (e) {
      if (id === request.current) E(e.message || "Không thể kết nối.");
    } finally {
      if (id === request.current) setChecking(false);
    }
  }, []);
  const retry = useCallback(() => load(undefined, true), [load]);
  useEffect(() => {
    if (new URL(location.href).searchParams.has("key"))
      history.replaceState(null, "", "/colline");
    load();
    let sub,
      identity = "";
    try {
      sub = auth().onAuthStateChange((event, session) => {
        if (event === "SIGNED_OUT") {
          request.current++;
          R(undefined);
          location.replace("/login");
        }
        if (session) {
          if (identity && session.user.id !== identity) location.reload();
          identity = session.user.id;
        }
      }).data.subscription;
    } catch {}
    return () => {
      request.current++;
      sub?.unsubscribe();
    };
  }, []);
  if (result?.pending)
    return (
      <Pending
        email={result.email}
        check={retry}
        busy={checking}
        error={error}
        logout={logout}
      />
    );
  if (result?.report)
    return (
      <Report
        d={result.report}
        version={result.version}
        profile={result.profile}
        load={load}
      />
    );
  return (
    <div className="colline">
      <div className="coHero">
        <h1>Colline Hotel</h1>
        <p>
          {error ||
            (result ? "Chưa có dữ liệu." : "Đang kiểm tra quyền truy cập…")}
        </p>
        {(error || result) && (
          <>
            <button onClick={() => load()}>Thử lại</button>{" "}
            <button onClick={logout}>Đăng xuất</button>{" "}
            <a href="/login">Đăng nhập</a>
          </>
        )}
      </div>
      {result?.profile.role === "admin" && (
        <>
          <Datasets load={load} />
          <Users me={result.profile.id} />
        </>
      )}
    </div>
  );
}
function Report({
  d,
  version,
  profile,
  load,
}: {
  d: ReturnType<typeof loadColline>;
  version: string;
  profile: Profile;
  load: (v?: string) => void;
}) {
  const [person, setPerson] = useState(profile);
  const [showAccount, show] = useState(false);
  const trigger = <AccountButton person={person} open={() => show(true)} />;
  const admin = profile.role === "admin";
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
  const { r, a, groups: direct, balanced = [], e, mentions, issues } = d;
  const [mode, setMode] = useState<"Direct" | "Balanced">("Direct");
  const groups = mode === "Balanced" && balanced.length ? balanced : direct;
  const switcher = balanced.length > 0 && (
    <div className="hiMethods" role="group" aria-label="Chọn cách tính">
      {(["Direct", "Balanced"] as const).map(v =>
        <button key={v} aria-pressed={mode===v} onClick={()=>setMode(v)}>{v}</button>)}
    </div>
  );
  const [focusGroup, showGroup] = useState("");
  function drill(group: string, sentiment = "") {
    if (issues?.length) showGroup(group);
    else explore(group, "", sentiment);
  }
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
      {focusGroup && <Issues group={focusGroup} rows={issues.filter(x=>x.aspect_group===focusGroup)}
        close={()=>showGroup("")} showAll={()=>{showGroup(""); explore(focusGroup,"","Tiêu cực")}}/>}
      <Sidebar accountButton={trigger} account={profile} p={p} nav={nav} />
      <main className="coDash">
        <header>
          <div>
            {pages[p].toUpperCase()}
            <h1>Colline Hotel</h1>
            <span>
              DL001 · Đà Lạt · {version ? "PostgreSQL #" + version : "7 CSV"}
            </span>
          </div>
          {admin && (
            <button onClick={() => nav(p === 7 ? 8 : 7)}>
              {p === 7 ? pages[8] : pages[7]}
            </button>
          )}
          {trigger}
        </header>
        {showAccount && (
          <AccountDialog
            person={person}
            update={setPerson}
            close={() => show(false)}
            logout={logout}
          />
        )}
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
                <p>Số lượt đề cập theo nhóm{issues?.length ? " · Chọn nhóm để xem biểu đồ chi tiết" : ""}</p>
                {direct.map((g) => {
                  const rows = a.filter((x) => x.aspect === g.aspect);
                  return (
                    <button
                      className="coStack"
                      key={g.aspect}
                      onClick={() => drill(g.aspect)}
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
                {switcher || <p>Điểm ưu tiên · Direct</p>}
                {groups.slice(0, 3).map((g) => (
                  <button
                    className="coStack"
                    key={g.aspect}
                    onClick={() => drill(g.aspect, "Tiêu cực")}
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
                  {balanced.length ? "So sánh và xem bằng chứng →" : "Xem lý do và bằng chứng →"}
                </button>
              </section>
            </article>
          </>
        )}
        {p === 9 && <Scenarios rows={d.scenarios || []} mode={mode} setMode={setMode} drill={drill} />}
        {p === 5 && balanced.length > 0 && <Comparison direct={direct} balanced={balanced} mode={mode} setMode={setMode} drill={drill} explore={explore}/>}
        {p === 5 && !balanced.length && (
          <>
            {" "}
            <div className="coPanel">
              <h2>Ưu tiên cải thiện</h2><p>Bản này chỉ có Direct. Để so sánh, hãy mở phiên bản có model_comparison.csv.</p>
              <p>
                {mode} · {groups[0].boot.n_bootstrap} lần lấy mẫu bootstrap. Top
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
                  {issues?.length > 0 && <button onClick={()=>drill(x.aspect)}>Biểu đồ chi tiết · {x.aspect} →</button>}{" "}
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
              <h2>Tác động phi đối xứng · {mode}</h2>{switcher}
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
                  {direct.map((g) => {
                    const rows = a.filter((x) => x.aspect === g.aspect);
                    return (
                      <tr key={g.aspect}>
                        <td>{issues?.length ? <button onClick={()=>drill(g.aspect)}>{g.aspect} ↗</button> : g.aspect}</td>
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
            <section id="reviews" className="rvBox">
              <div className="rvHeading">
                <h2>Đánh giá của khách</h2>
                {aspect && issues?.length>0 && <button onClick={()=>showGroup(aspect)}><ChartColumn size={17}/> Biểu đồ {aspect}</button>}
              </div>
              <div className="rvFilters">
                <label>Tìm kiếm<span><Search size={17}/><input type="search" placeholder="Nội dung hoặc mã đánh giá" value={query}
                  onChange={ev=>{Q(ev.target.value);N(10)}}/></span></label>
                <label>Nền tảng<select value={source} onChange={ev=>{S(ev.target.value);N(10)}}>
                  <option value="">Mọi nền tảng</option>
                  {sources.map(s=><option key={s} value={s}>{platforms[s]||s}</option>)}
                </select></label>
                <label>Khía cạnh<select value={aspect} onChange={ev=>{A(ev.target.value);N(10)}}>
                  <option value="">Mọi khía cạnh</option>
                  {direct.map(g=><option key={g.aspect}>{g.aspect}</option>)}
                </select></label>
                <label>Cảm xúc<select value={label} onChange={ev=>{L(ev.target.value);N(10)}}>
                  <option value="">Mọi cảm xúc</option>
                  {labels.map(l=><option key={l}>{l}</option>)}
                </select></label>
                <button onClick={()=>explore()}><RotateCcw size={15}/> Đặt lại</button>
              </div>
              <div className="rvSummary"><strong role="status">{filtered.length} / {r.length} đánh giá</strong>
                <span>Mô hình dự đoán cảm xúc theo từng khía cạnh. Điểm /5 do khách chấm cho toàn bộ trải nghiệm.</span>
              </div>
              <div className="rvLine rvTitles"><span>Nguồn và điểm</span><span>Nội dung đánh giá</span><span>Cảm xúc theo khía cạnh</span></div>
              {!filtered.length && <p className="rvEmpty">Không tìm thấy đánh giá phù hợp. Thử từ khóa khác hoặc đặt lại bộ lọc.</p>}
              {filtered.slice(0,limit).map(x=>{
                const tags=mentions.get(x.review_id) || [];
                const match=(m:typeof tags[number])=>(!aspect||aspect===m.aspect)&&(!label||label===m.sentiment);
                return <article className="rvLine" key={x.review_id}>
                  <div className="rvSource">
                    <strong>{platforms[x.platform]||x.platform}</strong>
                    <b><Star size={14} fill="currentColor"/>{fmt(x.normalized_rating)}/5</b>
                    <small>{x.review_date||"Chưa có ngày"}</small>
                  </div>
                  <div className="rvCopy"><small>{x.review_id}</small><p>{x.original_text}</p></div>
                  <div className="rvTags">{tags.length?[...tags].sort((a,b)=>Number(match(b))-Number(match(a))).map(m=>
                    <span key={m.aspect} data-tone={match(m)?labels.indexOf(m.sentiment):-1}>
                      {m.aspect} · {m.sentiment}
                    </span>):"Chưa có nhãn"}</div>
                </article>
              })}
              {filtered.length>limit && <button className="rvMore" onClick={()=>N(limit+10)}>Xem thêm {Math.min(10,filtered.length-limit)} đánh giá</button>}
            </section>
          </>
        )}
        {admin && p === 6 && (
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
        {admin && p === 8 && <Users me={profile.id} />}{" "}
        {admin && p === 7 && <Datasets current={version} load={load} />}{" "}
      </main>
    </>
  );
}
const colors = ["#18775e", "#dd6955", "#98aba5", "#d5a545"];
