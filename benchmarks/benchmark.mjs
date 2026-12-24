import {readFileSync, writeFileSync} from 'node:fs'
import {createHash} from 'node:crypto'
import assert from 'node:assert/strict'

const html = readFileSync(new URL('index.html', import.meta.url),'utf8')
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
const factory = new Function('THREE','smart','setInterval','setTimeout','document',`
  ${section('let carModel, ambulance','let camMode')}
  isSmartMode=smart
  ${section('const lanes =','const loader =')}
  function updateSignals(){}
  ${section('setInterval(() =>','function animate()')}
  return {cars,lanes,attach(a){ambulance=a},step(){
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
function run(events,smart){
  let tick=0, poll, interval, timeout, due=-1
  function frames(ms){
    const n=ms*hz/1000
    assert(Number.isInteger(n))
    return n
  }
  const sim=factory({Vector3},smart,(f,ms)=>{poll=f;interval=frames(ms)},
    (f,ms)=>{assert(due<0);timeout=f;due=tick+frames(ms)},
    {getElementById:()=>({style:{},classList:{add(){}}})})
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
    if(tick===due){due=-1;timeout()}
    if(tick && tick%interval===0)poll()
    for(const c of cars)c.before=c.position.x+c.position.z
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
  return {meanWait:area/hz/events.length,maxWait:Math.max(...waits)/hz,processed,
    meanQueue:area/ticks,emergencyWait:waits[0]/hz,remaining,entryWaitSeconds:entryArea/hz}
}
const trials=[]
for(const [scenario,period] of Object.entries(scenarios)){
  for(let seed=1;seed<=10;seed++){
    const events=schedule(seed,period)
    const digest=hash(JSON.stringify(events))
    const fixed=run(events,false),smart=run(events,true)
    assert.equal(hash(JSON.stringify(events)),digest)
    trials.push({scenario,seed,arrivals:events.length,digest,fixed,smart})
  }
  console.log(scenario)
}
writeFileSync('results.json',JSON.stringify({source:hash(html),hz,seconds,scenarios,trials},null,2)+'\n')
const labels={meanWait:'Mean wait (s)',maxWait:'Maximum wait (s)',processed:'Road exits',meanQueue:'Mean queue',emergencyWait:'Ambulance wait (s)',remaining:'Remaining',entryWaitSeconds:'Total entry wait (vehicle-s)'}
const mean=a=>a.reduce((x,y)=>x+y,0)/a.length
let report=`# Smart Traffic Simulator benchmark

Run \`node benchmark.mjs\` beside the original index.html from the project directory (tested with Node 24.22.3). No dependencies or models required. This executes trusted inline JS and overwrites results.json and BENCHMARK.md. Run twice and compare SHA-256 hashes to check replay. The JSON includes the HTML hash, seeds, schedule hashes and raw paired results.

## Results

Each row averages 10 trials per mode. Change is 100 × (Smart mean − Fixed mean) / Fixed mean, undefined for zero baseline. Lower is better except for road exits. SD measures the sample spread of the ten paired differences in original units. Counts in the last column show how often Smart was lower, equal or higher.
`
for(const [name,period] of Object.entries(scenarios)){
  const rows=trials.filter(t=>t.scenario===name)
  report+=`
### ${name} traffic · ${period} s mean headway per lane · ${mean(rows.map(t=>t.arrivals)).toFixed(1)} arrivals per run

Metric | Fixed | Smart | Change | Paired SD | Lower / equal / higher
---|---:|---:|---:|---:|---:
`
  for(const [key,label] of Object.entries(labels)){
    const f=mean(rows.map(t=>t.fixed[key])),s=mean(rows.map(t=>t.smart[key]))
    const d=rows.map(t=>t.smart[key]-t.fixed[key])
    const sd=Math.sqrt(d.reduce((a,v)=>a+(v-mean(d))**2,0)/(rows.length-1))
    report+=[label,f.toFixed(2),s.toFixed(2),f?((s-f)*100/f).toFixed(2)+'%':'N/A',sd.toFixed(2),
      [-1,0,1].map(sign=>d.filter(v=>Math.sign(v)===sign).length).join(' / ')].join(' | ')+'\n'
  }
}
report+=`
## Experiment

- Each pair starts with empty roads, north–south green and zero elapsed phase time. Mulberry32 seeds 1–10 generate independent lane schedules from successive draws. First arrival is uniform over one nominal headway, subsequent gaps uniform from half to 1.5 times that headway. Arrival ticks round down. Cars enter 450 units upstream with uniform speed [0.18, 0.38) per step. One northbound (+z) ambulance starts at tick zero on lane 0 at −1200 and resets to −800 after its first step as in the app.
- Both modes receive the same sorted requests. Cars queue FIFO outside the road if a same-lane vehicle is within 55 units of entry. Admission can therefore differ. This replaces initial random batches and repeated recycling with controlled demand. Exiting vehicles retire.
- Each run lasts 180 simulated seconds at 60 movement steps/s. At each tick, admit arrivals, complete due transitions, poll if due, then move in array order. The original HTML supplies lanes, controller state, 800 ms polling callback, 2 s yellow callbacks and movement through position update. Node substitutes simulated timers, vector arithmetic and inert display elements.
- Fixed alternates when its counter exceeds 12 s. Smart can also switch on a load advantage above two vehicles. Load includes departing traffic within 220 units. Smart ambulance priority suspends the counter and can request north–south green. Fixed stops the ambulance anywhere on non-green, while Smart also accelerates nearby north–south cars. Comparisons cover all these behaviors together.

## Measurements and limits

Wait counts stationary steps plus deferred entry, divided by 60. Mean includes all requests including zero waits. Maximum is the largest individual cumulative wait per run. Emergency wait uses the ambulance alone. Queue is the time average of all stationary and deferred vehicles, including any blocked downstream. Entry wait is the deferred component summed over vehicles. Road exits count vehicles beyond 800 units downstream. Remaining includes moving, stopped and unadmitted vehicles. The runner checks conservation and agreement between integrated queue and summed waits.

There is no warm-up or drain. Unfinished trips contribute only observed wait. Exits depend on travel distance and speed as well as signal delay. These synthetic short runs use one fixed ambulance timing and an assumed movement frequency because browser motion is frame-based. Results are descriptive and do not establish real-world performance or isolate the scheduler.
`
writeFileSync('BENCHMARK.md',report)
