import type { Ledger } from './types'

export const DEFAULT_CATEGORIES = {
  expense: ['식비', '카페·간식', '교통', '쇼핑', '문화·여가', '생활', '기타'],
  income: ['용돈', '알바비', '기타 수입'],
} as const

/**
 * 고를 수 있는 항목. 기본 항목 뒤에, 기록에 쓴 새 항목을 처음 쓴 순서로 붙여요 (PRD 7장 항목).
 * 따로 저장하지 않으므로, 쓴 기록이 없어지면 목록에서도 사라져요.
 */
export function listCategories(ledger: Ledger, type: 'expense' | 'income'): string[] {
  const entries = type === 'expense' ? ledger.expenses : ledger.incomes
  const used = [...entries].sort((a, b) => a.createdAt - b.createdAt).map((e) => e.category)
  return [...new Set<string>([...DEFAULT_CATEGORIES[type], ...used])]
}
