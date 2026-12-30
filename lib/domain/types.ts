// 저장하는 기록의 모양 (PRD 7장).
// 내 몫, 남은 받을 돈, 지금 지출은 저장하지 않고 매번 계산해요.

/** 원 단위 정수 */
export type Won = number

/** 기기의 현지 날짜, 'YYYY-MM-DD' */
export type DateString = string

/** 기록한 시각. 1970년부터 센 밀리초 */
export type Timestamp = number

/** 확인 필요 이유. payer: 누가 냈는지 모름, category: 항목이 애매함 */
export type CheckReason = 'payer' | 'category'

type EntryBase = {
  id: string
  date: DateString
  /** 지출이면 결제한 금액, 수입이면 받은 금액 */
  amount: Won
  category: string
  memo: string
  needsCheck: CheckReason[]
  /** 처음 적은 한 줄. 직접 입력했으면 null */
  sourceText: string | null
  /** 같은 날짜의 지출 중 최신을 가릴 때 써요 */
  createdAt: Timestamp
}

export type Expense = EntryBase & {
  type: 'expense'
  /** 생활비와 특별지출 중 직접 고른 것. 없으면 항목을 따라가요 (category.ts의 isSpecial) */
  special?: boolean
}

export type Income = EntryBase & { type: 'income' }

/** 지출 하나에서 친구 한 명이 낼 몫 */
export type Share = {
  id: string
  expenseId: string
  name: string
  amount: Won
  /** 안 받기로 한 돈. 없으면 0 */
  waivedAmount: Won
}

/** 친구에게 받은 돈. 여러 지출에서 한꺼번에 빼면 지출마다 하나씩 남겨요 */
export type Payment = {
  id: string
  shareId: string
  date: DateString
  amount: Won
}

/** 항목 관리에서 정한 항목 하나 */
export type CategorySetting = {
  name: string
  /** 특별지출로 볼 항목. 수입에서는 쓰지 않아요 */
  special: boolean
}

/** 돈에 관한 기록 전체. 계산 함수는 이것만 받아요 */
export type Ledger = {
  expenses: Expense[]
  incomes: Income[]
  shares: Share[]
  payments: Payment[]
  /** 항목 관리에서 바꾼 적이 있을 때만 있어요. 없으면 기본 항목을 써요 */
  categories?: { expense: CategorySetting[]; income: CategorySetting[] }
}

export type AppState = {
  /** 첫 안내를 확인한 때. 아직이면 null */
  onboardingConfirmedAt: Timestamp | null
  /** 저녁 안내를 마지막으로 띄운 날짜. 아직이면 null */
  eveningNoticeShownOn: DateString | null
}

/** 저장 형식이 바뀌면 1씩 올려요 */
export const SCHEMA_VERSION = 1

/** 저장소에 넣는 값 전체 */
export type StoredData = {
  version: typeof SCHEMA_VERSION
  ledger: Ledger
  app: AppState
}
