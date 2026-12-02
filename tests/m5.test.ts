// M5: G2 (L-shape), G3 (thin triangle) and edge cases E1–E5 from tests/golden.md.
import { describe, expect, it } from 'vitest'
import { area, bonusPct, computeEnvelope, NO_BONUS, rect, ringArea, difference, type SiteInput } from '../src/engine'
import { generateSchemes } from '../src/engine/schemes'

const m = (v: number, target: number) => expect(v).toBeCloseTo(target, 1)
const m2 = (v: number, target: number) => expect(Math.abs(v - target)).toBeLessThanOrEqual(1)
const base: Omit<SiteInput, 'plot' | 'roads'> = { type: 'condo', floorHeight: 3.2, bonuses: NO_BONUS }

/** Every floor is a positive-area subset of the floor below: never inverted, never growing. */
function monotone(env: ReturnType<typeof computeEnvelope>) {
  for (const f of env.floors) {
    expect(f.area).toBeGreaterThan(0)
    for (const r of f.region) if (ringArea(r) < 0) expect(f.region.some((o) => ringArea(o) > 0)).toBe(true)
  }
  for (let i = 1; i < env.floors.length; i++) {
    expect(env.floors[i].area).toBeLessThanOrEqual(env.floors[i - 1].area + 0.01)
    expect(area(difference(env.floors[i].region, env.floors[i - 1].region))).toBeLessThan(0.5)
  }
}

describe('G2: L-shaped plot', () => {
  const G2: SiteInput = {
    ...base,
    plot: [{ x: 0, y: 0 }, { x: 60, y: 0 }, { x: 60, y: 30 }, { x: 30, y: 30 }, { x: 30, y: 60 }, { x: 0, y: 60 }],
    roads: [{ edge: 0, width: 12 }],
  }
  const env = computeEnvelope(G2)
  it('area 2,700; buildable 1,411.7 with a round fillet at the reflex corner (not 1,440)', () => {
    expect(env.errors).toEqual([])
    m2(env.plotArea, 2700)
    for (const e of env.edges) m(e.setback, 6)
    m2(env.baseArea, 1411.7)
    // nothing closer than 6 m to the notch corner
    const near = env.base.flat().filter((p) => Math.hypot(p.x - 30, p.y - 30) < 5.99)
    expect(near).toEqual([])
  })
  it('height plane follows the road edge only: floors 1–11 full, 12 = 1,354.1, 20 = 739.7, 30 = 324.0, 41 floors', () => {
    for (let k = 1; k <= 11; k++) m2(env.floors[k - 1].area, 1411.7)
    m2(env.floors[11].area, 1354.1)
    m2(env.floors[19].area, 739.7)
    m2(env.floors[29].area, 324.0)
    expect(env.floors.length).toBe(41)
    expect(Math.abs(env.capacity - 31268) / 31268).toBeLessThan(0.001)
    monotone(env)
  })
  it('FAR 21,600 binds, reached at floor 17 (54.4 m); OSR 864 binds over 30% of plot (810)', () => {
    m2(env.far.maxGfa, 21600)
    expect(env.far.limitedBy).toBe('FAR')
    let s = 0
    const k = env.floors.findIndex((f) => (s += f.area) >= 21600) + 1
    expect(k).toBe(17)
    m(k * 3.2, 54.4)
    m2(env.openSpace.base.binding, 864)
    expect(env.openSpace.base.governs).toBe('OSR')
    m2(env.openSpace.base.permeable, 432)
    expect(env.mr33.checks.every((c) => c.pass)).toBe(true)
    expect(env.front.route).toBe('cl53')
  })
  it('designs pass every check', () => {
    const s = generateSchemes(env)
    expect(s).toHaveLength(2)
    for (const x of s) expect(x.report.checks.filter((c) => !c.pass)).toEqual([])
  })
})

describe('G3-A: thin triangle, 40 m road edge, 80 m deep', () => {
  const env = computeEnvelope({ ...base, plot: [{ x: 0, y: 0 }, { x: 40, y: 0 }, { x: 20, y: 80 }], roads: [{ edge: 0, width: 12 }] })
  it('inset is a similar triangle: 606.7 m², base at y 6, apex pulled back to y 55.26', () => {
    m2(env.plotArea, 1600)
    m2(env.baseArea, 606.7)
    const ys = env.base.flat().map((p) => p.y)
    m(Math.min(...ys), 6)
    expect(Math.abs(Math.max(...ys) - 55.26)).toBeLessThan(0.1)
  })
  it('floors 1–11 = 606.7, floor 12 = 577.5, floor 30 = 92.8, 40 floors, never inverted', () => {
    m2(env.floors[10].area, 606.7)
    m2(env.floors[11].area, 577.5)
    m2(env.floors[29].area, 92.8)
    expect(env.floors.length).toBe(40)
    monotone(env)
  })
  it('capacity 12,747 < FAR 12,800: the envelope binds', () => {
    expect(Math.abs(env.capacity - 12747) / 12747).toBeLessThan(0.001)
    expect(env.far.limitedBy).toBe('envelope')
    m2(env.far.achievableGfa, env.capacity)
    expect(env.mr33.checks.every((c) => c.pass)).toBe(true)
  })
  it('any design it returns passes and stays inside the envelope', () => {
    for (const s of generateSchemes(env)) expect(s.report.checks.filter((c) => !c.pass)).toEqual([])
  })
})

describe('G3-B: 10 m frontage, inradius 4.7 m < 6 m', () => {
  const env = computeEnvelope({ ...base, plot: [{ x: 0, y: 0 }, { x: 10, y: 0 }, { x: 5, y: 80 }], roads: [{ edge: 0, width: 12 }] })
  it('nothing buildable, MR 33 Cl.2 frontage fails, both stated, no designs, no crash', () => {
    expect(env.errors).toEqual([])
    expect(env.baseArea).toBe(0)
    expect(env.floors).toEqual([])
    expect(env.far.achievableGfa).toBe(0)
    expect(env.mr33.checks.find((c) => c.id === 'mr33-road')!.pass).toBe(false)
    expect(env.warnings.some((w) => /no buildable area/i.test(w))).toBe(true)
    expect(env.warnings.some((w) => /MR 33 Cl.2/.test(w))).toBe(true)
    expect(generateSchemes(env)).toEqual([])
  })
})

describe('E1: corner plot, 12 m and 20 m roads, wider governs', () => {
  const env = computeEnvelope({ ...base, plot: rect(0, 0, 40, 50), roads: [{ edge: 0, width: 12 }, { edge: 3, width: 20 }] })
  it('left edge: Cl.50 2.0 m loses to MR 33 6 m; plane uses 20 m on both roads', () => {
    m(env.edges[3].candidates.find((c) => c.rule === 'roadSetback')!.value, 2)
    m(env.edges[3].setback, 6)
    expect(env.governingRoadWidth).toBe(20)
  })
  it('floors 1–16 full, floor 17 = 986.2 (single 12 m road cuts from floor 12)', () => {
    for (let k = 1; k <= 16; k++) m2(env.floors[k - 1].area, 1064)
    m2(env.floors[16].area, 986.24)
    expect(env.floors[16].cutBy).toBe('heightPlane')
    monotone(env)
  })
})

describe('E2: 8 m road', () => {
  const plot = rect(0, 0, 40, 50)
  const low = computeEnvelope({ ...base, type: 'lowrise', plot, roads: [{ edge: 0, width: 8 }] })
  it('low-rise: road setback 6 m from centre = 2.0 m, sides 3 m (Cl.54), base 1,530', () => {
    m(low.edges[0].setback, 2)
    expect(low.edges[0].governing.rule).toBe('roadSetback')
    for (const e of low.edges.slice(1)) {
      m(e.setback, 3)
      expect(e.governing.rule).toBe('openings')
    }
    m2(low.baseArea, 1530)
    expect(low.mr33.applies).toBe(false)
  })
  it('7 floors (22.4 m < 23 m), floor 7 = 1,489.2, capacity 10,669, limited by the low-rise cap', () => {
    expect(low.floors.length).toBe(7)
    m2(low.floors[6].area, 1489.2)
    m2(low.capacity, 10669.2)
    expect(low.far.limitedBy).toBe('low-rise cap')
    expect(low.far.maxGfa).toBeLessThan(10000)
  })
  it('condo on the same road: MR 33 Cl.2 fails (road < 10 m)', () => {
    const condo = computeEnvelope({ ...base, plot, roads: [{ edge: 0, width: 8 }] })
    expect(condo.mr33.checks.find((c) => c.id === 'mr33-road')!.pass).toBe(false)
    for (const s of generateSchemes(condo)) expect(s.report.pass).toBe(false)
  })
})

describe('E3–E4: narrow road, bonuses', () => {
  it('4 m road: 3 m from centre = 1.0 m from boundary', () => {
    const env = computeEnvelope({ ...base, type: 'lowrise', plot: rect(0, 0, 40, 50), roads: [{ edge: 0, width: 4 }] })
    m(env.edges[0].setback, 1)
  })
  it('energy level 2 + rainwater 15% = 25% → capped at 20%', () => {
    m(bonusPct({ affordable: 0, rainwater: 0.15, energyLevel: 2 }), 0.2)
    m(bonusPct({ affordable: 0, rainwater: 0, energyLevel: 2 }), 0.1)
  })
})

describe('E5: error states', () => {
  it('no road', () => {
    const env = computeEnvelope({ ...base, plot: rect(0, 0, 40, 50), roads: [] })
    expect(env.errors).toContain('Mark at least one plot edge as facing a public road.')
    expect(env.floors).toEqual([])
  })
  it('fewer than 3 corners, and a crossing outline', () => {
    expect(computeEnvelope({ ...base, plot: [{ x: 0, y: 0 }, { x: 1, y: 1 }], roads: [{ edge: 0, width: 12 }] }).errors.length).toBeGreaterThan(0)
    const bow = computeEnvelope({ ...base, plot: [{ x: 0, y: 0 }, { x: 40, y: 50 }, { x: 40, y: 0 }, { x: 0, y: 50 }], roads: [{ edge: 0, width: 12 }] })
    expect(bow.errors[0]).toMatch(/crosses itself/)
    expect(bow.floors).toEqual([])
  })
  it('10 × 10 plot: stated as too small, no floors, no designs', () => {
    const env = computeEnvelope({ ...base, plot: rect(0, 0, 10, 10), roads: [{ edge: 0, width: 12 }] })
    expect(env.floors).toEqual([])
    expect(env.warnings.some((w) => /no buildable area/i.test(w))).toBe(true)
    expect(generateSchemes(env)).toEqual([])
  })
  it('a clockwise plot gives the same result (road index remapped)', () => {
    const ccw = computeEnvelope({ ...base, plot: rect(0, 0, 40, 50), roads: [{ edge: 0, width: 12 }] })
    // Same corners clockwise: (0,0) (0,50) (40,50) (40,0). The road (0,0)–(40,0) is now edge 3.
    const cw = computeEnvelope({ ...base, plot: [{ x: 0, y: 0 }, { x: 0, y: 50 }, { x: 40, y: 50 }, { x: 40, y: 0 }], roads: [{ edge: 3, width: 12 }] })
    expect(cw.errors).toEqual([])
    m2(cw.baseArea, ccw.baseArea)
    m2(cw.capacity, ccw.capacity)
    expect(cw.floors.length).toBe(ccw.floors.length)
  })
  it('a repeated corner (zero-length edge) does not crash', () => {
    const env = computeEnvelope({ ...base, plot: [{ x: 0, y: 0 }, { x: 40, y: 0 }, { x: 40, y: 0 }, { x: 40, y: 50 }, { x: 0, y: 50 }], roads: [{ edge: 0, width: 12 }] })
    m2(env.baseArea, 1064)
  })
})

describe('E6: no zero-floor or sliver designs (found in the browser)', () => {
  // A 10 × 10 m low-rise plot used to return a "passing" 0-floor slab and a 7-floor tower of 21 m² plates.
  it.each([
    ['10 × 10 low-rise', { ...base, type: 'lowrise' as const, plot: rect(0, 0, 10, 10), roads: [{ edge: 0, width: 12 }] }],
    ['14 × 14 low-rise', { ...base, type: 'lowrise' as const, plot: rect(0, 0, 14, 14), roads: [{ edge: 0, width: 12 }] }],
    ['G3-A triangle', { ...base, plot: [{ x: 0, y: 0 }, { x: 40, y: 0 }, { x: 20, y: 80 }], roads: [{ edge: 0, width: 12 }] }],
  ])('%s: every design has ≥ 1 floor and every floor ≥ 80 m²', (_n, input) => {
    for (const s of generateSchemes(computeEnvelope(input))) {
      expect(s.report.design.floors.length).toBeGreaterThan(0)
      for (const a of s.report.design.floorAreas) expect(a).toBeGreaterThanOrEqual(80)
    }
  })
})
