import { MAX_CATEGORY_LENGTH } from '@/lib/domain/draft'
import type { CheckReason, Won } from '@/lib/domain/types'
import { MAX_AMOUNT } from '@/lib/domain/validate'

// AI에 보내는 값과 받는 값, 그리고 받은 값의 검사 (PRD 8장).

export const TEXT_LIMIT = 200

export type ParseRequest = { text: string; expenseCategories: string[]; incomeCategories: string[] }

export type AnswerPerson = { name: string; fixedAmount: Won | null }
export type UnsupportedReason = 'friend_paid' | 'multiple' | 'not_money'

export type EntryAnswer = {
  type: 'expense' | 'income'
  /** 글에 금액이 없으면 null */
  amount: Won | null
  category: string | null
  newCategory: string | null
  memo: string
  split: boolean
  people: AnswerPerson[]
  needsCheck: CheckReason[]
}
export type SettlementAnswer = { type: 'settlement'; amount: Won | null; people: AnswerPerson[] }
export type UnsupportedAnswer = { type: 'unsupported'; reason: UnsupportedReason }
export type Answer = EntryAnswer | SettlementAnswer | UnsupportedAnswer

const REASONS: UnsupportedReason[] = ['friend_paid', 'multiple', 'not_money']
const CHECKS: CheckReason[] = ['payer', 'category']

/** Gemini에 알려주는 답의 모양. 종류마다 쓰지 않는 칸은 null이나 빈 값으로 받아요 */
export const answerSchema = {
  type: 'object',
  properties: {
    type: { type: 'string', enum: ['expense', 'income', 'settlement', 'unsupported'] },
    reason: { type: ['string', 'null'], description: 'unsupported일 때만: friend_paid, multiple, not_money' },
    amount: { type: ['integer', 'null'] },
    category: { type: ['string', 'null'] },
    newCategory: { type: ['string', 'null'] },
    memo: { type: ['string', 'null'] },
    split: { type: 'boolean' },
    people: {
      type: 'array',
      items: {
        type: 'object',
        properties: { name: { type: 'string' }, fixedAmount: { type: ['integer', 'null'] } },
        required: ['name', 'fixedAmount'],
      },
    },
    needsCheck: { type: 'array', items: { type: 'string', enum: CHECKS } },
  },
  required: ['type', 'reason', 'amount', 'category', 'newCategory', 'memo', 'split', 'people', 'needsCheck'],
}

const isObject = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null && !Array.isArray(v)
const isAmount = (v: unknown): v is Won => Number.isInteger(v) && (v as number) >= 1 && (v as number) <= MAX_AMOUNT
const squeeze = (s: string) => s.replace(/\s/g, '')

/** 서버 함수와 앱이 함께 쓰는 보내는 값의 검사. 모양이 다르면 null */
export function readRequest(value: unknown): ParseRequest | null {
  if (!isObject(value) || typeof value.text !== 'string') return null
  const text = value.text.trim()
  const names = (v: unknown): v is string[] =>
    Array.isArray(v) && v.length > 0 && v.length <= 200 && v.every((n) => typeof n === 'string' && n.length <= 40)
  if (text === '' || text.length > TEXT_LIMIT) return null
  if (!names(value.expenseCategories) || !names(value.incomeCategories)) return null
  return { text, expenseCategories: value.expenseCategories, incomeCategories: value.incomeCategories }
}

/** AI의 답이 약속과 다르면 null. AI 실패로 보고 직접 입력으로 바꿔요. */
export function readAnswer(value: unknown, request: ParseRequest): Answer | null {
  if (!isObject(value)) return null

  if (value.type === 'unsupported') {
    const reason = REASONS.find((r) => r === value.reason)
    return reason ? { type: 'unsupported', reason } : null
  }

  const amount = value.amount ?? null
  if (amount !== null && !isAmount(amount)) return null

  const people = readPeople(value.people ?? [], request.text)
  if (people === null) return null

  if (value.type === 'settlement') return { type: 'settlement', amount, people }
  if (value.type !== 'expense' && value.type !== 'income') return null

  const list = value.type === 'expense' ? request.expenseCategories : request.incomeCategories
  let category: string | null = null
  let newCategory: string | null = null
  if (typeof value.category === 'string') {
    if (!list.includes(value.category)) return null
    category = value.category
  } else {
    if (typeof value.newCategory !== 'string') return null
    const name = value.newCategory.trim()
    if (name === '' || [...name].length > MAX_CATEGORY_LENGTH) return null
    // 이미 있는 이름이면 새로 만들지 묻지 않아요.
    if (list.includes(name)) category = name
    else newCategory = name
  }

  const checks = value.needsCheck ?? []
  if (!Array.isArray(checks) || !checks.every((c) => CHECKS.includes(c))) return null
  const isExpense = value.type === 'expense'
  const needsCheck = CHECKS.filter((c) => checks.includes(c) && (isExpense || c !== 'payer'))

  // 메모에는 사용자가 쓴 말만 넣어요 (IN-13). 글에 없는 말이면 비워 둬요.
  const memo = typeof value.memo === 'string' ? value.memo.trim() : ''
  return {
    type: value.type,
    amount,
    category,
    newCategory,
    memo: squeeze(request.text).includes(squeeze(memo)) ? memo : '',
    // 누가 냈는지 모르면 나누지 않아요.
    split: isExpense && value.split === true && !needsCheck.includes('payer'),
    people,
    needsCheck,
  }
}

function readPeople(value: unknown, text: string): AnswerPerson[] | null {
  if (!Array.isArray(value)) return null
  const people: AnswerPerson[] = []
  for (const p of value) {
    if (!isObject(p) || typeof p.name !== 'string') return null
    const name = p.name.trim()
    const fixedAmount = p.fixedAmount ?? null
    // 글에 없는 이름은 지어낸 것이에요.
    if (name === '' || !text.includes(name)) return null
    if (fixedAmount !== null && !isAmount(fixedAmount)) return null
    if (!people.some((q) => q.name === name)) people.push({ name, fixedAmount })
  }
  return people
}
