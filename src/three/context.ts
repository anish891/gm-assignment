// Context buildings from the OpenMapTiles `building` layer, with the D-013 height fallback.
// render_height is OSM `height`, else levels × 3.66, else 5 (OpenMapTiles default). We read 5 m with
// no base as "no data" and estimate from the footprint instead, and mark those buildings as estimated.
import { area, ccw, intersect, type Region, type Ring } from '../engine/geom'
import type { Projection } from '../geo/project'

export interface ContextBuilding {
  rings: Region
  base: number
  height: number
  estimated: boolean
}

export interface ContextStats {
  total: number
  fromOsm: number
  estimated: number
  hiddenInPlot: number
}

const FLOOR = 3.2 // D-013: Thai residential floor-to-floor
export function estimateHeight(footprint: number): number {
  if (footprint < 150) return 2 * FLOOR
  if (footprint <= 1000) return 4 * FLOOR
  return 8 * FLOOR
}

type Feat = { id?: string | number; geometry: GeoJSON.Geometry; properties: Record<string, unknown> }

export function buildContext(features: Feat[], proj: Projection, plot: Ring | null, radius: number): { buildings: ContextBuilding[]; stats: ContextStats } {
  const seen = new Set<string>()
  const ids = { osm: new Set<string | number>(), est: new Set<string | number>(), hidden: new Set<string | number>() }
  const out: ContextBuilding[] = []
  const plotRg: Region = plot && plot.length >= 3 ? [ccw(plot)] : []
  for (const f of features) {
    if (f.properties.hide_3d) continue
    const polys = f.geometry.type === 'Polygon' ? [f.geometry.coordinates] : f.geometry.type === 'MultiPolygon' ? f.geometry.coordinates : []
    for (const poly of polys) {
      const outer = poly[0]
      if (!outer || outer.length < 4) continue
      // Tile pieces repeat across tiles; dedupe on id + first vertex.
      const key = `${f.id}:${outer[0][0].toFixed(7)},${outer[0][1].toFixed(7)}:${outer.length}`
      if (seen.has(key)) continue
      seen.add(key)
      const rings: Region = poly.map((r, i) => {
        const ring = r.slice(0, -1).map((c) => proj.toLocal([c[0], c[1]]))
        const a = ccw(ring)
        return i === 0 ? a : [...a].reverse()
      })
      const c = rings[0][0]
      if (Math.hypot(c.x, c.y) > radius) continue
      const fp = area(rings)
      if (fp < 4) continue
      const id = f.id ?? key
      if (plotRg.length) {
        const inside = area(intersect(rings, plotRg))
        if (inside > 0.3 * fp) {
          ids.hidden.add(id)
          continue
        }
      }
      const rh = Number(f.properties.render_height ?? 0)
      const rb = Number(f.properties.render_min_height ?? 0)
      const estimated = rh === 5 && rb === 0
      const height = estimated ? estimateHeight(fp) : Math.max(rh, rb + 1)
      ;(estimated ? ids.est : ids.osm).add(id)
      out.push({ rings, base: rb, height, estimated })
    }
  }
  return {
    buildings: out,
    stats: { total: ids.osm.size + ids.est.size, fromOsm: ids.osm.size, estimated: ids.est.size, hiddenInPlot: ids.hidden.size },
  }
}
