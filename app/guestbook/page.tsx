import type { Metadata } from 'next'
import { GuestbookScreen } from '@/components/screens/guestbook-screen'

export const metadata: Metadata = {
  title: '방명록 | 더치페이 가계부',
  description: '누구나 이름 없이 한마디를 남길 수 있어요',
}

export default function Page() {
  return <GuestbookScreen />
}
