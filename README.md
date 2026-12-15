# GATEBREAKER 3D

The actual 3D bridge squad shooter from mobile game ads — zero base-building, zero ads, 100% arcade action on Desktop & Mobile.

## Features
- **3 Difficulty Tiers**: Arcade (`1×`), Veteran (`1.5×`, mortar danger zones, double-red panic gates, armored knights, 25s vehicle fuel, 2-phase sweeping-laser bosses), and Nightmare (`2×`, sliding & glass-cannon trade-off gates, lateral sawblades, fast chargers, knight-guarded greed barrels).
- **Real 3D CC0 `.glb` Assets**: Rigged animated soldiers & giant shield bosses, vehicles, blasters, pine trees, and desert canyon props powered by Three.js + GPU Instancing.
- **Auto-Detected Mobile & Desktop Editions**: Phones automatically load the portrait-tuned `mobile.html` edition with thumb-safe relative drag controls and a dedicated Overdrive tap button.

## Local Development
```bash
npm install
npx esbuild src/game.js --bundle --format=iife --minify --outfile=game.bundle.js
node serve.js
```

## Asset Credits
3D `.glb` models from [Kenney.nl](https://kenney.nl) released under **CC0 1.0 Public Domain**.
