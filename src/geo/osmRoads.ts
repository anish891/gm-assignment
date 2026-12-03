// Prefill a road's width from OpenStreetMap (D-007, D-022). The vector tiles carry no width or lanes,
// so this asks Overpass for highways next to the edge. Sukhumvit sample: 0 of 25 named roads had
// `width`, 11 had `lanes`, so most answers are estimates and the UI says so.
import type { LngLat } from './project'
import { makeProjection } from './project'

export type WidthSource = 'osm-width' | 'osm-lanes' | 'osm-class' | 'not-found' | 'user'

export interface RoadGuess {
  width: number
  source: WidthSource
  name?: string
  highway?: string
  detail: string
}

const ENDPOINTS = ['https://overpass-api.de/api/interpreter', 'https://overpass.private.coffee/api/interpreter']

/** Road reserve estimate by OSM class when no tag helps, in metres. Labelled as an estimate in the UI. */
export const CLASS_WIDTH: Record<string, number> = {
  motorway: 40, trunk: 40, primary: 30, secondary: 20, tertiary: 12, unclassified: 8, residential: 8,
  living_street: 6, service: 6, primary_link: 12, secondary_link: 10, tertiary_link: 10,
  minor: 8, // OpenMapTiles class for residential / unclassified / living_street
}
const LANE_W = 3.25
/** Reserve beyond the carriageway (kerbs, footpaths) added to a lanes-based width. */
const LANES_EXTRA = 2

const cache = new Map<string, RoadGuess>()

interface OverpassWay {
  tags?: Record<string, string>
  geometry?: { lat: number; lon: number }[]
}

function segDist(p: { x: number; y: number }, a: { x: number; y: number }, b: { x: number; y: number }) {
  const abx = b.x - a.x
  const aby = b.y - a.y
  const l2 = abx * abx + aby * aby
  const t = l2 ? Math.max(0, Math.min(1, ((p.x - a.x) * abx + (p.y - a.y) * aby) / l2)) : 0
  return { d: Math.hypot(p.x - a.x - abx * t, p.y - a.y - aby * t), dir: { x: abx, y: aby } }
}

/** Best-guess width of the road beside the plot edge a–b. `outside` is a point just outside the plot. */
export async function guessRoadWidth(a: LngLat, b: LngLat, outside: LngLat, signal?: AbortSignal): Promise<RoadGuess> {
  const key = `${outside[0].toFixed(5)},${outside[1].toFixed(5)}`
  const hit = cache.get(key)
  if (hit) return hit
  const q = `[out:json][timeout:10];way(around:30,${outside[1]},${outside[0]})["highway"~"^(motorway|trunk|primary|secondary|tertiary|unclassified|residential|living_street|service)(_link)?$"];out tags geom;`
  let ways: OverpassWay[] | null = null
  for (const url of ENDPOINTS) {
    try {
      const ctl = new AbortController()
      const timer = setTimeout(() => ctl.abort(), 7000)
      const relay = () => ctl.abort()
      signal?.addEventListener('abort', relay)
      const res = await fetch(url, { method: 'POST', body: new URLSearchParams({ data: q }), signal: ctl.signal })
        .finally(() => { clearTimeout(timer); signal?.removeEventListener('abort', relay) })
      if (!res.ok) continue
      ways = ((await res.json()) as { elements: OverpassWay[] }).elements
      break
    } catch {
      if (signal?.aborted) throw new DOMException('aborted', 'AbortError')
    }
  }
  if (!ways) return { width: 10, source: 'not-found', detail: 'OSM lookup failed (Overpass busy). Enter the road width.' }

  // Nearest way to the edge midpoint, preferring ones running parallel to the edge.
  const P = makeProjection(outside)
  const ea = P.toLocal(a)
  const eb = P.toLocal(b)
  const ed = { x: eb.x - ea.x, y: eb.y - ea.y }
  const el = Math.hypot(ed.x, ed.y) || 1
  let best: { w: OverpassWay; score: number } | null = null
  for (const w of ways) {
    const g = (w.geometry ?? []).map((p) => P.toLocal([p.lon, p.lat]))
    for (let i = 0; i + 1 < g.length; i++) {
      const { d, dir } = segDist({ x: 0, y: 0 }, g[i], g[i + 1])
      const dl = Math.hypot(dir.x, dir.y) || 1
      const cos = Math.abs((dir.x * ed.x + dir.y * ed.y) / (dl * el))
      const score = d + (cos < 0.8 ? 25 : 0)
      if (!best || score < best.score) best = { w, score }
    }
  }
  if (!best) return { width: 10, source: 'not-found', detail: 'No OSM road within 30 m of this edge. Enter the road width.' }
  const t = best.w.tags ?? {}
  const name = t['name:en'] || t.name
  const hw = t.highway
  let g: RoadGuess
  const w = parseFloat(t.width ?? '')
  const lanes = parseInt(t.lanes ?? '', 10)
  // A width tag outside 2–120 m is a tagging error (or in feet); fall through to lanes / class.
  if (w >= 2 && w <= 120) g = { width: w, source: 'osm-width', name, highway: hw, detail: `OSM width=${t.width}` }
  else if (lanes > 0) {
    const width = Math.round((lanes * LANE_W + LANES_EXTRA) * 2) / 2
    g = { width, source: 'osm-lanes', name, highway: hw, detail: `OSM lanes=${lanes} × ${LANE_W} m + ${LANES_EXTRA} m kerbs (estimate)` }
  } else {
    const width = CLASS_WIDTH[hw?.replace(/_link$/, '') ?? ''] ?? 8
    g = { width, source: 'osm-class', name, highway: hw, detail: `No width or lanes tag; typical for highway=${hw} (estimate)` }
  }
  cache.set(key, g)
  return g
}

/** Instant guess from the vector tiles already on screen (OpenMapTiles `transportation` class). */
export function guessFromTiles(cls: string | undefined, name: string | undefined): RoadGuess | null {
  if (!cls || !(cls in CLASS_WIDTH)) return null
  return { width: CLASS_WIDTH[cls], source: 'osm-class', name, highway: cls, detail: `Typical for a ${cls} road (estimate from map tiles); checking OSM tags…` }
}
