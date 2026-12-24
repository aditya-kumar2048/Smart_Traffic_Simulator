# 🚦 Smart Traffic Simulator (Adaptive AI-Based Signal Control)

> 🏆 2nd Place — Innovathon 2.0 (GFG X RIT)

An interactive 3D traffic simulation demonstrating **adaptive traffic signal optimization** using real-time density, fairness (anti-starvation), and emergency prioritization.

---

## Run locally

Keep the original city.glb, traffic_light.glb, ambulance.glb and car.glb under `model/`. All four models are included in the review package. Three.js 0.158.0 and the required modules are bundled in vendor/ with their license.

Run `python -m http.server 8000` in this folder and open http://localhost:8000. Select a controller in the dashboard.

- **Fixed Timer** alternates on the original timer.
- **Original Smart** uses the original density difference, starvation timer and ambulance priority.
- **Optimized Smart** starts by default. It weighs inbound queues, applies a switching margin and holds routine greens for at least 6.4 seconds or 10.4 under heavy demand. Normal green is capped at 16 seconds, checked every 800 ms. Priority may extend it to 28.8 seconds before protected cross traffic service. Yellow remains two seconds. The heatmap still shows legacy density.

## 🎮 Controls

| Key | Description |
|-----|------------|
| **C** | Switch between camera views |
| **M** | Fixed ↔ last selected smart mode |
| **O** | Switch smart controllers |
| **T** | Flip UI panel |
| **A** | Restart ambulance approach |
| **R** | Reset simulation |
---
### 👨‍💻 Author
---
```
Aditya (Aadi)
B.Tech CSE
```

## Benchmark Results

Held-out scenario means for **Fixed / Original Smart / Optimized Smart**, in that order. Time is simulated seconds.

| Metric | Low | Medium | High |
|---|---|---|---|
| Ordinary wait | 6.55 / 8.73 / 5.30 | 11.93 / 20.24 / 11.78 | 36.61 / 46.75 / 35.15 |
| All-vehicle wait | 7.24 / 8.59 / 5.22 | 12.23 / 20.08 / 11.69 | 36.67 / 46.56 / 35.01 |
| Mean of trial maxima | 48.28 / 34.89 / 26.25 | 51.28 / 67.85 / 51.40 | 78.70 / 152.38 / 76.46 |
| Exits | 30.9 / 29.3 / 31.5 | 60.2 / 48.0 / 60.3 | 77.5 / 62.7 / 80.3 |
| Mean queue | 2.43 / 2.89 / 1.76 | 8.36 / 13.73 / 7.99 | 49.64 / 62.99 / 47.37 |
| Ambulance wait | 48.28 / 0.33 / 0.33 | 48.84 / 0.58 / 0.58 | 50.59 / 0.87 / 0.87 |
| Remaining | 29.8 / 31.4 / 29.2 | 62.7 / 74.9 / 62.6 | 166.0 / 180.8 / 163.2 |

Optimized reduced ordinary wait by 24.82–41.79% versus Original Smart and matched ambulance wait in all 30 pairs. Compared with Fixed, medium exits were nearly equal and mean maximum wait rose 0.24%. Low-demand yellow time increased 17.33% versus Original Smart.

### Method and limitations

Development seeds 1–10 and held-out seeds 101–110 each cover three demand levels. Each mode replays the same seeded arrivals, vehicle types and speeds from empty roads with north–south green for 180 seconds at 60 movement steps/s. Mean headways per lane are 24, 12 and 6 seconds. Stationary and deferred entry time count through cutoff, even for unfinished trips. Queue averages stationary and deferred counts over time. Exits count completed road trips. Remaining includes moving and deferred vehicles.

This synthetic test replaces vehicle recycling with scheduled arrivals. One ambulance starts at tick zero. Fixed can stop it anywhere on red. Browser motion depends on frame rate. These results do not validate real-world traffic performance or safety.

### Reproduce

The benchmarks use frozen HTML snapshots to preserve the measured algorithms. Run from this project root with Node 24.22.3. Commands regenerate the corresponding JSON files and tables.

```sh
cd benchmarks
node parity.mjs
node test.mjs
node benchmark.mjs
node compare.mjs screen --initial
node compare.mjs development --initial
node compare.mjs development
node compare.mjs heldout
node report.mjs
```

See the [analysis](benchmarks/OPTIMIZATION.md), [raw trials](benchmarks/heldout.json) and [full tables](benchmarks/TABLES.md). The archived report’s installation notes describe the earlier standalone prototype.
