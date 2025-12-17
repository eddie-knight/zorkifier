import { useEffect, useRef, useState } from 'react'
import { createEngine } from '../engine'
import type { EngineWrapper, ZMachineUI } from '../engine'
import { loadGameBinary } from '../engine/loadGameBinary'
import {
  decodeSnapshot,
  encodeSnapshot,
  getStorageKey,
} from '../engine/persistence'

export interface UseZorkState {
  output: string[]
  status: string
  isReady: boolean
  isWaitingForInput: boolean
}

export interface UseZorkApi extends UseZorkState {
  sendCommand: (command: string) => void
  saveGame: (slot: string) => Promise<void>
  restoreGame: (slot: string) => Promise<boolean>
}

export const useZork = (gameUrl: string): UseZorkApi => {
  const [output, setOutput] = useState<string[]>([])
  const [status, setStatus] = useState<string>('')
  const [isWaitingForInput, setIsWaitingForInput] = useState(false)
  const [isReady, setIsReady] = useState(false)

  const engineRef = useRef<EngineWrapper | null>(null)
  const inputResolverRef = useRef<((input: string) => void) | null>(null)

  const appendLine = (raw: string) => {
    // JSZM often prints the input prompt \">\" as part of its output.
    // Strip any trailing prompt-only line so we don't show a dangling '>'.
    const segments = raw.split(/\r?\n/)

    // Drop trailing empty lines
    while (segments.length && segments[segments.length - 1].trim() === '') {
      segments.pop()
    }

    // Drop a final line that is just '>'
    if (segments.length && segments[segments.length - 1].trim() === '>') {
      segments.pop()
    }

    const cleaned = segments.join('\n')
    if (!cleaned) return

    setOutput((prev: string[]) => [...prev, cleaned])
  }

  const handleEngineRead = (maxLength: number): Promise<string> => {
    return new Promise<string>((resolve) => {
      inputResolverRef.current = (input: string) => {
        resolve(input.slice(0, maxLength))
      }
      setIsWaitingForInput(true)
    })
  }

  const sendCommand = (command: string) => {
    if (!inputResolverRef.current) {
      return
    }

    // Clear previous viewport contents; we only display the latest engine output.
    setOutput([])

    const resolver = inputResolverRef.current
    inputResolverRef.current = null
    setIsWaitingForInput(false)
    resolver(command)
  }

  const saveGame = async (slot: string): Promise<void> => {
    if (!engineRef.current) {
      // eslint-disable-next-line no-console
      console.warn('[useZork] saveGame called but engine is not ready.')
      return
    }

    const snapshot = await engineRef.current.saveSnapshot()
    if (!snapshot) {
      // eslint-disable-next-line no-console
      console.warn('[useZork] Engine does not support save snapshots.')
      return
    }

    const key = getStorageKey(gameUrl, slot)
    const encoded = encodeSnapshot(snapshot)
    try {
      window.localStorage.setItem(key, encoded)
    } catch (error) {
      // eslint-disable-next-line no-console
      console.warn('[useZork] Failed to write snapshot to localStorage.', error)
    }
  }

  const restoreGame = async (slot: string): Promise<boolean> => {
    if (!engineRef.current) {
      // eslint-disable-next-line no-console
      console.warn('[useZork] restoreGame called but engine is not ready.')
      return false
    }

    const key = getStorageKey(gameUrl, slot)
    let encoded: string | null = null
    try {
      encoded = window.localStorage.getItem(key)
    } catch (error) {
      // eslint-disable-next-line no-console
      console.warn('[useZork] Failed to read snapshot from localStorage.', error)
      return false
    }

    if (!encoded) {
      return false
    }

    const snapshot = decodeSnapshot(encoded)
    await engineRef.current.restoreSnapshot(snapshot)
    return true
  }

  useEffect(() => {
    let cancelled = false

    const bootstrapEngine = async () => {
      setIsReady(false)
      setOutput([])
      setStatus('')
      setIsWaitingForInput(false)

      inputResolverRef.current = null
      engineRef.current = null

      if (!gameUrl) return

      const binaryData = await loadGameBinary(gameUrl)
      if (cancelled) return

      const ui: ZMachineUI = {
        print: (text: string) => {
          if (cancelled) return
          appendLine(text)
        },
        updateStatusLine: (line: string) => {
          if (cancelled) return
          setStatus(line)
        },
        read: (maxLength: number) => {
          if (cancelled) {
            return Promise.resolve('')
          }
          return handleEngineRead(maxLength)
        },
      }

      const engine = createEngine(binaryData, ui)
      engineRef.current = engine
      setIsReady(true)
      engine.start()
    }

    void bootstrapEngine()

    return () => {
      cancelled = true
      inputResolverRef.current = null
      engineRef.current = null
      setIsWaitingForInput(false)
    }
  }, [gameUrl])

  return {
    output,
    status,
    isReady,
    isWaitingForInput,
    sendCommand,
    saveGame,
    restoreGame,
  }
}


