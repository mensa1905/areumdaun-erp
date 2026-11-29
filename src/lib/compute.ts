import { NEED_SECTIONS, FALL_ITEMS, PRESSURE_ITEMS, COGNITION_ITEMS } from '../data/seed'
import { addDays, daysBetween, todayISO, weekStart } from './date'
import type { AppState, ResidentRecord } from './types'

export type DocStatus = 'done' | 'due' | 'missing'

export interface AxisDef {
  key: string
  label: string
  short: string
  cadence: string
}

export const AXES: AxisDef[] = [
  { key: 'needs', label: '욕구사정 11섹션', short: '욕구', cadence: '입소·연 1회' },
  { key: 'fall', label: '낙상위험도', short: '낙상', cadence: '분기' },
  { key: 'pressure', label: '욕창위험도', short: '욕창', cadence: '분기' },
  { key: 'cognition', label: '인지평가', short: '인지', cadence: '반기' },
  { key: 'plan', label: '급여제공계획', short: '계획', cadence: '사정 후 30일' },
  { key: 'eval', label: '급여제공평가', short: '평가', cadence: '반기' },
  { key: 'counsel', label: '상담일지', short: '상담', cadence: '반기·수시' },
  { key: 'care', label: '오늘 일지', short: '일지', cadence: '매일' },
]

export function needsFilled(rec: ResidentRecord): number {
  return NEED_SECTIONS.filter((s) => (rec.needs[s.key] || '').trim().length > 0).length
}

export function scoreOf(rec: Record<string, number>, items: { key: string }[]): number {
  return items.reduce((sum, it) => sum + (rec[it.key] ?? 0), 0)
}

export function fallScore(rec: ResidentRecord): number {
  return scoreOf(rec.fall, FALL_ITEMS)
}
export function pressureScore(rec: ResidentRecord): number {
  return scoreOf(rec.pressure, PRESSURE_ITEMS)
}
export function cognitionScore(rec: ResidentRecord): number {
  return scoreOf(rec.cognition, COGNITION_ITEMS)
}

export function fallLevel(score: number): { label: string; tone: 'ok' | 'warn' | 'danger' } {
  if (score >= 9) return { label: '고위험', tone: 'danger' }
  if (score >= 5) return { label: '주의', tone: 'warn' }
  return { label: '낮음', tone: 'ok' }
}
export function pressureLevel(score: number): { label: string; tone: 'ok' | 'warn' | 'danger' } {
  if (score >= 10) return { label: '고위험', tone: 'danger' }
  if (score >= 7) return { label: '주의', tone: 'warn' }
  return { label: '낮음', tone: 'ok' }
}

export function axisStatus(state: AppState, residentId: string, axis: string): DocStatus {
  const rec = state.records[residentId]
  if (!rec) return 'missing'
  switch (axis) {
    case 'needs': {
      const n = needsFilled(rec)
      if (n >= NEED_SECTIONS.length) return 'done'
      return n > 0 ? 'due' : 'missing'
    }
    case 'fall': {
      const n = Object.keys(rec.fall).length
      if (n >= FALL_ITEMS.length) return 'done'
      return n > 0 ? 'due' : 'missing'
    }
    case 'pressure': {
      const n = Object.keys(rec.pressure).length
      if (n >= PRESSURE_ITEMS.length) return 'done'
      return n > 0 ? 'due' : 'missing'
    }
    case 'cognition': {
      const n = Object.keys(rec.cognition).length
      if (n >= COGNITION_ITEMS.length) return 'done'
      return n > 0 ? 'due' : 'missing'
    }
    case 'plan': {
      const ok = rec.carePlan.goal.trim().length > 0 && rec.carePlan.services.length > 0
      if (ok && rec.carePlan.consent) return 'done'
      return ok ? 'due' : 'missing'
    }
    case 'eval': {
      const ok = rec.careEval.opinion.trim().length > 0
      if (ok) return 'done'
      return rec.careEval.rows.length > 0 ? 'due' : 'missing'
    }
    case 'counsel': {
      if (rec.counsel.length === 0) return 'missing'
      const latest = [...rec.counsel].sort((a, b) => (a.date < b.date ? 1 : -1))[0]
      const gap = daysBetween(latest.date, todayISO())
      return gap > 45 ? 'due' : 'done'
    }
    case 'care': {
      const today = state.care.some((c) => c.residentId === residentId && c.date === todayISO())
      if (today) return 'done'
      const any = state.care.some((c) => c.residentId === residentId)
      return any ? 'due' : 'missing'
    }
    default:
      return 'missing'
  }
}

export interface AlertItem {
  id: string
  residentId: string
  axis: string
  label: string
  level: 'overdue' | 'today' | 'soon'
  screen: 'residents' | 'records'
  hint: string
}

export function buildAlerts(state: AppState): AlertItem[] {
  const out: AlertItem[] = []
  state.residents.forEach((r) => {
    AXES.forEach((a) => {
      const st = axisStatus(state, r.id, a.key)
      if (st === 'done') return
      const overdue = st === 'missing'
      out.push({
        id: `${r.id}-${a.key}`,
        residentId: r.id,
        axis: a.key,
        label: `${r.id} ${r.name} · ${a.label}`,
        level: overdue ? 'overdue' : 'today',
        screen: a.key === 'care' ? 'records' : 'residents',
        hint: overdue ? '기록 없음' : '작성 중 · 마감 임박',
      })
    })
  })
  const rank = { overdue: 0, today: 1, soon: 2 }
  return out.sort((a, b) => rank[a.level] - rank[b.level]).slice(0, 24)
}

export function completionRate(state: AppState): number {
  let done = 0
  let total = 0
  state.residents.forEach((r) => {
    AXES.forEach((a) => {
      total += 1
      if (axisStatus(state, r.id, a.key) === 'done') done += 1
    })
  })
  return total === 0 ? 0 : Math.round((done / total) * 100)
}

/** 이번 주 프로그램 실시 횟수 (분류별) */
export function weekProgramCount(state: AppState, category: string): number {
  const ws = weekStart(todayISO())
  const we = addDays(ws, 6)
  return state.program.filter((p) => p.category === category && p.date >= ws && p.date <= we).length
}

export function lastNDaysEntries<T extends { date: string }>(list: T[], n: number): T[] {
  const from = addDays(todayISO(), -n)
  return list.filter((x) => x.date >= from)
}
