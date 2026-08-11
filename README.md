# DSA Visualizer

An interactive, debugger-style visualizer for core data structures and algorithms — built with plain HTML, CSS, and JavaScript. No frameworks, no build step, no dependencies.

**Live demo:** https://mohit212004.github.io/dsa---visualizer/

![DSA Visualizer](https://img.shields.io/badge/status-active-brightgreen) ![No frameworks](https://img.shields.io/badge/frameworks-none-blue) ![License](https://img.shields.io/badge/license-MIT-lightgrey)

## Why this project

Most DSA visualizers are just an array of animated bars. This one is built like a code editor with a live debugger attached: pick a topic from the sidebar and watch the **exact pseudocode line highlight** in sync with the animation — with a real call-stack panel for recursive algorithms. It's built to double as a quick interview-prep reference, with every topic's time/space complexity shown up front and a built-in complexity cheat-sheet.

## Features

- **17 topics** across sorting, searching, data structures, trees, graphs, and recursion
- **Step-through controls** — play/pause, step forward/back, restart, and a speed slider, so you control the pace instead of watching a fixed animation
- **Pseudocode panel** with the active line highlighted as each step executes
- **Live call-stack panel** for the recursion visualizer
- **Auto-generated complexity cheat-sheet**, built from the same data that drives the app
- Fully responsive, dark "IDE" themed UI

## Topics covered

| Category        | Topics                                                                                                                                    |
| --------------- | ----------------------------------------------------------------------------------------------------------------------------------------- |
| Sorting         | Bubble, Selection, Insertion, Merge, Quick, Heap Sort                                                                                     |
| Searching       | Linear Search, Binary Search                                                                                                              |
| Data Structures | Array (access, update, insert/delete at index, search, traverse), Stack, Queue, Linked List (insert head/tail/at index, delete, traverse) |
| Trees           | Binary Search Tree (insert, search, inorder/preorder/postorder)                                                                           |
| Graphs          | BFS and DFS on a sample graph, with live frontier/call-order display                                                                      |
| Recursion       | Fibonacci recursion tree with a live call stack                                                                                           |
| Reference       | Auto-generated Big-O cheat-sheet for every topic above                                                                                    |

## Tech stack

Vanilla HTML, CSS, and JavaScript. Rendering is done with plain DOM elements and inline SVG (for trees and graphs) — no canvas libraries, no charting libraries, no frameworks.

## Project structure

```
dsa-visualizer/
├── index.html          # markup + welcome screen
├── css/
│   └── styles.css      # all styling (design tokens via CSS variables)
├── js/
│   └── script.js       # rendering engine, algorithms, and app wiring
└── README.md
```

## Running locally

Just open `index.html` in any modern browser. To serve it locally instead:

```bash
python3 -m http.server 8000
# visit http://localhost:8000
```

## Deployment

1. Push this project to a GitHub repository.
2. Go to **Settings → Pages**.
3. Set the source branch to `main` and the folder to `/ (root)`.
4. Your site will be live at `https://mohit212004.github.io/dsa---visualizer/.

## How it Works

- **Step-array architecture** — instead of animating live, each algorithm run pre-computes an ordered list of "steps" (array state + which pseudocode line is active + a human-readable message). A single shared `Player` class then drives playback (play/pause/step/reset/speed) over that list, so every topic — sorting, a stack push, a graph traversal — reuses the exact same playback engine.
- **Recursion visualized as a real call stack** — the Fibonacci visualizer builds an actual tree of call/return events by instrumenting the recursive function itself, then lays out node positions after the fact so the tree renders cleanly.
- **No aliasing bugs** — each step snapshot is a genuine copy of the state at that point in time (not a shared reference), so scrubbing backward through the animation always shows the correct historical state.

## License

MIT — feel free to fork this for your own resume/portfolio.
