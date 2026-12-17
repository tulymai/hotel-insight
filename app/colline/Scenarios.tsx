"use client";
import { useState } from "react";
import { ArrowUpRight } from "lucide-react";
import type { loadColline } from "../../data/colline";
import "./scenarios.css";

type Method = "Direct" | "Balanced";
const cases = [
  ["Cơ sở", "Cân nhắc cả độ phủ, mức thiếu hụt hiệu suất và mức phạt.", "100 × C × (1 − P) × L"],
  ["Phản hồi tiêu cực", "Thay độ phủ và mức thiếu hụt bằng tỷ lệ đánh giá có phản hồi tiêu cực về nhóm.", "100 × N × L"],
  ["Bỏ độ phủ", "Bỏ yếu tố độ phủ để nhóm ít được đề cập vẫn có thể đứng đầu nếu hiệu suất thấp và mức phạt lớn.", "100 × (1 − P) × L"],
  ["Tác động hai chiều", "Thay mức phạt bằng tổng độ lớn của tác động tích cực và tiêu cực.", "100 × C × (1 − P) × RIOS"],
];
const fmt = (v:number) => v.toLocaleString("vi-VN",{minimumFractionDigits:3,maximumFractionDigits:3});

export default function Scenarios({rows,mode,setMode,drill}:{
  rows:ReturnType<typeof loadColline>["scenarios"];
  mode:Method; setMode:(m:Method)=>void; drill:(g:string)=>void;
}) {
  const [index, choose] = useState(0);
  const pool = rows.filter(r=>r.model===mode);
  if(pool.length!==5) return <div className="coPanel"><h2>Phân tích kịch bản</h2>
    <p>Phiên bản này chưa có đủ điểm S1–S4. Hãy mở bộ 10 CSV V4.8 có model_comparison.csv hoặc liên hệ quản trị viên.</p></div>;
  const rank = (k:number) => {
    const sorted=[...pool].sort((a,b)=>b.scores[k]-a.scores[k]);
    return sorted.map((row,i)=>{
      const score=row.scores[k];
      const first=sorted.findIndex(x=>x.scores[k]===score);
      return {...row,score,rank:1+(first+i+sorted.slice(i+1).filter(x=>x.scores[k]===score).length)/2};
    });
  };
  const current=rank(index), base=rank(0);
  const leaders=(list:typeof current)=>list.filter(x=>x.score===list[0].score).map(x=>x.aspect).join(", ");
  const first=leaders(current), original=leaders(base);
  const gap=current[0].score-current[1].score;
  const max=current[0].score||1;
  return <div className="mcPanel scPanel">
    <div className="mcTop"><h2>Phân tích kịch bản</h2>
      <div className="hiMethods" role="group" aria-label="Trọng số nền tảng">
        {(["Direct","Balanced"] as const).map(m=><button key={m} aria-pressed={mode===m} onClick={()=>setMode(m)}>{m}</button>)}
      </div>
    </div>
    <p className="scLead">{mode==="Direct"?"Mỗi đánh giá có trọng số bằng nhau.":"Mỗi nền tảng chiếm một phần ba tổng trọng số."} Chọn cách tính để xem thứ tự ưu tiên thay đổi ra sao.</p>
    <div className="scOptions" role="group" aria-label="Kịch bản">
      {cases.map(([title],k)=><button key={title} aria-pressed={k===index} onClick={()=>choose(k)}><b>S{k+1}</b>{title}</button>)}
    </div>
    <div className="scSummary" aria-live="polite">
      <div><small>{mode}　/　S{index+1}</small>
        <h3>{first} {gap===0?"đồng hạng đầu":index===0?"đứng đầu":original===first?"vẫn đứng đầu":"lên vị trí đầu"}</h3>
        <p>{index!==0 && original!==first && "Ở S1, nhóm đứng đầu là "+original+". "}{gap>0 && "Chênh lệch giữa hai nhóm dẫn đầu là "+fmt(gap)+" điểm."}</p>
      </div>
      <div><b>{cases[index][2]}</b><p>{cases[index][1]}</p></div>
    </div>
    <div className="scGrid scHeader"><span>Nhóm dịch vụ</span><span>Điểm ưu tiên · S{index+1}</span><span>Hạng S1</span><span>So với S1</span></div>
    {current.map(x=>{
      const from=base.find(a=>a.aspect===x.aspect)!.rank;
      const delta=from-x.rank;
      return <button key={x.aspect} className="scGrid scRow" onClick={()=>drill(x.aspect)}>
        <strong><i>#{x.rank}</i>{x.aspect}<ArrowUpRight size={15}/></strong>
        <span className="scValue"><span><i style={{width:(100*x.score/max)+"%"}}/></span><b>{fmt(x.score)}</b></span>
        <span className="scFrom"><small>Hạng S1 </small>#{from}</span>
        <span className="mcShift" data-dir={Math.sign(delta)}>{delta===0?"Giữ hạng":delta>0?"↑ Tăng "+delta:"↓ Giảm "+Math.abs(delta)}</span>
      </button>;
    })}
    <p className="mcHint">Chọn nhóm để xem biểu đồ chi tiết. Kịch bản chỉ đổi cách xếp hạng nhóm, giữ nguyên đánh giá và minh chứng. Thang điểm có thể khác nhau giữa các công thức.</p>
    <details><summary>Giải thích công thức</summary>
      <p>C là tỷ lệ đánh giá đề cập đến nhóm. N là tỷ lệ đánh giá có ý kiến tiêu cực về nhóm, tính trên toàn bộ đánh giá. P là hiệu suất cảm xúc từ 0 đến 1. L là mức phạt, bằng max(0, −Penalty). RIOS = |Reward| + |Penalty|.</p>
      <p>Các chỉ số dùng trọng số của {mode}. S1 là mốc so sánh của cùng phương pháp. Kết quả mô tả độ nhạy của thứ hạng, không dự báo hiệu quả tài chính.</p>
    </details>
  </div>;
}
