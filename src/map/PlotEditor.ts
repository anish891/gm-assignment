// Draw and edit the plot on the map, and pick which edges face a road. Imperative MapLibre code,
// driven by the zustand store. The envelope overlay (2D) is pushed in from React.
import type * as GeoJSON from 'geojson'
import type { GeoJSONSource, Map as MlMap, MapLayerMouseEvent, MapMouseEvent } from 'maplibre-gl'
import type { Envelope } from '../engine/envelope'
import { ringArea, type Region } from '../engine/geom'
import { guessFromTiles, guessRoadWidth } from '../geo/osmRoads'
import { makeProjection, centroid, type LngLat, type Projection } from '../geo/project'
import { useStore, type RoadState } from '../state/store'

type FC = GeoJSON.FeatureCollection
const fc = (features: GeoJSON.Feature[]): FC => ({ type: 'FeatureCollection', features })

const SRC = { plot: 'pe-plot', edges: 'pe-edges', verts: 'pe-verts', mids: 'pe-mids', draft: 'pe-draft', env: 'pe-env' }

export const ROAD_COLOR = '#e8590c'
export const EDGE_COLOR = '#1971c2'

export class PlotEditor {
  private map: MlMap
  private drag: { kind: 'vertex'; i: number } | null = null
  private dragMoved = false
  private pendingInsert: { edge: number; x: number; y: number } | null = null
  private raf = 0
  private pending: LngLat | null = null
  private cursor: LngLat | null = null
  private unsub: () => void
  private lookups = new Map<number, AbortController>()
  private lookupSeq = 0
  /** Aborted on destroy: removes the window listeners this editor added. */
  private life = new AbortController()

  constructor(map: MlMap) {
    this.map = map
    map.doubleClickZoom.disable()
    this.addLayers()
    this.bind()
    this.unsub = useStore.subscribe(() => this.render())
    this.render()
  }

  destroy() {
    this.unsub()
    this.life.abort()
    for (const c of this.lookups.values()) c.abort()
  }

  private addLayers() {
    const m = this.map
    for (const id of Object.values(SRC)) m.addSource(id, { type: 'geojson', data: fc([]) })
    m.addLayer({ id: 'pe-env-setback', type: 'fill', source: SRC.env, filter: ['==', ['get', 'kind'], 'setback'], paint: { 'fill-color': '#f08c00', 'fill-opacity': 0.12 } })
    m.addLayer({ id: 'pe-env-base', type: 'fill', source: SRC.env, filter: ['==', ['get', 'kind'], 'base'], paint: { 'fill-color': '#2f9e44', 'fill-opacity': 0.35 } })
    m.addLayer({ id: 'pe-env-base-line', type: 'line', source: SRC.env, filter: ['==', ['get', 'kind'], 'base'], paint: { 'line-color': '#2b8a3e', 'line-width': 1.5, 'line-dasharray': [2, 1] } })
    m.addLayer({ id: 'pe-plot-fill', type: 'fill', source: SRC.plot, paint: { 'fill-color': ['case', ['get', 'bad'], '#e03131', '#1971c2'], 'fill-opacity': 0.08 } })
    m.addLayer({ id: 'pe-draft', type: 'line', source: SRC.draft, paint: { 'line-color': EDGE_COLOR, 'line-width': 2, 'line-dasharray': [2, 2] } })
    m.addLayer({
      id: 'pe-edges', type: 'line', source: SRC.edges, layout: { 'line-cap': 'round' },
      paint: {
        'line-color': ['case', ['get', 'bad'], '#e03131', ['get', 'road'], ROAD_COLOR, EDGE_COLOR],
        'line-width': ['case', ['get', 'selected'], 7, ['get', 'road'], 5, 3],
      },
    })
    m.addLayer({ id: 'pe-edges-hit', type: 'line', source: SRC.edges, paint: { 'line-color': '#000', 'line-opacity': 0, 'line-width': 18 } })
    m.addLayer({
      id: 'pe-road-labels', type: 'symbol', source: SRC.edges, filter: ['get', 'road'],
      layout: { 'symbol-placement': 'line-center', 'text-field': ['get', 'label'], 'text-size': 12, 'text-offset': [0, -1.1], 'text-font': ['Noto Sans Bold'] },
      paint: { 'text-color': ROAD_COLOR, 'text-halo-color': '#fff', 'text-halo-width': 2 },
    })
    m.addLayer({ id: 'pe-mids', type: 'circle', source: SRC.mids, paint: { 'circle-radius': 4, 'circle-color': '#fff', 'circle-stroke-color': EDGE_COLOR, 'circle-stroke-width': 1.5, 'circle-opacity': 0.9 } })
    m.addLayer({ id: 'pe-verts', type: 'circle', source: SRC.verts, paint: { 'circle-radius': ['case', ['get', 'first'], 7, 6], 'circle-color': '#fff', 'circle-stroke-color': EDGE_COLOR, 'circle-stroke-width': 2.5 } })
  }

  private bind() {
    const m = this.map
    const canvas = m.getCanvasContainer()

    m.on('mouseenter', 'pe-verts', () => { if (!this.drag) canvas.style.cursor = 'move' })
    m.on('mouseleave', 'pe-verts', () => { if (!this.drag) canvas.style.cursor = '' })
    m.on('mouseenter', 'pe-mids', () => { if (!this.drag) canvas.style.cursor = 'copy' })
    m.on('mouseleave', 'pe-mids', () => { if (!this.drag) canvas.style.cursor = '' })
    m.on('mouseenter', 'pe-edges-hit', () => { if (!this.drag && useStore.getState().mode === 'edit') canvas.style.cursor = 'pointer' })
    m.on('mouseleave', 'pe-edges-hit', () => { if (!this.drag) canvas.style.cursor = '' })

    m.on('mousedown', 'pe-verts', (e: MapLayerMouseEvent) => {
      const s = useStore.getState()
      if (s.mode !== 'edit' || e.originalEvent.button !== 0) return
      e.preventDefault()
      this.drag = { kind: 'vertex', i: e.features![0].properties!.i as number }
      this.dragMoved = false
      m.dragPan.disable()
    })
    m.on('mousedown', 'pe-mids', (e: MapLayerMouseEvent) => {
      const s = useStore.getState()
      if (s.mode !== 'edit' || e.originalEvent.button !== 0) return
      e.preventDefault()
      // Insert only once the mouse moves, so a plain click on the dot still selects the edge.
      this.pendingInsert = { edge: e.features![0].properties!.i as number, x: e.point.x, y: e.point.y }
      m.dragPan.disable()
    })
    m.on('mousemove', (e: MapMouseEvent) => {
      const s = useStore.getState()
      const pi = this.pendingInsert
      if (pi && Math.hypot(e.point.x - pi.x, e.point.y - pi.y) > 3) {
        s.insertVertex(pi.edge, [e.lngLat.lng, e.lngLat.lat])
        this.drag = { kind: 'vertex', i: pi.edge + 1 }
        this.pendingInsert = null
      }
      if (this.drag) {
        this.dragMoved = true
        this.pending = [e.lngLat.lng, e.lngLat.lat]
        if (!this.raf) this.raf = requestAnimationFrame(() => this.flushDrag())
      } else if (s.mode === 'draw') {
        this.cursor = [e.lngLat.lng, e.lngLat.lat]
        this.renderDraft()
      }
    })
    const endDrag = () => {
      if (this.pendingInsert) {
        this.pendingInsert = null
        m.dragPan.enable()
      }
      if (!this.drag) return
      this.flushDrag()
      this.drag = null
      m.dragPan.enable()
      canvas.style.cursor = ''
    }
    m.on('mouseup', endDrag)
    window.addEventListener('mouseup', endDrag, { signal: this.life.signal })

    m.on('contextmenu', 'pe-verts', (e: MapLayerMouseEvent) => {
      e.preventDefault()
      useStore.getState().deleteVertex(e.features![0].properties!.i as number)
    })

    m.on('click', (e: MapMouseEvent) => {
      const s = useStore.getState()
      if (s.mode === 'draw') {
        const pt: LngLat = [e.lngLat.lng, e.lngLat.lat]
        const last = s.plot[s.plot.length - 1]
        if (last && this.px(last, pt) < 6) return // second click of a double-click
        const first = s.plot[0]
        if (first && s.plot.length >= 3 && this.px(first, pt) < 12) return s.closePlot()
        s.addVertex(pt)
        return
      }
      if (this.dragMoved) {
        this.dragMoved = false
        return
      }
      const hits = m.queryRenderedFeatures(e.point, { layers: ['pe-verts', 'pe-edges-hit'] })
      const edge = hits.find((h) => h.layer.id === 'pe-edges-hit')
      if (hits.some((h) => h.layer.id === 'pe-verts') || !edge) {
        if (!hits.length) s.set({ selectedEdge: null })
        return
      }
      const i = edge.properties.i as number
      if (s.roads.some((r) => r.edge === i)) s.set({ selectedEdge: i })
      else this.markRoad(i)
    })
    m.on('dblclick', (e) => {
      const s = useStore.getState()
      if (s.mode === 'draw') {
        e.preventDefault()
        s.closePlot()
      }
    })
    window.addEventListener('keydown', (e) => {
      const s = useStore.getState()
      if (s.mode !== 'draw') return
      // Keys typed into a field (e.g. place search) belong to that field, not the plot.
      const t = e.target as HTMLElement | null
      if (t && (t.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName))) return
      if (e.key === 'Enter' || e.key === 'Escape') s.closePlot()
      if (e.key === 'Backspace') s.set({ plot: s.plot.slice(0, -1) })
    }, { signal: this.life.signal })
  }

  private px(a: LngLat, b: LngLat) {
    const p = this.map.project(a)
    const q = this.map.project(b)
    return Math.hypot(p.x - q.x, p.y - q.y)
  }

  private flushDrag() {
    cancelAnimationFrame(this.raf)
    this.raf = 0
    if (this.drag && this.pending) useStore.getState().moveVertex(this.drag.i, this.pending)
    this.pending = null
  }

  /** Mark edge i as a road and prefill its width from OSM. */
  markRoad(i: number) {
    const s = useStore.getState()
    const plot = s.plot
    const a = plot[i]
    const b = plot[(i + 1) % plot.length]
    const lookup = ++this.lookupSeq
    s.setRoad({ edge: i, width: 10, source: 'not-found', loading: true, detail: 'Looking up OSM…', lookup })
    s.set({ selectedEdge: i })
    // Point ~8 m outside the edge midpoint, where the road centre line should be.
    const P = makeProjection(centroid(plot))
    const loc = plot.map(P.toLocal)
    const ccw = ringArea(loc) > 0
    const la = loc[i]
    const lb = loc[(i + 1) % loc.length]
    const dx = lb.x - la.x
    const dy = lb.y - la.y
    const l = Math.hypot(dx, dy) || 1
    const out = ccw ? { x: dy / l, y: -dx / l } : { x: -dy / l, y: dx / l }
    const outside = P.toLngLat({ x: (la.x + lb.x) / 2 + out.x * 8, y: (la.y + lb.y) / 2 + out.y * 8 })
    // Instant first guess from the rendered vector tiles; Overpass refines it if it answers.
    const px = this.map.project(outside)
    const feats = this.map.queryRenderedFeatures([[px.x - 20, px.y - 20], [px.x + 20, px.y + 20]])
    const road = feats.find((f) => f.sourceLayer === 'transportation' && f.properties.class)
    const named = feats.find((f) => f.sourceLayer === 'transportation_name' && (f.properties['name:en'] || f.properties.name_en || f.properties.name))
    const quick = guessFromTiles(road?.properties.class as string | undefined, (named?.properties['name:en'] ?? named?.properties.name_en ?? named?.properties.name) as string | undefined)
    if (quick) s.setRoad({ edge: i, width: quick.width, source: quick.source, name: quick.name, detail: quick.detail, loading: true, lookup })
    this.lookups.get(i)?.abort()
    const ctl = new AbortController()
    this.lookups.set(i, ctl)
    // Apply the answer to whichever edges this lookup still fills in: the road may have been renumbered
    // (or split in two) by a corner edit meanwhile. Roads the user removed or typed a width into are left alone.
    const settle = (fill: Omit<RoadState, 'edge'>) => {
      const st = useStore.getState()
      for (const r of st.roads) if (r.loading && r.lookup === lookup) st.setRoad({ ...fill, edge: r.edge })
    }
    const fallback = (why: string): Omit<RoadState, 'edge'> => quick
      ? { width: quick.width, source: quick.source, name: quick.name, detail: `Typical for a ${quick.highway} road (estimate from map tiles); ${why}` }
      : { width: 10, source: 'not-found', detail: `${why}. Enter the road width.` }
    guessRoadWidth(a, b, outside, ctl.signal)
      .then((g) => settle(g.source === 'not-found' ? fallback('OSM tag lookup unavailable') : { width: g.width, source: g.source, name: g.name ?? quick?.name, detail: g.detail }))
      .catch((e: unknown) => {
        // A newer lookup for this edge aborted this one; it will settle the road itself.
        if (!(e instanceof DOMException && e.name === 'AbortError')) settle(fallback('OSM lookup failed'))
      })
  }

  private renderDraft() {
    const s = useStore.getState()
    const src = this.map.getSource(SRC.draft) as GeoJSONSource
    if (s.mode !== 'draw' || !s.plot.length) return src.setData(fc([]))
    const coords = this.cursor ? [...s.plot, this.cursor] : s.plot
    src.setData(fc([{ type: 'Feature', properties: {}, geometry: { type: 'LineString', coordinates: coords } }]))
  }

  render() {
    const s = useStore.getState()
    const m = this.map
    const set = (id: string, d: FC) => (m.getSource(id) as GeoJSONSource | undefined)?.setData(d)
    const n = s.plot.length
    const bad = s.closed && n >= 3 && selfIntersects(s.plot)
    set(SRC.plot, s.closed && n >= 3 ? fc([{ type: 'Feature', properties: { bad }, geometry: { type: 'Polygon', coordinates: [[...s.plot, s.plot[0]]] } }]) : fc([]))
    const edges: GeoJSON.Feature[] = []
    const mids: GeoJSON.Feature[] = []
    const nEdges = s.closed ? n : n - 1
    for (let i = 0; i < nEdges; i++) {
      const a = s.plot[i]
      const b = s.plot[(i + 1) % n]
      const road = s.roads.find((r) => r.edge === i)
      edges.push({
        type: 'Feature',
        properties: { i, road: !!road, bad, selected: s.selectedEdge === i, label: road ? `${road.width} m road${road.source === 'user' || road.source === 'osm-width' ? '' : ' (est.)'}` : '' },
        geometry: { type: 'LineString', coordinates: [a, b] },
      })
      if (s.closed && s.mode === 'edit') mids.push({ type: 'Feature', properties: { i }, geometry: { type: 'Point', coordinates: [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2] } })
    }
    set(SRC.edges, fc(edges))
    set(SRC.mids, fc(mids))
    set(SRC.verts, fc(s.plot.map((p, i) => ({ type: 'Feature', properties: { i, first: i === 0 && s.mode === 'draw' }, geometry: { type: 'Point', coordinates: p } }))))
    this.renderDraft()
    m.getCanvasContainer().style.cursor = s.mode === 'draw' ? 'crosshair' : ''
  }

  setEnvelope(env: Envelope | null, proj: Projection, show2d: boolean) {
    const src = this.map.getSource(SRC.env) as GeoJSONSource | undefined
    if (!src) return
    if (!env || env.errors.length || !show2d) return src.setData(fc([]))
    const toFeat = (rg: Region, kind: string): GeoJSON.Feature[] =>
      regionToPolygons(rg).map((poly) => ({
        type: 'Feature', properties: { kind },
        geometry: { type: 'Polygon', coordinates: poly.map((ring) => [...ring.map(proj.toLngLat), proj.toLngLat(ring[0])]) },
      }))
    src.setData(fc([...toFeat(env.setbackRegion, 'setback'), ...toFeat(env.base, 'base')]))
  }

  fitPlot(padding = 120) {
    const p = useStore.getState().plot
    if (!p.length) return
    const xs = p.map((q) => q[0])
    const ys = p.map((q) => q[1])
    this.map.fitBounds([[Math.min(...xs), Math.min(...ys)], [Math.max(...xs), Math.max(...ys)]], { padding, maxZoom: this.map.getPitch() > 20 ? 17.4 : 18.5, duration: 600 })
  }
}

/** Group a clipper region into GeoJSON polygons: each outer ring with the holes inside it. */
export function regionToPolygons(rg: Region): Region[] {
  const outers = rg.filter((r) => ringArea(r) > 0)
  const holes = rg.filter((r) => ringArea(r) < 0)
  const polys: Region[] = outers.map((o) => [o])
  for (const h of holes) {
    const p = h[0]
    const owner = polys.find((poly) => pointInRing(p, poly[0])) ?? polys[0]
    owner?.push(h)
  }
  return polys
}

function pointInRing(p: { x: number; y: number }, r: { x: number; y: number }[]) {
  let inside = false
  for (let i = 0, j = r.length - 1; i < r.length; j = i++) {
    if (r[i].y > p.y !== r[j].y > p.y && p.x < ((r[j].x - r[i].x) * (p.y - r[i].y)) / (r[j].y - r[i].y) + r[i].x) inside = !inside
  }
  return inside
}

function selfIntersects(ring: LngLat[]) {
  const n = ring.length
  const cross = (a: LngLat, b: LngLat, c: LngLat) => (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0])
  for (let i = 0; i < n; i++)
    for (let j = i + 1; j < n; j++) {
      if (j === i + 1 || (i === 0 && j === n - 1)) continue
      const [a, b, c, d] = [ring[i], ring[(i + 1) % n], ring[j], ring[(j + 1) % n]]
      if (cross(a, b, c) * cross(a, b, d) < 0 && cross(c, d, a) * cross(c, d, b) < 0) return true
    }
  return false
}
