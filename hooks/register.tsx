import { atom, read, update } from 'claude-code'
import type { EngineInterface, Register, SessionRateLimit } from 'claude-code'
import type { PlainUsageLine } from '../types'
import { type Choices, shortWords, usageWords, warnings } from './words'

const line = atom({ plugin: 'plain-usage', key: 'line' } as const, null as PlainUsageLine)

type Options = { warn_at?: string; time_left?: boolean; clock?: string; five_hour?: boolean; band?: boolean }

/** The mod's settings, read once each time it loads. */
type Settings = { choices: Choices; level: number; isBand: boolean }

function settingsFrom(options: unknown): Settings {
  const chosen = (options ?? {}) as Options
  return {
    choices: {
      timeLeft: chosen.time_left === true,
      clock24: chosen.clock === '24-hour',
      fiveHour: chosen.five_hour !== false,
    },
    level: chosen.warn_at && chosen.warn_at !== 'off' ? Number(chosen.warn_at) : 0,
    isBand: chosen.band === true,
  }
}

/** The status line, the line above the typing box if chosen, and any warning now due. */
async function show($: EngineInterface, limits: SessionRateLimit[], settings: Settings): Promise<void> {
  if (!limits.length) return
  const now = new Date(await $.clock.now())
  const text = usageWords(limits, now, settings.choices)
  $.ui.status(text)
  if (settings.isBand) await update($, line, () => text)
  if (!settings.level) return
  for (const { key, text: warning } of warnings(limits, settings.level, () => false, now, settings.choices)) {
    // Once per window, level and reset, across sessions: the first session to claim it says it.
    const claimed = await $.store.set(key, true, { ifVersion: 0 })
    if (!claimed.isSet) continue
    $.ui.toast(warning)
    await $.ui.notify(warning, { title: 'Claude usage' }).catch(() => undefined)
  }
}

/**
 * Your usage allowance in plain words, for a screen reader: /left (or /left short) answers
 * with it, the status line shows it, and, if chosen, a line above the typing box shows it
 * and a notification warns as an allowance nears its limit.
 */
export const register: Register = (on, options) => {
  const settings = settingsFrom(options)

  on('session.start', async ($, e, next) => {
    await $.command.register({
      name: 'left',
      description: 'Say how much of your usage allowance is used, in plain words. /left short for a quick one',
    })
    await show($, (await $.session.usage()).rateLimits, settings)
    return next(e)
  })

  on('command.run', { command: 'left' }, async ($, e) => {
    const { rateLimits } = await $.session.usage()
    const isShort = String(e.args ?? '').trim().toLowerCase() === 'short'
    const now = new Date(await $.clock.now())
    return { text: isShort ? shortWords(rateLimits, settings.choices, now) : usageWords(rateLimits, now, settings.choices) }
  })

  on('session.measure', async ($, e, next) => {
    await show($, e.rateLimits, settings)
    return next(e)
  })

  on('ui.render', { component: 'AbovePrompt' }, async ($, e, next) => {
    const text = settings.isBand ? await read($, line) : null
    if (!text) return next(e)
    const { Box, Text } = $.ui.resolve(e)
    return (
      <Box>
        <Text>{text}</Text>
      </Box>
    )
  })
}
