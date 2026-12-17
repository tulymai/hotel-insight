"use client";
import { useEffect, useRef, useState } from "react";
import {
  ChevronRight,
  UserRound,
  KeyRound,
  LogOut,
  X,
  ArrowLeft,
  Check,
} from "lucide-react";
import { auth } from "../auth";
import type { Profile } from "./page";
import "./account.css";
function Avatar({ person }: { person: Profile }) {
  const [failed, F] = useState(false);
  const parts = person.name.split(/\s+/);
  const initials =
    parts.length === 1
      ? person.name.slice(0, 2)
      : parts[0][0] + parts.at(-1)[0];
  return (
    <i className="hiAvatar">
      {person.avatar && !failed ? (
        <img
          src={person.avatar}
          referrerPolicy="no-referrer"
          alt=""
          onError={() => F(true)}
        />
      ) : (
        initials.toUpperCase()
      )}
    </i>
  );
}
const role = (p: Profile) =>
  p.role === "admin" ? "Quản trị viên" : "Quản lý khách sạn";
export function AccountButton({
  person,
  open,
}: {
  person: Profile;
  open: () => void;
}) {
  return (
    <button
      className="hiAccount"
      aria-label="Tài khoản cá nhân"
      title={person.email}
      aria-haspopup="dialog"
      onClick={open}
    >
      <Avatar person={person} />
      <span>
        {person.name}
        <small>{role(person)}</small>
      </span>
      <ChevronRight size={16} />
    </button>
  );
}
export function AccountDialog({
  person,
  update,
  close,
  logout,
}: {
  person: Profile;
  update: (p: Profile) => void;
  close: () => void;
  logout: () => Promise<void>;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  const [tab, T] = useState(0),
    [busy, B] = useState(false),
    [error, E] = useState(""),
    [done, D] = useState("");
  useEffect(() => {
    const d = ref.current;
    d.showModal();
    return () => d.close();
  }, []);
  function go(i: number) {
    T(i);
    E("");
    D("");
  }
  async function save(form: HTMLFormElement) {
    const values = new FormData(form);
    const value = (key: string) => String(values.get(key) || "");
    B(true);
    E("");
    D("");
    try {
      if (tab === 1) {
        const name = value("name").trim();
        if (!name) return E("Hãy nhập tên hiển thị.");
        const { error } = await auth().updateUser({
          data: { display_name: name },
        });
        if (error) return E("Chưa lưu được tên. Vui lòng thử lại.");
        update({ ...person, name });
        go(0);
        D("Đã cập nhật tên hiển thị.");
      } else {
        const password = value("next"),
          current = value("current");
        if (password !== value("confirm"))
          return E("Hai mật khẩu mới chưa khớp.");
        if (password === current)
          return E("Mật khẩu mới trùng mật khẩu hiện tại.");
        const client = auth();
        const checked = await client.signInWithPassword({
          email: person.email,
          password: current,
        });
        if (checked.error || checked.data.user?.id !== person.id)
          return E("Không xác minh được mật khẩu hiện tại.");
        const { error } = await client.updateUser({
          password,
          current_password: current,
        });
        if (error)
          return E(
            "Không đổi được mật khẩu. Kiểm tra yêu cầu mật khẩu hoặc thử lại sau.",
          );
        form.reset();
        go(0);
        D("Đã đổi mật khẩu.");
      }
    } catch {
      E("Không kết nối được dịch vụ tài khoản.");
    } finally {
      B(false);
    }
  }
  return (
    <dialog
      className="hiDialog"
      aria-label="Tài khoản cá nhân"
      ref={ref}
      onCancel={(e) => {
        e.preventDefault();
        if (!busy) close();
      }}
      onClick={(e) => {
        if (e.target === ref.current && !busy) close();
      }}
    >
      <div>
        <div className="hiIdentity">
          <button
            className="hiClose"
            disabled={busy}
            aria-label="Đóng"
            onClick={close}
          >
            <X size={18} />
          </button>
          <Avatar person={person} />
          <h2>{person.name}</h2>
          {person.email}
          <small>{role(person)}　·　Colline Hotel</small>
        </div>
        <div className="hiOptions">
          {done && (
            <p role="status">
              <Check size={16} /> {done}
            </p>
          )}
          {!tab ? (
            <>
              <button onClick={() => go(1)}>
                <UserRound /> Hồ sơ cá nhân <ChevronRight />
              </button>
              <button onClick={() => go(2)}>
                <KeyRound />{" "}
                {person.emailLogin ? "Đổi mật khẩu" : "Bảo mật tài khoản"}{" "}
                <ChevronRight />
              </button>
              <button className="hiExit" onClick={logout}>
                <LogOut />
                Đăng xuất
              </button>
            </>
          ) : (
            <>
              <button className="hiBack" disabled={busy} onClick={() => go(0)}>
                <ArrowLeft /> Quay lại
              </button>
              {tab === 2 && !person.emailLogin ? (
                <p>
                  Bạn đăng nhập bằng Google. Hãy quản lý mật khẩu tại{" "}
                  <a
                    href="https://myaccount.google.com/security"
                    target="_blank"
                    rel="noreferrer"
                  >
                    Tài khoản Google
                  </a>
                  .
                </p>
              ) : (
                <form
                  method="post"
                  onSubmit={(e) => {
                    e.preventDefault();
                    if (!busy) save(e.currentTarget);
                  }}
                >
                  {tab === 1 ? (
                    <>
                      <label>
                        Tên hiển thị
                        <input
                          name="name"
                          maxLength={60}
                          required
                          defaultValue={person.name}
                        />
                      </label>
                      <p>Khách sạn · DL001 – Đà Lạt</p>
                      <p>Quản trị viên quản lý quyền truy cập.</p>
                    </>
                  ) : (
                    <>
                      <label>
                        Mật khẩu hiện tại
                        <input
                          name="current"
                          type="password"
                          autoComplete="current-password"
                          required
                        />
                      </label>
                      <label>
                        Mật khẩu mới
                        <input
                          name="next"
                          type="password"
                          minLength={8}
                          autoComplete="new-password"
                          required
                          placeholder="Ít nhất 8 ký tự"
                        />
                      </label>
                      <label>
                        Nhập lại mật khẩu mới
                        <input
                          name="confirm"
                          type="password"
                          required
                          autoComplete="new-password"
                        />
                      </label>
                    </>
                  )}
                  {error && <p role="alert">{error}</p>}
                  <button disabled={busy} className="hiSave">
                    {busy
                      ? "Đang lưu…"
                      : tab === 1
                        ? "Lưu thay đổi"
                        : "Đổi mật khẩu"}
                  </button>
                </form>
              )}
            </>
          )}
        </div>
      </div>
    </dialog>
  );
}
