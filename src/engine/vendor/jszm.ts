// Temporary JSZM stub implementation.
// Replace this file with a real JSZM engine implementation that matches this API.

export interface JSZMUI {
  print?: (text: string) => void
  read?: (maxLength: number) => Promise<string>
  status?: (statusLine: string) => void
}

export interface JSZMOptions {
  ui?: JSZMUI
}

export interface JSZMInstance {
  ui: JSZMUI
  run: () => void
  save?: () => Uint8Array | Promise<Uint8Array>
  restore?: (snapshot: Uint8Array) => void | Promise<void>
}

export type JSZMConstructor = new (
  binaryData: ArrayBuffer,
  options?: JSZMOptions,
) => JSZMInstance

export class JSZM implements JSZMInstance {
  ui: JSZMUI

  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  constructor(binaryData: ArrayBuffer, options: JSZMOptions = {}) {
    this.ui = options.ui ?? {}
  }

  run() {
    this.ui.print?.(
      '[JSZM stub] Engine run() called. Replace vendor/jszm.ts with a real JSZM implementation.',
    )

    if (this.ui.read) {
      // Fire and forget; this is only for dev sanity checks.
      this.ui
        .read(80)
        .then((input) => {
          this.ui.print?.(`[JSZM stub] Received input: ${input}`)
        })
        .catch(() => {
          // ignore
        })
    }
  }
}


