import { useEffect, useRef } from 'react'
import * as maplibregl from 'maplibre-gl'
import 'maplibre-gl/dist/maplibre-gl.css'
import workerUrl from 'maplibre-gl/dist/maplibre-gl-worker.mjs?url'
import './App.css'

// Point MapLibre at its worker explicitly. Otherwise the production build doesn't emit the file.
maplibregl.setWorkerUrl(workerUrl)

// Sukhumvit Soi 24–39 area, Bangkok: a ย.10 (high-density residential) area under the 2013 plan.
const START: [number, number] = [100.5675, 13.7305]

export default function App() {
  const mapEl = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (!mapEl.current) return
    const map = new maplibregl.Map({
      container: mapEl.current,
      style: 'https://tiles.openfreemap.org/styles/liberty',
      center: START,
      zoom: 16.5,
      pitch: 50,
      bearing: -20,
    })
    map.addControl(new maplibregl.NavigationControl(), 'top-right')
    return () => map.remove()
  }, [])

  return (
    <div className="app">
      <header className="bar">
        <strong>Plot Envelope · Bangkok ย.10</strong>
        <span className="muted">Early build. Draw a plot to see what you can build. Rules: 2013 Bangkok plan + BMA Building Control Ordinance 2544 + MR 33.</span>
      </header>
      <div ref={mapEl} className="map" />
    </div>
  )
}
