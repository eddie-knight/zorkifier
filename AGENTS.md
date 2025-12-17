Act as a Senior React Developer. I need you to build a web-based interpreter for the Zork Trilogy.

Requirements:

Tech Stack: React, TypeScript, Vite.

Engine: Use the 'JSZM' (JavaScript Z-Machine) library. You will need to locate a compatible ES6 version of this script or an equivalent pure-JS Z-Machine interpreter.

Game Files: The games are MIT licensed. Create a loader to fetch 'zork1.z3', 'zork2.z3', and 'zork3.z3' from the public directory.

UI: Create a '<Terminal />' component that simulates a retro CRT monitor (green text, black background, scanlines).

Hook: Create a custom hook useZMachine that handles the binary file loading, manages the game loop, and bridges the input/output to React state.

Persistence: Implement Save/Load functionality using browser LocalStorage.
