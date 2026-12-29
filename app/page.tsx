'use client'

import { useState } from 'react'
import { DutchApp } from '@/components/dutch-app'
import { ScreenPreviewMenu } from '@/components/review/screen-preview-menu'
import type { ScreenId } from '@/lib/screens'

export default function Page() {
  const [screen, setScreen] = useState<ScreenId>('0-1')
  const [person, setPerson] = useState('지우')

  const go = (next: ScreenId, name?: string) => {
    setScreen(next)
    setPerson(name ?? '지우')
  }

  return (
    <>
      {process.env.NODE_ENV === 'development' && <ScreenPreviewMenu value={screen} onChange={(id) => go(id)} />}
      <DutchApp screen={screen} person={person} go={go} />
    </>
  )
}
