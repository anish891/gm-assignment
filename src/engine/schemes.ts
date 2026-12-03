// Concept designs generated inside the envelope. Each is searched over one or two parameters so it lands
// as close to max floor area as its typology allows while passing every site check (fire lane, planting,
// open space, height plane, setbacks). Pure TypeScript, runs in a worker.
import { RULES } from '../rules/y10'
import { area, difference, dot, extentAlong, halfPlane, intersect, capsule, union, vertices, sub, type Region, type Vec2 } from './geom'
import { computeEnvelope, openSpaceRequired, type Envelope } from './envelope'
import { accessEdge, checkDesign, siteUse, trimTop, type Design, type DesignReport } from './design'

export type SchemeKind = 'tower' | 'slab'
export type FloorUse = 'parking' | 'residential'

export interface AreaSplit {
  gfa: number
  parkingSpaces: number
  parking: number
  residential: number
  saleable: number
  parkingFloors: number
}

export interface Scheme {
  kind: SchemeKind
  name: string
  summary: string
  report: DesignReport
  split: AreaSplit
  floorUse: FloorUse[]
  /** Share of the envelope's max floor area this design reaches, 0–1. */
  reach: number
  params: Record<string, number>
  /** Ground left for planting (permeable), for drawing. */
  planted: Region
}

const neg = (v: Vec2): Vec2 => ({ x: -v.x, y: -v.y })

interface Frame {
  a: Vec2
  n: Vec2
  t: Vec2
  v: (p: Vec2) => number
}

function frameOf(env: Envelope): Frame | null {
  const e = accessEdge(env)
  if (!e) return null
  return { a: e.a, n: e.inward, t: { x: e.inward.y, y: -e.inward.x }, v: (p) => dot(sub(p, e.a), e.inward) }
}

/** Part of a region between depths v0 and v1 from the road line. */
function band(f: Frame, rg: Region, v0: number, v1: number): Region {
  let r = rg
  if (v0 > -Infinity) r = intersect(r, halfPlane(f.a, f.n, v0))
  if (v1 < Infinity) r = intersect(r, halfPlane(f.a, neg(f.n), -v1))
  return r
}

/** Part of a region between positions u0 and u1 along the road. */
function across(f: Frame, rg: Region, u0: number, u1: number): Region {
  return intersect(intersect(rg, halfPlane(f.a, f.t, u0)), halfPlane(f.a, neg(f.t), -u1))
}

function erode(rg: Region, d: number): Region {
  let cut: Region = []
  for (const r of rg) for (let i = 0; i < r.length; i++) cut = union(cut, capsule(r[i], r[(i + 1) % r.length], d))
  return difference(rg, cut)
}

const span = (vals: number[]) => ({ min: Math.min(...vals), max: Math.max(...vals) })

export function parkingNeed(gfa: number) {
  const spaces = Math.ceil(gfa / RULES.parkingRatio.value)
  return { spaces, area: spaces * RULES.parkingBay.value }
}

/** Stack plates floor by floor, each clipped to the envelope at that level, until the target is reached. */
function stack(env: Envelope, name: string, plateFor: (k: number) => Region, target: number, minArea: (k: number) => number): Design {
  const floors: Region[] = []
  const floorAreas: number[] = []
  let sum = 0
  for (const f of env.floors) {
    if (sum >= target - 0.5) break
    const plate = plateFor(f.k)
    if (!plate.length) break
    const r = intersect(plate, f.region)
    const a = area(r)
    if (a < minArea(f.k)) break
    floors.push(r)
    floorAreas.push(a)
    sum += a
  }
  const ground = floors[0] ?? []
  trimTop(env, floors, floorAreas, target)
  return {
    name, ground, floors, floorAreas, gfaUntrimmed: sum, gfa: floorAreas.reduce((a, b) => a + b, 0),
    height: floors.length * env.input.floorHeight,
  }
}

/** Lowest floors become parking until the MR 7 requirement is covered; the rest is residential. */
export function splitAreas(d: Design): { split: AreaSplit; floorUse: FloorUse[] } {
  const need = parkingNeed(d.gfa)
  const floorUse: FloorUse[] = []
  let parking = 0
  for (const a of d.floorAreas) {
    if (parking < need.area - 0.5) {
      floorUse.push('parking')
      parking += a
    } else floorUse.push('residential')
  }
  // The top floor may be trimmed to land on FAR; trimming comes off residential.
  parking = Math.min(parking, d.gfa)
  const residential = d.gfa - parking
  return {
    split: {
      gfa: d.gfa, parkingSpaces: Math.floor(parking / RULES.parkingBay.value), parking, residential,
      saleable: residential * RULES.efficiency.value, parkingFloors: floorUse.filter((u) => u === 'parking').length,
    },
    floorUse,
  }
}

/** Ground is OK for planting and open space if it leaves enough outside the fire lane and access strip. */
function groundOk(env: Envelope, ground: Region, target: number) {
  const req = openSpaceRequired(target, env.plotArea)
  const use = siteUse(env, ground)
  return use.laneFitsPlot && use.permeable >= req.permeable - 0.5 && use.uncovered >= req.binding - 0.5
}

/** Smallest rear trim (metres off the far side of the base) that frees enough planting. */
function rearTrim(env: Envelope, f: Frame, base: Region, target: number): number | null {
  const vs = span(vertices(base).map(f.v))
  const plate = (t: number) => band(f, base, -Infinity, vs.max - t)
  if (groundOk(env, plate(0), target)) return 0
  let lo = 0
  let hi = vs.max - vs.min - 4
  if (hi <= 0 || !groundOk(env, plate(hi), target)) return null
  for (let i = 0; i < 14; i++) {
    const mid = (lo + hi) / 2
    if (groundOk(env, plate(mid), target)) hi = mid
    else lo = mid
  }
  return Math.ceil(hi * 10) / 10
}

function finish(env: Envelope, kind: SchemeKind, name: string, d: Design, params: Record<string, number>, summary: string): Scheme | null {
  if (!d.floors.length) return null
  const report = checkDesign(env, d)
  const { split, floorUse } = splitAreas(d)
  const use = report.use
  const planted = difference(difference([env.plot], union(use.fireLane, use.access)), d.ground)
  return { kind, name, summary, report, split, floorUse, reach: env.far.maxGfa ? d.gfa / env.far.maxGfa : 0, params, planted }
}

/** Smallest floor plate worth building: about one unit plus a stair and lift core (assumption, D-030). */
export const MIN_PLATE = 80

const TOWER_MAX_PLATE = 1200 // m², typical upper bound for a Bangkok condo tower floor
const TOWER_MIN_DEPTH = 12
const PODIUM_STEP = 3 // m, podium edge to tower face, when the podium is wide enough
const TOWER_MIN_SETBACK = 6 // m behind the podium front

/** Tower on podium: podium on the whole (trimmed) base, tower set back from the road behind the height plane. */
export function towerScheme(env: Envelope): Scheme | null {
  return converge(env, (level) => towerAt(env, level))
}

/**
 * Planting and open space scale with floor area, so size them for the level actually reached:
 * start at max floor area; if the design falls short, re-size for what it reached (needs less planting,
 * so the design can only grow) and keep the best result.
 */
function converge(env: Envelope, build: (level: number) => Scheme | null): Scheme | null {
  let level = env.far.maxGfa
  let best: Scheme | null = null
  for (let i = 0; i < 4; i++) {
    const s = build(level)
    if (!s) break
    // Passing beats failing; then more floor area. A site-level failure (e.g. MR 33 road gate) still
    // returns a scheme so the checklist can show it.
    const better = !best || (s.report.pass && !best.report.pass) ||
      (s.report.pass === best.report.pass && s.report.design.gfa > best.report.design.gfa + 0.5)
    if (better) best = s
    const got = s.report.design.gfa
    if (got >= level - 1) break
    level = got
  }
  return best
}

function towerAt(env: Envelope, level: number): Scheme | null {
  const f = frameOf(env)
  if (!f || !env.base.length || !env.floors.length) return null
  const target = env.far.maxGfa
  const t = rearTrim(env, f, env.base, level)
  if (t === null) return null
  const vb = span(vertices(env.base).map(f.v))
  const podium = band(f, env.base, -Infinity, vb.max - t)
  const podiumA = area(podium)
  const width = extentAlong(podium, f.t)
  const Np = Math.max(1, Math.min(10, Math.ceil(parkingNeed(level).area / podiumA)))

  // Try the tower flush with the podium sides and stepped in 3 m (when there's room); keep the better one.
  // Evaluating both, rather than switching on a width threshold, keeps the result continuous as the plot is edited.
  let best: { d: Design; sf: number; plate: number; step: number } | null = null
  for (const step of width >= 24 ? [0, PODIUM_STEP] : [0]) {
    const core = step ? erode(podium, step) : podium
    if (!core.length) continue
    const vc = span(vertices(core).map(f.v))
    const maxSf = Math.max(0, vc.max - vc.min - TOWER_MIN_DEPTH)
    // The tower starts at least TOWER_MIN_SETBACK behind the podium front so it reads as a tower.
    for (let sf = Math.min(TOWER_MIN_SETBACK, maxSf); sf <= maxSf + 1e-6; sf += Math.max(1, maxSf / 12)) {
      let plate = band(f, core, vc.min + sf, Infinity)
      let pa = area(plate)
      if (pa > TOWER_MAX_PLATE) {
        const us = span(vertices(plate).map((p) => dot(sub(p, f.a), f.t)))
        const w = (us.max - us.min) * (TOWER_MAX_PLATE / pa)
        const mid = (us.max + us.min) / 2
        plate = across(f, plate, mid - w / 2, mid + w / 2)
        pa = area(plate)
      }
      const d = stack(env, 'Tower on podium', (k) => (k <= Np ? podium : plate), target, (k) => (k <= Np ? MIN_PLATE : 150))
      // Prefer more floor area; among near-ties (0.5%), fewer storeys (cheaper to build).
      if (!best || d.gfa > best.d.gfa * 1.005 || (d.gfa >= best.d.gfa * 0.995 && d.floors.length < best.d.floors.length)) best = { d, sf, plate: pa, step }
    }
  }
  if (!best) return null
  const d = best.d
  const towerFloors = d.floors.length - Math.min(Np, d.floors.length)
  return finish(env, 'tower', 'Tower on podium', d, { rearTrim: t, podiumFloors: Np, towerSetback: best.sf, towerPlate: best.plate, podiumStep: best.step },
    `${Np}-storey podium (${Math.round(podiumA)} m²) with a ${towerFloors}-storey tower (${Math.round(best.plate)} m² plate) set back ${best.sf.toFixed(1)} m behind the podium front${t > 0 ? `; ${t.toFixed(1)} m planted strip at the rear` : ''}.`)
}

const SLAB_DEPTH = 20 // m, double-loaded corridor block

/** Slab: a bar parallel to the road, full width of the base, stepping back where the height plane cuts it. */
export function slabScheme(env: Envelope): Scheme | null {
  return converge(env, (level) => slabAt(env, level))
}

function slabAt(env: Envelope, level: number): Scheme | null {
  const f = frameOf(env)
  if (!f || !env.base.length || !env.floors.length) return null
  const target = env.far.maxGfa
  const vb = span(vertices(env.base).map(f.v))
  const depth = Math.min(SLAB_DEPTH, vb.max - vb.min)
  let best: { d: Design; s: number; pass: boolean } | null = null
  const maxS = vb.max - vb.min - depth
  for (let s = 0; s <= maxS + 1e-6; s += Math.max(1, maxS / 16)) {
    const plate = band(f, env.base, vb.min + s, vb.min + s + depth)
    if (!groundOk(env, plate, level)) continue
    const d = stack(env, 'Slab', () => plate, target, () => MIN_PLATE)
    if (!d.floors.length) continue
    const pass = checkDesign(env, d).pass
    const better = !best || (pass && !best.pass) || (pass === best.pass && d.gfa > best.d.gfa + 0.5)
    if (better) best = { d, s, pass }
  }
  if (!best) return null
  return finish(env, 'slab', 'Slab', best.d, { depth, offset: best.s },
    `${depth.toFixed(0)} m deep bar along the road, ${best.s.toFixed(1)} m behind the front building line, ${best.d.floors.length} storeys stepping back under the height plane.`)
}

/**
 * Designs are always generated and checked against every rule. The "show each rule's effect"
 * toggles change only the envelope on screen, never what a design must pass.
 */
export function generateSchemes(env: Envelope): Scheme[] {
  const a = env.input.apply
  const full = a && Object.values(a).some((v) => v === false) ? computeEnvelope({ ...env.input, apply: undefined }) : env
  if (full.errors.length) return []
  return [towerScheme(full), slabScheme(full)].filter((s): s is Scheme => !!s)
}
