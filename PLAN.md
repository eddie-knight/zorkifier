Zork React Web App: AI Agent Implementation Plan
Phase 1: Project Initialization & Architecture
Goal: Establish a robust React + TypeScript environment capable of handling binary buffers and retro UI styling.

TODO List:
[x] Initialize project using Vite with React/TypeScript template.

[x] Configure tsconfig.json to allow strict typing but accommodate legacy JS libraries (e.g., "allowJs": true).

[x] Install buffer polyfill (needed for binary processing in the browser).

[x] Create directory structure:

/public/games/ (Binary game files)

/src/engine/ (Interpreter logic)

/src/components/ (UI Elements)

/src/hooks/ (Game logic hooks)

Agent Instruction Snippet:
"Initialize a Vite project. Install events and buffer packages. Modify vite.config.ts to define global as window to support legacy engine scripts if necessary."

Phase 2: The Z-Machine Engine (JSZM Integration)
Goal: Integrate the JSZM (JavaScript Z-Machine) interpreter. This is a pure Javascript implementation of the standard Infocom engine.

 TODO List:
 [x] Fetch/Copy the raw jszm.js code (Source: open-source repositories or IFWiki).
 
 [x] Create src/engine/jszm.ts.
 
 [x] Crucial: Wrap the legacy class in a TypeScript interface.
 
 [x] Implement the required input/output bridge methods:

print(): Captures game text.

read(): Pauses execution to wait for user input.

updateStatusLine(): Captures room name/score.

Code Snippet: JSZM Wrapper Interface
TypeScript

// src/engine/wrapper.ts
export interface ZMachineUI {
  print: (text: string) => void;
  updateStatusLine: (line: string) => void;
  // The engine calls this when it needs input.
  // We return a Promise that resolves when the user types something.
  read: (maxLength: number) => Promise<string>;
}

export class EngineWrapper {
  private jszm: any; // The raw JSZM instance

  constructor(binaryData: ArrayBuffer, ui: ZMachineUI) {
    // Initialize standard JSZM logic here
    this.jszm = new JSZM(binaryData);
    
    // Wire the UI methods to the engine's expected callbacks
    this.jszm.ui = {
      print: ui.print,
      read: ui.read,
      status: ui.updateStatusLine
    };
  }

  public start() {
    this.jszm.run();
  }
}
Phase 3: The useZork Game Hook
Goal: Create a React Hook that bridges the gap between the synchronous/async engine and React's rendering lifecycle.

TODO List:
[ ] Create useZork.ts.

[ ] Define state variables: output (array of text lines), status (string), isWaitingForInput (boolean).

[ ] Implement the inputResolver pattern. Since the engine "pauses" waiting for input, we store the resolve function of the promise in a React ref.

Code Snippet: The Input Resolver Logic
TypeScript

// src/hooks/useZork.ts
import { useState, useRef, useEffect } from 'react';

export const useZork = (gameUrl: string) => {
  const [output, setOutput] = useState<string[]>([]);
  const [isReady, setIsReady] = useState(false);
  
  // This ref holds the 'resolve' function for the engine's promise
  const inputResolver = useRef<((input: string) => void) | null>(null);

  // The function passed to the engine's `read` requirement
  const handleEngineRead = (maxLen: number): Promise<string> => {
    return new Promise((resolve) => {
      // Store the resolve function so we can call it later from the UI
      inputResolver.current = resolve;
    });
  };

  // The function called by the React UI when user hits 'Enter'
  const sendCommand = (cmd: string) => {
    if (inputResolver.current) {
      // Append user command to log for visual continuity
      setOutput(prev => [...prev, `> ${cmd}`]);
      
      // Unlock the engine
      inputResolver.current(cmd);
      inputResolver.current = null;
    }
  };

  // ... loadGame logic to fetch binary and init EngineWrapper ...

  return { output, sendCommand, isReady };
};
Phase 4: Game Data & Manifest
Goal: Load the actual Zork game files securely and dynamically.

TODO List:
[ ] Locate ZORK1.DAT (or .z3), ZORK2.DAT, ZORK3.DAT.

[ ] Place files in public/games/.

[ ] Create GameSelector.tsx component to switch between the three game files.

Agent Instruction Snippet:
"Create an async function loadGameBinary(url: string) that uses fetch. It must return an ArrayBuffer. Ensure this buffer is passed directly to the JSZM constructor."

Phase 5: Retro UI Components
Goal: Simulate a 1980s CRT terminal.

TODO List:
[ ] Create <TerminalScreen />: Main container with CRT CSS effects.

[ ] Create <StatusLine />: Sticky header for game stats.

[ ] Create <InputLine />: Auto-focused input field.

[ ] Auto-Scroll: Implement a useEffect that scrolls the terminal to the bottom whenever output changes.

Code Snippet: Retro CSS (Styled Components or CSS Module)
CSS

/* src/components/Terminal.css */
.crt-container {
  background-color: #0c0c0c;
  color: #33ff33; /* Amber or Green phosphor */
  font-family: 'VT323', monospace; /* Import this Google Font */
  text-shadow: 0 0 5px #33ff33;
  height: 100vh;
  padding: 20px;
  overflow-y: auto;
}

.scanline {
  background: linear-gradient(
    to bottom,
    rgba(255,255,255,0),
    rgba(255,255,255,0) 50%,
    rgba(0,0,0,0.2) 50%,
    rgba(0,0,0,0.2)
  );
  background-size: 100% 4px;
  position: absolute;
  top: 0; left: 0; right: 0; bottom: 0;
  pointer-events: none;
}
Phase 6: Persistence (Save/Load)
Goal: Allow users to save their progress using LocalStorage.

TODO List:
[ ] Inspect JSZM documentation for getSerial() or save() methods (returns a byte array snapshot).

[ ] Implement saveGame(slot: string) in the Hook:

Pause Engine.

Get snapshot.

Convert to Base64.

Save to localStorage.setItem('zork1_save', data).

[ ] Implement restoreGame(slot: string):

Read string from LocalStorage.

Convert Base64 back to Uint8Array.

Feed to Engine restoration method.