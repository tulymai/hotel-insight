"""Validate core CSV files. Use Python 3.10+ with no extra packages."""
import csv,datetime,json,sys,pathlib,math
from collections import defaultdict
root=pathlib.Path(sys.argv[1] if len(sys.argv)>1 else 'sample')
fields={'hotels':'hotel_id hotel_name','reviews':'review_id hotel_id platform review_date original_text normalized_text original_rating rating_scale normalized_rating overall_sentiment','absa_results':'review_id aspect sentiment evidence_text'}
def check(ok,msg):
 if not ok: raise ValueError(msg)
def load(name):
 with (root/(name+'.csv')).open(encoding='utf-8-sig',newline='') as file:
  reader=csv.DictReader(file)
  required=fields[name].split()
  check(reader.fieldnames and set(required)<=set(reader.fieldnames),name+' thiếu cột. Cần '+fields[name])
  check(len(reader.fieldnames)==len(set(reader.fieldnames)),name+' trùng cột')
  count=0
  for r in reader:
   count+=1
   pos=f'{name}.csv dòng {reader.line_num}'
   check(None not in r and all((r.get(k) or '').strip() for k in required),pos+' thiếu trường hoặc sai số cột')
   yield pos,{k:(v or '').strip() for k,v in r.items()}
  check(count>0,name+' rỗng')
def run():
 hotels={};reviews={};seen=set()
 for pos,r in load('hotels'):
  check(r['hotel_id'] not in hotels,pos+' trùng hotel_id')
  hotels[r['hotel_id']]=r['hotel_name']
 labels={'positive','negative','neutral'}
 for pos,r in load('reviews'):
  k=r['review_id']
  check(k not in reviews,pos+' trùng review_id')
  check(r['hotel_id'] in hotels,pos+' hotel_id không tồn tại')
  check(r['platform'] in ['Google Maps','Agoda','Booking.com'],pos+' sai nguồn')
  check(r['overall_sentiment'] in labels,pos+' sai nhãn tổng thể')
  try:
   check(datetime.date.fromisoformat(r['review_date']).isoformat()==r['review_date'],pos+' sai ngày')
   orig,scale,score=[float(r[x]) for x in ['original_rating','rating_scale','normalized_rating']]
  except ValueError: raise ValueError(pos+' cần ngày YYYY-MM-DD và điểm dạng số')
  check(math.isfinite(scale) and scale>0 and 0<=orig<=scale and 0<=score<=10,pos+' điểm ngoài thang')
  reviews[k]={**r,'mentions':[]}
 for pos,r in load('absa_results'):
  k=r['review_id'];pair=(k,r['aspect'])
  check(k in reviews,pos+' review_id không tồn tại')
  check(pair not in seen,pos+' trùng review_id và aspect')
  seen.add(pair)
  check(r['sentiment'] in labels,pos+' sai nhãn khía cạnh')
  check(r['evidence_text'] in reviews[k]['original_text'],pos+' bằng chứng không nằm trong câu gốc')
  if r.get('confidence'):check(0<=float(r['confidence'])<=1,pos+' confidence ngoài 0–1')
  reviews[k]['mentions'].append(r)
 missing=sum(not r['mentions'] for r in reviews.values())
 print(f"OK · {len(hotels)} khách sạn · {len(reviews)} đánh giá · {len(seen)} cặp · {missing} đánh giá chưa có khía cạnh")
 if len(sys.argv)>2:
  with open(sys.argv[2],'x',encoding='utf8') as out:json.dump({'hotels':hotels,'reviews':list(reviews.values())},out,ensure_ascii=False,indent=2)
if __name__=='__main__':
 try:run()
 except (OSError,ValueError,csv.Error) as exc:sys.exit('Lỗi bàn giao: '+str(exc))
