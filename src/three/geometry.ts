// Region (local metres) → Three.js extruded geometry. Local axes: x east, y north, z up.
import * as THREE from 'three'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import { ringArea, type Region, type Ring } from '../engine/geom'

function pointInRing(p: { x: number; y: number }, r: Ring) {
  let inside = false
  for (let i = 0, j = r.length - 1; i < r.length; j = i++) {
    if (r[i].y > p.y !== r[j].y > p.y && p.x < ((r[j].x - r[i].x) * (p.y - r[i].y)) / (r[j].y - r[i].y) + r[i].x) inside = !inside
  }
  return inside
}

/** Clipper region (outers CCW, holes CW) → Three shapes with holes. */
export function regionToShapes(rg: Region): THREE.Shape[] {
  const outers = rg.filter((r) => ringArea(r) > 0)
  const holes = rg.filter((r) => ringArea(r) < 0)
  const shapes = outers.map((o) => ({ ring: o, shape: new THREE.Shape(o.map((p) => new THREE.Vector2(p.x, p.y))) }))
  for (const h of holes) {
    const owner = shapes.find((s) => pointInRing(h[0], s.ring)) ?? shapes[0]
    owner?.shape.holes.push(new THREE.Path(h.map((p) => new THREE.Vector2(p.x, p.y))))
  }
  return shapes.map((s) => s.shape)
}

/** Prism from z0 to z1. Returns null for empty regions. */
export function prism(rg: Region | THREE.Shape[], z0: number, z1: number): THREE.BufferGeometry | null {
  const shapes = Array.isArray(rg) && rg.length && rg[0] instanceof THREE.Shape ? (rg as THREE.Shape[]) : regionToShapes(rg as Region)
  if (!shapes.length || z1 <= z0) return null
  const g = new THREE.ExtrudeGeometry(shapes, { depth: z1 - z0, bevelEnabled: false, curveSegments: 1 })
  g.translate(0, 0, z0)
  return g
}

export function paint(g: THREE.BufferGeometry, color: THREE.Color) {
  const n = g.getAttribute('position').count
  const c = new Float32Array(n * 3)
  for (let i = 0; i < n; i++) c.set([color.r, color.g, color.b], i * 3)
  g.setAttribute('color', new THREE.BufferAttribute(c, 3))
  return g
}

export function merge(gs: (THREE.BufferGeometry | null)[]): THREE.BufferGeometry | null {
  const list = gs.filter((g): g is THREE.BufferGeometry => !!g)
  if (!list.length) return null
  // ExtrudeGeometry is non-indexed with groups; drop groups so merge works on one material.
  for (const g of list) g.clearGroups()
  const m = mergeGeometries(list, false)
  for (const g of list) g.dispose()
  return m
}
