import type { CategorySetting, Ledger } from './types'

export type EntryType = 'expense' | 'income'

export const DEFAULT_CATEGORIES = {
  expense: ['식비', '카페·간식', '교통', '쇼핑', '문화·여가', '생활', '경조사', '기타'],
  income: ['용돈', '알바비', '기타 수입'],
} as const

/** 따로 고르지 않아도 특별지출로 보는 항목 */
export const SPECIAL_CATEGORY = '경조사'

/** 맞는 항목이 없을 때 앱이 쓰는 항목. 이름을 바꾸거나 지울 수 없어요 */
export const FALLBACK_CATEGORY: Record<EntryType, string> = { expense: '기타', income: '기타 수입' }

const defaults = (type: EntryType): CategorySetting[] =>
  DEFAULT_CATEGORIES[type].map((name) => ({ name, special: name === SPECIAL_CATEGORY }))

/**
 * 항목 관리에서 정한 항목(정한 적이 없으면 기본 항목) 뒤에, 기록에만 있는 항목을 처음 쓴 순서로 붙여요.
 */
export function categorySettings(ledger: Ledger, type: EntryType): CategorySetting[] {
  const settings = new Map((ledger.categories?.[type] ?? defaults(type)).map((c) => [c.name, c]))
  const entries = type === 'expense' ? ledger.expenses : ledger.incomes
  for (const { category } of [...entries].sort((a, b) => a.createdAt - b.createdAt)) {
    if (!settings.has(category)) settings.set(category, { name: category, special: category === SPECIAL_CATEGORY })
  }
  return [...settings.values()]
}

/** 고를 수 있는 항목의 이름 (PRD 7장 항목) */
export const listCategories = (ledger: Ledger, type: EntryType): string[] =>
  categorySettings(ledger, type).map((c) => c.name)

/** 지출마다 직접 고른 값이 먼저이고, 없으면 항목의 구분을 따라가요 */
export function isSpecial(e: { category: string | null; special?: boolean | null }, ledger: Ledger): boolean {
  if (e.special !== undefined && e.special !== null) return e.special
  const setting = ledger.categories?.expense.find((c) => c.name === e.category)
  return setting ? setting.special : e.category === SPECIAL_CATEGORY
}
