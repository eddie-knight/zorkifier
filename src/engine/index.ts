import { EngineWrapper } from './wrapper'
import type { ZMachineUI } from './wrapper'

/**
 * Factory used by higher-level hooks/components to create a Z-Machine engine instance.
 */
export const createEngine = (
  binaryData: ArrayBuffer,
  ui: ZMachineUI,
): EngineWrapper => {
  return new EngineWrapper(binaryData, ui)
}

export type { ZMachineUI, EngineWrapper }

