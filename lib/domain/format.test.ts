import { expect, test } from 'vitest'
import { formatDayAmount, formatShort, formatTotal, formatWon } from '@/lib/domain/format'

test('금액에 쉼표를 넣는다', () => {
  expect(formatWon(0)).toBe('0원')
  expect(formatWon(29000)).toBe('29,000원')
  expect(formatWon(99_999_999)).toBe('99,999,999원')
})

test('합계에는 +나 -를 붙이고, 0원에는 붙이지 않는다', () => {
  expect(formatTotal(271000)).toBe('+ 271,000원')
  expect(formatTotal(-29000)).toBe('- 29,000원')
  expect(formatTotal(0)).toBe('0원')
})

test('10만 원 이상만 만 원 단위로 줄인다', () => {
  expect(formatShort(99_999)).toBe('99,999')
  expect(formatShort(100_000)).toBe('10만')
  expect(formatShort(123_000)).toBe('12.3만')
  expect(formatShort(1_000_000)).toBe('100만')
  expect(formatShort(12_345_000)).toBe('1,234만')
  expect(formatShort(99_999_999)).toBe('9,999만')
  expect(formatShort(199_999_998)).toBe('1.9억')
})

test('줄일 때 나머지는 버린다', () => {
  expect(formatShort(129_900)).toBe('12.9만')
  expect(formatShort(100_999)).toBe('10만')
  expect(formatShort(999_999)).toBe('99.9만')
})

test('날짜 칸의 수입은 +, 지출은 -', () => {
  expect(formatDayAmount('income', 300_000)).toBe('+30만')
  expect(formatDayAmount('expense', 123_000)).toBe('-12.3만')
  expect(formatDayAmount('expense', 29_000)).toBe('-29,000')
  expect(formatDayAmount('expense', 0)).toBe('0')
})
