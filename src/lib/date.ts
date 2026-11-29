export const WEEK_LABELS = ['월', '화', '수', '목', '금', '토', '일'] as const

export function pad(n: number): string {
  return n < 10 ? `0${n}` : `${n}`
}

export function toISO(d: Date): string {
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`
}

export function todayISO(): string {
  return toISO(new Date())
}

export function parseISO(s: string): Date {
  const [y, m, d] = s.split('-').map(Number)
  return new Date(y, (m || 1) - 1, d || 1)
}

export function addDays(iso: string, days: number): string {
  const d = parseISO(iso)
  d.setDate(d.getDate() + days)
  return toISO(d)
}

/** 월요일 시작 주의 첫날 */
export function weekStart(iso: string): string {
  const d = parseISO(iso)
  const day = d.getDay() // 0=일
  const diff = day === 0 ? -6 : 1 - day
  d.setDate(d.getDate() + diff)
  return toISO(d)
}

export function fmtKR(iso: string): string {
  if (!iso) return '-'
  const d = parseISO(iso)
  return `${d.getFullYear()}. ${d.getMonth() + 1}. ${d.getDate()}.`
}

export function fmtKRShort(iso: string): string {
  if (!iso) return '-'
  const d = parseISO(iso)
  return `${d.getMonth() + 1}/${d.getDate()}`
}

export function fmtKRWeekday(iso: string): string {
  const names = ['일', '월', '화', '수', '목', '금', '토']
  return names[parseISO(iso).getDay()]
}

export function monthKey(iso: string): string {
  return iso.slice(0, 7)
}

export function daysBetween(a: string, b: string): number {
  const ms = parseISO(b).getTime() - parseISO(a).getTime()
  return Math.round(ms / 86400000)
}

export function nowTime(): string {
  const d = new Date()
  return `${pad(d.getHours())}:${pad(d.getMinutes())}:${pad(d.getSeconds())}`
}

export function weekDates(start: string): string[] {
  return Array.from({ length: 7 }, (_, i) => addDays(start, i))
}

export function monthDays(mk: string): number {
  const [y, m] = mk.split('-').map(Number)
  return new Date(y, m, 0).getDate()
}
