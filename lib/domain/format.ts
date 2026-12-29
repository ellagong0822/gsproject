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

/** 10만 원부터는 만 원 단위로 줄이고, 소수 첫째 자리 아래는 버려요. 12.3만 */
export function formatShort(amount: Won): string {
  if (amount < 100_000) return formatNumber(amount)
  return `${(Math.floor(amount / 1000) / 10).toLocaleString('ko-KR')}만`
}

/** 캘린더 날짜 칸. 수입은 +30만, 지출은 -29,000 */
export function formatDayAmount(type: 'income' | 'expense', amount: Won): string {
  if (amount === 0) return '0'
  return `${type === 'income' ? '+' : '-'}${formatShort(amount)}`
}
