import type { MonthString } from './month'
import type { DateString } from './types'

const pad = (n: number) => String(n).padStart(2, '0')

/** 기기의 현지 날짜. toISOString()은 UTC라서 한국에서는 오전 9시 전에 어제가 나와요 */
export const toDateString = (now: Date): DateString =>
  `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`

export const monthOf = (date: DateString): MonthString => date.slice(0, 7)

const parts = (value: string) => value.split('-').map(Number)

export function shiftMonth(month: MonthString, by: number): MonthString {
  const [year, m] = parts(month)
  const index = year * 12 + (m - 1) + by
  return `${Math.floor(index / 12)}-${pad((index % 12) + 1)}`
}

/** 달력의 칸. 일요일부터 시작하고, 이 달이 아닌 칸은 null이에요 */
export function monthCells(month: MonthString): (DateString | null)[] {
  const [year, m] = parts(month)
  const blanks = new Date(year, m - 1, 1).getDay()
  const days = new Date(year, m, 0).getDate()
  const cells: (DateString | null)[] = [
    ...Array.from({ length: blanks }, () => null),
    ...Array.from({ length: days }, (_, i) => `${month}-${pad(i + 1)}`),
  ]
  while (cells.length % 7 !== 0) cells.push(null)
  return cells
}

export const dayOf = (date: DateString) => parts(date)[2]

/** 12월 31일 */
export function formatDate(date: DateString): string {
  const [, month, day] = parts(date)
  return `${month}월 ${day}일`
}

/** 2026년 12월 */
export function formatMonth(month: MonthString): string {
  const [year, m] = parts(month)
  return `${year}년 ${m}월`
}
