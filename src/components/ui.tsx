import { useEffect, useRef, useState } from 'react'
import type { ReactNode } from 'react'
import { composeFromChecks, compareSummary, polishText } from '../lib/ai'
import type { PolishCtx, ScoreSnapshot } from '../lib/ai'

export function cx(...parts: (string | false | null | undefined)[]): string {
  return parts.filter(Boolean).join(' ')
}

export function Card({ children, className }: { children: ReactNode; className?: string }) {
  return <div className={cx('card', className)}>{children}</div>
}

export function SectionHead({
  title,
  sub,
  right,
  className,
}: {
  title: string
  sub?: string
  right?: ReactNode
  className?: string
}) {
  return (
    <div className={cx('flex flex-wrap items-start justify-between gap-3', className)}>
      <div>
        <h3 className="section-title">{title}</h3>
        {sub && <p className="section-sub">{sub}</p>}
      </div>
      {right && <div className="flex flex-wrap items-center gap-2">{right}</div>}
    </div>
  )
}

export function Chip({
  children,
  tone = 'neutral',
  className,
}: {
  children: ReactNode
  tone?: 'neutral' | 'brand' | 'warn' | 'danger' | 'accent' | 'ok'
  className?: string
}) {
  const map = {
    neutral: 'border-ink-200 bg-ink-50 text-ink-600',
    brand: 'border-brand-200 bg-brand-50 text-brand-700',
    ok: 'border-brand-200 bg-brand-50 text-brand-700',
    warn: 'border-warn-200 bg-warn-50 text-warn-700',
    danger: 'border-danger-200 bg-danger-50 text-danger-700',
    accent: 'border-accent-200 bg-accent-50 text-accent-700',
  }
  return <span className={cx('chip', map[tone], className)}>{children}</span>
}

export function Segmented<T extends string>({
  value,
  options,
  onChange,
  size = 'md',
}: {
  value: T
  options: { value: T; label: string }[]
  onChange: (v: T) => void
  size?: 'sm' | 'md'
}) {
  return (
    <div className="inline-flex rounded-xl bg-ink-100 p-1">
      {options.map((o) => (
        <button
          key={o.value}
          onClick={() => onChange(o.value)}
          className={cx(
            'rounded-lg font-semibold transition',
            size === 'sm' ? 'px-2.5 py-1 text-[12px]' : 'px-3.5 py-1.5 text-[13px]',
            value === o.value ? 'bg-white text-ink-900 shadow-sm' : 'text-ink-500 hover:text-ink-800',
          )}
        >
          {o.label}
        </button>
      ))}
    </div>
  )
}

export function Modal({
  open,
  onClose,
  title,
  sub,
  children,
  width = 'max-w-3xl',
  footer,
}: {
  open: boolean
  onClose: () => void
  title: string
  sub?: string
  children: ReactNode
  width?: string
  footer?: ReactNode
}) {
  useEffect(() => {
    if (!open) return
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose()
    }
    document.addEventListener('keydown', onKey)
    document.body.style.overflow = 'hidden'
    return () => {
      document.removeEventListener('keydown', onKey)
      document.body.style.overflow = ''
    }
  }, [open, onClose])

  if (!open) return null
  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center p-0 sm:items-center sm:p-6">
      <div className="absolute inset-0 bg-ink-900/30 backdrop-blur-[2px]" onClick={onClose} />
      <div
        className={cx(
          'relative flex max-h-[92vh] w-full flex-col overflow-hidden rounded-t-3xl bg-white shadow-lift sm:rounded-3xl',
          width,
        )}
      >
        <div className="flex items-start justify-between gap-4 border-b border-ink-100 px-6 py-5">
          <div>
            <h3 className="text-[17px] font-bold text-ink-900">{title}</h3>
            {sub && <p className="mt-1 text-[12.5px] text-ink-500">{sub}</p>}
          </div>
          <button
            onClick={onClose}
            aria-label="닫기"
            className="rounded-lg p-1.5 text-ink-400 transition hover:bg-ink-100 hover:text-ink-700"
          >
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <path d="M18 6 6 18M6 6l12 12" />
            </svg>
          </button>
        </div>
        <div className="flex-1 overflow-y-auto px-6 py-5">{children}</div>
        {footer && <div className="border-t border-ink-100 bg-ink-50/60 px-6 py-4">{footer}</div>}
      </div>
    </div>
  )
}

export function Field({
  label,
  hint,
  children,
  className,
}: {
  label: string
  hint?: string
  children: ReactNode
  className?: string
}) {
  return (
    <label className={cx('block', className)}>
      <span className="label">{label}</span>
      {children}
      {hint && <span className="mt-1 block text-[11.5px] text-ink-400">{hint}</span>}
    </label>
  )
}

export function TextArea({
  value,
  onChange,
  rows = 4,
  placeholder,
  limit,
}: {
  value: string
  onChange: (v: string) => void
  rows?: number
  placeholder?: string
  limit?: number
}) {
  const len = value.length
  const over = limit ? len > limit : false
  return (
    <div>
      <textarea
        className={cx('field resize-y', over && 'border-danger-300 focus:border-danger-400 focus:ring-danger-100')}
        rows={rows}
        value={value}
        placeholder={placeholder}
        onChange={(e) => onChange(e.target.value)}
      />
      <div className="mt-1 flex items-center justify-between text-[11.5px]">
        <span className="text-ink-400">{limit ? `제한 없음 · 참고 ${limit}자` : '글자 수 제한 없음'}</span>
        <span className={over ? 'font-semibold text-danger-600' : 'text-ink-400'}>{len}자</span>
      </div>
    </div>
  )
}

/* ───────────── AI 도우미 ───────────── */

export function AiAssist({
  getText,
  apply,
  ctx,
  checks,
  previous,
  current,
  compact,
}: {
  getText: () => string
  apply: (text: string) => void
  ctx?: PolishCtx
  checks?: string[]
  previous?: ScoreSnapshot
  current?: ScoreSnapshot
  compact?: boolean
}) {
  const [open, setOpen] = useState<null | 'polish' | 'checks' | 'compare'>(null)
  const [result, setResult] = useState('')
  const [variant, setVariant] = useState(0)
  const boxRef = useRef<HTMLDivElement | null>(null)

  const run = (kind: 'polish' | 'checks' | 'compare', bump = 0) => {
    const v = variant + bump
    setVariant(v)
    let text = ''
    if (kind === 'polish') text = polishText(getText(), ctx, v)
    else if (kind === 'checks') text = composeFromChecks(checks || [], ctx, v)
    else text = compareSummary(current || { at: '', fall: 0, pressure: 0, cognition: 0 }, previous)
    setResult(text)
    setOpen(kind)
    window.setTimeout(() => boxRef.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' }), 60)
  }

  const labels: { key: 'polish' | 'checks' | 'compare'; label: string }[] = [
    { key: 'polish', label: '문구 다듬기' },
    { key: 'checks', label: '선택항목 기반 자동작성' },
    { key: 'compare', label: '이전 회차 비교요약' },
  ]

  return (
    <div ref={boxRef} className={compact ? '' : 'mt-2'}>
      <div className="flex flex-wrap items-center gap-1.5">
        <span className="inline-flex items-center gap-1 text-[11.5px] font-semibold text-accent-600">
          <span aria-hidden>✨</span> AI
        </span>
        {labels.map((l) => (
          <button
            key={l.key}
            onClick={() => run(l.key)}
            className={cx('btn-ai btn-xs', open === l.key && 'ring-2 ring-accent-200')}
          >
            {l.label}
          </button>
        ))}
      </div>

      {open && (
        <div className="mt-2.5 animate-in rounded-xl border border-accent-200 bg-white p-3.5 shadow-sm">
          <div className="mb-2 flex items-center justify-between gap-2">
            <span className="text-[11.5px] font-bold text-accent-700">
              {labels.find((l) => l.key === open)?.label} 결과 — 읽어 보고 적용하세요
            </span>
            <button onClick={() => setOpen(null)} className="shrink-0 text-[11.5px] font-semibold text-ink-400 hover:text-ink-600">
              닫기
            </button>
          </div>
          <p className="whitespace-pre-wrap text-[13.5px] leading-[1.75] text-ink-800">{result}</p>
          <div className="mt-2.5 flex flex-wrap gap-1.5">
            <button
              className="btn-primary btn-xs"
              onClick={() => {
                apply(result)
                setOpen(null)
              }}
            >
              적용
            </button>
            <button className="btn-ghost btn-xs" onClick={() => run(open)}>
              다시 생성
            </button>
            <button className="btn-ghost btn-xs" onClick={() => run(open, 1)}>
              다른 표현
            </button>
          </div>
        </div>
      )}
    </div>
  )
}

export function StatCard({
  label,
  value,
  unit,
  hint,
  tone = 'neutral',
  onClick,
}: {
  label: string
  value: string | number
  unit?: string
  hint?: string
  tone?: 'neutral' | 'brand' | 'warn' | 'danger' | 'accent'
  onClick?: () => void
}) {
  const ring = {
    neutral: 'bg-ink-100 text-ink-700',
    brand: 'bg-brand-50 text-brand-700',
    warn: 'bg-warn-50 text-warn-700',
    danger: 'bg-danger-50 text-danger-700',
    accent: 'bg-accent-50 text-accent-700',
  }
  return (
    <button
      onClick={onClick}
      className={cx(
        'card card-pad group text-left transition',
        onClick && 'hover:-translate-y-0.5 hover:shadow-lift',
      )}
    >
      <div className="flex items-center justify-between">
        <span className="text-[12.5px] font-semibold text-ink-500">{label}</span>
        <span className={cx('h-2 w-2 rounded-full', ring[tone])} />
      </div>
      <div className="mt-2 flex items-end gap-1">
        <span className="text-[28px] font-bold leading-none tracking-tight text-ink-900">{value}</span>
        {unit && <span className="pb-0.5 text-[12.5px] font-semibold text-ink-400">{unit}</span>}
      </div>
      {hint && <p className="mt-1.5 line-clamp-1 text-[11.5px] text-ink-400">{hint}</p>}
    </button>
  )
}

export function Empty({ title, sub }: { title: string; sub?: string }) {
  return (
    <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-ink-200 bg-white/60 px-6 py-12 text-center">
      <div className="mb-3 flex h-10 w-10 items-center justify-center rounded-full bg-ink-100 text-ink-400">
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
          <path d="M4 7h16M4 12h10M4 17h7" />
        </svg>
      </div>
      <p className="text-[13.5px] font-semibold text-ink-700">{title}</p>
      {sub && <p className="mt-1 max-w-md text-[12.5px] leading-relaxed text-ink-400">{sub}</p>}
    </div>
  )
}

export function ProgressBar({ value, tone = 'brand' }: { value: number; tone?: 'brand' | 'warn' | 'danger' | 'accent' }) {
  const bar = {
    brand: 'bg-brand-500',
    warn: 'bg-warn-400',
    danger: 'bg-danger-500',
    accent: 'bg-accent-500',
  }
  return (
    <div className="h-1.5 w-full overflow-hidden rounded-full bg-ink-100">
      <div className={cx('h-full rounded-full transition-all', bar[tone])} style={{ width: `${Math.min(100, Math.max(0, value))}%` }} />
    </div>
  )
}
