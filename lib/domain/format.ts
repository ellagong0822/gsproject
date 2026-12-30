import type { Won } from './types'

/** 29,000 */
export const formatNumber = (amount: Won) => amount.toLocaleString('ko-KR')

/** 29,000원 */
export const formatWon = (amount: Won) => `${formatNumber(amount)}원`

/** 달 합계. + 271,000원, - 29,000원, 0원 */
export function formatTotal(amount: Won): string {
  if (amount === 0) return '0원'
  return `${amount > 0 ? '+' : '-'} ${formatWon(Math.abs(amount))}`
}

/** 날짜 칸에 들어가게 줄이고, 나머지는 버려요. 29,000 / 12.3만 / 1,234만 / 1.2억 */
export function formatShort(amount: Won): string {
  if (amount < 100_000) return formatNumber(amount)
  if (amount < 1_000_000) return `${formatNumber(Math.floor(amount / 1_000) / 10)}만`
  if (amount < 100_000_000) return `${formatNumber(Math.floor(amount / 10_000))}만`
  return `${formatNumber(Math.floor(amount / 10_000_000) / 10)}억`
}

/** 캘린더 날짜 칸. 수입은 +30만, 지출은 -29,000 */
export function formatDayAmount(type: 'income' | 'expense', amount: Won): string {
  if (amount === 0) return '0'
  return `${type === 'income' ? '+' : '-'}${formatShort(amount)}`
}
