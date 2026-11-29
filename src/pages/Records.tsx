import { useEffect, useMemo, useRef, useState } from 'react'
import { useStore } from '../lib/store'
import { addDays, fmtKR, fmtKRWeekday, pad, todayISO, weekDates, weekStart } from '../lib/date'
import { AiAssist, Card, Chip, Empty, Field, Segmented, SectionHead, TextArea, cx } from '../components/ui'
import { Icon } from '../components/icons'
import type { CellMark } from '../lib/types'

const SUBTABS = [
  { key: 'weekly', code: '2-1', label: '요양급여 주간 매트릭스' },
  { key: 'nursing', code: '3-1', label: '간호일지 · 도뇨 · L-tube' },
  { key: 'therapy', code: '4-1', label: '물리(작업)치료' },
  { key: 'program', code: '5-1', label: '프로그램 일지' },
]

export default function Records() {
  const [tab, setTab] = useState('weekly')
  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex gap-1 overflow-x-auto rounded-2xl bg-ink-100/70 p-1">
          {SUBTABS.map((t) => (
            <button key={t.key} onClick={() => setTab(t.key)} className={cx('tab shrink-0', tab === t.key && 'tab-active')}>
              <span className="mr-1.5 text-[11px] font-bold text-brand-600">{t.code}</span>
              {t.label}
            </button>
          ))}
        </div>
        <div className="flex items-center gap-1.5 rounded-xl border border-brand-200 bg-brand-50 px-3 py-1.5 text-[11.5px] font-semibold text-brand-700">
          <Icon name="check" size={13} /> 선행 잠금 없음 — 어떤 기록이든 바로 작성됩니다
        </div>
      </div>

      {tab === 'weekly' && <Weekly />}
      {tab === 'nursing' && <Nursing />}
      {tab === 'therapy' && <Therapy />}
      {tab === 'program' && <Program />}
    </div>
  )
}

/* ───────── 자동 임시저장 ───────── */
function useDraft<T>(key: string, initial: T) {
  const [value, setValue] = useState<T>(() => {
    try {
      const raw = localStorage.getItem(`draft:${key}`)
      if (raw) return { ...initial, ...JSON.parse(raw) }
    } catch {
      /* 무시 */
    }
    return initial
  })
  const [savedAt, setSavedAt] = useState('')
  const timer = useRef<number | null>(null)

  useEffect(() => {
    if (timer.current) window.clearTimeout(timer.current)
    timer.current = window.setTimeout(() => {
      try {
        localStorage.setItem(`draft:${key}`, JSON.stringify(value))
        const d = new Date()
        setSavedAt(`${pad(d.getHours())}:${pad(d.getMinutes())}:${pad(d.getSeconds())}`)
      } catch {
        /* 무시 */
      }
    }, 700)
    return () => {
      if (timer.current) window.clearTimeout(timer.current)
    }
  }, [key, value])

  return [value, setValue, savedAt] as const
}

function DraftBadge({ savedAt }: { savedAt: string }) {
  return (
    <span className="inline-flex items-center gap-1 text-[11px] font-medium text-ink-400">
      <Icon name="clock" size={12} />
      {savedAt ? `자동 임시저장 ${savedAt}` : '입력하면 자동 임시저장'}
    </span>
  )
}

/* ───────── 2-1 주간 매트릭스 ───────── */
const MARKS: CellMark[] = ['', '○', '●', '✓']
const MARK_STYLE: Record<string, string> = {
  '': 'text-ink-300',
  '○': 'text-accent-600',
  '●': 'text-brand-600',
  '✓': 'text-ink-800',
}

function Weekly() {
  const { state, update, setFlash } = useStore()
  const [ws, setWs] = useState(() => weekStart(todayISO()))
  const dates = weekDates(ws)
  const rec = state.weekly[ws] || {}
  const today = todayISO()

  const filledCount = useMemo(() => {
    let n = 0
    state.residents.forEach((r) => {
      const arr = rec[r.id] || []
      n += arr.filter((x) => x).length
    })
    return n
  }, [state.residents, rec])

  const cycle = (rid: string, dayIndex: number) => {
    update((d) => {
      d.weekly[ws] = d.weekly[ws] || {}
      const cur = d.weekly[ws][rid] || ['', '', '', '', '', '', '']
      const idx = MARKS.indexOf((cur[dayIndex] || '') as CellMark)
      cur[dayIndex] = MARKS[(idx + 1) % MARKS.length]
      d.weekly[ws][rid] = cur
    })
  }

  const copyPreviousDay = (targetIndex: number) => {
    const prev = dates[targetIndex - 1]
    if (!prev) {
      setFlash('복사할 전일 자료가 없습니다.')
      return
    }
    update((d) => {
      d.weekly[ws] = d.weekly[ws] || {}
      let copied = 0
      state.residents.forEach((r) => {
        const cur = d.weekly[ws][r.id] || ['', '', '', '', '', '', '']
        const prevWeekKey = weekStart(prev)
        const prevArr = d.weekly[prevWeekKey]?.[r.id] || []
        const prevMark = prevArr[(new Date(prev).getDay() + 6) % 7]
        if (!cur[targetIndex] && prevMark) {
          cur[targetIndex] = prevMark
          copied += 1
        }
        d.weekly[ws][r.id] = cur
      })
      d.settings.lastSaved = todayISO()
      if (copied === 0) d.settings.seededAt = d.settings.seededAt
    })
    setFlash(`${fmtKR(prev)} 자료를 ${fmtKR(dates[targetIndex])} 칸에 복사했습니다. (빈 칸만 채움)`)
  }

  return (
    <div className="space-y-4">
      <Card className="card-pad">
        <SectionHead
          title="요양급여 제공 주간 매트릭스"
          sub="칸을 누를 때마다 ○ → ● → ✓ → 빈칸으로 바뀝니다. 담당자는 어르신 배정에서 자동으로 채워집니다."
          right={
            <div className="flex items-center gap-2">
              <button className="btn-ghost btn-xs" onClick={() => setWs(weekStart(addDays(ws, -7)))}>← 이전 주</button>
              <span className="rounded-lg bg-ink-100 px-2.5 py-1 text-[12px] font-bold text-ink-700">
                {fmtKR(dates[0])} ~ {fmtKR(dates[6])}
              </span>
              <button className="btn-ghost btn-xs" onClick={() => setWs(weekStart(addDays(ws, 7)))}>다음 주 →</button>
              {ws !== weekStart(todayISO()) && (
                <button className="btn-soft btn-xs" onClick={() => setWs(weekStart(todayISO()))}>이번 주</button>
              )}
            </div>
          }
        />

        <div className="mt-3 flex flex-wrap items-center gap-3 text-[11.5px] text-ink-500">
          <span className="flex items-center gap-1.5"><b className="text-accent-600">○</b> 부분 제공</span>
          <span className="flex items-center gap-1.5"><b className="text-brand-600">●</b> 전부 제공</span>
          <span className="flex items-center gap-1.5"><b className="text-ink-800">✓</b> 거부·불가</span>
          <span className="ml-auto">이번 주 입력 {filledCount}건 / {state.residents.length * 7}칸</span>
        </div>

        <div className="mt-4 scroll-x">
          <p className="mb-2 text-[11.5px] text-ink-400 sm:hidden">→ 표를 옆으로 넘기면 나머지 요일을 볼 수 있습니다.</p>
          <table className="w-full min-w-[680px] border-separate border-spacing-y-1.5">
            <thead>
              <tr>
                <th className="th sticky left-0 bg-white">어르신 / 담당</th>
                {dates.map((d) => (
                  <th key={d} className={cx('th text-center', d === today && 'text-brand-700')}>
                    <span className="block">{fmtKRWeekday(d)}</span>
                    <span className={cx('block text-[10.5px] font-medium normal-case', d === today ? 'text-brand-600' : 'text-ink-400')}>
                      {d.slice(5).replace('-', '/')}
                    </span>
                  </th>
                ))}
                <th className="th text-center">
                  <button className="text-[11px] font-bold text-brand-600 hover:underline" onClick={() => copyPreviousDay((new Date().getDay() + 6) % 7)}>
                    오늘로 복사
                  </button>
                </th>
              </tr>
            </thead>
            <tbody>
              {state.residents.map((r) => {
                const arr = rec[r.id] || ['', '', '', '', '', '', '']
                return (
                  <tr key={r.id}>
                    <td className="sticky left-0 rounded-l-xl border border-r-0 border-ink-200/70 bg-white px-3 py-2">
                      <p className="text-[13px] font-semibold text-ink-800">
                        {r.id} {r.name}
                      </p>
                      <p className="hidden text-[10.5px] text-ink-400 sm:block">{r.staffIds.map((id) => state.staff.find((s) => s.id === id)?.name).join(', ') || '미배정'}</p>
                    </td>
                    {dates.map((d, i) => (
                      <td key={d} className={cx('border border-ink-200/70 bg-white p-1 text-center', d === today && 'bg-brand-50/40')}>
                        <button
                          onClick={() => cycle(r.id, i)}
                          className={cx(
                            'mx-auto flex h-9 w-full max-w-[68px] items-center justify-center rounded-lg border border-ink-200 bg-white text-[15px] font-bold transition hover:border-brand-300 hover:bg-brand-50',
                            MARK_STYLE[arr[i] || ''],
                          )}
                          title="누르면 ○ → ● → ✓ 순서로 바뀝니다"
                        >
                          {arr[i] || '·'}
                        </button>
                      </td>
                    ))}
                    <td className="rounded-r-xl border border-l-0 border-ink-200/70 bg-white px-2 py-2 text-center">
                      <span className="text-[11.5px] font-semibold text-ink-500">{arr.filter((x) => x).length}/7</span>
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>

        <div className="mt-4 flex flex-wrap items-center justify-between gap-2 rounded-xl bg-ink-50 px-4 py-3 text-[12px] text-ink-500">
          <span>· 입력은 즉시 저장되며 새로고침해도 유지됩니다.</span>
          <div className="flex gap-2">
            <button className="btn-ghost btn-xs" onClick={() => copyPreviousDay((new Date().getDay() + 6) % 7)}>
              전일자료 복사
            </button>
            <button
              className="btn-ghost btn-xs"
              onClick={() =>
                update((d) => {
                  d.weekly[ws] = {}
                  state.residents.forEach((r) => {
                    d.weekly[ws][r.id] = ['', '', '', '', '', '', '']
                  })
                })
              }
            >
              이번 주 비우기
            </button>
          </div>
        </div>
      </Card>
    </div>
  )
}

/* ───────── 3-1 간호일지 ───────── */
function Nursing() {
  const { state, update, setFlash } = useStore()
  const [form, setForm, savedAt] = useDraft('nursing', {
    date: todayISO(),
    residentId: '어1',
    kind: '유치도뇨관' as '일반' | '유치도뇨관' | 'L-tube',
    bp: '',
    temp: '',
    pulse: '',
    observation: '',
    care: '',
  })
  const [checks, setChecks] = useState<string[]>([])

  const resident = state.residents.find((r) => r.id === form.residentId)
  const tubeOptions = useMemo(() => {
    if (form.kind === '유치도뇨관') return ['소변 색·혼탁 확인', '삽입부위 발적 없음', '도뇨관 고정 상태 양호', '배액 주머니 위치 확인', '수분 섭취 권장']
    if (form.kind === 'L-tube') return ['잔류량 확인 후 투여', '경관 고정 테이프 상태 양호', '투여 후 30분 상체 거상', '비강 점막 상태 확인', '구강 간호 실시']
    return ['활력징후 측정', '통증 부위 확인', '투약 후 반응 관찰', '피부 상태 확인']
  }, [form.kind])

  const save = () => {
    if (!form.observation.trim()) {
      setFlash('관찰 내용을 먼저 적어 주세요.')
      return
    }
    update((d) => {
      d.nursing.unshift({
        id: `n-${Date.now()}`,
        date: form.date,
        residentId: form.residentId,
        kind: form.kind,
        bp: form.bp,
        temp: form.temp,
        pulse: form.pulse,
        observation: form.observation,
        care: form.care,
        staffId: '직4',
        savedAt: `${form.date} ${savedAt || '00:00'}`,
      })
    })
    setForm({ ...form, observation: '', care: '', bp: '', temp: '', pulse: '' })
    setChecks([])
    setFlash('간호일지를 저장했습니다. 특이사항은 인수인계에 함께 표시됩니다.')
  }

  return (
    <div className="grid gap-4 lg:grid-cols-[1.15fr_1fr]">
      <Card className="card-pad">
        <SectionHead title="간호일지 작성" sub="유치도뇨관·L-tube(비위관) 관리 항목이 구분되어 있고, 특이사항은 글자 수 제한 없이 기록됩니다." right={<DraftBadge savedAt={savedAt} />} />
        <div className="mt-4 grid gap-3 sm:grid-cols-2">
          <Field label="일자">
            <input type="date" className="field" value={form.date} onChange={(e) => setForm({ ...form, date: e.target.value })} />
          </Field>
          <Field label="대상자">
            <select className="field" value={form.residentId} onChange={(e) => setForm({ ...form, residentId: e.target.value })}>
              {state.residents.map((r) => (
                <option key={r.id} value={r.id}>
                  {r.id} {r.name} ({r.grade})
                </option>
              ))}
            </select>
          </Field>
          <div className="sm:col-span-2">
            <span className="label">기록 구분</span>
            <Segmented
              value={form.kind}
              onChange={(v) => {
                setForm({ ...form, kind: v })
                setChecks([])
              }}
              options={[
                { value: '일반', label: '일반 간호' },
                { value: '유치도뇨관', label: '유치도뇨관' },
                { value: 'L-tube', label: 'L-tube' },
              ]}
            />
            {resident && resident.tubes.length > 0 && (
              <p className="mt-1.5 text-[11.5px] text-ink-400">
                {resident.name} 님의 등록된 관리: {resident.tubes.join(', ')}
              </p>
            )}
          </div>
          <Field label="혈압">
            <input className="field" placeholder="120/80" value={form.bp} onChange={(e) => setForm({ ...form, bp: e.target.value })} />
          </Field>
          <div className="grid grid-cols-2 gap-3">
            <Field label="체온">
              <input className="field" placeholder="36.5" value={form.temp} onChange={(e) => setForm({ ...form, temp: e.target.value })} />
            </Field>
            <Field label="맥박">
              <input className="field" placeholder="72" value={form.pulse} onChange={(e) => setForm({ ...form, pulse: e.target.value })} />
            </Field>
          </div>
        </div>

        <div className="mt-4">
          <p className="label">관리 체크</p>
          <div className="flex flex-wrap gap-1.5">
            {tubeOptions.map((o) => {
              const on = checks.includes(o)
              return (
                <button
                  key={o}
                  onClick={() => setChecks(on ? checks.filter((x) => x !== o) : [...checks, o])}
                  className={cx(
                    'rounded-full border px-3 py-1.5 text-[12px] font-semibold transition',
                    on ? 'border-brand-300 bg-brand-500 text-white' : 'border-ink-200 bg-white text-ink-600 hover:border-ink-300',
                  )}
                >
                  {on ? '✓ ' : ''}
                  {o}
                </button>
              )
            })}
          </div>
        </div>

        <div className="mt-4">
          <Field label="관찰 내용">
            <TextArea rows={3} value={form.observation} onChange={(v) => setForm({ ...form, observation: v })} placeholder="예: 소변 색 진함, 삽입부위 발적 없음, 오후 어지럼 호소" />
          </Field>
          <AiAssist
            getText={() => form.observation}
            apply={(t) => setForm({ ...form, observation: t })}
            ctx={{ resident: resident?.name, kind: form.kind }}
            checks={checks.length ? checks : tubeOptions.slice(0, 3)}
          />
        </div>

        <div className="mt-4">
          <Field label="제공·조치 내용">
            <TextArea rows={3} value={form.care} onChange={(v) => setForm({ ...form, care: v })} placeholder="예: 도뇨관 주머니 배액, 생리식염수 세척, 수분 200mL 추가" />
          </Field>
          <AiAssist
            getText={() => form.care}
            apply={(t) => setForm({ ...form, care: t })}
            ctx={{ resident: resident?.name, kind: '간호 처치' }}
            checks={checks}
          />
        </div>

        <div className="mt-4 flex justify-end">
          <button className="btn-primary" onClick={save}>간호일지 저장</button>
        </div>
      </Card>

      <Card className="card-pad">
        <SectionHead title="최근 간호기록" sub={`${state.nursing.length}건`} />
        <div className="mt-3 space-y-2.5">
          {state.nursing.length === 0 && <Empty title="기록이 없습니다" />}
          {state.nursing.map((n) => {
            const r = state.residents.find((x) => x.id === n.residentId)
            const tone = n.kind === 'L-tube' ? 'danger' : n.kind === '유치도뇨관' ? 'warn' : 'neutral'
            return (
              <div key={n.id} className="rounded-2xl border border-ink-200/80 p-4">
                <div className="flex flex-wrap items-center gap-2">
                  <Chip tone={tone as 'danger' | 'warn' | 'neutral'}>{n.kind}</Chip>
                  <span className="text-[13px] font-semibold text-ink-800">{r?.id} {r?.name}</span>
                  <span className="text-[11.5px] text-ink-400">{fmtKR(n.date)} · {n.savedAt.slice(11)}</span>
                  <span className="ml-auto text-[11.5px] text-ink-400">{state.staff.find((s) => s.id === n.staffId)?.name}</span>
                </div>
                <div className="mt-2 flex flex-wrap gap-2 text-[11.5px] text-ink-500">
                  {n.bp && <span className="rounded-lg bg-ink-50 px-2 py-1">혈압 {n.bp}</span>}
                  {n.temp && <span className="rounded-lg bg-ink-50 px-2 py-1">체온 {n.temp}</span>}
                  {n.pulse && <span className="rounded-lg bg-ink-50 px-2 py-1">맥박 {n.pulse}</span>}
                </div>
                <p className="mt-2 text-[12.5px] leading-relaxed text-ink-600">{n.observation}</p>
                {n.care && <p className="mt-1 text-[12.5px] leading-relaxed text-ink-500">→ {n.care}</p>}
              </div>
            )
          })}
        </div>
      </Card>
    </div>
  )
}

/* ───────── 4-1 물리(작업)치료 ───────── */
function Therapy() {
  const { state, update, setFlash } = useStore()
  const [form, setForm, savedAt] = useDraft('therapy', {
    date: todayISO(),
    residentId: '어2',
    kind: '관절가동범위 운동',
    minutes: 30,
    memo: '',
  })
  const [done, setDone] = useState<string[]>([])

  const OPTIONS = ['어깨', '팔꿈치', '손목', '고관절', '무릎', '발목', '상지 근력', '하지 근력', '균형 훈련', '보행 훈련']

  const save = () => {
    update((d) => {
      d.therapy.unshift({
        id: `t-${Date.now()}`,
        date: form.date,
        residentId: form.residentId,
        kind: form.kind,
        minutes: Number(form.minutes) || 0,
        done,
        memo: form.memo,
        staffId: '직7',
      })
    })
    setForm({ ...form, memo: '' })
    setDone([])
    setFlash('물리(작업)치료 일지를 저장했습니다.')
  }

  const resident = state.residents.find((r) => r.id === form.residentId)

  return (
    <div className="grid gap-4 lg:grid-cols-[1.15fr_1fr]">
      <Card className="card-pad">
        <SectionHead title="물리(작업)치료 일지" sub="관절구축 예방(지표 32) 증빙과 연결됩니다. 부위별 수행 여부를 체크하세요." right={<DraftBadge savedAt={savedAt} />} />
        <div className="mt-4 grid gap-3 sm:grid-cols-2">
          <Field label="일자">
            <input type="date" className="field" value={form.date} onChange={(e) => setForm({ ...form, date: e.target.value })} />
          </Field>
          <Field label="대상자">
            <select className="field" value={form.residentId} onChange={(e) => setForm({ ...form, residentId: e.target.value })}>
              {state.residents.map((r) => (
                <option key={r.id} value={r.id}>{r.id} {r.name}</option>
              ))}
            </select>
          </Field>
          <Field label="치료 종류">
            <select className="field" value={form.kind} onChange={(e) => setForm({ ...form, kind: e.target.value })}>
              {['관절가동범위 운동', '근력 강화 운동', '균형·보행 훈련', '일상동작 훈련', '작업치료(인지·손 기능)'].map((k) => (
                <option key={k}>{k}</option>
              ))}
            </select>
          </Field>
          <Field label="실시 시간(분)">
            <input type="number" className="field" value={form.minutes} onChange={(e) => setForm({ ...form, minutes: Number(e.target.value) })} />
          </Field>
        </div>

        <div className="mt-4">
          <p className="label">수행 부위·항목</p>
          <div className="flex flex-wrap gap-1.5">
            {OPTIONS.map((o) => {
              const on = done.includes(o)
              return (
                <button
                  key={o}
                  onClick={() => setDone(on ? done.filter((x) => x !== o) : [...done, o])}
                  className={cx(
                    'rounded-full border px-3 py-1.5 text-[12px] font-semibold transition',
                    on ? 'border-brand-300 bg-brand-500 text-white' : 'border-ink-200 bg-white text-ink-600 hover:border-ink-300',
                  )}
                >
                  {o}
                </button>
              )
            })}
          </div>
        </div>

        <div className="mt-4">
          <Field label="특이사항">
            <TextArea rows={4} value={form.memo} onChange={(v) => setForm({ ...form, memo: v })} placeholder="예: 무릎 굴곡 시 통증 3점, 범위 줄여 10회 3세트" />
          </Field>
          <AiAssist
            getText={() => form.memo}
            apply={(t) => setForm({ ...form, memo: t })}
            ctx={{ resident: resident?.name, kind: form.kind }}
            checks={done.map((d) => `${d} 운동 실시`)}
          />
        </div>

        <div className="mt-4 flex justify-end">
          <button className="btn-primary" onClick={save}>치료 일지 저장</button>
        </div>
      </Card>

      <Card className="card-pad">
        <SectionHead title="최근 치료기록" sub={`${state.therapy.length}건`} />
        <div className="mt-3 space-y-2.5">
          {state.therapy.map((t) => {
            const r = state.residents.find((x) => x.id === t.residentId)
            return (
              <div key={t.id} className="rounded-2xl border border-ink-200/80 p-4">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-[13px] font-semibold text-ink-800">{r?.id} {r?.name}</span>
                  <Chip tone="accent">{t.kind}</Chip>
                  <span className="text-[11.5px] text-ink-400">{fmtKR(t.date)} · {t.minutes}분</span>
                </div>
                <div className="mt-2 flex flex-wrap gap-1">
                  {t.done.map((d) => (
                    <Chip key={d}>{d}</Chip>
                  ))}
                </div>
                {t.memo && <p className="mt-2 text-[12.5px] leading-relaxed text-ink-600">{t.memo}</p>}
              </div>
            )
          })}
        </div>
      </Card>
    </div>
  )
}

/* ───────── 5-1 프로그램 ───────── */
function Program() {
  const { state, update, setFlash } = useStore()
  const [form, setForm, savedAt] = useDraft('program', {
    date: todayISO(),
    title: '',
    category: '신체' as '신체' | '인지' | '여가',
    content: '',
    memo: '',
  })
  const [participants, setParticipants] = useState<string[]>([])

  const save = () => {
    if (!form.title.trim()) {
      setFlash('프로그램명을 먼저 적어 주세요.')
      return
    }
    update((d) => {
      d.program.unshift({
        id: `g-${Date.now()}`,
        date: form.date,
        title: form.title,
        category: form.category,
        participants,
        content: form.content,
        memo: form.memo,
        staffId: '직3',
      })
    })
    setForm({ ...form, title: '', content: '', memo: '' })
    setParticipants([])
    setFlash('프로그램 일지를 저장했습니다. 주간 실시 횟수가 지표에 바로 반영됩니다.')
  }

  const weekCount = useMemo(() => {
    const ws = weekStart(todayISO())
    return state.program.filter((p) => p.date >= ws).length
  }, [state.program])

  return (
    <div className="grid gap-4 lg:grid-cols-[1.15fr_1fr]">
      <Card className="card-pad">
        <SectionHead
          title="프로그램 일지"
          sub="신체 주 2회·인지 주 3회·여가 주 2회 기준(지표 29~31). 실시일지 하나로 세 지표가 함께 채워집니다."
          right={<DraftBadge savedAt={savedAt} />}
        />
        <div className="mt-4 grid gap-3 sm:grid-cols-2">
          <Field label="실시일">
            <input type="date" className="field" value={form.date} onChange={(e) => setForm({ ...form, date: e.target.value })} />
          </Field>
          <Field label="구분">
            <select className="field" value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value as '신체' | '인지' | '여가' })}>
              {['신체', '인지', '여가'].map((c) => (
                <option key={c}>{c}</option>
              ))}
            </select>
          </Field>
          <Field label="프로그램명" className="sm:col-span-2">
            <input className="field" value={form.title} placeholder="예: 실버 체조, 인지 자극(그림 맞추기)" onChange={(e) => setForm({ ...form, title: e.target.value })} />
          </Field>
        </div>

        <div className="mt-4">
          <p className="label">참여자 ({participants.length}명)</p>
          <div className="flex flex-wrap gap-1.5">
            {state.residents.map((r) => {
              const on = participants.includes(r.id)
              return (
                <button
                  key={r.id}
                  onClick={() => setParticipants(on ? participants.filter((x) => x !== r.id) : [...participants, r.id])}
                  className={cx(
                    'rounded-full border px-3 py-1.5 text-[12px] font-semibold transition',
                    on ? 'border-brand-300 bg-brand-500 text-white' : 'border-ink-200 bg-white text-ink-600 hover:border-ink-300',
                  )}
                >
                  {r.id} {r.name}
                </button>
              )
            })}
          </div>
        </div>

        <div className="mt-4">
          <Field label="실시 내용">
            <TextArea rows={3} value={form.content} onChange={(v) => setForm({ ...form, content: v })} placeholder="예: 의자에 앉아 상·하지 스트레칭, 공 전달 활동 30분" />
          </Field>
          <AiAssist
            getText={() => form.content}
            apply={(t) => setForm({ ...form, content: t })}
            ctx={{ resident: state.residents.find((r) => participants.includes(r.id))?.name, kind: `${form.category} 프로그램` }}
            checks={[`${form.category} 프로그램 실시`, '개인별 참여 기록', '참여자 반응 관찰']}
          />
        </div>

        <div className="mt-4">
          <Field label="특이사항·평가">
            <TextArea rows={3} value={form.memo} onChange={(v) => setForm({ ...form, memo: v })} placeholder="예: 무릎 통증으로 하지 동작 부분 참여, 끝까지 집중함" />
          </Field>
          <AiAssist
            getText={() => form.memo}
            apply={(t) => setForm({ ...form, memo: t })}
            ctx={{ kind: '프로그램 특이사항' }}
            checks={['참여도 양호', '집중도 향상', '통증으로 부분 참여']}
          />
        </div>

        <div className="mt-4 flex items-center justify-between">
          <span className="text-[11.5px] text-ink-400">이번 주 실시 {weekCount}건</span>
          <button className="btn-primary" onClick={save}>프로그램 일지 저장</button>
        </div>
      </Card>

      <Card className="card-pad">
        <SectionHead title="최근 프로그램" sub={`${state.program.length}건`} />
        <div className="mt-3 space-y-2.5">
          {state.program.map((p) => (
            <div key={p.id} className="rounded-2xl border border-ink-200/80 p-4">
              <div className="flex flex-wrap items-center gap-2">
                <Chip tone={p.category === '신체' ? 'brand' : p.category === '인지' ? 'accent' : 'warn'}>{p.category}</Chip>
                <span className="text-[13px] font-semibold text-ink-800">{p.title}</span>
                <span className="text-[11.5px] text-ink-400">{fmtKR(p.date)}</span>
              </div>
              <p className="mt-1.5 text-[12.5px] leading-relaxed text-ink-600">{p.content}</p>
              <div className="mt-2 flex flex-wrap gap-1">
                {p.participants.map((pid) => (
                  <Chip key={pid}>{pid}</Chip>
                ))}
              </div>
              {p.memo && <p className="mt-1.5 text-[12px] text-ink-400">{p.memo}</p>}
            </div>
          ))}
        </div>
      </Card>
    </div>
  )
}
