# Logbuilder

This is version 2 of my really simple [logbuilder](https://gjermundmyrvang.github.io/log_builder/) page that lets you create simple constructions. The first version was created with plain html, css and javascript and I fed the whole project to claude and with one command + some instructions I got version 2 that you can check out [here](https://gjermundmyrvang.github.io/log_builder_v2/). Version two just makes it a lot more user friendly and the costlist and assembly guide is really great additions.

## How the model works

- A log runs along +X, -X, +Y, -Y, +Z or -Z from its start end. Y is up.
- A log attached to another sits on the parent surface. It never starts inside it. Position 0 and 1 are flush with the parent ends.
- A log in line with its parent can only join end to end.
- Every add, parameter edit, material change and undo is checked. Two logs may touch but never overlap, and nothing may go below the ground.

## Stack

- Vite, React and TypeScript
- Tailwind CSS v4 (no hand-written CSS apart from the theme tokens in `src/index.css`)
- three.js through React Three Fiber for the 3D view
- Zustand for state, saved in the browser so a refresh keeps your project
