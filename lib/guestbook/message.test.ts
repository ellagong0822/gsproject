import { describe, expect, it } from 'vitest'
import { MESSAGE_LIMIT, readMessage } from './message'

describe('readMessage', () => {
  it('앞뒤 공백을 빼요', () => {
    expect(readMessage({ message: '  안녕하세요\n반가워요 \n' })).toBe('안녕하세요\n반가워요')
  })
  it('200자까지만 받고, 이모지는 한 글자로 세요', () => {
    expect(readMessage({ message: '가'.repeat(MESSAGE_LIMIT) })).not.toBeNull()
    expect(readMessage({ message: '🌳'.repeat(MESSAGE_LIMIT) })).not.toBeNull()
    expect(readMessage({ message: '가'.repeat(MESSAGE_LIMIT + 1) })).toBeNull()
  })
  it.each([null, 'text', {}, { message: 1 }, { message: '' }, { message: ' \n ' }, { message: 'a\0b' }, { message: '\ud83c' }])(
    '저장할 수 없는 값은 막아요: %j',
    (body) => {
      expect(readMessage(body)).toBeNull()
    },
  )
})
