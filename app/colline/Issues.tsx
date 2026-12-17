"use client";
import {useRef,useState,useEffect} from "react";
import type {loadColline} from "../../data/colline";
import "./issues.css";

export default function Issues({group,rows,close,showAll}:{
 group:string; rows:ReturnType<typeof loadColline>["issues"]; close:()=>void; showAll:()=>void
}){
 const dialog=useRef<HTMLDialogElement>(null);
 const [rank,select]=useState("");
 const item=rows.find(x=>x.issue_rank===rank);
 useEffect(()=>{
   const el=dialog.current!;
   el.showModal();
   return ()=>el.close();
 },[]);
 const platforms:Record<string,string>={booking:"Booking.com",google_maps:"Google Maps",agoda:"Agoda"};
 return <dialog ref={dialog} className="hiIssues" aria-labelledby="hiGroup" onCancel={close} onClick={e=>{if(e.target===dialog.current) close()}}>
 <div>
 <div className="hiHead"><button aria-label="Đóng" onClick={close}>×</button><small>COLLINE HOTEL　 /　 ƯU TIÊN CẢI THIỆN</small><h2 id="hiGroup">{group}</h2></div>
 <div className="hiBody">
 <h3>Top 3 vấn đề cần cải thiện</h3>
 <p>Xếp theo số phản hồi tiêu cực. Một đánh giá có thể đề cập nhiều vấn đề.</p>
 {rows.map(x=><button className="hiChoice" key={x.issue_rank} aria-pressed={rank===x.issue_rank} onClick={()=>select(x.issue_rank)}>
 <span>0{x.issue_rank}</span><strong>{x.aspect}</strong>
 <span>{x.negative_count}/{x.total_reviews} tiêu cực · {(+x.negative_rate).toLocaleString("vi-VN",{style:"percent",maximumFractionDigits:1})}</span></button>)}
 <div aria-live="polite">{item ? <>
 <h3>{item.aspect} · {item.evidence.length} trích đoạn minh chứng</h3>
 {item.evidence.map(y=><blockquote key={y.review_id}><small>{platforms[y.platform] || y.platform} · {y.review_id}</small><div>{y.evidence_text}</div></blockquote>)}
 <div className="hiAction"><strong>Hành động đề xuất</strong><p>{item.action}</p><b>Phụ trách</b> · {item.department}<br/><b>KPI</b> · {item.kpi}</div>
 </> : <p>Chọn một vấn đề để xem bình luận và hành động đề xuất.</p>}</div>
 <button className="hiAll" onClick={showAll}>Xem đánh giá tiêu cực của cả nhóm →</button>
 </div></div></dialog>
}
