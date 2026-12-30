// 방명록 글의 모양과 검사. 화면과 서버가 함께 써요.

export const MESSAGE_LIMIT = 200

export type GuestbookPost = {
  id: string
  message: string
  /** ISO 8601 시각 */
  createdAt: string
}

/** 이모지도 한 글자로 세요. DB의 char_length와 같은 방법이에요 */
export const messageLength = (message: string): number => [...message].length

/** 앞뒤 공백을 뺀 글. 저장할 수 없으면 null */
export function readMessage(body: unknown): string | null {
  if (typeof body !== 'object' || body === null) return null
  const { message } = body as { message?: unknown }
  // DB는 NUL 문자와 반쪽짜리 이모지를 저장하지 못해요.
  if (typeof message !== 'string' || message.includes('\0') || !message.isWellFormed()) return null
  const trimmed = message.trim()
  return trimmed === '' || messageLength(trimmed) > MESSAGE_LIMIT ? null : trimmed
}
