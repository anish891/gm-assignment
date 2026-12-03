# Decisions

Sources for every rule are in `research.md`. Hours are counted from the clock start (2026-12-02 17:51 UTC).

Format: the full form is Unclear / Options / Call / Why / Would change if. Entries that record a finding, or a set of facts rather than a choice between options, use a shorter Finding / Call form or a plain list. Entries are left as written at the time; later corrections are new entries that say what they amend.

## D-001: Which plan's numbers to use  (hour 0.1)
- Unclear: The brief says "the regulations", but Bangkok has a 2013 plan in force and a 2026 draft in the news.
- Options: A) 2013 plan only. B) Draft only. C) Both, with a toggle.
- Call: A. Draft values may appear later as a labelled "what if".
- Why: A developer's permit today is judged under 2013 rules. Draft numbers are still being petitioned and will change.
- Would change if: The 4th revision is gazetted before the review, or Silicon Bricks wants a forward-looking tool.

## D-002: Which zone  (hour 0.1)
- Unclear: The brief says "one zone, done properly" without naming one.
- Options: A) ย.8 (FAR 6). B) ย.10 (FAR 8, Sukhumvit). C) พ.5 (commercial core).
- Call: B, ย.10 high-density residential.
- Why:
  - It is the zone where a condo developer actually buys.
  - Its FAR is corroborated by two sources, while พ.5's 2013 values weren't found.
  - Sukhumvit has dense OSM building coverage for the 3D site.
- Would change if: Gazette values for ย.10 contradict the secondary source, or the client's plot is elsewhere.

## D-003: Building type  (hour 0.1)
- Unclear: "A building type (for example, a condo)" may mean one type or several.
- Options: A) Condo only. B) Condo + office + hotel. C) Condo + low-rise residential (under 23 m).
- Call: C. The two types share the zone but trigger different rule sets:
  - Condo / high-rise: MR 33 (6 m all round, 30% plot open space, 10 m road with 12 m frontage).
  - Low-rise (8–23 m): MR 55 Cl.50 (3 m sides) and Cl.33.
- Why: Switching between them visibly changes the envelope, which the brief asks for ("each rule visibly changes it"). Both are legal residential uses in a ย zone, so no use-matrix guessing is needed.
- Would change if: Time allows, in which case add office (10% open space, commercial).

## D-004: Unverified values  (hour 0.1)
- Unclear: The official BMA PDF is geo-blocked, so ย.10 OSR 4% rests on one secondary source.
- Options: A) Hard-code and hope. B) Make every number a sourced, editable rule with a confidence tag shown in the UI.
- Call: B.
- Why: The developer needs to see which numbers are law and which are best effort. It also lets a reviewer fix a value live without a redeploy.
- Would change if: The gazette text is obtained, in which case the tags flip to "verified".

## D-005: How the height rule is modelled  (hour 0.1)
- Unclear: MR 55 Cl.44 limits height by distance to the opposite road boundary. This could be read as one height cap or a sloping plane.
- Options: A) Flat cap = 2 × (road width + setback). B) A true sloping plane: at each point, h ≤ 2 × distance to the far road edge.
- Call: B. Each floor's allowed footprint = (setback polygon) ∩ (half-plane at least h/2 from the far road edge).
- Why: The text says "from any point". A slope is what the law draws, and it produces the stepped or sloped massing you see on Bangkok sois.
- Would change if: A Thai architect confirms that local practice applies it as a single cap.

## D-006: Zone boundary  (hour 0.1)
- Unclear: No official ย.10 GIS layer is reachable (BMA is blocked).
- Options: A) Hand-trace an approximate polygon. B) Treat the zone as a stated input, and centre the map on a known ย.10 area (Sukhumvit).
- Call: B. The UI states "Zone: ย.10 (assumed; verify on the BMA map)".
- Why: A traced-by-eye boundary would look authoritative and be wrong at the edges, which is worse than an honest assumption.
- Would change if: A reachable official GIS or WMS layer is found.

## D-007: The road input  (hour 0.1)
- Unclear: "The road it faces" could mean a name, a width, or the geometry.
- Options: A) A width number only. B) The user picks which plot edge(s) face the road, and enters each road's width.
- Call: B. Width is prefilled from the OSM `width` or `lanes` tag when available, and otherwise asked for.
- Why: Setbacks (Cl.41), the height plane (Cl.44), the corner rule (Cl.46) and frontage (MR 33 Cl.2) all need to know which edge is the road and how wide it is.
- Would change if: OSM widths turn out reliable enough to make the step fully automatic.

## D-008: Road-setback bands, and which law wins in Bangkok  (hour 0.2)
- Unclear: Whether the BMA Building Control Ordinance 2544 overrides MR 55 Cl.41 in Bangkok.
- Finding (primary text): Ordinance Cl.50 uses the **same bands**:
  - road < 6 m: 3 m from the centre
  - road < 10 m: 6 m from the centre
  - road 10–20 m: 1/10 of the width from the road boundary
  - road > 20 m: 2 m from the road boundary
  - It applies to buildings over 2 storeys or 8 m. Small residential buildings (≤ 3 storeys or 10 m, and ≤ 1,000 m²) are exempt.
- Where the two differ: open space is 30% of the **plot** (ordinance) versus 30% of the **largest floor** (MR 55). The ordinance adds Cl.52(6), a front open space of 6 or 12 m, and Cl.55, a 1 or 2 m clearance all round.
- Options: A) MR 55 only. B) The ordinance only. C) Apply every applicable rule and take the strictest at each point.
- Call: C. The checklist cites the exact clause for each line.
- Why: A permit has to pass all of them together (zoning plan + MR 33 + BMA ordinance). Taking the strictest is never wrong for a feasibility tool. MR 55 was written for areas without a local ordinance; in Bangkok, the ordinance and MR 33 are the operative texts.
- Would change if: A BMA official or architect confirms one specific rule is displaced, not just added to.

## D-009: What counts as floor area for FAR  (hour 0.2)
- Unclear: The 2013 gazette defines FAR as "floor area of every storey of every building" but never defines floor area. Does parking count?
- Finding: The Building Control Act's "floor" includes porches and balconies. Gazette Cl.54 exempts *bonus* public parking from FAR, which implies ordinary parking **counts**.
- Options: A) Net saleable area. B) Gross area of every floor, including parking, balconies and basements.
- Call: B. The UI shows gross floor area (GFA), saleable area (about 75–80% efficiency, labelled as an assumption) and parking area separately, so the totals add up.
- Why: B is what the permit check uses. Over-reporting buildable area to a developer is the expensive mistake.
- Would change if: A BMA permit practice note excludes basements, which would let below-grade parking come free.

## D-010: FAR bonus  (hour 0.2)
- Finding (gazette Cl.51–57): The bonuses that apply to a condo are affordable housing (Cl.52), rainwater retention (Cl.55, from +5%) and energy-efficient certification (Cl.56, levels 1–4 → +5 to 20%). The open-space and station-parking bonuses (Cl.53, 54) apply only to public buildings. **All bonuses combined are capped at +20% (Cl.57).**
- Options: A) Ignore bonuses. B) A single "+20% max" toggle. C) A toggle per bonus with its own limit, plus the combined cap.
- Call: C, off by default. Base FAR is 8, rising to at most 9.6 with every bonus.
- Why: A developer's first question is "what if I go green?". Showing which bonus buys how much floor area is real decision value, and the formulas are simple.
- Would change if: Time is short, in which case fall back to B.

## D-011: Condo size vs road width in ย.10  (hour 0.2)
- Finding (gazette Cl.17): ย.10 does **not** restrict residential buildings by size or road width. The 10 / 12 / 16 / 30 m gates apply to hotels, offices, commerce and so on. Residential size gates exist only in ย.1–ย.7.
- Correction: an earlier secondary source suggested a 10 m road gate for multi-unit residential. That applies to the lower zones, not ย.10.
- Call: The binding road gates for a ย.10 condo come from **MR 33 Cl.2**. A plot side of at least 12 m must abut a public road at least 10 m wide; if total floor area is over 30,000 m², the road must be at least 18 m. The checklist fails the scheme, not the zone, when these aren't met.
- Would change if: The building-type list grows to hotel or office, in which case add the Cl.17 gates (12 / 16 m, or 500 m from a station).

## D-012: ย.10 open space 4%: second source  (hour 0.2)
- Finding: Confirmed verbatim in the gazette, Cl.17(2): "ไม่น้อยกว่าร้อยละสี่" (no less than four percent). Two more conditions apply:
  - It may never be below the Building Control Act's minimum uncovered open space.
  - At least 50% of the open space must be permeable and planted.
- Call: The rule's confidence tag changes from "single secondary source" to "verified". The check is max(4% × GFA, 30% × plot under MR 33 Cl.6 and Ordinance Cl.52). For a tower, the 30%-of-plot rule usually governs, and the UI says which one binds.

## D-013: OSM buildings with no height  (hour 0.2)
- Unclear: Most OSM buildings worldwide have no height tag, and no Bangkok-specific coverage figure was found.
- Options: A) Skip them. B) A flat default. C) A tiered fallback, drawn so the user can see which buildings are estimated.
- Call: C.
  1. Use the `height` tag.
  2. Otherwise use `building:levels` × 3.2 m (a Thai residential floor-to-floor height of about 3.0–3.3 m; Mapbox uses 3 m).
  3. Otherwise estimate from the footprint: under 150 m² → 2 levels (shophouses and houses, common on sois); 150–1,000 m² → 4 levels; over 1,000 m² → 8 levels.
  - Estimated buildings render lighter and hatched, and the legend says "height estimated".
  - The script that bakes the data reports what share of buildings came from each tier, and that figure goes into the write-up.
- Why: Leaving them out makes a dense soi look empty. A silent default would mislead about shadowing and context. Being explicit is honest and cheap.
- Would change if: Overture Maps or Microsoft building heights for Bangkok turn out better than OSM. Check this during the data bake.

## D-014: Repo visibility  (hour 0.3)
- Unclear: The brief requires a public repo at submission, but other candidates' repos for this same task are public and easy to find.
- Options: A) Public from the start. B) Private until submission, then public.
- Call: B (Anish's call).
- Why: It keeps the work from being copied while it's in progress, and visibility can be flipped with one command.
- Would change if: Nothing. **Before submitting, run `gh repo edit anish891/gm-assignment --visibility public` and test the link in a private window.**

## D-015: Front open space, BMA 2544 Cl.52(6) vs Cl.53  (hour 0.37)
- Text, Cl.52(6), as extracted:

  > "อาคารสูงเกิน 2 ชั้นหรือสูงเกิน 8 เมตร ยกเว้นอาคารอยู่อาศัยสูงไม่เกิน 3 ชั้น ที่ไม่อยู่ริมทางสาธารณะ ให้มีที่ว่างด้านหน้ากว้างไม่น้อยกว่า 6 เมตร … ถ้าสูงเกิน 3 ชั้น ให้มีที่ว่างกว้างไม่น้อยกว่า 12 เมตร … ต้องต่อเชื่อมกับถนนภายในกว้างไม่น้อยกว่า 6 เมตรออกสู่ทางสาธารณะ"

  In short: buildings over 2 storeys or 8 m need a front open space of 6 m, or 12 m if over 3 storeys. It must run for at least 1/6 of the building perimeter and connect to an internal road at least 6 m wide. The only exception is residential of at most 3 storeys not on a public road.
- Cl.53, as extracted:

  > "อาคารอยู่ริมทางสาธารณะที่ไม่ต้องมีที่ว่างตามข้อ 52(3) และ 52(6) ต้องมีลักษณะ ดังนี้ แนวอาคารด้านที่ประชิดติดริมทางสาธารณะ ต้องมีความยาวมากกว่า 1 ใน 8 … ต้องห่างทางสาธารณะไม่เกิน 20 เมตร"

  In short: a building on a public road that skips the 52(6) space must have a road-facing line longer than 1/8 of its perimeter, within 20 m of the road.
- The PDF text layer drops some Thai vowel and tone marks (for example, "ชัน" for "ชั้น", storey). They are restored in the quotes above. The raw extraction is in the scratchpad and reproducible with pypdf.
- Applies to a ย.10 condo? **Yes.** A condo over 3 storeys is "อาคารสูงเกิน 2 ชั้น" (over 2 storeys), so 52(6) requires 12 m unless Cl.53 is met.
- Options: A) Always require 12 m (strictest). B) Use the Cl.53 route when it qualifies, and otherwise require 12 m.
- Call: B. The checklist names the route, for example: "Cl.52(6) waived via Cl.53: façade 28 m > 16.5 m, 6 m from road."
- Why: Cl.53 is explicit text, and applying A would understate yield by about 15% on typical road-front plots (G1: 896 vs 1,064 m² per floor).
- Would change if: A BMA permit officer or architect says Cl.53 is read differently, in which case default to A behind a toggle.
- Addendum (G1-C, flag lot): on a flag lot, Cl.53 is impossible, because no building line can come within 20 m of the road. In that case the 12 m front open space is measured from **the plot edge where the body meets the access neck**, not from the road edge. The neck itself is the 6 m+ internal road link that Cl.52(6) requires. This reading is an assumption. The alternative is to measure the 12 m from the road edge, which on G1-C changes nothing because the building already sits 36 m back. The engine must also find Cl.53 impossible from the geometry, not from a user toggle.

## D-016: Floor-to-floor height, and fire lane vs planting  (hour 0.37)
- Floor-to-floor is **3.2 m** (typical for a Thai condo). Height is measured to the top of the slab. It's editable in the UI.
- MR 33 Cl.3 requires a 6 m fire-engine road all round the building. It counts as uncovered open space for OSR, but **not as permeable**.
- Consequence (G1-A): a footprint that fills the 6 m ring leaves zero planting, which fails Cl.17(2)'s 50% permeable rule. The generator must reserve planted area *outside* the fire lane.
- Would change if: Grass-paver fire lanes are accepted as permeable in BMA practice, which would free up yield.

## D-017: How setbacks become a polygon, and the flag-lot wedge  (hour 0.86)
- Unclear: "6 m from other people's land" (MR 33 Cl.4) can be drawn as each edge's line moved inward, or as true distance from the boundary.
- Options: A) Offset each edge line and intersect (exact for convex plots, wrong at reflex corners). B) Plot minus a capsule (segment + round ends) of each edge's own setback.
- Call: B. It is the literal reading (distance to the boundary), handles reflex corners and mixed setbacks per edge.
- Finding: on G1-C, B leaves a wedge in the neck mouth between the 6 m circles round the two neck corners. Its tip reaches 30 m from the road, not the 36 m in golden.md. The Cl.53 verdict is unchanged (30 > 20), and the 12 m front band removes the wedge, so the envelope is identical. golden.md updated; the test asserts 30–31 m.
- Front band reference (Cl.52(6) when Cl.53 is impossible): the frontmost plot edge that faces the same way as the road and lies in front of the buildable area (the body's front edge). Fallback: buildable front minus the side setback.
- Would change if: a permit officer reads Cl.4 as a straight offset per edge, or the wedge matters on a real plot (then add a minimum building width, e.g. 3 m opening).

## D-018: Fire lane and access strip geometry  (hour 0.86)
- Unclear: Where the MR 33 Cl.3 6 m fire lane and the MR 33 Cl.2 12 m vacant strip go, and their corner shape. Both decide the permeable check.
- Call: fire lane = the footprint offset 6 m with square corners, clipped to the plot. Access = a 12 m strip from the middle of the widest road edge, straight in until it meets the lane. Both are paved; permeable = plot − footprint − lane − access.
- Why: square corners are conservative (a truck has to turn there) and reproduce the golden numbers (G1-C: 864 m² lane, 432 m² access, 168 m² left). Round corners would add about 31 m² of planting.
- Would change if: grass-paver lanes count as permeable (D-016), or the client's architect routes access along a side.

## D-019: Height plane with more than one road  (hour 0.86)
- Unclear: BMA Cl.49 says "the nearest public road"; MR 55 Cl.45/46 lets a corner or two-road plot use the wider road.
- Call: every road edge gets its own sloping plane, each using the widest road's width, and a floor must satisfy all of them (intersection). One road = exactly Cl.49.
- Why: "nearest" means the smallest distance, so the strictest plane at each point; Cl.45/46 then lifts the narrower road to the wider width. The 60 m limits in Cl.45/46 are not modelled yet (M5).
- Would change if: a corner-plot test case shows local practice uses only the wider road's plane.

## D-020: Don't use clipper2-js offsetting  (hour 0.86)
- Finding: `Clipper.InflatePaths` in clipper2-js 1.2.4 returns rings with vertices out of order at mitred and square corners (a 28 × 30 rectangle offset by 6 came back as a 1,225 m² bowtie instead of 1,680 m²). It also inflates open paths by delta/2 per side, not delta.
- Call: keep clipper2's boolean ops (they check out against every golden area) and build capsules and mitred offsets from primitives: rectangles, circumscribed 48-gon discs, corner quads, unioned.
- Would change if: a fixed clipper2-js release, or a switch to a WASM Clipper2 build.

## D-021: Condo type always triggers MR 33  (hour 0.86)
- Unclear: MR 33 applies to buildings ≥ 23 m or ≥ 10,000 m². A condo on a small plot could in theory stay under both.
- Call: the condo type is modelled as high-rise, so MR 33 always applies; the low-rise type (D-003) covers the under-23 m, under-10,000 m² case and is capped at both thresholds.
- Why: keeps each type's rule set fixed and explainable; a small condo is exactly what the low-rise type is for.

## D-022: Where the road width comes from  (hour 1.05)
- Finding: the OpenFreeMap vector tiles carry the road class but no `width` or `lanes`. An Overpass sample of 25 named roads round Sukhumvit Soi 24–39 had **0** `width` tags and **11** `lanes` tags. Overpass also timed out from the browser twice during testing ("at capacity").
- Options: A) Overpass only. B) Ask the user every time. C) Instant estimate from the tile's road class, refined by Overpass tags when it answers, always editable.
- Call: C. Order: OSM `width` tag → `lanes` × 3.25 m + 2 m kerbs → class default (primary 30, secondary 20, tertiary 12, minor 8, service 6). Every value that isn't a tag or typed by the user is labelled "estimate" in the panel and "(est.)" on the map.
- Why: the width changes setbacks, the height plane and the MR 33 Cl.2 gate, so the user must see when it's a guess. Class defaults err narrow, which is conservative for the height plane.
- Note: the legal width is the public road reserve, boundary to boundary. OSM `width` usually means the carriageway, so even a tagged value can understate it.
- Would change if: a BMA road-reserve layer is found, which would make this exact.

## D-023: Context buildings and their heights  (hour 1.13)
- Unclear: D-013 wanted three height tiers (tag / levels / footprint estimate), but the OpenFreeMap tiles only carry `render_height`, which OpenMapTiles fills as `height`, else `building:levels` × 3.66, else 5.
- Options: A) Use the style's own extrusions. B) Bake an Overpass extract with raw tags. C) Draw context in Three.js from the tiles, reading `render_height` = 5 with no base as "no data".
- Call: C. Tag and levels can't be told apart from tiles, so they count as one tier ("OSM height"); "no data" buildings get the D-013 footprint estimate (< 150 m² → 2 floors, ≤ 1,000 → 4, else 8, at 3.2 m) and are drawn hatched. The style's `building-3d` layer is hidden; the 2D footprints stay.
- Context radius 450 m from the site origin. A building is hidden when more than 30% of its footprint lies inside the plot (the plot is being redeveloped).
- Live count shown in the legend. On the starter plot, 48 neighbours: 44 from OSM, 4 estimated.
- Why: B depends on Overpass, which timed out during testing (D-022). A can't hide buildings on the plot or mark estimates.
- Would change if: Overture or Microsoft heights for Bangkok prove better (the D-013 check), or the levels × 3.66 vs 3.2 difference matters for shading.

## D-024: How the envelope is drawn  (hour 1.13)
- Call: one translucent slab per floor (88% of the floor height, so floors read as floors). Colour by what limits that floor: blue = setbacks, purple = Cl.52(6) front open space, orange = the Cl.49 height plane cuts it. Floors beyond the floor needed to reach max floor area are ghosted grey: allowed, but not buildable under FAR.
- The engine and the 3D scene share one local origin that only moves when the plot moves more than 300 m, so context buildings aren't rebuilt on every drag frame (they are rebuilt 120 ms after the last edit).
- Measured: edit → repaint about 33 ms median in dev (two animation frames, engine about 3 ms).
- Why: the brief asks that "each rule visibly changes it"; colour per limiting rule plus the three rule toggles shows that directly.

## D-025: Which designs, and how they're generated  (hour 1.38)
- Unclear: the brief asks for "at least two designs that fit" but not which typologies or how close to FAR.
- Options: A) Fixed templates scaled to the plot. B) Typologies with one or two free parameters, searched for the most floor area that passes every check.
- Call: B, two typologies that a Bangkok condo developer actually builds:
  - **Tower on podium.** Podium on the whole buildable base, as many storeys as the parking needs (D-026, at most 10). Tower at least 6 m behind the podium front, plate at most 1,200 m², flush with the podium sides or stepped in 3 m (both tried, the better kept). The tower's setback is searched.
  - **Slab.** A 20 m deep bar (double-loaded corridor) across the full width, stepping back under the height plane. Its distance from the road is searched.
  - Both reserve planting first: the smallest strip off the far side of the base that leaves enough permeable ground outside the fire lane and access (the G1-A lesson). The strip is sized for the floor area actually reached, re-run until it settles (needs less planting if FAR isn't reached).
- Result on G1: tower 15,355 m² (96% of FAR, the 6 m tower setback costs 4%), slab 15,770 m² (99%). On the 70 × 90 plot both reach 100%.
- Why: a developer compares typologies, not one "optimal" blob. Showing that the tower loses 4% on a small plot is itself useful.
- Bug found and fixed: the 3 m podium step originally switched on at a 30 m width threshold, so a 3 m corner nudge dropped the tower by 30%. Both options are now evaluated. A continuity test sweeps a corner across 16 m and requires < 5% change per metre.
- Would change if: a client gives target unit mixes or a plate size, or an architect prefers an L or courtyard as the second option.

## D-026: Parking and saleable area  (hour 1.38)
- Finding: Bangkok condos need 1 car space per 120 m² of floor area under MR 7 (JLL research; the MR 7 text itself not checked, so tagged S). Floor area per space with aisles and ramps: 30 m², benchmarked on the gazette's Cl.54 cap (tagged A, assumption).
- Call: parking goes on the lowest floors until the requirement is covered. It counts in gross floor area (D-009). Saleable = 75% of the residential floor area (D-009, tagged A).
- Consequence: about 25% of a condo's floor area is parking. GFA = parking + residential is shown line by line, with the per-floor table summing to GFA.
- Would change if: MR 7's text gives a per-unit rule (e.g. one space per unit ≥ 60 m²), or the draft plan's parking exemption near rail stations is enacted.

## D-027: Designs run in a Web Worker  (hour 1.38)
- Finding: generating both designs takes 10–30 ms. Done inline, edit → repaint rose to 57 ms median with a design on screen.
- Call: the envelope stays on the main thread (about 3 ms); designs run in a worker, only the latest answer is kept, and the 3D massing rebuilds only when a new design arrives.
- Measured after: main-thread time per edit 10 ms median, 19 ms p90 (dev build).

## D-028: Fire lane fit test uses true distance  (hour 1.38, amends D-018)
- Finding: the square-cornered fire lane (kept for counting paved area, D-018) pokes outside the plot at acute corners even when every point of the building is 6 m inside. On a slightly skewed starter lot that made every tower "fail" the fire lane.
- Call: "does a 6 m lane fit" is tested with a round, true-distance offset; the square shape is still used to count paved area.

## D-029: Cl.52(6) met directly when a design is set back  (hour 1.38)
- Call: a design further than 20 m from the road can't use the Cl.53 waiver, but passes if its own front open space is at least the required depth and runs along at least 1/6 of its perimeter. The checklist names which route was used.

## D-030: Minimum floor plate for a design  (hour 1.5)
- Finding: on a 10 × 10 m low-rise plot the generator returned a "passing" slab with 0 floors and a 7-floor tower of 21 m² plates.
- Call: a design must have at least one floor, and every floor at least **80 m²** (about one unit plus a stair and lift core; assumption). If nothing fits, the panel says "No design fits" instead of showing a fake pass. Regression test E6.
- Would change if: the client builds micro-units or townhouses, where smaller plates make sense.

## D-031: G3 shape, and what the plan got wrong  (hour 1.5)
- Unclear: PLAN.md asked for a "60 m road edge, 80 m deep, apex under 30°" triangle, but that triangle's apex is 41°.
- Call: G3-A uses a 40 m road edge, 80 m deep (apex 28.1°), and G3-B a 10 m edge (frontage fail, inradius 4.7 m < 6 m). Both derived by hand in golden.md before the tests were written.
- Finding: G3-A's envelope (12,747 m²) is just under FAR 8 (12,800 m²), so it also tests the "envelope binds" path.

## D-032: Corner and two-road plots, what's not modelled  (hour 1.5)
- Modelled (D-019): every road edge gets its own plane at the widest road's width (E1: a 20 m side road delays the first step from floor 12 to floor 17 on G1's plot).
- Not modelled: Cl.45/46's limits (roads at most 60 m apart, building at most 60 m along the wider road), Ordinance Cl.49's 80 m-road exception, and the Cl.51 4 m corner chamfer for 3–8 m roads. On a corner plot the UI should say this; it's on the list for M6.
- Would change if: a test plot hits one of those limits.

## D-033: Error states are shown, not hidden  (hour 1.5)
- Call: an outline that crosses itself, no road edge or fewer than 3 corners → red banner on the map plus the reason in the panel. Setbacks leaving nothing → "Nothing can be built here", with the governing setback and the plot width needed, plus a hint to try low-rise. The setback table stays visible so the user can see why.
- Clockwise plots and repeated corners are handled (tests E5).

## D-034: Shareable link, validated  (hour 1.66)
- Call: the plot, roads, type, floor height, bonuses, rule toggles and open tab are encoded in the URL hash (`#s=…`), updated 300 ms after the last change with `replaceState` (no history spam). "Copy link to this plot" copies it.
- A pasted link is untrusted input: every field is range-checked and anything invalid falls back to the default (tests: bad longitude, missing edges, negative widths, unknown type, an HTML string as a road name, which is only ever rendered as text).
- Why: a developer sends a plot to a partner or an architect; the reviewers can also link to the case that breaks it.

## D-035: Place search, Bangkok only  (hour 1.66)
- Call: Photon (OSM geocoder, allows browser requests), bounded to the Bangkok metro box. Only the typed text is sent. Away from the plot, the style's own 3D buildings come back on, because our neighbours are drawn only within 450 m of the plot.
- Why: the brief's input is "the plot, its location or zone". The zone stays an assumption (D-006), stated in the panel.

## D-036: Polish for a client  (hour 1.66)
- **See-through neighbours** toggle: the tall Sukhumvit neighbours hide the envelope from most angles.
- **Rules used** list: every number with clause, source and confidence (V/C/S/A), filtered by building type.
- **Header disclaimer:** "Feasibility estimate for early decisions, not a permit check."
- **Bundle:** MapLibre (296 kB gzipped) and Three.js (142 kB) split from the app (108 kB) so they download in parallel and cache across deploys. Unused turf removed.
- **Measured:** about 1 ms CPU per 3D frame (p90 about 3 ms), about 16k vertices; the main-thread edit cost is unchanged (D-027).

## D-037: Rule toggles are visual only  (hour 2.66, from the pre-release audit)
- Unclear: what the "show each rule's effect" toggles should do to the designs.
- Options: A) designs follow the toggled envelope (old behaviour) B) designs always use every rule, toggles only change the drawn envelope C) remove the toggles
- Call: B, plus a banner naming any rule switched off; front-open toggle disabled on Cl.53-route plots, where it changes nothing.
- Why: with A, switching off the height plane let both G1 designs "pass" while 1,613 m² and 6,720 m² over the real plane, and the setting travels in share links. The brief asks to see each rule's effect, not to drop rules.
- Would change if: a client wants "what if this rule were waived" studies; then designs follow the toggles but the checklist marks the waived rule as waived, never as passed.

## D-038: Audit follow-ups: what's drawn is what's counted  (hour 20.5, from the pre-release audit)
- Unclear: three places where a check could pass without the design or input earning it.
- Options per item: A) keep and disclose in the UI B) change the behaviour.
- Call: B for all three.
  - **FAR:** the top floor is cut back at the rear (away from the access road) until the total lands on max floor area, and the FAR check measures the floors as drawn. Before, the count was capped but the full floor was drawn, so the check could never fail (G1-B drew 16,229 m² against 16,000).
  - **Unknown road width:** when no OSM data is found, the 10 m placeholder no longer passes MR 33 Cl.2 (≥ 10 m). The check fails with "road width unknown: enter it" until the user types a width.
  - **Typed road width:** limited to 1–120 m, the same range a shared link accepts. Before, 1,000,000 m was accepted and erased the height plane.
- Also: `.npmrc` sets `legacy-peer-deps` so npm stops auto-installing clipper2-js's Angular peer dependencies (never imported). `npm audit` went from 2 high and 1 moderate to 0.
- Why: the brief says "we will try to break it". A check that can't fail, or a placeholder that passes a legal gate, is the easiest thing to break.
- Would change if: a client prefers the top floor trimmed at the front, or a partial top floor is not buildable. Then use one fewer floor instead.

## D-039: Audit low-severity fixes  (hour 20.7, from the pre-release audit)
- Finding: a set of small failure modes, none reachable in normal use, all cheap to close before reviewers "try to break it".
- Call:
  - **Nothing hangs.** The design worker answers with an error instead of throwing, and `onerror` settles the panel. Road lookups settle on any failure and follow the road when corners are added or removed (lookup id, not edge index). Place search gives up after 8 s.
  - **Failures are visible.** A banner shows when map tiles don't load.
  - **The engine guards its own door.** Non-finite corners, NaN/zero/negative road widths, a road on a missing edge, and a zero-length road edge are errors. Floor height falls back to 3.2 m everywhere, including design heights. Share links reject plots wider than about 2 km. An OSM `width` tag outside 2–120 m is ignored.
  - **Cleanup.** Editor window listeners are removed on destroy. Shared materials and the stripe texture are disposed with the layer. The Overpass abort relay is removed after each request.
  - **Hygiene.** The G1 height-plane test reads the engine's floors instead of a formula in the test. No test console output. `.gitignore` allows a future `.env.example`. `vercel.json` adds nosniff, referrer and permissions headers; CSP is left out because MapLibre's blob workers would need a hand-tuned policy. `@types/three` moved to devDependencies.
- Would change if: a reviewer needs the app embedded in a frame with a CSP. Then write and test a CSP against MapLibre and Three.js.
