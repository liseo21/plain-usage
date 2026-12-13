import type { SessionRateLimit } from 'claude-code'

const DAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday']

/** "2 AM", "2:30 PM", "12 noon", "midnight", in the computer's own time. */
export function clockWords(when: Date): string {
  const hours = when.getHours()
  const minutes = when.getMinutes()
  if (minutes === 0 && hours === 0) return 'midnight'
  if (minutes === 0 && hours === 12) return '12 noon'
  const hour = hours % 12 === 0 ? 12 : hours % 12
  const part = hours < 12 ? 'AM' : 'PM'
  return minutes === 0 ? `${hour} ${part}` : `${hour}:${String(minutes).padStart(2, '0')} ${part}`
}

/** "today at 3 PM", "tomorrow at 9 AM", or "on Tuesday at 2 AM". */
export function whenWords(resetsAt: string | undefined, now: Date): string {
  if (!resetsAt) return ''
  const when = new Date(resetsAt)
  if (Number.isNaN(when.getTime())) return ''
  const day = (d: Date) => new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime()
  const daysAway = Math.round((day(when) - day(now)) / 86_400_000)
  const date = daysAway === 0 ? 'today' : daysAway === 1 ? 'tomorrow' : `on ${DAYS[when.getDay()]}`
  return `${date} at ${clockWords(when)}`
}

function percent(value: number): string {
  return `${Math.round(value)} percent`
}

/**
 * The windows as sentences: "You have used 90 percent of this week's allowance, for all
 * models. It resets on Tuesday at 2 AM." The five-hour window follows, when there is one.
 */
export function usageWords(limits: SessionRateLimit[], now: Date): string {
  const week = limits.find(limit => limit.kind === 'seven_day')
  const hours = limits.find(limit => limit.kind === 'five_hour')
  const spend = limits.find(limit => limit.kind === 'spend_limit')
  const sentences: string[] = []
  const resets = (limit: SessionRateLimit) => {
    const when = whenWords(limit.resetsAt, now)
    return when ? ` It resets ${when}.` : ''
  }
  if (week) {
    sentences.push(`You have used ${percent(week.percentUsed)} of this week's allowance, for all models.${resets(week)}`)
  }
  if (hours) {
    const lead = week ? 'Of the five-hour allowance, you have used' : 'You have used'
    const tail = week ? '' : ' of the five-hour allowance'
    sentences.push(`${lead} ${percent(hours.percentUsed)}${tail}.${resets(hours)}`)
  }
  if (spend) {
    sentences.push(`You have used ${percent(spend.percentUsed)} of your spending limit.${resets(spend)}`)
  }
  return sentences.length
    ? sentences.join(' ')
    : 'There are no usage figures yet. They come with Claude\'s next answer.'
}
