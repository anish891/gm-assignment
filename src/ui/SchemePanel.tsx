import type { Scheme } from '../engine/schemes'
import { RULES } from '../rules/y10'
import { CheckRow, Tag } from './ResultsPanel'

const f0 = (n: number) => n.toLocaleString('en-US', { maximumFractionDigits: 0 })
const f1 = (n: number) => n.toLocaleString('en-US', { maximumFractionDigits: 1 })

/** Consecutive floors with the same use and (rounded) area, e.g. "Floors 1–5 · parking · 840 m² each". */
function floorGroups(s: Scheme) {
  const d = s.report.design
  const groups: { from: number; to: number; use: string; area: number; total: number }[] = []
  d.floorAreas.forEach((a, i) => {
    const use = s.floorUse[i]
    const g = groups[groups.length - 1]
    if (g && g.use === use && Math.abs(g.area - a) < 1) {
      g.to = i + 1
      g.total += a
    } else groups.push({ from: i + 1, to: i + 1, use, area: a, total: a })
  })
  return groups
}

export function SchemePanel({ s }: { s: Scheme }) {
  const d = s.report.design
  const groups = floorGroups(s)
  const trimmed = d.gfaUntrimmed - d.gfa
  const failing = s.report.checks.filter((c) => !c.pass)
  return (
    <>
      <section>
        <h3>{s.name} {s.report.pass ? <span className="badge ok">passes</span> : <span className="badge fail">{failing.length} fail</span>}</h3>
        <p className="small">{s.summary}</p>
        <div className="kpis">
          <div><b>{f0(d.gfa)}</b><span>m² floor area ({Math.round(s.reach * 100)}% of max)</span></div>
          <div><b>{f0(s.split.saleable)}</b><span>m² saleable (est.)</span></div>
          <div><b>{d.floors.length}</b><span>storeys, {f1(d.height)} m</span></div>
          <div><b>{s.split.parkingSpaces}</b><span>car spaces</span></div>
        </div>
      </section>

      <section>
        <h3>Checklist</h3>
        <table>
          <thead><tr><th></th><th>Rule</th><th>Required / this design</th></tr></thead>
          <tbody>{s.report.checks.map((c) => <CheckRow key={c.id} c={c} />)}</tbody>
        </table>
        {s.report.frontRoute !== 'n/a' && <p className="small muted">{s.report.frontRoute}.</p>}
      </section>

      <section>
        <h3>Floor areas</h3>
        <table>
          <tbody>
            {groups.map((g) => (
              <tr key={g.from}>
                <td>{g.from === g.to ? `Floor ${g.from}` : `Floors ${g.from}–${g.to}`} · {g.use}</td>
                <td className="num">{g.from === g.to ? `${f0(g.area)} m²` : `${f0(g.area)} m² each`}</td>
                <td className="num">{f0(g.total)} m²</td>
              </tr>
            ))}
            {trimmed > 0.5 && <tr><td>Top floor cut back at the rear to land on max floor area</td><td></td><td className="num">−{f0(trimmed)} m²</td></tr>}
            <tr className="strong"><td>Gross floor area (all floors, parking included)</td><td></td><td className="num">{f0(d.gfa)} m²</td></tr>
          </tbody>
        </table>
        <table>
          <tbody>
            <tr><td>Parking: {s.split.parkingSpaces} spaces <Tag r={RULES.parkingRatio} /> 1 per {RULES.parkingRatio.value} m², <Tag r={RULES.parkingBay} /> {RULES.parkingBay.value} m² each</td><td className="num">{f0(s.split.parking)} m²</td></tr>
            <tr><td>Residential (units, cores, corridors)</td><td className="num">{f0(s.split.residential)} m²</td></tr>
            <tr className="strong"><td>= Gross floor area</td><td className="num">{f0(s.split.parking + s.split.residential)} m²</td></tr>
            <tr><td>Saleable <Tag r={RULES.efficiency} /> {RULES.efficiency.value * 100}% of residential</td><td className="num">{f0(s.split.saleable)} m²</td></tr>
          </tbody>
        </table>
        <p className="muted small">Gross floor area counts every storey including parking (D-009), because that is what the permit's FAR check uses.</p>
      </section>

      <section>
        <h3>Site</h3>
        <table>
          <tbody>
            <tr><td>Footprint (ground floor)</td><td className="num">{f0(d.floorAreas[0] ?? 0)} m²</td></tr>
            <tr><td>Fire lane + access road (paved)</td><td className="num">{f0(s.report.use.uncovered - s.report.use.permeable)} m²</td></tr>
            <tr><td>Planted, permeable</td><td className="num">{f0(s.report.use.permeable)} m²</td></tr>
          </tbody>
        </table>
      </section>
    </>
  )
}
