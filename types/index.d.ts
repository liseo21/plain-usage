export type PlainUsageLine = string | null

declare module 'claude-code' {
  interface PluginState {
    'plain-usage': { line: PlainUsageLine }
  }
}
