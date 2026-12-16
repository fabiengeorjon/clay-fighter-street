# Clay Fighter — Chun-Li vs Blanka

A playable 3D stop-motion claymation fighting game built with TypeScript, Vite, and Three.js, featuring hand-sculpted plasticine Chun-Li and Blanka rigs in a miniature Chinese market street diorama.

## Features
- **Procedural Plasticine Clay Materials**: Hand-sculpted vertex displacement, thumbprint bump maps, matte clay roughness, and optional **24 FPS Clay** stop-motion pose quantization over a 60Hz combat simulation.
- **Miniature Chinese Market Diorama**: Sculpted cobblestone street, market stall, teahouse, swaying glowing red lanterns, rolling clay oranges, breakable stacked crates, and a dramatic cyan-blue Super Art lighting shift.
- **Complete Movesets & Clay VFX**:
  - **Chun-Li**: Palm Strike, High Snap Kick, Low Sweep, Flying Jump Kick, **Lightning Legs**, **Spinning Bird Kick**, **Kikoken**, and **SUPER: Hoyokusen**.
  - **Blanka**: Claw Swipe, Beast Smash, Amazon Slide, Jungle Pounce, **Rolling Attack (Blanka Ball)**, **Beast Leap**, **Electric Thunder**, and **SUPER: Ground Shave Cannon**.
- **Game Modes**: `1P vs CPU` (Easy / Normal / Hard), `2P VERSUS`, and `CPU DEMO`.
- **Arcade HUD & WebAudio SFX**: Live-rendered 3D clay portraits, ticked health bars with trailing damage, hexagonal timer, combo counters, 3-segment Super meters, and synthesized WebAudio foley.

## Quick Start
```bash
npm install
npm run dev      # Start local dev server (http://127.0.0.1:5173/)
npm run build    # Type-check and build production bundle
```

## Controls
- **1P (WASD)**: `A`/`D` Move (hold Back to block), `W` Jump, `S` Crouch, `F` Punch, `G` Kick (`S+G` Sweep, `Air+G` Flying Kick), `H` Special 1, `R` Special 2, `T` Special 3, `Y` **SUPER**
- **2P (Arrows)**: `←`/`→` Move, `↑` Jump, `↓` Crouch, `J` Punch, `K` Kick, `L` Special 1, `U` Special 2, `I` Special 3, `O` **SUPER**
- **Utility**: `Esc` Pause, `Tab` Move List, `M` Mute Audio
