import {factory,Vector3} from './compare.mjs'
import assert from 'node:assert/strict'

function probe(ambulanceAt,queue=0) {
  let ms=0,poll,finish,due,previous=0
  const changes=[]
  const sim=factory({Vector3},true,(f,n)=>{assert.equal(n,800);poll=f},
    (f,n)=>{assert.equal(n,2000);assert(!finish);finish=f;due=ms+n},
    {getElementById:()=>({style:{},classList:{add(){}}})},{now:()=>ms},{})
  for(let i=0;i<Math.abs(queue);i++){
    sim.cars.push({position:new Vector3(queue>0?-130:130,0,-6),
      userData:{lane:sim.lanes[4],isEW:true}})
  }
  for(ms=0;ms<=120000;ms+=400){
    sim.attach(ambulanceAt(ms)?{position:{z:-200}}:null)
    if(ms===due){finish();finish=null}
    if(ms && ms%800===0)poll()
    const state=sim.state()
    if(state!==previous){
      assert.equal(state,(previous+1)%4)
      if(previous%2)assert.equal(ms-changes.at(-1),2000)
      changes.push(ms)
      previous=state
    }
  }
  return changes
}
const idle=probe(()=>false)
assert.equal(idle[0],16000)
assert.deepEqual(probe(()=>false,-4),idle) // outbound
assert.equal(probe(()=>false,4)[0],6400)
assert.deepEqual(probe(t=>t>=17000).slice(0,4),[16000,18000,18400,20400])
assert.equal(probe(t=>t<9600,4)[0],9600)
const stalled=probe(()=>true)
assert.equal(stalled[0],28800)
assert(stalled.length>=12)
for(let i=0;i<stalled.length;i+=2){
  const age=stalled[i]-(stalled[i-1]||0)
  const target=i%4===0?28800:6400
  assert(age>=target && age<target+800)
}
console.log('PASS: idle cap, outbound exclusion, minimum, preemption during yellow, recovery, repeated protected service')
assert.equal(probe(()=>false,6)[0],10400)
assert.equal(probe(t=>t>=18500 && t<22000)[2],19200)
console.log('PASS: busy minimum and preemption during EW green')
