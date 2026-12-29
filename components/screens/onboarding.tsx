'use client'

import { Moon } from 'lucide-react'
import { AppButton, ActionRow } from '@/components/app/kit'
import { BottomSheet } from '@/components/app/app-frame'
import { onboardingLines, today } from '@/lib/sample-data'

export function OnboardingScreen({ onAgree }: { onAgree: () => void }) {
  return (
    <div className="flex flex-1 flex-col justify-between gap-10 pt-16">
      <div className="flex flex-col gap-8">
        <h1 className="text-2xl font-bold leading-snug text-balance">
          시작하기 전에
          <br />
          알아 두세요
        </h1>
        <ul className="flex flex-col gap-5">
          {onboardingLines.map((line) => (
            <li key={line} className="flex gap-3 text-base leading-relaxed">
              <span className="mt-2.5 size-1.5 shrink-0 rounded-full bg-foreground" aria-hidden="true" />
              <span className="text-pretty">{line}</span>
            </li>
          ))}
        </ul>
      </div>
      <AppButton onClick={onAgree} className="w-full">
        만 18세 이상이고, 확인했어요
      </AppButton>
    </div>
  )
}

export function EveningSheet({ onLater, onWrite }: { onLater: () => void; onWrite: () => void }) {
  return (
    <BottomSheet
      title="오늘 쓴 돈, 적어 둘까요?"
      icon={
        <span className="flex size-11 items-center justify-center rounded-full bg-muted" aria-hidden="true">
          <Moon className="size-5" />
        </span>
      }
      description={
        <p className="text-pretty">
          {today.label}이 끝나기 전에 한 줄만 적어 두면 돼요. 친구 몫까지 결제했다면 받을 돈도 함께 정리해 드려요.
        </p>
      }
      onClose={onLater}
    >
      <ActionRow>
        <AppButton variant="secondary" onClick={onLater}>
          나중에
        </AppButton>
        <AppButton onClick={onWrite}>지금 적기</AppButton>
      </ActionRow>
    </BottomSheet>
  )
}
