const DAY_MS = 86_400_000

export const koreaDateIn = (days: number) => new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Seoul' }).format(new Date(Date.now() + days * DAY_MS))
