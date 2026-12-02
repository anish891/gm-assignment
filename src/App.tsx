import { useEffect, useRef, useState } from 'react'
import * as maplibregl from 'maplibre-gl'
import 'maplibre-gl/dist/maplibre-gl.css'
import workerUrl from 'maplibre-gl/dist/maplibre-gl-worker.mjs?url'
import './App.css'
import { PlotEditor } from './map/PlotEditor'
import { useEnvelope } from './state/useEnvelope'
import { useStore } from './state/store'
import { InputsPanel } from './ui/InputsPanel'
import { ResultsPanel } from './ui/ResultsPanel'

// Point MapLibre at its worker explicitly. Otherwise the production build doesn't emit the file.
maplibregl.setWorkerUrl(workerUrl)

export default function App() {
  const mapEl = useRef<HTMLDivElement>(null)
  const editor = useRef<PlotEditor | null>(null)
  const { env, proj, ms } = useEnvelope()
  const mode = useStore((s) => s.mode)
  const [ready, setReady] = useState(false)

  useEffect(() => {
    if (!mapEl.current) return
    const map = new maplibregl.Map({
      container: mapEl.current,
      style: 'https://tiles.openfreemap.org/styles/liberty',
      center: [100.5690, 13.72823],
      zoom: 18,
      pitch: 0,
      bearing: 0,
    })
    map.addControl(new maplibregl.NavigationControl({ visualizePitch: true }), 'top-right')
    map.addControl(new maplibregl.ScaleControl({ unit: 'metric' }), 'bottom-left')
    map.on('load', () => {
      editor.current = new PlotEditor(map)
      editor.current.fitPlot()
      setReady(true)
    })
    if (import.meta.env.DEV) Object.assign(window, { __map: map, __store: useStore })
    return () => {
      editor.current?.destroy()
      editor.current = null
      map.remove()
    }
  }, [])

  useEffect(() => {
    editor.current?.setEnvelope(env, proj, true)
  }, [env, proj, ready])

  return (
    <div className="app">
      <header className="bar">
        <strong>Plot Envelope · Bangkok ย.10</strong>
        <span className="muted">What you can build on a plot under the 2013 Bangkok plan, the BMA Building Control Ordinance 2544 and MR 33.</span>
      </header>
      <div className="main">
        <InputsPanel env={env} onFit={() => editor.current?.fitPlot()} />
        <div className="mapwrap">
          <div ref={mapEl} className="map" />
          {mode === 'draw' && <div className="banner">Drawing: click to add corners, double-click to close.</div>}
          {env?.errors.length ? <div className="banner error">{env.errors[0]}</div> : null}
        </div>
        <ResultsPanel env={env} ms={ms} />
      </div>
    </div>
  )
}
