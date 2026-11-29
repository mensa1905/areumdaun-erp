import { useState } from 'react'
import { useStore } from '../lib/store'
import { Card, Chip, Field, SectionHead, cx } from '../components/ui'
import { Icon } from '../components/icons'
import { fmtKR } from '../lib/date'

export default function Settings() {
  const { state, update, reset, setFlash, lastSaved } = useStore()
  const [confirmText, setConfirmText] = useState('')

  const exportJson = () => {
    const blob = new Blob([JSON.stringify(state, null, 2)], { type: 'application/json' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `areumdaun-erp-backup-${new Date().toISOString().slice(0, 10)}.json`
    a.click()
    URL.revokeObjectURL(url)
    setFlash('현재 데이터를 JSON으로 내려받았습니다.')
  }

  const storageSize = (() => {
    try {
      return Math.round((localStorage.getItem('areumdaun-erp-v1') || '').length / 1024)
    } catch {
      return 0
    }
  })()

  return (
    <div className="grid gap-4 lg:grid-cols-2">
      <Card className="card-pad">
        <SectionHead title="기관 정보" sub="출력 서식과 공문에 사용되는 기본 정보입니다." />
        <div className="mt-4 grid gap-3 sm:grid-cols-2">
          <Field label="기관명">
            <input className="field" value={state.settings.facilityName} onChange={(e) => update((d) => { d.settings.facilityName = e.target.value })} />
          </Field>
          <Field label="시설장">
            <input className="field" value={state.settings.director} onChange={(e) => update((d) => { d.settings.director = e.target.value })} />
          </Field>
          <Field label="정원">
            <input type="number" className="field" value={state.settings.capacity} onChange={(e) => update((d) => { d.settings.capacity = Number(e.target.value) })} />
          </Field>
          <Field label="현원">
            <input className="field" value={`${state.residents.length}명`} readOnly />
          </Field>
        </div>
      </Card>

      <Card className="card-pad">
        <SectionHead title="데이터·백업" sub={`브라우저 저장소(localStorage)에 자동 저장됩니다 · 현재 약 ${storageSize}KB · 마지막 저장 ${lastSaved || '—'}`} />
        <div className="mt-4 space-y-2.5">
          <button className="btn-ghost w-full justify-start" onClick={exportJson}>
            <Icon name="download" size={15} /> 현재 데이터 JSON으로 내려받기
          </button>
          <div className="rounded-xl border border-ink-200 bg-ink-50 px-4 py-3 text-[12px] leading-relaxed text-ink-500">
            실제 도입 시에는 Supabase(Postgres)로 이전하며, 직책별 접근을 DB에서 차단하고 모든 변경을 5년간 감사로그로 남깁니다.
          </div>
        </div>
      </Card>

      <Card className="card-pad">
        <SectionHead title="초기 더미로 리셋" sub="어1~어9·직1~직8·보1~보9 가상 데이터로 되돌립니다. 입력한 내용은 사라집니다." />
        <div className="mt-4">
          <Field label="확인을 위해 RESET 을 입력하세요">
            <input className="field" value={confirmText} onChange={(e) => setConfirmText(e.target.value)} placeholder="RESET" />
          </Field>
          <button
            className={cx('btn mt-3 w-full', confirmText === 'RESET' ? 'bg-danger-600 text-white hover:bg-danger-700' : 'cursor-not-allowed bg-ink-100 text-ink-400')}
            disabled={confirmText !== 'RESET'}
            onClick={() => {
              reset()
              setConfirmText('')
            }}
          >
            <Icon name="reset" size={15} /> 초기 더미로 리셋
          </button>
        </div>
      </Card>

      <Card className="card-pad">
        <SectionHead title="이 시제품에 대하여" sub="아름다운요양원 기록·평가 ERP v1" />
        <div className="mt-4 space-y-3 text-[12.5px] leading-relaxed text-ink-600">
          <div className="flex flex-wrap gap-1.5">
            <Chip tone="brand">v1.0.0</Chip>
            <Chip>React · TypeScript · Tailwind</Chip>
            <Chip>GitHub mensa1905/areumdaun-erp</Chip>
            <Chip>기준일 {fmtKR(state.settings.seededAt)}</Chip>
          </div>
          <p>
            <b className="text-ink-800">실정보가 없습니다.</b> 입소 어르신·직원·보호자는 모두 가상 인물이며, 이름은 가운데 글자를 ○로 가렸습니다.
            실제 주민등록번호·연락처·주소는 어디에도 들어 있지 않습니다.
          </p>
          <p>
            <b className="text-ink-800">설계 근거.</b> 2025년 노인요양공동생활가정 평가매뉴얼 40지표 100점, 케어포·실버케어투데이 실사용 비교,
            MYBOX 평가 서류 78종을 기준으로 만들었습니다. 상위 설계는 저장소의 <code className="rounded bg-ink-100 px-1">MASTER_SPEC.md</code>에 있습니다.
          </p>
          <p>
            <b className="text-ink-800">검토 요청.</b> 화면에서 직접 눌러 보고, 어색한 곳·빠진 기록·권한이 잘못된 곳을 말씀해 주시면 다음 판에 반영합니다.
          </p>
        </div>
      </Card>
    </div>
  )
}
