import type { Envelope } from '../engine/envelope'
import { useState } from 'react'
import { useStore } from '../state/store'
import { shareUrl } from '../state/urlState'
import type { WidthSource } from '../geo/osmRoads'

const SOURCE_LABEL: Record<WidthSource, string> = {
  'osm-width': 'OSM width tag',
  'osm-lanes': 'estimated from OSM lanes',
  'osm-class': 'estimated from road class',
  'not-found': 'not found, enter it',
  user: 'entered by you',
}

export function InputsPanel({ env, onFit }: { env: Envelope | null; onFit: () => void }) {
  const s = useStore()
  const drawing = s.mode === 'draw'
  return (
    <aside className="panel left">
      <section>
        <h3>Plot</h3>
        {drawing ? (
          <p className="hint">
            Click on the map to add corners. Double-click, press Enter, or click the first corner to close.
            Backspace removes the last corner. {s.plot.length} corner{s.plot.length === 1 ? '' : 's'} so far.
          </p>
        ) : (
          <p className="hint">
            Drag a corner to move it, drag a small midpoint dot to add a corner, right-click a corner to delete it.
            <b> Click an edge to mark it as facing a road.</b>
          </p>
        )}
        <div className="row">
          <button onClick={() => s.startDrawing()} disabled={drawing}>Draw new plot</button>
          {drawing ? (
            <button onClick={() => s.closePlot()} disabled={s.plot.length < 3}>Close plot</button>
          ) : (
            <button onClick={onFit}>Zoom to plot</button>
          )}
          <button className="ghost" onClick={() => { s.resetStarter(); setTimeout(onFit, 0) }}>Starter plot</button>
        </div>
        <ShareButton disabled={drawing} />
        {env && <p className="stat">{env.plotArea.toLocaleString('en-US', { maximumFractionDigits: 0 })} m² · {env.plot.length} corners</p>}
      </section>

      <section>
        <h3>Roads</h3>
        {!s.roads.length && !drawing && <p className="warn">No road yet. Click the plot edge that faces the road.</p>}
        {s.roads.map((r) => {
          const len = env?.edges[r.edge]?.length
          return (
            <div key={r.edge} className={`road ${s.selectedEdge === r.edge ? 'sel' : ''}`} onClick={() => s.set({ selectedEdge: r.edge })}>
              <div className="row between">
                <b>{r.name ?? `Edge ${r.edge + 1}`}</b>
                <button className="link" onClick={(e) => { e.stopPropagation(); s.removeRoad(r.edge) }}>remove</button>
              </div>
              <div className="row">
                <label>
                  Width{' '}
                  <input
                    type="number" min={1} max={120} step={0.5} value={r.width}
                    onChange={(e) => {
                      const w = parseFloat(e.target.value)
                      // Same range a shared link accepts (urlState); anything else is a typo.
                      if (w >= 1 && w <= 120) s.setRoad({ ...r, width: w, source: 'user', loading: false, detail: 'Entered by you' })
                    }}
                  />{' '}m
                </label>
                {len !== undefined && <span className="muted">edge {len.toFixed(1)} m</span>}
              </div>
              <div className={`src ${r.source === 'user' || r.source === 'osm-width' ? '' : 'est'}`} title={r.detail}>
                {SOURCE_LABEL[r.source]}{r.loading ? ' · checking OSM tags…' : ''}
              </div>
            </div>
          )
        })}
        <p className="hint small">Width = public road reserve, boundary to boundary. OSM rarely tags it; check the survey or land title.</p>
      </section>

      <section>
        <h3>Building</h3>
        <div className="seg">
          <button className={s.type === 'condo' ? 'on' : ''} onClick={() => s.set({ type: 'condo' })}>Condo (high-rise)</button>
          <button className={s.type === 'lowrise' ? 'on' : ''} onClick={() => s.set({ type: 'lowrise' })}>Low-rise (&lt; 23 m)</button>
        </div>
        <label className="row">
          Floor-to-floor{' '}
          <input type="number" min={2.6} max={6} step={0.1} value={s.floorHeight} onChange={(e) => { const v = parseFloat(e.target.value); if (v >= 2.4 && v <= 8) s.set({ floorHeight: v }) }} /> m
        </label>
      </section>

      <section>
        <h3>FAR bonuses <span className="muted small">(Cl.51–57, capped +20%)</span></h3>
        <label className="row between">Affordable housing (Cl.52)
          <select value={s.bonuses.affordable} onChange={(e) => s.set({ bonuses: { ...s.bonuses, affordable: +e.target.value } })}>
            {[0, 0.05, 0.1, 0.15, 0.2].map((v) => <option key={v} value={v}>+{v * 100}%</option>)}
          </select>
        </label>
        <label className="row between">Rainwater retention (Cl.55)
          <select value={s.bonuses.rainwater} onChange={(e) => s.set({ bonuses: { ...s.bonuses, rainwater: +e.target.value } })}>
            {[0, 0.05, 0.1, 0.15, 0.2].map((v) => <option key={v} value={v}>+{v * 100}%</option>)}
          </select>
        </label>
        <label className="row between">Energy certificate (Cl.56)
          <select value={s.bonuses.energyLevel} onChange={(e) => s.set({ bonuses: { ...s.bonuses, energyLevel: +e.target.value } })}>
            {[0, 1, 2, 3, 4].map((v) => <option key={v} value={v}>{v ? `level ${v} (+${v * 5}%)` : 'none'}</option>)}
          </select>
        </label>
      </section>

      <section>
        <h3>Show each rule's effect</h3>
        {([['setbacks', 'Setbacks (MR 33 Cl.4, BMA Cl.50/54/55)'], ['frontOpen', 'Front open space (BMA Cl.52(6))'], ['heightPlane', 'Height plane (BMA Cl.49)']] as const).map(([k, label]) => (
          <label key={k} className="row check">
            <input type="checkbox" checked={s.apply[k]} disabled={k === 'frontOpen' && env?.front.route !== 'cl52-6'}
              onChange={(e) => s.set({ apply: { ...s.apply, [k]: e.target.checked } })} /> {label}
          </label>
        ))}
        {env && env.front.route !== 'cl52-6' ? <p className="hint">Front open space: not imposed on this plot (Cl.53 route), so it doesn't change the shape.</p> : null}
        <p className="hint">These change only what's drawn. The designs and checklists always apply every rule.</p>
      </section>
    </aside>
  )
}

function ShareButton({ disabled }: { disabled: boolean }) {
  const [copied, setCopied] = useState(false)
  return (
    <button
      className="ghost share" disabled={disabled}
      onClick={async () => {
        const url = shareUrl()
        try {
          await navigator.clipboard.writeText(url)
          setCopied(true)
          setTimeout(() => setCopied(false), 1800)
        } catch {
          window.prompt('Copy this link', url)
        }
      }}
    >
      {copied ? 'Link copied ✓' : 'Copy link to this plot'}
    </button>
  )
}
