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

**Verdict for G1: the Cl.53 exemption covers it, so the Cl.52(6) 12 m front open space does NOT apply. The front line stays at 6 m (set by MR 33).**

1. **Cl.52(6) is triggered.** A condo over 3 storeys is a building over 2 storeys or 8 m. The only exception, residential of at most 3 storeys not on a public road, doesn't fit. Over 3 storeys, the requirement is a **12 m** front open space.
2. **Cl.53 exempts a road-front building if both of these hold:**
   - (a) its road-facing building line is longer than 1/8 of the building's outer perimeter
   - (b) that line is no more than 20 m from the public road
3. **G1-A** (footprint 28 × 38 m):
   - perimeter = 2 × (28 + 38) = **132 m**; 1/8 × 132 = **16.5 m**
   - (a) road-facing side **28 m > 16.5 m** ✅
   - (b) distance to the road boundary = **6 m ≤ 20 m** ✅
   - → exempt.
4. **G1-B** (footprint 28 × 30 m):
   - perimeter = 2 × (28 + 30) = **116 m**; 1/8 × 116 = **14.5 m**
   - (a) 28 m > 14.5 m ✅
   - (b) 6 m ≤ 20 m ✅
   - → exempt.
5. Condition (a) also applies to every upper floor. Each floor's road-facing side stays 28 m wide while its depth shrinks, so (a) holds with even more margin as the building steps back. Condition (b) is checked at the ground-floor building line.
6. Counter-factual, if the exemption were *not* used:
   - the front line would be at 12 m, giving 28 × 32 = 896 m² per floor
   - 15 floors at full depth
   - FAR 8 reached at floor 19 (60.8 m)

**Why G1 can't be the failing case.** For a rectangular footprint w wide (facing the road) × d deep, (a) means w > (2w + 2d)/8, which simplifies to **d < 3w**. On a road-front rectangle the building can always sit 6 m back, so (b) holds. That means any reasonably compact building passes Cl.53. The plot itself has to put every possible building more than 20 m from the road, as in G1-C.

The checklist must name the route it took, for example: "Cl.52(6) waived via Cl.53: road face 28 m > 16.5 m (1/8 of the perimeter), 6 m from the road ≤ 20 m".

## 6b. G1-C: the exemption fails (flag lot), so the 12 m front open space must apply

**Input:**
- Same 12 m road, condo, ย.10, 3.2 m floor-to-floor height.
- The plot is a **flag lot**: an access neck **12 m wide × 30 m deep** on the road, leading to a body **40 × 50 m** behind it.
- With x measured from the road boundary, the neck runs from x = 0 to 30 and the body from x = 30 to 80.
- **Plot area = 360 + 2,000 = 2,360 m².**

**MR 33 Cl.2:**
- The side on the road is 12 m, at least 12 m ✅.
- The road is 12 m, at least 10 m ✅.
- The neck is the vacant 12 m strip reaching the building, which clause 2 paragraph 3 requires ✅.
- Total floor area is at most 30,000 m² at both FAR values (see below), so the 18 m road rule doesn't apply ✅.

**Cl.53 check, which fails by geometry:**
- No building fits in the neck: 12 m minus the 6 m MR 33 setback on each side leaves 0 m.
- The nearest any building line can be to the road is 30 (body edge) + 6 (MR 33) = **36 m > 20 m**, so condition (b) fails for every possible design.
  - Correction (hour 0.86, D-017): the engine found that the literal "6 m from other land" reading leaves a small wedge in the neck mouth, between the 6 m circles round the two neck corners. Its tip reaches **30 m** from the road, not 36. Still > 20 m, so the verdict holds, and the 12 m front band below removes the wedge.
- **→ Cl.52(6) applies. A 12 m front open space is required.**

**Envelope** (front open space measured from the body's front edge at x = 30):
| Edge | Setback | Governing rule |
|---|---|---|
| Front (body edge, x = 30) | **12 m → building line at x = 42** | BMA Cl.52(6), which beats MR 33's 6 m |
| Sides | **6 m** | MR 33 Cl.4 |
| Rear | **6 m → x = 74** | MR 33 Cl.4 |

- Footprint **28 × 32 m = 896 m²**. Perimeter **120 m**.
- Cl.52(6) continuity: the front open space runs 28 m along the building, which must be at least 1/6 × 120 = **20 m** ✅.
- It links to an internal road at least 6 m wide out to the public way: the neck is 12 m wide ✅.
- Height plane (Cl.49): **108 m at x = 42**, **172 m at x = 74**. So the plane does not bind below 33 floors, and every useful floor is the full 896 m².

**Floor area and open space:**
| | FAR 8 | FAR 9.6 |
|---|---|---|
| Max total floor area | **18,880 m²** | **22,656 m²** |
| Floors at 896 m² | 21.07 → **22** (top **70.4 m**) | 25.29 → **26** (top **83.2 m**) |
| OSR at 4% of floor area | **755.2 m²** | **906.2 m²** |
| Permeable at 50% | **377.6 m²** | **453.1 m²** |
| 30% of plot | 708 m² | 708 m² |
| Binding open space | **755.2 (OSR)** | **906.2 (OSR)** |

**Expected checklist for G1-C-1 (full 896 m² footprint, FAR 8):**
- Cl.52(6) ✅, with the checklist line "Cl.53 not available: nearest building line 36 m > 20 m".
- Uncovered 2,360 − 896 = 1,464 ≥ 755.2 ✅.
- **Permeable ❌.** The 6 m fire lane all round (MR 33 Cl.3) takes the box from x = 36 to 80, an area of 40 × 44 − 896 = 864 m². The only area outside it is the body strip from x = 30 to 36 (40 × 6 = 240 m²), minus the 12 × 6 = 72 m² paved link from the neck. That leaves **168 m² against 377.6 m² required**.

**Expected checklist for G1-C-2 (fix: a planted strip across the rear):**
- Shortfall is 377.6 − 168 = 209.6 m². Across the 40 m width that's a **5.24 m** strip, so the rear building line moves to **x = 68.76**.
- Footprint 28 × 26.76 = **749.3 m²**.
- FAR 8: 18,880 / 749.3 = 25.20 → **26 floors, top 83.2 m**. That's at most 108 m at the front line ✅.
- All checks ✅. Uncovered: 2,360 − 749.3 = 1,610.7 ≥ 755.2.

**What G1-C tests:**
1. The engine detects that Cl.53 is geometrically impossible, rather than relying on a toggle.
2. It switches the front setback from 6 m to 12 m, measured from the edge where the body starts. That edge is not the road edge, because the road edge is the neck.
3. The height plane is still measured from the road, not from the body edge.
4. The planted-area check still catches the fire-lane squeeze.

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

# Golden test G2: L-shaped plot (reflex corner)

Derived by hand at hour 1.42, numbers checked with a throwaway Python script that does **not** use the engine (numeric integration for the fillet).

## Input
- Plot: a 60 × 60 m square with the 30 × 30 m top-right corner cut out. Corners (0,0), (60,0), (60,30), (30,30), (30,60), (0,60). **Area 2,700 m².** The reflex (inward) corner is at (30,30).
- Road: 12 m on the bottom edge (y = 0, 60 m long). Condo, ย.10, 3.2 m floor-to-floor.

## Setbacks and the reflex corner
- Every edge: **6 m** (MR 33 Cl.4 beats Cl.50's 1.2 m on the road edge).
- The buildable area is every point at least 6 m from every edge. Near the reflex corner that is a distance to the **corner point**, not to the edge lines, so the inner corner gets a **round fillet of radius 6 m**.
  - Bottom band: x 6–54, y 6–24 → 48 × 18 = 864 m²
  - Left band: x 6–24, y 24–54 → 18 × 30 = 540 m²
  - Fillet: the 6 × 6 square at x 24–30, y 24–30 minus a quarter disc of radius 6 → 36 − 9π = **7.73 m²**
  - **Buildable = 1,411.7 m²**. A straight per-edge inset (mitred) would wrongly give 1,440 m², and claim 28.3 m² closer than 6 m to the neighbour at the notch.

## Height plane follows the road edge only
- h ≤ 2 × (12 + y). The notch edges are not roads and must not tilt the plane.
- Floor k is cut at y ≥ max(6, 1.6k − 12).
  - **Floors 1–11: 1,411.7 m²**
  - **Floor 12: 1,354.1 m²** (bottom band loses 1.2 m: 48 × 1.2 = 57.6)
  - **Floor 20: 739.7 m²** (y ≥ 20: 48 × 4 + 540 + 7.73)
  - **Floor 30: 324.0 m²** (only the left band above y = 36: 18 × 18)
  - Last floor 41 (7.2 m²). **Capacity 31,268 m² over 41 floors.**
- **FAR 8 → 21,600 m²**, reached at **floor 17 (54.4 m)**. FAR binds.

## Open space
- OSR 4% → **864 m²**, permeable **432 m²**, 30% of plot 810 m² → **OSR binds (864)**.
- MR 33 Cl.2: frontage 60 m, road 12 m ✅; 21,600 ≤ 30,000 ✅. Cl.53 route available (6 m from the road).

# Golden test G3: thin triangle (the inset collapses)

## G3-A: 40 m road edge, 80 m deep
- Corners (0,0), (40,0), (20,80). Road 12 m on the base. **Area 1,600 m². Apex angle 28.1°** (under 30°). Condo.
- All angles are acute, so the 6 m inset is a similar triangle about the incentre.
  - Inradius r = area / semi-perimeter = 1,600 / 102.46 = **15.62 m**. Scale (r − 6)/r = **0.6158**.
  - **Inset area 606.7 m²**: base 24.63 m at y = 6, apex at **y = 55.26** (pulled back 24.7 m from the plot apex).
- Height plane from the base road: floor area = 606.7 × ((55.26 − c)/49.26)², c = max(6, 1.6k − 12).
  - **Floors 1–11: 606.7 m²**; **floor 12: 577.5 m²**; **floor 30: 92.8 m²**; last floor 40.
  - **Capacity 12,747 m² < FAR 8's 12,800 m²**, so here **the envelope binds, not FAR**.
- MR 33 Cl.2: base 40 m ≥ 12 ✅.
- Every floor's region must be a positive-area subset of the one below. Never inverted, never growing.

## G3-B: 10 m road edge (frontage fails, nothing buildable)
- Corners (0,0), (10,0), (5,80). Road 12 m on the 10 m base.
- **Inradius 4.70 m < 6 m**, so the 6 m setbacks leave **no buildable area**.
- **MR 33 Cl.2 fails**: the side on the road is 10 m < 12 m.
- Expected: no floors, no designs, and both problems stated in words, not a crash or an empty screen.

# Edge cases (smaller hand checks)

## E1: Corner plot, two roads (wider road governs, D-019)
- G1's 40 × 50 plot, 12 m road on the bottom edge **and** a 20 m road on the left edge.
- Left edge setback: Cl.50 gives 20/10 = 2.0 m, MR 33 gives 6 m → **6 m**. All edges 6 m, base 28 × 38 = 1,064 m² as in G1.
- Both edges carry a plane using the **wider road, 20 m**: x ≥ 1.6k − 20 and y ≥ 1.6k − 20.
  - **Floors 1–16 full (1,064 m²)**; **floor 17: 26.8 × 36.8 = 986.2 m²**.
  - With the 12 m road alone the cut starts at floor 12 (1,030.4 m², G1). The wider road buys 5 floors before any step.

## E2: Road under 10 m, low-rise
- G1's plot, an **8 m** road, low-rise type.
- Road setback: Cl.50, road < 10 m → 6 m from the centre line → **6 − 4 = 2.0 m** from the boundary. MR 33 doesn't apply.
- Other edges: BMA Cl.54 openings above 9 m → **3 m** (beats Cl.55's 2 m).
- Base: (40 − 3 − 3) × (50 − 2 − 3) = **34 × 45 = 1,530 m²**.
- Height plane h ≤ 2(8 + y); low-rise cap 7 floors (22.4 m < 23 m). Floor 7 cut at y ≥ 3.2: **34 × 43.8 = 1,489.2 m²**.
- **Capacity 10,669 m²**, FAR 16,000, low-rise size cap < 10,000 → **limited by the low-rise cap**.
- As a **condo** on the same 8 m road: **MR 33 Cl.2 fails** (road < 10 m).

## E3: Road under 6 m
- Cl.50, road < 6 m → 3 m from the centre line. A 4 m road → **1.0 m** from the boundary (low-rise).

## E4: Bonuses
- Energy level 2 (+10%) plus rainwater +15% = 25% → **capped at +20%** (Cl.57).

## E5: Error states
- No road edge → error "Mark at least one plot edge as facing a public road."
- Fewer than 3 corners, or a crossing outline → error, no envelope.
- 10 × 10 m plot → setbacks leave no buildable area → a stated warning, no floors, no designs.
- The same plot drawn clockwise must give identical results (road index remapped).
