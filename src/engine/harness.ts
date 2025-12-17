import { createEngine } from './index'
import type { ZMachineUI } from './wrapper'

/**
 * Minimal non-React harness useful during development.
 * Call runEngineHarness() from a manual script or console to verify wiring.
 */
export async function runEngineHarness() {
  const dummyBinary = new ArrayBuffer(0)

  const ui: ZMachineUI = {
    print: (text) => {
      // eslint-disable-next-line no-console
      console.log('[ZORK OUTPUT]', text)
    },
    updateStatusLine: (line) => {
      // eslint-disable-next-line no-console
      console.log('[STATUS]', line)
    },
    read: async (maxLength: number) => {
      // eslint-disable-next-line no-console
      console.log(`[INPUT REQUESTED] maxLength=${maxLength}`)
      // For now, always return a canned command.
      return 'look'
    },
  }

  const engine = createEngine(dummyBinary, ui)
  engine.start()
}


