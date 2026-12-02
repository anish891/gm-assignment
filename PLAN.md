# Build plan

For the build session. Read `brief.md`, `research.md`, `DECISIONS.md` and `tests/golden.md` first.

## Ground rules
- Live: https://gm-assignment-three.vercel.app (Vercel project `gm-assignment`, CLI already linked).
- Repo: `anish891/gm-assignment`, which is **private until submission** (D-014).
- **Deploy after every milestone** with `vercel deploy --prod --yes`. Then open the live URL in a private window: the map must render and the console must show no errors.
- Every new call or assumption goes into `DECISIONS.md`. Check `time_left` before stamping it.
- The access key lives only in `.env.local`. Before each commit, confirm `git grep --cached` finds no key.
- Stack: Vite + React + TypeScript, MapLibre (OpenFreeMap tiles), Three.js, turf, clipper2-js, zustand.
  - Already set up: MapLibre's worker is wired through `setWorkerUrl` and `optimizeDeps.exclude`. Don't undo either.

## Milestones

### M1: Rules engine, pure TypeScript (no UI)
- `src/rules/`. Each rule is data with these fields: value, unit, clause, source, confidence (V/S/C), and whether it applies to condo or low-rise.
- `src/engine/`. Input: plot polygon (local metres), road edges with widths, building type, bonus toggles, floor-to-floor height. Output:
  - the setback for each edge, plus which rule governs it
  - the buildable polygon (inset per edge with clipper2)
  - an envelope profile per floor: footprint(k) = inset polygon ∩ half-plane {dist to far road line ≥ h_k/2}. For two roads or a corner, use the wider road (Cl.45/46, D-005).
  - max floor area at base FAR and with bonuses, open-space requirements (OSR, 30% of plot, permeable), MR 33 applicability, and the Cl.52(6) / Cl.53 route
- **Tests:** vitest unit tests that reproduce **every bold number in G1**, including the G1-A permeable fail and the G1-B pass.
- Done when `npm test` is green on G1-A, G1-B and G1-C (G1-C: Cl.53 fails, so the 12 m front open space applies).

### M2: Plot and road input on the map
- Draw the polygon on the map: click vertices, drag to edit, double-click to close. A starter plot sits on a real Sukhumvit soi.
- Click an edge to mark it as a road. Prefill the width from the nearest OSM road's `width` or `lanes` tags (D-007), and let the user override it.
- Convert lng/lat to local metres with a local tangent plane at the plot centroid.
- Reject self-intersecting polygons with a clear message.
- **Deploy.**

### M3: 3D site and envelope
- Three.js as a MapLibre custom layer, so the plot sits among the real buildings and roads.
  - Context buildings come from the vector tiles' height data. Use the D-013 fallback, and draw estimated heights hatched.
  - Context buildings that fall inside the plot are hidden.
- Draw the envelope as stacked floor slabs, translucent, colour-coded by the rule that cuts each one (setback / height plane).
- Add a toggle to show each rule's effect in turn ("each rule visibly changes it").
- **Live:** any edit to the plot, road or type recomputes in under 50 ms, with no reload. Debounce the drag.
- **Deploy.**

### M4: Designs and checklists
- At least two generated schemes inside the envelope:
  - **Tower on podium:** a stepped podium, then a tower set back behind the height plane.
  - **Slab / bar:** a long block parallel to the road, stepped to the plane.
  - Optional third: L or courtyard.
- Each scheme reserves a fire lane and a planted area (D-016) and lands on FAR as closely as it can.
- Each scheme has a pass/fail checklist: one line per rule, with the clause reference, the required value and the actual value.
- Floor areas must add up: GFA = Σ floors, and the saleable and parking split is shown (D-009).
- **Deploy.**

### M5: Harder inputs and edge cases
- **G2, L-shaped plot:** derive by hand into `tests/golden.md`, then add the unit test. Check reflex corners and that the height plane follows only the road edge.
- **G3, thin triangle:** the inset collapses near the apex. The result must be empty or reduced, never inverted. Frontage under 12 m → MR 33 fail.
- More cases: a corner plot on two roads (wider road governs), a road under 10 m (6 m from the centre line), the low-rise type (under 23 m and under 10,000 m², so MR 33 doesn't apply and Cl.54/55 setbacks apply instead), and the bonus toggles.
- Error states: empty envelope, plot too small, road missing.
- **Deploy.**

### M6: Polish
- Client-ready layout: a left panel (inputs), a centre 3D view, and a right panel (rules, numbers, checklist).
- Each rule shows its confidence tag and source.
- Performance: a mid laptop should hold 60 fps. Merge geometry and dispose of old meshes.
- README with screenshots or a GIF, and a "How the envelope is computed" section.
- **Deploy.** Then hand over to the write-up (Anish writes the prose).

## Checkpoints
| When | Check |
|---|---|
| End of M1 | `time_left`. G1 is green. |
| End of M3 | `time_left`. A live URL that does the main thing, on 1 real plot. |
| End of M5 | G1, G2 and G3 green. Works on 3+ inputs. |
| Before submission | Repo set to public, all links tested in a private window, `time_left` checked. |
