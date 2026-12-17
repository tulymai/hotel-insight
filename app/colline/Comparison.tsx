"use client";
import { useState } from "react";
import type { loadColline } from "../../data/colline";
import "./comparison.css";

type Groups = ReturnType<typeof loadColline>["groups"];
type Method = "Direct" | "Balanced";
const format = (v:number) => v.toLocaleString("vi-VN",{minimumFractionDigits:3,maximumFractionDigits:3});
const pct = (v:string) => Number(v).toLocaleString("vi-VN",{style:"percent",maximumFractionDigits:1});

export default function Comparison({direct, balanced, mode, setMode, drill, explore}:{
  direct: Groups; balanced: Groups; mode: Method; setMode:(v:Method)=>void;
  drill:(g:string)=>void; explore:(g:string,s:string,l:string)=>void
}) {
  const [compare, toggle] = useState(true);
  const groups = mode==="Direct" ? direct : balanced;
  const peak = Math.max(+direct[0].priority_score,+balanced[0].priority_score,0.001);
  const pairs = direct.map(a=>({a,b:balanced.find(x=>x.aspect===a.aspect)!}));
  const same = direct[0].aspect===balanced[0].aspect;
  const moves = pairs.filter(({a,b})=>a.rank!==b.rank);
  const gain = moves.filter(({a,b})=> +b.rank < +a.rank);
  const summary = moves.length===0 ? "Cả 5 nhóm giữ nguyên thứ hạng." :
    moves.length===2 ? `${gain[0].a.aspect} tăng từ hạng ${gain[0].a.rank} lên ${gain[0].b.rank}, đổi chỗ với ${moves.find(x=>x!==gain[0])!.a.aspect}.` :
    `${moves.length}/5 nhóm thay đổi thứ hạng khi cân bằng trọng số.`;
  function metric(row:Groups[number],name:Method) {
    return <span className="mcMetric"><span><small>{name}</small><i>#{row.rank}</i><b>{format(+row.priority_score)}</b></span>
      <span className="mcTrack"><span style={{width:(100*+row.priority_score/peak)+"%"}}/></span></span>;
  }
  return <div className="mcPanel">
    <div className="mcTop"><h2>Ưu tiên cải thiện</h2>
      <div className="hiMethods" role="group" aria-label="Chế độ xem ưu tiên">
        {(["Direct","Balanced","So sánh"] as const).map(v=>
          <button key={v} aria-pressed={compare?v==="So sánh":v===mode}
            onClick={()=>{toggle(v==="So sánh"); if(v!=="So sánh") setMode(v)}}>{v}</button>)}
      </div>
    </div>
    <div className="mcInsight">
      <div><small>{compare?"KẾT QUẢ ĐỐI CHIẾU":mode.toUpperCase()}</small>
      <h3>{compare ? same ? direct[0].aspect+" đứng đầu ở cả hai cách tính" : "Ưu tiên hàng đầu thay đổi" : "Ưu tiên số 1 · "+groups[0].aspect}</h3>
      <p>{compare ? summary : groups[0].recommendation}</p></div>
      {compare && <div className="mcLegend"><div><b>Direct</b> Mỗi đánh giá có trọng số như nhau.</div>
        <div><b>Balanced</b> Ba nền tảng có tổng trọng số bằng nhau.</div></div>}
    </div>
    {compare ? <>
      <div className="mcGrid mcLabels"><span>Nhóm dịch vụ</span><span>Direct</span><span>Balanced</span><span>Δ điểm</span><span>Thứ hạng</span></div>
      {pairs.map(({a,b})=>{
        const delta = +b.priority_score - +a.priority_score;
        const shift = +a.rank - +b.rank;
        return <button key={a.aspect} className="mcGrid mcPair" onClick={()=>drill(a.aspect)}>
          <strong>{a.aspect} <span>↗</span></strong>
          {metric(a,"Direct")}{metric(b,"Balanced")}
          <span className="mcDelta"><small>Δ điểm </small>{delta>0?"+":""}{format(delta)}</span>
          <span className="mcShift" data-dir={Math.sign(shift)}>{shift===0?"Giữ hạng":shift>0?"↑ Tăng "+shift:"↓ Giảm "+Math.abs(shift)}</span>
        </button>
      })}
      <p className="mcHint">Xếp theo Direct. Δ điểm = Balanced − Direct. Thanh dài hơn thể hiện mức ưu tiên cao hơn trên cùng thang đo. Chọn nhóm để xem biểu đồ chi tiết và bình luận.</p>
    </> : <>
      <p className="mcHint">{mode==="Direct" ? "Mỗi đánh giá có trọng số như nhau." : "Agoda, Booking.com và Google Maps mỗi nền tảng chiếm ⅓ tổng trọng số."} Top 1 và Top 3 là tần suất nhóm đứng đầu và nằm trong ba vị trí đầu qua {groups[0].boot.n_bootstrap} lần lấy mẫu bootstrap.</p>
      {groups.map(x=><div className="mcSingle" key={x.aspect}>
        <h3>0{x.rank}　{x.aspect}</h3><b>{format(+x.priority_score)} điểm</b>
        <span>Top 1　{pct(x.boot.top1_frequency)}　·　Top 3　{pct(x.boot.top_k_frequency)}</span>
        <p>{x.recommendation}</p>
        <button onClick={()=>drill(x.aspect)}>Biểu đồ chi tiết →</button>
        <button onClick={()=>explore(x.aspect,"","Tiêu cực")}>Đánh giá tiêu cực →</button>
      </div>)}
    </>}
  </div>
}
