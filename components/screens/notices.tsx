'use client'

import { FileWarning, ShieldAlert } from 'lucide-react'
import { useState, type ReactNode } from 'react'
import { BottomSheet } from '@/components/app/app-frame'
import { ActionRow, AppButton, Card, GuestbookLink, Hero, Won } from '@/components/app/kit'
import type { Receivable } from '@/lib/domain/settle'

const onboardingLines = [
  '적은 글은 정리를 위해 Google의 AI로 보내져요. 제품 개선에 쓰이거나 사람이 읽을 수도 있어요.',
  '친구 이름은 별명으로 적고, 계좌번호와 카드번호는 적지 마세요.',
  '기록은 이 브라우저에만 저장돼요. 다른 기기에서는 보이지 않아요. 브라우저 데이터를 지우면 사라져요.',
  '아이폰 Safari에서는 한동안 쓰지 않으면 기록이 지워질 수 있어요. 처음부터 홈 화면에 추가해서 쓰는 것이 좋아요.',
  '만 18세 이상만 사용할 수 있어요.',
]

/* 0-1 첫 안내 */
export function OnboardingScreen({ onAgree }: { onAgree: () => void }) {
  return (
    <div className="flex flex-1 flex-col justify-between gap-10">
      <div className="flex flex-col gap-6">
        <Hero className="relative pt-16 pb-7">
          <GuestbookLink className="absolute top-2 right-4" />
          <h1 className="text-2xl font-bold leading-snug text-balance">시작하기 전에 읽어 주세요</h1>
        </Hero>
        <Card>
          <ul className="flex flex-col gap-5">
            {onboardingLines.map((line) => (
              <li key={line} className="flex gap-3 text-base leading-relaxed">
                <span className="mt-2.5 size-1.5 shrink-0 rounded-full bg-moss" aria-hidden="true" />
                <span className="text-pretty">{line}</span>
              </li>
            ))}
          </ul>
        </Card>
      </div>
      <AppButton onClick={onAgree} className="w-full">
        만 18세 이상이고, 확인했어요
      </AppButton>
    </div>
  )
}

/* 0-2 저녁 안내 */
export function EveningSheet({
  receivables,
  onLater,
  onOpen,
}: {
  receivables: Receivable[]
  onLater: () => void
  onOpen: () => void
}) {
  return (
    <BottomSheet title="아직 받을 돈이 있어요" onClose={onLater}>
      <Won
        amount={receivables.reduce((sum, r) => sum + r.total, 0)}
        className="text-3xl font-bold text-receivable"
      />
      <ul className="flex flex-col divide-y divide-border rounded-xl border border-border px-3.5">
        {receivables.map((r) => (
          <li key={r.name} className="flex min-h-12 items-center justify-between gap-3">
            <span className="min-w-0 truncate font-medium">{r.name}</span>
            <Won amount={r.total} className="font-semibold" />
          </li>
        ))}
      </ul>
      <ActionRow>
        <AppButton variant="secondary" onClick={onLater}>
          나중에
        </AppButton>
        <AppButton onClick={onOpen}>받을 돈 보기</AppButton>
      </ActionRow>
    </BottomSheet>
  )
}

/* 저장된 기록을 읽을 수 없을 때 (Q8) */
/** 앱을 쓸 수 없을 때의 틀. 이유와 할 일을 카드 하나에 담아요 */
function ProblemScreen({
  title,
  icon,
  description,
  children,
}: {
  title: string
  icon: ReactNode
  description: string
  children: ReactNode
}) {
  return (
    <div className="flex flex-col gap-5">
      <Hero className="pt-16 pb-7">
        <h1 className="text-2xl font-bold">{title}</h1>
      </Hero>
      <Card className="flex flex-col items-center gap-5 px-5 py-8 text-center">
        <span className="flex size-12 items-center justify-center rounded-full bg-moss text-white">{icon}</span>
        <p className="text-base leading-relaxed text-pretty">{description}</p>
        <div className="flex w-full flex-col gap-3">{children}</div>
      </Card>
    </div>
  )
}

export function UnreadableScreen({
  reason,
  onStartFresh,
}: {
  reason: 'broken' | 'newer'
  onStartFresh: () => string | null
}) {
  const [asking, setAsking] = useState(false)
  const [error, setError] = useState<string | null>(null)
  return (
    <ProblemScreen
      title="저장된 기록을 읽을 수 없어요"
      icon={<FileWarning className="size-6" aria-hidden="true" />}
      description={
        reason === 'newer'
          ? '더 새로운 버전의 앱에서 저장한 기록이에요. 먼저 새로고침해 보세요.'
          : '기록이 깨졌을 수 있어요. 기록을 지키려고 저장을 막아 두었어요.'
      }
    >
      <AppButton onClick={() => window.location.reload()}>새로고침</AppButton>
      <AppButton variant="secondary" onClick={() => setAsking(true)}>
        새로 시작하기
      </AppButton>
      {asking && (
        <BottomSheet
          title="빈 기록으로 새로 시작할까요?"
          description={<p>읽지 못한 기록은 지우지 않고 이 브라우저에 따로 옮겨 두지만, 앱에서는 볼 수 없어요.</p>}
          onClose={() => setAsking(false)}
        >
          {error && (
            <p role="alert" className="text-sm text-destructive">
              {error}
            </p>
          )}
          <ActionRow>
            <AppButton variant="secondary" onClick={() => setAsking(false)}>
              취소
            </AppButton>
            <AppButton variant="danger" onClick={() => setError(onStartFresh())}>
              새로 시작하기
            </AppButton>
          </ActionRow>
        </BottomSheet>
      )}
    </ProblemScreen>
  )
}

export function UnavailableScreen() {
  return (
    <ProblemScreen
      title="이 브라우저에는 저장할 수 없어요"
      icon={<ShieldAlert className="size-6" aria-hidden="true" />}
      description="브라우저가 저장을 막고 있어요. 쿠키와 사이트 데이터를 허용하거나, Safari나 Chrome에서 링크를 다시 열어 주세요."
    >
      <AppButton onClick={() => window.location.reload()}>다시 열기</AppButton>
    </ProblemScreen>
  )
}
