import React from 'react'

export interface GameOption {
  id: string
  label: string
}

interface GameSelectorProps {
  games: GameOption[]
  value: string
  onChange: (id: string) => void
}

export const GameSelector: React.FC<GameSelectorProps> = ({
  games,
  value,
  onChange,
}) => {
  return (
    <div style={{ marginBottom: '1rem', textAlign: 'left' }}>
      <label>
        Game:{' '}
        <select
          value={value}
          onChange={(event) => onChange(event.target.value)}
        >
          {games.map((game) => (
            <option key={game.id} value={game.id}>
              {game.label}
            </option>
          ))}
        </select>
      </label>
    </div>
  )
}


