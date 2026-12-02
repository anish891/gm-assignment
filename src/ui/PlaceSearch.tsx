// Find a place in Bangkok and fly there. Photon (OSM geocoder) with a Bangkok bounding box.
// Only the text the user types is sent.
import { useEffect, useRef, useState } from 'react'

interface Hit {
  name: string
  detail: string
  lng: number
  lat: number
}

const BBOX = '100.33,13.49,100.94,14.05' // Bangkok metropolitan area

export function PlaceSearch({ onPick }: { onPick: (lng: number, lat: number) => void }) {
  const [q, setQ] = useState('')
  const [hits, setHits] = useState<Hit[]>([])
  const [state, setState] = useState<'idle' | 'busy' | 'none' | 'error'>('idle')
  const ctl = useRef<AbortController | null>(null)

  useEffect(() => {
    const text = q.trim()
    if (text.length < 3) return
    const t = setTimeout(async () => {
      ctl.current?.abort()
      const c = new AbortController()
      ctl.current = c
      setState('busy')
      try {
        const url = `https://photon.komoot.io/api/?q=${encodeURIComponent(text)}&limit=6&bbox=${BBOX}&lang=en`
        const res = await fetch(url, { signal: c.signal })
        const data = (await res.json()) as { features: { geometry: { coordinates: [number, number] }; properties: Record<string, string> }[] }
        const list = data.features.map((f) => ({
          name: f.properties.name ?? f.properties.street ?? 'Unnamed',
          detail: [f.properties.street, f.properties.district, f.properties.city].filter(Boolean).join(', '),
          lng: f.geometry.coordinates[0],
          lat: f.geometry.coordinates[1],
        }))
        setHits(list)
        setState(list.length ? 'idle' : 'none')
      } catch (e) {
        if ((e as Error).name !== 'AbortError') setState('error')
      }
    }, 350)
    return () => clearTimeout(t)
  }, [q])

  return (
    <div className="search">
      <input
        value={q} placeholder="Find a place in Bangkok…" aria-label="Find a place in Bangkok"
        onChange={(e) => {
          setQ(e.target.value)
          if (e.target.value.trim().length < 3) setHits([])
        }}
        onKeyDown={(e) => {
          if (e.key === 'Enter' && hits[0]) {
            onPick(hits[0].lng, hits[0].lat)
            setHits([])
          }
          if (e.key === 'Escape') setHits([])
        }}
      />
      {state === 'busy' && <div className="hint small">Searching…</div>}
      {state === 'none' && q.trim().length >= 3 && <div className="hint small">No match in Bangkok.</div>}
      {state === 'error' && <div className="hint small">Search unavailable; pan the map instead.</div>}
      {hits.length > 0 && (
        <ul>
          {hits.map((h, i) => (
            <li key={i}>
              <button onClick={() => { onPick(h.lng, h.lat); setHits([]) }}>
                <b>{h.name}</b>
                <span>{h.detail}</span>
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}
