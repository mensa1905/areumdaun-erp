import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react'
import type { ReactNode } from 'react'
import { buildSeed } from '../data/seed'
import { nowTime, todayISO } from './date'
import type { AppState, Role, ScreenKey } from './types'

const STORAGE_KEY = 'areumdaun-erp-v1'

interface StoreValue {
  state: AppState
  update: (fn: (draft: AppState) => void) => void
  reset: () => void
  role: Role
  setRole: (r: Role) => void
  screen: ScreenKey
  setScreen: (s: ScreenKey) => void
  residentId: string
  setResidentId: (id: string) => void
  residentTab: string
  setResidentTab: (t: string) => void
  lastSaved: string
  flash: string
  setFlash: (msg: string) => void
}

const Ctx = createContext<StoreValue | null>(null)

function load(): AppState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (raw) {
      const parsed = JSON.parse(raw) as AppState
      if (parsed && Array.isArray(parsed.residents) && parsed.records) return parsed
    }
  } catch {
    /* 저장값이 깨졌으면 새로 만든다 */
  }
  return buildSeed()
}

export function StoreProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<AppState>(() => load())
  const [role, setRole] = useState<Role>('시설장')
  const [screen, setScreen] = useState<ScreenKey>('dashboard')
  const [residentId, setResidentId] = useState<string>('어1')
  const [residentTab, setResidentTab] = useState<string>('basic')
  const [lastSaved, setLastSaved] = useState<string>('')
  const [flash, setFlash] = useState<string>('')
  const flashTimer = useRef<number | null>(null)

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state))
      setLastSaved(nowTime())
    } catch {
      /* 용량 초과 등은 무시 */
    }
  }, [state])

  useEffect(() => {
    if (!flash) return
    if (flashTimer.current) window.clearTimeout(flashTimer.current)
    flashTimer.current = window.setTimeout(() => setFlash(''), 2600)
  }, [flash])

  const update = useCallback((fn: (draft: AppState) => void) => {
    setState((prev) => {
      const draft: AppState = JSON.parse(JSON.stringify(prev))
      fn(draft)
      draft.settings.lastSaved = `${todayISO()} ${nowTime()}`
      return draft
    })
  }, [])

  const reset = useCallback(() => {
    const fresh = buildSeed()
    setState(fresh)
    setResidentId('어1')
    setScreen('dashboard')
    setFlash('초기 더미 데이터로 되돌렸습니다.')
  }, [])

  const value = useMemo<StoreValue>(
    () => ({
      state,
      update,
      reset,
      role,
      setRole,
      screen,
      setScreen,
      residentId,
      setResidentId,
      residentTab,
      setResidentTab,
      lastSaved,
      flash,
      setFlash,
    }),
    [state, update, reset, role, screen, residentId, residentTab, lastSaved, flash],
  )

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>
}

export function useStore(): StoreValue {
  const ctx = useContext(Ctx)
  if (!ctx) throw new Error('StoreProvider 안에서만 사용할 수 있습니다.')
  return ctx
}

export const ROLE_MENUS: Record<Role, ScreenKey[]> = {
  시설장: ['dashboard', 'residents', 'records', 'staff', 'documents', 'reports', 'settings'],
  사무국장: ['dashboard', 'residents', 'records', 'staff', 'documents', 'reports', 'settings'],
  사회복지사: ['dashboard', 'residents', 'records', 'documents', 'reports'],
  간호조무사: ['dashboard', 'residents', 'records', 'reports'],
  요양보호사: ['dashboard', 'records'],
}

export const ROLE_DESC: Record<Role, string> = {
  시설장: '전체 승인·최종 판정·대외 공문',
  사무국장: '기관 운영 서류·3단 공문·직원 관리',
  사회복지사: '사정·계획·상담·프로그램',
  간호조무사: '투약·간호·건강·감염',
  요양보호사: '일일 돌봄 기록·서명',
}
