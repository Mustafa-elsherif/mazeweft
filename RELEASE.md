# Mazeweft 1.0.0 · Weighted pathfinding lab

Edit and share seeded maps, replay six classical searches, and compare path length, cost, expansions, discoveries, frontier size and compute time. Includes the original six CET251 layouts. A* and Dijkstra matched independent minimum-cost checks on 200 seeded worlds.

The browser version replaces the Python desktop workflow. A move counts an edge and entering a trap costs six. Imports are local JSON, up to 64 KiB and 101 × 101 cells. Large maps can be hard to edit on small screens. Timing depends on the device.

Verify the site ZIP against SHA256SUMS, extract and serve it over HTTP, for example with `python -m http.server 4173 --bind 127.0.0.1`. Open http://127.0.0.1:4173/ in a modern browser. No Python packages or API keys required.
