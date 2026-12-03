import { useMemo } from 'react'
import { computeEnvelope, type Envelope } from '../engine/envelope'
import { makeProjection, type Projection } from '../geo/project'
import { useStore } from './store'

export interface Computed {
  proj: Projection
  env: Envelope | null
  ms: number
}

/** Recompute the envelope whenever an input changes. Pure and synchronous; target < 50 ms. */
export function useEnvelope(): Computed {
  const { siteOrigin, plot, closed, roads, type, floorHeight, bonuses, apply } = useStore()
  return useMemo(() => {
    const proj = makeProjection(siteOrigin)
    if (!closed || plot.length < 3) return { proj, env: null, ms: 0 }
    // Timing only, shown in the UI as proof of the < 50 ms target.
    // oxlint-disable-next-line react/purity
    const t0 = performance.now()
    const env = computeEnvelope({
      plot: plot.map(proj.toLocal),
      roads: roads.map((r) => ({ edge: r.edge, width: r.width, name: r.name, widthUnknown: r.source === 'not-found' })),
      type, floorHeight, bonuses, apply,
    })
    // oxlint-disable-next-line react/purity
    return { proj, env, ms: performance.now() - t0 }
  }, [siteOrigin, plot, closed, roads, type, floorHeight, bonuses, apply])
}
