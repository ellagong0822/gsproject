import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { GET, POST } from '@/app/api/guestbook/route'
import { addPost, listPosts } from './db'

vi.mock('./db', () => ({ addPost: vi.fn(), listPosts: vi.fn() }))

const saved = { id: '1', message: '안녕', createdAt: '2026-12-30T00:00:00.000Z' }
const post = (body: string) => POST(new Request('http://test/api/guestbook', { method: 'POST', body }))

beforeEach(() => {
  vi.stubEnv('DATABASE_URL', 'postgres://test')
  vi.mocked(addPost).mockReset().mockResolvedValue(saved)
  vi.mocked(listPosts).mockReset().mockResolvedValue([saved])
})
afterEach(() => {
  vi.unstubAllEnvs()
  vi.restoreAllMocks()
})

describe('/api/guestbook', () => {
  it('글 목록을 돌려줘요', async () => {
    const response = await GET()
    expect(response.status).toBe(200)
    expect(await response.json()).toEqual({ posts: [saved] })
  })
  it('공백을 뺀 글을 저장해요', async () => {
    expect((await post('{"message":" 안녕 "}')).status).toBe(201)
    expect(addPost).toHaveBeenCalledWith('postgres://test', '안녕')
  })
  it('잘못된 글은 DB에 보내지 않아요', async () => {
    for (const body of ['not json', '{"message":" "}', JSON.stringify({ message: 'a'.repeat(201) })]) {
      expect((await post(body)).status).toBe(400)
    }
    expect(addPost).not.toHaveBeenCalled()
  })
  it('1분에 받을 수를 넘으면 429', async () => {
    vi.mocked(addPost).mockResolvedValue(null)
    expect((await post('{"message":"안녕"}')).status).toBe(429)
  })
  it('접속 주소가 없으면 503', async () => {
    vi.stubEnv('DATABASE_URL', '')
    expect((await GET()).status).toBe(503)
    expect((await post('{"message":"안녕"}')).status).toBe(503)
  })
  it('DB 오류는 503이고, 오류 내용은 로그에 남기지 않아요', async () => {
    const log = vi.spyOn(console, 'error').mockImplementation(() => {})
    vi.mocked(addPost).mockRejectedValue(Object.assign(new Error('secret'), { code: '42P01' }))
    expect((await post('{"message":"안녕"}')).status).toBe(503)
    expect(log.mock.calls).toEqual([['guestbook db failed:', '42P01']])
  })
})
