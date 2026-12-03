// Shared links: round trip, and untrusted input never breaks the app.
import { describe, expect, it } from 'vitest'
import { decode, encode } from '../src/state/urlState'
import { useStore } from '../src/state/store'

const b64 = (o: unknown) => btoa(JSON.stringify(o)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '')

describe('URL state', () => {
  it('round-trips the plot, roads, type, bonuses and view', () => {
    useStore.setState({ type: 'lowrise', floorHeight: 3.4, bonuses: { affordable: 0.1, rainwater: 0, energyLevel: 2 }, view: 'slab' })
    const s = useStore.getState()
    const d = decode(`#s=${encode(s)}`)!
    expect(d.plot).toEqual(s.plot.map(([x, y]) => [+x.toFixed(7), +y.toFixed(7)]))
    expect(d.roads!.map((r) => [r.edge, r.width])).toEqual(s.roads.map((r) => [r.edge, r.width]))
    expect(d.type).toBe('lowrise')
    expect(d.floorHeight).toBe(3.4)
    expect(d.bonuses).toEqual({ affordable: 0.1, rainwater: 0, energyLevel: 2 })
    expect(d.view).toBe('slab')
  })
  it('ignores garbage and out-of-range values', () => {
    expect(decode('#s=%%%')).toBeNull()
    expect(decode('#s=bm90IGpzb24')).toBeNull() // "not json"
    expect(decode(`#s=${b64({ v: 1, p: [[0, 0], [1, 1]] })}`)).toBeNull() // < 3 corners
    expect(decode(`#s=${b64({ v: 1, p: [[0, 0], [1, 1], [999, 0]] })}`)).toBeNull() // bad longitude
    expect(decode(`#s=${b64({ v: 1, p: [[100, 13], [101, 13], [101, 14]] })}`)).toBeNull() // ~100 km plot: not a plot
    const d = decode(`#s=${b64({ v: 1, p: [[100, 13], [100.001, 13], [100.001, 13.001]], r: [{ e: 7, w: 12 }, { e: 0, w: -5 }, { e: 1, w: 10, n: '<img src=x onerror=alert(1)>' }], t: 'castle', f: 99, b: [5, 0, 9], a: [false], view: 'x' })}`)!
    expect(d.roads).toHaveLength(1) // edge 7 doesn't exist, width −5 rejected
    expect(d.roads![0].name).toBe('<img src=x onerror=alert(1)>') // kept as text; React escapes it
    expect(d.type).toBe('condo')
    expect(d.floorHeight).toBe(3.2)
    expect(d.bonuses).toEqual({ affordable: 0, rainwater: 0, energyLevel: 0 })
    expect(d.apply).toEqual({ setbacks: false, frontOpen: true, heightPlane: true })
    expect(d.view).toBe('envelope')
  })
})
