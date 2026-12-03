// The plot and inputs live in the URL hash so a link reproduces the exact scenario.
// A pasted link is untrusted: every field is validated and anything odd falls back to defaults.
import type { LngLat } from '../geo/project'
import type { WidthSource } from '../geo/osmRoads'
import { centroid } from '../geo/project'
import { useStore, type Apply, type RoadState, type View } from './store'

interface Shared {
  v: 1
  p: LngLat[]
  r: { e: number; w: number; s: WidthSource; n?: string }[]
  t: 'condo' | 'lowrise'
  f: number
  b: [number, number, number]
  a: [boolean, boolean, boolean]
  view: View
}

const SOURCES: WidthSource[] = ['osm-width', 'osm-lanes', 'osm-class', 'not-found', 'user']
const num = (x: unknown, lo: number, hi: number) => typeof x === 'number' && Number.isFinite(x) && x >= lo && x <= hi

export function encode(s: ReturnType<typeof useStore.getState>): string {
  const shared: Shared = {
    v: 1,
    p: s.plot.map(([x, y]) => [+x.toFixed(7), +y.toFixed(7)]),
    r: s.roads.map((r) => ({ e: r.edge, w: r.width, s: r.source, ...(r.name ? { n: r.name.slice(0, 80) } : {}) })),
    t: s.type,
    f: s.floorHeight,
    b: [s.bonuses.affordable, s.bonuses.rainwater, s.bonuses.energyLevel],
    a: [s.apply.setbacks, s.apply.frontOpen, s.apply.heightPlane],
    view: s.view,
  }
  const bytes = new TextEncoder().encode(JSON.stringify(shared))
  return btoa(String.fromCharCode(...bytes)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '')
}

export function decode(hash: string): Partial<ReturnType<typeof useStore.getState>> | null {
  const m = /(?:^#|&)s=([A-Za-z0-9_-]{1,20000})/.exec(hash)
  if (!m) return null
  let d: Shared
  try {
    const bin = atob(m[1].replace(/-/g, '+').replace(/_/g, '/'))
    d = JSON.parse(new TextDecoder().decode(Uint8Array.from(bin, (c) => c.charCodeAt(0))))
  } catch {
    return null
  }
  if (!d || d.v !== 1 || !Array.isArray(d.p) || d.p.length < 3 || d.p.length > 200) return null
  const plot = d.p.filter((q) => Array.isArray(q) && num(q[0], -180, 180) && num(q[1], -85, 85)) as LngLat[]
  if (plot.length !== d.p.length) return null
  // A real plot fits in about 2 km; anything larger is a hostile or broken link (and slow to compute).
  const span = (k: 0 | 1) => Math.max(...plot.map((q) => q[k])) - Math.min(...plot.map((q) => q[k]))
  if (span(0) > 0.02 || span(1) > 0.02) return null
  const roads: RoadState[] = (Array.isArray(d.r) ? d.r : [])
    .filter((r) => r && Number.isInteger(r.e) && r.e >= 0 && r.e < plot.length && num(r.w, 1, 120))
    .map((r) => ({ edge: r.e, width: r.w, source: SOURCES.includes(r.s) ? r.s : 'user', name: typeof r.n === 'string' ? r.n.slice(0, 80) : undefined }))
  const b = Array.isArray(d.b) ? d.b : [0, 0, 0]
  const a = Array.isArray(d.a) ? d.a : [true, true, true]
  return {
    plot, roads, closed: true, mode: 'edit', siteOrigin: centroid(plot), selectedEdge: null,
    type: d.t === 'lowrise' ? 'lowrise' : 'condo',
    floorHeight: num(d.f, 2.4, 8) ? d.f : 3.2,
    bonuses: { affordable: num(b[0], 0, 0.2) ? b[0] : 0, rainwater: num(b[1], 0, 0.2) ? b[1] : 0, energyLevel: num(b[2], 0, 4) ? Math.round(b[2]) : 0 },
    apply: { setbacks: a[0] !== false, frontOpen: a[1] !== false, heightPlane: a[2] !== false } as Apply,
    view: (['envelope', 'tower', 'slab'] as View[]).includes(d.view) ? d.view : 'envelope',
  }
}

/** Load state from the URL once, then keep the URL in step (debounced, no history spam). */
export function syncUrl() {
  const init = decode(location.hash)
  if (init) useStore.setState(init)
  let t: ReturnType<typeof setTimeout> | undefined
  useStore.subscribe((s) => {
    if (!s.closed) return
    clearTimeout(t)
    t = setTimeout(() => history.replaceState(null, '', `#s=${encode(s)}`), 300)
  })
  return !!init
}

export function shareUrl() {
  return `${location.origin}${location.pathname}#s=${encode(useStore.getState())}`
}
