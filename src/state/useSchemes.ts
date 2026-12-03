import { useEffect, useRef, useState } from 'react'
import type { Envelope } from '../engine/envelope'
import type { Scheme } from '../engine/schemes'

/** Designs for the current envelope, computed in a worker. Only the latest request's answer is kept. */
export function useSchemes(env: Envelope | null): { schemes: Scheme[]; pending: boolean; ms: number; error?: string } {
  const worker = useRef<Worker | null>(null)
  const seq = useRef(0)
  const [state, setState] = useState<{ schemes: Scheme[]; id: number; ms: number; error?: string }>({ schemes: [], id: 0, ms: 0 })
  const [asked, setAsked] = useState(0)

  useEffect(() => {
    const w = new Worker(new URL('../engine/schemes.worker.ts', import.meta.url), { type: 'module' })
    w.onmessage = (e: MessageEvent<{ id: number; schemes: Scheme[]; ms: number; error?: string }>) => {
      if (e.data.id === seq.current) setState(e.data)
    }
    // The worker itself failed (e.g. it couldn't load): settle the latest request with an error.
    w.onerror = (e) => {
      e.preventDefault()
      setState({ schemes: [], id: seq.current, ms: 0, error: e.message || 'The design worker stopped.' })
    }
    worker.current = w
    return () => w.terminate()
  }, [])

  useEffect(() => {
    if (!worker.current) return
    const id = ++seq.current
    setAsked(id)
    if (!env || env.errors.length) {
      setState({ schemes: [], id, ms: 0 })
      return
    }
    worker.current.postMessage({ id, input: env.input })
  }, [env])

  return { schemes: state.schemes, pending: state.id !== asked, ms: state.ms, error: state.error }
}
