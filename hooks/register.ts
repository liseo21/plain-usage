import type { Register } from 'claude-code'
import { usageWords } from './words'

/**
 * Your usage allowance in plain words, for a screen reader: /left answers with it,
 * and the status line shows it, kept up to date as the figures move.
 */
export const register: Register = on => {
  on('session.start', async ($, e, next) => {
    await $.command.register({
      name: 'left',
      description: 'Say how much of your usage allowance is used, in plain words',
    })
    const { rateLimits } = await $.session.usage()
    if (rateLimits.length) $.ui.status(usageWords(rateLimits, new Date(await $.clock.now())))
    return next(e)
  })

  on('command.run', { command: 'left' }, async $ => {
    const { rateLimits } = await $.session.usage()
    return { text: usageWords(rateLimits, new Date(await $.clock.now())) }
  })

  on('session.measure', async ($, e, next) => {
    if (e.rateLimits.length) $.ui.status(usageWords(e.rateLimits, new Date(await $.clock.now())))
    return next(e)
  })
}
