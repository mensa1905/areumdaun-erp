import { useEffect, useMemo, useState } from 'react'
import type { ReactNode } from 'react'
import { ROLE_DESC, ROLE_MENUS, useStore } from './lib/store'
import { buildAlerts } from './lib/compute'
import type { Role, ScreenKey } from './lib/types'
import { Icon } from './components/icons'
import type { IconName } from './components/icons'
import { cx } from './components/ui'
import { fmtKR, fmtKRWeekday, todayISO } from './lib/date'
import Dashboard from './pages/Dashboard'
import Residents from './pages/Residents'
import Records from './pages/Records'
import StaffPage from './pages/StaffPage'
import Documents from './pages/Documents'
import Reports from './pages/Reports'
import Settings from './pages/Settings'

const NAV: { key: ScreenKey; label: string; icon: IconName; group: string; desc: string }[] = [
  { key: 'dashboard', label: '오늘의 대시보드', icon: 'grid', group: '오늘', desc: '할 일·알람·40지표' },
  { key: 'residents', label: '어르신 관리', icon: 'users', group: '돌봄', desc: '사정·계획·상담' },
  { key: 'records', label: '급여제공 일지', icon: 'clipboard', group: '돌봄', desc: '요양·간호·치료·프로그램' },
  { key: 'staff', label: '직원·근무일정표', icon: 'calendar', group: '기관', desc: '직책·권한·당직' },
  { key: 'documents', label: '3단 AI 문서', icon: 'file', group: '기관', desc: '계획→보고→공문' },
  { key: 'reports', label: '공단 서식 출력', icon: 'printer', group: '기관', desc: '인쇄 미리보기' },
  { key: 'settings', label: '설정·데이터', icon: 'settings', group: '기관', desc: '더미 초기화·백업' },
]

const ROLES: Role[] = ['시설장', '사무국장', '사회복지사', '간호조무사', '요양보호사']

export default function App() {
  const { role, setRole, screen, setScreen, state, reset, lastSaved, flash } = useStore()
  const [drawer, setDrawer] = useState(false)
  const [roleMenu, setRoleMenu] = useState(false)

  const alerts = useMemo(() => buildAlerts(state), [state])
  const allowed = ROLE_MENUS[role]
  const current = NAV.find((n) => n.key === screen) ?? NAV[0]

  useEffect(() => {
    if (!allowed.includes(screen)) setScreen(allowed[0])
  }, [role, screen, allowed, setScreen])

  useEffect(() => {
    setDrawer(false)
  }, [screen])

  const go = (k: ScreenKey) => setScreen(k)

  const groups = ['오늘', '돌봄', '기관']

  const nav = (
    <div className="flex h-full flex-col">
      <div className="px-5 pb-5 pt-6">
        <div className="flex items-center gap-2.5">
          <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-brand-600 text-white shadow-sm">
            <Icon name="heart" size={20} />
          </div>
          <div>
            <p className="text-[15px] font-bold leading-tight text-ink-900">아름다운요양원</p>
            <p className="text-[11.5px] font-medium text-ink-400">기록·평가 ERP · v1 시제품</p>
          </div>
        </div>
      </div>

      <nav className="flex-1 space-y-5 overflow-y-auto px-3 pb-4">
        {groups.map((g) => {
          const items = NAV.filter((n) => n.group === g)
          if (items.length === 0) return null
          return (
            <div key={g}>
              <p className="mb-1.5 px-2.5 text-[10.5px] font-bold uppercase tracking-widest text-ink-400">{g}</p>
              <div className="space-y-0.5">
                {items.map((n) => {
                  const ok = allowed.includes(n.key)
                  const active = screen === n.key
                  return (
                    <button
                      key={n.key}
                      disabled={!ok}
                      onClick={() => go(n.key)}
                      title={!ok ? `${role} 계정에서는 볼 수 없는 메뉴입니다` : n.desc}
                      className={cx(
                        'group flex w-full items-center gap-2.5 rounded-xl px-2.5 py-2 text-left transition',
                        active ? 'bg-brand-50 text-brand-800' : 'text-ink-600 hover:bg-ink-100/70',
                        !ok && 'cursor-not-allowed opacity-35 hover:bg-transparent',
                      )}
                    >
                      <span className={cx('flex h-7 w-7 items-center justify-center rounded-lg', active ? 'bg-white text-brand-700 shadow-sm' : 'text-ink-400')}>
                        <Icon name={n.icon} size={16} />
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="block truncate text-[13.5px] font-semibold">{n.label}</span>
                      </span>
                      {n.key === 'dashboard' && alerts.length > 0 && (
                        <span className="rounded-full bg-danger-100 px-1.5 py-0.5 text-[10.5px] font-bold text-danger-700">
                          {alerts.length}
                        </span>
                      )}
                    </button>
                  )
                })}
              </div>
            </div>
          )
        })}
      </nav>

      <div className="border-t border-ink-100 px-4 py-3.5">
        <div className="mb-2 flex items-center justify-between text-[11px] text-ink-400">
          <span>자동 저장</span>
          <span className="font-medium text-ink-500">{lastSaved || '—'}</span>
        </div>
        <button
          onClick={() => {
            if (window.confirm('초기 더미 데이터로 되돌립니다. 지금까지 입력한 내용은 사라집니다.\n계속할까요?')) reset()
          }}
          className="flex w-full items-center justify-center gap-1.5 rounded-xl border border-ink-200 bg-white py-2 text-[12.5px] font-semibold text-ink-600 transition hover:border-ink-300 hover:bg-ink-50"
        >
          <Icon name="reset" size={14} /> 초기 더미로 리셋
        </button>
      </div>
    </div>
  )

  return (
    <div className="min-h-screen bg-ink-50">
      {/* 데스크톱 사이드바 */}
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-[264px] border-r border-ink-200/70 bg-white/80 backdrop-blur lg:block">
        {nav}
      </aside>

      {/* 모바일 드로어 */}
      {drawer && (
        <div className="fixed inset-0 z-40 lg:hidden">
          <div className="absolute inset-0 bg-ink-900/30" onClick={() => setDrawer(false)} />
          <div className="absolute inset-y-0 left-0 w-[290px] bg-white shadow-lift">{nav}</div>
        </div>
      )}

      <div className="lg:pl-[264px]">
        <header className="sticky top-0 z-20 border-b border-ink-200/70 bg-ink-50/85 backdrop-blur">
          <div className="flex items-center gap-3 px-4 py-3 sm:px-7 sm:py-4">
            <button
              onClick={() => setDrawer(true)}
              className="rounded-xl border border-ink-200 bg-white p-2 text-ink-600 lg:hidden"
              aria-label="메뉴 열기"
            >
              <Icon name="menu" size={18} />
            </button>
            <div className="min-w-0 flex-1">
              <h1 className="truncate text-[17px] font-bold tracking-tight text-ink-900 sm:text-[19px]">{current.label}</h1>
              <p className="hidden text-[12px] text-ink-400 sm:block">
                {fmtKR(todayISO())} ({fmtKRWeekday(todayISO())}) · {current.desc}
              </p>
            </div>

            <div className="hidden items-center gap-2 md:flex">
              <button
                onClick={() => go('dashboard')}
                className="flex items-center gap-1.5 rounded-xl border border-ink-200 bg-white px-3 py-1.5 text-[12.5px] font-semibold text-ink-600 hover:border-ink-300"
              >
                <Icon name="clock" size={14} className="text-ink-400" />
                남은 건 <span className="text-danger-600">{alerts.length}</span>
              </button>
            </div>

            <div className="relative">
              <button
                onClick={() => setRoleMenu((v) => !v)}
                className="flex items-center gap-2 rounded-xl border border-ink-200 bg-white px-2.5 py-1.5 text-[12.5px] font-semibold text-ink-700 hover:border-ink-300"
              >
                <span className="flex h-6 w-6 items-center justify-center rounded-full bg-brand-600 text-[10.5px] text-white">
                  {role.slice(0, 1)}
                </span>
                <span className="hidden sm:inline">{role}</span>
                <Icon name="chevron" size={13} className="rotate-90 text-ink-400" />
              </button>
              {roleMenu && (
                <>
                  <div className="fixed inset-0 z-10" onClick={() => setRoleMenu(false)} />
                  <div className="absolute right-0 z-20 mt-2 w-[268px] animate-in rounded-2xl border border-ink-200 bg-white p-2 shadow-lift">
                    <p className="px-2.5 pb-1.5 pt-1 text-[11px] font-bold uppercase tracking-wide text-ink-400">
                      로그인 역할 체험
                    </p>
                    {ROLES.map((r) => (
                      <button
                        key={r}
                        onClick={() => {
                          setRole(r)
                          setRoleMenu(false)
                        }}
                        className={cx(
                          'flex w-full items-start gap-2 rounded-xl px-2.5 py-2 text-left transition',
                          role === r ? 'bg-brand-50' : 'hover:bg-ink-50',
                        )}
                      >
                        <span className={cx('mt-1 h-1.5 w-1.5 shrink-0 rounded-full', role === r ? 'bg-brand-500' : 'bg-ink-300')} />
                        <span>
                          <span className="block text-[13px] font-semibold text-ink-800">{r}</span>
                          <span className="block text-[11px] text-ink-400">{ROLE_DESC[r]}</span>
                        </span>
                      </button>
                    ))}
                    <p className="mt-1 border-t border-ink-100 px-2.5 py-2 text-[11px] leading-relaxed text-ink-400">
                      권한이 없는 메뉴는 목록에서 흐려집니다. 실제 도입 시에는 로그인 계정에 직책이 붙습니다.
                    </p>
                  </div>
                </>
              )}
            </div>
          </div>
        </header>

        <main className="mx-auto max-w-[1400px] px-4 pb-24 pt-5 sm:px-7 sm:pt-6">
          <ScreenBody screen={screen} />
        </main>
      </div>

      {flash && (
        <div className="fixed bottom-6 left-1/2 z-50 -translate-x-1/2 animate-in rounded-full bg-ink-900 px-4 py-2 text-[12.5px] font-semibold text-white shadow-lift">
          {flash}
        </div>
      )}
    </div>
  )
}

function ScreenBody({ screen }: { screen: ScreenKey }) {
  let body: ReactNode
  switch (screen) {
    case 'dashboard':
      body = <Dashboard />
      break
    case 'residents':
      body = <Residents />
      break
    case 'records':
      body = <Records />
      break
    case 'staff':
      body = <StaffPage />
      break
    case 'documents':
      body = <Documents />
      break
    case 'reports':
      body = <Reports />
      break
    default:
      body = <Settings />
  }
  return <div className="animate-in">{body}</div>
}
