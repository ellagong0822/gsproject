import { describe, expect, test } from 'vitest'
import { splitEvenly, splitExpense } from '@/lib/domain/split'

describe('splitEvenly', () => {
  test('PRD 예시: 10,000원을 나와 친구 2명이 나누면 친구 3,333원, 나 3,334원', () => {
    expect(splitEvenly(10000, 2)).toEqual({ friendShare: 3333, myShare: 3334 })
  })

  test('나누어떨어지면 모두 같다', () => {
    expect(splitEvenly(20000, 1)).toEqual({ friendShare: 10000, myShare: 10000 })
  })

  test('남는 돈이 여러 원이어도 모두 내 몫이다', () => {
    expect(splitEvenly(10003, 3)).toEqual({ friendShare: 2500, myShare: 2503 })
  })

  test('친구가 없으면 전액이 내 몫이다', () => {
    expect(splitEvenly(4500, 0)).toEqual({ friendShare: 0, myShare: 4500 })
  })

  test('사람 수보다 적은 금액이면 친구 몫은 0원이다', () => {
    expect(splitEvenly(2, 2)).toEqual({ friendShare: 0, myShare: 2 })
  })

  test('어떤 금액이든 몫의 합은 결제한 금액과 같고, 내가 더 내는 돈은 사람 수보다 적다', () => {
    for (const total of [1, 7, 999, 10000, 33333, 40001, 99_999_999]) {
      for (let friends = 0; friends <= 20; friends++) {
        const { friendShare, myShare } = splitEvenly(total, friends)
        expect(friendShare * friends + myShare).toBe(total)
        expect(myShare - friendShare).toBeGreaterThanOrEqual(0)
        if (friends > 0) expect(myShare - friendShare).toBeLessThanOrEqual(friends)
      }
    }
  })

  test('소수나 음수는 계산하지 않는다', () => {
    expect(() => splitEvenly(100.5, 1)).toThrow(RangeError)
    expect(() => splitEvenly(-1, 1)).toThrow(RangeError)
    expect(() => splitEvenly(100, -1)).toThrow(RangeError)
  })
})

describe('splitExpense', () => {
  const even = (name: string) => ({ name, fixedAmount: null })
  const fixed = (name: string, fixedAmount: number) => ({ name, fixedAmount })

  test('PRD 예시: 40,000원에서 하준만 7,000원이면 나머지는 11,000원씩', () => {
    expect(splitExpense(40000, [even('지우'), even('민서'), fixed('하준', 7000)])).toEqual({
      shares: [
        { name: '지우', amount: 11000 },
        { name: '민서', amount: 11000 },
        { name: '하준', amount: 7000 },
      ],
      myShare: 11000,
    })
  })

  test('정해진 금액이 없으면 똑같이 나눈다', () => {
    expect(splitExpense(10000, [even('지우'), even('민서')])).toEqual({
      shares: [
        { name: '지우', amount: 3333 },
        { name: '민서', amount: 3333 },
      ],
      myShare: 3334,
    })
  })

  test('정해진 금액을 뺀 뒤 남는 돈은 내 몫이다', () => {
    expect(splitExpense(10000, [fixed('하준', 1000), even('지우')])).toEqual({
      shares: [
        { name: '하준', amount: 1000 },
        { name: '지우', amount: 4500 },
      ],
      myShare: 4500,
    })
    expect(splitExpense(10000, [fixed('하준', 999), even('지우')])?.myShare).toBe(4501)
  })

  test('모두 금액이 정해져 있으면 나머지는 전부 내 몫이다', () => {
    expect(splitExpense(40000, [fixed('지우', 11000), fixed('하준', 7000)])?.myShare).toBe(22000)
  })

  test('정해진 금액이 0원이면 나누는 사람으로 세지 않는다', () => {
    expect(splitExpense(10000, [fixed('하준', 0), even('지우')])).toEqual({
      shares: [
        { name: '하준', amount: 0 },
        { name: '지우', amount: 5000 },
      ],
      myShare: 5000,
    })
  })

  test('정해진 금액의 합이 결제한 금액과 같으면 내 몫은 0원, 크면 나눌 수 없다', () => {
    expect(splitExpense(10000, [fixed('지우', 10000)])?.myShare).toBe(0)
    expect(splitExpense(10000, [fixed('지우', 6000), fixed('민서', 4001)])).toBeNull()
  })

  test('결제한 금액을 고쳐 다시 나눠도 직접 고친 몫은 그대로다', () => {
    const friends = [even('지우'), even('민서'), fixed('하준', 7000)]
    expect(splitExpense(43000, friends)).toEqual({
      shares: [
        { name: '지우', amount: 12000 },
        { name: '민서', amount: 12000 },
        { name: '하준', amount: 7000 },
      ],
      myShare: 12000,
    })
  })

  test('몫의 합은 항상 결제한 금액과 같다', () => {
    for (const total of [7000, 10001, 40000, 99_999_999]) {
      for (let n = 0; n <= 10; n++) {
        const result = splitExpense(total, [fixed('하준', 7000), ...Array.from({ length: n }, (_, i) => even(`친구${i}`))])
        const friendTotal = result!.shares.reduce((sum, s) => sum + s.amount, 0)
        expect(friendTotal + result!.myShare).toBe(total)
      }
    }
  })

  test('정해진 금액이 음수나 소수면 계산하지 않는다', () => {
    expect(() => splitExpense(10000, [fixed('지우', -1)])).toThrow(RangeError)
    expect(() => splitExpense(10000, [fixed('지우', 0.5)])).toThrow(RangeError)
  })
})
