import { useState, FormEvent } from 'react'
import './App.css'
import { useZork } from '../../src/hooks/useZork'
import { games, defaultGameId, getGameById } from '../../src/games/manifest'
import { GameSelector } from '../../src/components/GameSelector'

function App() {
  const [command, setCommand] = useState('')
  const [selectedGameId, setSelectedGameId] = useState(defaultGameId)

  const selectedGame =
    getGameById(selectedGameId) ?? games.find((g) => g.id === defaultGameId)!
  const gameUrl = selectedGame.url

  const { output, status, isReady, isWaitingForInput, sendCommand } =
    useZork(gameUrl)

  const handleSubmit = (event: FormEvent) => {
    event.preventDefault()
    const trimmed = command.trim()
    if (!trimmed) return
    sendCommand(trimmed)
    setCommand('')
  }

  return (
    <div className="card">
      <h1>Zorkifier</h1>
      <GameSelector
        games={games}
        value={selectedGameId}
        onChange={setSelectedGameId}
      />
      <p>{isReady ? 'Engine ready.' : 'Loading engine…'}</p>
      {status && <p>Status: {status}</p>}

      <div
        style={{
          textAlign: 'left',
          border: '1px solid #444',
          padding: '1rem',
          height: '300px',
          overflowY: 'auto',
          marginBottom: '1rem',
          backgroundColor: '#000',
          color: '#0f0',
          fontFamily: 'monospace',
          fontSize: '0.9rem',
        }}
      >
        {output.map((line, idx) => (
          <div key={idx}>{line}</div>
        ))}
      </div>

      <form onSubmit={handleSubmit}>
        <input
          type="text"
          value={command}
          onChange={(e) => setCommand(e.target.value)}
          placeholder={
            !isReady
              ? 'Engine loading…'
              : isWaitingForInput
                ? 'Type a command...'
                : 'Waiting for engine...'
          }
          disabled={!isReady || !isWaitingForInput}
          style={{ width: '100%', padding: '0.5rem' }}
        />
      </form>
    </div>
  )
}

export default App
