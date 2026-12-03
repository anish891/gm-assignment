// M4: generated designs must pass every check, stay inside the envelope, and add up.
import { describe, expect, it } from 'vitest'
import { area, computeEnvelope, NO_BONUS, rect, type SiteInput } from '../src/engine'
import { generateSchemes, parkingNeed, type Scheme } from '../src/engine/schemes'

const G1: SiteInput = { plot: rect(0, 0, 40, 50), roads: [{ edge: 0, width: 12 }], type: 'condo', floorHeight: 3.2, bonuses: NO_BONUS }
const G1C: SiteInput = {
  ...G1,
  plot: [{ x: 14, y: 0 }, { x: 26, y: 0 }, { x: 26, y: 30 }, { x: 40, y: 30 }, { x: 40, y: 80 }, { x: 0, y: 80 }, { x: 0, y: 30 }, { x: 14, y: 30 }],
}
// Roughly the starter lot on Soi Sukhumvit 24: 5 corners, skewed.
const IRREG: SiteInput = {
  ...G1,
  plot: [{ x: 0, y: 0 }, { x: 38, y: 0 }, { x: 41, y: 44 }, { x: 13, y: 47 }, { x: -2, y: 45 }],
}
const BIG: SiteInput = { ...G1, plot: rect(0, 0, 70, 90), roads: [{ edge: 0, width: 20 }] }

function invariants(s: Scheme) {
  const d = s.report.design
  const sum = d.floorAreas.reduce((a, b) => a + b, 0)
  // What's drawn is what's counted: the top floor is cut back, not just discounted (audit F-07).
  expect(sum).toBeCloseTo(d.gfa, 3)
  expect(d.gfa).toBeLessThanOrEqual(d.gfaUntrimmed + 1e-6)
  d.floors.forEach((r, i) => expect(area(r)).toBeCloseTo(d.floorAreas[i], 3))
  expect(s.split.parking + s.split.residential).toBeCloseTo(d.gfa, 3)
  expect(s.split.saleable).toBeCloseTo(s.split.residential * 0.75, 3)
  expect(s.split.parking).toBeGreaterThanOrEqual(Math.min(parkingNeed(d.gfa).area, sum) - 1)
  expect(s.floorUse.length).toBe(d.floors.length)
  expect(s.report.checks.filter((c) => !c.pass)).toEqual([])
}

describe.each([
  ['G1 40 × 50', G1],
  ['G1-C flag lot', G1C],
  ['irregular 5-corner lot', IRREG],
  ['70 × 90 on a 20 m road', BIG],
  ['G1 low-rise', { ...G1, type: 'lowrise' } as SiteInput],
  ['G1 with +20% bonus', { ...G1, bonuses: { affordable: 0.2, rainwater: 0, energyLevel: 0 } }],
])('%s', (_name, input) => {
  const env = computeEnvelope(input)
  const t0 = performance.now()
  const schemes = generateSchemes(env)
  const ms = performance.now() - t0
  it('produces a tower and a slab that pass every check and add up', () => {
    expect(schemes.map((s) => s.kind)).toEqual(['tower', 'slab'])
    for (const s of schemes) invariants(s)
    // Planted ground drawn = permeable area counted.
    for (const s of schemes) expect(Math.abs(area(s.planted) - s.report.use.permeable)).toBeLessThan(1)
    expect(ms).toBeLessThan(2000) // generous: catches a runaway search, not a slow machine
  })
})

describe('G1 tower: rear planting strip matches the hand-derived G1-B', () => {
  const env = computeEnvelope(G1)
  const [tower, slab] = generateSchemes(env)
  it('planting sized to the floor area reached (≤ 8 m, the full-FAR answer), ≥ 95% of FAR', () => {
    // At 16,000 m² the strip is 8 m (G1-B). The tower reaches a little less, so it needs a little less.
    expect(tower.params.rearTrim).toBeLessThanOrEqual(8.05)
    expect(tower.params.rearTrim).toBeGreaterThan(7)
    expect(tower.report.use.permeable).toBeGreaterThanOrEqual(0.02 * tower.report.design.gfa - 0.5)
    expect(tower.reach).toBeGreaterThanOrEqual(0.95)
    expect(slab.reach).toBeGreaterThanOrEqual(0.95)
  })
})

describe('MR 33 Cl.2: over 30,000 m² on a 16 m road', () => {
  const env = computeEnvelope({ ...BIG, roads: [{ edge: 0, width: 16 }] })
  it('flags the road gate as a site failure, and no scheme claims to pass', () => {
    expect(env.mr33.checks.find((c) => c.id === 'mr33-road18')?.pass).toBe(false)
    const schemes = generateSchemes(env)
    expect(schemes).toHaveLength(2)
    expect(schemes.every((s) => !s.report.pass && s.report.checks.some((c) => c.id === 'mr33-road18' && !c.pass))).toBe(true)
  })
})

describe('Continuity: nudging a corner never makes a design jump', () => {
  // Found in the browser: a 3 m nudge on the starter lot dropped the tower 30% because a podium step
  // switched on at a 30 m width threshold. Both options are now evaluated and the better one kept.
  it('tower and slab change by < 5% of max floor area per 1 m of corner movement', async () => {
    const { STARTER_PLOT } = await import('../src/state/store')
    const { centroid, makeProjection } = await import('../src/geo/project')
    const P = makeProjection(centroid(STARTER_PLOT))
    let prev: number[] | null = null
    for (let dx = -8; dx <= 8; dx++) {
      const plot = STARTER_PLOT.map((p, i) => (i === 2 ? ([p[0] + dx * 0.00001, p[1]] as [number, number]) : p))
      const env = computeEnvelope({ ...G1, plot: plot.map(P.toLocal) })
      const g = generateSchemes(env).map((s) => s.report.design.gfa)
      if (prev) g.forEach((v, i) => expect(Math.abs(v - prev![i]) / env.far.maxGfa).toBeLessThan(0.05))
      prev = g
    }
  })
})

// Audit H1: the "show each rule's effect" toggles must not let a design skip a rule.
describe('rule toggles never relax the designs', () => {
  const off = { setbacks: false, frontOpen: false, heightPlane: false }
  it.each([['G1', G1], ['G1-C', G1C], ['irregular', IRREG]] as const)('%s: same designs, checked against every rule', (_, input) => {
    const full = generateSchemes(computeEnvelope(input))
    const toggled = generateSchemes(computeEnvelope({ ...input, apply: off }))
    expect(toggled.map((s) => s.report.design.gfa)).toEqual(full.map((s) => s.report.design.gfa))
    const fullEnv = computeEnvelope(input)
    for (const s of toggled) {
      const env = computeEnvelope({ ...input, apply: off })
      expect(env.baseArea).toBeGreaterThan(fullEnv.baseArea) // the toggle really changed the envelope
      const height = s.report.checks.find((c) => c.id === 'height')!
      const setbacks = s.report.checks.find((c) => c.id === 'setbacks')!
      expect(height.required).toContain(`${fullEnv.governingRoadWidth}`)
      expect(setbacks.required).not.toMatch(/^0 /)
      expect(s.report.checks.filter((c) => !c.pass)).toEqual([])
    }
  })
})

// Audit F-07 / P2-02 follow-ups.
describe('honest checks', () => {
  it('the FAR check fails when the drawn floors overshoot', async () => {
    const { checkDesign } = await import('../src/engine/design')
    const env = computeEnvelope(G1)
    const s = generateSchemes(env)[0]
    const d = s.report.design
    const extra = { ...d, floors: [...d.floors, d.floors[1]], floorAreas: [...d.floorAreas, d.floorAreas[1]] }
    expect(checkDesign(env, extra).checks.find((c) => c.id === 'far')!.pass).toBe(false)
  })
  it('a placeholder road width cannot pass MR 33 Cl.2', () => {
    const env = computeEnvelope({ ...G1, roads: [{ edge: 0, width: 10, widthUnknown: true }] })
    const c = env.mr33.checks.find((x) => x.id === 'mr33-road')!
    expect(c.pass).toBe(false)
    expect(c.actual).toMatch(/unknown/)
    expect(computeEnvelope({ ...G1, roads: [{ edge: 0, width: 10 }] }).mr33.checks.find((x) => x.id === 'mr33-road')!.pass).toBe(true)
  })
})

// Audit low items: the engine rejects inputs the UI should never send, instead of computing garbage.
describe('engine input guards', () => {
  const err = (input: SiteInput) => computeEnvelope(input).errors.join(' ')
  it('non-finite corner', () => expect(err({ ...G1, plot: [...G1.plot.slice(0, 3), { x: NaN, y: 5 }] })).toMatch(/invalid position/))
  it('road width NaN, zero or negative', () => {
    for (const w of [NaN, 0, -5]) expect(err({ ...G1, roads: [{ edge: 0, width: w }] })).toMatch(/road width/)
  })
  it('road on an edge the plot does not have', () => expect(err({ ...G1, roads: [{ edge: 9, width: 12 }] })).toMatch(/does not have/))
  it('zero-length road edge', () => {
    const plot = [G1.plot[0], G1.plot[0], ...G1.plot.slice(1)]
    expect(err({ ...G1, plot, roads: [{ edge: 0, width: 12 }] })).toMatch(/no length/)
  })
  it('floor height 0 falls back to 3.2 m everywhere, including design heights', () => {
    const env = computeEnvelope({ ...G1, floorHeight: 0 })
    expect(env.input.floorHeight).toBe(3.2)
    for (const s of generateSchemes(env)) expect(s.report.design.height).toBeCloseTo(s.report.design.floors.length * 3.2, 6)
  })
})
