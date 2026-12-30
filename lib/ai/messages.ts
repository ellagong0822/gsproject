import type { UnsupportedReason } from './answer'

/** 처리할 수 없는 글의 이유와 고쳐 쓰는 예 (PRD 4장 1-1) */
export const unsupportedMessages: Record<UnsupportedReason, { lines: string[]; example: string }> = {
  friend_paid: {
    lines: ['친구가 낸 돈은 아직 적을 수 없어요.', '친구에게 돈을 보낸 뒤 이렇게 적어 주세요.'],
    example: '지우에게 점심값 만 원 보냄',
  },
  multiple: { lines: ['지출은 한 번에 하나씩 적어 주세요.'], example: '점심 8천 원' },
  not_money: { lines: ['쓴 돈이나 받은 돈을 찾지 못했어요.'], example: '지우랑 점심 2만 원 내가 냄' },
}
