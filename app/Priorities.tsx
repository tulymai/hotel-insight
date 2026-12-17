"use client";
import { eligible, minimum } from "../data/evidence";

import { useMemo, useState, useEffect } from "react";
import {
  ArrowUpRight,
  ClipboardCheck,
  Flag,
  MessageSquareText,
} from "lucide-react";
import { Review, actions, analyze, sources } from "../data/service";
import { impact } from "../data/impact";
import "./priorities.css";

const teams = [
  "Buồng phòng",
  "Kỹ thuật",
  "Kỹ thuật",
  "Lễ tân",
  "Chăm sóc khách hàng",
  "Nhà hàng",
];
const followups = [
  ["Ghi nhận lỗi theo phòng và ca trực", "Kiểm tra lại phòng sau khi vệ sinh"],
  ["Ghi lại vị trí mất kết nối", "Đo lại sau khi điều chỉnh thiết bị"],
  [
    "Xác định khung giờ và nguồn tiếng ồn",
    "Thử bố trí phòng yên tĩnh cho khách có nhu cầu",
  ],
  [
    "Ghi thời gian chờ vào giờ nhận phòng",
    "Thử phân công thêm người hỗ trợ vào giờ cao điểm",
  ],
  [
    "Gửi ghim bản đồ và ảnh lối vào trước giờ nhận phòng",
    "Hỏi khách xem hướng dẫn mới có dễ hiểu hơn không",
  ],
  [
    "Ghi thời điểm món ăn bắt đầu nguội",
    "Rà soát quy trình phục vụ cùng bếp trưởng",
  ],
];
const fmt = (n: number) =>
  n.toLocaleString("vi-VN", { maximumFractionDigits: 2 });
const rate = (n: number, total: number) =>
  total ? fmt(Math.round((1000 * n) / total) / 10) + "%" : "—";
function Plan({ hotel, id }: { hotel: number; id: number }) {
  const key = "HotelInsight:plan:1:" + hotel + ":" + id;
  const [done, D] = useState<number[]>([]),
    [note, N] = useState(""),
    [message, M] = useState("");
  useEffect(() => {
    try {
      const raw = localStorage.getItem(key);
      if (raw) {
        const value = JSON.parse(raw);
        if (Array.isArray(value.done) && typeof value.note === "string") {
          D(value.done);
          N(value.note);
        }
      }
    } catch {
      M("Không đọc được kế hoạch trên trình duyệt.");
    }
  }, [key]);
  function save(done: number[], note: string) {
    D(done);
    N(note);
    try {
      localStorage.setItem(key, JSON.stringify({ done, note }));
      M("Đã lưu trên trình duyệt này.");
    } catch {
      M("Không lưu được. Thay đổi chỉ còn trên màn hình hiện tại.");
    }
  }
  return (
    <section className="prPlan">
      <h2>
        <ClipboardCheck size={20} /> Kế hoạch xử lý <span>{done.length}/3</span>
      </h2>
      <p>
        Bộ phận gợi ý · <b>{teams[id]}</b>
      </p>
      {[actions[id], ...followups[id]].map((task, i) => (
        <label key={task}>
          <input
            type="checkbox"
            checked={done.includes(i)}
            onChange={(e) =>
              save(
                e.target.checked ? [...done, i] : done.filter((v) => v !== i),
                note,
              )
            }
          />
          <span>{task}</span>
        </label>
      ))}
      <textarea
        aria-label="Ghi chú xử lý"
        placeholder="Ghi chú người phụ trách, thời hạn hoặc kết quả…"
        rows={2}
        value={note}
        onChange={(e) => save(done, e.target.value)}
      />
      <small role="status">
        {message} Kế hoạch dùng chung cho mọi tháng và nguồn của dịch vụ này tại
        khách sạn đang chọn.
      </small>
    </section>
  );
}
export default function Priorities({
  rows,
  rank,
  initial,
  hotel,
  open,
  showImpact,
}: {
  rows: Review[];
  rank: ReturnType<typeof analyze>;
  initial: number;
  hotel: number;
  open: (id: number) => void;
  showImpact: (id: number) => void;
}) {
  const [focus, choose] = useState(initial),
    [volume, mode] = useState(false);
  const model = useMemo(() => impact(rows), [rows]);
  const ordered = volume
    ? [...rank].sort((a, b) => b.counts[1] - a.counts[1])
    : rank;
  const candidates = ordered.filter(eligible);
  const sorted = [...candidates, ...ordered.filter((x) => !eligible(x))];
  const item = sorted.find((x) => x.i === focus) ?? sorted[0];
  const { i, name, total, counts } = item;
  const fit = model?.[i];
  const mentions = rows.flatMap((r) =>
    r.mentions.filter((t) => t.aspect === i).map((t) => ({ ...t, r })),
  );
  const bad = mentions.filter((t) => t.sentiment === 1);
  const evidence = bad.filter(
    (x, k) => bad.findIndex((y) => y.r.source === x.r.source) === k,
  );
  const index = sorted.indexOf(item);
  const strongest = candidates[0];
  const maxBad = Math.max(...ordered.map((r) => r.counts[1]), 1);
  const metric = volume ? "số lượt chê" : "tỷ lệ tiêu cực";
  return (
    <div className="pr">
      {strongest ? (
        <section className="prBanner">
          <Flag size={22} />
          <div>
            <small>ƯU TIÊN KIỂM TRA ĐẦU TIÊN</small>
            <h2>{strongest.name}</h2>
          </div>
          <p>
            <b>
              {strongest.counts[1]} / {strongest.total}
            </b>{" "}
            lượt đề cập tiêu cực · {rate(strongest.counts[1], strongest.total)}
            <br />
            Xếp theo {metric} trong phạm vi bộ lọc.
          </p>
          <button onClick={() => choose(strongest.i)}>
            Xem lý do <ArrowUpRight size={16} />
          </button>
        </section>
      ) : (
        <section className="prBanner">
          <Flag />
          <div>
            <h2>Chưa đủ bằng chứng để xếp hạng</h2>Chỉ xếp hạng dịch vụ có lời
            chê và ít nhất {minimum} lượt đề cập. Bạn vẫn có thể đọc phản hồi
            bên dưới.
          </div>
        </section>
      )}
      <div className="prGrid">
        <section className="prList">
          <h2>Thứ tự kiểm tra</h2>
          <div className="prToggle">
            {["Tỷ lệ tiêu cực", "Số lượt chê"].map((t, j) => (
              <button
                key={t}
                aria-pressed={volume === !!j}
                onClick={() => {
                  mode(!!j);
                  choose(-1);
                }}
              >
                {t}
              </button>
            ))}
          </div>
          {sorted.map((r, j) => (
            <button
              className="prRow"
              aria-pressed={r.i === i}
              key={r.i}
              onClick={() => choose(r.i)}
            >
              <span>{eligible(r) ? "0" + (j + 1) : "—"}</span>
              <div>
                <b>{r.name}</b>
                <strong>
                  {volume ? r.counts[1] : rate(r.counts[1], r.total)}
                </strong>
                <i>
                  <em
                    style={{
                      width:
                        (100 * r.counts[1]) /
                          ((volume ? maxBad : r.total) || 1) +
                        "%",
                    }}
                  />
                </i>
                <small>
                  {r.counts[1]} lượt chê / {r.total} lượt đề cập{" "}
                  {!eligible(r) &&
                    (r.total < minimum ? "· Mẫu nhỏ" : "· Không xếp hạng")}
                </small>
              </div>
            </button>
          ))}
          <small>
            {volume
              ? "Số lượt cho biết quy mô phản hồi. Thanh dài nhất là số lượt chê lớn nhất."
              : "Tỷ lệ = lượt chê / lượt đề cập từng dịch vụ. Khi bằng nhau, ưu tiên dịch vụ có nhiều lượt đề cập hơn."}{" "}
            Ngưỡng demo là {minimum} lượt đề cập và có ít nhất một lời chê. Hệ
            số PRCA được trình bày riêng.
          </small>
        </section>
        <div className="prDetail">
          <section>
            <div className="prHead">
              <h2>{name}</h2>
              <b>
                {eligible(item)
                  ? "Hạng " + (index + 1) + "/" + candidates.length
                  : "Chưa xếp hạng"}
              </b>
            </div>
            <p>
              {!eligible(item)
                ? "Chưa đủ điều kiện ưu tiên."
                : i === 4
                  ? "Vị trí khó thay đổi. Hãy kiểm tra các phản hồi về chỉ đường và khả năng tiếp cận."
                  : name +
                    " đứng thứ " +
                    (index + 1) +
                    " theo " +
                    metric +
                    "."}{" "}
              Có {counts[1]} lượt chê từ {evidence.length} nền tảng.
            </p>
            <div className="prNumbers">
              {[1, 0, 2].map((t) => (
                <div key={t}>
                  {["Tích cực", "Tiêu cực", "Trung lập"][t]}
                  <strong>{counts[t]}</strong>
                  {rate(counts[t], total)}
                </div>
              ))}
            </div>
            {sources.map((s, j) => {
              const set = mentions.filter((x) => x.r.source === j),
                n = set.filter((t) => t.sentiment === 1).length;
              return set.length ? (
                <div className="prSource" key={j}>
                  {s}
                  <span>
                    {n}/{set.length} lượt chê
                  </span>
                  <b>{rate(n, set.length)}</b>
                </div>
              ) : null;
            })}
            <div className="prImpact">
              <b>Liên hệ với điểm tổng thể</b>
              <p>
                {fit
                  ? "Hệ số lời chê " +
                    fmt(fit.penalty) +
                    " · Hệ số lời khen " +
                    fmt(fit.reward) +
                    " điểm."
                  : "Chưa đủ dữ liệu để tách hệ số."}
              </p>
              <small>
                {fit?.sparse ? "Có nhóm dưới 10 lượt. Cần thêm mẫu. " : ""}
                {fit ? "PRCA tham khảo, chưa kiểm định ý nghĩa thống kê." : ""}
              </small>
              <button onClick={() => showImpact(i)}>
                Xem tác động phi đối xứng ↗
              </button>
            </div>
          </section>
          {rows[0].year ? (
            <section>
              <h2>Gợi ý kiểm tra</h2>
              {actions[i]}
              <small>Không lưu ghi chú cho dữ liệu nhập.</small>
            </section>
          ) : (
            <Plan key={i} id={i} hotel={hotel} />
          )}
        </div>
        <section className="prProof">
          <h2>
            <MessageSquareText size={19} /> Bằng chứng
          </h2>
          <small>Trích câu tiêu cực gần nhất ở mỗi nguồn có phản hồi.</small>
          {evidence.map((x) => (
            <div key={x.r.id}>
              <b>{sources[x.r.source]}</b>
              <time>
                {x.r.day}/{x.r.month}/{x.r.year ?? 2026}
              </time>
              <p>“{x.quote}”</p>
              <small>Điểm toàn bài · {x.r.score}/10</small>
            </div>
          ))}
          {!bad.length && <p>Chưa có phản hồi tiêu cực.</p>}
          <button onClick={() => open(i)}>
            Xem đánh giá tiêu cực ({new Set(bad.map((t) => t.r.id)).size}){" "}
            <ArrowUpRight size={15} />
          </button>
          <p>
            Một đánh giá có thể khen dịch vụ này và chê dịch vụ khác. Điểm toàn
            bài có thể cao dù câu trích mang cảm xúc tiêu cực.
          </p>
        </section>
      </div>
    </div>
  );
}
