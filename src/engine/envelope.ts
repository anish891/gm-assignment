// Plot + roads + building type → setbacks, buildable polygon, per-floor envelope, FAR and open space.
// Pure TypeScript: no DOM, no React, no map. Every number comes from src/rules.
import { LOWRISE_MAX_GFA, LOWRISE_MAX_HEIGHT, ROAD_BANDS, RULES, type BuildingType, type RuleId } from '../rules/y10'
import {
  area, capsule, ccw, difference, dot, halfPlane, intersect, isSelfIntersecting, len, norm, regionToSegment,
  sub, union, vertices, type Region, type Ring, type Vec2,
} from './geom'

export interface RoadInput {
  /** Plot edge index i (from plot[i] to plot[i+1]) that faces this road. */
  edge: number
  /** Road width, boundary to boundary, in metres. */
  width: number
  name?: string
  /** True when the width is a placeholder (no OSM data): it can't be used to pass MR 33 Cl.2. */
  widthUnknown?: boolean
}

export interface Bonuses {
  /** Cl.52 affordable housing, 0–0.2 */
  affordable: number
  /** Cl.55 rainwater retention, 0 or 0.05–0.2 */
  rainwater: number
  /** Cl.56 energy certification level 0–4 (+5% each) */
  energyLevel: number
}

export interface SiteInput {
  /** Plot outline in local metres (x east, y north). Any orientation; no closing vertex. */
  plot: Ring
  roads: RoadInput[]
  type: BuildingType
  /** Floor-to-floor height in metres (D-016: 3.2). */
  floorHeight: number
  bonuses: Bonuses
  /** Switch individual rule groups off to show what each one does (UI "each rule" toggle). */
  apply?: Partial<Record<'setbacks' | 'heightPlane' | 'frontOpen', boolean>>
}

export const NO_BONUS: Bonuses = { affordable: 0, rainwater: 0, energyLevel: 0 }

export interface SetbackCandidate {
  rule: RuleId
  clause: string
  value: number
  note: string
}

export interface EdgeSetback {
  index: number
  a: Vec2
  b: Vec2
  length: number
  /** Unit normal pointing into the plot. */
  inward: Vec2
  road?: RoadInput
  setback: number
  governing: SetbackCandidate
  candidates: SetbackCandidate[]
}

export type CutBy = 'setbacks' | 'frontOpen' | 'heightPlane'

export interface FloorEnvelope {
  k: number
  /** Top of slab, metres above road level. */
  top: number
  region: Region
  area: number
  cutBy: CutBy
}

export interface Check {
  id: string
  label: string
  clause: string
  required: string
  actual: string
  pass: boolean
}

export interface FrontOpenSpace {
  applies: boolean
  depth: number
  /** 'cl53': waiver possible (design must still meet the 1/8 face test). 'cl52-6': band imposed. */
  route: 'cl53' | 'cl52-6' | 'n/a'
  roadEdge?: number
  /** Closest any building line can get to a road, after setbacks. */
  nearestToRoad: number
  /** Inward distance from the road line where the building may start, when the band is imposed. */
  lineFromRoad?: number
  note: string
}

export interface OpenSpaceReq {
  gfa: number
  osr: number
  permeable: number
  plot30: number
  binding: number
  governs: 'OSR' | '30% of plot'
}

export interface Envelope {
  input: SiteInput
  plot: Ring
  plotArea: number
  edges: EdgeSetback[]
  /** Plot minus per-edge setbacks. */
  setbackRegion: Region
  /** setbackRegion minus the front open space band if imposed: the ground-floor limit. */
  base: Region
  baseArea: number
  front: FrontOpenSpace
  governingRoadWidth: number
  floors: FloorEnvelope[]
  capacity: number
  maxFloors: number
  far: {
    base: number
    bonusPct: number
    withBonus: number
    mr33Ceiling: number | null
    effective: number
    maxGfaBase: number
    maxGfa: number
    /** What finally limits floor area: FAR, the envelope, or the low-rise size cap. */
    limitedBy: 'FAR' | 'envelope' | 'low-rise cap'
    achievableGfa: number
  }
  openSpace: { base: OpenSpaceReq; withBonus: OpenSpaceReq }
  mr33: { applies: boolean; why: string; checks: Check[] }
  errors: string[]
  warnings: string[]
}

const fmt = (n: number, d = 1) => n.toLocaleString('en-US', { maximumFractionDigits: d, minimumFractionDigits: 0 })

const fmtSb = (edges: EdgeSetback[]) => {
  const v = [...new Set(edges.map((e) => fmt(e.setback)))]
  return v.length === 1 ? `${v[0]} m` : `${v.join(' / ')} m`
}

/** BMA Cl.50 / MR 55 Cl.41 road setback, as distance from the near road boundary. */
export function roadBandSetback(width: number): { value: number; note: string } {
  const found = ROAD_BANDS.findIndex((b) => width < b.below)
  const i = found < 0 ? ROAD_BANDS.length - 1 : found // NaN matches no band; the caller reports it as an error
  const b = ROAD_BANDS[i]
  const lo = i > 0 ? Math.round(ROAD_BANDS[i - 1].below) : 0
  const hi = Math.round(b.below)
  const range = !isFinite(b.below) ? `> ${lo} m` : lo ? `in ${lo}–${hi} m` : `< ${hi} m`
  if (b.centre !== undefined) return { value: Math.max(0, b.centre - width / 2), note: `road ${fmt(width)} m ${range} → ${b.centre} m from centre line` }
  if (b.fraction !== undefined) return { value: width * b.fraction, note: `road ${fmt(width)} m ${range} → 1/${Math.round(1 / b.fraction)} of width` }
  return { value: b.fixed!, note: `road ${fmt(width)} m ${range} → ${b.fixed} m from boundary` }
}

export function openSpaceRequired(gfa: number, plotArea: number): OpenSpaceReq {
  const osr = RULES.osr.value * gfa
  const plot30 = RULES.mr33PlotOpen.value * plotArea
  return {
    gfa,
    osr,
    permeable: RULES.permeable.value * osr,
    plot30,
    binding: Math.max(osr, plot30),
    governs: osr >= plot30 ? 'OSR' : '30% of plot',
  }
}

export function bonusPct(b: Bonuses): number {
  const sum = Math.min(b.affordable, RULES.bonusAffordable.value) + Math.min(b.rainwater, RULES.bonusRainwater.value) +
    Math.max(0, Math.min(4, Math.round(b.energyLevel))) * RULES.bonusEnergy.value
  return Math.min(RULES.bonusCap.value, sum)
}

/** Signed inward distance of p from a road edge's line. */
const inwardDist = (e: EdgeSetback, p: Vec2) => dot(sub(p, e.a), e.inward)

const MIN_RING = 0.01 // m², drop slivers from boolean ops
const clean = (r: Region): Region => r.filter((ring) => Math.abs(area([ring])) > MIN_RING)

export function computeEnvelope(input: SiteInput): Envelope {
  const errors: string[] = []
  const warnings: string[] = []
  const apply = { setbacks: true, heightPlane: true, frontOpen: true, ...input.apply }
  const fh = input.floorHeight > 0 && Number.isFinite(input.floorHeight) ? input.floorHeight : 3.2

  // Normalise to CCW so the left normal of each edge points into the plot. Road edge indices follow.
  // A non-finite coordinate would poison every polygon operation downstream, so stop at the door.
  const finite = input.plot.every((p) => Number.isFinite(p.x) && Number.isFinite(p.y))
  const raw = finite ? input.plot : []
  const flipped = raw.length >= 3 && area([raw]) < 0
  const plot = ccw(raw)
  const n = plot.length
  const mapEdge = (i: number) => (flipped ? (n - 2 - i + n) % n : i)
  const roads = input.roads.map((r) => ({ ...r, edge: mapEdge(r.edge) }))

  if (!finite) errors.push('The plot has a corner with an invalid position. Redraw the plot.')
  else if (n < 3) errors.push('The plot needs at least 3 corners.')
  else if (isSelfIntersecting(plot)) errors.push('The plot outline crosses itself. Move a corner so the edges do not cross.')
  if (!roads.length) errors.push('Mark at least one plot edge as facing a public road.')
  for (const r of roads) {
    if (!Number.isFinite(r.width) || r.width <= 0) errors.push('A road width is missing or not a positive number. Enter the road width.')
    else if (n >= 3 && (r.edge < 0 || r.edge >= n || !Number.isInteger(r.edge))) errors.push('A road is marked on an edge the plot does not have. Mark the road edge again.')
    else if (n >= 3 && len(sub(plot[(r.edge + 1) % n], plot[r.edge])) < 0.01) errors.push('The road edge has no length (two corners on the same spot). Move or delete one of them.')
  }
  const plotArea = n >= 3 ? area([plot]) : 0
  if (n >= 3 && plotArea < 1 && !errors.length) errors.push('The plot has no area.')

  const isCondo = input.type === 'condo'
  const maxFloors = isCondo ? 200 : Math.floor((LOWRISE_MAX_HEIGHT - 1e-6) / fh)

  // ---- Setbacks per edge -------------------------------------------------
  const edges: EdgeSetback[] = []
  for (let i = 0; i < n; i++) {
    const a = plot[i]
    const b = plot[(i + 1) % n]
    const d = sub(b, a)
    const t = norm(d)
    const inward = { x: -t.y, y: t.x }
    const road = roads.find((r) => r.edge === i)
    const cands: SetbackCandidate[] = []
    if (road) {
      const band = roadBandSetback(road.width)
      cands.push({ rule: 'roadSetback', clause: RULES.roadSetback.clause, value: band.value, note: band.note })
      if (isCondo) cands.push({ rule: 'mr33Setback', clause: RULES.mr33Setback.clause, value: RULES.mr33Setback.value, note: '6 m from the public road' })
    } else if (isCondo) {
      cands.push({ rule: 'mr33Setback', clause: RULES.mr33Setback.clause, value: RULES.mr33Setback.value, note: '6 m from neighbouring land' })
    } else {
      cands.push({ rule: 'openings', clause: RULES.openings.clause, value: RULES.openings.value, note: 'openings above 9 m, 3 m from a private boundary' })
      cands.push({ rule: 'clearance', clause: RULES.clearance.clause, value: RULES.clearance.value, note: 'clear space all round above 15 m' })
    }
    const governing = cands.reduce((m, c) => (c.value > m.value ? c : m))
    edges.push({ index: i, a, b, length: len(d), inward, road, setback: apply.setbacks ? governing.value : 0, governing, candidates: cands })
  }

  // Buildable = plot minus every point closer to edge i than its setback (capsules handle reflex corners).
  let setbackRegion: Region = n >= 3 ? [plot] : []
  if (apply.setbacks && n >= 3) {
    let cut: Region = []
    for (const e of edges) cut = union(cut, capsule(e.a, e.b, e.setback))
    setbackRegion = clean(difference([plot], cut))
  }

  // ---- Front open space: BMA Cl.52(6) vs Cl.53 (D-015) -------------------
  const roadEdges = edges.filter((e) => e.road)
  const sideSetback = isCondo ? RULES.mr33Setback.value : RULES.openings.value
  const storeysOver3 = maxFloors > 3
  const frontDepth = storeysOver3 ? RULES.frontOpen.value : RULES.frontOpenLow.value
  let base = setbackRegion
  let front: FrontOpenSpace = { applies: false, depth: 0, route: 'n/a', nearestToRoad: Infinity, note: 'No road edge.' }
  if (roadEdges.length && setbackRegion.length) {
    let best = roadEdges[0]
    let bestD = Infinity
    for (const e of roadEdges) {
      const d = regionToSegment(setbackRegion, e.a, e.b)
      if (d < bestD) [best, bestD] = [e, d]
    }
    const maxD = RULES.cl53Dist.value
    if (bestD <= maxD + 1e-6) {
      front = {
        applies: true, depth: frontDepth, route: 'cl53', roadEdge: best.index, nearestToRoad: bestD,
        note: `Cl.52(6) can be waived via Cl.53: a building line can sit ${fmt(bestD)} m from the road (≤ ${maxD} m). The design's road face must still exceed 1/8 of its perimeter.`,
      }
    } else {
      // Waiver impossible by geometry. Front band measured from the first plot line the building reaches
      // (body front edge on a flag lot), i.e. replace the side setback there with the full depth (D-015 addendum).
      // Reference line: the frontmost plot edge that faces the same way as the road and lies in front of
      // the buildable area (the body's front edge on a flag lot). Fallback: the buildable front minus the side setback.
      const xmin = Math.min(...vertices(setbackRegion).map((p) => inwardDist(best, p)))
      const facing = edges.filter((e) => !e.road && dot(e.inward, best.inward) > Math.cos(Math.PI / 6))
        .map((e) => Math.max(inwardDist(best, e.a), inwardDist(best, e.b)))
        .filter((x) => x <= xmin + 1e-6)
      const ref = facing.length ? Math.max(...facing) : xmin - sideSetback
      const line = ref + frontDepth
      front = {
        applies: true, depth: frontDepth, route: 'cl52-6', roadEdge: best.index, nearestToRoad: bestD, lineFromRoad: line,
        note: `Cl.53 not available: nearest building line ${fmt(bestD)} m > ${maxD} m, so a ${frontDepth} m front open space applies (building starts ${fmt(line)} m from the road).`,
      }
      if (apply.frontOpen && frontDepth > sideSetback) base = clean(intersect(setbackRegion, halfPlane(best.a, best.inward, line)))
    }
  }
  const baseArea = area(base)

  // ---- Height plane per floor: BMA Cl.49, wider road governs (Cl.45/46, D-005) ----
  const W = roadEdges.length ? Math.max(...roadEdges.map((e) => e.road!.width)) : 0
  const floors: FloorEnvelope[] = []
  if (!errors.length && baseArea > 0) {
    for (let k = 1; k <= maxFloors; k++) {
      const top = k * fh
      let region = base
      if (apply.heightPlane) {
        const c = top / RULES.heightPlane.value - W
        // Only clip when the plane can reach into the plot.
        for (const e of roadEdges) if (c > 0) region = clean(intersect(region, halfPlane(e.a, e.inward, c)))
      }
      const a = area(region)
      if (a < 1) break
      const cutBy: CutBy = a < baseArea - 0.5 ? 'heightPlane' : front.route === 'cl52-6' && apply.frontOpen ? 'frontOpen' : 'setbacks'
      floors.push({ k, top, region, area: a, cutBy })
    }
  }
  const capacity = floors.reduce((s, f) => s + f.area, 0)

  // ---- FAR ----------------------------------------------------------------
  const farBase = RULES.far.value
  const bp = bonusPct(input.bonuses)
  const withBonus = farBase * (1 + bp)
  const mr33Ceiling = isCondo ? RULES.mr33Far.value : null
  const effective = mr33Ceiling === null ? withBonus : Math.min(withBonus, mr33Ceiling)
  const maxGfaBase = farBase * plotArea
  let maxGfa = effective * plotArea
  let limitedBy: Envelope['far']['limitedBy'] = 'FAR'
  if (!isCondo && maxGfa >= LOWRISE_MAX_GFA) {
    maxGfa = LOWRISE_MAX_GFA - 1
    limitedBy = 'low-rise cap'
  }
  if (capacity < maxGfa) limitedBy = 'envelope'
  const achievableGfa = Math.min(maxGfa, capacity)

  // ---- MR 33 ---------------------------------------------------------------
  const mr33Checks: Check[] = []
  if (isCondo) {
    const okRoads = roadEdges.filter((e) => !e.road!.widthUnknown && e.road!.width >= RULES.mr33RoadWidth.value && e.length >= RULES.mr33Frontage.value)
    const bestRoad = roadEdges.reduce<EdgeSetback | undefined>((m, e) => (!m || e.road!.width > m.road!.width ? e : m), undefined)
    mr33Checks.push({
      id: 'mr33-road', label: 'Plot abuts a public road ≥ 10 m on a side ≥ 12 m', clause: RULES.mr33RoadWidth.clause,
      required: `road ≥ ${RULES.mr33RoadWidth.value} m, side ≥ ${RULES.mr33Frontage.value} m`,
      actual: !bestRoad ? 'no road'
        : !okRoads.length && roadEdges.some((e) => e.road!.widthUnknown) ? 'road width unknown: enter it'
        : `road ${fmt(bestRoad.road!.width)} m, side ${fmt(bestRoad.length)} m`,
      pass: okRoads.length > 0,
    })
    if (maxGfa > RULES.mr33LargeGfa.value) {
      mr33Checks.push({
        id: 'mr33-road18', label: 'Floor area > 30,000 m² needs an 18 m road', clause: RULES.mr33RoadWidthLarge.clause,
        required: `road ≥ ${RULES.mr33RoadWidthLarge.value} m`, actual: `widest ${fmt(W)} m`,
        pass: okRoads.some((e) => e.road!.width >= RULES.mr33RoadWidthLarge.value),
      })
    }
  }
  const mr33 = isCondo
    ? { applies: true, why: `Condo type is modelled as high-rise (≥ ${RULES.highRise.value} m)${maxGfaBase >= RULES.extraLarge.value ? ` and extra-large (FAR floor area ${fmt(maxGfaBase, 0)} m² ≥ 10,000)` : ''}.`, checks: mr33Checks }
    : { applies: false, why: `Low-rise type stays under ${LOWRISE_MAX_HEIGHT} m and under ${fmt(LOWRISE_MAX_GFA, 0)} m², so MR 33 does not apply.`, checks: [] }

  if (!errors.length && baseArea <= 0) {
    const rule = isCondo ? 'MR 33 Cl.4' : 'BMA Cl.54'
    warnings.push(
      `Setbacks leave no buildable area: every point of this plot is within ${fmtSb(edges)} of an edge (${rule}). ` +
        `It needs to be more than ${2 * sideSetback} m across in every direction${isCondo ? ', or try the low-rise type (3 m side setbacks)' : ''}.`,
    )
  }
  for (const c of mr33Checks) if (!c.pass) warnings.push(`${c.clause}: ${c.label} (${c.actual}).`)

  return {
    input: { ...input, floorHeight: fh }, plot, plotArea, edges, setbackRegion, base, baseArea, front, governingRoadWidth: W, floors, capacity, maxFloors,
    far: { base: farBase, bonusPct: bp, withBonus, mr33Ceiling, effective, maxGfaBase, maxGfa, limitedBy, achievableGfa },
    openSpace: { base: openSpaceRequired(maxGfaBase, plotArea), withBonus: openSpaceRequired(effective * plotArea, plotArea) },
    mr33, errors, warnings,
  }
}

