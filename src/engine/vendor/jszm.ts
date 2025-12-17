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
  private lastSnapshot: Uint8Array | null = null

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

  async save(): Promise<Uint8Array> {
    // Minimal stub snapshot: remember the last value or produce a tiny marker.
    if (!this.lastSnapshot) {
      this.lastSnapshot = new Uint8Array([1, 3, 3, 7]) // 1337 marker
    }
    this.ui.print?.(
      `[JSZM stub] save() called. Returning snapshot of length ${this.lastSnapshot.length}.`,
    )
    return this.lastSnapshot
  }

  async restore(snapshot: Uint8Array): Promise<void> {
    this.lastSnapshot = snapshot
    this.ui.print?.(
      `[JSZM stub] restore() called with snapshot of length ${snapshot.length}.`,
    )
  }
}


