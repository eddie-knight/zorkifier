import React, { useEffect, useRef } from 'react'
import './Terminal.css'

interface TerminalScreenProps {
  output: string[]
  status?: string
  /**
   * Typically the command input row. This is rendered in a fixed position
   * at the bottom of the CRT container, outside the scrollable output area.
   */
  children?: React.ReactNode
}

export const TerminalScreen: React.FC<TerminalScreenProps> = ({
  output,
  status,
  children,
}) => {
  const scrollRef = useRef<HTMLDivElement | null>(null)

  useEffect(() => {
    const el = scrollRef.current
    if (!el) return
    el.scrollTop = el.scrollHeight
  }, [output.length])

  return (
    <div className="crt-container">
      <div className="scanline" />
      {status ? <div className="crt-status-line">{status}</div> : null}

      <div
        ref={scrollRef}
        className={`crt-inner${status ? ' crt-inner-with-status' : ''}`}
      >
        {output.map((line, idx) => (
          <div key={idx} className="crt-output-line">
            {line}
          </div>
        ))}
      </div>

      <div className="crt-input-wrapper">{children}</div>
    </div>
  )
}
