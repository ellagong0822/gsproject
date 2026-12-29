import { describe, expect, test } from 'vitest'
import { emptyLedger, makeExpense, makePayment, makeShare } from '@/lib/domain/fixtures'
import { settle, settleEach, type SettleResult } from '@/lib/domain/settle'
import type { Ledger } from '@/lib/domain/types'

/** 저녁(12/30): 지우 11,000 민서 11,000 하준 7,000 / 택시(12/31): 지우 3,333 */
function dinnerAndTaxi(): Ledger {
  return {
    ...emptyLedger(),
    expenses: [makeExpense('저녁', '2026-12-30', 40000), makeExpense('택시', '2026-12-31', 10000)],
    shares: [
      makeShare('저녁', '지우', 11000),
      makeShare('저녁', '민서', 11000),
      makeShare('저녁', '하준', 7000),
      makeShare('택시', '지우', 3333),
    ],
  }
}

/** 보기 쉽게 [지출, 이름, 금액]으로 */
const rows = (result: SettleResult) =>
  result.kind === 'split' ? result.allocations.map((a) => [a.expenseId, a.name, a.amount]) : result

describe('S2-4a 규칙 1~3', () => {
  test('이름이 없으면 확인받는다', () => {
    expect(settle(dinnerAndTaxi(), [], 11000)).toEqual({ kind: 'check', reason: 'no-name' })
  })

  test('받을 돈 목록에 없는 이름이 섞여 있으면 확인받는다', () => {
    expect(settle(dinnerAndTaxi(), ['엄마'], 50000)).toEqual({ kind: 'check', reason: 'not-found', names: ['엄마'] })
    expect(settle(dinnerAndTaxi(), ['지우', '엄마'], 1000)).toEqual({
      kind: 'check',
      reason: 'not-found',
      names: ['엄마'],
    })
  })

  test('이미 다 받았거나 안 받기로 한 사람은 목록에 없는 것으로 본다', () => {
    const ledger = dinnerAndTaxi()
    ledger.payments.push(makePayment('저녁-민서', '2026-12-31', 11000))
    ledger.shares[2].waivedAmount = 7000
    expect(settle(ledger, ['민서'], 1000)).toMatchObject({ reason: 'not-found' })
    expect(settle(ledger, ['하준'], 1000)).toMatchObject({ reason: 'not-found' })
  })

  test('지우 20,000원: 받을 돈 14,333원보다 많아 빼지 않는다', () => {
    expect(settle(dinnerAndTaxi(), ['지우'], 20000)).toEqual({
      kind: 'check',
      reason: 'too-much',
      names: ['지우'],
      receivable: 14333,
    })
  })

  test('지우 14,333원: 두 지출을 모두 정산한다', () => {
    expect(rows(settle(dinnerAndTaxi(), ['지우'], 14333))).toEqual([
      ['택시', '지우', 3333],
      ['저녁', '지우', 11000],
    ])
  })

  test('여러 명의 총합과 같으면 모두 정산한다', () => {
    expect(rows(settle(dinnerAndTaxi(), ['지우', '하준'], 21333))).toEqual([
      ['택시', '지우', 3333],
      ['저녁', '지우', 11000],
      ['저녁', '하준', 7000],
    ])
  })

  test('0원, 음수, 소수는 계산하지 않는다', () => {
    for (const amount of [0, -1, 0.5]) expect(() => settle(dinnerAndTaxi(), ['지우'], amount)).toThrow(RangeError)
  })
})

describe('S2-4b 규칙 4, 5', () => {
  test('지우 11,000원: 금액이 같은 저녁에서만 뺀다', () => {
    expect(rows(settle(dinnerAndTaxi(), ['지우'], 11000))).toEqual([['저녁', '지우', 11000]])
  })

  test('지우 12,000원: 최신인 택시부터 빼고 나머지는 저녁에서 뺀다', () => {
    expect(rows(settle(dinnerAndTaxi(), ['지우'], 12000))).toEqual([
      ['택시', '지우', 3333],
      ['저녁', '지우', 8667],
    ])
  })

  test('지우 5,000원: 택시 3,333원, 저녁 1,667원', () => {
    expect(rows(settle(dinnerAndTaxi(), ['지우'], 5000))).toEqual([
      ['택시', '지우', 3333],
      ['저녁', '지우', 1667],
    ])
  })

  test('최신 지출보다 적게 보내면 그 지출에서만 뺀다', () => {
    expect(rows(settle(dinnerAndTaxi(), ['지우'], 1000))).toEqual([['택시', '지우', 1000]])
  })

  test('이미 일부를 받았으면 남은 돈으로 비교한다', () => {
    const ledger = dinnerAndTaxi()
    ledger.payments.push(makePayment('저녁-지우', '2026-12-31', 4000))
    expect(rows(settle(ledger, ['지우'], 7000))).toEqual([['저녁', '지우', 7000]])
  })

  test('금액이 같은 지출이 여러 개면 최신 지출에서 뺀다. 적은 순서는 상관없다', () => {
    const ledger = emptyLedger()
    ledger.expenses.push(makeExpense('새것', '2026-12-31', 9000), makeExpense('옛것', '2026-12-01', 9000))
    ledger.shares.push(makeShare('옛것', '지우', 3000), makeShare('새것', '지우', 3000))
    expect(rows(settle(ledger, ['지우'], 3000))).toEqual([['새것', '지우', 3000]])
  })

  test('날짜가 같으면 나중에 적은 지출이 최신이다', () => {
    const ledger = emptyLedger()
    ledger.expenses.push(
      makeExpense('나중', '2026-12-31', 9000, { createdAt: 200 }),
      makeExpense('먼저', '2026-12-31', 9000, { createdAt: 100 }),
    )
    ledger.shares.push(makeShare('먼저', '지우', 3000), makeShare('나중', '지우', 3000))
    expect(rows(settle(ledger, ['지우'], 3000))).toEqual([['나중', '지우', 3000]])
    expect(rows(settle(ledger, ['지우'], 4000))).toEqual([
      ['나중', '지우', 3000],
      ['먼저', '지우', 1000],
    ])
  })

  test('나누기만 하고 기록은 바꾸지 않는다', () => {
    const ledger = dinnerAndTaxi()
    settle(ledger, ['지우'], 12000)
    expect(ledger).toEqual(dinnerAndTaxi())
  })
})

describe('S2-4c 규칙 6', () => {
  test('확인할 문장 8번: 저녁만 있을 때 지우와 하준의 18,000원은 총합과 같다', () => {
    const ledger = dinnerAndTaxi()
    ledger.expenses.pop()
    ledger.shares.pop()
    expect(rows(settle(ledger, ['지우', '하준'], 18000))).toEqual([
      ['저녁', '지우', 11000],
      ['저녁', '하준', 7000],
    ])
  })

  test('택시도 있을 때 18,000원은 저녁에서 두 사람의 몫을 더한 값과 같다', () => {
    expect(rows(settle(dinnerAndTaxi(), ['지우', '하준'], 18000))).toEqual([
      ['저녁', '지우', 11000],
      ['저녁', '하준', 7000],
    ])
  })

  test('어디에도 맞지 않으면 사람별 금액을 묻는다', () => {
    expect(settle(dinnerAndTaxi(), ['지우', '하준'], 15000)).toEqual({ kind: 'needs-amounts', names: ['지우', '하준'] })
  })

  test('한 사람만 관련된 지출과 금액이 같아도 넘겨짚지 않고 묻는다', () => {
    expect(settle(dinnerAndTaxi(), ['지우', '하준'], 3333)).toMatchObject({ kind: 'needs-amounts' })
  })

  test('같은 이름을 두 번 적으면 한 명으로 본다', () => {
    expect(rows(settle(dinnerAndTaxi(), ['지우', '지우'], 1000))).toEqual([['택시', '지우', 1000]])
  })

  test('사람별 금액을 받으면 사람마다 규칙 3~5를 적용한다', () => {
    expect(
      rows(
        settleEach(dinnerAndTaxi(), [
          { name: '지우', amount: 11000 },
          { name: '하준', amount: 4000 },
        ]),
      ),
    ).toEqual([
      ['저녁', '지우', 11000],
      ['저녁', '하준', 4000],
    ])
  })

  test('한 명이라도 받을 돈보다 많으면 아무것도 나누지 않는다', () => {
    expect(
      settleEach(dinnerAndTaxi(), [
        { name: '지우', amount: 5000 },
        { name: '하준', amount: 10000 },
      ]),
    ).toEqual({ kind: 'check', reason: 'too-much', names: ['하준'], receivable: 7000 })
  })
})
