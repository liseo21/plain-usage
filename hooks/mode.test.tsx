import { expect, test } from 'claude-code/testing'
import { withoutMode } from './words'

test('only the auto and manual words go', () => {
  expect(withoutMode('⏵⏵ auto mode on (shift+tab to cycle)')).toBe('')
  expect(withoutMode('⏸ manual mode on')).toBe('')
  expect(withoutMode('auto mode on (shift+tab to cycle) · esc to interrupt')).toBe('esc to interrupt')
  expect(withoutMode('1 shell · auto mode on · ? for shortcuts')).toBe('1 shell · ? for shortcuts')
  expect(withoutMode('(shift+tab to cycle)')).toBe('')
  expect(withoutMode('(shift+tab to cycle) · esc to interrupt')).toBe('esc to interrupt')
  for (const kept of ['⏸ plan mode on (shift+tab to cycle)', '⏵⏵ bypass permissions on (shift+tab to cycle)', '? for shortcuts', ''])
    expect(withoutMode(kept)).toBe(kept)
})

for (const isHidden of [true, false]) {
  test(`the line under the typing box, setting ${isHidden ? 'on' : 'off'}`, { options: { hide_mode: isHidden } }, async ($, on) => {
    const drawn: string[] = []
    on('ui.render', { component: 'PromptHint' }, ($, e) => {
      drawn.push(e.props.hint)
      const { Text } = $.ui.resolve(e)
      return <Text>{e.props.hint}</Text>
    })
    const draw = (hint: string) =>
      $.ui.render({ surface: 'terminal', component: 'PromptHint', requestId: 'hint', props: { isDraft: false, isWorking: true, hint } } as never)
    await draw('auto mode on (shift+tab to cycle) · esc to interrupt')
    await draw('plan mode on (shift+tab to cycle)')
    const alone = JSON.stringify(await draw('manual mode on'))
    expect(drawn[0]).toBe(isHidden ? 'esc to interrupt' : 'auto mode on (shift+tab to cycle) · esc to interrupt')
    expect(drawn[1]).toBe('plan mode on (shift+tab to cycle)')
    expect(alone.includes('manual')).toBe(!isHidden)
  })
}
