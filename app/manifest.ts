import type { MetadataRoute } from 'next'

/** 홈 화면에 추가했을 때의 이름, 아이콘, 여는 방법 */
export default function manifest(): MetadataRoute.Manifest {
  return {
    id: '/',
    name: '더치페이 가계부',
    short_name: '더치페이',
    description: '한 줄로 적으면, 내가 진짜 쓴 돈과 받을 돈을 나눠 보여주는 가계부',
    lang: 'ko',
    start_url: '/',
    scope: '/',
    display: 'standalone',
    background_color: '#344e41',
    theme_color: '#344e41',
    icons: [
      { src: '/app-icon-192.png', sizes: '192x192', type: 'image/png' },
      { src: '/app-icon-512.png', sizes: '512x512', type: 'image/png' },
      { src: '/app-icon-maskable-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
    ],
  }
}
