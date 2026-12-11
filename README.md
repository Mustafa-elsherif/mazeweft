<img src="docs/visuals/logo.svg" width="290" alt="Mazeweft">

# Mazeweft

[Open the pathfinding laboratory](https://mustafa-elsherif.github.io/mazeweft/) · [Version 1.0.0](https://github.com/Mustafa-elsherif/mazeweft/releases/tag/v1.0.0)

**See the cost of a shortcut.** Edit a maze, replay a real search one expansion at a time and compare six algorithms on the same terrain. Built for students and instructors exploring how path length differs from traversal cost.

![Mazeweft showing the A* path and remaining frontier on a seeded maze](assets/1440.png)

[Phone layout](assets/390.png) · [Search engine](web/search.js) · [Reproducible benchmarks](scripts/benchmark.js)

## A first experiment

1. Generate an open field. Place Start and Goal two cells apart in the same row, with room to detour. Put a striped trap between them.
2. Select **Compare all six**. Breadth-first search crosses the trap in two moves at cost 7. Dijkstra and A* take four moves at cost 4.
3. Choose a row to display its path. Reset and step through the expansion order, or play at a chosen speed. A diamond marks a waiting cell, a blue tile an expansion and the coral line the final path. The comparison remains available until the map changes.
4. Drag to draw or erase. For keyboard editing, focus the board and use arrows and Space. Export JSON to share the exact layout, including edits. Seed, scenario and dimensions reproduce generated maps. Course presets have fixed layouts.

![Two moves through the trap cost seven. Four steps on ordinary floor cost four.](docs/visuals/shortcut.svg)

<img src="docs/visuals/workflow.svg" width="480" alt="Edit a board, run six searches, select and step through a result, then export the grid.">

## What the searches guarantee

One move goes north, south, east or west. Entering a floor costs 1 and entering a trap costs 6. The initial cell is free. All six searches are complete on these bounded grids. Unreachable goals produce no path, while coincident endpoints give zero moves and cost.

| Search | Next expansion | Guarantee |
|---|---|---|
| A* | Lowest cost so far plus Manhattan distance | Minimum cost |
| Dijkstra | Lowest cost so far | Minimum cost |
| Breadth-first | Oldest queued cell | Fewest moves |
| Bidirectional BFS | Alternating layers from both endpoints until contact | Fewest moves |
| Depth-first | Most recently stacked cell | Reachability |
| Greedy best-first | Lowest Manhattan estimate | Reachability |

The goal distance changes by at most one per move, and every step costs at least one. Manhattan distance is therefore consistent and admissible. The cost searches relax better paths in a binary heap and skip stale entries. Ties in A* favor lower remaining distance, then insertion order. Equal-cost paths may differ in length. Bidirectional BFS uses the symmetric connectivity of the grid and ignores costs. It stops on the first crossing in the current layer, when all earlier layers have already been checked.

For *V* cells on a four-neighbor grid, there are at most *4V* directed edges. Queue and stack traversals run in O(V) time. Binary heap searches take O(V log V) time in the worst case. The board, predecessors and recorded events require O(V) space because each expansion can add at most four neighbors.

## Why playback speed cannot change the result

<img src="docs/visuals/architecture.svg" width="480" alt="A bounded grid feeds the search engine. It returns metrics and an expansion trace for the Canvas replay clock.">

The pure JavaScript engine records one event per expansion, including any newly discovered cells. Replay uses a typed array and a frame clock. A cell enters the frontier only once, even if its tentative cost improves. Peak frontier tracks unique waiting cells, a workload indicator rather than process memory. The path is reconstructed from predecessors. Animation, DOM updates and canvas rendering are outside the timer. A reset or edit cancels the next frame. Reduced motion starts at instant speed.

## Benchmark

Run `node scripts/benchmark.js`. The set contains the six migrated maps and seeds 1–10 for each of open, dense, weighted and sealed 41×25 grids plus woven 101×101 grids. Three warmups precede each method. All six reached **36/56 goals (64.3%)**. The set intentionally includes disconnected maps. Agreement on reachability is expected. The first two means use successful paths only. Remaining means cover all 56 searches and include validation and trace recording. Windows, Node 26.13.1, one run. Submillisecond timing varies with hardware, runtime and timer resolution.

| Algorithm | Moves | Cost | Expanded | Discovered | Peak | ms |
|---|---:|---:|---:|---:|---:|---:|
| A* | 106.50 | 125.39 | 1130.41 | 1163.38 | 68.34 | 0.62 |
| Breadth-first | 101.44 | 154.36 | 1583.80 | 1584.36 | 28.41 | 0.49 |
| Dijkstra | 106.22 | 125.39 | 1579.41 | 1581.50 | 32.55 | 0.44 |
| Greedy | 124.78 | 191.03 | 321.73 | 359.59 | 54.27 | 0.10 |
| Depth-first | 832.17 | 1226.89 | 1150.39 | 1349.96 | 297.41 | 0.52 |
| Bidirectional BFS | 101.44 | 154.50 | 1049.80 | 1080.75 | 34.73 | 0.41 |

Greedy often expands fewer cells because it follows the estimated direction directly. The resulting route can be costly. A* expands fewer cells on average than Dijkstra here while retaining minimum cost. Regression tests also compare reachability, moves and cost against an independent relaxation solver on 200 seeded small worlds.

## Formats and limits

Import a JSON object with integer dimensions `w`, `h` between 1 and 101, zero-based row-major indices `start` and `goal`, and exactly `w*h` integers in `cells`. Zero means wall, 1 means floor and 6 means trap. Endpoints must be traversable. For example, save this as a JSON file and import it to reproduce the first experiment.

```json
{"w":3,"h":2,"start":0,"goal":2,"cells":[1,6,1,1,1,1]}
```

The 64 KiB input cap bounds parsing work. Files stay in the browser. Export saves terrain and endpoints only. Search is synchronous on bounded grids. Very large grids make individual tiles difficult to target on phones. Use smaller presets or keyboard controls. Canvas and its text readouts do not provide a full nonvisual spatial representation.

## Course origins

This project builds on the CET251 maze solver at El Sewedy University of Technology. Historical contributors include Mustafa ElSherif, youssefpro911 and anwr-1. [Original revision](https://github.com/Mustafa-elsherif/mazeweft/tree/a570404c6904c32ecbb2147139d80971c227f7aa) · [Migrated course layouts](web/course.js).

The original BFS, DFS and Manhattan A* exercises, three difficulty levels, three training layouts and five-point trap penalty inform this lab. The course demo counted the starting cell and applied trap penalties after pathfinding. This version counts edges and includes penalties directly in weighted search. The old decision tree approximated a deterministic trap proximity rule using neighboring cell features, scaling before a cell-level split. With known terrain, exact cost is available directly. No learned model or GPU is required.

## Run and verify

Use Node.js 22.13+ or 24 LTS with npm. The application has no runtime packages.

```sh
npm ci --ignore-scripts
npm run check
npm test
npm run build
npm run serve
```

Visit http://127.0.0.1:4173/ in a current browser. To test the production build, run `npm run browser` in another terminal. Windows uses installed Edge. On Linux or macOS install Chromium first with `npx playwright install --with-deps chromium`. Set `APP_URL` to exercise a hosted copy. The Playwright suite includes axe checks and widths of 360, 390, 768, 1024 and 1440 pixels.

Actions checks each push and pull request. A successful check on main publishes only `dist/` to GitHub Pages. Select GitHub Actions as the Pages source for a fork. All asset paths are relative. A static host can serve the same directory over HTTP. The host receives ordinary asset requests and can log connection metadata.

## License and maintenance

[MIT](LICENSE) · Maintained by [Mustafa ElSherif](https://github.com/Mustafa-elsherif).
