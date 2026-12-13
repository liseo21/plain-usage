import { describe, expect, test } from 'claude-code/testing'
import { clockWords, usageWords, whenWords } from './words'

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
