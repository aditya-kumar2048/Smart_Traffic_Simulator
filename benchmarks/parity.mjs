import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
const load = path => readFileSync(new URL(path,import.meta.url),'utf8')
const live = load('../index.html')
const frozen = load('optimized/index.html')
function extract(html,start,end) {
  const first=html.indexOf(start)
  const last=html.indexOf(end,first)
  assert(first>=0 && last>first)
  return html.slice(first,last).trim()
}
for(const [start,end] of [
  ['let carModel, ambulance','let camMode'],
  ['const lanes =','const loader ='],
  ['cars.forEach(car =>','if (camMode === 2'],
  ['setInterval(() =>','}, 800);']
]){
  // Legacy timer callbacks record the new phase start for subsequent mode
  // changes. The live signal display now updates from updateSignals().
  function normalize(html){
    return extract(html,start,end)
      .replaceAll('greenStart = performance.now(); signalState =','signalState =')
      .replace(/document.getElementById\('signal-text'\).innerText = \(signalState < 2\).*;/,'').trim()
  }
  assert.equal(normalize(live),normalize(frozen),start)
}
console.log('PASS: live controller, lanes, movement and scheduling match benchmark snapshot')
