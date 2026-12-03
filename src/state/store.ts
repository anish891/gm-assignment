import { create } from 'zustand'
import type { BuildingType } from '../rules/y10'
import type { Bonuses } from '../engine/envelope'
import { centroid, makeProjection, type LngLat } from '../geo/project'
import type { WidthSource } from '../geo/osmRoads'

export interface RoadState {
  edge: number
  width: number
  source: WidthSource
  name?: string
  detail?: string
  loading?: boolean
  /** Id of the OSM lookup filling this road in. It survives edge renumbering when corners are added or removed. */
  lookup?: number
}

export type Mode = 'draw' | 'edit'
export type View = 'envelope' | 'tower' | 'slab'
export type Apply = { setbacks: boolean; frontOpen: boolean; heightPlane: boolean }

// A real lot on the east side of Soi Sukhumvit 24 (OSM way 328942767), about 40 × 45 m, slightly irregular.
export const STARTER_PLOT: LngLat[] = [
  [100.5689064, 13.7284965],
  [100.5687692, 13.7281803],
  [100.5691325, 13.7279999],
  [100.5692762, 13.7282152],
  [100.5693133, 13.728347],
]
export const STARTER_ROADS: RoadState[] = [
  { edge: 0, width: 12, source: 'osm-class', name: 'Soi Sukhumvit 24', detail: 'No width or lanes tag; typical for highway=tertiary (estimate)' },
]

/** Shared origin for the engine's local metres and the 3D scene. Moves only when the plot moves far away. */
function recentre(origin: LngLat, plot: LngLat[]): LngLat {
  if (plot.length < 3) return origin
  const c = centroid(plot)
  const p = makeProjection(origin).toLocal(c)
  return Math.hypot(p.x, p.y) > 300 ? c : origin
}

interface State {
  view: View
  siteOrigin: LngLat
  plot: LngLat[]
  closed: boolean
  mode: Mode
  roads: RoadState[]
  selectedEdge: number | null
  type: BuildingType
  floorHeight: number
  bonuses: Bonuses
  apply: Apply
  set: (p: Partial<State>) => void
  startDrawing: () => void
  addVertex: (p: LngLat) => void
  closePlot: () => void
  moveVertex: (i: number, p: LngLat) => void
  insertVertex: (afterEdge: number, p: LngLat) => void
  deleteVertex: (i: number) => void
  setRoad: (r: RoadState) => void
  removeRoad: (edge: number) => void
  resetStarter: () => void
}

export const useStore = create<State>((set) => ({
  view: 'envelope',
  siteOrigin: centroid(STARTER_PLOT),
  plot: STARTER_PLOT,
  closed: true,
  mode: 'edit',
  roads: STARTER_ROADS,
  selectedEdge: 0,
  type: 'condo',
  floorHeight: 3.2,
  bonuses: { affordable: 0, rainwater: 0, energyLevel: 0 },
  apply: { setbacks: true, frontOpen: true, heightPlane: true },
  set: (p) => set(p),
  startDrawing: () => set({ plot: [], closed: false, mode: 'draw', roads: [], selectedEdge: null }),
  addVertex: (p) => set((s) => ({ plot: [...s.plot, p] })),
  closePlot: () => set((s) => (s.plot.length >= 3 ? { closed: true, mode: 'edit', siteOrigin: recentre(s.siteOrigin, s.plot) } : {})),
  moveVertex: (i, p) => set((s) => {
    const plot = s.plot.map((q, j) => (j === i ? p : q))
    return { plot, siteOrigin: recentre(s.siteOrigin, plot) }
  }),
  insertVertex: (e, p) =>
    set((s) => {
      const plot = [...s.plot.slice(0, e + 1), p, ...s.plot.slice(e + 1)]
      // Edge e splits into e and e+1; a road on e stays on both halves.
      const roads: RoadState[] = []
      for (const r of s.roads) {
        if (r.edge < e) roads.push(r)
        else if (r.edge === e) roads.push(r, { ...r, edge: e + 1 })
        else roads.push({ ...r, edge: r.edge + 1 })
      }
      return { plot, roads, selectedEdge: null }
    }),
  deleteVertex: (i) =>
    set((s) => {
      if (s.plot.length <= 3) return {}
      const n = s.plot.length
      const plot = s.plot.filter((_, j) => j !== i)
      // Edges i−1 and i merge into edge i−1 (mod n). Keep a road if either half had one.
      const prev = (i - 1 + n) % n
      const roads: RoadState[] = []
      const merged = s.roads.find((r) => r.edge === prev) ?? s.roads.find((r) => r.edge === i)
      for (const r of s.roads) {
        if (r.edge === prev || r.edge === i) continue
        roads.push({ ...r, edge: r.edge > i ? r.edge - 1 : r.edge })
      }
      if (merged) roads.push({ ...merged, edge: i === 0 ? n - 2 : prev })
      return { plot, roads, selectedEdge: null }
    }),
  setRoad: (r) => set((s) => ({ roads: [...s.roads.filter((x) => x.edge !== r.edge), r].sort((a, b) => a.edge - b.edge) })),
  removeRoad: (edge) => set((s) => ({ roads: s.roads.filter((r) => r.edge !== edge) })),
  resetStarter: () => set({ siteOrigin: centroid(STARTER_PLOT), plot: STARTER_PLOT, roads: STARTER_ROADS, closed: true, mode: 'edit', selectedEdge: 0 }),
}))
