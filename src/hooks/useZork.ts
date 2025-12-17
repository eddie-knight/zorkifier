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
  // Clears the persisted autosave snapshot for the current game, if present.
  clearAutosave: () => void
}

export const useZork = (gameUrl: string, resetToken = 0): UseZorkApi => {
  const [output, setOutput] = useState<string[]>([])
  const [status, setStatus] = useState<string>('')
  const [isWaitingForInput, setIsWaitingForInput] = useState(false)
  const [isReady, setIsReady] = useState(false)

  const AUTOSAVE_SLOT = 'autosave'

  const engineRef = useRef<EngineWrapper | null>(null)
  const inputResolverRef = useRef<((input: string) => void) | null>(null)
  const pendingLineRef = useRef<string>('')
  const lastCharRef = useRef<string | null>(null)
  const lastNonNewlineCharRef = useRef<string | null>(null)
  const currentCommandRef = useRef<string | null>(null)
  const statusRef = useRef<string>('')

  const isInventoryCommand = (command: string | null): boolean => {
    if (!command) return false
    const normalized = command.trim().toLowerCase()
    return normalized === 'inventory' || normalized === 'i'
  }

  const pushOutputLine = (line: string) => {
    setOutput((prev: string[]) => [...prev, line])
  }

  const flushPendingLine = () => {
    const pending = pendingLineRef.current
    if (!pending) return
    // Preserve leading whitespace exactly as emitted by the engine so that
    // layouts like inventory listings and indented text render faithfully.
    pushOutputLine(pending)
    pendingLineRef.current = ''
  }

  /**
   * Stream text chunks from the engine and normalize mid-sentence newlines.
   *
   * Rules:
   * - A single newline that does NOT immediately follow `.`, `!`, `?`, or `:`
   *   and is not part of a multi-newline run is treated as a space.
   * - A newline that follows punctuation (including `:`) flushes the current line.
   * - A newline that directly follows another newline creates a blank line
   *   (paragraph break).
   */
  const appendEngineText = (raw: string) => {
    const text = raw.replace(/\r\n/g, '\n')

    const inventoryMode = isInventoryCommand(currentCommandRef.current)

    for (let i = 0; i < text.length; i += 1) {
      const ch = text[i]

      if (ch === '\n') {
        const lastChar = lastCharRef.current
        const lastNonNewline = lastNonNewlineCharRef.current

        const isAfterPunctuation =
          lastNonNewline === '.' ||
          lastNonNewline === '!' ||
          lastNonNewline === '?' ||
          lastNonNewline === ':'
        const isPrevNewline = lastChar === '\n'

        if (inventoryMode) {
          if (isPrevNewline) {
            // Preserve paragraph breaks, including blank lines, for inventory
            // listings so that each item stays on its own line.
            flushPendingLine()
            pushOutputLine('')
          } else {
            // Treat all newlines as hard line breaks when showing inventory.
            flushPendingLine()
          }
        } else if (isAfterPunctuation) {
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

      // De-duplicate the room title when it appears both in the status line
      // and as the first visible line of prose.
      const statusText = statusRef.current.trim()
      if (statusText) {
        const MAX_TITLE_BLOCK_LINES = 5

        // 1) Remove a standalone title line that exactly matches the status text.
        let nonEmptyCount = 0
        let titleIndex = -1

        for (let i = 0; i < next.length; i += 1) {
          const trimmed = next[i].trim()

          if (trimmed === '') {
            continue
          }

          nonEmptyCount += 1

          if (trimmed === statusText) {
            titleIndex = i
            break
          }

          // Only consider the first few non-empty lines as part of the
          // "title block" at the top of the screen.
          if (nonEmptyCount >= MAX_TITLE_BLOCK_LINES) {
            break
          }
        }

        if (titleIndex !== -1) {
          let start = titleIndex
          // Remove any blank padding immediately before the title line.
          while (start > 0 && next[start - 1].trim() === '') {
            start -= 1
          }

          let end = titleIndex + 1
          // Remove any blank padding immediately after the title line.
          while (end < next.length && next[end].trim() === '') {
            end += 1
          }

          next.splice(start, end - start)
        }

        // 2) If the first non-empty prose line still begins with the title text,
        // strip that prefix so the title is not repeated inline.
        let firstProseIndex = -1

        for (let i = 0; i < next.length; i += 1) {
          const trimmed = next[i].trim()
          if (trimmed === '') {
            continue
          }

          firstProseIndex = i
          break
        }

        if (firstProseIndex !== -1) {
          const original = next[firstProseIndex]
          const leadingWhitespaceMatch = original.match(/^\s*/)
          const leadingWhitespace = leadingWhitespaceMatch
            ? leadingWhitespaceMatch[0]
            : ''
          const afterLeading = original.slice(leadingWhitespace.length)

          if (
            afterLeading.length > statusText.length &&
            afterLeading.startsWith(statusText)
          ) {
            const remainder = afterLeading
              .slice(statusText.length)
              // Trim any delimiter characters between the title and the
              // start of the actual prose.
              .replace(/^[\s\-\u2013\u2014:.,;]+/, '')

            if (remainder.length === 0) {
              // If nothing but the title remains on this line, drop it.
              next.splice(firstProseIndex, 1)
            } else {
              next[firstProseIndex] = `${leadingWhitespace}${remainder}`
            }
          }
        }
      }

      return next
    })

    // Reset streaming state for the next engine turn.
    pendingLineRef.current = ''
    lastCharRef.current = null
    lastNonNewlineCharRef.current = null
    currentCommandRef.current = null
  }

  const autoSave = () => {
    // Fire-and-forget autosave; errors and unsupported snapshot scenarios are
    // handled inside saveGame so the main game loop can continue unaffected.
    void saveGame(AUTOSAVE_SLOT)
  }

  const clearAutosave = () => {
    try {
      const key = getStorageKey(gameUrl, AUTOSAVE_SLOT)
      window.localStorage.removeItem(key)
    } catch (error) {
      // eslint-disable-next-line no-console
      console.warn(
        '[useZork] Failed to delete autosave snapshot from localStorage.',
        error,
      )
    }
  }

  const handleEngineRead = (maxLength: number): Promise<string> => {
    // The engine is about to wait for user input, which means it has finished
    // emitting output for the current turn. Flush and tidy up the buffered
    // text so the viewport shows complete logical lines.
    finalizeOutputForTurn()

    // Snapshot the current game state so a refresh can resume from here.
    autoSave()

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

    // Remember the command that triggered the upcoming engine output so we
    // can adjust formatting for specific commands, such as inventory.
    currentCommandRef.current = command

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

      statusRef.current = ''

      inputResolverRef.current = null
      engineRef.current = null

      if (!gameUrl) return

      // Reset streaming buffers when bootstrapping a new game.
      pendingLineRef.current = ''
      lastCharRef.current = null
      lastNonNewlineCharRef.current = null
      currentCommandRef.current = null

      const binaryData = await loadGameBinary(gameUrl)
      if (cancelled) return

      const ui: ZMachineUI = {
        print: (text: string) => {
          if (cancelled) return
          appendEngineText(text)
        },
        updateStatusLine: (line: string) => {
          if (cancelled) return
          statusRef.current = line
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

      if (!cancelled) {
        // Attempt to restore from the autosave slot; if nothing is present or
        // restore fails, the game will simply start fresh.
        await restoreGame(AUTOSAVE_SLOT)
      }

      if (cancelled) return

      engine.start()
    }

    void bootstrapEngine()

    return () => {
      cancelled = true
      inputResolverRef.current = null
      engineRef.current = null
      setIsWaitingForInput(false)
    }
  }, [gameUrl, resetToken])

  return {
    output,
    status,
    isReady,
    isWaitingForInput,
    sendCommand,
    saveGame,
    restoreGame,
    clearAutosave,
  }
}


