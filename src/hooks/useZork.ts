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
  const pendingLineRef = useRef<string>('')
  const lastCharRef = useRef<string | null>(null)
  const lastNonNewlineCharRef = useRef<string | null>(null)

  const pushOutputLine = (line: string) => {
    setOutput((prev: string[]) => [...prev, line])
  }

  const flushPendingLine = () => {
    const pending = pendingLineRef.current
    if (!pending) return
    pushOutputLine(pending)
    pendingLineRef.current = ''
  }

  /**
   * Stream text chunks from the engine and normalize mid-sentence newlines.
   *
   * Rules:
   * - A single newline that does NOT immediately follow `.`, `!`, or `?` and
   *   is not part of a multi-newline run is treated as a space.
   * - A newline that follows punctuation flushes the current line.
   * - A newline that directly follows another newline creates a blank line
   *   (paragraph break).
   */
  const appendEngineText = (raw: string) => {
    const text = raw.replace(/\r\n/g, '\n')

    for (let i = 0; i < text.length; i += 1) {
      const ch = text[i]

      if (ch === '\n') {
        const lastChar = lastCharRef.current
        const lastNonNewline = lastNonNewlineCharRef.current

        const isAfterPunctuation =
          lastNonNewline === '.' ||
          lastNonNewline === '!' ||
          lastNonNewline === '?'
        const isPrevNewline = lastChar === '\n'

        if (isAfterPunctuation) {
          // End of a sentence / logical line.
          flushPendingLine()
        } else if (isPrevNewline) {
          // Paragraph break: ensure the previous line is flushed, then add
          // a blank line entry.
          flushPendingLine()
          pushOutputLine('')
        } else {
          // Mid-sentence newline: collapse to a single space, avoiding
          // duplicate spaces.
          const current = pendingLineRef.current
          if (current && current[current.length - 1] !== ' ') {
            pendingLineRef.current = current + ' '
          }
        }

        lastCharRef.current = '\n'
        // Do not update lastNonNewlineCharRef for newlines.
        continue
      }

      // Normal character – append to the pending buffer.
      pendingLineRef.current += ch
      lastCharRef.current = ch
      lastNonNewlineCharRef.current = ch
    }
  }

  const finalizeOutputForTurn = () => {
    // Flush any remaining buffered text into the output list.
    flushPendingLine()

    // Clean up trailing blank lines and dangling prompt-only lines.
    setOutput((prev: string[]) => {
      const next = [...prev]

      // Drop trailing empty lines
      while (next.length && next[next.length - 1].trim() === '') {
        next.pop()
      }

      // Drop a final line that is just '>'
      if (next.length && next[next.length - 1].trim() === '>') {
        next.pop()
      }

      return next
    })

    // Reset streaming state for the next engine turn.
    pendingLineRef.current = ''
    lastCharRef.current = null
    lastNonNewlineCharRef.current = null
  }

  const handleEngineRead = (maxLength: number): Promise<string> => {
    // The engine is about to wait for user input, which means it has finished
    // emitting output for the current turn. Flush and tidy up the buffered
    // text so the viewport shows complete logical lines.
    finalizeOutputForTurn()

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

    // Reset streaming state for the new command.
    pendingLineRef.current = ''
    lastCharRef.current = null
    lastNonNewlineCharRef.current = null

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

      // Reset streaming buffers when bootstrapping a new game.
      pendingLineRef.current = ''
      lastCharRef.current = null
      lastNonNewlineCharRef.current = null

      const binaryData = await loadGameBinary(gameUrl)
      if (cancelled) return

      const ui: ZMachineUI = {
        print: (text: string) => {
          if (cancelled) return
          appendEngineText(text)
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


