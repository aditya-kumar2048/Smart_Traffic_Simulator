# Smart Traffic Simulator benchmark

Run `node benchmark.mjs` beside the original index.html from the project directory (tested with Node 24.22.3). No dependencies or models required. This executes trusted inline JS and overwrites results.json and BENCHMARK.md. Run twice and compare SHA-256 hashes to check replay. The JSON includes the HTML hash, seeds, schedule hashes and raw paired results.

## Results

Each row averages 10 trials per mode. Change is 100 × (Smart mean − Fixed mean) / Fixed mean, undefined for zero baseline. Lower is better except for road exits. SD measures the sample spread of the ten paired differences in original units. Counts in the last column show how often Smart was lower, equal or higher.

### low traffic · 24 s mean headway per lane · 60.3 arrivals per run

Metric | Fixed | Smart | Change | Paired SD | Lower / equal / higher
---|---:|---:|---:|---:|---:
Mean wait (s) | 8.21 | 9.51 | 15.84% | 1.49 | 2 / 0 / 8
Maximum wait (s) | 50.78 | 40.27 | -20.70% | 14.30 | 8 / 0 / 2
Road exits | 30.20 | 29.50 | -2.32% | 1.49 | 6 / 2 / 2
Mean queue | 2.74 | 3.18 | 15.76% | 0.50 | 2 / 0 / 8
Ambulance wait (s) | 50.19 | 0.97 | -98.06% | 5.87 | 10 / 0 / 0
Remaining | 30.10 | 30.80 | 2.33% | 1.49 | 2 / 2 / 6
Total entry wait (vehicle-s) | 0.00 | 0.00 | N/A | 0.00 | 0 / 10 / 0

### medium traffic · 12 s mean headway per lane · 119.7 arrivals per run

Metric | Fixed | Smart | Change | Paired SD | Lower / equal / higher
---|---:|---:|---:|---:|---:
Mean wait (s) | 12.22 | 18.15 | 48.48% | 2.57 | 0 / 0 / 10
Maximum wait (s) | 58.57 | 64.58 | 10.26% | 10.91 | 3 / 0 / 7
Road exits | 57.10 | 50.10 | -12.26% | 4.74 | 9 / 0 / 1
Mean queue | 8.13 | 12.10 | 48.80% | 1.76 | 0 / 0 / 10
Ambulance wait (s) | 50.39 | 0.97 | -98.07% | 5.82 | 10 / 0 / 0
Remaining | 62.60 | 69.60 | 11.18% | 4.74 | 1 / 0 / 9
Total entry wait (vehicle-s) | 0.33 | 2.58 | 676.38% | 5.88 | 0 / 8 / 2

### high traffic · 6 s mean headway per lane · 241.0 arrivals per run

Metric | Fixed | Smart | Change | Paired SD | Lower / equal / higher
---|---:|---:|---:|---:|---:
Mean wait (s) | 35.98 | 45.43 | 26.25% | 1.72 | 0 / 0 / 10
Maximum wait (s) | 78.13 | 150.27 | 92.32% | 6.59 | 0 / 0 / 10
Road exits | 78.60 | 62.70 | -20.23% | 6.59 | 10 / 0 / 0
Mean queue | 48.20 | 60.84 | 26.21% | 2.23 | 0 / 0 / 10
Ambulance wait (s) | 62.29 | 5.51 | -91.15% | 9.01 | 10 / 0 / 0
Remaining | 162.40 | 178.30 | 9.79% | 6.59 | 0 / 0 / 10
Total entry wait (vehicle-s) | 2760.80 | 5135.33 | 86.01% | 283.03 | 0 / 0 / 10

## Experiment

- Each pair starts with empty roads, north–south green and zero elapsed phase time. Mulberry32 seeds 1–10 generate independent lane schedules from successive draws. First arrival is uniform over one nominal headway, subsequent gaps uniform from half to 1.5 times that headway. Arrival ticks round down. Cars enter 450 units upstream with uniform speed [0.18, 0.38) per step. One northbound (+z) ambulance starts at tick zero on lane 0 at −1200 and resets to −800 after its first step as in the app.
- Both modes receive the same sorted requests. Cars queue FIFO outside the road if a same-lane vehicle is within 55 units of entry. Admission can therefore differ. This replaces initial random batches and repeated recycling with controlled demand. Exiting vehicles retire.
- Each run lasts 180 simulated seconds at 60 movement steps/s. At each tick, admit arrivals, complete due transitions, poll if due, then move in array order. The original HTML supplies lanes, controller state, 800 ms polling callback, 2 s yellow callbacks and movement through position update. Node substitutes simulated timers, vector arithmetic and inert display elements.
- Fixed alternates when its counter exceeds 12 s. Smart can also switch on a load advantage above two vehicles. Load includes departing traffic within 220 units. Smart ambulance priority suspends the counter and can request north–south green. Fixed stops the ambulance anywhere on non-green, while Smart also accelerates nearby north–south cars. Comparisons cover all these behaviors together.

## Measurements and limits

Wait counts stationary steps plus deferred entry, divided by 60. Mean includes all requests including zero waits. Maximum is the largest individual cumulative wait per run. Emergency wait uses the ambulance alone. Queue is the time average of all stationary and deferred vehicles, including any blocked downstream. Entry wait is the deferred component summed over vehicles. Road exits count vehicles beyond 800 units downstream. Remaining includes moving, stopped and unadmitted vehicles. The runner checks conservation and agreement between integrated queue and summed waits.

There is no warm-up or drain. Unfinished trips contribute only observed wait. Exits depend on travel distance and speed as well as signal delay. These synthetic short runs use one fixed ambulance timing and an assumed movement frequency because browser motion is frame-based. Results are descriptive and do not establish real-world performance or isolate the scheduler.
