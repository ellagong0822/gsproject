import { expect, test } from 'vitest'
import { moodOf } from '@/lib/domain/mood'

test('수입이 크면 밝고, 지출이 크면 어둡고, 같거나 기록이 없으면 보통이다', () => {
  expect(moodOf(1)).toBe('bright')
  expect(moodOf(-1)).toBe('dark')
  expect(moodOf(0)).toBe('calm')
})
