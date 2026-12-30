'use client'

import { CalendarDays, HandCoins, PenLine } from 'lucide-react'
import { useEffect, useId, useRef, type ReactNode } from 'react'
import { cn } from '@/lib/utils'

export type Tab = 'input' | 'calendar' | 'receivable'

const tabs: { id: Tab; label: string; icon: typeof PenLine }[] = [
  { id: 'input', label: '입력', icon: PenLine },
  { id: 'calendar', label: '캘린더', icon: CalendarDays },
  { id: 'receivable', label: '받을 돈', icon: HandCoins },
]

export function AppFrame({
  children,
  tab,
  onTab,
  inert = false,
}: {
  children: ReactNode
  tab?: Tab
  /** 아래에서 올라온 창이 열려 있으면 뒤의 화면을 잠가요 */
  inert?: boolean
  onTab: (tab: Tab) => void
}) {
  return (
    <div
      inert={inert}
      className="relative mx-auto flex min-h-dvh w-full max-w-[430px] flex-col bg-background min-[431px]:border-x min-[431px]:border-border"
    >
      <main
        className={cn(
          'flex flex-1 flex-col px-5',
          tab ? 'pb-[calc(var(--tabbar-height)+env(safe-area-inset-bottom)+2rem)]' : 'pb-8',
        )}
      >
        {children}
      </main>
      {tab && <BottomTabs active={tab} onTab={onTab} />}
    </div>
  )
}

function BottomTabs({ active, onTab }: { active: Tab; onTab: (tab: Tab) => void }) {
  return (
    <nav
      aria-label="메뉴"
      className="fixed inset-x-0 bottom-0 z-30 mx-auto w-full max-w-[430px] border-t border-border bg-card pb-[env(safe-area-inset-bottom)] min-[431px]:border-x"
    >
      <ul className="grid h-[var(--tabbar-height)] grid-cols-3">
        {tabs.map(({ id, label, icon: Icon }) => {
          const isActive = id === active
          return (
            <li key={id} className="flex">
              <button
                type="button"
                onClick={() => onTab(id)}
                aria-current={isActive ? 'page' : undefined}
                className={cn(
                  'flex flex-1 flex-col items-center justify-center gap-0.5 text-xs',
                  isActive ? 'font-bold text-primary' : 'font-medium text-muted-foreground',
                )}
              >
                <span className={cn('flex h-8 w-14 items-center justify-center rounded-full', isActive && 'bg-accent')}>
                  <Icon className="size-6" strokeWidth={isActive ? 2.25 : 1.75} aria-hidden="true" />
                </span>
                {label}
              </button>
            </li>
          )
        })}
      </ul>
    </nav>
  )
}

export function BottomSheet({
  title,
  description,
  children,
  onClose,
  icon,
}: {
  title: string
  description?: ReactNode
  children: ReactNode
  onClose: () => void
  icon?: ReactNode
}) {
  const titleId = useId()
  const panelRef = useRef<HTMLDivElement>(null)

  // 창을 열 때만 초점을 옮겨요. 다시 그릴 때마다 옮기면 입력하던 칸에서 벗어나요.
  const closeRef = useRef(onClose)
  useEffect(() => {
    closeRef.current = onClose
  }, [onClose])
  useEffect(() => {
    panelRef.current?.focus()
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && closeRef.current()
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [])

  return (
    <div className="fixed inset-0 z-40 flex justify-center">
      <div className="relative flex w-full max-w-[430px] flex-col justify-end">
        <button
          type="button"
          aria-label="닫기"
          tabIndex={-1}
          onClick={onClose}
          className="absolute inset-0 bg-foreground/40 animate-in fade-in"
        />
        <div
          ref={panelRef}
          role="dialog"
          aria-modal="true"
          aria-labelledby={titleId}
          tabIndex={-1}
          className="relative flex max-h-[90dvh] flex-col gap-5 overflow-y-auto rounded-t-3xl bg-card px-5 pt-3 pb-[calc(1.25rem+env(safe-area-inset-bottom))] outline-none animate-in slide-in-from-bottom duration-300"
        >
          <span className="mx-auto h-1 w-10 shrink-0 rounded-full bg-input" aria-hidden="true" />
          <div className="flex flex-col gap-2">
            {icon}
            <h2 id={titleId} className="text-xl font-bold text-balance">
              {title}
            </h2>
            {description && <div className="text-sm leading-relaxed text-muted-foreground">{description}</div>}
          </div>
          {children}
        </div>
      </div>
    </div>
  )
}
