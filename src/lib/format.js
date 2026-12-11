import dayjs from 'dayjs'

// 统一使用本地日期字符串，避免时区导致日期偏移
export const DATE_FORMAT = 'YYYY-MM-DD'

const monthDayFormatter = new Intl.DateTimeFormat('zh-CN', {
  month: 'long',
  day: 'numeric'
})
const fullDateFormatter = new Intl.DateTimeFormat('zh-CN', {
  month: 'long',
  day: 'numeric',
  weekday: 'long'
})
const yearMonthFormatter = new Intl.DateTimeFormat('zh-CN', {
  year: 'numeric',
  month: 'long'
})
const weekdayFormatter = new Intl.DateTimeFormat('zh-CN', { weekday: 'short' })
const dateTimeFormatter = new Intl.DateTimeFormat('zh-CN', {
  year: 'numeric',
  month: 'long',
  day: 'numeric',
  hour: '2-digit',
  minute: '2-digit'
})

function toDate(date) {
  return dayjs(date).toDate()
}

export function todayStr() {
  return dayjs().format(DATE_FORMAT)
}

export function offsetDateStr(days) {
  return dayjs().add(days, 'day').format(DATE_FORMAT)
}

export function isToday(date) {
  return Boolean(date) && dayjs(date).isSame(dayjs(), 'day')
}

export function isTomorrow(date) {
  return Boolean(date) && dayjs(date).isSame(dayjs().add(1, 'day'), 'day')
}

export function isYesterday(date) {
  return Boolean(date) && dayjs(date).isSame(dayjs().subtract(1, 'day'), 'day')
}

export function isOverdue(date) {
  return Boolean(date) && dayjs(date).isBefore(dayjs(), 'day')
}

export function isWithinDays(date, days) {
  if (!date) return false
  const target = dayjs(date)
  return (
    !target.isBefore(dayjs(), 'day') && !target.isAfter(dayjs().add(days, 'day'), 'day')
  )
}

export function formatMonthDay(date) {
  return date ? monthDayFormatter.format(toDate(date)) : ''
}

export function formatFullDate(date) {
  return fullDateFormatter.format(toDate(date))
}

export function formatYearMonth(date) {
  return yearMonthFormatter.format(toDate(date))
}

export function formatWeekday(date) {
  return weekdayFormatter.format(toDate(date))
}

export function formatDateTime(value) {
  return value ? dateTimeFormatter.format(toDate(value)) : ''
}

export function formatDueLabel(date) {
  if (!date) return ''
  if (isToday(date)) return '今天'
  if (isTomorrow(date)) return '明天'
  if (isYesterday(date)) return '昨天'
  return formatMonthDay(date)
}

export function formatDayNumber(date) {
  return dayjs(date).date()
}

export function isSameMonth(date, other) {
  return dayjs(date).isSame(dayjs(other), 'month')
}
