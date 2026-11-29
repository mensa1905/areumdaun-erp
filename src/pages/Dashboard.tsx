import { useMemo, useState } from 'react'
import { useStore } from '../lib/store'
import { AXES, axisStatus, buildAlerts, completionRate, needsFilled, fallScore, pressureScore } from '../lib/compute'
import type { DocStatus } from '../lib/compute'
import { INDICATORS, IND_STYLE, indicatorState, indicatorSummary } from '../lib/indicators'
import { fmtKR, fmtKRWeekday, pad, todayISO } from '../lib/date'
import { Card, Chip, ProgressBar, SectionHead, Segmented, StatCard, cx } from '../components/ui'
import { Icon } from '../components/icons'

type Filter = 'all' | 'missing' | 'due' | 'done'

const TAB_BY_AXIS: Record<string, string> = {
  needs: 'needs',
  fall: 'risk',
  pressure: 'risk',
  cognition: 'risk',
  plan: 'plan',
  eval: 'eval',
  counsel: 'counsel',
  care: 'basic',
}

const CELL: Record<DocStatus, string> = {
  done: 'bg-brand-500/90 text-white border-brand-500',
  due: 'bg-warn-100 text-warn-700 border-warn-300',
  missing: 'bg-white text-ink-300 border-ink-200 border-dashed',
}

export default function Dashboard() {
  const { state, setScreen, setResidentId, setResidentTab, role } = useStore()
  const [filter, setFilter] = useState<Filter>('all')
  const [showAllAlerts, setShowAllAlerts] = useState(false)

  const alerts = useMemo(() => buildAlerts(state), [state])
  const rate = useMemo(() => completionRate(state), [state])
  const ind = useMemo(() => indicatorSummary(state), [state])

  const today = todayISO()
  const dayKey = pad(new Date().getDate())
  const mk = today.slice(0, 7)
  const onDuty = state.staff.filter((s) => {
    const v = state.duty[mk]?.[s.id]?.[dayKey]
    return v && v !== '오프' && v !== '휴무'
  })

  const missing = alerts.filter((a) => a.level === 'overdue').length
  const due = alerts.length - missing

  const visibleAxes = AXES
  const visibleResidents = state.residents

  const openCell = (rid: string, axis: string) => {
    setResidentId(rid)
    setResidentTab(TAB_BY_AXIS[axis] || 'basic')
    setScreen(axis === 'care' ? 'records' : 'residents')
  }

  const shownAlerts = showAllAlerts ? alerts : alerts.slice(0, 5)

  return (
    <div className="space-y-5">
      {/* 인사 + 핵심 요약 */}
      <div className="card overflow-hidden">
        <div className="flex flex-col gap-6 bg-gradient-to-br from-white via-white to-brand-50/60 p-6 sm:flex-row sm:items-center sm:justify-between sm:p-7">
          <div>
            <p className="text-[12.5px] font-semibold text-brand-700">{fmtKR(today)} ({fmtKRWeekday(today)})</p>
            <h2 className="mt-1.5 text-[21px] font-bold leading-snug text-ink-900 sm:text-[26px]">
              오늘 챙길 기록 <span className="text-brand-600">{alerts.length}건</span>,{' '}
              <br className="hidden sm:block" />
              이번 달 작성률 <span className="text-brand-600">{rate}%</span>입니다.
            </h2>
            <p className="mt-2 max-w-xl text-[13px] leading-relaxed text-ink-500">
              {role} 계정으로 보고 있습니다. 아래 알람을 누르면 해당 기록 화면으로 바로 이동합니다.
            </p>
          </div>
          <div className="flex shrink-0 flex-col gap-2.5 sm:w-[300px]">
            <div className="rounded-2xl border border-ink-200/80 bg-white p-4">
              <div className="flex items-center justify-between text-[12px] font-semibold text-ink-500">
                <span>40지표 예상 점수</span>
                <span className="text-[16px] font-bold text-ink-900">{ind.expected}점</span>
              </div>
              <div className="mt-2">
                <ProgressBar value={ind.expected} />
              </div>
              <div className="mt-2 flex items-center gap-3 text-[11px] text-ink-400">
                <span className="flex items-center gap-1"><i className="h-1.5 w-1.5 rounded-full bg-brand-500" />충족 {ind.counts.auto}</span>
                <span className="flex items-center gap-1"><i className="h-1.5 w-1.5 rounded-full bg-warn-400" />진행 {ind.counts.progress}</span>
                <span className="flex items-center gap-1"><i className="h-1.5 w-1.5 rounded-full bg-danger-500" />미충족 {ind.counts.fail}</span>
              </div>
            </div>
            <div className="flex gap-2">
              <button className="btn-primary flex-1" onClick={() => setScreen('records')}>
                오늘 일지 쓰기 <Icon name="arrow" size={15} />
              </button>
              <button className="btn-ghost" onClick={() => setScreen('documents')}>
                <Icon name="sparkle" size={15} /> 3단 문서
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* 숫자 카드 */}
      <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
        <StatCard label="입소 어르신" value={state.residents.length} unit="명" hint={`정원 ${state.settings.capacity}명 · 와상 ${state.residents.filter((r) => r.condition === '와상').length}명`} tone="brand" onClick={() => setScreen('residents')} />
        <StatCard label="오늘 출근" value={onDuty.length} unit="명" hint={onDuty.map((s) => s.role).slice(0, 3).join(' · ')} tone="accent" onClick={() => setScreen('staff')} />
        <StatCard label="기한 경과" value={missing} unit="건" hint="오늘 안에 처리하면 감점 없음" tone="danger" />
        <StatCard label="작성 중" value={due} unit="건" hint="임시저장 · 마감 임박" tone="warn" />
      </div>

      {/* 누락 알람 */}
      <Card className="card-pad">
        <SectionHead
          title="누락 알람"
          sub="우선순위: 기한 경과 → 오늘 마감 → 미서명 순으로 최대 5건만 보여 드립니다."
          right={
            <button className="btn-ghost btn-xs" onClick={() => setShowAllAlerts((v) => !v)}>
              {showAllAlerts ? '접기' : `전체 ${alerts.length}건 보기`}
            </button>
          }
        />
        <div className="mt-4 space-y-2">
          {shownAlerts.length === 0 && (
            <div className="rounded-xl border border-brand-200 bg-brand-50 px-4 py-3 text-[13px] font-semibold text-brand-700">
              오늘 챙길 누락이 없습니다. 수고하셨습니다.
            </div>
          )}
          {shownAlerts.map((a) => {
            const r = state.residents.find((x) => x.id === a.residentId)
            return (
              <div
                key={a.id}
                className="flex flex-col gap-2 rounded-xl border border-ink-200/80 bg-white px-4 py-3 transition hover:border-brand-200 hover:bg-brand-50/30 sm:flex-row sm:items-center sm:justify-between"
              >
                <div className="flex min-w-0 items-center gap-3">
                  <span
                    className={cx(
                      'flex h-8 w-8 shrink-0 items-center justify-center rounded-lg',
                      a.level === 'overdue' ? 'bg-danger-50 text-danger-600' : 'bg-warn-50 text-warn-600',
                    )}
                  >
                    <Icon name="alert" size={15} />
                  </span>
                  <div className="min-w-0">
                    <p className="truncate text-[13.5px] font-semibold text-ink-800">{a.label}</p>
                    <p className="text-[11.5px] text-ink-400">
                      {a.hint} · 담당 {r?.staffIds.map((id) => state.staff.find((s) => s.id === id)?.name).join(', ')}
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-2 pl-11 sm:pl-0">
                  <Chip tone={a.level === 'overdue' ? 'danger' : 'warn'}>{a.level === 'overdue' ? '기한 경과' : '오늘 마감'}</Chip>
                  <button className="btn-soft btn-xs" onClick={() => openCell(a.residentId, a.axis)}>
                    바로 쓰기 <Icon name="arrow" size={13} />
                  </button>
                </div>
              </div>
            )
          })}
        </div>
      </Card>

      {/* 히트맵 */}
      <Card className="card-pad">
        <SectionHead
          title="어르신 × 기록 작성률 히트맵"
          sub="칸을 누르면 해당 어르신의 그 기록으로 바로 들어갑니다. 초록=완료, 노랑=작성 중·기한 임박, 점선=미작성."
          right={
            <Segmented
              value={filter}
              onChange={(v) => setFilter(v)}
              size="sm"
              options={[
                { value: 'all', label: '전체' },
                { value: 'missing', label: '미작성' },
                { value: 'due', label: '기한임박' },
                { value: 'done', label: '완료' },
              ]}
            />
          }
        />
        <div className="mt-4 scroll-x">
          <p className="mb-2 text-[11.5px] text-ink-400 sm:hidden">→ 표를 옆으로 넘기면 나머지 항목을 볼 수 있습니다.</p>
          <table className="w-full min-w-[760px] border-separate border-spacing-y-1.5">
            <thead>
              <tr>
                <th className="th sticky left-0 bg-white">어르신</th>
                {visibleAxes.map((a) => (
                  <th key={a.key} className="th text-center">
                    <span className="block">{a.short}</span>
                    <span className="block text-[10px] font-medium normal-case tracking-normal text-ink-400">{a.cadence}</span>
                  </th>
                ))}
                <th className="th text-center">완료</th>
              </tr>
            </thead>
            <tbody>
              {visibleResidents.map((r) => {
                const statuses = visibleAxes.map((a) => axisStatus(state, r.id, a.key))
                const doneCount = statuses.filter((s) => s === 'done').length
                if (filter === 'missing' && doneCount === statuses.length) return null
                if (filter === 'done' && doneCount < statuses.length) return null
                if (filter === 'due' && !statuses.some((s) => s === 'due')) return null
                return (
                  <tr key={r.id}>
                    <td className="sticky left-0 whitespace-nowrap rounded-l-xl border border-r-0 border-ink-200/70 bg-white px-3 py-2">
                      <div className="flex items-center gap-2">
                        <span className="flex h-7 w-7 items-center justify-center rounded-full bg-ink-100 text-[11px] font-bold text-ink-600">
                          {r.id.replace('어', '')}
                        </span>
                        <div>
                          <p className="text-[13px] font-semibold text-ink-800">{r.name}</p>
                          <p className="text-[10.5px] text-ink-400">{r.grade} · {r.room}</p>
                        </div>
                      </div>
                    </td>
                    {visibleAxes.map((a, i) => {
                      const st = axisStatus(state, r.id, a.key)
                      return (
                        <td key={a.key} className={cx('border border-ink-200/70 bg-white p-1 text-center', i === visibleAxes.length - 1 && 'border-r-ink-200/70')}>
                          <button
                            onClick={() => openCell(r.id, a.key)}
                            title={`${r.name} · ${a.label} — ${st === 'done' ? '완료' : st === 'due' ? '작성 중' : '미작성'}`}
                            className={cx(
                              'mx-auto flex h-9 w-full max-w-[74px] items-center justify-center rounded-lg border text-[12px] font-bold transition hover:scale-[1.04]',
                              CELL[st],
                            )}
                          >
                            {st === 'done' ? <Icon name="check" size={14} /> : st === 'due' ? '진행' : '—'}
                          </button>
                        </td>
                      )
                    })}
                    <td className="rounded-r-xl border border-l-0 border-ink-200/70 bg-white px-2 py-2 text-center">
                      <span className={cx('text-[12.5px] font-bold', doneCount === statuses.length ? 'text-brand-600' : 'text-ink-500')}>
                        {doneCount}/{statuses.length}
                      </span>
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
        <div className="mt-3 flex flex-wrap items-center gap-4 text-[11.5px] text-ink-400">
          <span className="flex items-center gap-1.5"><i className="h-3 w-3 rounded border border-brand-500 bg-brand-500/90" />완료</span>
          <span className="flex items-center gap-1.5"><i className="h-3 w-3 rounded border border-warn-300 bg-warn-100" />작성 중·기한 임박</span>
          <span className="flex items-center gap-1.5"><i className="h-3 w-3 rounded border border-dashed border-ink-300 bg-white" />미작성</span>
          <span className="ml-auto">총 {visibleResidents.length}명 × {visibleAxes.length}항목</span>
        </div>
      </Card>

      <div className="grid gap-5 lg:grid-cols-[1.6fr_1fr]">
        {/* 40지표 신호판 */}
        <Card className="card-pad">
          <SectionHead
            title="40지표 신호판"
            sub="2025년 공동생활가정 평가매뉴얼 40지표 100점. 기록에서 자동 판정한 상태입니다."
            right={<button className="btn-ghost btn-xs" onClick={() => setScreen('reports')}>평가 자료 출력</button>}
          />
          <div className="mt-4 space-y-4">
            {['기관운영', '수급자존중', '서비스제공', '서비스결과'].map((area) => {
              const list = INDICATORS.filter((i) => i.area === area)
              return (
                <div key={area}>
                  <div className="mb-1.5 flex items-center justify-between">
                    <p className="text-[12px] font-bold text-ink-600">{area}</p>
                    <p className="text-[11px] text-ink-400">배점 {list.reduce((s, i) => s + i.points, 0)}점</p>
                  </div>
                  <div className="grid grid-cols-3 gap-1.5 sm:grid-cols-4 md:grid-cols-6">
                    {list.map((i) => {
                      const st = indicatorState(state, i.no)
                      const s = IND_STYLE[st]
                      return (
                        <div
                          key={i.no}
                          title={`${i.no}. ${i.name} (${i.points}점) — ${s.label}`}
                          className={cx('min-h-[46px] rounded-lg border px-1.5 py-1.5 text-center', s.bg, s.border)}
                        >
                          <p className={cx('text-[11px] font-bold leading-none', s.text)}>{i.no}</p>
                          <p className="mt-1 line-clamp-2 text-[9.5px] leading-[1.25] text-ink-500">{i.name}</p>
                        </div>
                      )
                    })}
                  </div>
                </div>
              )
            })}
          </div>
          <div className="mt-4 flex flex-wrap gap-3 border-t border-ink-100 pt-3 text-[11.5px] text-ink-500">
            {(Object.keys(IND_STYLE) as (keyof typeof IND_STYLE)[]).map((k) => (
              <span key={k} className="flex items-center gap-1.5">
                <i className={cx('h-2.5 w-2.5 rounded-full', IND_STYLE[k].dot)} />
                {IND_STYLE[k].label}
              </span>
            ))}
          </div>
        </Card>

        {/* 오늘 근무 + 요약 */}
        <div className="space-y-5">
          <Card className="card-pad">
            <SectionHead title="오늘 근무" sub="근무일정표 기준 근무자" right={<button className="btn-ghost btn-xs" onClick={() => setScreen('staff')}>일정표</button>} />
            <div className="mt-3 space-y-1.5">
              {onDuty.map((s) => {
                const shift = state.duty[mk]?.[s.id]?.[dayKey]
                return (
                  <div key={s.id} className="flex items-center gap-2.5 rounded-xl px-1 py-1.5">
                    <span className="flex h-8 w-8 items-center justify-center rounded-full bg-brand-50 text-[11.5px] font-bold text-brand-700">
                      {s.name.slice(0, 1)}
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-[13px] font-semibold text-ink-800">
                        {s.name} <span className="text-[11px] font-medium text-ink-400">{s.role}</span>
                      </p>
                    </div>
                    <Chip tone={shift === '당직' ? 'accent' : 'neutral'}>{shift}</Chip>
                  </div>
                )
              })}
            </div>
          </Card>

          <Card className="card-pad">
            <SectionHead title="어르신 상태 요약" />
            <div className="mt-3 space-y-2">
              {state.residents.slice(0, 5).map((r) => {
                const rec = state.records[r.id]
                const filled = needsFilled(rec)
                return (
                  <button
                    key={r.id}
                    onClick={() => openCell(r.id, 'needs')}
                    className="flex w-full items-center gap-3 rounded-xl border border-transparent px-1 py-1.5 text-left transition hover:border-ink-200 hover:bg-ink-50/70"
                  >
                    <span className="text-[12px] font-bold text-ink-400">{r.id}</span>
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-[13px] font-semibold text-ink-800">
                        {r.name}
                        {r.tubes.map((t) => (
                          <Chip key={t} tone="danger" className="ml-1.5">{t}</Chip>
                        ))}
                      </p>
                      <div className="mt-1 flex items-center gap-2">
                        <ProgressBar value={(filled / 11) * 100} />
                        <span className="w-9 text-right text-[10.5px] text-ink-400">{filled}/11</span>
                      </div>
                    </div>
                    <div className="text-right text-[10.5px] leading-tight text-ink-400">
                      <div>낙상 {fallScore(rec)}</div>
                      <div>욕창 {pressureScore(rec)}</div>
                    </div>
                  </button>
                )
              })}
            </div>
          </Card>
        </div>
      </div>
    </div>
  )
}
