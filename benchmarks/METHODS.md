## Run and deploy

Keep the original project and its model/ folder. Use optimized/index.html as a sibling of the original page by copying it to optimized.html at the project root. Serve the project as before. This archive excludes the GLBs. The default is SMART OPT. M toggles the selected smart policy and Fixed. O selects the other smart policy and enters Smart. A, C, T and R are unchanged. A mode change resets phase accounting and detector history. An active yellow finishes before the next decision. The heatmap still shows legacy density. The optimized countdown tracks the applicable green cap.

Run from the extracted directory with Node 24.22.3, no packages required.

```sh
node test.mjs
node compare.mjs screen --initial
node compare.mjs development --initial
node compare.mjs development
node compare.mjs heldout
node report.mjs
```

Each compare command rewrites its matching JSON. The report command regenerates TABLES.md and checks HTML fingerprints. OPTIMIZATION.md is the analysis of the supplied run. The unchanged node benchmark.mjs regenerates the original two-mode results.json and BENCHMARK.md separately. Only run these scripts on trusted HTML because they execute inline code.

## Experiment and measures

As in BENCHMARK.md, each mode starts empty with NS green. Replay the exact same Mulberry32 schedule in all modes for 180 simulated seconds at 60 steps/s. Eight lanes receive cars at mean headways of 24, 12 or 6 seconds per lane, jittered uniformly by ±50% after a uniform first offset. Speeds are uniform from 0.18 to 0.38 units/step. One ambulance starts on lane zero at tick zero. Independent runs use fresh controller state. Seeds 1–10 are development data. Seeds 101–110 were reserved until controller selection. Each seed is reused across demand levels. No browser clock or rendering enters the measures.

Cars request entry at 450 units upstream. Same-lane occupancy within 55 units defers admission FIFO. Each stationary or deferred tick contributes 1/60 s of wait. Ordinary wait excludes the ambulance. All wait includes zero waits and unfinished trips through cutoff. Max is the largest per-trip wait in each run. Queue is the time average of all stationary and deferred vehicles, including downstream blockage. Exits count trips beyond 800 units downstream. Remaining includes moving, queued and deferred trips. Ambulance wait measures all stopped time, even far from the junction. Switches count yellow starts. Yellow seconds count only observed yellow ticks.

Tables average trial metrics equally. Changes use 100 × (optimized minus baseline) / baseline, with an undefined zero denominator marked by a dash. Lower is better for delays, queues and remaining. Higher is better for exits. Switching and yellow are diagnostics. Direction counts compare individual pairs. No significance tests or real-road predictions are implied.

## Scheduling changes

* The legacy detector counts both inbound and outbound vehicles within 220 units. Optimized control projects position onto the lane direction. It counts cars upstream of the stop band’s inner edge (distance above 85 and below 220) once. Cars stationary since the last 800 ms sample score two instead, including tails out to 450. This is a sampled proxy and excludes external entry queues.
* After minimum service, switch for positive red demand when red score minus green score plus twice elapsed green divided by 16 seconds reaches 1.5. The age bonus grows toward the cap. A forced change at 16 seconds applies even without demand. Decisions can lag by less than 0.8 s. Minimum green is 6.4 s, increased to 10.4 s when combined score is at least 12 at the decision poll. This is combined pressure, so one heavy direction suffices.
* Priority remains active for ambulance z strictly between −450 and 60. It requests NS at the next eligible poll, bypassing ordinary EW minimum, and holds NS up to 28.8 s. At this cap EW gets protected service of at least 6.4 s even under sustained priority. A yellow already underway completes. After priority clears, a waiting EW approach can bypass the margin on the release poll once minimum service is satisfied. Otherwise regular scoring resumes. Elapsed green includes priority time. Timers restart on green entry.
* Every optimized change follows NS green → yellow → EW green → yellow → NS green, with the full 2 s yellow each way. No motion rules changed. Fixed still stops an ambulance anywhere on non-green. Both Smart policies retain the original nearby-car speed boost. The comparison therefore measures entire policies.
