import { useState } from 'react'
import { useStore } from '../lib/store'
import { INDICATORS, IND_STYLE, indicatorState, indicatorSummary } from '../lib/indicators'
import { fmtKR, todayISO } from '../lib/date'
import { Card, Chip, SectionHead, Segmented, cx } from '../components/ui'
import { Icon } from '../components/icons'
import { PrintLayer } from '../components/PrintLayer'

export default function Reports() {
  const { state, flash } = useStore()
  const [kind, setKind] = useState<'check' | 'care'>('check')
  const [printing, setPrinting] = useState(false)
  const [notice, setNotice] = useState('')
  const summary = indicatorSummary(state)

  const doPrint = () => {
    setPrinting(true)
    setNotice('인쇄 창이 열리면 "PDF로 저장"을 선택하면 그대로 파일로 남길 수 있습니다.')
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Segmented
          value={kind}
          onChange={setKind}
          options={[
            { value: 'check', label: '평가사전준비자료' },
            { value: 'care', label: '급여제공기록지' },
          ]}
        />
        <div className="flex items-center gap-2">
          <Chip tone="brand">예상 점수 {summary.expected}점 / 100점</Chip>
          <button className="btn-primary" onClick={doPrint}>
            <Icon name="printer" size={15} /> 인쇄 / PDF 미리보기
          </button>
        </div>
      </div>

      {notice && <div className="rounded-xl border border-accent-200 bg-accent-50 px-4 py-3 text-[12.5px] text-accent-700">{notice}</div>}

      <div className="rounded-2xl bg-white/40 p-0 sm:p-4">
        <div className="print-sheet mx-auto max-w-[900px] rounded-2xl border border-ink-200 bg-white p-6 shadow-card sm:p-10">
          {kind === 'check' ? <CheckSheet /> : <CareSheet />}
        </div>
      </div>

      <PrintLayer open={printing} onDone={() => setPrinting(false)}>
        <div className="mx-auto max-w-[820px] bg-white p-2 text-black">
          {kind === 'check' ? <CheckSheet print /> : <CareSheet print />}
        </div>
      </PrintLayer>
    </div>
  )
}

function Head({ title, sub, print }: { title: string; sub: string; print?: boolean }) {
  const { state } = useStore()
  return (
    <div className={cx('border-b-2 border-ink-900 pb-4', print && 'border-black')}>
      <div className="flex items-center justify-between">
        <span className="text-[11px] font-semibold tracking-[0.2em] text-ink-500">AREUMDAUN CARE HOME</span>
        <span className="text-[11px] text-ink-500">{state.settings.facilityName}</span>
      </div>
      <h1 className="mt-3 text-center text-[24px] font-bold tracking-[0.2em]">{title}</h1>
      <p className="mt-1 text-center text-[11.5px] text-ink-500">{sub}</p>
    </div>
  )
}

function SignRow({ print }: { print?: boolean }) {
  const { state } = useStore()
  return (
    <table className={cx('mt-4 w-full border border-ink-300 text-center text-[11px]', print && 'border-black')}>
      <tbody>
        <tr>
          <th className="w-[14%] border border-ink-300 bg-ink-50 py-2 font-semibold">구 분</th>
          {['작 성', '검 토', '승 인'].map((h) => (
            <th key={h} className="border border-ink-300 bg-ink-50 py-2 font-semibold">{h}</th>
          ))}
        </tr>
        <tr>
          <td className="border border-ink-300 py-2 font-semibold">성 명</td>
          {[state.settings.director, '', '이○훈'].map((n, i) => (
            <td key={i} className="h-14 border border-ink-300">{n}</td>
          ))}
        </tr>
        <tr>
          <td className="border border-ink-300 py-2 font-semibold">서 명</td>
          {[0, 1, 2].map((i) => (
            <td key={i} className="h-14 border border-ink-300 text-ink-300">(서명)</td>
          ))}
        </tr>
      </tbody>
    </table>
  )
}

function CheckSheet({ print }: { print?: boolean }) {
  const { state } = useStore()
  const summary = indicatorSummary(state)
  const areas = ['기관운영', '수급자존중', '서비스제공', '서비스결과']

  return (
    <div>
      <Head title="평가 사전준비자료" sub={`2025년 노인요양공동생활가정 평가매뉴얼 40지표 · 출력일 ${fmtKR(todayISO())}`} print={print} />

      <table className={cx('mt-5 w-full border border-ink-300 text-[11.5px]', print && 'border-black')}>
        <tbody>
          <tr>
            <th className="w-[16%] border border-ink-300 bg-ink-50 px-2 py-1.5 text-left font-semibold">기관명</th>
            <td className="border border-ink-300 px-2 py-1.5">{state.settings.facilityName}</td>
            <th className="w-[16%] border border-ink-300 bg-ink-50 px-2 py-1.5 text-left font-semibold">정 원</th>
            <td className="border border-ink-300 px-2 py-1.5">{state.settings.capacity}명 (현원 {state.residents.length}명)</td>
          </tr>
          <tr>
            <th className="border border-ink-300 bg-ink-50 px-2 py-1.5 text-left font-semibold">시설장</th>
            <td className="border border-ink-300 px-2 py-1.5">{state.settings.director}</td>
            <th className="border border-ink-300 bg-ink-50 px-2 py-1.5 text-left font-semibold">평가 구분</th>
            <td className="border border-ink-300 px-2 py-1.5">2026년 장기요양기관 평가(노인요양공동생활가정)</td>
          </tr>
        </tbody>
      </table>

      <SignRow print={print} />

      {areas.map((area) => {
        const list = INDICATORS.filter((i) => i.area === area)
        return (
          <div key={area} className="mt-5">
            <p className="mb-1 text-[12px] font-bold">{area} <span className="font-normal text-ink-400">({list.length}개 지표 · {list.reduce((s, i) => s + i.points, 0)}점)</span></p>
            <table className={cx('w-full border-collapse text-[10.5px]', print && 'text-black')}>
              <thead>
                <tr className="bg-ink-50">
                  <th className="border border-ink-300 px-1.5 py-1">번호</th>
                  <th className="border border-ink-300 px-1.5 py-1 text-left">지표명</th>
                  <th className="border border-ink-300 px-1.5 py-1">배점</th>
                  <th className="border border-ink-300 px-1.5 py-1">확인주기</th>
                  <th className="border border-ink-300 px-1.5 py-1">담당</th>
                  <th className="border border-ink-300 px-1.5 py-1">증빙 서식</th>
                  <th className="border border-ink-300 px-1.5 py-1">판정</th>
                </tr>
              </thead>
              <tbody>
                {list.map((i) => {
                  const st = indicatorState(state, i.no)
                  return (
                    <tr key={i.no}>
                      <td className="border border-ink-300 px-1.5 py-1 text-center">{i.no}</td>
                      <td className="border border-ink-300 px-1.5 py-1">{i.name}</td>
                      <td className="border border-ink-300 px-1.5 py-1 text-center">{i.points}</td>
                      <td className="border border-ink-300 px-1.5 py-1 text-center">{i.period}</td>
                      <td className="border border-ink-300 px-1.5 py-1 text-center">{i.owner}</td>
                      <td className="border border-ink-300 px-1.5 py-1">{i.name} 관련 기록·서식</td>
                      <td className="border border-ink-300 px-1.5 py-1 text-center">{IND_STYLE[st].label}</td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        )
      })}

      <table className={cx('mt-5 w-full border border-ink-300 text-[11.5px]', print && 'border-black')}>
        <tbody>
          <tr>
            <th className="border border-ink-300 bg-ink-50 px-2 py-2 text-left font-semibold">자동 충족</th>
            <td className="border border-ink-300 px-2 py-2">{summary.counts.auto}개 지표 / {summary.autoPoints}점</td>
            <th className="border border-ink-300 bg-ink-50 px-2 py-2 text-left font-semibold">진행 중</th>
            <td className="border border-ink-300 px-2 py-2">{summary.counts.progress}개 지표</td>
            <th className="border border-ink-300 bg-ink-50 px-2 py-2 text-left font-semibold">예상 점수</th>
            <td className="border border-ink-300 px-2 py-2 font-bold">{summary.expected}점</td>
          </tr>
        </tbody>
      </table>

      <p className="mt-4 text-[10.5px] leading-relaxed text-ink-500">
        ※ 위 판정은 시스템에 입력된 기록을 기준으로 자동 산출한 참고값입니다. 평가 시에는 증빙 원본과 대조하여 최종 확인합니다.
        <br />※ 모든 인명·연락처는 교육·시연용 더미 데이터입니다.
      </p>
    </div>
  )
}

function CareSheet({ print }: { print?: boolean }) {
  const { state } = useStore()
  const today = todayISO()

  return (
    <div>
      <Head title="급여제공 기록지" sub={`일일 돌봄 기록 · ${fmtKR(today)} · 작성 요양보호사`} print={print} />

      <table className={cx('mt-5 w-full border border-ink-300 text-[10.5px]', print && 'border-black')}>
        <thead>
          <tr className="bg-ink-50">
            <th className="border border-ink-300 px-1.5 py-1.5">호실</th>
            <th className="border border-ink-300 px-1.5 py-1.5">성명</th>
            <th className="border border-ink-300 px-1.5 py-1.5">등급</th>
            <th className="border border-ink-300 px-1.5 py-1.5">체위변경</th>
            <th className="border border-ink-300 px-1.5 py-1.5">피부·욕창</th>
            <th className="border border-ink-300 px-1.5 py-1.5">식사(섭취량)</th>
            <th className="border border-ink-300 px-1.5 py-1.5">배설</th>
            <th className="border border-ink-300 px-1.5 py-1.5">특이사항</th>
            <th className="border border-ink-300 px-1.5 py-1.5">서명</th>
          </tr>
        </thead>
        <tbody>
          {state.residents.map((r) => {
            const c = state.care.find((x) => x.residentId === r.id && x.date === today)
            return (
              <tr key={r.id}>
                <td className="border border-ink-300 px-1.5 py-2 text-center">{r.room}</td>
                <td className="border border-ink-300 px-1.5 py-2 text-center font-semibold">{r.name}</td>
                <td className="border border-ink-300 px-1.5 py-2 text-center">{r.grade}</td>
                <td className="border border-ink-300 px-1.5 py-2">{c?.position || ''}</td>
                <td className="border border-ink-300 px-1.5 py-2">{c?.skin || ''}</td>
                <td className="border border-ink-300 px-1.5 py-2">{c?.intake || ''}</td>
                <td className="border border-ink-300 px-1.5 py-2">{c?.stool || ''}</td>
                <td className="border border-ink-300 px-1.5 py-2">{c?.memo || ''}</td>
                <td className="border border-ink-300 px-1.5 py-2 text-center text-ink-300">{c ? '(서명)' : ''}</td>
              </tr>
            )
          })}
        </tbody>
      </table>

      <div className="mt-4 grid gap-2 text-[10.5px] text-ink-600 sm:grid-cols-3">
        <div className={cx('rounded border border-ink-300 px-3 py-2', print && 'border-black')}>
          <b>특이사항 요약</b>
          <p className="mt-1 leading-relaxed">
            {state.nursing[0]?.observation?.slice(0, 60) || '오늘 등록된 간호 특이사항이 없습니다.'}
          </p>
        </div>
        <div className={cx('rounded border border-ink-300 px-3 py-2', print && 'border-black')}>
          <b>야간 인수인계</b>
          <p className="mt-1 leading-relaxed">야간 순회 3회 실시, 낙상 없음. 어1 체위변경 2시간 간격 유지.</p>
        </div>
        <div className={cx('rounded border border-ink-300 px-3 py-2', print && 'border-black')}>
          <b>확인자</b>
          <p className="mt-1 leading-relaxed">간호조무사 {state.staff.find((s) => s.role === '간호조무사')?.name} (서명)</p>
        </div>
      </div>

      <p className="mt-4 text-[10.5px] text-ink-500">
        ※ 본 기록지는 공단 제출용 서식과 동일한 항목 구성으로 출력됩니다. 실제 값은 일지 화면에서 입력한 내용이 그대로 반영됩니다.
      </p>
    </div>
  )
}
