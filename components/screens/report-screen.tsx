'use client'

import { ChartPie, ChevronDown, ChevronLeft, ChevronRight } from 'lucide-react'
import { useState } from 'react'
import { Card, EmptyState, Hero, Won } from '@/components/app/kit'
import { entryTitle } from '@/components/screens/calendar-screens'
import { isSpecial } from '@/lib/domain/category'
import { formatDate, formatMonth, monthOf, shiftMonth } from '@/lib/domain/date'
import { formatShort, formatWon } from '@/lib/domain/format'
import type { MonthString } from '@/lib/domain/month'
import {
  buildReport,
  buildSlices,
  buildTrend,
  formatPercent,
  niceMax,
  type Report,
  type Slice,
  type SliceColor,
  type TrendMonth,
} from '@/lib/domain/report'
import type { DateString, Ledger } from '@/lib/domain/types'
import { cn } from '@/lib/utils'

const colorOf = (color: SliceColor) => `var(--chart-${color})`
/** 밝은 색 위에는 진한 글자를 써요 */
const DARK_INK: SliceColor[] = [1, 3, 5, 'rest']

/* 4-1 월말 리포트 */
export function ReportScreen({
  ledger,
  today,
  month,
  onMonth,
}: {
  ledger: Ledger
  today: DateString
  month: MonthString
  onMonth: (month: MonthString) => void
}) {
  const report = buildReport(ledger, month)
  const trend = buildTrend(ledger, month)
  const thisMonth = monthOf(today)
  const before = trend[trend.length - 2]
  const beforeTotal = before.living + before.special
  const isLast = month >= thisMonth

  return (
    <div className="flex flex-col gap-5">
      <Hero className="flex flex-col gap-1 pb-6">
        <header className="flex h-14 items-center justify-between">
          <button
            type="button"
            aria-label="지난달"
            onClick={() => onMonth(shiftMonth(month, -1))}
            className="-ml-2.5 flex size-11 items-center justify-center rounded-xl hover:bg-white/15"
          >
            <ChevronLeft className="size-6" aria-hidden="true" />
          </button>
          <h1 className="text-lg font-semibold" aria-live="polite">
            {formatMonth(month)} 리포트
          </h1>
          <button
            type="button"
            aria-label="다음 달"
            disabled={isLast}
            onClick={() => onMonth(shiftMonth(month, 1))}
            className="-mr-2.5 flex size-11 items-center justify-center rounded-xl hover:bg-white/15 disabled:opacity-40"
          >
            <ChevronRight className="size-6" aria-hidden="true" />
          </button>
        </header>
        <p className="text-sm text-sand">{month === thisMonth ? '지금까지 쓴 돈' : '쓴 돈'}</p>
        <p className="text-4xl font-bold">{formatWon(report.expense)}</p>
        {beforeTotal > 0 && (
          <p className="text-sm text-sand">{compare(report.expense, beforeTotal, month === thisMonth)}</p>
        )}
      </Hero>

      {report.expense > 0 ? (
        <CategoryCard key={month} ledger={ledger} report={report} />
      ) : (
        <EmptyState
          icon={<ChartPie className="size-6" aria-hidden="true" />}
          title="이 달에 쓴 돈이 없어요"
          description="지출을 적으면 어디에 썼는지 원그래프로 보여드려요."
        />
      )}

      {trend.some((t) => t.living + t.special > 0) && <TrendCard key={`trend-${month}`} trend={trend} />}
    </div>
  )
}

/** 이번 달은 아직 끝나지 않아서, 덜 썼다고 말하지 않고 지난달 금액만 보여줘요 */
function compare(now: number, before: number, inProgress: boolean): string {
  if (inProgress) return `지난달에는 모두 ${formatWon(before)}을 썼어요`
  if (now === before) return '지난달과 똑같이 썼어요'
  return `지난달보다 ${formatWon(Math.abs(now - before))} ${now > before ? '더' : '덜'} 썼어요`
}

const Swatch = ({ color }: { color: string }) => (
  <span className="size-3 shrink-0 rounded-[3px]" style={{ background: color }} aria-hidden="true" />
)

function CategoryCard({ ledger, report }: { ledger: Ledger; report: Report }) {
  const [open, setOpen] = useState<string | null>(null)
  const slices = buildSlices(report)
  const sliceOf = (category: string) => slices.find((s) => s.categories.includes(category))!
  const [picked, setPicked] = useState<string | null>(null)

  return (
    <Card className="flex flex-col gap-4">
      <h2 className="text-base font-semibold">어디에 썼나요</h2>
      <Donut
        slices={slices}
        total={report.expense}
        picked={slices.find((s) => s.name === picked) ?? null}
        onPick={(slice) => {
          const next = slice.name === picked ? null : slice.name
          setPicked(next)
          setOpen(next !== null && slice.categories.length === 1 ? slice.categories[0] : null)
        }}
      />
      <ul aria-label="금액이 큰 항목부터" className="flex flex-col">
        {report.categories.map((c) => {
          const isOpen = open === c.category
          return (
            <li key={c.category} className="border-t border-border">
              <button
                type="button"
                aria-expanded={isOpen}
                onClick={() => {
                  setOpen(isOpen ? null : c.category)
                  setPicked(isOpen ? null : sliceOf(c.category).name)
                }}
                className="flex min-h-13 w-full items-center gap-2.5 text-left"
              >
                <Swatch color={colorOf(sliceOf(c.category).color)} />
                <span className="min-w-0 flex-1 text-base font-medium break-words">
                  {c.category}{' '}
                  <span className="text-sm whitespace-nowrap text-muted-foreground tabular-nums">
                    {formatPercent(c.ratio)}
                  </span>
                </span>
                <Won amount={c.amount} className="text-base font-semibold" />
                <ChevronDown
                  className={cn('size-5 shrink-0 text-moss transition-transform', isOpen && 'rotate-180')}
                  aria-hidden="true"
                />
              </button>
              {isOpen && (
                <ul aria-label={`${c.category} 내역`} className="mb-3 flex flex-col rounded-xl bg-muted px-3.5 py-1.5">
                  {c.entries.map(({ expense, amount }) => (
                    <li key={expense.id} className="flex items-baseline gap-3 py-1.5 text-sm">
                      <span className="w-16 shrink-0 whitespace-nowrap text-muted-foreground tabular-nums">
                        {formatDate(expense.date)}
                      </span>
                      <span className="min-w-0 flex-1 break-words">
                        {entryTitle(expense)}
                        {isSpecial(expense, ledger) && <span className="text-muted-foreground"> · 특별</span>}
                      </span>
                      <Won amount={amount} className="font-medium" />
                    </li>
                  ))}
                </ul>
              )}
            </li>
          )
        })}
      </ul>
    </Card>
  )
}

const SIZE = 220
const OUTER = 106
const INNER = 66

const point = (radius: number, turn: number) => {
  const angle = (turn - 0.25) * 2 * Math.PI
  return `${(SIZE / 2 + radius * Math.cos(angle)).toFixed(2)} ${(SIZE / 2 + radius * Math.sin(angle)).toFixed(2)}`
}

/** 12시에서 시작해 시계 방향으로 도는 조각. turn은 0~1 */
function arc(from: number, to: number): string {
  // 한 바퀴를 한 번에 그리면 시작과 끝이 같아 사라져서, 아주 조금 덜 그려요.
  const end = Math.min(to, from + 0.99999)
  const large = end - from > 0.5 ? 1 : 0
  return `M${point(OUTER, from)}A${OUTER} ${OUTER} 0 ${large} 1 ${point(OUTER, end)}L${point(INNER, end)}A${INNER} ${INNER} 0 ${large} 0 ${point(INNER, from)}Z`
}

/** 조각을 눌러 보는 것은 아래 목록으로도 똑같이 할 수 있어요 */
function Donut({
  slices,
  total,
  picked,
  onPick,
}: {
  slices: Slice[]
  total: number
  picked: Slice | null
  onPick: (slice: Slice) => void
}) {
  const starts = slices.map((_, i) => slices.slice(0, i).reduce((sum, s) => sum + s.ratio, 0))
  return (
    <div className="relative mx-auto" style={{ width: SIZE, height: SIZE }}>
      <svg
        viewBox={`0 0 ${SIZE} ${SIZE}`}
        role="img"
        aria-label={`항목별 지출 원그래프. ${slices.map((s) => `${s.name} ${formatPercent(s.ratio)}`).join(', ')}`}
      >
        {slices.map((s, i) => (
          <path
            key={s.name}
            d={arc(starts[i], starts[i] + s.ratio)}
            fill={colorOf(s.color)}
            stroke="var(--card)"
            strokeWidth={slices.length > 1 ? 2 : 0}
            onClick={() => onPick(s)}
            className="cursor-pointer transition-opacity"
            opacity={picked && picked !== s ? 0.35 : 1}
          >
            <title>{`${s.name} ${formatPercent(s.ratio)}, ${formatWon(s.amount)}`}</title>
          </path>
        ))}
        {slices.map((s, i) => {
          if (s.ratio < 0.08) return null
          const [x, y] = point((OUTER + INNER) / 2, starts[i] + s.ratio / 2).split(' ')
          return (
            <text
              key={s.name}
              x={x}
              y={y}
              textAnchor="middle"
              dominantBaseline="central"
              className="pointer-events-none text-[13px] font-bold"
              fill={DARK_INK.includes(s.color) || (picked && picked !== s) ? 'var(--chart-ink)' : '#ffffff'}
            >
              {formatPercent(s.ratio)}
            </text>
          )
        })}
      </svg>
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 m-auto flex size-[124px] flex-col items-center justify-center text-center"
      >
        <span className="max-w-[104px] text-sm break-words text-muted-foreground">{picked ? picked.name : '모두'}</span>
        <span className="text-base font-bold whitespace-nowrap">{formatWon(picked ? picked.amount : total)}</span>
        {picked && <span className="text-sm text-muted-foreground">{formatPercent(picked.ratio)}</span>}
      </div>
    </div>
  )
}

const PLOT_HEIGHT = 160
const LIVING = 'var(--chart-living)'
const SPECIAL = 'var(--chart-special)'
const monthNumber = (month: MonthString) => Number(month.slice(5))

/** 해가 바뀌는 1월과 맨 앞에만 해를 적어요. 둘이 붙어 있으면 1월에만 적어요 */
const showsYear = (trend: TrendMonth[], i: number) =>
  trend[i].month.endsWith('-01') || (i === 0 && !trend[1].month.endsWith('-01'))

function TrendCard({ trend }: { trend: TrendMonth[] }) {
  const [focus, setFocus] = useState(trend.length - 1)
  const max = niceMax(Math.max(...trend.map((t) => t.living + t.special)))
  const ticks = [max, max / 2, 0]
  const now = trend[focus]
  const height = (amount: number) => (amount / max) * PLOT_HEIGHT

  return (
    <Card className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1">
        <h2 className="text-base font-semibold">월별 추이 <span className="text-sm font-normal text-muted-foreground">12개월</span></h2>
        <ul className="flex gap-3 text-sm text-muted-foreground" aria-label="색의 뜻">
          <li className="flex items-center gap-1.5">
            <Swatch color={LIVING} />
            생활비
          </li>
          <li className="flex items-center gap-1.5">
            <Swatch color={SPECIAL} />
            특별지출
          </li>
        </ul>
      </div>

      <div className="flex gap-2">
        <div className="relative w-9 shrink-0 text-right text-xs text-muted-foreground tabular-nums" aria-hidden="true">
          {ticks.map((t) => (
            <span key={t} className="absolute right-0 -translate-y-1/2" style={{ top: 8 + PLOT_HEIGHT - height(t) }}>
              {formatShort(t)}
            </span>
          ))}
        </div>
        <div className="relative min-w-0 flex-1">
          {ticks.map((t) => (
            <span
              key={t}
              aria-hidden="true"
              className="absolute inset-x-0 h-px bg-border"
              style={{ top: 8 + PLOT_HEIGHT - height(t) }}
            />
          ))}
          <div className="relative grid grid-cols-12">
            {trend.map((t, i) => (
              <button
                key={t.month}
                type="button"
                aria-pressed={i === focus}
                aria-label={`${formatMonth(t.month)}, 생활비 ${formatWon(t.living)}, 특별지출 ${formatWon(t.special)}`}
                onClick={() => setFocus(i)}
                onPointerEnter={(e) => e.pointerType === 'mouse' && setFocus(i)}
                className={cn('flex min-w-0 flex-col items-center rounded-md pt-2', i === focus && 'bg-accent/60')}
              >
                <span className="flex w-3 flex-col justify-end gap-0.5" style={{ height: PLOT_HEIGHT }}>
                  {t.special > 0 && (
                    <span
                      className="min-h-0.5 rounded-t"
                      style={{ height: height(t.special) - (t.living > 0 ? 2 : 0), background: SPECIAL }}
                    />
                  )}
                  {t.living > 0 && (
                    <span
                      className={cn('min-h-0.5', t.special === 0 && 'rounded-t')}
                      style={{ height: height(t.living), background: LIVING }}
                    />
                  )}
                </span>
                <span className={cn('pt-1.5 text-xs tabular-nums', i === focus ? 'font-bold' : 'text-muted-foreground')}>
                  {monthNumber(t.month)}
                </span>
                <span className="h-5 text-xs whitespace-nowrap text-muted-foreground">
                  {showsYear(trend, i) && `${t.month.slice(2, 4)}년`}
                </span>
              </button>
            ))}
          </div>
        </div>
      </div>

      <dl aria-live="polite" className="flex flex-col gap-1 rounded-xl bg-muted px-3.5 py-3 text-sm">
        <div className="flex justify-between gap-3 text-base font-semibold">
          <dt>{formatMonth(now.month)}</dt>
          <dd>
            <Won amount={now.living + now.special} />
          </dd>
        </div>
        {[
          { label: '생활비', amount: now.living, color: LIVING },
          { label: '특별지출', amount: now.special, color: SPECIAL },
        ].map((r) => (
          <div key={r.label} className="flex justify-between gap-3">
            <dt className="flex items-center gap-1.5 text-muted-foreground">
              <Swatch color={r.color} />
              {r.label}
            </dt>
            <dd>
              <Won amount={r.amount} className="font-medium" />
            </dd>
          </div>
        ))}
      </dl>
      <p className="text-sm text-muted-foreground">막대를 누르면 그달의 금액을 볼 수 있어요.</p>
    </Card>
  )
}
