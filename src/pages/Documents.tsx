import { useMemo, useState } from 'react'
import { useStore } from '../lib/store'
import { buildThreeStage, suggestDocNumber } from '../lib/ai'
import { fmtKR, todayISO } from '../lib/date'
import { Card, Chip, Empty, Field, Modal, SectionHead, TextArea, cx } from '../components/ui'
import { Icon } from '../components/icons'
import { PrintLayer } from '../components/PrintLayer'

const STEPS = ['기안', '승인', '실시', '결과입력', '보고승인', '공문발행', '증빙귀속']
const CATEGORIES = ['운영위원회', '재난훈련', '직원교육', '프로그램', '시설점검', '기타']

export default function Documents() {
  const { state, update, setFlash } = useStore()
  const [selectedId, setSelectedId] = useState(state.docs[0]?.id || '')
  const [tab, setTab] = useState<'plan' | 'report' | 'official'>('plan')
  const [open, setOpen] = useState(false)
  const [printing, setPrinting] = useState(false)

  const doc = state.docs.find((d) => d.id === selectedId) ?? state.docs[0]

  const setText = (v: string) => {
    if (!doc) return
    update((d) => {
      const target = d.docs.find((x) => x.id === doc.id)
      if (!target) return
      if (tab === 'plan') target.plan = v
      if (tab === 'report') target.report = v
      if (tab === 'official') target.official = v
    })
  }

  const currentText = doc ? (tab === 'plan' ? doc.plan : tab === 'report' ? doc.report : doc.official) : ''
  const tabTitle = tab === 'plan' ? '계획서' : tab === 'report' ? '결과보고서' : '결과공문'

  return (
    <div className="space-y-4">
      <div className="grid gap-4 lg:grid-cols-[340px_1fr]">
        <div className="space-y-3">
          <Card className="p-3">
            <button className="btn-primary w-full" onClick={() => setOpen(true)}>
              <Icon name="sparkle" size={15} /> 3단 문서 새로 만들기
            </button>
            <p className="mt-2 px-1 text-[11.5px] leading-relaxed text-ink-400">
              계획서를 한 번 쓰면 결과보고서와 결과공문 초안이 자동으로 이어집니다. 문서번호는 승인 시 자동 채번됩니다.
            </p>
          </Card>

          <div className="space-y-2">
            {state.docs.map((d) => (
              <button
                key={d.id}
                onClick={() => setSelectedId(d.id)}
                className={cx(
                  'w-full rounded-2xl border bg-white px-4 py-3.5 text-left transition',
                  doc?.id === d.id ? 'border-brand-300 shadow-card ring-1 ring-brand-200' : 'border-ink-200/70 hover:border-ink-300',
                )}
              >
                <div className="flex items-center justify-between gap-2">
                  <Chip tone="accent">{d.category}</Chip>
                  <span className="text-[11px] text-ink-400">{fmtKR(d.createdAt)}</span>
                </div>
                <p className="mt-1.5 line-clamp-2 text-[13.5px] font-semibold leading-snug text-ink-900">{d.title}</p>
                <p className="mt-1 text-[11px] text-ink-400">{d.no}</p>
                <div className="mt-2 flex items-center gap-1">
                  {STEPS.map((s, i) => (
                    <span key={s} className={cx('h-1 flex-1 rounded-full', i < d.status ? 'bg-brand-500' : 'bg-ink-100')} />
                  ))}
                </div>
                <p className="mt-1.5 text-[11px] font-semibold text-ink-500">
                  {d.status}/7 · {STEPS[Math.min(d.status - 1, 6)]}
                </p>
              </button>
            ))}
            {state.docs.length === 0 && <Empty title="문서가 없습니다" sub="3단 문서 새로 만들기로 첫 문서를 만들어 보세요." />}
          </div>
        </div>

        <div className="min-w-0 space-y-4">
          {doc ? (
            <>
              <Card className="card-pad">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <div className="flex items-center gap-2">
                      <Chip tone="accent">{doc.category}</Chip>
                      <span className="text-[12px] font-semibold text-ink-500">{doc.no}</span>
                    </div>
                    <h2 className="mt-1.5 text-[19px] font-bold leading-snug text-ink-900">{doc.title}</h2>
                    <p className="mt-1 text-[12px] text-ink-400">기안 {fmtKR(doc.createdAt)} · 작성 사무국장 · 승인 시설장</p>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    <button className="btn-ghost btn-xs" onClick={() => setPrinting(true)}>
                      <Icon name="printer" size={13} /> 인쇄 미리보기
                    </button>
                    <button
                      className="btn-ghost btn-xs"
                      onClick={() => {
                        const blob = new Blob([`${doc.title}\n\n[계획서]\n${doc.plan}\n\n[결과보고서]\n${doc.report}\n\n[결과공문]\n${doc.official}`], { type: 'text/plain;charset=utf-8' })
                        const url = URL.createObjectURL(blob)
                        const a = document.createElement('a')
                        a.href = url
                        a.download = `${doc.no}_${doc.title}.txt`
                        a.click()
                        URL.revokeObjectURL(url)
                      }}
                    >
                      <Icon name="download" size={13} /> 내려받기
                    </button>
                    <button
                      className="btn-soft btn-xs"
                      onClick={() =>
                        update((d) => {
                          const t = d.docs.find((x) => x.id === doc.id)
                          if (t && t.status < 7) t.status += 1
                        })
                      }
                    >
                      다음 단계로 <Icon name="arrow" size={12} />
                    </button>
                  </div>
                </div>

                <div className="mt-5 flex flex-wrap items-center gap-1.5">
                  {STEPS.map((s, i) => (
                    <div key={s} className="flex items-center gap-1.5">
                      <span
                        className={cx(
                          'flex items-center gap-1 rounded-full border px-2.5 py-1 text-[11px] font-semibold',
                          i < doc.status ? 'border-brand-200 bg-brand-50 text-brand-700' : 'border-ink-200 bg-white text-ink-400',
                        )}
                      >
                        {i < doc.status ? <Icon name="check" size={11} /> : <span className="text-[9.5px]">{i + 1}</span>}
                        {s}
                      </span>
                      {i < STEPS.length - 1 && <span className={cx('h-px w-3', i < doc.status - 1 ? 'bg-brand-300' : 'bg-ink-200')} />}
                    </div>
                  ))}
                </div>

                <div className="mt-5 flex gap-1 rounded-2xl bg-ink-100/70 p-1">
                  {([
                    { key: 'plan', label: '① 계획서' },
                    { key: 'report', label: '② 결과보고서' },
                    { key: 'official', label: '③ 결과공문' },
                  ] as const).map((t) => (
                    <button key={t.key} onClick={() => setTab(t.key)} className={cx('tab flex-1', tab === t.key && 'tab-active')}>
                      {t.label}
                    </button>
                  ))}
                </div>
              </Card>

              <Card className="card-pad">
                <SectionHead
                  title={`${tabTitle} 초안`}
                  sub="AI가 만든 초안입니다. 그대로 써도 되고, 문장을 고치면 자동 저장됩니다."
                  right={
                    <div className="flex gap-2">
                      <button
                        className="btn-ai btn-xs"
                        onClick={() => {
                          const generated = buildThreeStage({
                            title: doc.title,
                            category: doc.category,
                            date: fmtKR(doc.createdAt),
                            place: '아름다운요양원 프로그램실',
                            target: '입소 어르신 및 종사자',
                            keywords: doc.keywords,
                            resultKeywords: doc.keywords,
                            achieved: doc.done,
                            total: doc.target,
                            docNo: doc.no,
                            writer: '김○조',
                            approver: '이○훈',
                          })
                          update((d) => {
                            const t = d.docs.find((x) => x.id === doc.id)
                            if (!t) return
                            t.plan = generated.plan
                            t.report = generated.report
                            t.official = generated.official
                          })
                          setFlash('3단 문서를 다시 생성했습니다.')
                        }}
                      >
                        <Icon name="sparkle" size={12} /> 3단 다시 생성
                      </button>
                      <button
                        className="btn-ghost btn-xs"
                        onClick={() => {
                          navigator.clipboard?.writeText(currentText)
                          setFlash('현재 탭의 문안을 복사했습니다.')
                        }}
                      >
                        복사
                      </button>
                    </div>
                  }
                />
                <div className="mt-4">
                  <TextArea rows={22} value={currentText} onChange={setText} placeholder="3단 다시 생성을 누르면 초안이 채워집니다." />
                </div>
                <div className="mt-3 rounded-xl bg-ink-50 px-4 py-3 text-[11.5px] leading-relaxed text-ink-500">
                  · 결과보고서의 달성률은 계획 인원 대비 실시 인원으로 계산됩니다. 지금 값: {doc.done}/{doc.target}
                  <br />· 공문은 시설장 명의로 나가며, 발행하면 해당 지표 증빙함에 자동 귀속됩니다.
                </div>
              </Card>
            </>
          ) : (
            <Empty title="문서를 선택하세요" sub="왼쪽에서 문서를 고르거나 새로 만들어 주세요." />
          )}
        </div>
      </div>

      <NewDocModal open={open} onClose={() => setOpen(false)} onCreated={(id) => setSelectedId(id)} />

      <PrintLayer open={printing} onDone={() => setPrinting(false)}>
        <div className="mx-auto max-w-[760px] bg-white p-10 text-[12px] leading-relaxed text-black">
          <div className="mb-6 border-b-2 border-black pb-3 text-center">
            <h1 className="text-[20px] font-bold">{doc?.title}</h1>
            <p className="mt-1 text-[11px]">문서번호 {doc?.no} · {tabTitle}</p>
          </div>
          <pre className="whitespace-pre-wrap font-sans text-[12px] leading-[1.9]">{currentText}</pre>
        </div>
      </PrintLayer>
    </div>
  )
}

function NewDocModal({ open, onClose, onCreated }: { open: boolean; onClose: () => void; onCreated: (id: string) => void }) {
  const { state, update, setFlash } = useStore()
  const [form, setForm] = useState({
    title: '',
    category: '직원교육',
    date: todayISO(),
    place: '아름다운요양원 프로그램실',
    target: '입소 어르신 9명 및 종사자',
    keywords: '',
    resultKeywords: '',
    achieved: 9,
    total: 9,
  })

  const nextNo = useMemo(() => {
    const year = new Date().getFullYear()
    let seq = state.docs.filter((d) => d.category === form.category).length + 1
    let candidate = suggestDocNumber(form.category, seq, year)
    while (state.docs.some((d) => d.no === candidate)) {
      seq += 1
      candidate = suggestDocNumber(form.category, seq, year)
    }
    return candidate
  }, [form.category, state.docs])

  const create = () => {
    if (!form.title.trim()) {
      setFlash('문서 제목을 먼저 적어 주세요.')
      return
    }
    const generated = buildThreeStage({
      ...form,
      date: fmtKR(form.date),
      docNo: nextNo,
      writer: '김○조',
      approver: '이○훈',
    })
    const id = `doc-${Date.now()}`
    update((d) => {
      d.docs.unshift({
        id,
        no: nextNo,
        category: form.category,
        title: form.title,
        status: 2,
        createdAt: form.date,
        keywords: form.keywords || form.title,
        plan: generated.plan,
        report: generated.report,
        official: generated.official,
        done: form.achieved,
        target: form.total,
      })
    })
    onCreated(id)
    setForm({ ...form, title: '', keywords: '', resultKeywords: '' })
    onClose()
    setFlash('3단 문서 초안을 만들었습니다. 계획서부터 확인해 보세요.')
  }

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="계획서 → 결과보고서 → 결과공문 자동 생성"
      sub="제목과 키워드만 넣으면 세 단계 문서 초안이 한 번에 만들어집니다."
      footer={
        <div className="flex justify-end gap-2">
          <button className="btn-ghost" onClick={onClose}>취소</button>
          <button className="btn-primary" onClick={create}>
            <Icon name="sparkle" size={14} /> 3단 문서 생성
          </button>
        </div>
      }
    >
      <div className="grid gap-3 sm:grid-cols-2">
        <Field label="문서 제목" className="sm:col-span-2">
          <input className="field" value={form.title} placeholder="예: 2027년 1분기 운영위원회의" onChange={(e) => setForm({ ...form, title: e.target.value })} />
        </Field>
        <Field label="분류">
          <select className="field" value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })}>
            {CATEGORIES.map((c) => (
              <option key={c}>{c}</option>
            ))}
          </select>
        </Field>
        <Field label="실시일">
          <input type="date" className="field" value={form.date} onChange={(e) => setForm({ ...form, date: e.target.value })} />
        </Field>
        <Field label="장소">
          <input className="field" value={form.place} onChange={(e) => setForm({ ...form, place: e.target.value })} />
        </Field>
        <Field label="대상">
          <input className="field" value={form.target} onChange={(e) => setForm({ ...form, target: e.target.value })} />
        </Field>
        <Field label="계획 인원">
          <input type="number" className="field" value={form.total} onChange={(e) => setForm({ ...form, total: Number(e.target.value) })} />
        </Field>
        <Field label="실시 인원">
          <input type="number" className="field" value={form.achieved} onChange={(e) => setForm({ ...form, achieved: Number(e.target.value) })} />
        </Field>
        <Field label="계획 키워드" className="sm:col-span-2" hint="쉼표로 구분하면 항목으로 나뉩니다.">
          <TextArea rows={2} value={form.keywords} onChange={(v) => setForm({ ...form, keywords: v })} placeholder="예: 1분기 회의, 급여제공 결과 보고, 2027년 사업계획 점검" />
        </Field>
        <Field label="실시 결과 키워드" className="sm:col-span-2">
          <TextArea rows={2} value={form.resultKeywords} onChange={(v) => setForm({ ...form, resultKeywords: v })} placeholder="예: 위원 4명 참석, 3개 안건 의결, 보호자 대표 의견 반영" />
        </Field>
      </div>
      <div className="mt-3 rounded-xl bg-accent-50 px-4 py-3 text-[12px] text-accent-700">
        생성될 문서번호: <b>{nextNo}</b> · 분류 {form.category}
      </div>
    </Modal>
  )
}
