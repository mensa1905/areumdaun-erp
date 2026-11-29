/**
 * AI 도우미 — 시제품용 문장 생성기.
 * 외부 API 없이, 입력된 키워드·체크항목·이전 회차 수치를 바탕으로
 * 장기요양 평가 기록체 문장을 즉시 만든다. (모두 로컬 실행)
 */

function hash(s: string): number {
  let h = 0
  for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) % 100000
  return h
}

function pick<T>(arr: T[], seed: string): T {
  return arr[hash(seed) % arr.length]
}

const CONNECTORS = ['또한', '아울러', '이와 함께', '이에 따라']

export interface PolishCtx {
  resident?: string
  kind?: string
}

/** 키워드·구어체 메모를 평가 기록체 문장으로 다듬는다 */
export function polishText(raw: string, ctx: PolishCtx = {}, variant = 0): string {
  const text = raw.trim()
  const seedBase = `${text}#${variant}`
  if (!text) {
    return '먼저 관찰한 내용이나 키워드를 한두 단어라도 적어 주세요. 예: "식사량 줄고 기침 잦음, 오후 어지럼 호소"'
  }
  const chunks = text
    .split(/[,·\n]| 그리고 | 근데 | 및 /)
    .map((s) => s.trim())
    .filter(Boolean)

  const subject = ctx.resident ? `${ctx.resident} 대상자는` : '대상자는'
  const opening = pick(
    [
      '금일 돌봄을 제공하며 상태를 관찰한 결과,',
      '계획된 급여를 제공한 후 상태를 확인한 결과,',
      '일과 중 대상자의 상태를 지속적으로 관찰한 결과,',
      '오전·오후 두 차례에 걸쳐 대상자의 상태를 확인한 결과,',
    ],
    seedBase,
  )

  const sentenceFor = (chunk: string, i: number): string => {
    const c = chunk.replace(/[.。]$/, '')
    if (/통증|아프|아파|쑤시/.test(c)) return `${c} 상태를 호소하여 통증 정도를 확인하고, 편안한 체위를 제공하여 안정을 도모함.`
    if (/식사|식사량|섭취|기침|연하/.test(c)) return `${c} 소견이 관찰되어 식사 형태와 섭취량을 조정하고, 식후 상체 거상 및 구강 청결을 실시함.`
    if (/수면|잠|야간|각성/.test(c)) return `${c} 양상이 확인되어 야간 순회 시 상태를 재확인하고, 수면 환경(조명·소음)을 정돈함.`
    if (/배변|변비|설사|소변|도뇨/.test(c)) return `${c} 소견에 대해 배설 양상과 횟수를 기록하고, 수분 섭취를 권장하며 필요 시 간호조무사에게 보고함.`
    if (/낙상|넘어|어지럼|균형/.test(c)) return `${c} 내용을 확인하여 낙상 위험 요인을 점검하고, 이동 시 부축 및 주변 환경 정비를 실시함.`
    if (/피부|발적|욕창|붉/.test(c)) return `${c} 소견이 있어 해당 부위를 관찰하고 체위변경 주기를 준수하였으며, 보습과 피부 청결을 유지함.`
    if (/기분|우울|불안|초조|말벗/.test(c)) return `${c} 정서 상태가 관찰되어 말벗과 정서 지원을 제공하고, 안정을 취하실 수 있도록 도움.`
    if (/보호자|가족|면회|상담/.test(c)) return `${c}에 관하여 보호자와 의견을 나누고, 확인된 사항을 급여제공계획에 반영하기로 함.`
    return `${c} 사항을 확인하였으며, 대상자의 반응을 살피며 필요한 돌봄을 제공함.`
  }

  const body = chunks.slice(0, 6).map((c, i) => `${i > 0 ? pick(CONNECTORS, c + i) + ' ' : ''}${sentenceFor(c, i)}`).join(' ')
  const closing = pick(
    [
      '이상 소견 발생 시 즉시 보고하고, 다음 근무자에게 인수인계할 예정임.',
      '현재 상태 안정적으로 유지되고 있으며, 주기적으로 재관찰할 예정임.',
      '변화 양상이 지속될 경우 간호조무사 확인 후 급여제공계획을 재검토할 예정임.',
      '보호자께 금일 상태를 안내하였으며, 추가 확인이 필요한 사항은 내일 이어서 관찰할 예정임.',
    ],
    seedBase + (ctx.kind || ''),
  )

  return `${subject} ${opening} ${body} ${closing}`
}

/** 체크항목 기반 자동작성 */
export function composeFromChecks(checks: string[], ctx: PolishCtx = {}, variant = 0): string {
  if (checks.length === 0) {
    return '체크된 항목이 없습니다. 아래 선택 항목에서 해당되는 것을 먼저 체크해 주세요.'
  }
  const subject = ctx.resident ? `${ctx.resident} 대상자에 대하여` : '대상자에 대하여'
  const lines = checks.map((c, i) => `${i + 1}) ${c} — 확인 및 조치 완료함.`)
  const closer = pick(
    [
      '제공 후 대상자의 반응은 전반적으로 양호하였으며, 특이 소견 발생 시 즉시 보고하도록 함.',
      '제공 과정에서 대상자가 편안해하셨으며, 다음 회차에도 동일하게 진행하기로 함.',
      '모든 항목을 계획대로 이행하였고, 미흡한 부분은 다음 근무 시 보완할 예정임.',
    ],
    checks.join('') + variant,
  )
  return `${subject} 아래 항목을 중심으로 급여를 제공하였음. ${lines.join(' ')} ${closer}`
}

export interface ScoreSnapshot {
  at: string
  fall: number
  pressure: number
  cognition: number
}

/** 이전 회차 비교요약 */
export function compareSummary(current: ScoreSnapshot, previous?: ScoreSnapshot): string {
  if (!previous) {
    return '이전 회차 기록이 없어 비교 요약을 만들 수 없습니다. 이번 평가를 첫 회차로 저장하면 다음 회차부터 변화 양상을 자동으로 정리해 드립니다.'
  }
  const describe = (label: string, now: number, before: number, higherIsWorse = true) => {
    const diff = now - before
    if (diff === 0) return `${label}은(는) ${now}점으로 직전 회차와 동일하게 유지됨`
    const worse = higherIsWorse ? diff > 0 : diff < 0
    const word = Math.abs(diff) >= 4 ? '뚜렷하게' : '다소'
    return `${label}은(는) ${before}점에서 ${now}점으로 ${Math.abs(diff)}점 ${diff > 0 ? '증가' : '감소'}하여 ${worse ? `${word} 악화` : `${word} 개선`}된 양상임`
  }
  const parts = [
    describe('낙상위험도', current.fall, previous.fall),
    describe('욕창위험도', current.pressure, previous.pressure),
    describe('인지평가', current.cognition, previous.cognition),
  ]
  const worst = [
    { label: '낙상', delta: current.fall - previous.fall },
    { label: '욕창', delta: current.pressure - previous.pressure },
    { label: '인지', delta: current.cognition - previous.cognition },
  ].sort((a, b) => b.delta - a.delta)[0]

  const action =
    worst.delta > 0
      ? `따라서 ${worst.label} 영역을 중심으로 관찰 주기를 단축하고, 다음 평가 전까지 급여제공계획에 예방 활동을 보강할 것을 권고함.`
      : '전반적으로 상태가 유지 또는 개선되어 현재의 급여제공계획을 지속하되, 정기 관찰을 이어갈 것을 권고함.'

  return `직전 회차(${previous.at})와 비교한 결과, ${parts.join('. ')}. ${action}`
}

export interface ThreeStageInput {
  title: string
  category: string
  date: string
  place: string
  target: string
  keywords: string
  resultKeywords: string
  achieved: number
  total: number
  docNo: string
  writer: string
  approver: string
}

export interface ThreeStageOutput {
  plan: string
  report: string
  official: string
}

function kwList(s: string): string[] {
  return s
    .split(/[,·\n]/)
    .map((x) => x.trim())
    .filter(Boolean)
}

export function buildThreeStage(input: ThreeStageInput): ThreeStageOutput {
  const kws = kwList(input.keywords)
  const rkws = kwList(input.resultKeywords)
  const rate = input.total > 0 ? Math.round((input.achieved / input.total) * 100) : 0
  const list = (arr: string[], fallback: string | string[]): string[] =>
    arr.length ? arr : Array.isArray(fallback) ? fallback : [fallback]
  const bullets = (arr: string[]) => arr.map((k, i) => `  ${i + 1}. ${k}`).join('\n')

  const plan = `【계획서】

문서번호: ${input.docNo}
기안일: ${input.date}
기안자: ${input.writer}
결재: ${input.approver}

1. 사업 개요
  가. 사업명: ${input.title}
  나. 분류: ${input.category}
  다. 실시 일시: ${input.date}
  라. 실시 장소: ${input.place}
  마. 대상: ${input.target}

2. 목적
  본 사업은 노인요양공동생활가정 평가매뉴얼의 관련 지표 이행을 위해 계획되었으며, 입소 어르신의 안전과 권익을 지키고 기관 운영의 투명성을 확보하는 데 목적이 있음.

3. 추진 내용
${bullets(list(kws, '세부 추진 내용을 확정하여 시행함'))}

4. 일정
  가. 준비: 실시 7일 전 계획 확정 및 대상자 안내
  나. 실시: ${input.date}
  다. 결과 정리: 실시 후 3일 이내 결과보고서 작성

5. 소요 예산
  금액: 자체 부담(예산 범위 내 집행), 집행 내역은 증빙과 함께 보관함.

6. 기대 효과
  가. 관련 평가지표의 기록·증빙 확보
  나. 입소 어르신과 종사자의 안전 의식 향상
  다. 실시 결과를 다음 계획에 반영하여 지속적 개선 도모

7. 평가 방법
  참석률과 이행률을 산출하고, 미흡 사항은 원인을 분석하여 보완 계획을 수립함.

붙임: 참석자 명단, 실시 사진, 서명부 각 1부. 끝.`

  const report = `【결과보고서】

문서번호: ${input.docNo}
보고일: ${input.date}
작성자: ${input.writer}
보고 대상: ${input.approver}

1. 실시 개요
  가. 사업명: ${input.title}
  나. 실시 일시: ${input.date}
  라. 실시 장소: ${input.place}
  마. 대상 및 참석: ${input.target} (계획 ${input.total}명 중 ${input.achieved}명 참석, 달성률 ${rate}%)

2. 주요 실시 내용
${bullets(list(rkws, kws.slice(0, 3).length ? kws.slice(0, 3) : ['계획한 내용을 계획서에 따라 실시함']))}

3. 달성 결과
  가. 계획 대비 달성률: ${rate}% (${input.achieved}/${input.total})
  나. 참석자 반응: 전반적으로 긍정적이었으며, 이해도와 참여도가 양호하였음.
  다. 특이사항: 안전사고 없이 종료되었으며, 현장 의견은 아래와 같이 반영하기로 함.

4. 평가 및 개선
  가. 잘된 점: 대상자 참여도가 높았고 실시 절차가 계획대로 진행됨.
  나. 보완할 점: ${rate < 100 ? '일부 대상자 참석이 어려워 다음 회차에는 시간대를 조정할 필요가 있음.' : '계획한 인원이 모두 참석하여 일정 조정이 필요하지 않았음.'}
  다. 개선 계획: 보완 사항을 다음 계획에 반영하고, 실시 결과를 관련 지표 증빙으로 편철함.

5. 향후 계획
  반기 1회 이상 정기적으로 실시하고, 결과를 운영위원회에 보고하여 환류함.

붙임: 참석자 서명부 1부, 실시 사진 1부. 끝.`

  const official = `아름다운요양원

문서번호: ${input.docNo}
시행일: ${input.date}
수신: ${input.approver} (대표)
참조: 사무국장
제목: ${input.title} 실시 결과 보고

1. 관련: ${input.docNo} 계획서(기안 ${input.date}) 및 동 사업 결과보고서

2. 위 사업을 아래와 같이 실시 완료하였기에 결과를 보고합니다.

  가. 실시 일시: ${input.date}
  나. 실시 장소: ${input.place}
  다. 대   상: ${input.target}
  라. 달성률: ${rate}% (${input.achieved}/${input.total})
  마. 주요 결과: ${list(rkws, ['계획한 내용을 차질 없이 실시함'])[0]}

3. 동 사업의 결과는 관련 평가지표 증빙자료로 편철하여 보관하며, 미흡 사항은 보완하여 차기 계획에 반영하겠습니다.

붙임 1. 결과보고서 1부.
     2. 참석자 서명부 1부. 끝.

아름다운요양원장 ${input.writer} (관인생략)`

  return { plan, report, official }
}

export function suggestDocNumber(category: string, seq: number, year: number): string {
  const map: Record<string, string> = {
    운영위원회: '운영',
    재난훈련: '안전',
    직원교육: '인사',
    프로그램: '급여',
    시설점검: '안전',
    기타: '행정',
  }
  const code = map[category] || '행정'
  return `아름-${year}-${code}-${String(seq).padStart(4, '0')}`
}
