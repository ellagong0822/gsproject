import { describe, expect, test } from 'vitest'
import { splitEvenly } from '@/lib/domain/split'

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
