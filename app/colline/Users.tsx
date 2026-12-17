"use client";
import { useState, useEffect, useRef } from "react";
import {
  UsersRound,
  ShieldCheck,
  BriefcaseBusiness,
  Clock3,
  Search,
  RefreshCw,
  ChevronLeft,
  ChevronRight,
  LockKeyhole,
  X,
} from "lucide-react";
import { call } from "../auth";
import "./users.css";
const titles = {
  all: "Tất cả",
  pending: "Chờ duyệt",
  manager: "Quản lý khách sạn",
  admin: "Quản trị viên",
};
type Role = Exclude<keyof typeof titles, "all">;
type User = {
  id: string;
  email: string;
  role: Role;
  name: string;
  created_at: string;
  last_sign_in_at: string | null;
};
const icons = {
  all: UsersRound,
  pending: Clock3,
  manager: BriefcaseBusiness,
  admin: ShieldCheck,
};
const fold = (v: string) =>
  v.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase().replaceAll("đ", "d");
const date = (v: string | null) =>
  v
    ? new Date(v).toLocaleDateString("vi-VN", {
        timeZone: "Asia/Ho_Chi_Minh",
        day: "2-digit",
        month: "2-digit",
        year: "numeric",
      })
    : "Chưa đăng nhập";
const size = 8;
export default function Users({ me }: { me: string }) {
  const [users, setUsers] = useState<User[]>([]),
    [filter, setFilter] = useState<keyof typeof titles>("all"),
    [query, setQuery] = useState(""),
    [page, setPage] = useState(0),
    [busy, setBusy] = useState(true),
    [notice, setNotice] = useState(""),
    [error, setError] = useState(""),
    [editing, edit] = useState<User | null>(null),
    [role, setRole] = useState<Role>("manager");
  const dialog = useRef<HTMLDialogElement>(null);
  async function refresh() {
    setBusy(true);
    setError("");
    setNotice("");
    try {
      const data = await call("users");
      setUsers(data.users);
      setPage(0);
    } catch (e) {
      setError(e.message);
      setUsers([]);
    } finally {
      setBusy(false);
    }
  }
  useEffect(() => {
    refresh();
  }, []);
  function choose(f: keyof typeof titles) {
    setFilter(f);
    setPage(0);
  }
  const search = fold(query.trim());
  const matches = users.filter(
    (u) =>
      (filter === "all" || filter === u.role) &&
      fold(u.name + " " + u.email).includes(search),
  );
  const total = Math.max(1, Math.ceil(matches.length / size)),
    index = Math.min(page, total - 1);
  function start(u: User) {
    setError("");
    setNotice("");
    edit(u);
    setRole(u.role === "pending" ? "manager" : u.role);
    dialog.current?.showModal();
  }
  async function save() {
    if (!editing || busy || editing.role === role) return;
    setBusy(true);
    setError("");
    try {
      await call("change", { id: editing.id, previous: editing.role, role });
      setUsers((old) =>
        old.map((u) => (u.id === editing.id ? { ...u, role } : u)),
      );
      setNotice(editing.email + " · " + titles[role]);
    } catch (e) {
      setError(e.message);
    } finally {
      setBusy(false);
      dialog.current?.close();
      edit(null);
    }
  }
  return (
    <div className="members">
      <div className="mStats">
        {(Object.keys(titles) as (keyof typeof titles)[]).map((f) => {
          const Icon = icons[f];
          return (
            <button
              key={f}
              className={f}
              aria-pressed={filter === f}
              onClick={() => choose(f)}
            >
              <i>
                <Icon size={21} />
              </i>
              <div>
                {f === "all" ? "Tổng tài khoản" : titles[f]}
                <strong>
                  {busy && !users.length
                    ? "…"
                    : users.filter((u) => f === "all" || u.role === f).length}
                </strong>
              </div>
            </button>
          );
        })}
      </div>
      <section>
        <div className="mTools">
          <div>
            <h2>Tài khoản đã xác minh</h2>
            <small>Quyền truy cập Colline Hotel · DL001</small>
          </div>
          <div className="mFind">
            <Search size={18} />
            <input
              type="search"
              value={query}
              aria-label="Tìm tên hoặc email"
              placeholder="Tìm tên hoặc email"
              onChange={(e) => {
                setQuery(e.target.value);
                setPage(0);
              }}
            />
          </div>
          <button disabled={busy} onClick={refresh}>
            <RefreshCw size={16} /> Làm mới
          </button>
        </div>
        {notice && <p role="status">Đã cập nhật quyền cho {notice}</p>}
        {error && <p role="alert">{error}</p>}
        <table>
          <thead>
            <tr>
              <th>Tài khoản</th>
              <th>Quyền truy cập</th>
              <th>Ngày tạo</th>
              <th>Đăng nhập gần nhất</th>
              <th>Thao tác</th>
            </tr>
          </thead>
          <tbody>
            {matches.slice(index * size, index * size + size).map((u) => (
              <tr key={u.id}>
                <td>
                  <div className="mPerson">
                    <i>{u.name.slice(0, 2).toUpperCase()}</i>
                    <div>
                      <b>{u.name}</b>
                      <small>{u.email}</small>
                    </div>
                  </div>
                </td>
                <td>
                  <span className={"mBadge " + u.role}>{titles[u.role]}</span>
                </td>
                <td data-label="Ngày tạo">{date(u.created_at)}</td>
                <td data-label="Đăng nhập gần nhất">
                  {date(u.last_sign_in_at)}
                </td>
                <td>
                  {u.id === me ? (
                    <small title="Bạn không thể tự đổi quyền">
                      <LockKeyhole size={14} /> Bạn
                    </small>
                  ) : (
                    <button
                      disabled={busy}
                      className={u.role === "pending" ? "mApprove" : ""}
                      onClick={() => start(u)}
                    >
                      {u.role === "pending" ? "Duyệt" : "Đổi quyền"}
                    </button>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {!matches.length && (
          <p>
            {busy ? "Đang tải…" : "Không có tài khoản phù hợp."}{" "}
            {!busy && (
              <button
                onClick={() => {
                  choose("all");
                  setQuery("");
                }}
              >
                Đặt lại bộ lọc
              </button>
            )}
          </p>
        )}
        <div className="mBottom">
          {matches.length} tài khoản · Trang {index + 1}/{total}
          <button
            aria-label="Trang trước"
            disabled={!index}
            onClick={() => setPage(index - 1)}
          >
            <ChevronLeft size={16} />
          </button>
          <button
            aria-label="Trang sau"
            disabled={index + 1 >= total}
            onClick={() => setPage(index + 1)}
          >
            <ChevronRight size={16} />
          </button>
        </div>
      </section>
      <dialog
        ref={dialog}
        aria-label="Cấp quyền truy cập"
        onCancel={(e) => {
          if (busy) e.preventDefault();
        }}
      >
        {editing && (
          <>
            <button
              className="mClose"
              aria-label="Đóng"
              disabled={busy}
              onClick={() => dialog.current.close()}
            >
              <X size={18} />
            </button>
            <h2>
              {editing.role === "pending"
                ? "Duyệt tài khoản"
                : "Đổi quyền truy cập"}
            </h2>
            <b>{editing.email}</b>
            <p>Hiện tại · {titles[editing.role]}</p>
            <select
              aria-label="Vai trò mới"
              value={role}
              disabled={busy}
              onChange={(e) => setRole(e.target.value as Role)}
            >
              <option value="manager">Quản lý khách sạn</option>
              <option value="admin">Quản trị viên</option>
              <option value="pending">Thu hồi quyền · Chờ duyệt</option>
            </select>
            <p>
              {role === "admin"
                ? "Có thể cấp quyền cho người khác, xem thực nghiệm và nhập dữ liệu."
                : role === "manager"
                  ? "Được xem 6 màn hình nghiệp vụ của Colline."
                  : "Từ lần gọi API tiếp theo, tài khoản sẽ không thể tải dữ liệu. Nội dung đã mở có thể vẫn hiển thị."}
            </p>
            <button
              className="mApprove"
              disabled={busy || role === editing.role}
              onClick={save}
            >
              {busy ? "Đang lưu…" : "Xác nhận thay đổi"}
            </button>
          </>
        )}
      </dialog>
    </div>
  );
}
