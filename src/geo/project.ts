// Local tangent plane: lng/lat ↔ metres east/north of an origin. Equirectangular with WGS84 radii of
// curvature at the origin latitude; error well under 0.1% across a few hundred metres.
import type { Vec2 } from '../engine/geom'

export type LngLat = [number, number]

export interface Projection {
  origin: LngLat
  toLocal: (p: LngLat) => Vec2
  toLngLat: (p: Vec2) => LngLat
}

export function makeProjection(origin: LngLat): Projection {
  const phi = (origin[1] * Math.PI) / 180
  // metres per degree of latitude / longitude at phi (WGS84 series)
  const ky = 111132.954 - 559.822 * Math.cos(2 * phi) + 1.175 * Math.cos(4 * phi)
  const kx = 111412.84 * Math.cos(phi) - 93.5 * Math.cos(3 * phi)
  return {
    origin,
    toLocal: ([lng, lat]) => ({ x: (lng - origin[0]) * kx, y: (lat - origin[1]) * ky }),
    toLngLat: ({ x, y }) => [origin[0] + x / kx, origin[1] + y / ky],
  }
}

export function centroid(ring: LngLat[]): LngLat {
  const n = ring.length || 1
  return [ring.reduce((s, p) => s + p[0], 0) / n, ring.reduce((s, p) => s + p[1], 0) / n]
}
