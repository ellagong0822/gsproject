import type { Won } from './types'

/** 숲 그림의 분위기. bright: 수입이 더 큼, dark: 지출이 더 큼, calm: 같거나 기록이 없음 */
export type Mood = 'bright' | 'dark' | 'calm'

/** 달 합계(수입 - 지출)로 숲의 분위기를 정해요 */
export const moodOf = (total: Won): Mood => (total > 0 ? 'bright' : total < 0 ? 'dark' : 'calm')
