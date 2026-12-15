# Logbuilder

This is version 2 of my really simple [logbuilder](https://gjermundmyrvang.github.io/log_builder/) page that lets you create simple constructions. The first version was created with plain html, css and javascript and I fed the whole project to claude and with one command + some instructions I got version 2 that you can check out [here](https://gjermundmyrvang.github.io/log_builder_v2/). Version two just makes it a lot more user friendly and the costlist and assembly guide is really great additions.

## How the model works

- A log runs along +X, -X, +Y, -Y, +Z or -Z from its start end. Y is up.
- A log attached to another touches one face of its parent and never starts inside it. By default that is the face it grows out of. You can pick any of the six faces instead, for example the end face of a beam with a log that stands up beside it.
- Position means different things depending on the joint. For a log standing on a face it places the log along the parent (0 and 1 are flush with the parent ends). For a log lying against a face it sets where the start end sits across that face (0 is flush with the edge it starts from). For an end to end joint it is not used.
- A log cannot grow into the face it is attached to.
- Lengths and parameter values can be numbers or formulas, like `inner_width / 2` or `length - 2 * 45`. Use `+ - * /` and parentheses, with a dot for decimals. A parameter can use other parameters, and loops are caught. Parameter names use letters, digits and `_` only, because `a-b` means a minus b.
- Every add, parameter edit, material change and undo is checked. Two logs may touch but never overlap, and nothing may go below the ground.

## Stack

- Vite, React and TypeScript
- Tailwind CSS v4 (no hand-written CSS apart from the theme tokens in `src/index.css`)
- three.js through React Three Fiber for the 3D view
- Zustand for state, saved in the browser so a refresh keeps your project
