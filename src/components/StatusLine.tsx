import React from 'react'

interface StatusLineProps {
  status: string
  gameLabel?: string
}

export const StatusLine: React.FC<StatusLineProps> = ({
  status,
  gameLabel,
}) => {
  if (!status && !gameLabel) return null

  return (
    <div className="crt-status-line">
      {gameLabel ? `${gameLabel} — ` : null}
      {status}
    </div>
  )
}


