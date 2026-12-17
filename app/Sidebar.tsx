"use client";
import { Fragment, useState } from "react";
import {
  PanelLeft,
  LayoutGrid,
  MessageCircleMore,
  Layers,
  ChartColumn,
  Scale,
  Target,
  FlaskConical,
  Database,
  UsersRound,
  GitBranch,
} from "lucide-react";
export const pages = [
  "Tổng quan",
  "Đánh giá",
  "Khía cạnh dịch vụ",
  "So sánh nền tảng",
  "Tác động phi đối xứng",
  "Ưu tiên cải thiện",
  "Thực nghiệm",
  "Quản lý dữ liệu",
  "Quản lý tài khoản",
  "Phân tích kịch bản",
];
const icons = [
  LayoutGrid,
  MessageCircleMore,
  Layers,
  ChartColumn,
  Scale,
  Target,
  FlaskConical,
  Database,
  UsersRound,
  GitBranch,
];
export default function Sidebar({
  p,
  nav,
  account,
  accountButton,
}: {
  accountButton?: React.ReactNode;
  account?: { role: string; email: string };
  p: number;
  nav: (i: number) => void;
}) {
  const [mini, toggle] = useState(false);
  return (
    <aside className={mini ? "mini" : ""}>
      <strong>
        <em>H</em> <span>HotelInsight</span>
      </strong>
      <button
        className="toggle"
        aria-label={mini ? "Mở rộng menu" : "Thu gọn menu"}
        onClick={() => toggle(!mini)}
      >
        <PanelLeft size={18} />
      </button>
      {[0,1,2,3,4,5,9,6,7,8].map(i => {
        const Icon = icons[i];
        return (i === 8 && account?.role !== "admin") ||
        (account?.role === "manager" && i >= 6 && i !== 9) ? null : (
          <Fragment key={i}>
            {(i === 1 || i === 5 || i === 7) && (
              <label>
                {i === 7 ? "HỆ THỐNG" : i === 1 ? "PHÂN TÍCH" : "QUYẾT ĐỊNH"}
              </label>
            )}
            <button
              title={pages[i]}
              aria-label={pages[i]}
              aria-current={i === p ? "page" : undefined}
              onClick={(e) => {
                nav(i);
                e.currentTarget.scrollIntoView({
                  block: "nearest",
                  inline: "nearest",
                });
              }}
            >
              <Icon size={19} />
              <span>{pages[i]}</span>
            </button>
          </Fragment>
        );
      })}
      {accountButton || (
        <footer>
          <b>{account ? account.email.slice(0, 2).toUpperCase() : "MA"}</b>
          <span>
            {account?.email || "Mai Anh"}
            <small>
              {account?.role === "admin"
                ? "Quản trị viên"
                : "Quản lý khách sạn"}
            </small>
          </span>
        </footer>
      )}
    </aside>
  );
}
