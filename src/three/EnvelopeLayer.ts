// Three.js inside MapLibre as a custom layer: the envelope as stacked floor slabs, coloured by the rule
// that cuts each floor, among the real context buildings. Scene units are local metres (x east, y north, z up).
import * as THREE from 'three'
import { MercatorCoordinate, type CustomLayerInterface, type CustomRenderMethodInput, type Map as MlMap } from 'maplibre-gl'
import type { CutBy, Envelope } from '../engine/envelope'
import type { Ring } from '../engine/geom'
import type { LngLat } from '../geo/project'
import type { ContextBuilding } from './context'
import type { Scheme } from '../engine/schemes'
import { merge, paint, prism } from './geometry'

export const CUT_COLORS: Record<CutBy, string> = {
  setbacks: '#4c8ed9',
  frontOpen: '#9c5fd6',
  heightPlane: '#f08c28',
}
export const BEYOND_FAR_COLOR = '#9aa5b1'
export const SCHEME_COLORS = { residential: '#f4a85c', parking: '#55657a', planted: '#5fae45', paved: '#a9a39a' }

function stripeTexture() {
  const c = document.createElement('canvas')
  c.width = c.height = 32
  const g = c.getContext('2d')!
  g.fillStyle = '#f4f1ec'
  g.fillRect(0, 0, 32, 32)
  g.strokeStyle = '#b9b2a6'
  g.lineWidth = 5
  for (let i = -32; i <= 64; i += 16) {
    g.beginPath()
    g.moveTo(i, 0)
    g.lineTo(i + 32, 32)
    g.stroke()
  }
  const t = new THREE.CanvasTexture(c)
  t.wrapS = t.wrapT = THREE.RepeatWrapping
  t.repeat.set(0.25, 0.25) // UVs are in metres: one stripe period every 4 m
  t.colorSpace = THREE.SRGBColorSpace
  return t
}

export class EnvelopeLayer implements CustomLayerInterface {
  id = 'envelope-3d'
  type = 'custom' as const
  renderingMode = '3d' as const

  private map!: MlMap
  private renderer!: THREE.WebGLRenderer
  private scene = new THREE.Scene()
  private camera = new THREE.Camera()
  private origin: LngLat = [0, 0]
  private model = new THREE.Matrix4()
  private groups = { context: new THREE.Group(), envelope: new THREE.Group(), ground: new THREE.Group(), scheme: new THREE.Group() }
  private mats = {
    ctx: new THREE.MeshLambertMaterial({ color: '#dcd6cc' }),
    ctxEst: new THREE.MeshLambertMaterial({ color: '#ffffff', map: null as THREE.Texture | null, transparent: true, opacity: 0.9 }),
    floors: new THREE.MeshLambertMaterial({ vertexColors: true, transparent: true, opacity: 0.62, depthWrite: false, side: THREE.DoubleSide }),
    beyond: new THREE.MeshLambertMaterial({ color: BEYOND_FAR_COLOR, transparent: true, opacity: 0.16, depthWrite: false, side: THREE.DoubleSide }),
    edges: new THREE.LineBasicMaterial({ color: '#1f3b5c', transparent: true, opacity: 0.5 }),
    edgesBeyond: new THREE.LineBasicMaterial({ color: '#5f6b78', transparent: true, opacity: 0.25 }),
    plot: new THREE.LineBasicMaterial({ color: '#1971c2' }),
    ghost: new THREE.MeshLambertMaterial({ color: '#4c8ed9', transparent: true, opacity: 0.08, depthWrite: false, side: THREE.DoubleSide }),
    ghostEdges: new THREE.LineBasicMaterial({ color: '#4c8ed9', transparent: true, opacity: 0.18 }),
    mass: new THREE.MeshLambertMaterial({ vertexColors: true }),
    massEdges: new THREE.LineBasicMaterial({ color: '#3b3f45', transparent: true, opacity: 0.55 }),
    planted: new THREE.MeshLambertMaterial({ color: SCHEME_COLORS.planted, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }),
    paved: new THREE.MeshLambertMaterial({ color: SCHEME_COLORS.paved, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1 }),
  }

  onAdd(map: MlMap, gl: WebGLRenderingContext | WebGL2RenderingContext) {
    this.map = map
    this.renderer = new THREE.WebGLRenderer({ canvas: map.getCanvas(), context: gl as WebGL2RenderingContext, antialias: true })
    this.renderer.autoClear = false
    this.mats.ctxEst.map = stripeTexture()
    this.scene.add(new THREE.AmbientLight(0xffffff, 1.7))
    const sun = new THREE.DirectionalLight(0xffffff, 1.6)
    sun.position.set(-0.5, -0.8, 1).normalize()
    this.scene.add(sun)
    const fill = new THREE.DirectionalLight(0xffffff, 0.5)
    fill.position.set(0.6, 0.4, 0.5).normalize()
    this.scene.add(fill)
    for (const g of Object.values(this.groups)) this.scene.add(g)
  }

  onRemove() {
    this.clear(this.scene)
    // Materials and the stripe texture are shared across rebuilds, so they're freed only here.
    for (const m of Object.values(this.mats)) {
      ;(m as THREE.Material & { map?: THREE.Texture | null }).map?.dispose()
      m.dispose()
    }
    this.renderer.dispose()
  }

  setOrigin(origin: LngLat) {
    this.origin = origin
    const mc = MercatorCoordinate.fromLngLat(origin, 0)
    const s = mc.meterInMercatorCoordinateUnits()
    // Mercator y grows southward; local y grows north, so flip y.
    this.model.makeTranslation(mc.x, mc.y, mc.z ?? 0).scale(new THREE.Vector3(s, -s, s))
  }

  getOrigin() {
    return this.origin
  }

  private clear(o: THREE.Object3D) {
    for (const c of [...o.children]) {
      this.clear(c)
      if (c instanceof THREE.Mesh || c instanceof THREE.LineSegments || c instanceof THREE.Line) c.geometry.dispose()
      if (c !== o && !(c instanceof THREE.Light)) o.remove(c)
    }
  }

  /** See-through neighbours, so the envelope behind a tower stays visible. */
  setContextFaded(faded: boolean) {
    for (const m of [this.mats.ctx, this.mats.ctxEst]) {
      m.transparent = true
      m.opacity = faded ? 0.28 : m === this.mats.ctxEst ? 0.9 : 1
      m.depthWrite = !faded
      m.needsUpdate = true
    }
    this.map?.triggerRepaint()
  }

  setContext(buildings: ContextBuilding[]) {
    this.clear(this.groups.context)
    const measured = merge(buildings.filter((b) => !b.estimated).map((b) => prism(b.rings, b.base, b.height)))
    const estimated = merge(buildings.filter((b) => b.estimated).map((b) => prism(b.rings, b.base, b.height)))
    if (measured) this.groups.context.add(new THREE.Mesh(measured, this.mats.ctx))
    if (estimated) this.groups.context.add(new THREE.Mesh(estimated, this.mats.ctxEst))
    this.map?.triggerRepaint()
  }

  /** Stack floors. Floors needed to reach max floor area are solid; the rest of the allowed space is ghosted. */
  setEnvelope(env: Envelope | null, plot: Ring | null, ghost = false) {
    this.clear(this.groups.envelope)
    this.clear(this.groups.ground)
    if (plot && plot.length >= 3) {
      const pts = [...plot, plot[0]].map((p) => new THREE.Vector3(p.x, p.y, 0.15))
      this.groups.ground.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts), this.mats.plot))
    }
    const ghostAll = ghost
    if (env && !env.errors.length && env.floors.length) {
      const fh = env.input.floorHeight
      const slab = Math.min(fh * 0.88, fh - 0.25)
      let sum = 0
      const solid: (THREE.BufferGeometry | null)[] = []
      const ghostFloors: (THREE.BufferGeometry | null)[] = []
      for (const f of env.floors) {
        const reached = sum >= env.far.maxGfa - 0.5
        const g = prism(f.region, f.top - fh, f.top - fh + slab)
        if (reached) ghostFloors.push(g)
        else solid.push(g && (ghostAll ? g : paint(g, new THREE.Color(CUT_COLORS[f.cutBy]))))
        sum += f.area
      }
      if (ghostAll) {
        const all = merge([...solid, ...ghostFloors])
        if (all) {
          this.groups.envelope.add(new THREE.Mesh(all, this.mats.ghost))
          this.groups.envelope.add(new THREE.LineSegments(new THREE.EdgesGeometry(all, 30), this.mats.ghostEdges))
        }
        this.map?.triggerRepaint()
        return
      }
      const s = merge(solid)
      const gh = merge(ghostFloors)
      if (s) {
        this.groups.envelope.add(new THREE.Mesh(s, this.mats.floors))
        this.groups.envelope.add(new THREE.LineSegments(new THREE.EdgesGeometry(s, 30), this.mats.edges))
      }
      if (gh) {
        this.groups.envelope.add(new THREE.Mesh(gh, this.mats.beyond))
        this.groups.envelope.add(new THREE.LineSegments(new THREE.EdgesGeometry(gh, 30), this.mats.edgesBeyond))
      }
    }
    this.map?.triggerRepaint()
  }

  /** Massing of one generated design: parking floors dark, residential light; planted and paved ground. */
  setScheme(s: Scheme | null, fh: number) {
    this.clear(this.groups.scheme)
    if (s) {
      const d = s.report.design
      const slab = Math.min(fh * 0.92, fh - 0.15)
      const mass = merge(d.floors.map((r, i) => {
        const g = prism(r, i * fh, i * fh + slab)
        return g && paint(g, new THREE.Color(SCHEME_COLORS[s.floorUse[i]]))
      }))
      if (mass) {
        this.groups.scheme.add(new THREE.Mesh(mass, this.mats.mass))
        this.groups.scheme.add(new THREE.LineSegments(new THREE.EdgesGeometry(mass, 30), this.mats.massEdges))
      }
      const planted = prism(s.planted, 0, 0.12)
      if (planted) this.groups.scheme.add(new THREE.Mesh(planted, this.mats.planted))
      const paved = prism(s.report.use.paved, 0, 0.08)
      if (paved) this.groups.scheme.add(new THREE.Mesh(paved, this.mats.paved))
    }
    this.map?.triggerRepaint()
  }

  render(_gl: WebGLRenderingContext | WebGL2RenderingContext, options: CustomRenderMethodInput) {
    const m = new THREE.Matrix4().fromArray(options.defaultProjectionData.mainMatrix as unknown as number[])
    this.camera.projectionMatrix = m.multiply(this.model)
    this.renderer.resetState()
    this.renderer.render(this.scene, this.camera)
  }
}
