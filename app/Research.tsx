"use client";
import { useState, useMemo } from "react";
import { FlaskConical, Download, ArrowUpRight } from "lucide-react";
import { type Review, hotels, sources } from "../data/service";
import {
  ranking,
  contrast,
  stability,
  compareModels,
  runs,
} from "../data/research";
import "./research.css";
const fmt = (x: number, d = 1) =>
  x.toLocaleString("vi-VN", { maximumFractionDigits: d });
const pct = (a: number, b: number) => (b ? fmt((a * 100) / b) + "%" : "—");
const tabs = [
  "Chuẩn hóa & NLP",
  "Thứ hạng ưu tiên",
  "Độ ổn định",
  "So sánh mô hình",
  "Kiểm chứng thực tế",
];
export default function Research({
  rows,
  open,
}: {
  rows: Review[];
  open: (i: number) => void;
}) {
  const [tab, T] = useState(0),
    [source, S] = useState(0),
    [k, K] = useState(3),
    [expanded, E] = useState(false);
  const base = useMemo(() => ranking(rows), [rows]);
  const changed = rows.filter((r) => r.text !== r.normalized);
  const pairs = Array.from(new Map(changed.map((r) => [r.text, r.normalized])));
  const groups = sources.map((_, i) => rows.filter((r) => r.source === i));
  const comparisons = [
    ...groups,
    ...sources.map((_, i) => rows.filter((r) => r.source !== i)),
  ].map((g) => contrast(base, ranking(g), k));
  const boot = useMemo(() => stability(rows), [rows]);
  const model = useMemo(() => compareModels(rows), [rows]);
  const current = comparisons[source];
  const names = [...sources, ...sources.map((s) => "Bỏ " + s)];
  const frequency = (i: number) =>
    boot.filter((t) => t.slice(0, k).includes(i)).length;
  const top = (
    <select
      aria-label="Số dịch vụ ưu tiên"
      value={k}
      onChange={(e) => K(+e.target.value)}
    >
      {[1, 2, 3, 4, 5].map((x) => (
        <option key={x} value={x}>
          Top {x}
        </option>
      ))}
    </select>
  );
  if (!rows.length) return <section>Chưa có dữ liệu.</section>;
  function save() {
    const data = [
      [
        "Dữ liệu mô phỏng",
        hotels[rows[0].hotel],
        rows[0].month + "/2026",
        "Gộp 3 nguồn",
      ],
      ["Đánh giá", rows.length],
      ["Đã chuẩn hóa", changed.length],
      ["Top K", k],
      ["Nguồn", "Trùng Top K", "Cặp đảo hạng"],
      ...comparisons.map((r, i) => [
        names[i],
        r?.overlap ?? "",
        r?.reversed ?? "",
      ]),
      ["Bootstrap hợp lệ", boot.length, "Seed", 42],
      ["Dịch vụ", "Hạng gộp", "Lần vào Top K"],
      ...base.map((r, j) => [r.name, j + 1, frequency(r.i)]),
      ["Số phần hợp lệ", model.evaluated, "Số đánh giá kiểm thử", model.n],
      ["Mô hình", "MAE", "RMSE"],
      ...model.metrics.map((x, i) => [
        i ? "PRCA" : "Đối xứng",
        x?.mae ?? "",
        x?.rmse ?? "",
      ]),
      ["Precision, Recall, Macro-F1", "Chờ nhãn và dự đoán"],
    ];
    const csv = data
      .map((r) =>
        r.map((v) => '"' + String(v).replaceAll('"', '""') + '"').join(","),
      )
      .join("\r\n");
    const a = document.createElement("a");
    a.href = URL.createObjectURL(
      new Blob(["\ufeff", csv], { type: "text/csv;charset=utf-8" }),
    );
    a.download =
      "HotelInsight-demo-" + rows[0].hotel + "-" + rows[0].month + ".csv";
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  }
  return (
    <div className="lab">
      <section className="labHero">
        <FlaskConical />
        <div>
          <h2>Đánh giá thực nghiệm</h2>Gộp 3 nền tảng · {fmt(rows.length)} đánh
          giá mô phỏng · Chỉ dùng để thử quy trình
        </div>
        <button onClick={save}>
          <Download size={16} /> Xuất CSV mô phỏng
        </button>
      </section>
      <div className="labNav">
        {tabs.map((name, i) => (
          <button key={i} aria-pressed={i === tab} onClick={() => T(i)}>
            {name}
          </button>
        ))}
      </div>
      {tab === 0 && (
        <>
          <div className="labStats">
            {[
              [fmt(changed.length), "Đánh giá có thay đổi"],
              [pct(changed.length, rows.length), "Tỷ lệ văn bản thay đổi"],
              [
                fmt(rows.filter((r) => r.mentions.length > 1).length),
                "Đánh giá đa khía cạnh",
              ],
            ].map(([v, l]) => (
              <section key={l}>
                {l}
                <strong>{v}</strong>
              </section>
            ))}
          </div>
          <div className="labGrid">
            <section>
              <h2>Trước và sau chuẩn hóa</h2>
              <p>Các câu trùng nhau chỉ hiển thị một lần trong bảng.</p>
              <table>
                <thead>
                  <tr>
                    <th>Văn bản gốc</th>
                    <th>Sau chuẩn hóa</th>
                  </tr>
                </thead>
                <tbody>
                  {pairs.slice(0, expanded ? pairs.length : 5).map(([a, b]) => (
                    <tr key={a}>
                      <td>{a}</td>
                      <td>{b}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
              {pairs.length > 5 && (
                <button className="labLink" onClick={() => E(!expanded)}>
                  {expanded ? "Thu gọn" : "Xem đủ " + pairs.length + " mẫu câu"}
                </button>
              )}
            </section>
            <section>
              <h2>Viết tắt trong đánh giá</h2>
              <p>
                Số đánh giá chứa từng từ trên tổng số đánh giá. Một câu có thể
                chứa nhiều từ.
              </p>
              {["NV → Nhân viên", "KS → Khách sạn", "ko → không"].map(
                (name, i) => {
                  const n = rows.filter((r) =>
                    [/\bnv\b/i, /\bks\b/i, /\bko\b/i][i].test(r.text),
                  ).length;
                  return (
                    <div className="labBar" key={name}>
                      {name}
                      <b>
                        {n} · {pct(n, rows.length)}
                      </b>
                      <i>
                        <span
                          style={{ width: (n * 100) / rows.length + "%" }}
                        />
                      </i>
                    </div>
                  );
                },
              )}
              <div className="labNote">
                <b>Chưa thể kết luận độ chính xác tăng</b>
                <p>
                  Tỷ lệ thay đổi chỉ phản ánh số văn bản được sửa. Cần so sánh
                  dự đoán trên cùng tập kiểm thử có nhãn thủ công.
                </p>
              </div>
            </section>
          </div>
          <section>
            <h2>Chất lượng nhận diện · Chờ kết quả NLP</h2>
            <p>Mỗi ô sẽ hiển thị kết quả văn bản gốc và sau chuẩn hóa.</p>
            <table>
              <thead>
                <tr>
                  <th>Tác vụ</th>
                  <th>Precision</th>
                  <th>Recall</th>
                  <th>Macro-F1</th>
                </tr>
              </thead>
              <tbody>
                {["Khía cạnh", "Cảm xúc", "Cặp khía cạnh – cảm xúc"].map(
                  (x) => (
                    <tr key={x}>
                      <td>{x}</td>
                      <td>—</td>
                      <td>—</td>
                      <td>—</td>
                    </tr>
                  ),
                )}
              </tbody>
            </table>
          </section>
        </>
      )}
      {tab === 1 && (
        <section>
          <div className="labHead">
            <h2>So với kết quả gộp 3 nguồn</h2>
            <select
              aria-label="Nguồn so sánh"
              value={source}
              onChange={(e) => S(+e.target.value)}
            >
              {names.map((name, i) => (
                <option key={i} value={i}>
                  {name}
                </option>
              ))}
            </select>
            {top}
          </div>
          <p>
            Xếp theo tỷ lệ tiêu cực giảm dần. Nếu bằng nhau, ưu tiên nhiều lượt
            đề cập hơn, sau đó theo thứ tự dịch vụ. Mốc gộp dùng để so sánh,
            chưa phải thứ hạng chuẩn.
          </p>
          {current ? (
            <>
              <div className="labNote">
                Trùng {current.overlap}/{k} dịch vụ trong Top {k} ·{" "}
                {current.reversed}/15 cặp dịch vụ đảo thứ tự.
              </div>
              <table>
                <thead>
                  <tr>
                    <th>Dịch vụ</th>
                    <th>{names[source]}</th>
                    <th>Gộp 3 nguồn</th>
                    <th>Khi gộp</th>
                  </tr>
                </thead>
                <tbody>
                  {base.map((x, j) => {
                    const d = current.positions[j] - j;
                    return (
                      <tr key={x.i}>
                        <td>{x.name}</td>
                        <td>#{current.positions[j] + 1}</td>
                        <td>#{j + 1}</td>
                        <td>
                          {d === 0
                            ? "Giữ nguyên"
                            : d > 0
                              ? "↑ " + d
                              : "↓ " + -d}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </>
          ) : (
            "Thiếu lượt đề cập để so sánh đủ 6 dịch vụ."
          )}
        </section>
      )}
      {tab === 2 && (
        <>
          <div className="labHead">
            <h2>Độ ổn định của danh sách ưu tiên</h2>
            {top}
          </div>
          <div className="labGrid">
            <section>
              <h2>Tần suất vào Top {k}</h2>
              <p>
                Lấy mẫu lại có hoàn lại trong từng nền tảng, giữ số đánh giá mỗi
                nguồn. Seed 42 · {boot.length}/{runs} lần đủ 6 dịch vụ.
              </p>
              {base.map((x) => (
                <div className="labBar" key={x.i}>
                  {x.name}
                  <b>{pct(frequency(x.i), boot.length)}</b>
                  <i>
                    <span style={{ width: pct(frequency(x.i), boot.length) }} />
                  </i>
                </div>
              ))}
            </section>
            <section>
              <h2>Loại lần lượt từng nguồn</h2>
              {sources.map((s, i) => {
                const c = comparisons[i + 3];
                return (
                  <div className="labNote" key={s}>
                    <b>Bỏ {s}</b>
                    <p>
                      {c
                        ? "Trùng " +
                          c.overlap +
                          "/" +
                          k +
                          " dịch vụ · " +
                          c.reversed +
                          " cặp đảo hạng"
                        : "Thiếu dữ liệu"}
                    </p>
                  </div>
                );
              })}
              <p>
                Tần suất cao cho thấy thứ hạng ít thay đổi khi lấy mẫu lại. Mức
                hữu ích vẫn cần quản lý đánh giá.
              </p>
            </section>
          </div>
        </>
      )}
      {tab === 3 && (
        <section>
          <h2>Sai số dự đoán điểm tổng thể</h2>
          <p>
            Kiểm định chéo 5 phần · {model.keys} nhóm văn bản sau chuẩn hóa ·{" "}
            {model.evaluated}/5 phần hợp lệ · {model.n}/{rows.length} đánh giá
            được kiểm thử.
          </p>
          <table>
            <thead>
              <tr>
                <th>Hồi quy tuyến tính</th>
                <th>MAE ↓</th>
                <th>RMSE ↓</th>
              </tr>
            </thead>
            <tbody>
              {model.metrics.map((v, i) => (
                <tr key={i}>
                  <td>{i ? "Phi đối xứng · PRCA" : "Đối xứng"}</td>
                  <td>{v ? fmt(v.mae, 3) : "—"}</td>
                  <td>{v ? fmt(v.rmse, 3) : "—"}</td>
                </tr>
              ))}
            </tbody>
          </table>
          <div className="labNote">
            <b>Cách đọc kết quả</b>
            <p>
              Sai số càng thấp, dự đoán càng gần điểm mô phỏng. Mô hình đối xứng
              dùng một biến −1, 0, +1 cho mỗi dịch vụ. PRCA tách lời khen và chê
              thành hai biến riêng.
            </p>
          </div>
          <p>
            Nhóm văn bản trùng sau chuẩn hóa được xếp theo thứ tự chữ và chia
            luân phiên vào 5 phần. Mỗi lần huấn luyện trên 4 phần, dự đoán phần
            còn lại. Bỏ phần nếu một trong hai mô hình không ước lượng được.
            Nhãn cảm xúc và điểm cùng được tạo theo quy tắc mẫu nên kết quả
            không đại diện cho khách sạn thật.
          </p>
        </section>
      )}
      {tab === 4 && (
        <section>
          <h2>Đối chiếu khuyến nghị với bằng chứng</h2>
          <p>
            Chọn dịch vụ để đọc các đánh giá tiêu cực trong cùng khách sạn và
            tháng, trên cả 3 nguồn.
          </p>
          {base.map((x, i) => (
            <button key={x.i} className="labCheck" onClick={() => open(x.i)}>
              #{i + 1} · {x.name}{" "}
              <span>
                {x.bad}/{x.n} lượt tiêu cực
              </span>
              <ArrowUpRight size={16} />
            </button>
          ))}
          <div className="labNote">
            <b>Chờ xác nhận độc lập</b>
            <p>
              Cần đối chiếu hệ số, nhóm thuộc tính và thứ hạng khi thay nhãn dự
              đoán bằng nhãn thủ công. Cần quản lý đánh giá mức phù hợp, khả thi
              và lý do đồng ý hoặc từ chối từng gợi ý.
            </p>
          </div>
        </section>
      )}
    </div>
  );
}
