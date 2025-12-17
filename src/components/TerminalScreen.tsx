import React, { useEffect, useRef } from 'react'
import './Terminal.css'

interface TerminalScreenProps {
  output: string[]
  status?: string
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
      <div ref={scrollRef} className="crt-inner">
        {children}
      </div>
    </div>
  )
}


