import { useEffect, useRef, useState } from 'react'
import { createEngine } from '../engine'
import type { EngineWrapper, ZMachineUI } from '../engine'

export interface UseZorkState {
  output: string[]
  status: string
  isReady: boolean
  isWaitingForInput: boolean
}

export interface UseZorkApi extends UseZorkState {
  sendCommand: (command: string) => void
}

async function loadGameBinary(url: string): Promise<ArrayBuffer> {
  if (!url) {
    return new ArrayBuffer(0)
  }

  try {
    const res = await fetch(url)
    if (!res.ok) {
      // eslint-disable-next-line no-console
      console.warn(
        `[useZork] Failed to fetch game binary from ${url} (status ${res.status}), using empty buffer stub.`,
      )
      return new ArrayBuffer(0)
    }

    return await res.arrayBuffer()
  } catch (err) {
    // eslint-disable-next-line no-console
    console.warn(
      `[useZork] Error fetching game binary from ${url}, using empty buffer stub.`,
      err,
    )
    return new ArrayBuffer(0)
  }
}

export const useZork = (gameUrl: string): UseZorkApi => {
  const [output, setOutput] = useState<string[]>([])
  const [status, setStatus] = useState<string>('')
  const [isWaitingForInput, setIsWaitingForInput] = useState(false)
  const [isReady, setIsReady] = useState(false)

  const engineRef = useRef<EngineWrapper | null>(null)
  const inputResolverRef = useRef<((input: string) => void) | null>(null)

  const appendLine = (line: string) => {
    setOutput((prev) => [...prev, line])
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

    appendLine(`> ${command}`)

    const resolver = inputResolverRef.current
    inputResolverRef.current = null
    setIsWaitingForInput(false)
    resolver(command)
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
  }
}


