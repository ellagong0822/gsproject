'use client'

import { CalendarDays, ChartPie, HandCoins, PenLine, Tags } from 'lucide-react'
import { useEffect, useId, useRef, type ReactNode } from 'react'
import { cn } from '@/lib/utils'

export type Tab = 'input' | 'calendar' | 'report' | 'receivable' | 'category'

const tabs: { id: Tab; label: string; icon: typeof PenLine }[] = [
  { id: 'report', label: '리포트', icon: ChartPie },
  { id: 'input', label: '입력', icon: PenLine },
  { id: 'calendar', label: '캘린더', icon: CalendarDays },
  { id: 'receivable', label: '받을 돈', icon: HandCoins },
  { id: 'category', label: '항목', icon: Tags },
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
      className="relative isolate mx-auto flex min-h-dvh w-full max-w-[430px] flex-col bg-background bg-body min-[431px]:shadow-2xl min-[431px]:shadow-deep/30"
    >
      <div
        aria-hidden="true"
        className={cn(
          'bg-forest pointer-events-none absolute inset-x-0 -z-10',
          tab ? 'bottom-[calc(var(--tabbar-height)+env(safe-area-inset-bottom))]' : 'bottom-0',
        )}
      />
      {/* 홈 화면 앱에서 시계와 배터리 뒤의 바탕. 화면을 내려도 글자가 겹치지 않아요. 브라우저에서는 높이가 0이에요 */}
      <div
        aria-hidden="true"
        className="fixed inset-x-0 top-0 z-30 mx-auto h-[env(safe-area-inset-top)] w-full max-w-[430px] bg-deep"
      />
      <main
        className={cn(
          'flex flex-1 flex-col px-5 pt-[env(safe-area-inset-top)]',
          tab ? 'pb-[calc(var(--tabbar-height)+env(safe-area-inset-bottom)+var(--forest-height)+1rem)]' : 'pb-[calc(var(--forest-height)+1rem)]',
        )}
      >
        {children}
      </main>
      {tab && <BottomTabs active={tab} onTab={onTab} />}
    </div>
  )
}

/** 가운데에 크게 보여주는 탭. 저장 칸을 가리지 않게 탭 높이 안에서만 키워요 */
const MAIN_TAB: Tab = 'calendar'

function BottomTabs({ active, onTab }: { active: Tab; onTab: (tab: Tab) => void }) {
  return (
    <nav
      aria-label="메뉴"
      className="fixed inset-x-0 bottom-0 z-30 mx-auto w-full max-w-[430px] bg-deep pb-[env(safe-area-inset-bottom)]"
    >
      <ul className="grid h-[var(--tabbar-height)] grid-cols-5">
        {tabs.map(({ id, label, icon: Icon }) => {
          const isActive = id === active
          const isMain = id === MAIN_TAB
          return (
            <li key={id} className="flex">
              <button
                type="button"
                onClick={() => onTab(id)}
                aria-current={isActive ? 'page' : undefined}
                className={cn(
                  'flex flex-1 flex-col items-center justify-center gap-0.5',
                  isMain ? 'text-sm leading-[18px]' : 'text-xs',
                  isActive ? 'font-bold text-white' : isMain ? 'font-semibold text-white' : 'font-medium text-sand',
                )}
              >
                <span
                  className={cn(
                    'flex items-center justify-center rounded-full',
                    isMain ? 'size-11' : 'h-8 w-14',
                    isActive ? 'bg-sage text-deep' : isMain && 'bg-moss text-white',
                  )}
                >
                  <Icon className={isMain ? 'size-7' : 'size-6'} strokeWidth={isActive ? 2.25 : 1.75} aria-hidden="true" />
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
          <span className="mx-auto h-1 w-10 shrink-0 rounded-full bg-sage" aria-hidden="true" />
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
