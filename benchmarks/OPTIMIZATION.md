# Smart Traffic Simulator | Controller evaluation

The optimized controller reduced ordinary-car waiting time in 29 of 30 held-out pairs relative to original Smart and increased exits in 28. Ambulance wait matched original Smart in every pair. Gains over Fixed were smaller, especially at medium demand.

## Held-out results

Demand | Ordinary wait in seconds, Fixed / Smart / Optimized | Exits, Fixed / Smart / Optimized | Wait vs Smart | Exits vs Smart
---|---|---|---:|---:
Low | 6.55 / 8.73 / 5.30 | 30.9 / 29.3 / 31.5 | −39.25% | +7.51%
Medium | 11.93 / 20.24 / 11.78 | 60.2 / 48.0 / 60.3 | −41.79% | +25.62%
High | 36.61 / 46.75 / 35.15 | 77.5 / 62.7 / 80.3 | −24.82% | +28.07%

The medium-demand mean of trial maximum waits rose from 51.28 to 51.40 s against Fixed. Medium exits improved by just 0.1 per run against Fixed and fell by 0.5 on development data. Low-demand yellow occupancy rose from 30 to 35.2 s versus Smart, with two fewer-exit trials and one worse ordinary-wait trial. High-demand yellow occupancy fell from 38.4 to 26 s. Fewer switches alone do not explain the improvement.

## Selection and sensitivity

The initial candidate used a single 6.4 s minimum. Each screening row in the appendix changes one feature of that candidate on seeds 1–3 across three demand levels. The density variant substitutes the whole legacy detector, including losing stopped-tail weighting. noMinimum, noMargin, noQueues, noAge and noRecovery disable their named feature. shortCap replaces 16 s with 12 s. The initial tables call the candidate Optimized.

* Removing the minimum raised high-demand switches from 18 to 64 and ordinary wait from 36.75 to 71.19 s. No yellow interval was shortened.
* Legacy density raised medium wait from 11.69 to 12.91 s but slightly lowered high wait. Dropping stopped weighting improved high wait to 34.62 s and increased exits to 80. The sample gives mixed support for queue weighting.
* Removing age or margin produced small or zero changes in most cells. Removing explicit recovery or shortening the normal cap made no difference to the displayed screening means. These tests do not establish independent benefits for each rule.
* The final controller retains queue sensing and uses a longer minimum under heavy combined pressure. Across all ten development seeds, high ordinary wait fell from 36.12 to 34.28 s and exits rose from 77.8 to 79.2 versus the candidate. Medium ordinary wait rose from 10.65 to 11.46 s and exits fell from 58.5 to 56.6. The final choice prioritized congestion while preserving gains over original Smart. No held-out results informed selection.

## Verification and limits

All original development measurements matched the archived JSON exactly for both baselines. Schedule hashes, vehicle conservation and integrated waiting time were checked in each run. The runner checks phase order, timer duration, overlapping transitions, minimum service exceptions and upper bounds. Synthetic tests cover outbound exclusion, both minima, idle rotation, an ambulance arriving during yellow or EW green, priority release and repeated protected service with a stalled ambulance. Phase rotation bounds service opportunities, not individual waiting times. The original Smart emergency branch retains its legacy yellow state numbering.

The source and optimized page were syntax checked headlessly. Browser rendering, GLB loading and live user interaction were not tested. The fixed ambulance timing often gives priority before normal switching. Varying its direction, timing, frequency and duration would require further experiments. Short runs, congestion at admission, frame-based physics, synthetic demand and the lack of a drain period limit generalization. The monitor checks simulated signal states only. It does not certify collision avoidance or real intersection safety.

## Résumé bullets

- Built a reproducible Node.js benchmark comparing three traffic controllers across 30 development and 30 held-out scenarios with paired seeded arrivals and simulated-time assertions.
- Reduced mean ordinary-car wait by 25–42% and increased exits by 8–28% versus the original adaptive controller across three held-out demand levels, matching simulated ambulance wait in all 30 pairs.
- Cut high-demand mean maximum wait from 152.38 to 76.46 seconds while retaining two-second yellow transitions and testing anti-starvation under sustained ambulance priority.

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
# Comparing three signal controllers


## heldout


### low

Metric | Fixed | Smart | Optimized | vs Fixed | vs Smart | Lower / tied / higher vs Smart
---|---:|---:|---:|---:|---:|---:
Ordinary wait (s) | 6.55 | 8.73 | 5.30 | -19.05% | -39.25% | 9 / 0 / 1
All wait (s) | 7.24 | 8.59 | 5.22 | -27.88% | -39.23% | 9 / 0 / 1
Max wait (s) | 48.28 | 34.89 | 26.25 | -45.64% | -24.77% | 9 / 0 / 1
Exits | 30.90 | 29.30 | 31.50 | 1.94% | 7.51% | 2 / 0 / 8
Queue | 2.43 | 2.89 | 1.76 | -27.83% | -39.30% | 9 / 0 / 1
Ambulance (s) | 48.28 | 0.33 | 0.33 | -99.31% | 0.00% | 0 / 10 / 0
Remaining | 29.80 | 31.40 | 29.20 | -2.01% | -7.01% | 8 / 0 / 2
Switches | 13.00 | 15.00 | 17.60 | 35.38% | 17.33% | 1 / 1 / 8
Yellow (s) | 26.00 | 30.00 | 35.20 | 35.38% | 17.33% | 1 / 1 / 8

### medium

Metric | Fixed | Smart | Optimized | vs Fixed | vs Smart | Lower / tied / higher vs Smart
---|---:|---:|---:|---:|---:|---:
Ordinary wait (s) | 11.93 | 20.24 | 11.78 | -1.26% | -41.79% | 10 / 0 / 0
All wait (s) | 12.23 | 20.08 | 11.69 | -4.43% | -41.78% | 10 / 0 / 0
Max wait (s) | 51.28 | 67.85 | 51.40 | 0.24% | -24.25% | 10 / 0 / 0
Exits | 60.20 | 48.00 | 60.30 | 0.17% | 25.62% | 0 / 0 / 10
Queue | 8.36 | 13.73 | 7.99 | -4.39% | -41.79% | 10 / 0 / 0
Ambulance (s) | 48.84 | 0.58 | 0.58 | -98.80% | 0.00% | 0 / 10 / 0
Remaining | 62.70 | 74.90 | 62.60 | -0.16% | -16.42% | 10 / 0 / 0
Switches | 13.00 | 17.40 | 13.30 | 2.31% | -23.56% | 10 / 0 / 0
Yellow (s) | 26.00 | 34.48 | 26.60 | 2.31% | -22.85% | 10 / 0 / 0

### high

Metric | Fixed | Smart | Optimized | vs Fixed | vs Smart | Lower / tied / higher vs Smart
---|---:|---:|---:|---:|---:|---:
Ordinary wait (s) | 36.61 | 46.75 | 35.15 | -3.99% | -24.82% | 10 / 0 / 0
All wait (s) | 36.67 | 46.56 | 35.01 | -4.53% | -24.82% | 10 / 0 / 0
Max wait (s) | 78.70 | 152.38 | 76.46 | -2.85% | -49.82% | 10 / 0 / 0
Exits | 77.50 | 62.70 | 80.30 | 3.61% | 28.07% | 0 / 0 / 10
Queue | 49.64 | 62.99 | 47.37 | -4.58% | -24.80% | 10 / 0 / 0
Ambulance (s) | 50.59 | 0.87 | 0.87 | -98.29% | 0.00% | 0 / 10 / 0
Remaining | 166.00 | 180.80 | 163.20 | -1.69% | -9.73% | 10 / 0 / 0
Switches | 13.00 | 19.20 | 13.00 | 0.00% | -32.29% | 10 / 0 / 0
Yellow (s) | 26.00 | 38.40 | 26.00 | 0.00% | -32.29% | 10 / 0 / 0

## development


### low

Metric | Fixed | Smart | Optimized | vs Fixed | vs Smart | Lower / tied / higher vs Smart
---|---:|---:|---:|---:|---:|---:
Ordinary wait (s) | 7.50 | 9.65 | 6.24 | -16.76% | -35.34% | 10 / 0 / 0
All wait (s) | 8.21 | 9.51 | 6.15 | -25.03% | -35.28% | 10 / 0 / 0
Max wait (s) | 50.78 | 40.27 | 36.43 | -28.26% | -9.53% | 4 / 1 / 5
Exits | 30.20 | 29.50 | 30.70 | 1.66% | 4.07% | 3 / 2 / 5
Queue | 2.74 | 3.18 | 2.06 | -24.82% | -35.06% | 10 / 0 / 0
Ambulance (s) | 50.19 | 0.97 | 0.97 | -98.06% | 0.00% | 0 / 10 / 0
Remaining | 30.10 | 30.80 | 29.60 | -1.66% | -3.90% | 5 / 2 / 3
Switches | 13.00 | 15.00 | 17.60 | 35.38% | 17.33% | 0 / 1 / 9
Yellow (s) | 26.00 | 30.00 | 35.20 | 35.38% | 17.33% | 0 / 1 / 9

### medium

Metric | Fixed | Smart | Optimized | vs Fixed | vs Smart | Lower / tied / higher vs Smart
---|---:|---:|---:|---:|---:|---:
Ordinary wait (s) | 11.90 | 18.29 | 11.46 | -3.72% | -37.37% | 10 / 0 / 0
All wait (s) | 12.22 | 18.15 | 11.37 | -6.98% | -37.35% | 10 / 0 / 0
Max wait (s) | 58.57 | 64.58 | 52.67 | -10.08% | -18.44% | 8 / 0 / 2
Exits | 57.10 | 50.10 | 56.60 | -0.88% | 12.97% | 0 / 1 / 9
Queue | 8.13 | 12.10 | 7.57 | -6.94% | -37.46% | 10 / 0 / 0
Ambulance (s) | 50.39 | 0.97 | 0.97 | -98.07% | 0.00% | 0 / 10 / 0
Remaining | 62.60 | 69.60 | 63.10 | 0.80% | -9.34% | 9 / 1 / 0
Switches | 13.00 | 17.50 | 13.50 | 3.85% | -22.86% | 10 / 0 / 0
Yellow (s) | 26.00 | 34.84 | 26.88 | 3.38% | -22.85% | 10 / 0 / 0

### high

Metric | Fixed | Smart | Optimized | vs Fixed | vs Smart | Lower / tied / higher vs Smart
---|---:|---:|---:|---:|---:|---:
Ordinary wait (s) | 35.87 | 45.60 | 34.28 | -4.46% | -24.83% | 10 / 0 / 0
All wait (s) | 35.98 | 45.43 | 34.16 | -5.08% | -24.82% | 10 / 0 / 0
Max wait (s) | 78.13 | 150.27 | 73.92 | -5.39% | -50.81% | 10 / 0 / 0
Exits | 78.60 | 62.70 | 79.20 | 0.76% | 26.32% | 0 / 0 / 10
Queue | 48.20 | 60.84 | 45.75 | -5.08% | -24.79% | 10 / 0 / 0
Ambulance (s) | 62.29 | 5.51 | 5.51 | -91.15% | 0.00% | 0 / 10 / 0
Remaining | 162.40 | 178.30 | 161.80 | -0.37% | -9.25% | 10 / 0 / 0
Switches | 13.00 | 19.00 | 12.70 | -2.31% | -33.16% | 10 / 0 / 0
Yellow (s) | 26.00 | 38.00 | 25.28 | -2.77% | -33.47% | 10 / 0 / 0

## initial-development


### low

Metric | Fixed | Smart | Optimized | vs Fixed | vs Smart | Lower / tied / higher vs Smart
---|---:|---:|---:|---:|---:|---:
Ordinary wait (s) | 7.50 | 9.65 | 6.24 | -16.79% | -35.37% | 10 / 0 / 0
All wait (s) | 8.21 | 9.51 | 6.15 | -25.05% | -35.30% | 10 / 0 / 0
Max wait (s) | 50.78 | 40.27 | 37.34 | -26.47% | -7.28% | 4 / 0 / 6
Exits | 30.20 | 29.50 | 30.40 | 0.66% | 3.05% | 4 / 2 / 4
Queue | 2.74 | 3.18 | 2.06 | -24.83% | -35.07% | 10 / 0 / 0
Ambulance (s) | 50.19 | 0.97 | 0.97 | -98.06% | 0.00% | 0 / 10 / 0
Remaining | 30.10 | 30.80 | 29.90 | -0.66% | -2.92% | 4 / 2 / 4
Switches | 13.00 | 15.00 | 17.70 | 36.15% | 18.00% | 0 / 0 / 10
Yellow (s) | 26.00 | 30.00 | 35.40 | 36.15% | 18.00% | 0 / 0 / 10

### medium

Metric | Fixed | Smart | Optimized | vs Fixed | vs Smart | Lower / tied / higher vs Smart
---|---:|---:|---:|---:|---:|---:
Ordinary wait (s) | 11.90 | 18.29 | 10.65 | -10.50% | -41.77% | 10 / 0 / 0
All wait (s) | 12.22 | 18.15 | 10.57 | -13.52% | -41.76% | 10 / 0 / 0
Max wait (s) | 58.57 | 64.58 | 53.23 | -9.11% | -17.57% | 9 / 0 / 1
Exits | 57.10 | 50.10 | 58.50 | 2.45% | 16.77% | 0 / 1 / 9
Queue | 8.13 | 12.10 | 7.03 | -13.52% | -41.88% | 10 / 0 / 0
Ambulance (s) | 50.39 | 0.97 | 0.97 | -98.07% | 0.00% | 0 / 10 / 0
Remaining | 62.60 | 69.60 | 61.20 | -2.24% | -12.07% | 9 / 1 / 0
Switches | 13.00 | 17.50 | 18.00 | 38.46% | 2.86% | 0 / 6 / 4
Yellow (s) | 26.00 | 34.84 | 36.00 | 38.46% | 3.33% | 0 / 5 / 5

### high

Metric | Fixed | Smart | Optimized | vs Fixed | vs Smart | Lower / tied / higher vs Smart
---|---:|---:|---:|---:|---:|---:
Ordinary wait (s) | 35.87 | 45.60 | 36.12 | 0.68% | -20.79% | 10 / 0 / 0
All wait (s) | 35.98 | 45.43 | 35.99 | 0.02% | -20.78% | 10 / 0 / 0
Max wait (s) | 78.13 | 150.27 | 76.65 | -1.89% | -48.99% | 10 / 0 / 0
Exits | 78.60 | 62.70 | 77.80 | -1.02% | 24.08% | 0 / 0 / 10
Queue | 48.20 | 60.84 | 48.21 | 0.02% | -20.75% | 10 / 0 / 0
Ambulance (s) | 62.29 | 5.51 | 5.51 | -91.15% | 0.00% | 0 / 10 / 0
Remaining | 162.40 | 178.30 | 163.20 | 0.49% | -8.47% | 10 / 0 / 0
Switches | 13.00 | 19.00 | 18.00 | 38.46% | -5.26% | 10 / 0 / 0
Yellow (s) | 26.00 | 38.00 | 36.00 | 38.46% | -5.26% | 10 / 0 / 0

## initial-screen


### low

Variant | Ordinary wait (s) | All wait (s) | Max wait (s) | Exits | Queue | Ambulance (s) | Remaining | Switches | Yellow (s)
---|---:|---:|---:|---:|---:|---:|---:|---:|---:
optimized | 6.32 | 6.21 | 38.39 | 31.00 | 2.10 | 0.00 | 29.67 | 18.00 | 36.00
density | 6.62 | 6.51 | 44.15 | 31.67 | 2.19 | 0.00 | 29.00 | 12.33 | 24.67
noMinimum | 28.94 | 28.47 | 72.99 | 20.00 | 9.61 | 0.00 | 40.67 | 57.67 | 115.20
noMargin | 6.28 | 6.18 | 38.39 | 31.00 | 2.08 | 0.00 | 29.67 | 18.00 | 36.00
noQueues | 6.26 | 6.15 | 37.37 | 32.00 | 2.08 | 0.00 | 28.67 | 16.33 | 32.67
noAge | 6.13 | 6.03 | 38.92 | 32.00 | 2.04 | 0.00 | 28.67 | 17.67 | 34.93
noRecovery | 6.32 | 6.21 | 38.39 | 31.00 | 2.10 | 0.00 | 29.67 | 18.00 | 36.00
shortCap | 6.32 | 6.21 | 38.39 | 31.00 | 2.10 | 0.00 | 29.67 | 18.00 | 36.00

### medium

Variant | Ordinary wait (s) | All wait (s) | Max wait (s) | Exits | Queue | Ambulance (s) | Remaining | Switches | Yellow (s)
---|---:|---:|---:|---:|---:|---:|---:|---:|---:
optimized | 11.69 | 11.59 | 59.18 | 57.67 | 7.73 | 0.00 | 62.33 | 18.00 | 36.00
density | 12.91 | 12.80 | 57.66 | 57.33 | 8.52 | 0.00 | 62.67 | 12.67 | 25.33
noMinimum | 57.53 | 57.05 | 121.08 | 20.67 | 38.04 | 0.00 | 99.33 | 64.33 | 127.73
noMargin | 11.69 | 11.59 | 59.18 | 57.67 | 7.73 | 0.00 | 62.33 | 18.00 | 36.00
noQueues | 11.37 | 11.27 | 56.46 | 56.00 | 7.51 | 0.00 | 64.00 | 17.33 | 34.67
noAge | 11.78 | 11.68 | 59.43 | 57.67 | 7.79 | 0.00 | 62.33 | 18.00 | 36.00
noRecovery | 11.69 | 11.59 | 59.18 | 57.67 | 7.73 | 0.00 | 62.33 | 18.00 | 36.00
shortCap | 11.69 | 11.59 | 59.18 | 57.67 | 7.73 | 0.00 | 62.33 | 18.00 | 36.00

### high

Variant | Ordinary wait (s) | All wait (s) | Max wait (s) | Exits | Queue | Ambulance (s) | Remaining | Switches | Yellow (s)
---|---:|---:|---:|---:|---:|---:|---:|---:|---:
optimized | 36.75 | 36.63 | 78.02 | 76.00 | 49.46 | 9.39 | 167.00 | 18.00 | 36.00
density | 36.53 | 36.42 | 100.94 | 77.33 | 49.17 | 9.39 | 165.67 | 11.33 | 22.67
noMinimum | 71.19 | 70.93 | 136.77 | 24.33 | 95.74 | 9.39 | 218.67 | 64.00 | 127.20
noMargin | 36.75 | 36.63 | 78.02 | 76.00 | 49.46 | 9.39 | 167.00 | 18.00 | 36.00
noQueues | 34.62 | 34.51 | 73.61 | 80.00 | 46.58 | 9.39 | 163.00 | 13.00 | 26.00
noAge | 36.75 | 36.63 | 78.02 | 76.00 | 49.46 | 9.39 | 167.00 | 18.00 | 36.00
noRecovery | 36.75 | 36.63 | 78.02 | 76.00 | 49.46 | 9.39 | 167.00 | 18.00 | 36.00
shortCap | 36.75 | 36.63 | 78.02 | 76.00 | 49.46 | 9.39 | 167.00 | 18.00 | 36.00
