// Golden test G1 (tests/golden.md). Every bold number, to ±0.1 m / ±1 m².
import { describe, expect, it } from 'vitest'
import { area, bbox, checkDesign, computeEnvelope, fillToFar, NO_BONUS, rect, type Region, type SiteInput } from '../src/engine'

const m = (v: number, target: number) => expect(v).toBeCloseTo(target, 1) // ±0.05
const m2 = (v: number, target: number) => expect(Math.abs(v - target)).toBeLessThanOrEqual(1)
const check = (r: ReturnType<typeof checkDesign>, id: string) => r.checks.find((c) => c.id === id)!

// 40 m along a 12 m road on the south edge (edge 0), 50 m deep. x east, y = depth from the road boundary.
const G1: SiteInput = {
  plot: rect(0, 0, 40, 50),
  roads: [{ edge: 0, width: 12 }],
  type: 'condo',
  floorHeight: 3.2,
  bonuses: NO_BONUS,
}
const ALL_BONUS = { affordable: 0.2, rainwater: 0, energyLevel: 0 }

describe('G1: 40 × 50 m, 12 m road, condo, ย.10', () => {
  const env = computeEnvelope(G1)

  it('plot area and MR 33', () => {
    expect(env.errors).toEqual([])
    m2(env.plotArea, 2000)
    expect(env.mr33.applies).toBe(true)
    expect(env.mr33.checks.every((c) => c.pass)).toBe(true)
    expect(env.mr33.checks.find((c) => c.id === 'mr33-road18')).toBeUndefined() // ≤ 30,000 m²
    expect(computeEnvelope({ ...G1, bonuses: ALL_BONUS }).mr33.checks.find((c) => c.id === 'mr33-road18')).toBeUndefined()
  })

  it('setbacks: 6 m on every edge, MR 33 governs the road edge over Cl.50 1.2 m', () => {
    for (const e of env.edges) m(e.setback, 6)
    const road = env.edges[0]
    expect(road.governing.rule).toBe('mr33Setback')
    m(road.candidates.find((c) => c.rule === 'roadSetback')!.value, 1.2)
    m2(area(env.setbackRegion), 1064) // 28 × 38
    m2(env.plotArea - area(env.setbackRegion), 936)
  })

  it('height plane: 36 m at the front line, 112 m at the rear line', () => {
    // Read the plane off the engine's floors (not a formula in the test): floor k's front edge sits
    // where the plane reaches its slab top, 3.2k m, i.e. at depth max(6, 1.6k − 12).
    const front = (k: number) => bbox(env.floors[k - 1].region).minY
    m(front(11), 6) // top 35.2 m ≤ 36 m: still on the front building line
    m(front(12), 7.2) // top 38.4 m > 36 m: the plane pushes it back
    m(front(34), 42.4) // top 108.8 m
    // The plane meets the rear building line (depth 44) at 2 × (12 + 44) = 112 m, i.e. floor 35's top: no floor 35.
    m(2 * (env.governingRoadWidth + 44), 112)
    expect(env.floors.length).toBe(34)
  })

  it('floors 1–11 full, floor 12 = 1,030.4 m², −44.8 m² per floor after, 24,069 m² over 34 floors', () => {
    for (let k = 1; k <= 11; k++) m2(env.floors[k - 1].area, 1064)
    expect(env.floors[10].cutBy).toBe('setbacks')
    m2(env.floors[11].area, 1030.4)
    expect(env.floors[11].cutBy).toBe('heightPlane')
    m2(env.floors[11].area - env.floors[12].area, 44.8)
    expect(env.floors.length).toBe(34)
    m2(env.capacity, 24069)
  })

  it('FAR: 16,000 m² base, 19,200 m² with every bonus (Cl.57 cap), FAR binds not the envelope', () => {
    m2(env.far.maxGfa, 16000)
    expect(env.far.limitedBy).toBe('FAR')
    const b = computeEnvelope({ ...G1, bonuses: { affordable: 0.2, rainwater: 0.2, energyLevel: 4 } })
    m(b.far.bonusPct, 0.2)
    m2(b.far.maxGfa, 19200)
  })

  it('open space: OSR 640 / 768, permeable 320 / 384, 30% of plot 600, OSR binds', () => {
    m2(env.openSpace.base.osr, 640)
    m2(env.openSpace.base.permeable, 320)
    m2(env.openSpace.base.plot30, 600)
    expect(env.openSpace.base.governs).toBe('OSR')
    const b = computeEnvelope({ ...G1, bonuses: ALL_BONUS })
    m2(b.openSpace.withBonus.osr, 768)
    m2(b.openSpace.withBonus.permeable, 384)
    m2(b.openSpace.withBonus.binding, 768)
  })

  it('front open space: Cl.53 route available (building line 6 m ≤ 20 m)', () => {
    expect(env.front.route).toBe('cl53')
    m(env.front.nearestToRoad, 6)
    m2(env.baseArea, 1064)
  })

  describe('G1-A: fill the stepped envelope to FAR 8', () => {
    const d = fillToFar(env, 'G1-A', env.base, env.far.maxGfa)
    const r = checkDesign(env, d)
    it('1,064 m² ground, 16 floors, 51.2 m', () => {
      m2(area(d.ground), 1064)
      expect(d.floors.length).toBe(16)
      m(d.height, 51.2)
      m2(d.gfa, 16000)
    })
    it('Cl.53: perimeter 132, face 28 > 16.5, 6 m ≤ 20 m → exempt', () => {
      expect(check(r, 'front').pass).toBe(true)
      expect(r.frontRoute).toContain('Cl.52(6) waived via Cl.53: road face 28 m > 16.5 m')
      expect(r.frontRoute).toContain('6 m from the road ≤ 20 m')
    })
    it('FAR, height plane, setbacks, OSR pass; permeable FAILS (0 vs 320): the 6 m ring is the fire lane', () => {
      for (const id of ['far', 'height', 'setbacks', 'open', 'fireLane', 'mr33-road']) expect(check(r, id).pass, id).toBe(true)
      m2(r.use.uncovered, 936)
      m2(r.use.permeable, 0)
      expect(check(r, 'permeable').pass).toBe(false)
      expect(r.pass).toBe(false)
    })
  })

  describe('G1-B: same, with an 8 m planted strip across the rear', () => {
    const ground: Region = [rect(6, 6, 34, 36)]
    const d = fillToFar(env, 'G1-B', ground, env.far.maxGfa)
    const r = checkDesign(env, d)
    it('840 m² ground, FAR 8 at floor 24, 76.8 m, 16,229 m² untrimmed', () => {
      m2(area(d.ground), 840)
      m2(d.floorAreas.slice(0, 11).reduce((s, a) => s + a, 0), 9240)
      expect(d.floors.length).toBe(24)
      m(d.height, 76.8)
      m2(d.gfaUntrimmed, 16229)
      m2(d.gfa, 16000)
    })
    it('Cl.53: perimeter 116, face 28 > 14.5 → exempt', () => {
      expect(r.frontRoute).toContain('road face 28 m > 14.5 m')
    })
    it('every check passes: permeable 320 ≥ 320, uncovered 1,160 ≥ 640', () => {
      m2(r.use.permeable, 320)
      m2(r.use.uncovered, 1160)
      expect(r.checks.filter((c) => !c.pass)).toEqual([])
    })
  })
})

// Flag lot: 12 m × 30 m neck on the road, 40 × 50 m body behind it. y = depth from the road boundary.
const G1C: SiteInput = {
  ...G1,
  plot: [
    { x: 14, y: 0 }, { x: 26, y: 0 }, { x: 26, y: 30 }, { x: 40, y: 30 },
    { x: 40, y: 80 }, { x: 0, y: 80 }, { x: 0, y: 30 }, { x: 14, y: 30 },
  ],
}

describe('G1-C: flag lot, Cl.53 impossible, 12 m front open space applies', () => {
  const env = computeEnvelope(G1C)
  const env96 = computeEnvelope({ ...G1C, bonuses: ALL_BONUS })

  it('area 2,360 m², MR 33 Cl.2 passes on the 12 m neck', () => {
    expect(env.errors).toEqual([])
    m2(env.plotArea, 2360)
    expect(env.mr33.checks.every((c) => c.pass)).toBe(true)
  })

  it('engine finds Cl.53 impossible from geometry: no building line can come within 20 m', () => {
    expect(env.front.route).toBe('cl52-6')
    // golden.md says 36 m (body edge 30 + 6). The literal MR 33 Cl.4 reading ("6 m from other land") also
    // allows a wedge in the neck mouth whose tip reaches 30 m, between the two 6 m circles round the
    // neck corners. Either way it is > 20 m, so the verdict is the same (D-017).
    expect(env.front.nearestToRoad).toBeGreaterThan(20)
    expect(env.front.nearestToRoad).toBeGreaterThanOrEqual(30) // tip of the wedge; discs are drawn slightly strict
    expect(env.front.nearestToRoad).toBeLessThan(31)
    expect(env.front.note).toMatch(/Cl\.53 not available: nearest building line 30(\.\d)? m > 20 m/)
  })

  it('front line at 42 m (12 m from the body edge), rear at 74 m: 28 × 32 = 896 m², perimeter 120', () => {
    m(env.front.lineFromRoad!, 42)
    m2(env.baseArea, 896)
    expect(env.floors[0].cutBy).toBe('frontOpen')
  })

  it('height plane measured from the road: 108 m at 42, 172 m at 74, so floors are full to 33', () => {
    const h = (x: number) => 2 * (env.governingRoadWidth + x)
    m(h(42), 108)
    m(h(74), 172)
    for (let k = 1; k <= 33; k++) m2(env.floors[k - 1].area, 896)
  })

  it('FAR: 18,880 / 22,656 m²; OSR 755.2 / 906.2; permeable 377.6 / 453.1; 30% plot 708', () => {
    m2(env.far.maxGfa, 18880)
    m2(env96.far.maxGfa, 22656)
    m2(env.openSpace.base.osr, 755.2)
    m2(env96.openSpace.withBonus.osr, 906.2)
    m2(env.openSpace.base.permeable, 377.6)
    m2(env96.openSpace.withBonus.permeable, 453.1)
    m2(env.openSpace.base.plot30, 708)
    expect(env.openSpace.base.governs).toBe('OSR')
  })

  it('full footprint: 22 floors / 70.4 m at FAR 8, 26 floors / 83.2 m at FAR 9.6', () => {
    const d8 = fillToFar(env, 'C8', env.base, env.far.maxGfa)
    expect(d8.floors.length).toBe(22)
    m(d8.height, 70.4)
    const d96 = fillToFar(env96, 'C96', env96.base, env96.far.maxGfa)
    expect(d96.floors.length).toBe(26)
    m(d96.height, 83.2)
  })

  describe('G1-C-1: full 896 m² footprint, FAR 8', () => {
    const r = checkDesign(env, fillToFar(env, 'G1-C-1', env.base, env.far.maxGfa))
    it('Cl.52(6) passes: run 28 ≥ 20 (1/6 of 120), 12 m link', () => {
      expect(check(r, 'front').pass).toBe(true)
      expect(check(r, 'front').required).toContain('run ≥ 20 m')
      expect(r.frontRoute).toContain('Cl.53 not available')
    })
    it('uncovered 1,464 ≥ 755.2; permeable FAILS: 168 vs 377.6', () => {
      m2(r.use.uncovered, 1464)
      expect(check(r, 'open').pass).toBe(true)
      m2(area(r.use.fireLane), 864)
      m2(r.use.permeable, 168)
      expect(check(r, 'permeable').pass).toBe(false)
    })
  })

  describe('G1-C-2: 5.24 m planted strip across the rear', () => {
    const ground: Region = [rect(6, 42, 34, 68.76)]
    const d = fillToFar(env, 'G1-C-2', ground, env.far.maxGfa)
    const r = checkDesign(env, d)
    it('749.3 m² ground, 26 floors, 83.2 m', () => {
      m2(area(ground), 749.3)
      expect(d.floors.length).toBe(26)
      m(d.height, 83.2)
    })
    it('every check passes: permeable 377.6, uncovered 1,610.7', () => {
      m2(r.use.permeable, 377.6)
      m2(r.use.uncovered, 1610.7)
      expect(r.checks.filter((c) => !c.pass)).toEqual([])
    })
  })
})
