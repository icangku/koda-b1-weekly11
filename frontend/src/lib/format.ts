const timeZone = 'Asia/Jakarta'
const date = new Intl.DateTimeFormat('en-GB', {
  timeZone,
  day: 'numeric',
  month: 'short',
  year: 'numeric',
})
const shortDate = new Intl.DateTimeFormat('en-GB', {
  timeZone,
  day: 'numeric',
  month: 'short',
})
const time = new Intl.DateTimeFormat('en-GB', {
  timeZone,
  hour: '2-digit',
  minute: '2-digit',
})
// en-CA formats as yyyy-mm-dd, the format of <input type="date">.
const day = new Intl.DateTimeFormat('en-CA', { timeZone })

export const formatDate = (iso: string) => date.format(new Date(iso))
export const formatShortDate = (iso: string) => shortDate.format(new Date(iso))
export const formatTime = (iso: string) => time.format(new Date(iso))
export const formatDateTime = (iso: string) =>
  `${formatDate(iso)}, ${formatTime(iso)} WIB`

/** Calendar day in WIB as yyyy-mm-dd. */
export const toDay = (value: string | Date) => day.format(new Date(value))

/** First and last moment of a calendar day in WIB, for the API's date filters. */
export const dayStart = (value: string) => value && `${value}T00:00:00+07:00`
export const dayEnd = (value: string) => value && `${value}T23:59:59.999+07:00`

/** Start of the last `days` calendar days, today included. */
export const daysAgo = (days = '') =>
  days &&
  dayStart(toDay(new Date(Date.now() - (Number(days) - 1) * 86_400_000)))

export function greeting() {
  const hour = Number(time.format(new Date()).slice(0, 2))
  if (hour < 12) return 'Good morning'
  return hour < 18 ? 'Good afternoon' : 'Good evening'
}

export const pad = (value: number) => String(value).padStart(2, '0')

export const plural = (count: number, noun: string, many = `${noun}s`) =>
  count === 1 ? noun : many

export function formatFileSize(bytes: number) {
  const kb = bytes / 1024
  return kb < 1024
    ? `${Math.max(1, Math.round(kb))} KB`
    : `${(kb / 1024).toFixed(1)} MB`
}
