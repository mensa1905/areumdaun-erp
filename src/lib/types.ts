export type Role = '시설장' | '사무국장' | '사회복지사' | '간호조무사' | '요양보호사'

export type ScreenKey =
  | 'dashboard'
  | 'residents'
  | 'records'
  | 'staff'
  | 'documents'
  | 'reports'
  | 'settings'

export interface Resident {
  id: string
  name: string
  sex: '여' | '남'
  birthYear: number
  age: number
  grade: string
  room: string
  admitDate: string
  condition: '와상' | '준와상' | '일상'
  tubes: string[]
  diagnosis: string
  guardian: string
  guardianPhone: string
  staffIds: string[]
  note: string
}

export interface Staff {
  id: string
  name: string
  role: Role
  startDate: string
  shift: string
  license: string
  phone: string
}

/** 11개 욕구사정 섹션 */
export interface NeedSection {
  key: string
  title: string
  hint: string
}

export interface RiskItem {
  key: string
  label: string
  options: string[]
}

export interface ResidentRecord {
  needs: Record<string, string>
  fall: Record<string, number>
  pressure: Record<string, number>
  cognition: Record<string, number>
  carePlan: {
    goal: string
    services: { id: string; area: string; content: string; freq: string; staff: string }[]
    consent: boolean
    updatedAt: string
  }
  careEval: {
    period: string
    rows: { id: string; goal: string; result: string; score: string }[]
    opinion: string
    updatedAt: string
  }
  counsel: {
    id: string
    date: string
    kind: string
    withWhom: string
    content: string
    worker: string
    nextDate: string
  }[]
}

export interface NursingEntry {
  id: string
  date: string
  residentId: string
  kind: '일반' | '유치도뇨관' | 'L-tube'
  bp: string
  temp: string
  pulse: string
  observation: string
  care: string
  staffId: string
  savedAt: string
}

export interface TherapyEntry {
  id: string
  date: string
  residentId: string
  kind: string
  minutes: number
  done: string[]
  memo: string
  staffId: string
}

export interface ProgramEntry {
  id: string
  date: string
  title: string
  category: '신체' | '인지' | '여가'
  participants: string[]
  content: string
  memo: string
  staffId: string
}

export interface DocBundle {
  id: string
  no: string
  category: string
  title: string
  status: number
  createdAt: string
  keywords: string
  plan: string
  report: string
  official: string
  done: number
  target: number
}

export interface CareRecord {
  id: string
  residentId: string
  date: string
  position: string
  skin: string
  intake: string
  stool: string
  memo: string
  staffId: string
}

export type CellMark = '' | '○' | '●' | '✓'

export interface AppState {
  residents: Resident[]
  staff: Staff[]
  records: Record<string, ResidentRecord>
  weekly: Record<string, Record<string, CellMark[]>>
  nursing: NursingEntry[]
  therapy: TherapyEntry[]
  program: ProgramEntry[]
  care: CareRecord[]
  duty: Record<string, Record<string, Record<string, string>>>
  docs: DocBundle[]
  history: Record<string, { at: string; fall: number; pressure: number; cognition: number }[]>
  settings: {
    facilityName: string
    director: string
    capacity: number
    lastSaved: string
    seededAt: string
  }
}
