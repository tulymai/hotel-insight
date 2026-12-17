"use client";
import { useState } from "react";
import {
  Database,
  FileSpreadsheet,
  ShieldCheck,
  UploadCloud,
} from "lucide-react";
import {
  fields,
  kinds,
  readCSV,
  validate,
  type Kind,
  type Dataset,
  type Table,
} from "../data/importer";
import "./manager.css";
import type { LibraryState } from "./useCatalog";
import { Trash2, CheckCircle2 } from "lucide-react";
export default function Manager({
  library,
  mock,
}: {
  library: LibraryState;
  mock: () => void;
}) {
  const { current, entries, temp, run } = library;
  const [name, N] = useState(""),
    [deleting, D] = useState("");
  const duplicate = entries.some(
    (e) =>
      e.name.toLocaleLowerCase("vi") === name.trim().toLocaleLowerCase("vi"),
  );
  const [files, set] = useState<Partial<Record<Kind, Table>>>({}),
    [error, fail] = useState(""),
    [preview, P] = useState<Dataset | null>(null),
    [busy, B] = useState(false);
  async function accept(input: File[], slot?: Kind) {
    if (busy || !input.length) return;
    B(true);
    fail("");
    P(null);
    const next = { ...files };
    try {
      if (slot && input.length !== 1) throw Error("Chọn một tệp cho mỗi ô.");
      for (const f of input) {
        const k =
          slot ?? kinds.find((x) => f.name.toLowerCase() === x + ".csv");
        if (!k)
          throw Error("Tên tệp chưa khớp. Chọn từng tệp ở đúng ô bên dưới.");
        delete next[k];
        if (f.size > 5 * 1024 * 1024) throw Error("Mỗi tệp tối đa 5 MB.");
        const text = new TextDecoder("utf-8", { fatal: true }).decode(
          await f.arrayBuffer(),
        );
        next[k] = readCSV(k, text);
      }
    } catch (e) {
      fail((e as Error).message);
    } finally {
      set(next);
      B(false);
    }
  }
  return (
    <div className="dm">
      <section className="dmHero">
        <Database />
        <div>
          <h2>Quản lý dữ liệu</h2>
          {temp
            ? "Đang dùng CSV tạm trong tab"
            : current
              ? "Đang dùng · " + current.entry.name
              : "Đang dùng dữ liệu mô phỏng"}
        </div>
        {(temp || current) && (
          <button disabled={library.busy} onClick={mock}>
            Dùng dữ liệu mẫu
          </button>
        )}
      </section>
      <section className="vault">
        <h2>
          Bộ dữ liệu đã lưu <span>{entries.length}</span>
        </h2>
        <p>
          Lưu trên trình duyệt này, theo địa chỉ website. Không đồng bộ giữa máy
          hoặc giữa localhost và Vercel.
        </p>
        {!entries.length && (
          <div className="vaultBlank">
            Chưa lưu bộ dữ liệu nào. Chọn ba tệp bên dưới để bắt đầu.
          </div>
        )}
        {entries.map((e) => {
          const selected = !temp && current?.entry.id === e.id;
          return (
            <div className="vaultRow" key={e.id} data-selected={selected}>
              <Database size={19} />
              <div>
                <b>{e.name}</b>
                <small>
                  {e.hotels} khách sạn · {e.reviews} đánh giá · {e.mentions}{" "}
                  lượt đề cập
                </small>
                <small>
                  Nhập lúc {new Date(e.created).toLocaleString("vi-VN")}
                </small>
              </div>
              {selected ? (
                <strong>
                  <CheckCircle2 size={15} /> Đang dùng
                </strong>
              ) : (
                <button
                  disabled={library.busy}
                  onClick={() => run({ type: "use", id: e.id })}
                >
                  Sử dụng
                </button>
              )}
              <button
                className="remove"
                disabled={library.busy}
                aria-label={"Xóa " + e.name}
                onClick={() => D(e.id)}
              >
                <Trash2 size={16} />
              </button>
              {deleting === e.id && (
                <div className="confirm">
                  Xóa vĩnh viễn “{e.name}” khỏi trình duyệt?{" "}
                  {selected && "Dashboard sẽ về dữ liệu mẫu."}
                  <button onClick={() => D("")}>Hủy</button>
                  <button
                    disabled={library.busy}
                    className="remove"
                    onClick={async () => {
                      await run({ type: "delete", id: e.id });
                      D("");
                    }}
                  >
                    Xác nhận xóa
                  </button>
                </div>
              )}
            </div>
          );
        })}
      </section>
      <section>
        <h2>1 · Chọn ba tệp CSV</h2>
        <p>
          Dùng UTF-8, tối đa 5 MB mỗi tệp. Dữ liệu nhập không gửi lên máy chủ.
          Chỉ sử dụng tệp đã ẩn danh.
        </p>
        <label
          className="dmDrop"
          onDragOver={(e) => e.preventDefault()}
          onDrop={(e) => {
            e.preventDefault();
            accept(Array.from(e.dataTransfer.files));
          }}
        >
          <UploadCloud />
          Kéo ba tệp đúng tên vào đây hoặc bấm để chọn
          <input
            type="file"
            multiple
            disabled={busy}
            accept=".csv"
            onChange={(e) => {
              accept(Array.from(e.target.files || []));
              e.target.value = "";
            }}
          />
        </label>
        <div className="dmFiles">
          {kinds.map((k, i) => {
            const t = files[k];
            return (
              <div key={k}>
                <FileSpreadsheet size={19} />
                <b>{k}.csv</b>
                <small>
                  {t
                    ? t.rows.length + " bản ghi"
                    : [
                        "Danh sách khách sạn",
                        "Đánh giá gốc và chuẩn hóa",
                        "Khía cạnh và cảm xúc",
                      ][i]}
                </small>
                <label className="dmPick">
                  {t ? "Thay tệp" : "Chọn tệp"}
                  <input
                    type="file"
                    disabled={busy}
                    aria-label={k}
                    accept=".csv"
                    onChange={(e) => {
                      accept(Array.from(e.target.files || []), k);
                      e.target.value = "";
                    }}
                  />
                </label>
                {t && (
                  <details open={Object.values(t.mapping).includes("")}>
                    <summary>Ánh xạ cột</summary>
                    {fields[k].split(" ").map((field) => (
                      <label key={field}>
                        {field}
                        <select
                          aria-label={k + "." + field}
                          value={t.mapping[field]}
                          onChange={(e) => {
                            set({
                              ...files,
                              [k]: {
                                ...t,
                                mapping: {
                                  ...t.mapping,
                                  [field]: e.target.value,
                                },
                              },
                            });
                            P(null);
                            fail("");
                          }}
                        >
                          <option value="">Chọn cột</option>
                          {t.headers.map((h) => (
                            <option key={h}>{h}</option>
                          ))}
                        </select>
                      </label>
                    ))}
                  </details>
                )}
              </div>
            );
          })}
        </div>
        <button
          className="dmBtn"
          disabled={busy}
          onClick={() => {
            try {
              P(validate(files));
              fail("");
            } catch (e) {
              P(null);
              fail((e as Error).message);
            }
          }}
        >
          <ShieldCheck size={17} />
          {busy ? "Đang đọc…" : "Kiểm tra dữ liệu"}
        </button>
        {error && <p role="alert">{error}</p>}
      </section>
      <section>
        <h2>2 · Xem trước và áp dụng</h2>
        {!preview ? (
          <p>
            Kiểm tra đủ ba tệp để xem dữ liệu đã liên kết. Dashboard giữ nguyên
            cho đến khi bạn áp dụng.
          </p>
        ) : (
          <>
            <p role="status">
              {preview.names.length} khách sạn · {preview.reviews.length} đánh
              giá · {preview.mentions} lượt đề cập · {preview.missing} đánh giá
              chưa có ABSA
            </p>
            <div className="dmScroll">
              <table>
                <thead>
                  <tr>
                    <th>Mã</th>
                    <th>Khách sạn</th>
                    <th>Văn bản gốc</th>
                    <th>Sau chuẩn hóa</th>
                    <th>Số nhãn</th>
                  </tr>
                </thead>
                <tbody>
                  {preview.reviews.slice(0, 5).map((r) => (
                    <tr key={r.id}>
                      <td>{r.id}</td>
                      <td>{preview.names[r.hotel]}</td>
                      <td>{r.text}</td>
                      <td>{r.normalized}</td>
                      <td>{r.mentions.length}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <div className="vaultSave">
              <label>
                Tên bộ dữ liệu
                <input
                  type="text"
                  placeholder="Ví dụ: An Nhiên tháng 11"
                  value={name}
                  onChange={(e) => N(e.target.value)}
                  maxLength={80}
                />
              </label>
              {duplicate && (
                <p role="alert">
                  Tên này đã có. Hãy đặt tên khác để giữ cả hai phiên bản.
                </p>
              )}
              <div>
                <button
                  className="dmBtn"
                  disabled={library.busy || !name.trim() || duplicate}
                  onClick={() =>
                    run({ type: "save", name: name.trim(), data: preview })
                  }
                >
                  Lưu và áp dụng →
                </button>
                <button
                  disabled={library.busy}
                  onClick={() => library.temporary(preview)}
                >
                  Dùng tạm trong tab
                </button>
              </div>
              <small>
                Dùng tạm không lưu CSV. Khi tải lại, bộ đã lưu trước đó hoặc dữ
                liệu mẫu sẽ được mở.
              </small>
            </div>
          </>
        )}
      </section>
      <section>
        <h2>3 · Phạm vi kết quả</h2>
        <p>
          ABSA ·{" "}
          {preview || current || temp ? "Đã nhận nhãn từ CSV" : "Chờ tệp"}
        </p>
        <p>
          PRCA và ưu tiên · Tính thử tại trình duyệt khi đủ dữ liệu. Chưa nhập
          hệ số hoặc thứ hạng của partner.
        </p>
        <p>
          Thực nghiệm · Chưa nhận nhãn thủ công và kết quả chính thức. Các phép
          thử tại đây chỉ để tham khảo.
        </p>
      </section>
    </div>
  );
}
