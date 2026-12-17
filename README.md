# Pulse Maze — presentation website

Independent presentation site for **Pulse Maze** (*Escape. Adapt. Survive.*), designed and developed by
Parth J. Nadiyapara. AI-assisted development using coding assistants.

This repository contains only the website: no game source code, training code, models, builds or internal documents.

## Status
Phase B — single scroll experience. Local preview only; not published.

## Use
- Main page: scroll to present. Nothing advances automatically. Keys: `J` / `K` next / previous section, `F` fullscreen.
- Presenter view: open `#/presenter` in a second window. It shows notes, timing and a section list, and follows the
  main page. Clicking a section scrolls the main page there.
- Reduced Motion is respected; without WebGL a static maze drawing replaces the 3D layer.

## Develop
```
npm install
npm run dev        # http://localhost:5173
npm run build      # static build in dist/ (no source maps)
npx vite preview --port 4317
node tools/tour.mjs <outDir> 1440 900 40       # scroll-through screenshots, console errors, overflow
node tools/spot.mjs <outDir> 390 844 title enemies end:1
```

`tools/process-media.mjs` converts the developer's Unity captures into the web images in `public/media`.

## Assets and licences
- Fonts (bundled locally via Fontsource, SIL Open Font License 1.1): Archivo, Inter Tight, JetBrains Mono.
- Game images in `public/media`: captures and studio renders made by the developer from the Pulse Maze Unity project
  (presentation camera; characters and HUD hidden where labelled). Interface captures are unedited.
- The 3D maze, runner, Hunter cone and training arenas are illustrative graphics built for this site, not game footage.
