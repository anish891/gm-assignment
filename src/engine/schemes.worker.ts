// Generates the designs off the main thread so editing the plot stays at frame rate.
import { computeEnvelope, type SiteInput } from './envelope'
import { generateSchemes } from './schemes'

self.onmessage = (e: MessageEvent<{ id: number; input: SiteInput }>) => {
  const { id, input } = e.data
  const t0 = performance.now()
  try {
    const schemes = generateSchemes(computeEnvelope(input))
    self.postMessage({ id, schemes, ms: performance.now() - t0 })
  } catch (err) {
    // Answer anyway, so the panel shows an error instead of waiting forever.
    self.postMessage({ id, schemes: [], ms: performance.now() - t0, error: err instanceof Error ? err.message : String(err) })
  }
}
