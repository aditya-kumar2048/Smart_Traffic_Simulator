import {readFileSync,writeFileSync} from 'node:fs'
import {createHash} from 'node:crypto'
import assert from 'node:assert/strict'
const read=name=>JSON.parse(readFileSync(name+'.json'))
const metrics={ordinaryWait:'Ordinary wait (s)',meanWait:'All wait (s)',maxWait:'Max wait (s)',processed:'Exits',meanQueue:'Queue',emergencyWait:'Ambulance (s)',remaining:'Remaining',switches:'Switches',yellowSeconds:'Yellow (s)'}
const mean=a=>a.reduce((s,x)=>s+x,0)/a.length
const fmt=x=>x.toFixed(2)
const pct=(x,y)=> y ? fmt(100*(x-y)/y)+'%' : '—'
const scopes=['low','medium','high']
let out='# Comparing three signal controllers\n\n'
for(const group of ['heldout','development','initial-development','initial-screen']){
 const {source,trials,variants}=read(group)
 const initial=group.startsWith('initial')
 assert.equal(source,createHash('sha256').update(readFileSync(initial?'candidate.html':'optimized/index.html')).digest('hex'))
 const screen=group==='initial-screen'
 out+='\n## '+group+'\n\n'
 for(const scenario of scopes){
   const rows=trials.filter(r=>r.scenario===scenario)
   assert.equal(new Set(rows.map(r=>r.digest)).size,screen?3:10)
   const avg=(m,k)=>mean(rows.map(r=>r[m][k]))
   out+='\n### '+scenario+'\n\n'
   if(screen){
     out+='Variant | '+Object.values(metrics).join(' | ')+'\n---'+'|---:'.repeat(9)+'\n'
     for(const mode in variants)out+=mode+' | '+Object.keys(metrics).map(k=>fmt(avg(mode,k))).join(' | ')+'\n'
   }else{
     out+='Metric | Fixed | Smart | Optimized | vs Fixed | vs Smart | Lower / tied / higher vs Smart\n---|---:|---:|---:|---:|---:|---:\n'
     for(const [k,label] of Object.entries(metrics)){
       const [f,s,o]=['fixed','smart','optimized'].map(m=>avg(m,k))
       const counts=[-1,0,1].map(sign=>rows.filter(r=>Math.sign(r.optimized[k]-r.smart[k])===sign).length)
       out+=[label,fmt(f),fmt(s),fmt(o),pct(o,f),pct(o,s),counts.join(' / ')].join(' | ')+'\n'
     }
   }
 }
}
writeFileSync('TABLES.md',out)
