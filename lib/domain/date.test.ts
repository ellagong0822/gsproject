import { expect, test } from 'vitest'
import { formatDate, formatMonth, monthCells, monthOf, shiftMonth, toDateString } from './date'

test('12월 31일의 이른 아침과 늦은 밤에도 현지 날짜를 쓴다', () => {
  expect(toDateString(new Date(2026, 11, 31, 0, 1))).toBe('2026-12-31')
  expect(toDateString(new Date(2026, 11, 31, 8, 59))).toBe('2026-12-31')
  expect(toDateString(new Date(2026, 11, 31, 23, 59))).toBe('2026-12-31')
  expect(toDateString(new Date(2027, 0, 1, 0, 0))).toBe('2027-01-01')
})

test('해를 넘겨 달을 옮긴다', () => {
  expect(shiftMonth('2026-12', 1)).toBe('2027-01')
  expect(shiftMonth('2027-01', -1)).toBe('2026-12')
  expect(monthOf('2026-12-31')).toBe('2026-12')
})

test('2026년 12월은 화요일에 시작하고 31일까지 있다', () => {
  const cells = monthCells('2026-12')
  expect(cells.slice(0, 3)).toEqual([null, null, '2026-12-01'])
  expect(cells.filter(Boolean)).toHaveLength(31)
  expect(cells.length % 7).toBe(0)
  expect(monthCells('2028-02').filter(Boolean)).toHaveLength(29)
})

test('날짜와 달을 한국어로 보여준다', () => {
  expect(formatDate('2026-01-02')).toBe('1월 2일')
  expect(formatMonth('2026-12')).toBe('2026년 12월')
})
