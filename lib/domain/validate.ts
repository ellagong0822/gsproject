import { summarizeShare } from './expense'
import type { Payment, Share, Won } from './types'

/** 금액은 8자리까지 적을 수 있어요 */
export const MAX_AMOUNT: Won = 99_999_999

export type Issue = {
  code: 'amount' | 'amount-over-max' | 'share' | 'shares-over-total' | 'share-under-settled'
  /** 문제가 있는 친구 몫. 전체의 문제면 없어요 */
  shareId?: string
  /** 화면에 보여줄 이유 */
  message: string
}

const won = (amount: Won) => `${amount.toLocaleString('ko-KR')}원`

/** 결제한 금액이나 수입. 1원부터 8자리까지 */
export function validateAmount(amount: Won): Issue[] {
  if (!Number.isInteger(amount) || amount < 1) return [{ code: 'amount', message: '금액을 1원 이상으로 적어 주세요.' }]
  if (amount > MAX_AMOUNT) return [{ code: 'amount-over-max', message: `금액은 ${won(MAX_AMOUNT)}까지 적을 수 있어요.` }]
  return []
}

/**
 * 지출을 저장하기 전에 두 계산식이 맞는지 확인해요 (PRD 6장). 빈 배열이면 저장할 수 있어요.
 * - 결제한 금액 = 내 몫 + 친구들 몫의 합: 내 몫은 나머지로 계산하므로, 음수가 되지 않는지 봐요.
 * - 친구 몫 = 받은 돈 + 남은 받을 돈 + 안 받기로 한 돈: 남은 받을 돈이 음수가 되지 않는지 봐요.
 */
export function validateExpense(amount: Won, shares: Share[], payments: Payment[]): Issue[] {
  const issues = validateAmount(amount)

  for (const share of shares) {
    if (!Number.isInteger(share.amount) || share.amount < 0) {
      issues.push({ code: 'share', shareId: share.id, message: `${share.name}의 몫을 0원 이상으로 적어 주세요.` })
      continue
    }
    const { received, remaining } = summarizeShare(share, payments)
    if (remaining < 0) {
      const settled = received + share.waivedAmount
      const what =
        share.waivedAmount === 0 ? '이미 받은 돈' : received === 0 ? '안 받기로 한 돈' : '받았거나 안 받기로 한 돈'
      issues.push({
        code: 'share-under-settled',
        shareId: share.id,
        message: `${share.name}의 몫은 ${what} ${won(settled)}보다 적게 고칠 수 없어요.`,
      })
    }
  }

  const shareTotal = shares.reduce((sum, s) => sum + s.amount, 0)
  if (shareTotal > amount) {
    issues.push({
      code: 'shares-over-total',
      message: `친구들 몫의 합 ${won(shareTotal)}이 결제한 금액 ${won(amount)}보다 많아요.`,
    })
  }
  return issues
}
