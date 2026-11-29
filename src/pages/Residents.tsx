import { useMemo, useState } from 'react'
import { useStore } from '../lib/store'
import { COGNITION_ITEMS, FALL_ITEMS, NEED_SECTIONS, PRESSURE_ITEMS, SERVICE_AREAS } from '../data/seed'
import {
  cognitionScore,
  fallLevel,
  fallScore,
  needsFilled,
  pressureLevel,
  pressureScore,
} from '../lib/compute'
import { fmtKR, todayISO } from '../lib/date'
import {
  AiAssist,
  Card,
  Chip,
  Empty,
  Field,
  Modal,
  ProgressBar,
  SectionHead,
  Segmented,
  TextArea,
  cx,
} from '../components/ui'
import { Icon } from '../components/icons'
import type { Resident, RiskItem } from '../lib/types'

const TABS = [
  { key: 'basic', label: '기본정보' },
  { key: 'needs', label: '욕구사정 11섹션' },
  { key: 'risk', label: '낙상·욕창·인지' },
  { key: 'plan', label: '급여제공계획' },
  { key: 'eval', label: '급여평가' },
  { key: 'counsel', label: '상담일지' },
]

export default function Residents() {
  const { state, update, residentId, setResidentId, residentTab, setResidentTab, setFlash } = useStore()
  const [q, setQ] = useState('')
  const [mobileDetail, setMobileDetail] = useState(false)

  const resident = state.residents.find((r) => r.id === residentId) ?? state.residents[0]
  const rec = state.records[resident.id]

  const list = useMemo(
    () =>
      state.residents.filter(
        (r) => r.name.includes(q) || r.id.includes(q) || r.room.includes(q) || r.grade.includes(q),
      ),
    [state.residents, q],
  )

  const filled = needsFilled(rec)

  return (
    <div className="grid gap-5 lg:grid-cols-[330px_1fr]">
      {/* 좌측 목록 */}
      <div className={cx('space-y-3 lg:sticky lg:top-[92px] lg:max-h-[calc(100vh-116px)] lg:overflow-y-auto lg:pb-2 lg:pr-1', mobileDetail && 'hidden lg:block')}>
        <Card className="p-3">
          <div className="relative">
            <Icon name="search" size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-ink-400" />
            <input
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder="이름·호실·등급으로 찾기"
              className="field pl-9"
            />
          </div>
          <div className="mt-2.5 flex items-center justify-between px-1 text-[11.5px] text-ink-400">
            <span>입소 {state.residents.length}명 · 정원 {state.settings.capacity}명</span>
            <span>미작성 {state.residents.filter((r) => needsFilled(state.records[r.id]) < 11).length}명</span>
          </div>
        </Card>

        <div className="space-y-2">
          {list.map((r) => {
            const rf = needsFilled(state.records[r.id])
            const active = r.id === resident.id
            return (
              <button
                key={r.id}
                onClick={() => {
                  setResidentId(r.id)
                  setMobileDetail(true)
                }}
                className={cx(
                  'w-full rounded-2xl border bg-white px-4 py-3.5 text-left transition',
                  active
                    ? 'border-brand-300 shadow-card ring-1 ring-brand-200'
                    : 'border-ink-200/70 hover:border-ink-300 hover:shadow-sm',
                )}
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5">
                      <span className="text-[11px] font-bold text-ink-400">{r.id}</span>
                      <span className="truncate text-[14.5px] font-bold text-ink-900">{r.name}</span>
                      <span className="text-[11.5px] font-medium text-ink-400">{r.sex} · {r.age}세</span>
                    </div>
                    <p className="mt-0.5 text-[11.5px] text-ink-500">
                      {r.grade} · {r.room} · {r.condition}
                    </p>
                  </div>
                  {rf === 11 ? <Chip tone="brand">사정 완료</Chip> : <Chip tone="warn">{rf}/11</Chip>}
                </div>
                <div className="mt-2 flex flex-wrap items-center gap-1">
                  {r.tubes.map((t) => (
                    <Chip key={t} tone={t === 'L-tube' ? 'danger' : 'warn'}>{t}</Chip>
                  ))}
                  {r.staffIds.map((sid) => (
                    <Chip key={sid}>{state.staff.find((s) => s.id === sid)?.name}</Chip>
                  ))}
                </div>
                <div className="mt-2.5">
                  <ProgressBar value={(rf / 11) * 100} tone={rf === 11 ? 'brand' : 'warn'} />
                </div>
              </button>
            )
          })}
          {list.length === 0 && <Empty title="검색 결과가 없습니다" sub="이름·호실·등급으로 다시 찾아보세요." />}
        </div>
      </div>

      {/* 우측 상세 */}
      <div className={cx('min-w-0 space-y-4', !mobileDetail && 'hidden lg:block')}>
        <button className="btn-ghost mb-1 lg:hidden" onClick={() => setMobileDetail(false)}>
          ← 목록으로
        </button>

        <Card className="card-pad">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="text-[22px] font-bold tracking-tight text-ink-900">{resident.name}</h2>
                <Chip tone="brand">{resident.grade}</Chip>
                <Chip>{resident.condition}</Chip>
                {resident.tubes.map((t) => (
                  <Chip key={t} tone={t === 'L-tube' ? 'danger' : 'warn'}>
                    {t}
                  </Chip>
                ))}
              </div>
              <p className="mt-1.5 text-[12.5px] text-ink-500">
                {resident.id} · {resident.sex} · {resident.birthYear}년생({resident.age}세) · {resident.room} · 입소 {fmtKR(resident.admitDate)}
              </p>
              <p className="mt-1 text-[12.5px] text-ink-500">진단: {resident.diagnosis}</p>
            </div>
            <div className="flex gap-2">
              <div className="rounded-2xl border border-ink-200 px-4 py-2.5 text-center">
                <p className="text-[10.5px] font-semibold text-ink-400">욕구사정</p>
                <p className="text-[17px] font-bold text-ink-900">
                  {filled}<span className="text-[12px] font-semibold text-ink-400">/11</span>
                </p>
              </div>
              <div className="rounded-2xl border border-ink-200 px-4 py-2.5 text-center">
                <p className="text-[10.5px] font-semibold text-ink-400">낙상</p>
                <p className="text-[17px] font-bold text-ink-900">{fallScore(rec)}</p>
              </div>
              <div className="rounded-2xl border border-ink-200 px-4 py-2.5 text-center">
                <p className="text-[10.5px] font-semibold text-ink-400">욕창</p>
                <p className="text-[17px] font-bold text-ink-900">{pressureScore(rec)}</p>
              </div>
            </div>
          </div>

          <div className="mt-5 flex gap-1 overflow-x-auto rounded-2xl bg-ink-100/70 p-1">
            {TABS.map((t) => (
              <button
                key={t.key}
                onClick={() => setResidentTab(t.key)}
                className={cx('tab shrink-0', residentTab === t.key && 'tab-active')}
              >
                {t.label}
              </button>
            ))}
          </div>
        </Card>

        {residentTab === 'basic' && <BasicTab resident={resident} />}
        {residentTab === 'needs' && <NeedsTab resident={resident} />}
        {residentTab === 'risk' && <RiskTab resident={resident} />}
        {residentTab === 'plan' && <PlanTab resident={resident} />}
        {residentTab === 'eval' && <EvalTab resident={resident} />}
        {residentTab === 'counsel' && <CounselTab resident={resident} />}
      </div>
    </div>
  )
}

/* ───────── 기본정보 ───────── */
function BasicTab({ resident }: { resident: Resident }) {
  const { state, update, setFlash } = useStore()
  const rec = state.records[resident.id]

  return (
    <div className="grid gap-4 lg:grid-cols-2">
      <Card className="card-pad">
        <SectionHead title="인적·입소 정보" sub="실제 도입 시 주민번호·연락처는 암호화되어 저장되고 화면에는 끝자리가 가립니다." />
        <div className="mt-4 grid gap-3 sm:grid-cols-2">
          <Field label="성명">
            <input
              className="field"
              value={resident.name}
              onChange={(e) => update((d) => { const r = d.residents.find((x) => x.id === resident.id); if (r) r.name = e.target.value })}
            />
          </Field>
          <Field label="등급">
            <select
              className="field"
              value={resident.grade}
              onChange={(e) => update((d) => { const r = d.residents.find((x) => x.id === resident.id); if (r) r.grade = e.target.value })}
            >
              {['1등급', '2등급', '3등급', '4등급', '5등급', '인지지원'].map((g) => (
                <option key={g}>{g}</option>
              ))}
            </select>
          </Field>
          <Field label="호실">
            <input className="field" value={resident.room} onChange={(e) => update((d) => { const r = d.residents.find((x) => x.id === resident.id); if (r) r.room = e.target.value })} />
          </Field>
          <Field label="입소일">
            <input className="field" type="date" value={resident.admitDate} onChange={(e) => update((d) => { const r = d.residents.find((x) => x.id === resident.id); if (r) r.admitDate = e.target.value })} />
          </Field>
          <Field label="보호자">
            <input className="field" value={resident.guardian} onChange={(e) => update((d) => { const r = d.residents.find((x) => x.id === resident.id); if (r) r.guardian = e.target.value })} />
          </Field>
          <Field label="보호자 연락처">
            <input className="field" value={resident.guardianPhone} onChange={(e) => update((d) => { const r = d.residents.find((x) => x.id === resident.id); if (r) r.guardianPhone = e.target.value })} />
          </Field>
          <Field label="진단명" className="sm:col-span-2">
            <input className="field" value={resident.diagnosis} onChange={(e) => update((d) => { const r = d.residents.find((x) => x.id === resident.id); if (r) r.diagnosis = e.target.value })} />
          </Field>
          <Field label="돌봄 특이사항" className="sm:col-span-2" hint="인수인계와 일지 작성 시 참고되는 메모입니다. 길이 제한 없음.">
            <TextArea
              rows={4}
              value={resident.note}
              onChange={(v) => update((d) => { const r = d.residents.find((x) => x.id === resident.id); if (r) r.note = v })}
            />
          </Field>
        </div>
        <div className="mt-4 flex justify-end">
          <button className="btn-primary" onClick={() => setFlash(`${resident.name} 기본정보를 저장했습니다.`)}>
            저장
          </button>
        </div>
      </Card>

      <div className="space-y-4">
        <Card className="card-pad">
          <SectionHead title="담당 배정" sub="요양보호사 계정에는 담당 어르신만 목록에 뜹니다." />
          <div className="mt-3 space-y-2">
            {state.staff.filter((s) => s.role === '요양보호사').map((s) => {
              const on = resident.staffIds.includes(s.id)
              return (
                <button
                  key={s.id}
                  onClick={() =>
                    update((d) => {
                      const r = d.residents.find((x) => x.id === resident.id)
                      if (!r) return
                      r.staffIds = on ? r.staffIds.filter((x) => x !== s.id) : [...r.staffIds, s.id]
                    })
                  }
                  className={cx(
                    'flex w-full items-center justify-between rounded-xl border px-3.5 py-2.5 text-left transition',
                    on ? 'border-brand-300 bg-brand-50' : 'border-ink-200 bg-white hover:bg-ink-50',
                  )}
                >
                  <span className="flex items-center gap-2.5">
                    <span className="flex h-8 w-8 items-center justify-center rounded-full bg-white text-[12px] font-bold text-ink-600 ring-1 ring-ink-200">
                      {s.name.slice(0, 1)}
                    </span>
                    <span>
                      <span className="block text-[13px] font-semibold text-ink-800">{s.name}</span>
                      <span className="block text-[11px] text-ink-400">{s.shift} · {s.license}</span>
                    </span>
                  </span>
                  <span className={cx('text-[11.5px] font-bold', on ? 'text-brand-700' : 'text-ink-300')}>{on ? '담당' : '미배정'}</span>
                </button>
              )
            })}
          </div>
        </Card>

        <Card className="card-pad">
          <SectionHead title="기록 현황" sub="이 어르신의 서류별 작성 상태" />
          <div className="mt-3 space-y-2.5 text-[12.5px]">
            <Row label="욕구사정" value={`${needsFilled(rec)}/11 섹션`} done={needsFilled(rec) === 11} />
            <Row label="낙상위험도" value={`${Object.keys(rec.fall).length}/7 항목 · ${fallScore(rec)}점`} done={Object.keys(rec.fall).length >= 7} />
            <Row label="욕창위험도" value={`${Object.keys(rec.pressure).length}/6 항목 · ${pressureScore(rec)}점`} done={Object.keys(rec.pressure).length >= 6} />
            <Row label="인지평가" value={`${Object.keys(rec.cognition).length}/5 항목`} done={Object.keys(rec.cognition).length >= 5} />
            <Row label="급여제공계획" value={rec.carePlan.goal ? '작성 완료' : '미작성'} done={!!rec.carePlan.goal} />
            <Row label="급여평가" value={rec.careEval.opinion ? '작성 완료' : '미작성'} done={!!rec.careEval.opinion} />
            <Row label="상담일지" value={`${rec.counsel.length}건`} done={rec.counsel.length > 0} />
          </div>
        </Card>
      </div>
    </div>
  )
}

function Row({ label, value, done }: { label: string; value: string; done: boolean }) {
  return (
    <div className="flex items-center justify-between border-b border-ink-100 pb-2 last:border-0 last:pb-0">
      <span className="text-ink-500">{label}</span>
      <span className="flex items-center gap-2">
        <span className="font-semibold text-ink-700">{value}</span>
        <i className={cx('h-1.5 w-1.5 rounded-full', done ? 'bg-brand-500' : 'bg-ink-300')} />
      </span>
    </div>
  )
}

/* ───────── 욕구사정 ───────── */
function NeedsTab({ resident }: { resident: Resident }) {
  const { state, update } = useStore()
  const rec = state.records[resident.id]
  const [open, setOpen] = useState<string>('n1')
  const filled = needsFilled(rec)

  const setNeed = (key: string, v: string) =>
    update((d) => {
      d.records[resident.id].needs[key] = v
    })

  const checksFor = (title: string) => [
    `${title} 상태 관찰 및 기록`,
    '대상자 반응 확인 후 계획 반영',
    '보호자에게 변경 사항 안내',
  ]

  return (
    <Card className="card-pad">
      <SectionHead
        title="욕구사정 11섹션"
        sub="2025년 매뉴얼 통합적 사정의 개별 욕구 항목을 11개 섹션으로 나눴습니다. 각 칸은 길이 제한 없이 자동 임시저장됩니다."
        right={
          <>
            <Chip tone={filled === 11 ? 'brand' : 'warn'}>{filled}/11 작성</Chip>
            <button
              className="btn-ghost btn-xs"
              onClick={() => setOpen(open ? '' : 'n1')}
            >
              {open ? '접기' : '전체 펼치기'}
            </button>
          </>
        }
      />
      <div className="mt-3">
        <ProgressBar value={(filled / 11) * 100} tone={filled === 11 ? 'brand' : 'warn'} />
      </div>

      <div className="mt-4 space-y-2">
        {NEED_SECTIONS.map((s) => {
          const value = rec.needs[s.key] || ''
          const isOpen = open === s.key
          return (
            <div key={s.key} className={cx('rounded-2xl border transition', isOpen ? 'border-brand-200 bg-brand-50/20' : 'border-ink-200/80 bg-white')}>
              <button
                onClick={() => setOpen(isOpen ? '' : s.key)}
                className="flex w-full items-center gap-3 px-4 py-3 text-left"
              >
                <span
                  className={cx(
                    'flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-[11px] font-bold',
                    value.trim() ? 'bg-brand-500 text-white' : 'bg-ink-100 text-ink-400',
                  )}
                >
                  {value.trim() ? <Icon name="check" size={13} /> : s.key.replace('n', '')}
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block text-[13.5px] font-semibold text-ink-800">{s.title}</span>
                  <span className="block truncate text-[11.5px] text-ink-400">{value.trim() ? value.slice(0, 46) + (value.length > 46 ? '…' : '') : s.hint}</span>
                </span>
                <Icon name="chevron" size={15} className={cx('text-ink-400 transition', isOpen && 'rotate-90')} />
              </button>
              {isOpen && (
                <div className="animate-in px-4 pb-4">
                  <TextArea
                    rows={4}
                    value={value}
                    onChange={(v) => setNeed(s.key, v)}
                    placeholder={`${s.hint} — 관찰한 사실을 그대로 적으면 AI가 평가 기록체로 다듬어 드립니다.`}
                  />
                  <AiAssist
                    getText={() => value}
                    apply={(t) => setNeed(s.key, t)}
                    ctx={{ resident: resident.name, kind: s.title }}
                    checks={checksFor(s.title.replace(/[①-⑪]\s*/, ''))}
                  />
                </div>
              )}
            </div>
          )
        })}
      </div>
    </Card>
  )
}

/* ───────── 낙상·욕창·인지 ───────── */
function RiskTab({ resident }: { resident: Resident }) {
  const { state, update, setFlash } = useStore()
  const rec = state.records[resident.id]
  const [openKind, setOpenKind] = useState<'fall' | 'pressure' | 'cognition'>('fall')

  const fs = fallScore(rec)
  const ps = pressureScore(rec)
  const cs = cognitionScore(rec)
  const fl = fallLevel(fs)
  const pl = pressureLevel(ps)

  const previous = state.history[resident.id]?.length
    ? state.history[resident.id][state.history[resident.id].length - 1]
    : undefined

  const saveSnapshot = () => {
    update((d) => {
      const list = d.history[resident.id] || []
      d.history[resident.id] = [...list, { at: todayISO(), fall: fs, pressure: ps, cognition: cs }]
    })
    setFlash('이번 회차 점수를 이력에 저장했습니다. 다음 회차부터 변화가 자동 비교됩니다.')
  }

  const groups: { key: 'fall' | 'pressure' | 'cognition'; title: string; items: RiskItem[]; score: number; level: { label: string; tone: 'ok' | 'warn' | 'danger' } }[] = [
    { key: 'fall', title: '낙상 위험도', items: FALL_ITEMS, score: fs, level: fl },
    { key: 'pressure', title: '욕창 위험도', items: PRESSURE_ITEMS, score: ps, level: pl },
    { key: 'cognition', title: '인지 평가', items: COGNITION_ITEMS, score: cs, level: cs >= 7 ? { label: '저하', tone: 'danger' } : cs >= 4 ? { label: '경도 저하', tone: 'warn' } : { label: '양호', tone: 'ok' } },
  ]

  const active = groups.find((g) => g.key === openKind)!

  return (
    <div className="space-y-4">
      <div className="grid gap-3 sm:grid-cols-3">
        {groups.map((g) => (
          <button
            key={g.key}
            onClick={() => setOpenKind(g.key)}
            className={cx(
              'card card-pad text-left transition',
              openKind === g.key ? 'border-brand-300 ring-1 ring-brand-200' : 'hover:shadow-lift',
            )}
          >
            <div className="flex items-center justify-between">
              <span className="text-[12.5px] font-semibold text-ink-500">{g.title}</span>
              <Chip tone={g.level.tone === 'ok' ? 'brand' : g.level.tone === 'warn' ? 'warn' : 'danger'}>{g.level.label}</Chip>
            </div>
            <div className="mt-2 flex items-end gap-1">
              <span className="text-[26px] font-bold leading-none text-ink-900">{g.score}</span>
              <span className="pb-0.5 text-[11.5px] text-ink-400">/ {g.items.length * 2}점</span>
            </div>
            <p className="mt-1 text-[11px] text-ink-400">{Object.keys(rec[g.key]).length}/{g.items.length} 항목 평가</p>
          </button>
        ))}
      </div>

      <Card className="card-pad">
        <SectionHead
          title={`${active.title} 평가`}
          sub="항목을 선택하면 점수와 단계가 즉시 다시 계산됩니다. 점수가 높을수록 위험이 큽니다."
          right={
            <div className="flex gap-2">
              <button className="btn-ghost btn-xs" onClick={saveSnapshot}>이번 회차 저장</button>
            </div>
          }
        />
        <div className="mt-4 space-y-3">
          {active.items.map((it, idx) => {
            const cur = rec[active.key][it.key]
            return (
              <div key={it.key} className="flex flex-col gap-2 rounded-xl border border-ink-200/70 px-4 py-3 sm:flex-row sm:items-center sm:justify-between">
                <span className="text-[13px] font-medium text-ink-700">
                  <span className="mr-2 text-[11px] font-bold text-ink-400">{String(idx + 1).padStart(2, '0')}</span>
                  {it.label}
                </span>
                <div className="flex flex-wrap gap-1.5">
                  {it.options.map((opt, oi) => (
                    <button
                      key={opt}
                      onClick={() =>
                        update((d) => {
                          d.records[resident.id][active.key][it.key] = oi
                        })
                      }
                      className={cx(
                        'rounded-lg border px-3 py-1.5 text-[12px] font-semibold transition',
                        cur === oi
                          ? 'border-brand-300 bg-brand-500 text-white'
                          : 'border-ink-200 bg-white text-ink-600 hover:border-ink-300',
                      )}
                    >
                      {opt}
                      <span className={cx('ml-1 text-[10px]', cur === oi ? 'text-white/70' : 'text-ink-300')}>{oi}</span>
                    </button>
                  ))}
                </div>
              </div>
            )
          })}
        </div>

        <div className="mt-4 rounded-2xl border border-accent-200 bg-accent-50/60 p-4">
          <div className="flex items-start gap-3">
            <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-white text-accent-600 shadow-sm">✨</span>
            <div className="min-w-0 flex-1">
              <p className="text-[12.5px] font-bold text-accent-700">이전 회차 비교요약</p>
              <p className="mt-0.5 text-[11.5px] text-ink-500">
                {previous ? `직전 기록 ${fmtKR(previous.at)} · 낙상 ${previous.fall} / 욕창 ${previous.pressure} / 인지 ${previous.cognition}` : '아직 이전 회차 기록이 없습니다.'}
              </p>
              <AiAssist
                compact
                getText={() => ''}
                apply={() => {}}
                current={{ at: todayISO(), fall: fs, pressure: ps, cognition: cs }}
                previous={previous}
              />
            </div>
          </div>
        </div>
      </Card>
    </div>
  )
}

/* ───────── 급여제공계획 ───────── */
function PlanTab({ resident }: { resident: Resident }) {
  const { state, update, setFlash } = useStore()
  const rec = state.records[resident.id]
  const plan = rec.carePlan

  const setPlan = (fn: (p: typeof plan) => void) =>
    update((d) => {
      fn(d.records[resident.id].carePlan)
      d.records[resident.id].carePlan.updatedAt = todayISO()
    })

  const filledNeeds = NEED_SECTIONS.filter((s) => (rec.needs[s.key] || '').trim())

  return (
    <div className="space-y-4">
      <Card className="card-pad">
        <SectionHead
          title="급여제공계획"
          sub="사정 후 30일 이내 수립, 보호자 통보·동의가 필요합니다. 계획 항목은 일지 작성 화면의 체크목록으로 그대로 이어집니다."
          right={plan.updatedAt ? <Chip tone="brand">최근 갱신 {fmtKR(plan.updatedAt)}</Chip> : <Chip tone="warn">미갱신</Chip>}
        />
        <div className="mt-4">
          <Field label="급여 목표">
            <TextArea
              rows={3}
              value={plan.goal}
              onChange={(v) => setPlan((p) => { p.goal = v })}
              placeholder="예: 남은 기능 유지, 낙상 없는 안전한 일상, 보호자와의 정기 소통"
            />
          </Field>
          <AiAssist
            getText={() => plan.goal}
            apply={(t) => setPlan((p) => { p.goal = t })}
            ctx={{ resident: resident.name, kind: '급여제공계획' }}
            checks={filledNeeds.slice(0, 5).map((s) => `${s.title.replace(/[①-⑪]\s*/, '')} 지원 강화`)}
          />
        </div>

        <div className="mt-5">
          <div className="mb-2 flex items-center justify-between">
            <p className="section-title">제공 서비스</p>
            <button
              className="btn-ghost btn-xs"
              onClick={() =>
                setPlan((p) => {
                  p.services.push({ id: `s${Date.now()}`, area: SERVICE_AREAS[0], content: '', freq: '매일', staff: '요양보호사' })
                })
              }
            >
              <Icon name="plus" size={13} /> 항목 추가
            </button>
          </div>
          <div className="space-y-2">
            {plan.services.map((s, i) => (
              <div key={s.id} className="grid gap-2 rounded-xl border border-ink-200/70 p-3 sm:grid-cols-[130px_1fr_110px_120px_36px]">
                <select className="field" value={s.area} onChange={(e) => setPlan((p) => { p.services[i].area = e.target.value })}>
                  {SERVICE_AREAS.map((a) => (
                    <option key={a}>{a}</option>
                  ))}
                </select>
                <input className="field" value={s.content} placeholder="제공 내용" onChange={(e) => setPlan((p) => { p.services[i].content = e.target.value })} />
                <input className="field" value={s.freq} placeholder="주기" onChange={(e) => setPlan((p) => { p.services[i].freq = e.target.value })} />
                <input className="field" value={s.staff} placeholder="담당" onChange={(e) => setPlan((p) => { p.services[i].staff = e.target.value })} />
                <button
                  className="flex items-center justify-center rounded-xl text-ink-400 transition hover:bg-danger-50 hover:text-danger-600"
                  onClick={() => setPlan((p) => { p.services = p.services.filter((x) => x.id !== s.id) })}
                  aria-label="삭제"
                >
                  <Icon name="chevron" size={15} className="rotate-45" />
                </button>
              </div>
            ))}
            {plan.services.length === 0 && <Empty title="아직 서비스 항목이 없습니다" sub="항목 추가를 누르거나, 욕구사정을 바탕으로 AI 자동작성으로 초안을 만들 수 있습니다." />}
          </div>
        </div>

        <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-ink-100 pt-4">
          <label className="flex cursor-pointer items-center gap-2.5 text-[13px] text-ink-700">
            <input
              type="checkbox"
              checked={plan.consent}
              onChange={(e) => setPlan((p) => { p.consent = e.target.checked })}
              className="h-4 w-4 rounded border-ink-300 text-brand-600 focus:ring-brand-300"
            />
            보호자에게 통보하고 동의를 받았습니다
          </label>
          <button className="btn-primary" onClick={() => setFlash('급여제공계획을 저장했습니다.')}>계획 저장</button>
        </div>
      </Card>
    </div>
  )
}

/* ───────── 급여평가 ───────── */
function EvalTab({ resident }: { resident: Resident }) {
  const { state, update, setFlash } = useStore()
  const rec = state.records[resident.id]
  const ev = rec.careEval

  const setEv = (fn: (p: typeof ev) => void) =>
    update((d) => {
      fn(d.records[resident.id].careEval)
      d.records[resident.id].careEval.updatedAt = todayISO()
    })

  return (
    <Card className="card-pad">
      <SectionHead
        title="급여제공 결과평가"
        sub="반기 1회 평가, 연 1회 재사정. 계획 목표별 달성 여부를 남기면 종합의견과 다음 계획에 자동으로 이어집니다."
        right={
          <Segmented
            value={ev.period.includes('상') ? '상' : '하'}
            onChange={(v) => setEv((p) => { p.period = `2026 ${v === '상' ? '상반기' : '하반기'}` })}
            size="sm"
            options={[
              { value: '상', label: '상반기' },
              { value: '하', label: '하반기' },
            ]}
          />
        }
      />

      <div className="mt-4 overflow-x-auto">
        <table className="w-full min-w-[640px] text-left">
          <thead>
            <tr className="border-b border-ink-200">
              <th className="th w-[32%]">계획 목표</th>
              <th className="th">평가 결과</th>
              <th className="th w-[110px] text-center">판정</th>
              <th className="th w-9" />
            </tr>
          </thead>
          <tbody>
            {ev.rows.map((r, i) => (
              <tr key={r.id} className="border-b border-ink-100 last:border-0">
                <td className="td align-top">
                  <input className="field" value={r.goal} onChange={(e) => setEv((p) => { p.rows[i].goal = e.target.value })} />
                </td>
                <td className="td align-top">
                  <input className="field" value={r.result} onChange={(e) => setEv((p) => { p.rows[i].result = e.target.value })} />
                </td>
                <td className="td align-top">
                  <select className="field text-center" value={r.score} onChange={(e) => setEv((p) => { p.rows[i].score = e.target.value })}>
                    {['달성', '부분', '미달'].map((s) => (
                      <option key={s}>{s}</option>
                    ))}
                  </select>
                </td>
                <td className="td">
                  <button className="text-ink-300 hover:text-danger-500" onClick={() => setEv((p) => { p.rows = p.rows.filter((x) => x.id !== r.id) })} aria-label="삭제">
                    <Icon name="chevron" size={14} className="rotate-45" />
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {ev.rows.length === 0 && (
          <div className="py-6">
            <Empty title="평가 항목이 없습니다" sub="계획 목표를 불러와 반기 평가 항목을 만들 수 있습니다." />
          </div>
        )}
      </div>

      <div className="mt-3 flex flex-wrap gap-2">
        <button
          className="btn-ghost btn-xs"
          onClick={() =>
            setEv((p) => {
              state.records[resident.id].carePlan.services.forEach((s, i) => {
                p.rows.push({ id: `e${Date.now()}-${i}`, goal: s.content, result: '', score: '달성' })
              })
            })
          }
        >
          계획 목표 불러오기
        </button>
        <button className="btn-ghost btn-xs" onClick={() => setEv((p) => { p.rows.push({ id: `e${Date.now()}`, goal: '', result: '', score: '달성' }) })}>
          <Icon name="plus" size={12} /> 항목 추가
        </button>
      </div>

      <div className="mt-5">
        <Field label="종합의견">
          <TextArea
            rows={5}
            value={ev.opinion}
            onChange={(v) => setEv((p) => { p.opinion = v })}
            placeholder="평가 결과와 다음 계획에 반영할 사항을 적어 주세요."
          />
        </Field>
        <AiAssist
          getText={() => ev.opinion}
          apply={(t) => setEv((p) => { p.opinion = t })}
          ctx={{ resident: resident.name, kind: '급여제공 결과평가' }}
          checks={ev.rows.map((r) => `${r.goal} — ${r.score}`)}
        />
      </div>

      <div className="mt-4 flex justify-end">
        <button className="btn-primary" onClick={() => setFlash('급여평가를 저장했습니다.')}>평가 저장</button>
      </div>
    </Card>
  )
}

/* ───────── 상담일지 ───────── */
function CounselTab({ resident }: { resident: Resident }) {
  const { state, update, setFlash } = useStore()
  const rec = state.records[resident.id]
  const [open, setOpen] = useState(false)
  const [draft, setDraft] = useState({ kind: '보호자', withWhom: '', content: '', date: todayISO(), nextDate: '' })

  const add = () => {
    if (!draft.content.trim()) return
    update((d) => {
      d.records[resident.id].counsel.unshift({
        id: `c-${Date.now()}`,
        date: draft.date,
        kind: draft.kind,
        withWhom: draft.withWhom || draft.kind,
        content: draft.content,
        worker: '이○영',
        nextDate: draft.nextDate,
      })
    })
    setDraft({ kind: '보호자', withWhom: '', content: '', date: todayISO(), nextDate: '' })
    setOpen(false)
    setFlash('상담일지를 저장했습니다.')
  }

  return (
    <Card className="card-pad">
      <SectionHead
        title="상담일지"
        sub="수급자·보호자 상담을 기록합니다. 신규 입소자는 4주간 주 1회, 이후 반기 1회 이상이 기준입니다."
        right={<button className="btn-primary btn-xs" onClick={() => setOpen(true)}><Icon name="plus" size={13} /> 상담 추가</button>}
      />
      <div className="mt-4 space-y-3">
        {rec.counsel.length === 0 && <Empty title="상담 기록이 없습니다" sub="상담 추가를 눌러 첫 상담을 기록해 보세요." />}
        {rec.counsel.map((c) => (
          <div key={c.id} className="rounded-2xl border border-ink-200/80 p-4">
            <div className="flex flex-wrap items-center gap-2">
              <Chip tone="brand">{c.kind}</Chip>
              <span className="text-[12.5px] font-semibold text-ink-700">{fmtKR(c.date)}</span>
              <span className="text-[11.5px] text-ink-400">대상 {c.withWhom} · 작성 {c.worker}</span>
              {c.nextDate && <Chip tone="accent">다음 상담 {fmtKR(c.nextDate)}</Chip>}
            </div>
            <p className="mt-2 whitespace-pre-wrap text-[13px] leading-relaxed text-ink-700">{c.content}</p>
          </div>
        ))}
      </div>

      <Modal
        open={open}
        onClose={() => setOpen(false)}
        title={`${resident.name} 상담일지 작성`}
        sub="상담 내용은 길이 제한 없이 기록되며 AI가 평가 기록체로 다듬어 드립니다."
        footer={
          <div className="flex justify-end gap-2">
            <button className="btn-ghost" onClick={() => setOpen(false)}>취소</button>
            <button className="btn-primary" onClick={add}>저장</button>
          </div>
        }
      >
        <div className="grid gap-3 sm:grid-cols-3">
          <Field label="상담 구분">
            <select className="field" value={draft.kind} onChange={(e) => setDraft({ ...draft, kind: e.target.value })}>
              {['보호자', '수급자', '유선', '간담회'].map((k) => (
                <option key={k}>{k}</option>
              ))}
            </select>
          </Field>
          <Field label="상담일">
            <input type="date" className="field" value={draft.date} onChange={(e) => setDraft({ ...draft, date: e.target.value })} />
          </Field>
          <Field label="다음 상담 예정일">
            <input type="date" className="field" value={draft.nextDate} onChange={(e) => setDraft({ ...draft, nextDate: e.target.value })} />
          </Field>
          <Field label="상담 대상" className="sm:col-span-3">
            <input className="field" value={draft.withWhom} placeholder="예: 보호자(딸), 본인" onChange={(e) => setDraft({ ...draft, withWhom: e.target.value })} />
          </Field>
        </div>
        <div className="mt-3">
          <Field label="상담 내용">
            <TextArea rows={6} value={draft.content} onChange={(v) => setDraft({ ...draft, content: v })} placeholder="예: 식사량 줄고 기침 잦음, 보호자께 안내함" />
          </Field>
          <AiAssist
            getText={() => draft.content}
            apply={(t) => setDraft({ ...draft, content: t })}
            ctx={{ resident: resident.name, kind: '상담' }}
            checks={['상태 변화 안내', '보호자 요청 청취', '급여제공계획 반영']}
          />
        </div>
      </Modal>
    </Card>
  )
}
