"use client";
import { useEffect, useState } from "react";
import { Mail, LockKeyhole, Eye, EyeOff, ArrowRight } from "lucide-react";
import { auth } from "../auth";
import "./login.css";
const titles = {
  login: "Đăng nhập",
  signup: "Tạo tài khoản",
  forgot: "Quên mật khẩu",
  reset: "Mật khẩu mới",
};
type Mode = keyof typeof titles;
export default function Login() {
  const [mode, set] = useState<Mode>("login"),
    [msg, M] = useState(""),
    [busy, B] = useState(false),
    [visible, V] = useState(false);
  function change(m: Mode) {
    set(m);
    M("");
    V(false);
  }
  useEffect(() => {
    let active = true;
    const u = new URL(location.href);
    const reset = u.searchParams.has("reset");
    if (reset) set("reset");
    if (u.searchParams.has("error") || location.hash.includes("error=")) {
      M("Liên kết đã hết hạn hoặc đăng nhập bị hủy.");
      return;
    }
    try {
      auth()
        .getSession()
        .then(({ data, error }) => {
          if (!active) return;
          if (data.session && !reset) location.replace("/colline");
          else if (
            error ||
            (!data.session && (reset || u.searchParams.has("code")))
          )
            M(
              "Liên kết không hợp lệ. Hãy mở email trên cùng trình duyệt đã yêu cầu.",
            );
        });
    } catch (e) {
      M(e.message);
    }
    return () => {
      active = false;
    };
  }, []);
  async function run(form?: HTMLFormElement) {
    B(true);
    M("");
    try {
      const client = auth(),
        redirectTo = location.origin + "/login";
      if (!form) {
        const { error } = await client.signInWithOAuth({
          provider: "google",
          options: { redirectTo },
        });
        if (error) throw error;
        return;
      }
      const values = new FormData(form),
        email = String(values.get("email")).trim(),
        password = String(values.get("password"));
      if (mode === "forgot") {
        const { error } = await client.resetPasswordForEmail(email, {
          redirectTo: redirectTo + "?reset=1",
        });
        if (error) throw error;
        M(
          "Nếu tài khoản hợp lệ, hãy mở email đặt lại mật khẩu trên trình duyệt này.",
        );
        return;
      }
      if (mode === "reset") {
        const { error } = await client.updateUser({ password });
        if (error) throw error;
        location.replace("/colline");
        return;
      }
      const { data, error } =
        mode === "signup"
          ? await client.signUp({
              email,
              password,
              options: { emailRedirectTo: redirectTo },
            })
          : await client.signInWithPassword({ email, password });
      if (error) throw error;
      if (data.session) location.replace("/colline");
      else
        M(
          "Kiểm tra email để xác nhận trên trình duyệt này. Admin sẽ cấp quyền sau khi xác minh.",
        );
    } catch (e) {
      M(
        e.code === "invalid_credentials"
          ? "Email hoặc mật khẩu chưa đúng."
          : e.code === "email_not_confirmed"
            ? "Vui lòng xác nhận email trước khi đăng nhập."
            : e.code === "over_email_send_rate_limit"
              ? "Bạn vừa yêu cầu gửi email. Vui lòng thử lại sau."
              : e.message || "Vui lòng thử lại.",
      );
    } finally {
      B(false);
    }
  }
  const login = mode === "login",
    access = login || mode === "signup";
  return (
    <div className="hiLogin">
      <div className="lux">
        <div>
          Thấu hiểu khách hàng.
          <br />
          Nâng tầm dịch vụ.
        </div>
      </div>
      <div className="entry">
        <div>
          <div className="word">
            <b>H</b>HotelInsight
          </div>
          <h1>{titles[mode]}</h1>
          <p>
            {login
              ? "Chào mừng bạn trở lại HotelInsight."
              : mode === "signup"
                ? "Tài khoản mới cần quản trị viên cấp quyền."
                : mode === "forgot"
                  ? "Nhập email để nhận liên kết đặt lại mật khẩu."
                  : "Chọn mật khẩu có ít nhất 8 ký tự."}
          </p>
          <form
            key={mode}
            method="post"
            onSubmit={(ev) => {
              ev.preventDefault();
              run(ev.currentTarget);
            }}
          >
            {mode !== "reset" && (
              <label>
                Email
                <div>
                  <Mail />
                  <input
                    name="email"
                    type="email"
                    placeholder="email@khachsan.vn"
                    autoComplete="email"
                    required
                  />
                </div>
              </label>
            )}
            {mode !== "forgot" && (
              <label>
                Mật khẩu
                <div>
                  <LockKeyhole />
                  <input
                    type={visible ? "text" : "password"}
                    name="password"
                    minLength={login ? 1 : 8}
                    required
                    autoComplete={login ? "current-password" : "new-password"}
                    placeholder={login ? "••••••••" : "Ít nhất 8 ký tự"}
                  />
                  <button
                    type="button"
                    aria-label={visible ? "Ẩn mật khẩu" : "Hiện mật khẩu"}
                    onClick={() => V(!visible)}
                  >
                    {visible ? <EyeOff /> : <Eye />}
                  </button>
                </div>
              </label>
            )}
            {login && (
              <button
                className="forgot"
                type="button"
                onClick={() => change("forgot")}
              >
                Quên mật khẩu?
              </button>
            )}
            {msg && <p role="status">{msg}</p>}
            <button className="enter" disabled={busy}>
              {busy ? "Đang xử lý…" : titles[mode]} <ArrowRight size={19} />
            </button>
          </form>
          {access && (
            <>
              <div className="or">hoặc</div>
              <button disabled={busy} className="google" onClick={() => run()}>
                <b>G</b> Tiếp tục với Google
              </button>
            </>
          )}
          <div className="switch">
            {login && "Chưa có tài khoản? "}
            <button
              disabled={busy}
              onClick={() => {
                if (mode === "reset") {
                  location.replace("/login");
                  return;
                }
                change(login ? "signup" : "login");
              }}
            >
              {login ? "Tạo tài khoản" : "Quay lại đăng nhập"}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
