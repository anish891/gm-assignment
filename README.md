# Plot Envelope · Bangkok ย.10

Draw a plot on the map, mark the road it faces, pick a building type. The tool shows what the rules allow (setbacks, height plane, floor area, open space), the 3D space a building may fill among the real neighbouring buildings, and two concept designs that fit, each with a pass/fail checklist.

**Live:** https://gm-assignment-three.vercel.app

Scope: one zone, **ย.10 high-density residential** (Sukhumvit), under the rules in force today: the **2013 Bangkok Comprehensive Plan**, the **BMA Building Control Ordinance 2544** and **Ministerial Regulations 33 and 55**. It is a feasibility estimate, not a permit check.

![Allowed space on a real lot off Soi Sukhumvit 24, floors coloured by the rule that limits them](docs/01-envelope.jpg)

![Tower-on-podium design with its checklist, neighbours see-through](docs/02-tower-checklist.jpg)

![L-shaped plot: the reflex corner gets a 6 m round fillet; the height plane steps back from the road side only](docs/03-l-shape.jpg)

## Using it

1. **Plot.** A starter lot on Soi Sukhumvit 24 is loaded. Drag corners, drag a midpoint dot to add a corner, right-click a corner to delete it, or **Draw new plot** (click corners, double-click to close). **Find a place** searches Bangkok.
2. **Road.** Click the plot edge that faces the road. The width is filled in from OpenStreetMap and labelled when it is an estimate; type the real width if you have it.
3. **Building.** Condo (high-rise, MR 33 applies) or low-rise (under 23 m and 10,000 m²). Floor-to-floor height, and FAR bonuses (each capped, +20% combined).
4. **Read the result.** Right panel: what you can build, setbacks per edge and the rule that governs each, front open space route, open space, MR 33 gates, and every rule used with its source and confidence tag. Tabs switch to the two designs and their checklists.
5. **See each rule.** Untick setbacks / front open space / height plane to see what each one does to the 3D. **Copy link** shares the exact scenario.

Confidence tags: **V** verified in the legal text, **C** corroborated by two or more secondary sources, **S** single secondary source, **A** our assumption.

## How the envelope is computed

All of this is pure TypeScript in `src/engine/` (no UI code), working in local metres on a tangent plane at the site.

1. **Setbacks, per edge.** Each edge gets every candidate rule and the strictest wins: road edges take BMA Cl.50 (by road width: under 6 m → 3 m from the centre line, under 10 m → 6 m from the centre line, 10–20 m → 1/10 of the width, over 20 m → 2 m) against MR 33 Cl.4's 6 m for a condo. Other edges take MR 33 Cl.4 (condo) or BMA Cl.54/55 (low-rise).
2. **Buildable area** = the plot minus every point closer to an edge than that edge's setback. Each edge's "too close" zone is a capsule (the segment plus round ends), so reflex corners get the round fillet that distance-to-boundary implies (G2: 1,411.7 m², not the 1,440 m² a straight inset gives).
3. **Front open space.** BMA Cl.52(6) requires 12 m in front of a building over 3 storeys unless Cl.53 applies (road face > 1/8 of the perimeter and within 20 m of the road). The engine checks from the geometry whether any building line *can* come within 20 m. If not (a flag lot, G1-C), the 12 m band is imposed from the plot edge in front of the building.
4. **Height plane, per floor.** BMA Cl.49: height at a point ≤ 2 × its distance to the far side of the road. For floor k with its slab top at h, the floor is the buildable area intersected with the half-plane at least h/2 − W in from each road line. On two-road plots every road uses the widest road's width (MR 55 Cl.45/46).
5. **Floor area.** FAR 8 (gazette Cl.17), bonuses capped at +20% (Cl.57), MR 33's FAR 10 ceiling. The result is limited by whichever is smallest: FAR, the envelope's own capacity, or the low-rise size cap.
6. **Open space.** The larger of OSR 4% of floor area (half of it permeable and planted) and 30% of the plot.
7. **Designs** (`src/engine/schemes.ts`, in a Web Worker). Tower on podium and slab, each searched over one or two parameters for the most floor area that passes every check. Planting is reserved first, outside the 6 m fire lane (MR 33 Cl.3) and the 12 m access strip (Cl.2). Parking sits on the lowest floors (1 per 120 m², 30 m² each) and counts in gross floor area.

Every number lives in `src/rules/y10.ts` with its clause, source and confidence. Every call that wasn't obvious is in [`DECISIONS.md`](DECISIONS.md); sources are in [`research.md`](research.md).

## Site data

- **Map and roads:** OpenFreeMap vector tiles (OpenMapTiles schema, OpenStreetMap data).
- **Neighbouring buildings:** the same tiles' `render_height`. Where OSM has no height or levels, the height is estimated from the footprint (2, 4 or 8 floors) and drawn hatched. The legend counts how many of each.
- **Road width:** OSM `width` → `lanes` × 3.25 m + 2 m → typical for the road class, via Overpass. Every estimate is labelled. Around Sukhumvit, 0 of 25 roads sampled had a width tag.
- **Place search:** Photon (OSM geocoder), limited to Bangkok.

## Accuracy: golden tests

`tests/golden.md` holds hand derivations, made before the tests and checked with a separate script, never with the engine:

- **G1:** a 40 × 50 m rectangle.
  - **G1-A:** filling the envelope fails the planting check, because the 6 m fire lane leaves no room.
  - **G1-B:** a planted rear strip fixes it.
  - **G1-C:** a flag lot where Cl.53 is impossible.
- **G2:** an L-shaped plot.
- **G3:** a thin triangle (the setback collapses toward the apex) and a 10 m frontage (MR 33 fails, nothing buildable).
- **E1–E6:** a corner plot, roads under 10 m and 6 m, low-rise, the bonus cap, error states and sliver designs.

```bash
npm test
```

58 tests, including a continuity sweep (moving a corner 16 m never makes a design jump) and hostile shared links.

## Performance

- The envelope recomputes in about 3 ms on the main thread.
- The designs (about 30–130 ms, depending on the plot) run in a Web Worker, so dragging a corner stays smooth: about 10 ms of main-thread time per edit.
- 3D geometry is merged into a few meshes (about 16k vertices on the starter plot), costing about 1 ms of CPU per frame.

## Stack

Vite, React, TypeScript, MapLibre GL, Three.js (as a MapLibre custom layer), clipper2-js (boolean operations only; its offsetting is buggy, see D-020), zustand, vitest. Deployed on Vercel.

```bash
npm ci           # installs exactly what package-lock.json pins
npm run dev      # http://localhost:5173
npm test
npm run build
```

## Known limits

- **Zone:** ย.10 is assumed for the plot. There is no official zone layer in the tool (D-006).
- **Not modelled:** MR 55 Cl.45/46's 60 m limits, the Cl.49 exception for roads 80 m or wider, and the Cl.51 corner chamfer (D-032).
- **Assumptions:** the parking ratio rests on one secondary source; floor area per parking space and the 75% saleable share are assumptions (D-026).
- **Neighbours:** only within 450 m of the plot. They come from OSM and may be missing or out of date.
