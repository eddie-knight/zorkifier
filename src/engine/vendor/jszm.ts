// Adapter that wires the real JSZM runtime (in src/jszm/jszm.ts)
// into the EngineWrapper / ZMachineUI API used by the React app.

import JSZMRuntime from '../../jszm/jszm'

export interface JSZMUI {
  print?: (text: string) => void
  // Called with max input length; must resolve to a string from the user.
  read?: (maxLength: number) => Promise<string>
  // Called to update the status line text.
  status?: (statusLine: string) => void
}

export interface JSZMOptions {
  ui?: JSZMUI
}

export interface JSZMInstance {
  ui: JSZMUI
  run: () => void
  // Optional – real JSZM uses its own SAVE/RESTORE opcodes; these are for our wrapper.
  save?: () => Uint8Array | Promise<Uint8Array>
  restore?: (snapshot: Uint8Array) => void | Promise<void>
}

export type JSZMConstructor = new (
  binaryData: ArrayBuffer,
  options?: JSZMOptions,
) => JSZMInstance

export class JSZM implements JSZMInstance {
  ui: JSZMUI
  private engine: any

  constructor(binaryData: ArrayBuffer, options: JSZMOptions = {}) {
    this.ui = options.ui ?? {}

    // Real JSZM expects a Uint8Array of the story file.
    this.engine = new JSZMRuntime(new Uint8Array(binaryData))

    const ui = this.ui

    // JSZM expects generator functions for I/O. We delegate them to our UI.

    // print(text, scriptingFlag)
    this.engine.print = function* (text: string /*, scripting: boolean */) {
      if (ui.print) {
        ui.print(text)
      }
    }

    // read(maxLen) -> string (via yielded Promise)
    this.engine.read = function* (maxLen: number) {
      const inputPromise: Promise<string> = ui.read
        ? ui.read(maxLen)
        : Promise.resolve('')
      const answer: string = yield inputPromise
      return answer
    }

    // updateStatusLine(text, v18, v17)
    this.engine.updateStatusLine = function* (text: string) {
      if (ui.status) {
        ui.status(text)
      }
    }

    // Optional hooks we don't currently use can be stubbed.
    this.engine.highlight = function* () {
      // no-op for now
    }
    this.engine.restarted = function* () {
      // no-op for now
    }
  }

  run(): void {
    const runner: Generator<unknown, void, unknown> = this.engine.run()

    const step = (last?: unknown) => {
      const { value, done } = runner.next(last)
      if (done) return

      // If the generator yields a Promise (from ui.read), wait for it and feed back the result.
      if (value && typeof (value as any).then === 'function') {
        ;(value as Promise<unknown>).then(step, () => step(undefined))
      } else {
        // For non-Promise yields, just continue the loop.
        step()
      }
    }

    // Kick off the generator loop.
    step()
  }
}

