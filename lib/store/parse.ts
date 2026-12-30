import { SCHEMA_VERSION, type StoredData } from '@/lib/domain/types'

// 저장된 값이 우리가 아는 모양인지 확인해요. 계산식이 맞는지는 lib/domain/validate.ts가 봐요.

type Check = (value: unknown) => boolean

const isObject = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null && !Array.isArray(v)
const text: Check = (v) => typeof v === 'string'
const id: Check = (v) => typeof v === 'string' && v !== ''
const wholeNumber: Check = (v) => Number.isSafeInteger(v) && (v as number) >= 0
const positive: Check = (v) => wholeNumber(v) && v !== 0
const date: Check = (v) => {
  if (typeof v !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(v)) return false
  const parsed = new Date(`${v}T00:00:00Z`)
  return !Number.isNaN(parsed.getTime()) && parsed.toISOString().startsWith(v)
}
const oneOf =
  (...values: unknown[]): Check =>
  (v) =>
    values.includes(v)
const optionalBoolean: Check = (v) => v === undefined || typeof v === 'boolean'
const nullable =
  (check: Check): Check =>
  (v) =>
    v === null || check(v)
const listOf =
  (check: Check): Check =>
  (v) =>
    Array.isArray(v) && v.every(check)
const shape =
  (fields: Record<string, Check>): Check =>
  (v) =>
    isObject(v) && Object.entries(fields).every(([key, check]) => check(v[key]))

const entry = (type: 'expense' | 'income') =>
  shape({
    id,
    type: oneOf(type),
    date,
    amount: positive,
    category: id,
    memo: text,
    needsCheck: listOf(oneOf('payer', 'category')),
    sourceText: nullable(text),
    createdAt: wholeNumber,
  })

const category = shape({ name: id, special: (v) => typeof v === 'boolean' })
const categories = shape({ expense: listOf(category), income: listOf(category) })

const storedShape = shape({
  version: oneOf(SCHEMA_VERSION),
  ledger: shape({
    expenses: listOf((v) => entry('expense')(v) && optionalBoolean((v as { special?: unknown }).special)),
    incomes: listOf(entry('income')),
    shares: listOf(shape({ id, expenseId: id, name: id, amount: wholeNumber, waivedAmount: wholeNumber })),
    payments: listOf(shape({ id, shareId: id, date, amount: positive })),
    categories: (v) => v === undefined || categories(v),
  }),
  app: shape({ onboardingConfirmedAt: nullable(wholeNumber), eveningNoticeShownOn: nullable(date) }),
})

/** 몫은 있는 지출을, 받은 돈은 있는 몫을 가리켜야 하고, id가 겹치면 안 돼요 */
function linksAreValid({ ledger }: StoredData): boolean {
  const unique = (list: { id: string }[]) => new Set(list.map((x) => x.id)).size === list.length
  const expenseIds = new Set(ledger.expenses.map((e) => e.id))
  const shareIds = new Set(ledger.shares.map((s) => s.id))
  return (
    [ledger.expenses, ledger.incomes, ledger.shares, ledger.payments].every(unique) &&
    ledger.shares.every((s) => expenseIds.has(s.expenseId)) &&
    ledger.payments.every((p) => shareIds.has(p.shareId))
  )
}

export function isStoredData(value: unknown): value is StoredData {
  return storedShape(value) && linksAreValid(value as StoredData)
}
