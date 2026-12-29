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
