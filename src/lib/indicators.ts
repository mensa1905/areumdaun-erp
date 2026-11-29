import type { AppState } from './types'
import { todayISO, weekStart } from './date'

export type IndState = 'auto' | 'progress' | 'fail' | 'field' | 'none'

export interface Indicator {
  no: number
  name: string
  points: number
  period: string
  owner: string
  screen: string
  area: string
}

export const AREAS = [
  { key: '기관운영', from: 1, to: 12 },
  { key: '수급자존중', from: 13, to: 22 },
  { key: '서비스제공', from: 23, to: 31 },
  { key: '서비스결과', from: 32, to: 40 },
]

export const INDICATORS: Indicator[] = [
  { no: 1, name: '운영규정', points: 1, period: '연 1회', owner: '사무국장', screen: 'T4-1', area: '기관운영' },
  { no: 2, name: '사업계획', points: 2, period: '연 1회', owner: '사무국장', screen: 'T4-2', area: '기관운영' },
  { no: 3, name: '운영위원회', points: 2, period: '분기', owner: '사무국장', screen: 'T4-3', area: '기관운영' },
  { no: 4, name: '직원교육', points: 2, period: '연 1회', owner: '사무국장', screen: 'T4-4', area: '기관운영' },
  { no: 5, name: '직원건강관리', points: 5, period: '연 1회', owner: '사무국장', screen: 'T4-4', area: '기관운영' },
  { no: 6, name: '직원권익향상', points: 4, period: '상시', owner: '사무국장', screen: 'T4-4', area: '기관운영' },
  { no: 7, name: '직원인권보호', points: 2, period: '연 1회', owner: '사무국장', screen: 'T4-7', area: '기관운영' },
  { no: 8, name: '질향상노력', points: 1, period: '연 1회', owner: '사무국장', screen: 'T5-5', area: '기관운영' },
  { no: 9, name: '환경조성', points: 3, period: '월 1회', owner: '사무국장', screen: 'T4-5', area: '기관운영' },
  { no: 10, name: '낙상예방 환경', points: 3, period: '분기', owner: '사회복지사', screen: 'T4-5', area: '기관운영' },
  { no: 11, name: '재난상황대응', points: 2, period: '연 1회', owner: '사무국장', screen: 'T4-5', area: '기관운영' },
  { no: 12, name: '시설안전', points: 3, period: '월 1회', owner: '사무국장', screen: 'T4-5', area: '기관운영' },
  { no: 13, name: '수급자(보호자) 참여', points: 3, period: '반기', owner: '사회복지사', screen: 'T2-6', area: '수급자존중' },
  { no: 14, name: '가족·지역사회 교류', points: 3, period: '상시', owner: '사회복지사', screen: 'T4-9', area: '수급자존중' },
  { no: 15, name: '수급자의 권리', points: 3, period: '연 1회', owner: '사회복지사', screen: 'T2-1', area: '수급자존중' },
  { no: 16, name: '야간보호', points: 1, period: '매일', owner: '요양보호사', screen: 'T3-9', area: '수급자존중' },
  { no: 17, name: '정보제공', points: 1, period: '월 1회', owner: '사무국장', screen: 'T4-8', area: '수급자존중' },
  { no: 18, name: '노인인권보호', points: 3, period: '연 1회', owner: '사무국장', screen: 'T4-4', area: '수급자존중' },
  { no: 19, name: '생애말기돌봄', points: 2, period: '수시', owner: '사회복지사', screen: 'T2-7', area: '수급자존중' },
  { no: 20, name: '응급상황 대응', points: 2, period: '월 1회', owner: '간호조무사', screen: 'T4-5', area: '수급자존중' },
  { no: 21, name: '감염관리', points: 2, period: '주 1회', owner: '간호조무사', screen: 'T4-6', area: '수급자존중' },
  { no: 22, name: '수급자 건강관리', points: 2, period: '연 1회', owner: '간호조무사', screen: 'T2-5', area: '수급자존중' },
  { no: 23, name: '통합적사정', points: 2, period: '연 1회', owner: '사회복지사', screen: 'T2-2', area: '서비스제공' },
  { no: 24, name: '급여제공계획', points: 2, period: '분기', owner: '사회복지사', screen: 'T2-3', area: '서비스제공' },
  { no: 25, name: '구강관리', points: 2, period: '매일', owner: '요양보호사', screen: 'T3-6', area: '서비스제공' },
  { no: 26, name: '목욕 서비스', points: 4, period: '주 1회', owner: '요양보호사', screen: 'T3-5', area: '서비스제공' },
  { no: 27, name: '욕창예방·관리', points: 4, period: '분기', owner: '간호조무사', screen: 'T3-4', area: '서비스제공' },
  { no: 28, name: '투약·약품관리', points: 3, period: '매일', owner: '간호조무사', screen: 'T3-3', area: '서비스제공' },
  { no: 29, name: '신체기능 프로그램', points: 4, period: '주 2회', owner: '사회복지사', screen: 'T3-10', area: '서비스제공' },
  { no: 30, name: '인지기능 프로그램', points: 4, period: '주 3회', owner: '사회복지사', screen: 'T3-10', area: '서비스제공' },
  { no: 31, name: '여가활동 프로그램', points: 4, period: '주 2회', owner: '사회복지사', screen: 'T3-10', area: '서비스제공' },
  { no: 32, name: '관절구축 예방', points: 1, period: '주 5회', owner: '요양보호사', screen: 'T3-4', area: '서비스결과' },
  { no: 33, name: '급여제공결과평가', points: 2, period: '반기', owner: '사회복지사', screen: 'T2-4', area: '서비스결과' },
  { no: 34, name: '간호·의료서비스', points: 2, period: '월 2회', owner: '간호조무사', screen: 'T3-2', area: '서비스결과' },
  { no: 35, name: '체중관리', points: 2, period: '월 1회', owner: '간호조무사', screen: 'T3-7', area: '서비스결과' },
  { no: 36, name: '백신 접종률', points: 1, period: '연 1회', owner: '간호조무사', screen: 'T2-5', area: '서비스결과' },
  { no: 37, name: '욕창 회복관리', points: 2, period: '발생 시', owner: '간호조무사', screen: 'T3-4', area: '서비스결과' },
  { no: 38, name: '장기근속 현황', points: 1, period: '연 1회', owner: '사무국장', screen: 'T4-4', area: '서비스결과' },
  { no: 39, name: '식사(간식) 제공', points: 5, period: '매일', owner: '요양보호사', screen: 'T3-8', area: '서비스결과' },
  { no: 40, name: '서비스 만족도 조사', points: 3, period: '연 1회', owner: '사회복지사', screen: 'T2-6', area: '서비스결과' },
]

const BASE: Record<number, IndState> = {
  1: 'auto', 2: 'auto', 3: 'auto', 4: 'progress', 5: 'fail', 6: 'auto', 7: 'auto', 8: 'none',
  9: 'progress', 10: 'fail', 11: 'progress', 12: 'auto', 13: 'auto', 14: 'auto', 15: 'auto',
  16: 'progress', 17: 'none', 18: 'auto', 19: 'fail', 20: 'progress', 21: 'auto', 22: 'auto',
  23: 'auto', 24: 'auto', 25: 'progress', 26: 'fail', 27: 'auto', 28: 'progress', 29: 'progress',
  30: 'progress', 31: 'progress', 32: 'fail', 33: 'auto', 34: 'auto', 35: 'progress', 36: 'auto',
  37: 'none', 38: 'fail', 39: 'progress', 40: 'field',
}

export function indicatorState(state: AppState, no: number): IndState {
  const ws = weekStart(todayISO())
  const weekPrograms = state.program.filter((p) => p.date >= ws)
  const count = (cat: string) => weekPrograms.filter((p) => p.category === cat).length

  switch (no) {
    case 29: {
      const c = count('신체')
      return c >= 2 ? 'auto' : c >= 1 ? 'progress' : 'fail'
    }
    case 30: {
      const c = count('인지')
      return c >= 3 ? 'auto' : c >= 1 ? 'progress' : 'fail'
    }
    case 31: {
      const c = count('여가')
      return c >= 2 ? 'auto' : c >= 1 ? 'progress' : 'fail'
    }
    case 26: {
      return state.care.length > 0 ? 'progress' : 'fail'
    }
    case 27: {
      const scored = state.residents.filter((r) => Object.keys(state.records[r.id]?.pressure || {}).length >= 6).length
      return scored >= state.residents.length ? 'auto' : scored > 0 ? 'progress' : 'fail'
    }
    case 23: {
      const done = state.residents.filter((r) => {
        const rec = state.records[r.id]
        return rec && Object.values(rec.needs).filter((v) => v.trim()).length >= 11
      }).length
      return done >= state.residents.length ? 'auto' : done > 2 ? 'progress' : 'fail'
    }
    default:
      return BASE[no] ?? 'none'
  }
}

export function indicatorSummary(state: AppState) {
  const points = { auto: 0, progress: 0, fail: 0, field: 0, none: 0 }
  let autoPoints = 0
  let partialPoints = 0
  INDICATORS.forEach((ind) => {
    const st = indicatorState(state, ind.no)
    points[st] += 1
    if (st === 'auto') autoPoints += ind.points
    if (st === 'progress') partialPoints += ind.points * 0.5
  })
  return {
    counts: points,
    autoPoints,
    partialPoints,
    expected: Math.round((autoPoints + partialPoints) * 10) / 10,
  }
}

export const IND_STYLE: Record<IndState, { label: string; dot: string; bg: string; text: string; border: string }> = {
  auto: { label: '자동 충족', dot: 'bg-brand-500', bg: 'bg-brand-50', text: 'text-brand-700', border: 'border-brand-200' },
  progress: { label: '진행 중', dot: 'bg-warn-400', bg: 'bg-warn-50', text: 'text-warn-700', border: 'border-warn-200' },
  fail: { label: '미충족', dot: 'bg-danger-500', bg: 'bg-danger-50', text: 'text-danger-700', border: 'border-danger-200' },
  field: { label: '현장 확인', dot: 'bg-ink-400', bg: 'bg-ink-100', text: 'text-ink-600', border: 'border-ink-200' },
  none: { label: '데이터 없음', dot: 'bg-white border border-ink-300', bg: 'bg-white', text: 'text-ink-400', border: 'border-ink-200' },
}
