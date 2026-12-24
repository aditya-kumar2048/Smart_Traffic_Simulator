import {readFileSync, writeFileSync} from 'node:fs'
import {createHash} from 'node:crypto'
import assert from 'node:assert/strict'

const original=JSON.parse(readFileSync('results.json'))
assert.equal(original.source,hashSource())
function hashSource(){return createHash('sha256').update(readFileSync('index.html')).digest('hex')}
const initial=process.argv.includes('--initial')
const html = readFileSync(new URL(initial?'candidate.html':'optimized/index.html', import.meta.url),'utf8')
const hash = x => createHash('sha256').update(x).digest('hex')
function section(start,end) {
  const i = html.indexOf(start), j = html.indexOf(end,i)
  assert(i>=0 && j>i && i===html.lastIndexOf(start), 'Check HTML extraction: '+start)
  return html.slice(i,j)
}

// Only the vector operations used by the original motion loop.
class Vector3 {
  constructor(x,y,z){this.set(x,y,z)}
  set(x,y,z){this.x=x;this.y=y;this.z=z}
  distanceTo(p){return Math.sqrt((this.x-p.x)**2+(this.y-p.y)**2+(this.z-p.z)**2)}
  addScaledVector(d,s){this.x+=d.x*s;this.y+=d.y*s;this.z+=d.z*s}
}

// Execute trusted local application code. Each call creates fresh controller state.
const factory = new Function('THREE','smart','setInterval','setTimeout','document','performance','config',`
  ${section('let carModel, ambulance','let camMode')}
  isSmartMode=smart; optimized=!!config; Object.assign(options,config)
  ${section('const lanes =','const loader =')}
  function updateSignals(){}
  ${section('setInterval(() =>','function animate()')}
  return {state:()=>signalState,cars,lanes,attach(a){ambulance=a},step(){
    ${section('cars.forEach(car =>','if (Math.abs(car.position.z) > 800')}
    })
  }}
`)
const hz=60, seconds=180, ticks=hz*seconds
const scenarios={low:24,medium:12,high:6}
function schedule(seed,period){
  let s=seed
  const random=()=>{
    let t=s=(s+0x6d2b79f5)|0
    t=Math.imul(t^(t>>>15),t|1)
    t^=t+Math.imul(t^(t>>>7),t|61)
    return ((t^(t>>>14))>>>0)/2**32
  }
  const events=[{at:0,lane:0,speed:0.7,emergency:true}]
  for(let lane=0;lane<8;lane++){
    for(let t=random()*period;t<seconds;t+=period*(0.5+random())){
      events.push({at:Math.floor(t*hz),lane,speed:0.18+0.2*random(),emergency:false})
    }
  }
  return events.sort((a,b)=>a.at-b.at)
}
function run(events,smart,config){
  let switches=0, yellow=0, start=0, previous=0, maxGreen=0
  let tick=0, poll, interval, timeout, due=-1
  function frames(ms){
    const n=ms*hz/1000
    assert(Number.isInteger(n))
    return n
  }
  const sim=factory({Vector3},smart,(f,ms)=>{poll=f;interval=frames(ms)},
    (f,ms)=>{assert(due<0);assert.equal(ms,2000);timeout=f;due=tick+frames(ms)},
    {getElementById:()=>({style:{},classList:{add(){}}})},{now:()=>tick*1000/hz},config)
  const {cars,lanes}=sim
  const pending=lanes.map(()=>[])
  const waits=events.map(()=>0)
  let next=0,processed=0,area=0,entryArea=0
  for(;tick<ticks;tick++){
    while(events[next]?.at===tick){
      const {lane:id,speed,emergency}=events[next]
      const lane=lanes[id], isEW=lane.dir.x!==0
      const position=new Vector3(lane.x,+emergency,lane.z)
      position.addScaledVector(lane.dir,emergency?-1200:-450)
      pending[id].push({id:next++,position,userData:{lane,speed,isEW,isAmbulance:emergency}})
    }
    let queue=0
    for(const line of pending){
      const c=line[0]
      if(!c)continue
      if(!cars.some(o=>o.userData.lane===c.userData.lane && o.position.distanceTo(c.position)<=55)){
        cars.push(line.shift())
        if(c.userData.isAmbulance)sim.attach(c)
      }
      for(const p of line){waits[p.id]++;queue++;entryArea++}
    }
    if(tick===due){due=-1;timeout();start=tick}
    if(tick && tick%interval===0)poll()
    for(const c of cars)c.before=c.position.x+c.position.z
    const state=sim.state()
    if(state%2)yellow++
    if(state!==previous){
      if(config)assert.equal(state,(previous+1)%4)
      if(state%2){
        switches++
        const green=(tick-start)/hz
        maxGreen=Math.max(maxGreen,green)
        if(config){
          const z=cars.find(c=>c.userData.isAmbulance)?.position.z
          assert(green>=config.minimum/1000 || (previous===2 && z>-450 && z<60))
        }
      } else assert.equal(tick,start)
      previous=state
    }
    if(config && state%2===0)assert((tick-start)/hz < (state===0?29.6:config.maximum/1000+0.8))
    sim.step()
    for(let i=cars.length-1;i>=0;i--){
      const c=cars[i],{x,z}=c.position
      if(c.before===x+z){waits[c.id]++;queue++}
      // Preserve the first-frame ambulance relocation. Retire outbound trips.
      if(z < -800 && c.userData.isAmbulance)c.position.z=-800
      else if(Math.abs(x)>800 || Math.abs(z)>800){
        if(c.userData.isAmbulance)sim.attach(null)
        cars.splice(i,1)
        processed++
      }
    }
    area+=queue
  }
  const remaining=cars.length+pending.flat().length
  assert.equal(processed+remaining,events.length)
  assert.equal(area,waits.reduce((a,b)=>a+b,0))
  return {switches,yellowSeconds:yellow/hz,maxGreen,ordinaryWait:(area-waits[0])/hz/(events.length-1),meanWait:area/hz/events.length,maxWait:Math.max(...waits)/hz,processed,
    meanQueue:area/ticks,emergencyWait:waits[0]/hz,remaining,entryWaitSeconds:entryArea/hz}
}
const variants={
  optimized:{minimum:6400,maximum:16000},
  density:{inbound:false}, noMinimum:{minimum:0}, noMargin:{margin:0},
  noQueues:{queues:false}, noAge:{age:false}, noRecovery:{recovery:false},
  shortCap:{maximum:12000}
}
export {factory,Vector3}
if(process.argv[1]===new URL(import.meta.url).pathname){
const group=process.argv[2]
assert(['screen','development','heldout'].includes(group))
const trials=[]
const first=group==='heldout'?101:1
for(const [scenario,period] of Object.entries(scenarios)){
  for(let seed=first;seed<first+(group==='screen'?3:10);seed++){
    const events=schedule(seed,period)
    const digest=hash(JSON.stringify(events))
    const ref=original.trials.find(r=>r.scenario===scenario && r.seed===seed)
    if(ref)assert.equal(ref.digest,digest)
    const row={scenario,seed,arrivals:events.length,digest}
    for(const mode of group==='screen'?Object.keys(variants):['fixed','smart','optimized']){
      const config=variants[mode] && {...variants.optimized,...variants[mode]}
      row[mode]=run(events,mode!=='fixed',config)
      if(ref && !config)for(const [k,v] of Object.entries(ref[mode]))assert.equal(row[mode][k],v)
      assert.equal(hash(JSON.stringify(events)),digest)
    }
    trials.push(row)
  }
  console.log(group,scenario)
}
writeFileSync((initial?'initial-':'')+group+'.json',JSON.stringify({source:hash(html),hz,seconds,scenarios,variants,trials},null,2)+'\n')
}
