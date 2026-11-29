import type {
  AppState,
  CareRecord,
  CellMark,
  DocBundle,
  NursingEntry,
  ProgramEntry,
  Resident,
  ResidentRecord,
  Staff,
  TherapyEntry,
} from '../lib/types'
import { addDays, fmtKR, monthKey, pad, todayISO, weekStart, monthDays } from '../lib/date'
import { buildThreeStage } from '../lib/ai'

export const NEED_SECTIONS: { key: string; title: string; hint: string }[] = [
  { key: 'n1', title: '① 신체기능', hint: 'ADL·이동·식사·배설 등 신체 수행능력' },
  { key: 'n2', title: '② 인지기능', hint: '기억·판단·지남력·문제해결' },
  { key: 'n3', title: '③ 의사소통', hint: '청력·언어·표현 및 이해 능력' },
  { key: 'n4', title: '④ 영양·식사', hint: '저작·연하·식사량·식이 형태' },
  { key: 'n5', title: '⑤ 배설', hint: '대소변 조절·도뇨·관장 여부' },
  { key: 'n6', title: '⑥ 수면', hint: '수면 시간·야간 각성·수면 방해 요인' },
  { key: 'n7', title: '⑦ 통증', hint: '부위·양상·강도·진통제 사용' },
  { key: 'n8', title: '⑧ 정서·행동', hint: '우울·불안·초조·배회 등 정서 상태' },
  { key: 'n9', title: '⑨ 사회적 관계', hint: '가족·동료 입소자와의 교류, 여가 욕구' },
  { key: 'n10', title: '⑩ 구강·위생', hint: '구강 상태·틀니·목욕·피부 청결' },
  { key: 'n11', title: '⑪ 개별 욕구 종합', hint: '본인·보호자가 말한 가장 중요한 바람' },
]

export const FALL_ITEMS = [
  { key: 'f1', label: '최근 3개월 내 낙상 경험', options: ['없음', '1회', '2회 이상'] },
  { key: 'f2', label: '보행·이동 상태', options: ['독립', '부축 필요', '휠체어·와상'] },
  { key: 'f3', label: '인지·판단력', options: ['양호', '경도 저하', '현저 저하'] },
  { key: 'f4', label: '배뇨 문제(야간 빈뇨·실금)', options: ['없음', '가끔', '자주'] },
  { key: 'f5', label: '진정제·수면제 복용', options: ['없음', '1종', '2종 이상'] },
  { key: 'f6', label: '시력·청력 장애', options: ['없음', '한쪽', '양쪽'] },
  { key: 'f7', label: '하지 근력·균형', options: ['양호', '감소', '현저 감소'] },
]

export const PRESSURE_ITEMS = [
  { key: 'p1', label: '감각·지각 인지', options: ['완전', '약간 제한', '완전 제한'] },
  { key: 'p2', label: '습기(실금·발한)', options: ['없음', '가끔', '항상'] },
  { key: 'p3', label: '활동 상태', options: ['보행', '휠체어', '와상'] },
  { key: 'p4', label: '이동 능력', options: ['자유', '약간 제한', '완전 제한'] },
  { key: 'p5', label: '영양 상태', options: ['양호', '부족', '매우 부족'] },
  { key: 'p6', label: '마찰·전단력', options: ['없음', '경미', '심함'] },
]

export const COGNITION_ITEMS = [
  { key: 'c1', label: '단기 기억(3단어 회상)', options: ['3개', '2개', '0~1개'] },
  { key: 'c2', label: '지남력(시간·장소·사람)', options: ['모두 정확', '1~2개 오류', '대부분 오류'] },
  { key: 'c3', label: '판단·문제해결', options: ['양호', '경도 저하', '현저 저하'] },
  { key: 'c4', label: '일상 대화 이해', options: ['가능', '부분 가능', '어려움'] },
  { key: 'c5', label: '행동 증상(배회·공격·반복)', options: ['없음', '가끔', '자주'] },
]

export const SERVICE_AREAS = ['신체활동', '인지활동', '정서지원', '위생·배설', '영양·식사', '통증·욕창', '사회참여']

const RESIDENT_SEED: Resident[] = [
  {
    id: '어1',
    name: '김○순',
    sex: '여',
    birthYear: 1941,
    age: 85,
    grade: '1등급',
    room: '101호',
    admitDate: '2024-05-13',
    condition: '와상',
    tubes: ['유치도뇨관'],
    diagnosis: '뇌경색 후유증, 고혈압',
    guardian: '보1 (장남)',
    guardianPhone: '010-0000-1001',
    staffIds: ['직5'],
    note: '2시간 체위변경 대상. 도뇨관 주 1회 교환.',
  },
  {
    id: '어2',
    name: '이○자',
    sex: '여',
    birthYear: 1939,
    age: 87,
    grade: '2등급',
    room: '101호',
    admitDate: '2024-08-02',
    condition: '준와상',
    tubes: [],
    diagnosis: '파킨슨병, 골관절염',
    guardian: '보2 (장녀)',
    guardianPhone: '010-0000-1002',
    staffIds: ['직5'],
    note: '부축 보행 가능. 오후 낙상 위험 주의.',
  },
  {
    id: '어3',
    name: '박○례',
    sex: '여',
    birthYear: 1944,
    age: 82,
    grade: '1등급',
    room: '102호',
    admitDate: '2025-01-20',
    condition: '와상',
    tubes: ['L-tube'],
    diagnosis: '연하곤란, 뇌출혈 후유증',
    guardian: '보3 (차남)',
    guardianPhone: '010-0000-1003',
    staffIds: ['직6'],
    note: '경관식 1일 4회 250mL. 잔류량 확인 후 투여.',
  },
  {
    id: '어4',
    name: '최○분',
    sex: '여',
    birthYear: 1937,
    age: 89,
    grade: '3등급',
    room: '102호',
    admitDate: '2023-11-06',
    condition: '일상',
    tubes: [],
    diagnosis: '당뇨병, 백내장',
    guardian: '보4 (막내)',
    guardianPhone: '010-0000-1004',
    staffIds: ['직6'],
    note: '식후 혈당 관리. 낙상 고위험(주기 관찰).',
  },
  {
    id: '어5',
    name: '정○숙',
    sex: '여',
    birthYear: 1948,
    age: 78,
    grade: '2등급',
    room: '103호',
    admitDate: '2025-06-18',
    condition: '준와상',
    tubes: [],
    diagnosis: '류마티스 관절염',
    guardian: '보5 (장남)',
    guardianPhone: '010-0000-1005',
    staffIds: ['직7'],
    note: '관절가동범위 운동 주 5회. 통증 호소 잦음.',
  },
  {
    id: '어6',
    name: '한○희',
    sex: '여',
    birthYear: 1943,
    age: 83,
    grade: '4등급',
    room: '103호',
    admitDate: '2025-09-01',
    condition: '일상',
    tubes: [],
    diagnosis: '경도 인지장애',
    guardian: '보6 (딸)',
    guardianPhone: '010-0000-1006',
    staffIds: ['직7'],
    note: '오후 배회 경향. 인지 프로그램 참여 독려.',
  },
  {
    id: '어7',
    name: '오○남',
    sex: '여',
    birthYear: 1940,
    age: 86,
    grade: '3등급',
    room: '104호',
    admitDate: '2026-02-11',
    condition: '준와상',
    tubes: [],
    diagnosis: '고관절 골절 후유증',
    guardian: '보7 (아들)',
    guardianPhone: '010-0000-1007',
    staffIds: ['직8'],
    note: '재활 운동 격일. 보호자 상담 주기 확인 필요.',
  },
  {
    id: '어8',
    name: '윤○경',
    sex: '여',
    birthYear: 1946,
    age: 80,
    grade: '인지지원',
    room: '104호',
    admitDate: '2026-07-24',
    condition: '일상',
    tubes: [],
    diagnosis: '알츠하이머병',
    guardian: '보8 (며느리)',
    guardianPhone: '010-0000-1008',
    staffIds: ['직8'],
    note: '신규 입소 4주 주 1회 상담 대상.',
  },
  {
    id: '어9',
    name: '장○자',
    sex: '여',
    birthYear: 1950,
    age: 76,
    grade: '5등급',
    room: '105호',
    admitDate: '2026-10-30',
    condition: '일상',
    tubes: [],
    diagnosis: '척추관협착증',
    guardian: '보9 (딸)',
    guardianPhone: '010-0000-1009',
    staffIds: ['직5'],
    note: '보행 시 통증. 야간 순회 시 상태 확인.',
  },
]

const STAFF_SEED: Staff[] = [
  { id: '직1', name: '김○조', role: '시설장', startDate: '2019-03-02', shift: '상주', license: '사회복지사 1급', phone: '010-0000-2001' },
  { id: '직2', name: '박○숙', role: '사무국장', startDate: '2020-07-01', shift: '데이', license: '사회복지사 2급', phone: '010-0000-2002' },
  { id: '직3', name: '이○영', role: '사회복지사', startDate: '2022-01-10', shift: '데이', license: '사회복지사 1급', phone: '010-0000-2003' },
  { id: '직4', name: '정○미', role: '간호조무사', startDate: '2021-05-17', shift: '데이', license: '간호조무사', phone: '010-0000-2004' },
  { id: '직5', name: '최○순', role: '요양보호사', startDate: '2023-02-01', shift: '데이', license: '요양보호사 1급', phone: '010-0000-2005' },
  { id: '직6', name: '한○진', role: '요양보호사', startDate: '2023-09-11', shift: '이브닝', license: '요양보호사 1급', phone: '010-0000-2006' },
  { id: '직7', name: '오○라', role: '요양보호사', startDate: '2024-04-15', shift: '데이', license: '요양보호사 1급', phone: '010-0000-2007' },
  { id: '직8', name: '윤○석', role: '요양보호사', startDate: '2025-03-04', shift: '나이트', license: '요양보호사 2급', phone: '010-0000-2008' },
]

function needs(filled: number, base: string[]): Record<string, string> {
  const out: Record<string, string> = {}
  NEED_SECTIONS.forEach((s, i) => {
    out[s.key] = i < filled ? base[i] || `${s.title.replace(/[①-⑪]\s*/, '')} 사정 내용을 기록합니다.` : ''
  })
  return out
}

const NEEDS_A = [
  '전적으로 도움 필요. 침상 생활이며 2시간마다 체위변경 실시 중임.',
  '단기기억 저하 있으나 자신의 이름·방은 인지함. 시간 지남력 저하.',
  '청력 저하로 큰 소리로 또박또박 말하면 이해 가능. 표현은 짧은 단어 수준.',
  '경관식 1일 4회 250mL, 잔류량 확인 후 30분간 상체 거상 유지.',
  '유치도뇨관 유지 중, 소변 색·혼탁 여부 매일 관찰. 배변은 3일에 1회.',
  '야간 2~3회 각성, 체위변경 시 통증 호소로 수면 중단됨.',
  '천골 부위 통증 호소. 진통제 필요 시 간호조무사 확인 후 투여.',
  '말수 적고 표정 변화 적음. 손잡아 주면 눈맞춤 함.',
  '장남 주 2회 면회. 손녀 사진을 곁에 두고 바라봄.',
  '틀니 착용 중이며 식후 세척 필요. 피부 건조로 보습제 도포.',
  '따뜻한 물로 손·발 씻기와 머리 빗겨 주기를 가장 좋아하심.',
]

const NEEDS_B = [
  '한쪽 부축으로 화장실 이동 가능. 식사는 스스로 하나 시간이 오래 걸림.',
  '최근 6개월 사이 기억 저하 진행. 약 복용 시간을 자주 잊음.',
  '대화 가능하며 의사 표현 명확함.',
  '저작 어려움으로 다진 음식 제공. 식사량 2/3 정도.',
  '야간 실금 1~2회. 기저귀 착용 후 스스로 벗으려는 경향.',
  '입면 어려움, 오후 낮잠이 길어 야간 수면이 짧음.',
  '무릎 통증 호소, 계단 이용 시 특히 아파함.',
  '불안감과 초조함이 저녁 시간에 증가. 음악 들려드리면 안정됨.',
  '딸과 통화하실 때 밝아지심. 산책을 좋아하심.',
  '틀니 없음. 잇몸 상태 양호하나 구강 건조 호소.',
  '혼자 걷고 싶다는 바람이 크며, 화장실은 반드시 동행해 주기를 원하심.',
]

function makeRecord(
  id: string,
  opt: {
    needFill: number
    needSet?: 'A' | 'B'
    risks?: boolean
    shape?: '와상' | '준와상' | '일상'
    plan?: boolean
    evalDone?: boolean
    counsel?: number
  },
): ResidentRecord {
  const base = opt.needSet === 'B' ? NEEDS_B : NEEDS_A
  const rec: ResidentRecord = {
    needs: needs(opt.needFill, base),
    fall: {},
    pressure: {},
    cognition: {},
    carePlan: { goal: '', services: [], consent: false, updatedAt: '' },
    careEval: { period: '2026 하반기', rows: [], opinion: '', updatedAt: '' },
    counsel: [],
  }

  if (opt.risks) {
    if (opt.shape === '와상') {
      rec.fall = { f1: 1, f2: 2, f3: 2, f4: 1, f5: 1, f6: 1, f7: 2 }
      rec.pressure = { p1: 2, p2: 2, p3: 2, p4: 2, p5: 1, p6: 2 }
      rec.cognition = { c1: 2, c2: 2, c3: 1, c4: 1, c5: 1 }
    } else if (opt.shape === '일상') {
      rec.fall = { f1: 0, f2: 0, f3: 1, f4: 0, f5: 0, f6: 0, f7: 1 }
      rec.pressure = { p1: 0, p2: 0, p3: 0, p4: 1, p5: 0, p6: 0 }
      rec.cognition = { c1: 0, c2: 1, c3: 0, c4: 0, c5: 0 }
    } else {
      rec.fall = { f1: 0, f2: 1, f3: 1, f4: 1, f5: 0, f6: 1, f7: 2 }
      rec.pressure = { p1: 1, p2: 1, p3: 1, p4: 1, p5: 0, p6: 1 }
      rec.cognition = { c1: 1, c2: 1, c3: 1, c4: 1, c5: 0 }
    }
  }

  if (opt.plan) {
    rec.carePlan = {
      goal: '남은 기능을 유지하고 낙상 없이 안전하게 일상을 보내며, 보호자와의 정기 소통으로 돌봄 만족도를 높인다.',
      services: [
        { id: 's1', area: '신체활동', content: '2시간 간격 체위변경 및 관절가동범위 운동', freq: '매일', staff: '요양보호사' },
        { id: 's2', area: '위생·배설', content: '유치도뇨관 관리 및 피부 청결 유지', freq: '매일', staff: '간호조무사' },
        { id: 's3', area: '정서지원', content: '말벗 및 손·발 마사지, 좋아하는 음악 들려드리기', freq: '주 3회', staff: '사회복지사' },
        { id: 's4', area: '영양·식사', content: '경관식 투여 및 잔류량 확인, 체중 주 1회 측정', freq: '매일', staff: '요양보호사' },
      ],
      consent: true,
      updatedAt: addDays(todayISO(), -38),
    }
  }

  if (opt.evalDone) {
    rec.careEval = {
      period: '2026 하반기',
      rows: [
        { id: 'e1', goal: '체위변경 준수로 욕창 발생 없음', result: '2시간 간격 준수율 96%, 욕창 0건', score: '달성' },
        { id: 'e2', goal: '낙상 없이 일상 유지', result: '낙상 1회(경미), 이후 환경 정비 완료', score: '부분' },
        { id: 'e3', goal: '보호자 상담 반기 2회 이상', result: '상담 3회 실시, 만족도 4.7/5', score: '달성' },
      ],
      opinion:
        '전반적으로 계획한 급여가 안정적으로 제공되었으며, 낙상 1건은 즉시 환경 정비와 재교육으로 재발 방지 조치를 완료하였음. 하반기에는 야간 순회 횟수를 유지하고 보호자 상담 주기를 6주로 단축할 계획임.',
      updatedAt: addDays(todayISO(), -12),
    }
  }

  const kinds = ['보호자', '수급자', '유선']
  for (let i = 0; i < (opt.counsel || 0); i++) {
    rec.counsel.push({
      id: `${id}-c${i + 1}`,
      date: addDays(todayISO(), -20 - i * 33),
      kind: kinds[i % 3],
      withWhom: i % 2 === 0 ? '보호자(딸)' : '본인',
      content:
        i % 2 === 0
          ? '최근 식사량과 수면 상태를 안내드리고, 면회 시 가져오실 수 있는 간식 종류를 조율함. 보호자께서 야간 안전 관리에 대한 설명을 들으시고 안심하심.'
          : '요즘 몸 상태와 불편한 점을 여쭙고, 프로그램 참여 소감을 들음. 오후 산책 시간을 늘려 달라는 요청을 받아 계획에 반영하기로 함.',
      worker: '이○영',
      nextDate: addDays(todayISO(), 14),
    })
  }

  return rec
}

function buildWeekly(): Record<string, Record<string, CellMark[]>> {
  const ws = weekStart(todayISO())
  const prev = weekStart(addDays(ws, -7))
  const out: Record<string, Record<string, CellMark[]>> = {}
  out[prev] = {}
  out[ws] = {}

  const filled: [string, CellMark[]][] = [
    ['어1', ['●', '●', '●', '●', '●', '●', '●']],
    ['어2', ['✓', '●', '✓', '●', '✓', '●', '']],
    ['어3', ['●', '●', '●', '●', '●', '', '']],
    ['어4', ['✓', '✓', '●', '✓', '✓', '●', '']],
    ['어5', ['○', '●', '○', '●', '○', '', '']],
    ['어6', ['✓', '●', '✓', '', '', '', '']],
    ['어7', ['○', '', '', '', '', '', '']],
  ]
  filled.forEach(([rid, marks]) => {
    out[prev][rid] = marks.map((m) => (m === '' ? '' : m))
  })

  const todayIndex = (new Date().getDay() + 6) % 7
  filled.forEach(([rid, marks], idx) => {
    out[ws][rid] = marks.map((m, i) => (i <= todayIndex && idx < 6 ? m : ''))
  })
  return out
}

export function buildSeed(): AppState {
  const records: Record<string, ResidentRecord> = {
    어1: makeRecord('어1', { needFill: 11, needSet: 'A', risks: true, shape: '와상', plan: true, evalDone: true, counsel: 3 }),
    어2: makeRecord('어2', { needFill: 11, needSet: 'B', risks: true, shape: '준와상', plan: true, counsel: 2 }),
    어3: makeRecord('어3', { needFill: 9, needSet: 'A', risks: true, shape: '와상', plan: true, counsel: 1 }),
    어4: makeRecord('어4', { needFill: 11, needSet: 'B', risks: true, shape: '일상', plan: true, evalDone: true, counsel: 3 }),
    어5: makeRecord('어5', { needFill: 6, needSet: 'B', risks: true, shape: '준와상' }),
    어6: makeRecord('어6', { needFill: 11, needSet: 'B', risks: true, shape: '일상', plan: true, counsel: 1 }),
    어7: makeRecord('어7', { needFill: 3 }),
    어8: makeRecord('어8', { needFill: 0 }),
    어9: makeRecord('어9', { needFill: 1 }),
  }

  const today = todayISO()
  const nursing: NursingEntry[] = [
    {
      id: 'n1',
      date: today,
      residentId: '어1',
      kind: '유치도뇨관',
      bp: '118/72',
      temp: '36.6',
      pulse: '74',
      observation: '소변 색 담황색, 혼탁 없음. 삽입부위 발적 없으며 도뇨관 고정 상태 양호함.',
      care: '유치도뇨관 주머니 위치 확인 및 배액, 삽입부위 생리식염수 세척 후 건조 유지. 수분 섭취 200mL 추가 권장함.',
      staffId: '직4',
      savedAt: `${today} 09:20`,
    },
    {
      id: 'n2',
      date: today,
      residentId: '어3',
      kind: 'L-tube',
      bp: '124/78',
      temp: '36.8',
      pulse: '80',
      observation: '경관 고정 테이프 상태 양호. 투여 전 잔류량 20mL로 확인되어 계획량 투여함.',
      care: '경관식 250mL 30분간 투여, 투여 후 30분 상체 거상 유지. 입술 건조 있어 립케어 실시함.',
      staffId: '직4',
      savedAt: `${today} 10:05`,
    },
  ]

  const therapy: TherapyEntry[] = [
    {
      id: 't1',
      date: addDays(today, -1),
      residentId: '어2',
      kind: '관절가동범위 운동',
      minutes: 30,
      done: ['어깨', '팔꿈치', '무릎'],
      memo: '무릎 굴곡 시 통증 호소(3점). 범위를 줄여 10회 3세트로 조정함.',
      staffId: '직7',
    },
    {
      id: 't2',
      date: today,
      residentId: '어5',
      kind: '근력 강화 운동',
      minutes: 25,
      done: ['상지', '하지'],
      memo: '앉은 자세에서 팔 들기 10회씩 2세트 수행. 수행 후 피로감 호소하여 휴식 제공함.',
      staffId: '직7',
    },
  ]

  const program: ProgramEntry[] = [
    {
      id: 'g1',
      date: addDays(today, -2),
      title: '실버 체조',
      category: '신체',
      participants: ['어2', '어4', '어5', '어6', '어9'],
      content: '의자에 앉아 진행하는 상·하지 스트레칭과 공 전달 활동을 30분간 실시함.',
      memo: '어5 대상자는 무릎 통증으로 하지 동작을 부분 참여함. 어6 대상자는 끝까지 집중하여 참여함.',
      staffId: '직3',
    },
    {
      id: 'g2',
      date: addDays(today, -1),
      title: '인지 자극 프로그램(그림 맞추기)',
      category: '인지',
      participants: ['어4', '어6', '어8'],
      content: '4조각 그림 맞추기와 계절 단어 회상을 진행함. 서로 도와 완성하며 대화를 나눔.',
      memo: '어8 대상자는 처음에는 어려워하셨으나 2회 반복 후 스스로 완성하심. 자신감 표현이 관찰됨.',
      staffId: '직3',
    },
  ]

  const care: CareRecord[] = [
    {
      id: 'cr1',
      residentId: '어1',
      date: today,
      position: '좌측위',
      skin: '천골·둔부 발적 없음',
      intake: '경관식 250mL',
      stool: '배변 없음',
      memo: '체위변경 후 등 마사지 실시. 편안해하심.',
      staffId: '직5',
    },
    {
      id: 'cr2',
      residentId: '어2',
      date: today,
      position: '앙와위',
      skin: '발뒤꿈치 건조',
      intake: '죽 2/3',
      stool: '정상',
      memo: '식사 후 구강 청결 도움. 오후 산책 15분 동행함.',
      staffId: '직5',
    },
  ]

  const docs: DocBundle[] = [
    {
      id: 'd1',
      no: '아름-2026-운영-0007',
      category: '운영위원회',
      title: '2026년 3분기 운영위원회의',
      status: 7,
      createdAt: addDays(today, -46),
      keywords: '3분기 운영위원회, 급여제공 결과 보고, 하반기 사업계획 점검',
      plan: '',
      report: '',
      official: '',
      done: 4,
      target: 4,
    },
    {
      id: 'd2',
      no: '아름-2026-안전-0011',
      category: '재난훈련',
      title: '2026년 하반기 재난대응 대피훈련',
      status: 3,
      createdAt: addDays(today, -9),
      keywords: '화재 대피훈련, 야간 상황, 입소자 9명, 소화기 사용',
      plan: '',
      report: '',
      official: '',
      done: 1,
      target: 2,
    },
    {
      id: 'd3',
      no: '아름-2026-인사-0004',
      category: '직원교육',
      title: '2026년 노인인권보호 및 개인정보보호 교육',
      status: 2,
      createdAt: addDays(today, -3),
      keywords: '노인인권보호, 개인정보보호, 신규직원 포함 전 직원',
      plan: '',
      report: '',
      official: '',
      done: 1,
      target: 1,
    },
  ]

  // 저장된 문서 묶음도 3단 초안을 미리 채워 둔다 (눌러 보면 바로 내용이 보이도록)
  const meta: Record<string, { place: string; target: string }> = {
    d1: { place: '아름다운요양원 프로그램실', target: '운영위원 4명' },
    d2: { place: '아름다운요양원 1층 및 비상대피로', target: '입소자 9명 및 종사자 8명' },
    d3: { place: '아름다운요양원 프로그램실', target: '전 직원 8명' },
  }
  docs.forEach((doc) => {
    const m = meta[doc.id] || { place: '아름다운요양원', target: '입소자 및 종사자' }
    const generated = buildThreeStage({
      title: doc.title,
      category: doc.category,
      date: fmtKR(doc.createdAt),
      place: m.place,
      target: m.target,
      keywords: doc.keywords,
      resultKeywords: doc.keywords,
      achieved: doc.done,
      total: doc.target,
      docNo: doc.no,
      writer: '김○조',
      approver: '이○훈',
    })
    doc.plan = generated.plan
    doc.report = generated.report
    doc.official = generated.official
  })

  const mk = monthKey(today)
  const total = monthDays(mk)
  const duty: Record<string, Record<string, Record<string, string>>> = { [mk]: {} }
  const baseShift: Record<string, string> = {
    직1: '데이',
    직2: '데이',
    직3: '데이',
    직4: '데이',
    직5: '데이',
    직6: '이브닝',
    직7: '데이',
    직8: '나이트',
  }
  STAFF_SEED.forEach((s) => {
    duty[mk][s.id] = {}
    const caregivers = ['직5', '직6', '직7']
    for (let d = 1; d <= total; d++) {
      const dow = new Date(Number(mk.slice(0, 4)), Number(mk.slice(5, 7)) - 1, d).getDay()
      const weekend = dow === 0 || dow === 6
      let v = baseShift[s.id] || '데이'
      if (s.id === '직8') {
        // 격일 당직(퐁당당) — 시설을 비우지 않도록 매일 한 명은 야간 근무
        v = d % 2 === 0 ? '나이트' : '오프'
      } else if (weekend) {
        v = s.role === '요양보호사' && (caregivers[d % 3] === s.id || caregivers[(d + 1) % 3] === s.id) ? '데이' : '휴무'
      }
      duty[mk][s.id][pad(d)] = v
    }
  })

  return {
    residents: RESIDENT_SEED,
    staff: STAFF_SEED,
    records,
    weekly: buildWeekly(),
    nursing,
    therapy,
    program,
    care,
    duty,
    docs,
    history: {
      어1: [{ at: addDays(today, -95), fall: 8, pressure: 9, cognition: 6 }],
      어2: [{ at: addDays(today, -95), fall: 8, pressure: 6, cognition: 4 }],
      어4: [{ at: addDays(today, -95), fall: 4, pressure: 2, cognition: 3 }],
      어5: [{ at: addDays(today, -70), fall: 6, pressure: 4, cognition: 2 }],
    },
    settings: {
      facilityName: '아름다운요양원',
      director: '김○조',
      capacity: 9,
      lastSaved: '',
      seededAt: today,
    },
  }
}
