# Golden test G1: 40 × 50 m rectangle, 12 m road, condo, ย.10

Hand-derived, then checked with a throwaway script; the arithmetic is shown below. The engine must reproduce every number in **bold** to ±0.1 m / ±1 m². Sources are in `research.md`.

## Input
- Plot: a rectangle 40 m wide (along the road) × 50 m deep. **Area 2,000 m².**
- Road: one public road on the 40 m edge, **12 m wide** (boundary to boundary). No other roads.
- Building type: condo (residential building for multiple households, อาคารอยู่อาศัยรวม). Zone ย.10.
- Assumptions:
  - floor-to-floor height **3.2 m**, constant
  - height is measured from road level to the top of each floor's slab
  - no basement
  - bonuses off unless stated

## 1. Does MR 33 apply?
- **Yes.** At FAR 8 the floor area is 16,000 m², which is at least 10,000 m², so this is an extra-large building. It is high-rise too once it is 23 m or taller (8 floors or more).
- MR 33 Cl.2 road and frontage:
  - The road is 12 m, at least 10 m: ✅.
  - The frontage is 40 m, at least 12 m: ✅.
  - Total floor area is at most 30,000 m², so the 18 m road rule doesn't apply: ✅. This still holds at FAR 9.6 (19,200 m²).

## 2. Setbacks for each edge
| Edge | Rule options | Governing | Setback |
|---|---|---|---|
| Front (road) | BMA 2544 Cl.50(2): road 10–20 m → 12/10 = 1.2 m from the road boundary. MR 33 Cl.4: 6 m from the public road | MR 33 | **6.0 m** |
| Left / right sides | Cl.54: openings 3 m (over 9 m tall). Cl.55: 2 m (over 15 m tall). MR 33 Cl.4: 6 m from neighbours | MR 33 | **6.0 m** |
| Rear | same as the sides | MR 33 | **6.0 m** |

- Buildable rectangle: **28 × 38 m = 1,064 m²**
- The ring around it: **936 m²**

## 3. Height envelope (BMA 2544 Cl.49)
- The rule: h(x) ≤ 2 × (12 + x), where x is the distance into the plot from the near road boundary. This is a sloping plane rising 2 m per metre from the far road line.
- **At the front building line (x = 6): 36.0 m**
- **At the rear building line (x = 44): 112.0 m**
- For each floor k, with top at 3.2k m, the front edge sits at x_k = max(6, 1.6k − 12).
  - **Floors 1–11 use the full 28 m depth.** Floor 11's top is at 35.2 m, which is at most 36 m.
  - Floor 12 (top 38.4 m) starts at x = 7.2 m and gives 28 × 36.8 = 1,030.4 m².
  - Each floor after that loses 1.6 m of depth, which is 44.8 m².
- Total envelope capacity with the rear line at x = 44: **24,069 m² over 34 floors**. That is more than FAR 9.6, so here FAR binds, not the envelope.

## 4. Maximum floor area
| | FAR | Total floor area |
|---|---|---|
| Base (gazette Cl.17(1)) | 8 | **16,000 m²** |
| With every bonus (Cl.57 caps the combined bonus at +20%) | 9.6 | **19,200 m²** |
| MR 33 Cl.5 ceiling (not binding) | 10 | 20,000 m² |

## 5. Open space required
| Rule | FAR 8 | FAR 9.6 |
|---|---|---|
| Zoning OSR ≥ 4% of total floor area (Cl.17(2)) | **640 m²** | **768 m²** |
| of which permeable and planted (≥ 50%) | **320 m²** | **384 m²** |
| MR 33 Cl.6 / BMA Cl.52(1): ≥ 30% of the plot | 600 m² | 600 m² |
| **Binding uncovered open space** | **640 m² (OSR)** | **768 m² (OSR)** |

Note: OSR binds here, not the 30%-of-plot rule. A smaller plot or a lower FAR would flip which one governs.

## 6. Front open space: BMA 2544 Cl.52(6) vs Cl.53

Interpretation call: D-015.
- **Cl.52(6) applies** to a condo: it covers any building over 2 storeys or 8 m. The only exception is residential of at most 3 storeys **not** on a public road. Since this is over 3 storeys, the requirement is **12 m**.
- **Cl.53 exempts** a building on a public road if its road-facing building line is longer than 1/8 of the building's outer perimeter and within 20 m of the road.
  - Here the façade is 28 m, more than 1/8 × 132 = 16.5 m, and it sits 6 m from the road, which is at most 20 m.
  - **So the exemption applies, and the front line stays at 6 m.**
- If the exemption were *not* used, the front line would be at 12 m: 28 × 32 = 896 m² per floor, 15 full-depth floors, FAR 8 reached at floor 19 (60.8 m). The checklist must show which path was taken.

## 7. Expected design-check results (what the checklist must say)

**G1-A: Fill the stepped envelope to FAR 8.**
- Ground footprint 1,064 m², 16 floors, 51.2 m tall.
  - The envelope steps back from floor 12.
  - FAR 8 is reached at floor 16, at 51.2 m.
- FAR ✅. Height plane ✅. Setbacks ✅. OSR area: the 936 m² uncovered is at least 640 ✅.
- **Permeable ❌.** MR 33 Cl.3 needs a 6 m fire-engine road all round the building, and the 6 m ring *is* that road. So 0 m² is left for planting against 320 m² required.
- The engine must catch this. It is the non-obvious interaction between the rules.

**G1-B: Same, but with an 8 m planted strip across the rear.**
- The strip is 40 × 8 = 320 m². The rear building line moves to x = 36, giving a ground footprint of 28 × 30 = **840 m²**.
- Floors 1–11 are 840 m² each, which totals 9,240 m². From floor 12 on, each floor is 28 × (48 − 1.6k).
- **FAR 8 is reached at floor 24, 76.8 m tall, with 16,229 m²** (the last floor trimmed to land exactly on 16,000).
- Every check ✅.
  - Permeable 320 ≥ 320.
  - Uncovered 2,000 − 840 = 1,160 m² ≥ 640.
  - The 6 m fire lane fits inside the 6 m ring.

## Other tests (to be derived during the build, same format)
- **G2: L-shaped plot.** For example, a 60 × 60 m square with a 30 × 30 m corner cut out, 12 m road on one long edge. The point is that the setback offset handles the reflex (inward) corner, and the height plane only follows the road edge.
- **G3: Thin triangle.** For example, a 60 m road edge, 80 m deep, apex angle under 30°. The point is that the 6 m inset collapses near the apex. The engine must return a smaller or empty envelope, never one that turns itself inside out, and it must reject a frontage under 12 m (MR 33 Cl.2).
