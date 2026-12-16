import type { SessionRateLimit } from 'claude-code'

const DAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday']

/** How the sentences are made, from the mod's settings. */
export type Choices = { timeLeft: boolean; clock24: boolean; fiveHour: boolean }

export const PLAIN: Choices = { timeLeft: false, clock24: false, fiveHour: true }

/** "2 AM", "2:30 PM", "12 noon", "midnight", or "02:00" with 24-hour times; local time. */
export function clockWords(when: Date, clock24 = false): string {
  const hours = when.getHours()
  const minutes = when.getMinutes()
  if (clock24) return `${String(hours).padStart(2, '0')}:${String(minutes).padStart(2, '0')}`
  if (minutes === 0 && hours === 0) return 'midnight'
  if (minutes === 0 && hours === 12) return '12 noon'
  const hour = hours % 12 === 0 ? 12 : hours % 12
  const part = hours < 12 ? 'AM' : 'PM'
  return minutes === 0 ? `${hour} ${part}` : `${hour}:${String(minutes).padStart(2, '0')} ${part}`
}

function unit(count: number, name: string): string {
  return `${count} ${name}${count === 1 ? '' : 's'}`
}

/** "in 1 day and 23 hours", "in 2 hours and 5 minutes", "in 4 minutes", "in under a minute". */
export function timeLeftWords(when: Date, now: Date): string {
  const minutes = Math.max(0, Math.round((when.getTime() - now.getTime()) / 60_000))
  if (minutes < 1) return 'in under a minute'
  const days = Math.floor(minutes / 1440)
  const hours = Math.floor((minutes % 1440) / 60)
  const mins = minutes % 60
  if (days) return hours ? `in ${unit(days, 'day')} and ${unit(hours, 'hour')}` : `in ${unit(days, 'day')}`
  if (hours) return mins ? `in ${unit(hours, 'hour')} and ${unit(mins, 'minute')}` : `in ${unit(hours, 'hour')}`
  return `in ${unit(mins, 'minute')}`
}

/** "today at 3 PM", "tomorrow at 9 AM", or "on Tuesday at 2 AM", and the time left if chosen. */
export function whenWords(resetsAt: string | undefined, now: Date, choices: Choices = PLAIN): string {
  if (!resetsAt) return ''
  const when = new Date(resetsAt)
  if (Number.isNaN(when.getTime())) return ''
  const day = (d: Date) => new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime()
  const daysAway = Math.round((day(when) - day(now)) / 86_400_000)
  const date = daysAway === 0 ? 'today' : daysAway === 1 ? 'tomorrow' : `on ${DAYS[when.getDay()]}`
  const left = choices.timeLeft && when > now ? `, ${timeLeftWords(when, now)}` : ''
  return `${date} at ${clockWords(when, choices.clock24)}${left}`
}

function percent(value: number): string {
  return `${Math.round(value)} percent`
}

function find(limits: SessionRateLimit[], kind: string): SessionRateLimit | undefined {
  return limits.find(limit => limit.kind === kind)
}

/** True when the window's reset time has gone by, so its figures are out of date. */
export function hasReset(limit: SessionRateLimit, now: Date): boolean {
  if (!limit.resetsAt) return false
  const when = new Date(limit.resetsAt).getTime()
  return !Number.isNaN(when) && when <= now.getTime()
}

const CAPITAL: Record<string, string> = {
  seven_day: "This week's allowance",
  five_hour: 'The five-hour allowance',
  spend_limit: 'Your spending limit',
}

/** "The five-hour allowance reset today at 5:40 PM. New figures come with Claude's next answer." */
function resetWords(limit: SessionRateLimit, now: Date, choices: Choices): string {
  return `${CAPITAL[limit.kind]} reset ${whenWords(limit.resetsAt, now, choices)}.`
}

const NEXT = "New figures come with Claude's next answer."

export const NO_FIGURES = "There are no usage figures yet. They come with Claude's next answer."

/**
 * The windows as sentences: "You have used 90 percent of this week's allowance, for all
 * models. It resets on Tuesday at 2 AM." The five-hour window follows, unless left out.
 */
export function usageWords(limits: SessionRateLimit[], now: Date, choices: Choices = PLAIN): string {
  const week = find(limits, 'seven_day')
  const hours = choices.fiveHour ? find(limits, 'five_hour') : undefined
  const spend = find(limits, 'spend_limit')
  const sentences: string[] = []
  const resets = (limit: SessionRateLimit) => {
    const when = whenWords(limit.resetsAt, now, choices)
    return when ? ` It resets ${when}.` : ''
  }
  if (week && hasReset(week, now)) {
    sentences.push(resetWords(week, now, choices))
  } else if (week) {
    sentences.push(`You have used ${percent(week.percentUsed)} of this week's allowance, for all models.${resets(week)}`)
  }
  if (hours && hasReset(hours, now)) {
    sentences.push(resetWords(hours, now, choices))
  } else if (hours) {
    const lead = week ? 'Of the five-hour allowance, you have used' : 'You have used'
    const tail = week ? '' : ' of the five-hour allowance'
    sentences.push(`${lead} ${percent(hours.percentUsed)}${tail}.${resets(hours)}`)
  }
  if (spend && hasReset(spend, now)) {
    sentences.push(resetWords(spend, now, choices))
  } else if (spend) {
    sentences.push(`You have used ${percent(spend.percentUsed)} of your spending limit.${resets(spend)}`)
  }
  const anyReset = [week, hours, spend].some(limit => limit && hasReset(limit, now))
  if (anyReset) sentences.push(NEXT)
  return sentences.length ? sentences.join(' ') : NO_FIGURES
}

/** /left short: "Week 90 percent, five-hour 34 percent." */
export function shortWords(limits: SessionRateLimit[], choices: Choices = PLAIN, now = new Date()): string {
  const parts: string[] = []
  const week = find(limits, 'seven_day')
  const hours = choices.fiveHour ? find(limits, 'five_hour') : undefined
  const spend = find(limits, 'spend_limit')
  const figure = (limit: SessionRateLimit) => (hasReset(limit, now) ? 'reset' : percent(limit.percentUsed))
  if (week) parts.push(`Week ${figure(week)}`)
  if (hours) parts.push(`${parts.length ? 'five-hour' : 'Five-hour'} ${figure(hours)}`)
  if (spend) parts.push(`${parts.length ? 'spending' : 'Spending'} ${figure(spend)}`)
  return parts.length ? `${parts.join(', ')}.` : NO_FIGURES
}

/** What the file for other programs holds: the known allowances, and when they were saved. */
export function fileText(limits: SessionRateLimit[], now: Date): string {
  const known = limits.filter(limit => limit.kind in NAMES)
  const kept = known.map(({ kind, percentUsed, resetsAt }) => ({ kind, percentUsed, resetsAt }))
  return JSON.stringify({ version: 1, savedAt: now.toISOString(), limits: kept }, null, 1) + '\n'
}

const NAMES: Record<string, string> = {
  seven_day: "this week's allowance",
  five_hour: 'the five-hour allowance',
  spend_limit: 'your spending limit',
}

/**
 * The windows that have passed the warning level and were not warned about yet in their
 * present period: each a key to remember it by and the sentence to say.
 */
export function warnings(
  limits: SessionRateLimit[],
  level: number,
  warned: (key: string) => boolean,
  now: Date,
  choices: Choices = PLAIN,
): { key: string; text: string }[] {
  const found: { key: string; text: string }[] = []
  for (const limit of limits) {
    const name = NAMES[limit.kind]
    if (!name || limit.percentUsed < level || hasReset(limit, now)) continue
    if (limit.kind === 'five_hour' && !choices.fiveHour) continue
    const key = `warned:${limit.kind}:${level}:${limit.resetsAt ?? ''}`
    if (warned(key)) continue
    const when = whenWords(limit.resetsAt, now, choices)
    found.push({
      key,
      text: `You have used ${percent(limit.percentUsed)} of ${name}.${when ? ` It resets ${when}.` : ''}`,
    })
  }
  return found
}

/**
 * The line under the typing box without its "auto mode on" or "manual mode on" words, and
 * without their "(shift+tab to cycle)". Plan, accept edits and bypass stay: they change what
 * Claude may do in ways worth hearing. In screen reader mode Claude Code draws the mode's name
 * itself, where no mod can reach it, and hands over "(shift+tab to cycle)" alone: that goes.
 */
export function withoutMode(hint: string): string {
  const mode = /(?:[^\p{L}\p{N}\s(]+\s*)?\b(?:auto|manual)\s+mode(?:\s+on)?\b(?:\s*\([^)]*\bcycle\b[^)]*\))?/giu
  const key = /^\s*\([^)]*\bcycle\b[^)]*\)/iu
  if (hint.search(mode) < 0 && hint.search(key) < 0) return hint
  return hint.replace(mode, ' ').replace(key, ' ').replace(/\s+/g, ' ').replace(/^[\s·•|,&-]+|[\s·•|,&-]+$/gu, '').replace(/([·•|&])(?:\s*[·•|&])+/gu, '$1')
}
