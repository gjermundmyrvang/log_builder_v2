# Logbuilder

Design a timber structure from logs, then get a cut list with cost and a step-by-step assembly guide.

## Run it

```bash
npm install
npm run dev      # local dev server
npm test         # unit tests for geometry, overlap rules and packing
npm run build    # production build in dist/
```

## Deploy on GitHub Pages

1. Push this folder to the `main` branch of your repo.
2. In the repo, open Settings, then Pages, and set Source to GitHub Actions.
3. Every push to `main` runs the tests, builds, and publishes. The build uses relative paths, so it works under any repo name.

## Stack

- Vite, React and TypeScript
- Tailwind CSS v4 (no hand-written CSS apart from the theme tokens in `src/index.css`)
- three.js through React Three Fiber for the 3D view
- Zustand for state, saved in the browser so a refresh keeps your project

## How the model works

- A log runs along +X, -X, +Y, -Y, +Z or -Z from its start end. Y is up.
- A log attached to another sits on the parent surface. It never starts inside it. Position 0 and 1 are flush with the parent ends.
- A log in line with its parent can only join end to end.
- Every add, parameter edit, material change and undo is checked. Two logs may touch but never overlap, and nothing may go below the ground.

## Where things live

```
src/lib/         pure logic, no React: geometry, packing, costing, steps, isometric drawing
src/store/       Zustand store, validation hook, hash routing
src/components/  build/, scene/, cutlist/, assembly/, ui/
src/tests/       Vitest tests
```

Change the currency in `src/lib/format.ts` and the board lengths in `src/lib/costing.ts`.
