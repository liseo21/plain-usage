import { expect, test } from 'claude-code/testing'

const limits = [
  { kind: 'seven_day', percentUsed: 38, resetsAt: '2026-12-21T15:00:00.000Z' },
  { kind: 'something_new', percentUsed: 5 },
]

for (const isShared of [true, false]) {
  test(`the file for other programs, ${isShared ? 'on' : 'off'}`, { options: { share_file: isShared } }, async ($, on) => {
    const written: { path: string; text: string }[] = []
    on('env.get', (_, e) => ({ value: e.name === 'USERPROFILE' ? 'C:/Users/test' : undefined }))
    on('fs.write', (_, e) => {
      written.push({ path: String(e.path), text: String((e as { text?: string }).text ?? JSON.stringify(e)) })
      return { value: undefined }
    })
    on('clock.now', () => ({ value: Date.parse('2026-12-20T12:00:00Z') }))
    on('ui.status', () => ({ value: undefined }))
    on('session.measure', () => ({ changed: [] }) as never)
    await $.session.measure({ rateLimits: limits } as never)
    expect(written.length).toBe(isShared ? 1 : 0)
    if (isShared) {
      expect(written[0]?.path).toContain('.plain-usage.json')
      expect(written[0]?.text).toContain('seven_day')
      expect(written[0]?.text).not.toContain('something_new')
    }
  })
}

for (const { entry, isAppOnly, count } of [
  { entry: 'claude-desktop', isAppOnly: true, count: 1 },
  { entry: 'cli', isAppOnly: true, count: 0 },
  { entry: undefined, isAppOnly: true, count: 0 },
  { entry: 'cli', isAppOnly: false, count: 1 },
]) {
  test(`the file from ${entry ?? 'an unknown place'}, app only ${isAppOnly ? 'on' : 'off'}`, { options: { share_file: true, app_only: isAppOnly } }, async ($, on) => {
    let written = 0
    on('env.get', (_, e) => ({ value: e.name === 'USERPROFILE' ? 'C:/Users/test' : e.name === 'CLAUDE_CODE_ENTRYPOINT' ? entry : undefined }))
    on('fs.write', () => {
      written++
      return { value: undefined }
    })
    on('clock.now', () => ({ value: Date.parse('2026-12-20T12:00:00Z') }))
    on('ui.status', () => ({ value: undefined }))
    on('session.measure', () => ({ changed: [] }) as never)
    await $.session.measure({ rateLimits: limits } as never)
    expect(written).toBe(count)
  })
}

test('app only without the file saves nothing', { options: { app_only: true } }, async ($, on) => {
  let written = 0
  on('env.get', (_, e) => ({ value: e.name === 'CLAUDE_CODE_ENTRYPOINT' ? 'claude-desktop' : 'C:/Users/test' }))
  on('fs.write', () => {
    written++
    return { value: undefined }
  })
  on('clock.now', () => ({ value: Date.parse('2026-12-20T12:00:00Z') }))
  on('ui.status', () => ({ value: undefined }))
  on('session.measure', () => ({ changed: [] }) as never)
  await $.session.measure({ rateLimits: limits } as never)
  expect(written).toBe(0)
})
