import { useEffect } from 'react'
import { createPortal } from 'react-dom'
import type { ReactNode } from 'react'

export function PrintLayer({ open, onDone, children }: { open: boolean; onDone: () => void; children: ReactNode }) {
  useEffect(() => {
    if (!open) return
    const t = window.setTimeout(() => window.print(), 250)
    const after = () => onDone()
    window.addEventListener('afterprint', after)
    return () => {
      window.clearTimeout(t)
      window.removeEventListener('afterprint', after)
    }
  }, [open, onDone])

  if (!open) return null
  return createPortal(<div className="print-layer">{children}</div>, document.body)
}
