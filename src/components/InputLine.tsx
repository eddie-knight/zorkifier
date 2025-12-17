import React, { useEffect, useRef, FormEvent } from 'react'

interface InputLineProps {
  value: string
  onChange: (value: string) => void
  onSubmit: () => void
  disabled?: boolean
  onFocus?: () => void
  onBlur?: () => void
}

export const InputLine: React.FC<InputLineProps> = ({
  value,
  onChange,
  onSubmit,
  disabled,
  onFocus,
  onBlur,
}) => {
  const inputRef = useRef<HTMLInputElement | null>(null)

  useEffect(() => {
    if (!disabled) {
      inputRef.current?.focus()
    }
  }, [disabled])

  const handleSubmit = (event: FormEvent) => {
    event.preventDefault()
    if (!disabled) {
      onSubmit()
    }
  }

  return (
    <form onSubmit={handleSubmit} className="crt-input-row">
      <span className="crt-input-prompt">&gt;</span>
      <input
        ref={inputRef}
        className="crt-input"
        type="text"
        value={value}
        onChange={(event) => onChange(event.target.value)}
        disabled={disabled}
        onFocus={onFocus}
        onBlur={onBlur}
      />
    </form>
  )
}


