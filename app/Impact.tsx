"use client";
import { useMemo, useState } from "react";
import { ArrowUpRight, Scale, Info } from "lucide-react";
import { Review, actions, sources } from "../data/service";
import { impact } from "../data/impact";
import "./impact.css";
const num = (v: number) =>
  v.toLocaleString("vi-VN", {
    maximumFractionDigits: 2,
    minimumFractionDigits: 2,
  });
const sign = (v: number) => (v > 0 ? "+" : "") + num(v);
export default function Impact({
  initial = 0,
  rows,
  open,
  priority,
}: {
  initial?: number;
  rows: Review[];
  open: (i: number, t: number) => void;
  priority: (i: number) => void;
}) {
  const data = useMemo(() => impact(rows), [rows]);
  const [id, choose] = useState(initial >= 0 ? initial : 0),
    [sort, setSort] = useState(0);
  if (!data)
    return (
      <section>
        <h2>Chưa đủ dữ liệu để tách hệ số</h2>
        <p>
          Trong {rows.length} đánh giá đang chọn, một số nhóm thiếu mẫu hoặc
          trùng thông tin. Hãy chọn tất cả nền tảng hoặc đổi tháng để ước lượng
          lại.
        </p>
        <button onClick={() => open(-1, -1)}>Xem các đánh giá →</button>
      </section>
    );
  const x = data[id],
    limit = Math.max(
      1,
      Math.ceil(
        Math.max(
          ...data.flatMap((r) => [Math.abs(r.reward), Math.abs(r.penalty)]),
        ),
      ),
    );
  const sorted = [...data].sort(
    (a, b) => [a.i - b.i, a.penalty - b.penalty, b.reward - a.reward][sort],
  );
  const avg = data.reduce((s, r) => s + r.performance, 0) / data.length;
  const quote = (t: number) => {
    const r = rows.find((r) =>
      r.mentions.some((m) => m.aspect === id && m.sentiment === t),
    );
    return (
      r && (
        <button className="imQuote" onClick={() => open(id, t)}>
          <b>
            {t ? "Lời chê" : "Lời khen"} · {sources[r.source]}
          </b>
          “{r.mentions.find((m) => m.aspect === id && m.sentiment === t)?.quote}
          ” <ArrowUpRight size={14} />
        </button>
      )
    );
  };
  return (
    <div className="im">
      <section className="imIntro">
        <Scale size={24} />
        <div>
          <h2>Tác động phi đối xứng</h2>Ước lượng PRCA minh họa từ{" "}
          {rows.length.toLocaleString("vi-VN")} đánh giá mô phỏng · Điểm tổng
          thể trên thang 10
        </div>
        <details>
          <summary>Cách tính</summary>
          <p>
            Hồi quy tuyến tính OLS có hệ số chặn. Mỗi đánh giá là một quan sát,
            mỗi dịch vụ có hai biến 0/1 cho lời khen và lời chê. Mốc so sánh là
            không nhắc đến dịch vụ hoặc chỉ nhận xét trung lập. Các biến dịch vụ
            khác được giữ cố định.
          </p>
          <p>
            Chỉ số IA = (hệ số khen + hệ số chê) / (hệ số khen − hệ số chê). Chỉ
            tính khi hệ số khen không âm, hệ số chê không dương và mẫu số dương.
            IA bằng 0 biểu thị hai độ lớn bằng nhau.
          </p>
          <p>
            Dấu * cảnh báo nhóm khen hoặc chê dưới 10 lượt theo quy ước demo.
            Chưa kiểm định ý nghĩa thống kê. Chênh lệch quan sát được không
            chứng minh quan hệ nhân quả.
          </p>
        </details>
      </section>
      <div className="imGrid">
        <section>
          <div className="imHead">
            <h2>Hệ số theo dịch vụ</h2>
            <select
              aria-label="Sắp xếp hệ số"
              value={sort}
              onChange={(e) => setSort(+e.target.value)}
            >
              {[
                "Thứ tự dịch vụ",
                "Hệ số chê thấp nhất",
                "Hệ số khen cao nhất",
              ].map((s, i) => (
                <option key={s} value={i}>
                  {s}
                </option>
              ))}
            </select>
          </div>
          <div className="imLegend">
            <span>● Lời chê</span>
            <span>● Lời khen</span>
          </div>
          <div className="imAxis">
            <span>−{limit}</span>
            <span>0</span>
            <span>+{limit}</span>
          </div>
          {sorted.map((r) => (
            <button
              className="imRow"
              key={r.i}
              aria-pressed={id === r.i}
              onClick={() => choose(r.i)}
            >
              <strong>
                {r.name}
                {r.sparse ? " *" : ""}
              </strong>
              <div>
                {[r.penalty, r.reward].map((v, k) => (
                  <div key={k} className="imLane">
                    <i
                      style={{
                        left: (v < 0 ? 50 + (50 * v) / limit : 50) + "%",
                        width: (50 * Math.abs(v)) / limit + "%",
                      }}
                    />
                    <b
                      style={{
                        [v < 0 ? "right" : "left"]:
                          50 - (50 * Math.abs(v)) / limit + "%",
                      }}
                    >
                      {sign(v)}
                    </b>
                  </div>
                ))}
              </div>
            </button>
          ))}
          <small>
            Chọn một dịch vụ để xem diễn giải. Thanh càng xa mốc 0, độ lớn hệ số
            càng cao.
          </small>
          {data.some((r) => r.sparse) && (
            <p>* Có nhóm dưới 10 lượt. Cần thận trọng khi so sánh.</p>
          )}
        </section>
        <section className="imSide">
          <div className="imGreen">
            <small>PHÂN TÍCH DỊCH VỤ</small>
            <h2>{x.name}</h2>
            <div>
              Chỉ số IA <strong>{x.ia === null ? "—" : sign(x.ia)}</strong>
            </div>
            <p>
              {x.ia === null
                ? "Dấu hệ số khác kỳ vọng. Không phân nhóm IA."
                : Math.abs(x.ia) < 1e-8
                  ? "Hai hệ số có độ lớn bằng nhau."
                  : "Hệ số lời " +
                    (x.ia < 0 ? "chê" : "khen") +
                    " có độ lớn cao hơn " +
                    num(Math.abs(Math.abs(x.reward) - Math.abs(x.penalty))) +
                    " điểm so với lời " +
                    (x.ia < 0 ? "khen" : "chê") +
                    "."}
            </p>
          </div>
          <div className="imPair">
            {[1, 0].map((t) => (
              <button key={t} onClick={() => open(id, t)}>
                {t ? "Lời chê" : "Lời khen"}
                <strong>{sign(t ? x.penalty : x.reward)}</strong>
                {x.counts[t]} lượt ↗
              </button>
            ))}
          </div>
          {x.sparse && <small>* Nhóm nhỏ dưới 10 lượt.</small>}
          <p>
            <b>Gợi ý kiểm tra</b> · {actions[id]}.
          </p>
          {quote(1)}
          {quote(0)}
          <button className="imGo" onClick={() => priority(id)}>
            Xem ưu tiên cải thiện →
          </button>
        </section>
      </div>
      <section>
        <h2>Ma trận AIPA minh họa</h2>
        <p>
          Mức thực hiện dùng tỷ lệ lượt khen trên tổng lượt đề cập. Mốc chia là
          trung bình của 6 dịch vụ ({num(avg)}%).
        </p>
        <div className="imMatrix">
          {[0, 1, 2, 3].map((k) => (
            <div key={k}>
              <b>
                {k < 2 ? "Thiên về lời chê" : "Thiên về lời khen"} ·{" "}
                {k % 2 ? "Từ trung bình" : "Dưới trung bình"}
              </b>
              <div>
                {data
                  .filter(
                    (r) =>
                      r.ia !== null &&
                      r.ia !== 0 &&
                      r.ia < 0 === k < 2 &&
                      r.performance >= avg === !!(k % 2),
                  )
                  .map((r) => (
                    <button
                      key={r.i}
                      aria-pressed={id === r.i}
                      onClick={() => {
                        choose(r.i);
                        document
                          .querySelector(".imSide")
                          ?.scrollIntoView({ block: "nearest" });
                      }}
                    >
                      {r.name} · {num(r.performance)}%{r.sparse ? " *" : ""}
                    </button>
                  ))}
                <span>Chưa có dịch vụ</span>
              </div>
            </div>
          ))}
        </div>
        {data
          .filter((r) => !r.ia)
          .map((r) => (
            <p key={r.i}>
              {r.name} · {r.ia === null ? "Chưa phân nhóm" : "Cân bằng"}
            </p>
          ))}
        <small>
          <Info size={13} /> Ma trận dùng quy ước demo. Bảng ưu tiên hiện vẫn
          xếp theo tỷ lệ tiêu cực. Với vị trí, có thể cải thiện hướng dẫn di
          chuyển.
        </small>
      </section>
    </div>
  );
}
