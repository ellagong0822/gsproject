import type { Metadata, Viewport } from 'next'
import { Noto_Sans_KR } from 'next/font/google'
import './globals.css'

const notoSansKr = Noto_Sans_KR({
  subsets: ['latin'],
  weight: ['400', '500', '600', '700'],
  variable: '--font-noto-sans-kr',
})

export const metadata: Metadata = {
  title: '더치페이 가계부',
  description: '한 줄로 적으면, 내가 진짜 쓴 돈과 받을 돈을 나눠 보여주는 가계부',
  generator: 'v0.app',
  icons: { icon: '/app-icon-192.png', apple: '/app-icon-180.png' },
  // 아이폰 홈 화면에서 열면 주소창 없이 열리고, 상태 표시줄 뒤까지 앱 색이 이어져요
  appleWebApp: { capable: true, title: '더치페이', statusBarStyle: 'black-translucent' },
  // Next는 새 이름(mobile-web-app-capable)만 넣어서, 예전 아이폰이 읽는 이름도 더해요
  other: { 'apple-mobile-web-app-capable': 'yes' },
}

export const viewport: Viewport = {
  themeColor: '#344E41',
  width: 'device-width',
  initialScale: 1,
  viewportFit: 'cover',
}

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode
}>) {
  return (
    <html lang="ko" className={notoSansKr.variable}>
      <head>
        <link
          rel="stylesheet"
          href="https://cdn.jsdelivr.net/gh/orioncactus/pretendard@v1.3.9/dist/web/variable/pretendardvariable-dynamic-subset.min.css"
        />
      </head>
      <body className="antialiased">
        {children}
      </body>
    </html>
  )
}
