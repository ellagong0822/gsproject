import { neon } from '@neondatabase/serverless'
import type { GuestbookPost } from './message'

// 방명록 DB에 읽고 써요. 서버 함수에서만 불러요.

const LIST_LIMIT = 50
/** 도배 방지: 방명록 전체에서 1분 동안 받는 글 수 (Q11) */
const POSTS_PER_MINUTE = 10
const DB_TIMEOUT_MS = 10_000

const connect = (url: string) => neon(url, { fetchOptions: { signal: AbortSignal.timeout(DB_TIMEOUT_MS) } })

const toPost = (row: Record<string, unknown>): GuestbookPost => ({
  id: String(row.id),
  message: String(row.message),
  createdAt: new Date(row.created_at as string | Date).toISOString(),
})

export async function listPosts(url: string): Promise<GuestbookPost[]> {
  const rows = await connect(url)`
    select id, message, created_at from guestbook order by id desc limit ${LIST_LIMIT}`
  return rows.map(toPost)
}

/** 1분에 받을 수 있는 수를 넘으면 저장하지 않고 null */
export async function addPost(url: string, message: string): Promise<GuestbookPost | null> {
  const rows = await connect(url)`
    insert into guestbook (message)
    select ${message}::text
    where (select count(*) from guestbook where created_at > now() - interval '1 minute') < ${POSTS_PER_MINUTE}::int
    returning id, message, created_at`
  return rows.length === 0 ? null : toPost(rows[0])
}
