import { describe, expect, test } from 'vitest'
import { makePayment, makeShare } from '@/lib/domain/fixtures'
import { validateAmount, validateExpense } from '@/lib/domain/validate'

const codes = (issues: { code: string }[]) => issues.map((i) => i.code)

describe('validateAmount', () => {
  test('1원부터 99,999,999원까지 저장할 수 있다', () => {
    expect(validateAmount(1)).toEqual([])
    expect(validateAmount(99_999_999)).toEqual([])
  })

  test('0원, 음수, 소수, 숫자가 아닌 값, 9자리는 막는다', () => {
    for (const bad of [0, -1, 1.5, NaN, Infinity]) expect(codes(validateAmount(bad))).toEqual(['amount'])
    expect(validateAmount(100_000_000)).toEqual([
      { code: 'amount-over-max', message: '금액은 99,999,999원까지 적을 수 있어요.' },
    ])
  })
})

describe('validateExpense', () => {
  const shares = [makeShare('저녁', '지우', 11000), makeShare('저녁', '민서', 11000), makeShare('저녁', '하준', 7000)]

  test('맞는 지출은 통과한다. 더치페이가 아니어도, 내 몫이 0원이어도 된다', () => {
    expect(validateExpense(40000, shares, [])).toEqual([])
    expect(validateExpense(4500, [], [])).toEqual([])
    expect(validateExpense(29000, shares, [])).toEqual([])
  })

  test('친구들 몫의 합이 결제한 금액보다 1원이라도 많으면 막는다', () => {
    expect(validateExpense(28999, shares, [])).toEqual([
      { code: 'shares-over-total', message: '친구들 몫의 합 29,000원이 결제한 금액 28,999원보다 많아요.' },
    ])
  })

  test('이미 받은 돈보다 적은 몫은 막고, 같으면 통과한다', () => {
    const paid = [makePayment('저녁-민서', '2026-12-31', 11000)]
    expect(validateExpense(40000, [makeShare('저녁', '민서', 10999)], paid)).toEqual([
      {
        code: 'share-under-settled',
        shareId: '저녁-민서',
        message: '민서의 몫은 이미 받은 돈 11,000원보다 적게 고칠 수 없어요.',
      },
    ])
    expect(validateExpense(40000, [makeShare('저녁', '민서', 11000)], paid)).toEqual([])
  })

  test('PRD 확인 K: 11,000원을 안 받기로 한 뒤 몫을 5,000원으로 고치면 막는다', () => {
    expect(validateExpense(40000, [makeShare('저녁', '지우', 5000, 11000)], [])[0]).toMatchObject({
      code: 'share-under-settled',
      message: '지우의 몫은 안 받기로 한 돈 11,000원보다 적게 고칠 수 없어요.',
    })
  })

  test('받은 돈과 안 받기로 한 돈은 더해서 비교한다', () => {
    const paid = [makePayment('저녁-지우', '2026-12-31', 5000)]
    expect(validateExpense(40000, [makeShare('저녁', '지우', 10999, 6000)], paid)[0].message).toBe(
      '지우의 몫은 받았거나 안 받기로 한 돈 11,000원보다 적게 고칠 수 없어요.',
    )
    expect(validateExpense(40000, [makeShare('저녁', '지우', 11000, 6000)], paid)).toEqual([])
  })

  test('음수나 소수인 몫은 막는다', () => {
    expect(codes(validateExpense(40000, [makeShare('저녁', '지우', -1)], []))).toEqual(['share'])
    expect(codes(validateExpense(40000, [makeShare('저녁', '지우', 0.5)], []))).toEqual(['share'])
  })

  test('문제가 여러 개면 모두 알려준다', () => {
    const paid = [makePayment('저녁-민서', '2026-12-31', 11000)]
    const bad = [makeShare('저녁', '지우', 9000), makeShare('저녁', '민서', 5000)]
    expect(codes(validateExpense(10000, bad, paid))).toEqual(['share-under-settled', 'shares-over-total'])
  })
})
