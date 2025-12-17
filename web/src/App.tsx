import { useState } from 'react'
import './App.css'
import { useZork } from '../../src/hooks/useZork'
import { games, defaultGameId, getGameById } from '../../src/games/manifest'
import { GameSelector } from '../../src/components/GameSelector'
import { TerminalScreen } from '../../src/components/TerminalScreen'
import { InputLine } from '../../src/components/InputLine'

function App() {
  const [command, setCommand] = useState('')
  const [selectedGameId, setSelectedGameId] = useState(defaultGameId)
  const [resetToken, setResetToken] = useState(0)

  const selectedGame =
    getGameById(selectedGameId) ?? games.find((g) => g.id === defaultGameId)!
  const gameUrl = selectedGame.url

  const {
    output,
    status,
    isReady,
    isWaitingForInput,
    sendCommand,
    clearAutosave,
  } = useZork(gameUrl, resetToken)

  const handleSubmit = () => {
    const trimmed = command.trim()
    if (!trimmed) return

    const normalized = trimmed.toLowerCase()
    if (normalized === 'reset') {
      // Intercept the local \"reset\" command so it does not reach the game
      // engine; instead, clear the persisted autosave for this story file and
      // restart the engine from a clean boot.
      clearAutosave()
      setResetToken((value) => value + 1)
      setCommand('')
      return
    }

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
      <p>{isReady ? '' : 'Loading engine…'}</p>
      <TerminalScreen
        output={output}
        status={status}
      >
        {output.map((line, idx) => (
          <div key={idx} className="crt-output-line">
            {line}
          </div>
        ))}
        <InputLine
          value={command}
          onChange={setCommand}
          onSubmit={handleSubmit}
          disabled={!isReady || !isWaitingForInput}
        />
      </TerminalScreen>
    </div>
  )
}

export default App
