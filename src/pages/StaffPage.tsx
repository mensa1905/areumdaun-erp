import { useMemo, useState } from 'react'
import { useStore } from '../lib/store'
import { addDays, daysBetween, fmtKR, monthDays, monthKey, pad, todayISO, weekDates, weekStart } from '../lib/date'
import { Card, Chip, Field, Modal, SectionHead, Segmented, StatCard, cx } from '../components/ui'
import { Icon } from '../components/icons'
import type { Role } from '../lib/types'

const SHIFTS = ['데이', '이브닝', '나이트', '당직', '오프', '휴무']
const SHIFT_STYLE: Record<string, string> = {
  데이: 'bg-brand-50 text-brand-700 border-brand-200',
  이브닝: 'bg-accent-50 text-accent-700 border-accent-200',
  나이트: 'bg-ink-800 text-white border-ink-800',
  당직: 'bg-warn-50 text-warn-700 border-warn-200',
  오프: 'bg-white text-ink-400 border-ink-200',
  휴무: 'bg-ink-100 text-ink-400 border-ink-200',
}

const PERMISSION: { menu: string; roles: Record<Role, string> }[] = [
  { menu: '오늘의 대시보드', roles: { 시설장: '조회·승인·관리', 사무국장: '조회', 사회복지사: '조회', 간호조무사: '조회', 요양보호사: '조회' } },
  { menu: '어르신 관리', roles: { 시설장: '조회·승인·서명', 사무국장: '조회·작성·수정', 사회복지사: '조회·작성·수정', 간호조무사: '조회·작성·수정(건강)', 요양보호사: '조회(담당)' } },
  { menu: '급여제공 일지', roles: { 시설장: '조회·승인', 사무국장: '조회', 사회복지사: '조회·작성(프로그램)', 간호조무사: '조회·작성·서명', 요양보호사: '조회·작성·서명(담당)' } },
  { menu: '기관·행정·3단공문', roles: { 시설장: '조회·승인·출력', 사무국장: '조회·작성·서명·출력', 사회복지사: '조회(일부 작성)', 간호조무사: '조회(감염·건강)', 요양보호사: '조회(본인)' } },
  { menu: '40지표 평가센터', roles: { 시설장: '조회·승인·출력·관리', 사무국장: '조회·출력', 사회복지사: '조회', 간호조무사: '조회', 요양보호사: '—' } },
  { menu: '설정·권한관리', roles: { 시설장: '조회·수정·관리', 사무국장: '조회(직원 정보)', 사회복지사: '—', 간호조무사: '—', 요양보호사: '—' } },
]

export default function StaffPage() {
  const { state, update, setFlash, role, setRole } = useStore()
  const [ws, setWs] = useState(() => weekStart(todayISO()))
  const [patternOpen, setPatternOpen] = useState(false)
  const mk = monthKey(todayISO())
  const dates = weekDates(ws)

  const tenure = (start: string) => {
    const years = Math.floor(daysBetween(start, todayISO()) / 365)
    return `${years}년`
  }

  const monthlyDutyCount = (staffId: string) => {
    const days = Object.values(state.duty[mk]?.[staffId] || {})
    return {
      work: days.filter((d) => d === '데이' || d === '이브닝' || d === '나이트').length,
      night: days.filter((d) => d === '당직').length,
    }
  }

  const cycleShift = (staffId: string, date: string) => {
    const key = monthKey(date)
    const day = pad(Number(date.slice(8, 10)))
    update((d) => {
      d.duty[key] = d.duty[key] || {}
      d.duty[key][staffId] = d.duty[key][staffId] || {}
      const cur = d.duty[key][staffId][day] || '오프'
      const idx = SHIFTS.indexOf(cur)
      d.duty[key][staffId][day] = SHIFTS[(idx + 1) % SHIFTS.length]
    })
  }

  const monthStats = useMemo(() => {
    const days = monthDays(mk)
    let work = 0
    let night = 0
    state.staff.forEach((s) => {
      const row = state.duty[mk]?.[s.id] || {}
      for (let d = 1; d <= days; d++) {
        const v = row[pad(d)]
        if (v === '데이' || v === '이브닝' || v === '나이트') work += 1
        if (v === '나이트' || v === '당직') night += 1
      }
    })
    return { work, night }
  }, [state.duty, state.staff, mk])

  return (
    <div className="space-y-5">
      <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
        <StatCard label="재직 직원" value={state.staff.length} unit="명" hint="5개 직책 · 겸임 허용" tone="brand" />
        <StatCard label="이번 달 근무" value={(monthStats.work / state.staff.length).toFixed(1)} unit="일/인" hint={`데이·이브닝·나이트 합계 ${monthStats.work}일`} tone="accent" />
        <StatCard label="나이트·당직" value={monthStats.night} unit="건" hint="야간 순회 기록(지표 16)과 연결" tone="warn" />
        <StatCard label="장기근속 2년 이상" value={state.staff.filter((s) => daysBetween(s.startDate, todayISO()) >= 730).length} unit="명" hint="지표 38 자동 산출" tone="brand" />
      </div>

      <Card className="card-pad">
        <SectionHead
          title="직원 명부"
          sub="직책을 누르면 그 직책으로 로그인한 화면을 체험할 수 있습니다(권한에 따라 메뉴가 숨겨집니다)."
          right={<Chip tone="neutral">로그인 역할: {role}</Chip>}
        />
        <div className="mt-4 grid gap-2.5 sm:grid-cols-2 xl:grid-cols-4">
          {state.staff.map((s) => {
            const c = monthlyDutyCount(s.id)
            return (
              <div key={s.id} className="rounded-2xl border border-ink-200/80 p-4 transition hover:shadow-card">
                <div className="flex items-start justify-between">
                  <div className="flex items-center gap-2.5">
                    <span className="flex h-9 w-9 items-center justify-center rounded-full bg-brand-50 text-[13px] font-bold text-brand-700">
                      {s.name.slice(0, 1)}
                    </span>
                    <div>
                      <p className="text-[13.5px] font-bold text-ink-900">{s.name}</p>
                      <p className="text-[11px] text-ink-400">{s.id} · 입사 {fmtKR(s.startDate)}</p>
                    </div>
                  </div>
                  <Chip tone={s.role === '시설장' ? 'brand' : s.role === '요양보호사' ? 'neutral' : 'accent'}>{s.role}</Chip>
                </div>
                <div className="mt-2.5 flex flex-wrap gap-1">
                  <Chip>{s.license}</Chip>
                  <Chip>근속 {tenure(s.startDate)}</Chip>
                </div>
                <div className="mt-2.5 flex items-center justify-between text-[11px] text-ink-400">
                  <span>이번 달 근무 {c.work}일 · 당직 {c.night}회</span>
                </div>
                <button className="btn-ghost btn-xs mt-2.5 w-full" onClick={() => { setRole(s.role); setFlash(`${s.name}(${s.role}) 계정으로 화면을 전환했습니다.`); }}>
                  이 직책으로 보기
                </button>
              </div>
            )
          })}
        </div>
      </Card>

      <Card className="card-pad">
        <SectionHead
          title="주간 근무일정표"
          sub="칸을 누르면 데이 → 이브닝 → 나이트 → 당직 → 오프 → 휴무 순서로 바뀝니다. 격일당직(퐁당당)은 아래 일괄 등록으로 한 번에 깔 수 있습니다."
          right={
            <div className="flex items-center gap-2">
              <button className="btn-ghost btn-xs" onClick={() => setWs(weekStart(addDays(ws, -7)))}>← 이전 주</button>
              <span className="rounded-lg bg-ink-100 px-2.5 py-1 text-[12px] font-bold text-ink-700">
                {fmtKR(dates[0])} ~ {fmtKR(dates[6])}
              </span>
              <button className="btn-ghost btn-xs" onClick={() => setWs(weekStart(addDays(ws, 7)))}>다음 주 →</button>
              <button className="btn-primary btn-xs" onClick={() => setPatternOpen(true)}>
                <Icon name="calendar" size={13} /> 당직 패턴 일괄 등록
              </button>
            </div>
          }
        />
        <div className="mt-4 scroll-x">
          <table className="w-full min-w-[820px] border-separate border-spacing-y-1.5">
            <thead>
              <tr>
                <th className="th sticky left-0 bg-white">직원</th>
                {dates.map((d) => (
                  <th key={d} className={cx('th text-center', d === todayISO() && 'text-brand-700')}>
                    <span className="block">{['월', '화', '수', '목', '금', '토', '일'][(new Date(d).getDay() + 6) % 7]}</span>
                    <span className="block text-[10.5px] font-medium normal-case text-ink-400">{d.slice(5).replace('-', '/')}</span>
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {state.staff.map((s) => (
                <tr key={s.id}>
                  <td className="sticky left-0 rounded-l-xl border border-r-0 border-ink-200/70 bg-white px-3 py-2">
                    <p className="text-[13px] font-semibold text-ink-800">{s.name}</p>
                    <p className="text-[10.5px] text-ink-400">{s.role}</p>
                  </td>
                  {dates.map((d) => {
                    const key = monthKey(d)
                    const day = pad(Number(d.slice(8, 10)))
                    const v = state.duty[key]?.[s.id]?.[day] || '—'
                    return (
                      <td key={d} className={cx('border border-ink-200/70 bg-white p-1 text-center', d === todayISO() && 'bg-brand-50/30')}>
                        <button
                          onClick={() => cycleShift(s.id, d)}
                          className={cx(
                            'mx-auto w-full max-w-[74px] rounded-lg border py-1.5 text-[11.5px] font-semibold transition hover:opacity-80',
                            SHIFT_STYLE[v] || 'border-ink-200 text-ink-300',
                          )}
                        >
                          {v}
                        </button>
                      </td>
                    )
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>

      <Card className="card-pad">
        <SectionHead title="직책별 권한" sub="'볼 수 있는가'보다 '누구 이름으로 확정되는가'가 중요합니다. 서명·승인은 직책으로 통제됩니다." />
        <div className="mt-4 scroll-x">
          <table className="w-full min-w-[780px] text-left">
            <thead>
              <tr className="border-b border-ink-200">
                <th className="th">대메뉴</th>
                {(['시설장', '사무국장', '사회복지사', '간호조무사', '요양보호사'] as Role[]).map((r) => (
                  <th key={r} className={cx('th text-center', r === role && 'text-brand-700')}>{r}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {PERMISSION.map((p) => (
                <tr key={p.menu} className="border-b border-ink-100 last:border-0">
                  <td className="td font-semibold text-ink-800">{p.menu}</td>
                  {(['시설장', '사무국장', '사회복지사', '간호조무사', '요양보호사'] as Role[]).map((r) => (
                    <td key={r} className={cx('td text-center text-[12px]', p.roles[r] === '—' ? 'text-ink-300' : 'text-ink-600', r === role && 'bg-brand-50/40')}>
                      {p.roles[r]}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>

      <PatternModal open={patternOpen} onClose={() => setPatternOpen(false)} />
    </div>
  )
}

function PatternModal({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { state, update, setFlash } = useStore()
  const [pattern, setPattern] = useState<'격일당직' | '2교대' | '평일데이'>('격일당직')
  const [start, setStart] = useState(todayISO())
  const [selected, setSelected] = useState<string[]>(state.staff.filter((s) => s.shift === '나이트').map((s) => s.id))
  const [preview, setPreview] = useState<Record<string, string[]> | null>(null)

  const build = (): Record<string, string[]> => {
    const out: Record<string, string[]> = {}
    selected.forEach((sid, idx) => {
      out[sid] = []
      for (let i = 0; i < 14; i++) {
        const dayIndex = daysBetween(start, addDays(start, i))
        let v = '오프'
        if (pattern === '격일당직') {
          v = (dayIndex + idx) % 2 === 0 ? '나이트' : '오프'
        } else if (pattern === '2교대') {
          v = (dayIndex + idx) % 2 === 0 ? '데이' : '나이트'
        } else {
          const wd = new Date(addDays(start, i)).getDay()
          v = wd >= 1 && wd <= 5 ? '데이' : '당직'
        }
        out[sid].push(v)
      }
    })
    return out
  }

  const apply = () => {
    if (selected.length === 0) {
      setFlash('대상 직원을 먼저 선택해 주세요.')
      return
    }
    const generated = preview || build()
    update((d) => {
      selected.forEach((sid) => {
        generated[sid].forEach((v, i) => {
          const date = addDays(start, i)
          const key = monthKey(date)
          d.duty[key] = d.duty[key] || {}
          d.duty[key][sid] = d.duty[key][sid] || {}
          d.duty[key][sid][pad(Number(date.slice(8, 10)))] = v
        })
      })
    })
    setFlash(`${selected.length}명 × 14일 당직 패턴을 일괄 등록했습니다.`)
    setPreview(null)
    onClose()
  }

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="당직 패턴 일괄 등록 (퐁당당)"
      sub="격일당직·2교대·평일 데이 패턴을 골라 14일치를 한 번에 깔아 봅니다. 미리보기를 확인하고 적용하세요."
      footer={
        <div className="flex justify-between">
          <button className="btn-ghost" onClick={onClose}>취소</button>
          <div className="flex gap-2">
            <button className="btn-ghost" onClick={() => setPreview(build())}>미리보기</button>
            <button className="btn-primary" onClick={apply}>일괄 적용</button>
          </div>
        </div>
      }
    >
      <div className="grid gap-3 sm:grid-cols-2">
        <Field label="패턴">
          <Segmented
            value={pattern}
            onChange={(v) => { setPattern(v); setPreview(null) }}
            options={[
              { value: '격일당직', label: '격일 당직' },
              { value: '2교대', label: '데이·나이트 2교대' },
              { value: '평일데이', label: '평일 데이+주말 당직' },
            ]}
          />
        </Field>
        <Field label="시작일">
          <input type="date" className="field" value={start} onChange={(e) => { setStart(e.target.value); setPreview(null) }} />
        </Field>
      </div>

      <div className="mt-4">
        <p className="label">대상 직원</p>
        <div className="flex flex-wrap gap-1.5">
          {state.staff.map((s) => {
            const on = selected.includes(s.id)
            return (
              <button
                key={s.id}
                onClick={() => { setSelected(on ? selected.filter((x) => x !== s.id) : [...selected, s.id]); setPreview(null) }}
                className={cx(
                  'rounded-full border px-3 py-1.5 text-[12px] font-semibold transition',
                  on ? 'border-brand-300 bg-brand-500 text-white' : 'border-ink-200 bg-white text-ink-600',
                )}
              >
                {s.name} · {s.role}
              </button>
            )
          })}
        </div>
      </div>

      {preview && (
        <div className="mt-4 overflow-x-auto rounded-xl border border-ink-200">
          <table className="w-full min-w-[600px] text-left text-[11.5px]">
            <thead className="bg-ink-50">
              <tr>
                <th className="th">직원</th>
                {Array.from({ length: 14 }, (_, i) => (
                  <th key={i} className="th px-1 text-center">{addDays(start, i).slice(5).replace('-', '/')}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {selected.map((sid) => (
                <tr key={sid} className="border-t border-ink-100">
                  <td className="td whitespace-nowrap font-semibold">{state.staff.find((s) => s.id === sid)?.name}</td>
                  {(preview[sid] || []).map((v, i) => (
                    <td key={i} className="px-1 py-1 text-center">
                      <span className={cx('inline-block rounded px-1.5 py-0.5 text-[10.5px] font-semibold', SHIFT_STYLE[v])}>{v}</span>
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <p className="mt-3 text-[11.5px] leading-relaxed text-ink-400">
        · 적용하면 기존 해당 기간의 근무가 덮어써집니다. 미리보기로 먼저 확인하세요.
      </p>
    </Modal>
  )
}
