import { describe, expect, test } from 'claude-code/testing'
import { NO_FIGURES, PLAIN, clockWords, shortWords, timeLeftWords, usageWords, warnings, whenWords } from './words'

describe('plain usage words', () => {
  const now = new Date(2026, 11, 13, 15, 0) // Sunday 13 December 2026, 3 PM, local time

  test('the weekly window, as the app shows it', async () => {
    const tuesday = new Date(2026, 11, 15, 2, 0).toISOString()
    expect(usageWords([{ kind: 'seven_day', percentUsed: 90, resetsAt: tuesday }], now)).toBe(
      "You have used 90 percent of this week's allowance, for all models. It resets on Tuesday at 2 AM.",
    )
  })

  test('both windows', async () => {
    const later = new Date(2026, 11, 13, 18, 30).toISOString()
    const tomorrow = new Date(2026, 11, 14, 9, 0).toISOString()
    expect(
      usageWords(
        [
          { kind: 'five_hour', percentUsed: 40.5, resetsAt: later },
          { kind: 'seven_day', percentUsed: 90, resetsAt: tomorrow },
        ],
        now,
      ),
    ).toBe(
      "You have used 90 percent of this week's allowance, for all models. It resets tomorrow at 9 AM. " +
        'Of the five-hour allowance, you have used 41 percent. It resets today at 6:30 PM.',
    )
  })

  test('no figures yet', async () => {
    expect(usageWords([], now)).toContain('no usage figures yet')
  })

  test('times read aloud well', async () => {
    expect(clockWords(new Date(2026, 0, 1, 0, 0))).toBe('midnight')
    expect(clockWords(new Date(2026, 0, 1, 12, 0))).toBe('12 noon')
    expect(clockWords(new Date(2026, 0, 1, 14, 5))).toBe('2:05 PM')
    expect(whenWords('not a time', now)).toBe('')
  })
})

describe('version 0.2.0 choices', () => {
  const now = new Date(2026, 11, 13, 15, 0) // Sunday 3 PM
  const tuesday = new Date(2026, 11, 15, 2, 0).toISOString()
  const later = new Date(2026, 11, 13, 17, 40).toISOString()
  const both = [
    { kind: 'seven_day', percentUsed: 90, resetsAt: tuesday },
    { kind: 'five_hour', percentUsed: 34, resetsAt: later },
  ]

  test('time left, when chosen', async () => {
    const choices = { timeLeft: true, clock24: false, fiveHour: true }
    expect(usageWords(both, now, choices)).toBe(
      "You have used 90 percent of this week's allowance, for all models. It resets on Tuesday at 2 AM, " +
        'in 1 day and 11 hours. Of the five-hour allowance, you have used 34 percent. ' +
        'It resets today at 5:40 PM, in 2 hours and 40 minutes.',
    )
    expect(timeLeftWords(new Date(2026, 11, 13, 15, 0, 20), now)).toBe('in under a minute')
    expect(timeLeftWords(new Date(2026, 11, 13, 16, 0), now)).toBe('in 1 hour')
  })

  test('24-hour times, and the weekly allowance alone', async () => {
    const choices = { timeLeft: false, clock24: true, fiveHour: false }
    expect(usageWords(both, now, choices)).toBe(
      "You have used 90 percent of this week's allowance, for all models. It resets on Tuesday at 02:00.",
    )
    expect(clockWords(new Date(2026, 0, 1, 17, 40), true)).toBe('17:40')
  })

  test('the short form', async () => {
    expect(shortWords(both, PLAIN, now)).toBe('Week 90 percent, five-hour 34 percent.')
    expect(shortWords([])).toBe(NO_FIGURES)
  })

  test('warnings: only past the level, and only once per reset', async () => {
    const said = new Set<string>()
    const first = warnings(both, 90, key => said.has(key), now)
    expect(first.map(w => w.text)).toEqual([
      "You have used 90 percent of this week's allowance. It resets on Tuesday at 2 AM.",
    ])
    for (const w of first) said.add(w.key)
    expect(warnings(both, 90, key => said.has(key), now)).toEqual([])
    expect(warnings(both, 95, key => said.has(key), now)).toEqual([])
    const nextWeek = [{ kind: 'seven_day', percentUsed: 92, resetsAt: new Date(2026, 11, 22, 2, 0).toISOString() }]
    expect(warnings(nextWeek, 90, key => said.has(key), now).length).toBe(1)
  })
})

describe('after a reset time has gone by', () => {
  const now = new Date(2026, 11, 13, 18, 48) // Sunday 6:48 PM
  const limits = [
    { kind: 'seven_day', percentUsed: 90, resetsAt: new Date(2026, 11, 15, 2, 0).toISOString() },
    { kind: 'five_hour', percentUsed: 38, resetsAt: new Date(2026, 11, 13, 17, 40).toISOString() },
  ]

  test('says the allowance has reset, not the old figure', async () => {
    const choices = { timeLeft: true, clock24: false, fiveHour: true }
    expect(usageWords(limits, now, choices)).toBe(
      "You have used 90 percent of this week's allowance, for all models. It resets on Tuesday at 2 AM, " +
        'in 1 day and 7 hours. The five-hour allowance reset today at 5:40 PM. ' +
        "New figures come with Claude's next answer.",
    )
    expect(shortWords(limits, PLAIN, now)).toBe('Week 90 percent, five-hour reset.')
  })

  test('no warning for a window that has reset', async () => {
    expect(warnings(limits, 30, () => false, now).map(w => w.key)).toEqual([
      `warned:seven_day:30:${limits[0].resetsAt}`,
    ])
  })
})
