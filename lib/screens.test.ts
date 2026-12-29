import { expect, test } from 'vitest'
import { screenList } from '@/lib/screens'

test('화면 번호가 겹치지 않는다', () => {
  const ids = screenList.map((s) => s.id)
  expect(new Set(ids).size).toBe(ids.length)
})

test('없앤 1-6 화면이 목록에 없다', () => {
  expect(screenList.some((s) => s.label.startsWith('1-6'))).toBe(false)
})
