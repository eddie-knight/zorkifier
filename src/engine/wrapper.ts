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
   * Optionally expose save / restore wiring for future persistence work.
   */
  public async saveSnapshot(): Promise<Uint8Array | null> {
    if (!this.jszm.save) return null
    const result = await this.jszm.save()
    return result
  }

  public async restoreSnapshot(snapshot: Uint8Array): Promise<void> {
    if (!this.jszm.restore) return
    await this.jszm.restore(snapshot)
  }
}


