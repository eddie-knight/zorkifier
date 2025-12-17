import { useRef, useState } from 'react'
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
  const [hideCursor, setHideCursor] = useState(false)
  const terminalRef = useRef<HTMLDivElement | null>(null)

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

  const handleToggleFullscreen = () => {
    const el = terminalRef.current
    if (!el) return

    if (document.fullscreenElement === el) {
      if (document.exitFullscreen) {
        void document.exitFullscreen()
      }
    } else if (el.requestFullscreen) {
      void el.requestFullscreen()
    }
  }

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
    <div className={`card${hideCursor ? ' cursor-hidden' : ''}`}>
      <h1 className="card-title">Zorkifier</h1>
      <div className="toolbar">
        <GameSelector
          games={games}
          value={selectedGameId}
          onChange={setSelectedGameId}
        />
        <button
          type="button"
          className="fullscreen-button"
          onClick={handleToggleFullscreen}
        >
          Full screen
        </button>
      </div>
      <p>{isReady ? '' : 'Loading engine…'}</p>
      <div ref={terminalRef} className="terminal-shell">
        <TerminalScreen output={output} status={status}>
          <InputLine
            value={command}
            onChange={setCommand}
            onSubmit={handleSubmit}
            disabled={!isReady || !isWaitingForInput}
            onFocus={() => setHideCursor(true)}
            onBlur={() => setHideCursor(false)}
          />
        </TerminalScreen>
      </div>
    </div>
  )
}

export default App
