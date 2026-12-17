"use client";
import { useEffect, useRef, useState } from "react";
import { ArrowRight, ChevronRight, X } from "lucide-react";
import type { loadColline } from "../../data/colline";
import "./issues.css";

const platforms: Record<string, string> = {
  booking: "Booking.com", google_maps: "Google Maps", agoda: "Agoda"
};

export default function Issues({ group, rows, close, showAll }: {
  group: string;
  rows: ReturnType<typeof loadColline>["issues"];
  close: () => void;
  showAll: () => void;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const body = useRef<HTMLDivElement>(null);
  const [rank, select] = useState("");
  const item = rows.find(x => x.issue_rank === rank);
  useEffect(() => {
    const el = dialog.current!;
    const overflow = document.documentElement.style.overflow;
    document.documentElement.style.overflow = "hidden";
    el.showModal();
    return () => {
      document.documentElement.style.overflow = overflow;
      el.close();
    };
  }, []);
  useEffect(() => { if (body.current) body.current.scrollTop = 0; }, [rank]);
  return (
    <dialog ref={dialog} className="hiIssues" aria-labelledby="hiGroup" onCancel={close}
      onClick={e => { if (e.target === dialog.current) close(); }}>
      <div className="hiFrame" data-detail={!!item}>
        <div className="hiHead">
          <div><small>Colline Hotel　/　Ưu tiên cải thiện</small><h2 id="hiGroup">{group}</h2></div>
          <button aria-label="Đóng" onClick={close}><X size={21} aria-hidden /></button>
        </div>
        <div className="hiBody" ref={body}>
          <div className="hiList">
            <h3>Top 3 vấn đề cần cải thiện</h3>
            <p>Chọn một vấn đề để xem bình luận và đề xuất.</p>
            {rows.map(x => (
              <button className="hiChoice" key={x.issue_rank} aria-pressed={rank===x.issue_rank}
                onClick={() => select(x.issue_rank)}>
                <span className="hiRank">0{x.issue_rank}</span>
                <span className="hiName"><strong>{x.aspect}</strong>
                  <span>{x.negative_count}/{x.total_reviews} phản hồi tiêu cực</span>
                </span>
                <b>{(+x.negative_rate).toLocaleString("vi-VN",{style:"percent",maximumFractionDigits:1})}</b>
                <ChevronRight size={18} aria-hidden />
              </button>
            ))}
            <p className="hiNote">Xếp theo số phản hồi tiêu cực. Một đánh giá có thể đề cập nhiều vấn đề.</p>
          </div>
          {item && <div className="hiDetails" aria-live="polite">
            <h3>{item.aspect}</h3>
            <p>{item.evidence.length} trích đoạn minh chứng</p>
            {item.evidence.map(y => (
              <blockquote key={y.review_id}>
                <small><b>{platforms[y.platform] || y.platform}</b>　·　{y.review_id}</small>
                <div>{y.evidence_text}</div>
              </blockquote>
            ))}
            <div className="hiAction">
              <strong>Hành động đề xuất</strong>
              <p>{item.action}</p>
              <div><b>Phụ trách</b><span>{item.department}</span></div>
              <div><b>KPI</b><span>{item.kpi}</span></div>
            </div>
          </div>}
        </div>
        <div className="hiFoot"><button className="hiAll" onClick={showAll}>
          Xem đánh giá tiêu cực của cả nhóm <ArrowRight size={16} aria-hidden />
        </button></div>
      </div>
    </dialog>
  );
}
