"use client";
import { useEffect, useRef, useState } from "react";
import { ArrowRight, X } from "lucide-react";
import type { loadColline } from "../../data/colline";
import "./issues.css";

const short: Record<string,string> = {
 "Dọn phòng / vệ sinh":"Dọn phòng", "Nhà vệ sinh / phòng tắm":"Nhà vệ sinh","Trang thiết bị phòng":"Thiết bị",
 "Cách âm / tiếng ồn":"Cách âm","Đặt phòng / thanh toán":"Đặt phòng","Thang máy / lối tiếp cận":"Lối tiếp cận",
 "Bãi đỗ xe / giữ xe":"Bãi xe","Hội nghị / sự kiện":"Hội nghị","An ninh / an toàn":"An ninh",
 "Spa / chăm sóc sức khỏe":"Spa","Wi-Fi / Internet":"Wi-Fi"
};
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
  const [byRate, setByRate] = useState(true);
  const sorted = [...rows].sort((a,b) =>
    (byRate ? +b.negative_rate - +a.negative_rate : 0) ||
    +a.issue_rank - +b.issue_rank);
  const item = rows.find(x => x.issue_rank === rank) ?? sorted[0];
  const maxCount = Math.max(1, ...rows.map(x => +x.negative_count));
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
  useEffect(() => { if (body.current) body.current.scrollTop = 0; }, [rank, byRate]);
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
            <h3>Phản hồi tiêu cực theo khía cạnh</h3>
            <div className="hiSort" role="group" aria-label="Xếp theo phản hồi tiêu cực">
              {[true,false].map(rate => <button key={String(rate)} aria-pressed={byRate===rate}
                onClick={() => { if(rate!==byRate){ setByRate(rate); select(""); } }}>
                {rate ? "Theo tỷ lệ" : "Theo số lượng"}
              </button>)}
            </div>
            <p>{byRate ? "Tỷ lệ tiêu cực trên tổng đánh giá từng khía cạnh" : "Số đánh giá tiêu cực"} · {rows.length} khía cạnh</p>
            <div className="hiScroll">
              <div className="hiPlot" style={{minWidth:sorted.length*69}}>
                <div className="hiAxis" aria-hidden>{[4,3,2,1,0].map(k=><span key={k}>{byRate?k*25+"%":k*Math.ceil(maxCount/4)}</span>)}</div>
                {sorted.map(x=>{
                  const pct=(+x.negative_rate).toLocaleString("vi-VN",{style:"percent",maximumFractionDigits:1});
                  const h=100*(byRate? +x.negative_rate : +x.negative_count/(4*Math.ceil(maxCount/4)));
                  return <button key={x.issue_rank} className="hiColumn" aria-pressed={item?.issue_rank===x.issue_rank}
                    title={x.aspect} aria-label={x.aspect+" · "+x.negative_count+"/"+x.total_reviews+" tiêu cực · "+pct}
                    onClick={()=>select(x.issue_rank)}>
                    <span className="hiBar" style={{height:h+"%"}}><b>{byRate?pct:x.negative_count}</b></span>
                    <span className="hiCaption">{short[x.aspect]||x.aspect}<small>{x.negative_count}/{x.total_reviews}</small></span>
                  </button>
                })}
              </div>
            </div>
            <p className="hiNote">Chọn cột để xem chi tiết. Số dưới tên là lượt tiêu cực / tổng lượt đánh giá. {rows.length===3 && "Bản này hiển thị 3 khía cạnh đã xuất."}</p>
          </div>
          {item && <div className="hiDetails" aria-live="polite">
            <h3>{item.aspect}</h3>
            <p>{item.negative_count}/{item.total_reviews} đánh giá tiêu cực · {(+item.negative_rate).toLocaleString("vi-VN",{style:"percent",maximumFractionDigits:1})}</p>
            {+item.total_reviews<10 && <p>Ít hơn 10 đánh giá, cần thận trọng khi so sánh tỷ lệ.</p>}
            {!item.evidence.length && <p>Chưa có trích đoạn tiêu cực.</p>}
            {item.evidence.map(y => (
              <blockquote key={y.review_id}>
                <small><b>{platforms[y.platform] || y.platform}</b>　·　{y.review_id}</small>
                <div>{y.evidence_text}</div>
              </blockquote>
            ))}
            {item.action && <div className="hiAction">
              <strong>Hành động đề xuất</strong>
              <p>{item.action}</p>
              <div><b>Phụ trách</b><span>{item.department}</span></div>
              <div><b>KPI</b><span>{item.kpi}</span></div>
            </div>}
          </div>}
        </div>
        <div className="hiFoot"><button className="hiAll" onClick={showAll}>
          Xem đánh giá tiêu cực của cả nhóm <ArrowRight size={16} aria-hidden />
        </button></div>
      </div>
    </dialog>
  );
}
