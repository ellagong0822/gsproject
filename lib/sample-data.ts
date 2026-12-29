// 화면 디자인용 고정 예시 데이터. 계산 없이 화면에 보일 값을 그대로 적어 둬요.

export type Person = { name: string; amount: number }

export const today = { label: '12월 31일', day: 31 }

export const onboardingLines = [
  '한 줄로 적으면 금액, 날짜, 분류를 정리해 드려요.',
  '친구 몫까지 결제했다면 받을 돈을 따로 모아 보여드려요.',
  '정리한 내용은 저장하기 전에 꼭 확인해 주세요.',
  '만 18세 이상만 쓸 수 있어요.',
]

export const inputLimit = 200
export const sampleInputText = '지우, 민서, 하준이랑 저녁밥 4만 원 내가 결제'

export const categories = ['식비', '카페', '교통', '쇼핑', '기타']

export type DraftResult = {
  sourceText?: string
  total: number
  date: string
  category: string
  title: string
  dutch: boolean
  myShare: number
  receivable: number
  people: Person[]
  check?: { field: string; message: string }
}

export const draftResult: DraftResult = {
  total: 40000,
  date: '12월 30일',
  category: '식비',
  title: '저녁밥',
  dutch: true,
  myShare: 11000,
  receivable: 29000,
  people: [
    { name: '지우', amount: 11000 },
    { name: '민서', amount: 11000 },
    { name: '하준', amount: 7000 },
  ],
}

export const checkResult: DraftResult = {
  sourceText: '지우랑 점심 2만 원',
  total: 20000,
  date: '12월 31일',
  category: '식비',
  title: '점심',
  dutch: true,
  myShare: 10000,
  receivable: 10000,
  people: [{ name: '지우', amount: 10000 }],
  check: {
    field: '나눈 금액',
    message: '누가 결제했는지 글에 없어서, 내가 결제하고 반씩 나눈 것으로 적었어요. 맞는지 확인해 주세요.',
  },
}

export const amountAsk = { sourceText: '지우랑 점심 먹음' }

export const amountMaxDigits = 8

export const calendarMonth = {
  label: '2026년 12월',
  monthSpend: 29000,
  categories: [{ name: '식비', amount: 29000 }],
  firstWeekday: 2,
  days: 31,
  entries: { 30: { amount: 29000, hasReceivable: true } } as Record<
    number,
    { amount: number; hasReceivable: boolean }
  >,
}

export const weekdays = ['일', '월', '화', '수', '목', '금', '토']

export const expenseDetail = {
  dateLabel: '12월 30일',
  title: '저녁밥',
  category: '식비',
  currentSpend: 29000,
  paid: 40000,
  received: [{ name: '민서', amount: 11000, date: '12월 31일' }],
  remaining: [
    { name: '지우', amount: 11000 },
    { name: '하준', amount: 7000 },
  ],
  remainingTotal: 18000,
}

export const editExpense = {
  paid: 40000,
  date: '12월 30일',
  category: '식비',
  title: '저녁밥',
  myShare: 11000,
  people: [
    { name: '지우', amount: 11000 },
    { name: '민서', amount: 5000, error: '민서에게 이미 11,000원을 받았어요. 받은 돈보다 적게 고칠 수 없어요.' },
    { name: '하준', amount: 7000 },
  ] as (Person & { error?: string })[],
}

export const receivables = {
  total: 18000,
  people: [
    { name: '지우', amount: 11000, items: [{ date: '12월 30일', title: '저녁밥', amount: 11000 }] },
    { name: '하준', amount: 7000, items: [{ date: '12월 30일', title: '저녁밥', amount: 7000 }] },
  ],
}

export type Change = { label: string; from: number; to: number; receivable?: boolean }

export const settleAll = {
  title: '12월 30일 저녁밥',
  receivedOn: '1월 2일',
  people: [
    { name: '지우', amount: 11000 },
    { name: '하준', amount: 7000 },
  ],
  changes: [
    { label: '지금 지출', from: 29000, to: 11000 },
    { label: '받을 돈', from: 18000, to: 0, receivable: true },
  ] as Change[],
}

export const settleOne: Record<
  string,
  { owed: number; received: number; left: number; changes: Change[] }
> = {
  지우: {
    owed: 11000,
    received: 5000,
    left: 6000,
    changes: [
      { label: '지금 지출', from: 29000, to: 24000 },
      { label: '받을 돈', from: 18000, to: 13000, receivable: true },
    ],
  },
  하준: {
    owed: 7000,
    received: 7000,
    left: 0,
    changes: [
      { label: '지금 지출', from: 29000, to: 22000 },
      { label: '받을 돈', from: 18000, to: 11000, receivable: true },
    ],
  },
}

export const settleFlow = {
  sourceText: '10,000원 받았어요',
  receivedAmount: 10000,
  expenses: [{ id: 'dinner', title: '12월 30일 저녁밥', receivable: 18000, names: '지우, 하준' }],
  recheck: { name: '하준', entered: 10000, owed: 7000 },
}

export const writeOff: Record<string, { amount: number; changes: Change[] }> = {
  지우: {
    amount: 11000,
    changes: [
      { label: '지금 지출', from: 29000, to: 40000 },
      { label: '받을 돈', from: 18000, to: 7000, receivable: true },
    ],
  },
  하준: {
    amount: 7000,
    changes: [
      { label: '지금 지출', from: 29000, to: 36000 },
      { label: '받을 돈', from: 18000, to: 11000, receivable: true },
    ],
  },
}

export function won(amount: number) {
  return `${amount.toLocaleString('ko-KR')}원`
}

export function digits(amount: number) {
  return amount.toLocaleString('ko-KR')
}
