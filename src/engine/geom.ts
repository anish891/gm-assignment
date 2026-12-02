// Pure 2D geometry in local metres. Boolean ops go through clipper2 on an integer grid (1 mm).
import { Clipper, FillRule, type Path64, type Paths64 } from 'clipper2-js'

export type Vec2 = { x: number; y: number }
/** A simple polygon ring (no repeated closing vertex). */
export type Ring = Vec2[]
/** A region: outer rings positive (CCW), holes negative. Empty array = empty region. */
export type Region = Ring[]

const S = 1000 // metres → millimetres

const toPath = (r: Ring): Path64 => r.map((p) => ({ x: Math.round(p.x * S), y: Math.round(p.y * S) })) as Path64
const toPaths = (rg: Region): Paths64 => rg.map(toPath) as Paths64
// Boolean ops can return repeated and collinear vertices, which break later miter offsets. Strip them.
const fromPaths = (ps: Paths64): Region =>
  ps
    .map((p) => Clipper.trimCollinear(Clipper.stripDuplicates(p, true), false))
    .filter((p) => p.length >= 3)
    .map((p) => p.map((q) => ({ x: q.x / S, y: q.y / S })))

export const sub = (a: Vec2, b: Vec2): Vec2 => ({ x: a.x - b.x, y: a.y - b.y })
export const add = (a: Vec2, b: Vec2): Vec2 => ({ x: a.x + b.x, y: a.y + b.y })
export const mul = (a: Vec2, k: number): Vec2 => ({ x: a.x * k, y: a.y * k })
export const dot = (a: Vec2, b: Vec2) => a.x * b.x + a.y * b.y
export const len = (a: Vec2) => Math.hypot(a.x, a.y)
export const norm = (a: Vec2): Vec2 => {
  const l = len(a) || 1
  return { x: a.x / l, y: a.y / l }
}

export function ringArea(r: Ring): number {
  let a = 0
  for (let i = 0; i < r.length; i++) {
    const p = r[i]
    const q = r[(i + 1) % r.length]
    a += p.x * q.y - q.x * p.y
  }
  return a / 2
}

/** Area of a region (holes subtract). */
export const area = (rg: Region): number => rg.reduce((s, r) => s + ringArea(r), 0)

export const ccw = (r: Ring): Ring => (ringArea(r) < 0 ? [...r].reverse() : r)

export function perimeter(rg: Region): number {
  let p = 0
  for (const r of rg) for (let i = 0; i < r.length; i++) p += len(sub(r[(i + 1) % r.length], r[i]))
  return p
}

export const intersect = (a: Region, b: Region): Region =>
  a.length && b.length ? fromPaths(Clipper.Intersect(toPaths(a), toPaths(b), FillRule.NonZero)) : []
export const union = (a: Region, b: Region = []): Region =>
  a.length + b.length ? fromPaths(Clipper.Union(toPaths(a), toPaths(b), FillRule.NonZero)) : []
export const difference = (a: Region, b: Region): Region =>
  !a.length ? [] : !b.length ? a : fromPaths(Clipper.Difference(toPaths(a), toPaths(b), FillRule.NonZero))

/**
 * Every point within d of the segment a–b (a capsule): a rectangle plus a disc at each end.
 * Built from primitives because clipper2-js's InflatePaths returns malformed rings at corners.
 * Discs are circumscribed polygons, so the capsule always covers the true one (setbacks err strict).
 */
export function capsule(a: Vec2, b: Vec2, d: number): Region {
  if (d <= 0) return []
  const t = norm(sub(b, a))
  const nn = { x: -t.y, y: t.x }
  const parts: Region = [disc(a, d), disc(b, d)]
  if (len(sub(b, a)) > 1e-9) parts.push(ccw([add(a, mul(nn, d)), add(a, mul(nn, -d)), add(b, mul(nn, -d)), add(b, mul(nn, d))]))
  return union(parts)
}

/** Outward offset by true distance d (round corners): every point within d of the region. */
export function offsetRound(rg: Region, d: number): Region {
  if (!rg.length || d <= 0) return rg
  const parts: Region = [...rg]
  for (const r of rg) for (let i = 0; i < r.length; i++) parts.push(...capsule(r[i], r[(i + 1) % r.length], d))
  return union(parts)
}

const DISC_N = 48
export function disc(c: Vec2, r: number): Ring {
  const R = r / Math.cos(Math.PI / DISC_N)
  const out: Ring = []
  for (let i = 0; i < DISC_N; i++) {
    const th = (2 * Math.PI * (i + 0.5)) / DISC_N
    out.push({ x: c.x + R * Math.cos(th), y: c.y + R * Math.sin(th) })
  }
  return out
}

/**
 * Outward offset with square (mitred) corners, used for the fire lane: conservative at corners.
 * Union of the region, one rectangle per edge, and a miter quad at each convex corner (bevel if sharper than ~29°).
 */
export function offsetMiter(rg: Region, d: number): Region {
  if (!rg.length || d <= 0) return rg
  const parts: Region = [...rg]
  for (const r of rg) {
    const n = r.length
    // The region is always on the left of its rings (outers CCW, holes CW), so the right normal points out.
    const out = (i: number) => {
      const t = norm(sub(r[(i + 1) % n], r[i]))
      return { x: t.y, y: -t.x }
    }
    for (let i = 0; i < n; i++) {
      const a = r[i]
      const b = r[(i + 1) % n]
      const o = out(i)
      parts.push(ccw([a, b, add(b, mul(o, d)), add(a, mul(o, d))]))
      const n1 = out((i - 1 + n) % n)
      const n2 = o
      const turn = n1.x * n2.y - n1.y * n2.x // > 0 at convex corners of a CCW ring
      if (turn <= 1e-12) continue
      const c = 1 + dot(n1, n2)
      const p1 = add(a, mul(n1, d))
      const p2 = add(a, mul(n2, d))
      if (c > 2 / 16) parts.push(ccw([a, p1, add(a, mul(add(n1, n2), d / c)), p2]))
      else parts.push(ccw([a, p1, p2]))
    }
  }
  return union(parts)
}

const BIG = 100_000 // m, larger than any plot

/**
 * Half-plane {p : (p − origin)·n ≥ c}, as a big rectangle. n must be a unit vector.
 * Used for "at least c metres in from a road line".
 */
export function halfPlane(origin: Vec2, n: Vec2, c: number): Region {
  const t = { x: -n.y, y: n.x }
  const a = add(origin, mul(n, c))
  const b = add(origin, mul(n, c + BIG))
  return [ccw([add(a, mul(t, -BIG)), add(a, mul(t, BIG)), add(b, mul(t, BIG)), add(b, mul(t, -BIG))])]
}

/** Strip of the given width centred on `mid`, running inward along n from depth 0 to `depth`. */
export function strip(mid: Vec2, n: Vec2, width: number, depth: number): Region {
  const t = { x: -n.y, y: n.x }
  const a = add(mid, mul(t, -width / 2))
  const b = add(mid, mul(t, width / 2))
  return [ccw([a, b, add(b, mul(n, depth)), add(a, mul(n, depth))])]
}

export function vertices(rg: Region): Vec2[] {
  return rg.flat()
}

/** Distance from point p to segment a–b. */
export function distToSegment(p: Vec2, a: Vec2, b: Vec2): number {
  const ab = sub(b, a)
  const l2 = dot(ab, ab)
  const t = l2 ? Math.max(0, Math.min(1, dot(sub(p, a), ab) / l2)) : 0
  return len(sub(p, add(a, mul(ab, t))))
}

function segSegDist(a: Vec2, b: Vec2, c: Vec2, d: Vec2): number {
  if (segmentsIntersect(a, b, c, d)) return 0
  return Math.min(distToSegment(a, c, d), distToSegment(b, c, d), distToSegment(c, a, b), distToSegment(d, a, b))
}

/** Min distance from a region's boundary to segment a–b (0 if they touch). */
export function regionToSegment(rg: Region, a: Vec2, b: Vec2): number {
  let m = Infinity
  for (const r of rg) for (let i = 0; i < r.length; i++) m = Math.min(m, segSegDist(r[i], r[(i + 1) % r.length], a, b))
  return m
}

const orient = (a: Vec2, b: Vec2, c: Vec2) => (b.x - a.x) * (c.y - a.y) - (b.y - a.y) * (c.x - a.x)

export function segmentsIntersect(a: Vec2, b: Vec2, c: Vec2, d: Vec2): boolean {
  const o1 = orient(a, b, c)
  const o2 = orient(a, b, d)
  const o3 = orient(c, d, a)
  const o4 = orient(c, d, b)
  return o1 * o2 < 0 && o3 * o4 < 0
}

/** True if any two non-adjacent edges of the ring cross. */
export function isSelfIntersecting(r: Ring): boolean {
  const n = r.length
  for (let i = 0; i < n; i++) {
    for (let j = i + 1; j < n; j++) {
      if (j === i + 1 || (i === 0 && j === n - 1)) continue
      if (segmentsIntersect(r[i], r[(i + 1) % n], r[j], r[(j + 1) % n])) return true
    }
  }
  return false
}

/** Extent of a region projected on direction t (max − min). */
export function extentAlong(rg: Region, t: Vec2): number {
  const v = vertices(rg).map((p) => dot(p, t))
  return v.length ? Math.max(...v) - Math.min(...v) : 0
}

export const bbox = (rg: Region) => {
  const v = vertices(rg)
  return {
    minX: Math.min(...v.map((p) => p.x)),
    maxX: Math.max(...v.map((p) => p.x)),
    minY: Math.min(...v.map((p) => p.y)),
    maxY: Math.max(...v.map((p) => p.y)),
  }
}

export const rect = (x0: number, y0: number, x1: number, y1: number): Ring => [
  { x: x0, y: y0 },
  { x: x1, y: y0 },
  { x: x1, y: y1 },
  { x: x0, y: y1 },
]
