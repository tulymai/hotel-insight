"use client";
import { useEffect, useState, useRef } from "react";
import { Clock3, Check, RefreshCw, LogOut, Mail, Hotel } from "lucide-react";
import "./pending.css";
type Props = {
  email: string;
  check: () => Promise<void>;
  busy: boolean;
  error: string;
  logout: () => Promise<void>;
};
export default function Pending({ email, check, busy, error, logout }: Props) {
  const [leaving, leave] = useState(false);
  const [count, tick] = useState(15);
  const lock = useRef(false);
  async function poll() {
    if (lock.current || busy || leaving) return;
    lock.current = true;
    try {
      await check();
    } finally {
      tick(15);
      lock.current = false;
    }
  }
  useEffect(() => {
    if (busy || leaving) return;
    let timer: number;
    function schedule() {
      window.clearInterval(timer);
      if (document.hidden) return;
      const end = Date.now() + 15000;
      tick(15);
      timer = window.setInterval(() => {
        if (document.hidden) return;
        const remaining = Math.max(0, Math.ceil((end - Date.now()) / 1000));
        tick(remaining);
        if (!remaining) {
          window.clearInterval(timer);
          void poll();
        }
      }, 1000);
    }
    function resume() {
      if (document.hidden) window.clearInterval(timer);
      else {
        schedule();
        void poll();
      }
    }
    schedule();
    document.addEventListener("visibilitychange", resume);
    window.addEventListener("online", resume);
    return () => {
      window.clearInterval(timer);
      document.removeEventListener("visibilitychange", resume);
      window.removeEventListener("online", resume);
    };
  }, [busy, leaving, check]);
  return (
    <div className="approval">
      <div className="approvalCard">
        <div className="approvalArt">
          <div className="approvalBrand">
            <b>H</b>HotelInsight
          </div>
          <div>
            <div className="goldLine" />
            Colline Hotel<small>ĐÀ LẠT　 /　 DL001</small>
          </div>
        </div>
        <div className="approvalInfo">
          <div className="waitingIcon">
            <Clock3 size={28} />
          </div>
          <h1>Đang chờ cấp quyền</h1>
          <p>
            Bạn đã đăng nhập thành công. Quản trị viên cần cấp quyền để bạn xem
            dữ liệu của Colline Hotel.
          </p>
          <div className="approvalEmail">
            <Mail size={18} />
            <b>{email}</b>
          </div>
          <ol>
            <li>
              <i>
                <Check size={15} />
              </i>
              Đã xác minh email
            </li>
            <li aria-current="step">
              <i>
                <Clock3 size={15} />
              </i>
              Chờ quản trị viên duyệt
            </li>
            <li>
              <i>
                <Hotel size={15} />
              </i>
              Tự động mở trang Tổng quan sau khi được duyệt
            </li>
          </ol>
          {error && <p role="alert">Chưa kiểm tra được quyền. {error}</p>}
          <div className="checkTime">
            {busy
              ? "Đang kiểm tra quyền…"
              : "Kiểm tra lại sau " + count + " giây"}
          </div>
          <div className="approvalActions">
            <button disabled={busy || leaving} onClick={poll}>
              <RefreshCw size={16} />
              Kiểm tra ngay
            </button>
            <button
              disabled={leaving}
              onClick={() => {
                leave(true);
                void logout();
              }}
            >
              <LogOut size={16} />
              Đăng xuất
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
