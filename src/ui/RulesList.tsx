import { useState } from 'react'
import { RULES, type BuildingType, type Confidence, type Rule } from '../rules/y10'

const CONF_LABEL: Record<Confidence, string> = {
  V: 'Verified in the legal text',
  C: 'Corroborated by two or more secondary sources',
  S: 'Single secondary source',
  A: 'Our working assumption',
}

const fmtVal = (r: Rule) => {
  if (r.id === 'roadSetback') return 'by road width'
  if (r.unit.startsWith('×') && r.value < 1) return `${+(r.value * 100).toFixed(1)}%${r.unit.slice(1)}`
  return `${r.value.toLocaleString('en-US')} ${r.unit}`
}

/** Every number the engine uses for this building type, with its clause, source and confidence. */
export function RulesList({ type }: { type: BuildingType }) {
  const [open, setOpen] = useState(false)
  const rules = Object.values(RULES as Record<string, Rule>).filter((r) => r.appliesTo.includes(type))
  const counts = rules.reduce<Record<string, number>>((m, r) => ({ ...m, [r.confidence]: (m[r.confidence] ?? 0) + 1 }), {})
  return (
    <section>
      <h3>
        <button className="link h3btn" onClick={() => setOpen(!open)}>{open ? '▾' : '▸'} Rules used ({rules.length})</button>
      </h3>
      <p className="small">
        {(['V', 'C', 'S', 'A'] as Confidence[]).filter((c) => counts[c]).map((c) => (
          <span key={c} className="legendtag"><span className={`conf c${c}`}>{c}</span> {CONF_LABEL[c].toLowerCase()} ({counts[c]})</span>
        ))}
      </p>
      {open && (
        <table className="rules">
          <tbody>
            {rules.map((r) => (
              <tr key={r.id}>
                <td><span className={`conf c${r.confidence}`} title={CONF_LABEL[r.confidence]}>{r.confidence}</span></td>
                <td>
                  {r.title}
                  <div className="muted small">{r.clause} · {r.source}{r.note ? ` · ${r.note}` : ''}</div>
                </td>
                <td className="num">{fmtVal(r)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
      <p className="muted small">
        Plan in force: 2013 Bangkok Comprehensive Plan (the 2026 draft is not law yet). Zone ย.10 is assumed for the plot; check it on the BMA map.
      </p>
    </section>
  )
}
