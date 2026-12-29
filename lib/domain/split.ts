import type { Won } from './types'

/**
 * 나와 친구들이 똑같이 나눠요 (PRD 6장 나누기 2, 3번).
 * 친구 몫은 1원 미만을 버리고, 남는 돈은 내 몫에 넣어요.
 */
export function splitEvenly(total: Won, friendCount: number): { friendShare: Won; myShare: Won } {
  if (!Number.isSafeInteger(total) || total < 0) throw new RangeError('금액은 0 이상의 정수여야 해요')
  if (!Number.isSafeInteger(friendCount) || friendCount < 0) throw new RangeError('친구 수는 0 이상의 정수여야 해요')

  if (friendCount === 0) return { friendShare: 0, myShare: total }

  const friendShare = Math.floor(total / (friendCount + 1))
  return { friendShare, myShare: total - friendShare * friendCount }
}

/** 나눌 친구. fixedAmount가 null이면 남은 돈을 나와 똑같이 나눠요 */
export type SplitFriend = { name: string; fixedAmount: Won | null }

export type SplitResult = { shares: { name: string; amount: Won }[]; myShare: Won }

/**
 * 금액이 정해진 친구의 몫을 먼저 빼고, 남은 돈을 나머지 친구와 내가 나눠요 (PRD 6장 나누기).
 * 정해진 금액의 합이 결제한 금액보다 크면 나눌 수 없으므로 null을 돌려줘요.
 */
export function splitExpense(total: Won, friends: SplitFriend[]): SplitResult | null {
  let fixedTotal = 0
  let evenCount = 0
  for (const { fixedAmount } of friends) {
    if (fixedAmount === null) {
      evenCount += 1
      continue
    }
    if (!Number.isSafeInteger(fixedAmount) || fixedAmount < 0) {
      throw new RangeError('정해진 금액은 0 이상의 정수여야 해요')
    }
    fixedTotal += fixedAmount
  }
  if (fixedTotal > total) return null

  const { friendShare, myShare } = splitEvenly(total - fixedTotal, evenCount)
  return {
    shares: friends.map(({ name, fixedAmount }) => ({ name, amount: fixedAmount ?? friendShare })),
    myShare,
  }
}
