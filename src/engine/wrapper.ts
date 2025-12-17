import type {
  JSZMConstructor,
  JSZMInstance,
} from './vendor/jszm'
import { JSZM } from './vendor/jszm'

export interface ZMachineUI {
  print: (text: string) => void
  updateStatusLine: (line: string) => void
  // The engine calls this when it needs input and waits on the returned Promise.
  read: (maxLength: number) => Promise<string>
}

export class EngineWrapper {
  private jszm: JSZMInstance

  constructor(
    binaryData: ArrayBuffer,
    ui: ZMachineUI,
    JSZMImpl: JSZMConstructor = JSZM,
  ) {
    this.jszm = new JSZMImpl(binaryData, {
      ui: {
        print: ui.print,
        read: ui.read,
        status: ui.updateStatusLine,
      },
    })
  }

  public start() {
    this.jszm.run()
  }

  /**
   * Snapshot the current VM state for persistence.
   */
  public async saveSnapshot(): Promise<Uint8Array | null> {
    if (!this.jszm.save) return null

    try {
      const result = await this.jszm.save()

      if (!result || !(result instanceof Uint8Array) || result.byteLength === 0) {
        return null
      }

      return result
    } catch {
      // If the underlying engine does not support snapshots or throws,
      // surface a simple \"no snapshot\" signal to callers.
      return null
    }
  }

  public async restoreSnapshot(snapshot: Uint8Array): Promise<void> {
    if (!this.jszm.restore) return
    if (!snapshot || snapshot.byteLength === 0) return

    try {
      await this.jszm.restore(snapshot)
    } catch {
      // Ignore restore failures; callers can decide how to react (usually
      // by starting a fresh game).
    }
  }
}


