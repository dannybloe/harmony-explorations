// The line the band shows, or null before the first poll has finished.
export type BandLine = string | null

declare module 'claude-code' {
  interface PluginState {
    'harmony-remote': {
      line: BandLine
      // The test run's line, or null when no run is running or recently ended.
      tests: BandLine
      // The todo line, `Todo: 78/100 (78%)`, or null when the session's folder has no todo.md.
      todo: BandLine
      // The bouncing block's frame number.
      tick: number
      // The theme setting's value, which picks the band's colour.
      theme: string
    }
  }
}
