// A design = a ground footprint plus one region per floor. Checked line by line against the rules.
import { LOWRISE_MAX_GFA, LOWRISE_MAX_HEIGHT, RULES } from '../rules/y10'
import {
  area, difference, dot, extentAlong, halfPlane, intersect, offsetMiter, offsetRound, perimeter, regionToSegment, strip, sub, union, vertices,
  type Region,
} from './geom'
import { openSpaceRequired, type Check, type EdgeSetback, type Envelope } from './envelope'

export interface Design {
  name: string
  ground: Region
  floors: Region[]
  floorAreas: number[]
  /** Sum of all floors before trimming the last one. */
  gfaUntrimmed: number
  /** Floor area counted for FAR = Σ floorAreas. The top floor is physically cut back to land on the target. */
  gfa: number
  height: number
}

const fmt = (n: number, d = 1) => n.toLocaleString('en-US', { maximumFractionDigits: d, minimumFractionDigits: 0 })
const TOL = 0.5 // m²

/**
 * If the stack overshoots `target`, cut the top floor back from the rear (the side away from the access
 * road) until the total lands on it. The cut is real geometry, so what's drawn is what's counted.
 */
export function trimTop(env: Envelope, floors: Region[], floorAreas: number[], target: number): void {
  const sum = floorAreas.reduce((a, b) => a + b, 0)
  const k = floors.length - 1
  if (k < 0 || sum <= target + TOL) return
  const keep = floorAreas[k] - (sum - target)
  const e = accessEdge(env)
  const n = e ? e.inward : { x: 0, y: 1 }
  const o = e ? e.a : { x: 0, y: 0 }
  const vs = vertices(floors[k]).map((p) => dot(sub(p, o), n))
  let lo = Math.min(...vs)
  let hi = Math.max(...vs)
  const cut = (c: number) => intersect(floors[k], halfPlane(o, { x: -n.x, y: -n.y }, -c))
  for (let i = 0; i < 40 && hi - lo > 1e-3; i++) {
    const mid = (lo + hi) / 2
    if (area(cut(mid)) < keep) lo = mid
    else hi = mid
  }
  floors[k] = cut(hi)
  floorAreas[k] = area(floors[k])
}

/**
 * Stack floors on `ground`, each clipped to the envelope at that level, until `targetGfa` is reached
 * or the envelope runs out.
 */
export function fillToFar(env: Envelope, name: string, ground: Region, targetGfa: number): Design {
  const floors: Region[] = []
  const floorAreas: number[] = []
  let sum = 0
  for (const f of env.floors) {
    if (sum >= targetGfa - TOL) break
    const r = intersect(ground, f.region)
    const a = area(r)
    if (a < 1) break
    floors.push(r)
    floorAreas.push(a)
    sum += a
  }
  trimTop(env, floors, floorAreas, targetGfa)
  return {
    name, ground, floors, floorAreas, gfaUntrimmed: sum, gfa: floorAreas.reduce((a, b) => a + b, 0),
    height: floors.length * env.input.floorHeight,
  }
}

/** The road edge used for fire access: widest road, then longest side (MR 33 Cl.2). */
export function accessEdge(env: Envelope): EdgeSetback | undefined {
  return env.edges
    .filter((e) => e.road)
    .sort((a, b) => b.road!.width - a.road!.width || b.length - a.length)[0]
}

export interface SiteUse {
  fireLane: Region
  /** Vacant access strip from the road to the fire lane (MR 33 Cl.2 12 m strip / Cl.52(6) internal road). */
  access: Region
  paved: Region
  permeable: number
  uncovered: number
  laneFitsPlot: boolean
}

/** Where the paved areas go once a footprint is placed, and what is left for planting. */
export function siteUse(env: Envelope, ground: Region): SiteUse {
  const plot: Region = [env.plot]
  const isCondo = env.input.type === 'condo'
  const laneW = isCondo ? RULES.mr33FireLane.value : 0
  const laneOuter = laneW ? offsetMiter(ground, laneW) : ground
  // Fit test uses true distance: a 6 m lane exists all round if every point of the footprint is 6 m inside.
  // (The square-cornered shape above is only for counting paved area; its tips poke out at acute corners.)
  const laneFitsPlot = !laneW || area(difference(offsetRound(ground, laneW - 0.01), plot)) < TOL
  const lanePlusGround = intersect(laneOuter, plot)
  const fireLane = difference(lanePlusGround, ground)

  let access: Region = []
  const e = accessEdge(env)
  if (e && ground.length) {
    const w = isCondo ? RULES.mr33Frontage.value : RULES.frontOpenLink.value
    const mid = { x: (e.a.x + e.b.x) / 2, y: (e.a.y + e.b.y) / 2 }
    const hit = intersect(lanePlusGround, strip(mid, e.inward, w, 100_000))
    const depth = hit.length ? Math.max(0, Math.min(...vertices(hit).map((p) => dot(sub(p, e.a), e.inward)))) : 0
    if (depth > 0) access = difference(intersect(strip(mid, e.inward, w, depth), plot), lanePlusGround)
  }
  const paved = union(fireLane, access)
  const plotA = env.plotArea
  const groundA = area(ground)
  return {
    fireLane, access, paved, laneFitsPlot,
    uncovered: plotA - groundA,
    permeable: plotA - area(union(lanePlusGround, access)),
  }
}

export interface DesignReport {
  design: Design
  use: SiteUse
  checks: Check[]
  pass: boolean
  /** Which Cl.52(6)/Cl.53 route the design took, in words, for the checklist. */
  frontRoute: string
}

export function checkDesign(env: Envelope, d: Design): DesignReport {
  const checks: Check[] = []
  const use = siteUse(env, d.ground)
  const isCondo = env.input.type === 'condo'
  // Measured from the floors as built, so the check can fail if a design overshoots.
  const drawn = d.floorAreas.reduce((a, b) => a + b, 0)

  checks.push({
    id: 'far', label: 'Floor area within FAR', clause: `${RULES.far.clause}${env.far.bonusPct ? ' + Cl.51–57' : ''}`,
    required: `≤ ${fmt(env.far.maxGfa, 0)} m² (FAR ${fmt(env.far.effective, 2)})`, actual: `${fmt(drawn, 0)} m²`,
    pass: drawn <= env.far.maxGfa + TOL,
  })

  const outside = area(difference(d.ground, env.base))
  checks.push({
    id: 'setbacks', label: 'Footprint inside the setbacks', clause: [...new Set(env.edges.map((e) => e.governing.clause))].join(', '),
    required: env.edges.map((e) => fmt(e.setback)).join(' / ') + ' m', actual: outside < TOL ? 'inside' : `${fmt(outside)} m² outside`,
    pass: outside < TOL,
  })

  let over = 0
  d.floors.forEach((r, i) => {
    const f = env.floors[i]
    over += f ? area(difference(r, f.region)) : area(r)
  })
  checks.push({
    id: 'height', label: 'Every floor under the height plane', clause: RULES.heightPlane.clause,
    required: `h ≤ 2 × (${fmt(env.governingRoadWidth)} m + distance from road)`,
    actual: over < TOL ? `${d.floors.length} floors, ${fmt(d.height)} m, inside` : `${fmt(over)} m² above the plane`,
    pass: over < TOL,
  })

  const req = openSpaceRequired(d.gfa, env.plotArea)
  checks.push({
    id: 'open', label: 'Uncovered open space', clause: req.governs === 'OSR' ? RULES.osr.clause : RULES.mr33PlotOpen.clause,
    required: `≥ ${fmt(req.binding)} m² (${req.governs})`, actual: `${fmt(use.uncovered)} m²`, pass: use.uncovered >= req.binding - TOL,
  })
  checks.push({
    id: 'permeable', label: 'Permeable, planted ground (outside fire lane and access)', clause: RULES.permeable.clause,
    required: `≥ ${fmt(req.permeable)} m²`, actual: `${fmt(use.permeable)} m²`, pass: use.permeable >= req.permeable - TOL,
  })

  // Front open space route
  let frontRoute = 'n/a'
  const fe = env.front.roadEdge !== undefined ? env.edges[env.front.roadEdge] : undefined
  if (env.front.applies && fe && d.ground.length) {
    const per = perimeter(d.ground)
    if (env.front.route === 'cl53') {
      const t = { x: fe.inward.y, y: -fe.inward.x }
      const face = extentAlong(d.ground, t)
      const dist = regionToSegment(d.ground, fe.a, fe.b)
      const ok53 = face > per * RULES.cl53Face.value && dist <= RULES.cl53Dist.value + 1e-6
      // A design set back further than 20 m can't use Cl.53, but meets Cl.52(6) itself if the front open space
      // is at least the required depth and runs along at least 1/6 of the perimeter.
      const ok526 = !ok53 && dist >= env.front.depth - 1e-6 && face >= per * RULES.frontOpenRun.value - 1e-6
      frontRoute = ok53
        ? `Cl.52(6) waived via Cl.53: road face ${fmt(face)} m > ${fmt(per / 8)} m (1/8 of the perimeter), ${fmt(dist)} m from the road ≤ 20 m`
        : ok526
          ? `Cl.52(6) met directly: ${fmt(dist)} m front open space ≥ ${env.front.depth} m, running ${fmt(face)} m ≥ ${fmt(per / 6)} m (1/6 of the perimeter)`
          : `Cl.53 not met (face ${fmt(face)} m vs ${fmt(per / 8)} m, ${fmt(dist)} m from road) and no ${env.front.depth} m front open space`
      checks.push({
        id: 'front', label: ok526 ? `${env.front.depth} m front open space` : 'Front open space or road-face waiver', clause: ok526 ? 'BMA Cl.52(6)' : 'BMA Cl.52(6) / Cl.53',
        required: ok526 ? `≥ ${env.front.depth} m deep, run ≥ ${fmt(per / 6)} m` : `face > ${fmt(per / 8)} m and ≤ 20 m from road`,
        actual: `face ${fmt(face)} m, ${fmt(dist)} m from road`, pass: ok53 || ok526,
      })
    } else {
      const t = { x: fe.inward.y, y: -fe.inward.x }
      const run = extentAlong(d.ground, t)
      const linkW = accessEdge(env) ? Math.min(isCondo ? RULES.mr33Frontage.value : RULES.frontOpenLink.value, accessEdge(env)!.length) : 0
      const ok = run >= per * RULES.frontOpenRun.value - 1e-6 && linkW >= RULES.frontOpenLink.value && outside < TOL
      frontRoute = `${env.front.note} Runs ${fmt(run)} m ≥ ${fmt(per / 6)} m (1/6 of perimeter), linked by a ${fmt(linkW)} m access road`
      checks.push({
        id: 'front', label: `${env.front.depth} m front open space`, clause: 'BMA Cl.52(6)',
        required: `run ≥ ${fmt(per / 6)} m, link ≥ 6 m`, actual: `run ${fmt(run)} m, link ${fmt(linkW)} m`, pass: ok,
      })
    }
  }

  if (isCondo) {
    checks.push(...env.mr33.checks)
    checks.push({
      id: 'fireLane', label: '6 m fire-engine road all round, inside the plot', clause: RULES.mr33FireLane.clause,
      required: '6 m ring', actual: use.laneFitsPlot ? `fits (${fmt(area(use.fireLane))} m²)` : 'crosses the plot line', pass: use.laneFitsPlot,
    })
  } else {
    checks.push({
      id: 'lowrise', label: 'Stays low-rise (MR 33 not triggered)', clause: 'Building Control Act s.4',
      required: `< ${LOWRISE_MAX_HEIGHT} m and < ${fmt(LOWRISE_MAX_GFA, 0)} m²`, actual: `${fmt(d.height)} m, ${fmt(d.gfa, 0)} m²`, pass: d.height < LOWRISE_MAX_HEIGHT && d.gfa < LOWRISE_MAX_GFA,
    })
  }

  return { design: d, use, checks, pass: checks.every((c) => c.pass), frontRoute }
}
