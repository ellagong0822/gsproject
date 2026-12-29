'use client'

// 검토용 메뉴예요. 지울 때는 이 파일과 app/page.tsx의 <ScreenPreviewMenu />만 지우면 돼요.
import { screenList, type ScreenId } from '@/lib/screens'

export function ScreenPreviewMenu({ value, onChange }: { value: ScreenId; onChange: (id: ScreenId) => void }) {
  return (
    <div className="border-b border-dashed border-input bg-muted px-5 py-2 lg:fixed lg:top-6 lg:left-6 lg:z-50 lg:w-64 lg:rounded-2xl lg:border lg:p-4">
      <label className="flex items-center gap-3 text-sm font-medium lg:flex-col lg:items-stretch lg:gap-2">
        <span className="shrink-0">화면 미리보기</span>
        <select
          value={value}
          onChange={(e) => onChange(e.target.value as ScreenId)}
          className="h-11 min-w-0 flex-1 rounded-lg border border-input bg-card px-2 text-sm"
        >
          {screenList.map((s) => (
            <option key={s.id} value={s.id}>
              {s.label}
            </option>
          ))}
        </select>
      </label>
    </div>
  )
}
