import { addPost, listPosts } from '@/lib/guestbook/db'
import { readMessage } from '@/lib/guestbook/message'

export const maxDuration = 15

const fail = (status: number, error: string) => Response.json({ error }, { status })

/** 글이나 접속 주소가 로그에 남지 않도록 오류 코드만 적어요 */
function dbFailed(error: unknown) {
  console.error('guestbook db failed:', (error as { code?: unknown } | null)?.code ?? 'unknown')
  return fail(503, 'db_unavailable')
}

export async function GET() {
  const url = process.env.DATABASE_URL
  if (!url) return fail(503, 'db_unavailable')
  try {
    return Response.json({ posts: await listPosts(url) })
  } catch (error) {
    return dbFailed(error)
  }
}

export async function POST(request: Request) {
  const message = readMessage(await request.json().catch(() => null))
  if (message === null) return fail(400, 'bad_request')

  const url = process.env.DATABASE_URL
  if (!url) return fail(503, 'db_unavailable')
  try {
    const post = await addPost(url, message)
    return post === null ? fail(429, 'too_many') : Response.json({ post }, { status: 201 })
  } catch (error) {
    return dbFailed(error)
  }
}
