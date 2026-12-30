'use client'

import { LoaderCircle, MessageCircle, TriangleAlert } from 'lucide-react'
import { useRouter } from 'next/navigation'
import { useCallback, useEffect, useId, useState } from 'react'
import { AppFrame } from '@/components/app/app-frame'
import { AppButton, Card, EmptyState, FieldError, Hero, ScreenHeader } from '@/components/app/kit'
import { MESSAGE_LIMIT, messageLength, type GuestbookPost } from '@/lib/guestbook/message'

type List = { status: 'loading' } | { status: 'failed' } | { status: 'ready'; posts: GuestbookPost[] }

const NOT_SAVED = '지금은 글을 남길 수 없어요. 적은 글은 그대로 있으니 잠시 뒤에 다시 눌러 주세요.'
const TOO_MANY = '방금 글이 많이 올라왔어요. 1분 뒤에 다시 남겨 주세요.'

const timeFormat = new Intl.DateTimeFormat('ko-KR', {
  year: 'numeric',
  month: 'long',
  day: 'numeric',
  hour: 'numeric',
  minute: '2-digit',
})

async function fetchPosts(): Promise<List> {
  try {
    const response = await fetch('/api/guestbook', { cache: 'no-store' })
    if (!response.ok) return { status: 'failed' }
    const { posts } = (await response.json()) as { posts: GuestbookPost[] }
    return { status: 'ready', posts }
  } catch {
    return { status: 'failed' }
  }
}

/* 방명록. 가계부 기록과는 따로, 모두에게 공개되는 글이에요 */
export function GuestbookScreen() {
  const router = useRouter()
  const id = useId()
  const [list, setList] = useState<List>({ status: 'loading' })
  const [text, setText] = useState('')
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const load = useCallback(async () => setList(await fetchPosts()), [])
  useEffect(() => {
    void load()
  }, [load])

  const length = messageLength(text.trim())
  const tooLong = length > MESSAGE_LIMIT
  const message = tooLong ? `${MESSAGE_LIMIT}자까지 적을 수 있어요.` : error

  const submit = async () => {
    setSaving(true)
    setError(null)
    try {
      const response = await fetch('/api/guestbook', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ message: text }),
      })
      if (response.ok) {
        setText('')
        await load()
      } else setError(response.status === 429 ? TOO_MANY : NOT_SAVED)
    } catch {
      setError(NOT_SAVED)
    }
    setSaving(false)
  }

  return (
    <AppFrame onTab={() => {}}>
      <div className="flex flex-col gap-5">
        <Hero className="pb-6">
          <ScreenHeader title="방명록" onBack={() => router.push('/')} />
          <p className="text-sm text-sand">누구나 이름 없이 한마디를 남길 수 있어요</p>
        </Hero>

        <form
          className="flex flex-col gap-2"
          onSubmit={(e) => {
            e.preventDefault()
            void submit()
          }}
        >
          <label htmlFor={id} className="text-sm font-medium">
            남길 글
          </label>
          <textarea
            id={id}
            rows={3}
            value={text}
            disabled={saving}
            onChange={(e) => {
              setText(e.target.value)
              setError(null)
            }}
            placeholder="예) 잘 보고 가요!"
            aria-invalid={tooLong || undefined}
            aria-describedby={`${id}-notice ${id}-count`}
            className="w-full resize-none rounded-2xl border border-input bg-card p-4 text-base leading-relaxed outline-none placeholder:text-muted-foreground/85 focus:border-foreground disabled:bg-muted disabled:text-muted-foreground"
          />
          <div className="flex items-start justify-between gap-3 text-sm leading-relaxed">
            <p id={`${id}-notice`} className="text-pretty">
              모두에게 공개돼요. 이름, 연락처, 계좌번호는 적지 마세요.
            </p>
            <p id={`${id}-count`} className="shrink-0 tabular-nums">
              {length} / {MESSAGE_LIMIT}
            </p>
          </div>
          {message && (
            <div role="alert" className="rounded-xl bg-card p-3.5">
              <FieldError id={`${id}-error`}>{message}</FieldError>
            </div>
          )}
          <AppButton type="submit" disabled={saving || length === 0 || tooLong} className="w-full">
            {saving ? '남기고 있어요' : '남기기'}
          </AppButton>
        </form>

        {list.status === 'loading' && (
          <p role="status" className="flex items-center justify-center gap-2 py-10 text-sm font-medium">
            <LoaderCircle className="size-5 animate-spin" aria-hidden="true" />
            글을 불러오고 있어요
          </p>
        )}
        {list.status === 'failed' && (
          <EmptyState
            icon={<TriangleAlert className="size-6" aria-hidden="true" />}
            title="방명록을 불러오지 못했어요"
            description="지금은 방명록에 연결할 수 없어요. 가계부는 그대로 쓸 수 있어요."
            action={
              <AppButton
                variant="secondary"
                size="sm"
                onClick={() => {
                  setList({ status: 'loading' })
                  void load()
                }}
              >
                다시 불러오기
              </AppButton>
            }
          />
        )}
        {list.status === 'ready' && list.posts.length === 0 && (
          <EmptyState
            icon={<MessageCircle className="size-6" aria-hidden="true" />}
            title="아직 글이 없어요"
            description="첫 번째 글을 남겨 보세요."
          />
        )}
        {list.status === 'ready' && list.posts.length > 0 && (
          <ul aria-label="남긴 글" className="flex flex-col gap-3">
            {list.posts.map((post) => (
              <li key={post.id}>
                <Card className="flex flex-col gap-2">
                  <p className="text-base leading-relaxed break-words whitespace-pre-wrap [overflow-wrap:anywhere]">
                    {post.message}
                  </p>
                  <time dateTime={post.createdAt} className="text-sm text-muted-foreground">
                    {timeFormat.format(new Date(post.createdAt))}
                  </time>
                </Card>
              </li>
            ))}
          </ul>
        )}
      </div>
    </AppFrame>
  )
}
