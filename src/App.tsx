import { useEffect, useRef, useState } from 'react'
import * as maplibregl from 'maplibre-gl'
import 'maplibre-gl/dist/maplibre-gl.css'
import workerUrl from 'maplibre-gl/dist/maplibre-gl-worker.mjs?url'
import './App.css'
import { PlotEditor } from './map/PlotEditor'
import { useEnvelope } from './state/useEnvelope'
import { useStore } from './state/store'
import { buildContext, type ContextStats } from './three/context'
import { BEYOND_FAR_COLOR, CUT_COLORS, EnvelopeLayer, SCHEME_COLORS } from './three/EnvelopeLayer'
import { useSchemes } from './state/useSchemes'
import { makeProjection } from './geo/project'
import { InputsPanel } from './ui/InputsPanel'
import { ResultsPanel } from './ui/ResultsPanel'
import { PlaceSearch } from './ui/PlaceSearch'

// Point MapLibre at its worker explicitly. Otherwise the production build doesn't emit the file.
maplibregl.setWorkerUrl(workerUrl)

const CONTEXT_RADIUS = 450 // m around the site origin drawn in 3D

export default function App() {
  const mapEl = useRef<HTMLDivElement>(null)
  const mapRef = useRef<maplibregl.Map | null>(null)
  const editor = useRef<PlotEditor | null>(null)
  const layer = useRef<EnvelopeLayer | null>(null)
  const { env, proj, ms } = useEnvelope()
  const mode = useStore((s) => s.mode)
  const view = useStore((s) => s.view)
  const apply = useStore((s) => s.apply)
  const hidden = ([['setbacks', 'setbacks'], ['frontOpen', 'front open space'], ['heightPlane', 'height plane']] as const)
    .filter(([k]) => !apply[k]).map(([, label]) => label)
  // Designs take about 30–130 ms, so they run in a worker; the envelope stays on the main thread at frame rate.
  const { schemes, pending, error: designError } = useSchemes(env)
  const scheme = schemes.find((s) => s.kind === view) ?? null
  const showingScheme = !!scheme
  const [ready, setReady] = useState(false)
  const [tileRev, setTileRev] = useState(0)
  const [ctxStats, setCtxStats] = useState<ContextStats | null>(null)
  const [view3d, setView3d] = useState(true)
  const [faded, setFaded] = useState(false)
  const [tilesDown, setTilesDown] = useState(false)

  useEffect(() => {
    if (!mapEl.current) return
    const map = new maplibregl.Map({
      container: mapEl.current,
      style: 'https://tiles.openfreemap.org/styles/liberty',
      center: [100.569, 13.72823],
      zoom: 17.6,
      pitch: 55,
      bearing: -25,
      maxPitch: 75,
      canvasContextAttributes: { antialias: true },
    })
    mapRef.current = map
    map.addControl(new maplibregl.NavigationControl({ visualizePitch: true }), 'top-right')
    map.addControl(new maplibregl.ScaleControl({ unit: 'metric' }), 'bottom-left')
    map.on('load', () => {
      // Our own 3D context replaces the style's extrusions (so we can hide what's inside the plot and mark estimates).
      if (map.getLayer('building-3d')) map.setLayoutProperty('building-3d', 'visibility', 'none')
      editor.current = new PlotEditor(map)
      const l = new EnvelopeLayer()
      layer.current = l
      map.addLayer(l)
      editor.current.fitPlot()
      setReady(true)
    })
    // Our 3D neighbours exist only near the plot; elsewhere fall back to the style's own extrusions.
    map.on('moveend', () => {
      if (!map.getLayer('building-3d')) return
      const c = map.getCenter()
      const o = useStore.getState().siteOrigin
      const far = makeProjection(o).toLocal([c.lng, c.lat])
      const away = Math.hypot(far.x, far.y) > CONTEXT_RADIUS
      map.setLayoutProperty('building-3d', 'visibility', away ? 'visible' : 'none')
    })
    // Tile or style failures (OpenFreeMap down, offline): say so instead of leaving a blank map.
    // Cleared as soon as any tile loads again.
    map.on('error', () => setTilesDown(true))
    map.on('data', (e) => {
      if ((e as { dataType?: string; tile?: unknown }).dataType === 'source' && (e as { tile?: unknown }).tile) setTilesDown(false)
    })
    let t: ReturnType<typeof setTimeout> | undefined
    map.on('idle', () => {
      clearTimeout(t)
      t = setTimeout(() => setTileRev((r) => r + 1), 50)
    })
    if (import.meta.env.DEV) Object.assign(window, { __map: map, __store: useStore })
    return () => {
      clearTimeout(t)
      editor.current?.destroy()
      editor.current = null
      layer.current = null
      map.remove()
    }
  }, [])

  // 2D overlay and 3D envelope follow every recompute.
  useEffect(() => {
    if (!ready) return
    editor.current?.setEnvelope(env, proj, !view3d)
    const l = layer.current
    if (!l) return
    if (l.getOrigin() !== proj.origin) l.setOrigin(proj.origin)
    const s = useStore.getState()
    l.setEnvelope(env, s.closed ? s.plot.map(proj.toLocal) : null, showingScheme)
  }, [env, proj, ready, view3d, showingScheme])

  // Design massing only rebuilds when the worker returns a new design.
  useEffect(() => {
    if (ready) layer.current?.setScheme(scheme, useStore.getState().floorHeight)
  }, [scheme, ready])

  // Context buildings: rebuilt when new tiles arrive or the site origin / plot outline changes.
  const plot = useStore((s) => s.plot)
  const closed = useStore((s) => s.closed)
  useEffect(() => {
    const map = mapRef.current
    const l = layer.current
    if (!ready || !map || !l) return
    const id = setTimeout(() => {
      const feats = map.querySourceFeatures('openmaptiles', { sourceLayer: 'building' })
      const local = closed ? plot.map(proj.toLocal) : null
      const { buildings, stats } = buildContext(feats, proj, local, CONTEXT_RADIUS)
      l.setContext(buildings)
      setCtxStats(stats)
    }, 120) // debounce: dragging a corner shouldn't rebuild the neighbours every frame
    return () => clearTimeout(id)
  }, [ready, tileRev, proj, plot, closed])

  const toggleView = () => {
    const map = mapRef.current
    if (!map) return
    const next = !view3d
    setView3d(next)
    map.easeTo(next ? { pitch: 55, bearing: -25, duration: 600 } : { pitch: 0, bearing: 0, duration: 600 })
  }

  return (
    <div className="app">
      <header className="bar">
        <strong>Plot Envelope · Bangkok ย.10</strong>
        <span className="muted">What you can build on a plot under the 2013 Bangkok plan, the BMA Building Control Ordinance 2544 and MR 33.</span>
        <span className="disclaimer">Feasibility estimate for early decisions, not a permit check.</span>
      </header>
      <div className="main">
        <InputsPanel env={env} onFit={() => editor.current?.fitPlot()} />
        <div className="mapwrap">
          <div ref={mapEl} className="map" />
          {mode === 'draw' && <div className="banner">Drawing: click to add corners, double-click to close.</div>}
          {env?.errors.length ? <div className="banner error">{env.errors[0]}</div> : null}
          {env && !env.errors.length && env.baseArea <= 0 ? <div className="banner error">Nothing can be built on this plot: see the panel on the right.</div> : null}
          {tilesDown ? (
            <div className="banner error tiles">Map tiles aren't loading (OpenFreeMap unreachable). The rules and numbers still work; the map and neighbouring buildings may be missing.</div>
          ) : null}
          {hidden.length ? (
            <div className="banner notice">
              Rule switched off: {hidden.join(', ')}. The allowed space shown ignores it; the designs and their checklists still apply every rule.
            </div>
          ) : null}
          <div className="maptools">
            <button onClick={toggleView}>{view3d ? 'Top view (2D)' : '3D view'}</button>
            <button className={faded ? 'on' : ''} onClick={() => { setFaded(!faded); layer.current?.setContextFaded(!faded) }}>
              {faded ? 'Solid neighbours' : 'See-through neighbours'}
            </button>
            <PlaceSearch onPick={(lng, lat) => mapRef.current?.flyTo({ center: [lng, lat], zoom: 17.5, duration: 1200 })} />
          </div>
          <div className="legend">
            {scheme ? (
              <>
                <div><b>{scheme.name}</b></div>
                <div><i style={{ background: SCHEME_COLORS.residential, border: '1px solid #bbb' }} />Residential floors</div>
                <div><i style={{ background: SCHEME_COLORS.parking }} />Parking floors</div>
                <div><i style={{ background: SCHEME_COLORS.planted }} />Planted, permeable ground</div>
                <div><i style={{ background: SCHEME_COLORS.paved }} />Fire lane and access (paved)</div>
                <div><i style={{ background: CUT_COLORS.setbacks, opacity: 0.25 }} />Allowed space (envelope)</div>
              </>
            ) : (
              <>
                <div><i style={{ background: CUT_COLORS.setbacks }} />Floor limited by setbacks</div>
                <div><i style={{ background: CUT_COLORS.frontOpen }} />… by front open space (Cl.52(6))</div>
                <div><i style={{ background: CUT_COLORS.heightPlane }} />… cut by height plane (Cl.49)</div>
                <div><i style={{ background: BEYOND_FAR_COLOR, opacity: 0.5 }} />Allowed, but beyond max floor area</div>
              </>
            )}
            <div><i className="ctx" />Neighbour, OSM height</div>
            <div><i className="ctx est" />Neighbour, height estimated</div>
            {ctxStats && (
              <div className="muted">
                {ctxStats.total} neighbours within {CONTEXT_RADIUS} m: {ctxStats.fromOsm} OSM, {ctxStats.estimated} estimated
                {ctxStats.hiddenInPlot ? `; ${ctxStats.hiddenInPlot} on the plot hidden` : ''}
              </div>
            )}
          </div>
        </div>
        <ResultsPanel env={env} ms={ms} schemes={schemes} pending={pending} designError={designError} view={view} setView={(v) => useStore.getState().set({ view: v })} />
      </div>
    </div>
  )
}
