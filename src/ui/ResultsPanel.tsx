import type { Check, Envelope } from '../engine/envelope'
import type { Scheme } from '../engine/schemes'
import type { View } from '../state/store'
import { SchemePanel } from './SchemePanel'
import { RulesList } from './RulesList'
import { RULES, ZONE, type Rule } from '../rules/y10'

const f0 = (n: number) => n.toLocaleString('en-US', { maximumFractionDigits: 0 })
const f1 = (n: number) => n.toLocaleString('en-US', { maximumFractionDigits: 1 })

const CONF: Record<Rule['confidence'], string> = { V: 'verified in legal text', S: 'single secondary source', C: 'corroborated', A: 'our assumption' }
export const Tag = ({ r }: { r: Rule }) => <span className={`conf c${r.confidence}`} title={`${CONF[r.confidence]} · ${r.source}`}>{r.confidence}</span>

export function CheckRow({ c }: { c: Check }) {
  return (
    <tr className={c.pass ? 'ok' : 'fail'}>
      <td>{c.pass ? '✓' : '✗'}</td>
      <td>{c.label}<div className="muted small">{c.clause}</div></td>
      <td className="vals"><div><span className="muted">need</span> {c.required}</div><div><span className="muted">has</span> {c.actual}</div></td>
    </tr>
  )
}

function Tabs({ env, schemes, view, setView, pending, designError }: { env: Envelope; schemes: Scheme[]; view: View; setView: (v: View) => void; pending: boolean; designError?: string }) {
  return (
    <div className="tabs">
      <button className={view === 'envelope' ? 'on' : ''} onClick={() => setView('envelope')}>
        Allowed space<span>{f0(env.far.achievableGfa)} m²</span>
      </button>
      {schemes.map((s) => (
        <button key={s.kind} className={view === s.kind ? 'on' : ''} onClick={() => setView(s.kind)}>
          {s.name} <i className={s.report.pass ? 'ok' : 'fail'}>{s.report.pass ? '✓' : '✗'}</i>
          <span>{f0(s.report.design.gfa)} m² · {s.report.design.floors.length} fl</span>
        </button>
      ))}
      {designError && !pending && <div className="nofit">The designs couldn't be generated ({designError}). Edit the plot to try again.</div>}
      {!schemes.length && !pending && !designError && env.baseArea > 0 && <div className="nofit">No design fits: once planting and access are reserved, no floor plate of at least 80 m² is left.</div>}
      {!schemes.length && env.baseArea <= 0 && <div className="nofit">No designs: nothing is buildable.</div>}
    </div>
  )
}

export function ResultsPanel({ env, ms, schemes, view, setView, pending = false, designError }: { env: Envelope | null; ms: number; schemes: Scheme[]; view: View; setView: (v: View) => void; pending?: boolean; designError?: string }) {
  if (!env) return <aside className="panel right"><p className="hint">Close the plot to see what you can build.</p></aside>
  if (env.errors.length)
    return (
      <aside className="panel right">
        {env.errors.map((e) => <p key={e} className="error">{e}</p>)}
      </aside>
    )
  const top = env.floors.length ? env.floors[env.floors.length - 1].top : 0
  const os = env.far.bonusPct ? env.openSpace.withBonus : env.openSpace.base
  const floorsToFar = (() => {
    let s = 0
    for (const f of env.floors) { s += f.area; if (s >= env.far.maxGfa - 0.5) return f }
    return null
  })()
  const scheme = schemes.find((s) => s.kind === view)
  if (scheme)
    return (
      <aside className="panel right">
        <Tabs env={env} schemes={schemes} view={view} setView={setView} pending={pending} designError={designError} />
        <SchemePanel s={scheme} />
      </aside>
    )
  return (
    <aside className="panel right">
      <Tabs env={env} schemes={schemes} view={view} setView={setView} pending={pending} designError={designError} />
      {env.baseArea <= 0 ? (
        <section>
          <h3>Nothing can be built here</h3>
          {env.warnings.map((w) => <p key={w} className="error">{w}</p>)}
          <p className="small muted">The setbacks per edge are below. Move a corner, change the road, or switch building type.</p>
        </section>
      ) : (
      <section>
        <h3>What you can build</h3>
        <div className="kpis">
          <div><b>{f0(env.far.achievableGfa)}</b><span>m² max floor area</span></div>
          <div><b>{env.far.effective.toFixed(2).replace(/\.?0+$/, '')}</b><span>FAR{env.far.bonusPct ? ` (+${f0(env.far.bonusPct * 100)}%)` : ''}</span></div>
          <div><b>{f0(env.baseArea)}</b><span>m² ground footprint limit</span></div>
          <div><b>{floorsToFar ? floorsToFar.k : env.floors.length}</b><span>floors to reach it{floorsToFar ? ` (${f1(floorsToFar.top)} m)` : ''}</span></div>
        </div>
        <p className="small">
          Limited by <b>{env.far.limitedBy}</b>. The envelope itself holds {f0(env.capacity)} m² over {env.floors.length} floors (top {f1(top)} m).
          {env.far.limitedBy === 'envelope' && ' FAR cannot be reached inside the envelope on this plot.'}
        </p>
        <p className="muted small">Zone {ZONE.code} {ZONE.name}: assumed, verify on the BMA map. Recomputed in {ms.toFixed(1)} ms.</p>
        {env.warnings.map((w) => <p key={w} className="warn">{w}</p>)}
      </section>
      )}

      <section>
        <h3>Setbacks per edge</h3>
        <table>
          <thead><tr><th>Edge</th><th>Setback</th><th>Governs</th></tr></thead>
          <tbody>
            {env.edges.map((e) => (
              <tr key={e.index} className={e.road ? 'roadrow' : ''}>
                <td>{e.index + 1}{e.road ? ` · road ${e.road.width} m` : ''}<div className="muted small">{f1(e.length)} m</div></td>
                <td className="num">{f1(e.setback)} m</td>
                <td>{e.governing.clause}<div className="muted small">{e.candidates.filter((c) => c !== e.governing).map((c) => `${c.clause}: ${f1(c.value)} m`).join('; ')}</div></td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>

      <section>
        <h3>Front open space</h3>
        <p className="small">{env.front.route === 'n/a' ? 'Not applicable.' : env.front.note}</p>
      </section>

      <section>
        <h3>Height</h3>
        <p className="small">
          Height plane <Tag r={RULES.heightPlane} /> {RULES.heightPlane.clause}: h ≤ 2 × ({env.governingRoadWidth} m road + distance from the road).
          {env.input.type === 'lowrise' && ` Low-rise type capped below 23 m (${env.maxFloors} floors).`}
        </p>
        {env.edges.filter((e) => e.road).length > 1 && (
          <p className="warn small">
            Plot on {env.edges.filter((e) => e.road).length} road edges: each one uses the widest road ({env.governingRoadWidth} m) for its plane
            (MR 55 Cl.45/46). Not modelled: the 60 m limits in those clauses and the 4 m corner chamfer for 3–8 m roads (BMA Cl.51).
            Check these with an architect.
          </p>
        )}
      </section>

      <section>
        <h3>Floor area and open space</h3>
        <table>
          <tbody>
            <tr><td>FAR <Tag r={RULES.far} /> {RULES.far.clause}</td><td className="num">{RULES.far.value} → {f0(env.far.maxGfaBase)} m²</td></tr>
            {env.far.bonusPct > 0 && <tr><td>With bonus <Tag r={RULES.bonusCap} /> Cl.57</td><td className="num">{f1(env.far.withBonus)} → {f0(env.far.maxGfa)} m²</td></tr>}
            {env.far.mr33Ceiling && <tr><td>MR 33 Cl.5 ceiling</td><td className="num">{env.far.mr33Ceiling}:1</td></tr>}
            <tr><td>OSR 4% of floor area <Tag r={RULES.osr} /></td><td className="num">{f0(os.osr)} m²</td></tr>
            <tr><td>of which permeable, planted <Tag r={RULES.permeable} /></td><td className="num">{f0(os.permeable)} m²</td></tr>
            <tr><td>30% of plot <Tag r={RULES.mr33PlotOpen} /> {RULES.mr33PlotOpen.clause}</td><td className="num">{f0(os.plot30)} m²</td></tr>
            <tr className="strong"><td>Open space required ({os.governs} governs)</td><td className="num">{f0(os.binding)} m²</td></tr>
          </tbody>
        </table>
      </section>

      <section>
        <h3>MR 33 (high-rise / extra-large)</h3>
        <p className="small">{env.mr33.why}</p>
        {env.mr33.checks.length > 0 && <table><tbody>{env.mr33.checks.map((c) => <CheckRow key={c.id} c={c} />)}</tbody></table>}
      </section>

      <RulesList type={env.input.type} />
    </aside>
  )
}
