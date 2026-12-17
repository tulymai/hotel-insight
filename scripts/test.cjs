const assert=require('node:assert/strict'),ts=require('typescript'),fs=require('fs')
require.extensions['.ts']=(module,file)=>module._compile(ts.transpileModule(fs.readFileSync(file,'utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022}}).outputText,file)
const {getReviews,analyze}=require('../data/service.ts'),{ranking,contrast,stability,compareModels}=require('../data/research.ts'),{impact}=require('../data/impact.ts')
let total=0,missing=0
for(let h=0;h<3;h++)for(let m=9;m<=11;m++){
const all=getReviews(h,m)
assert.equal(new Set(all.map(x=>x.id)).size,all.length)
assert.equal(contrast(ranking(all),ranking(all),3).overlap,3)
assert.deepEqual(stability(all),stability(all))
assert(compareModels(all).evaluated>0)
for(let s=-1;s<3;s++){
const rows=all.filter(x=>s===-1||x.source===s),a=analyze(rows),fit=impact(rows)
assert.equal(a.reduce((n,x)=>n+x.total,0),rows.flatMap(r=>r.mentions).length)
assert.deepEqual(a.map(r=>r.i),ranking(rows).map(r=>r.i))
if(!fit)missing++
for(const [j,x] of a.entries()){
 if(j)assert(a[j-1].counts[1]/a[j-1].total>=x.counts[1]/x.total)
 for(let t=0;t<3;t++)assert.equal(x.counts[t],rows.filter(r=>r.mentions.some(v=>v.aspect===x.i&&v.sentiment===t)).length)
 if(fit)assert.deepEqual(fit[x.i].counts,x.counts)
}
total++
}}
assert.deepEqual(analyze([{mentions:[{aspect:0,sentiment:1},{aspect:1,sentiment:1},{aspect:1,sentiment:1}]}]).slice(0,2).map(x=>x.i),[1,0])
console.log({total,missing})
const {validate,readCSV,kinds}=require('../data/importer.ts')
const input=Object.fromEntries(kinds.map(k=>[k,readCSV(k,fs.readFileSync('handoff/sample/'+k+'.csv','utf8'))]))
const sample=validate(input)
assert.equal(sample.reviews.length,5)
assert.equal(sample.mentions,6)
assert.equal(sample.missing,0)
assert.equal(readCSV('hotels','hotel_id,hotel_name\r\nA,"Hotel, A"').rows[0][1],'Hotel, A')
for(const [file,col,value] of [['reviews',0,'R02'],['reviews',1,'H99'],['reviews',3,'2025-02-29'],['reviews',8,'11'],['reviews',9,'unknown'],['absa_results',0,'wrong'],['absa_results',3,'unknown'],['absa_results',4,'1.1']]){
 const changed=structuredClone(input)
 changed[file].rows[0][col]=value
 assert.throws(()=>validate(changed))
}
const custom=structuredClone(input)
custom.hotels.headers[0]='code'
assert.throws(()=>validate(custom))
custom.hotels.mapping.hotel_id='code'
assert.equal(validate(custom).names.length,1)
assert.throws(()=>validate({}))
console.log('CSV validation OK')
const {eligible,periodsFor}=require('../data/evidence.ts')
assert.equal(eligible({total:1,counts:[0,1,0]}),false)
assert.equal(eligible({total:9,counts:[0,9,0]}),false)
assert.equal(eligible({total:10,counts:[9,1,0]}),true)
assert.equal(eligible({total:10,counts:[10,0,0]}),false)
assert.equal(periodsFor(sample.reviews).length,5)
assert.deepEqual(periodsFor([{day:7},{day:9}]).map(p=>p.items.length),[1,0,1])
assert.equal(periodsFor([{day:1},{day:31}]).at(-1).end,31)
console.log("Evidence and chart ranges OK")
