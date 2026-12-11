import { neighbors, validate } from "./world.js";
export const methods = {
  astar: [
    "A*",
    "Minimizes cost. Manhattan distance estimates remaining moves. Equal priorities favor cells closer to the goal.",
  ],
  bfs: [
    "Breadth-first",
    "Finds the fewest moves by visiting one layer at a time. Ignores terrain cost.",
  ],
  dijkstra: [
    "Dijkstra",
    "Minimizes cost by expanding the cheapest known distance first.",
  ],
  greedy: [
    "Greedy best-first",
    "Chooses the smallest Manhattan estimate. Can miss both the cheapest and the shortest path.",
  ],
  dfs: [
    "Depth-first",
    "Explores a stack of discovered cells. Neither length nor cost is guaranteed.",
  ],
  bi: [
    "Bidirectional BFS",
    "Alternates complete layers from both ends. Finds the fewest moves on this undirected grid, ignoring cost.",
  ],
};
function before(a, b) {
  return (
    a.key < b.key ||
    (a.key === b.key && (a.tie < b.tie || (a.tie === b.tie && a.seq < b.seq)))
  );
}
class Heap {
  items = [];
  push(entry) {
    const a = this.items;
    let i = a.length;
    while (i > 0) {
      const p = (i - 1) >> 1;
      if (!before(entry, a[p])) break;
      a[i] = a[p];
      i = p;
    }
    a[i] = entry;
  }
  pop() {
    const a = this.items,
      first = a[0],
      last = a.pop();
    if (a.length) {
      let i = 0;
      while (2 * i + 1 < a.length) {
        let j = 2 * i + 1;
        if (j + 1 < a.length && before(a[j + 1], a[j])) j++;
        if (!before(a[j], last)) break;
        a[i] = a[j];
        i = j;
      }
      a[i] = last;
    }
    return first;
  }
}
function chain(parent, i) {
  const path = [];
  while (i !== -1) {
    path.push(i);
    i = parent[i];
  }
  return path;
}
// Each event removes one live frontier cell, then adds only first discoveries.
export function solve(board, method) {
  const t = performance.now();
  const { w, h, cells, start, goal } = validate(board);
  if (!Object.hasOwn(methods, method)) throw new Error("Unknown algorithm");
  const parent = new Int32Array(cells.length).fill(-1);
  const events = [],
    initial = method === "bi" && goal !== start ? [start, goal] : [start];
  let peak = initial.length,
    discovered = peak;
  function record(at, added) {
    events.push({ at, added });
    discovered += added.length;
    peak = Math.max(peak, discovered - events.length);
  }
  function finish(path) {
    const cost = path ? path.slice(1).reduce((s, i) => s + cells[i], 0) : null;
    return {
      initial,
      events,
      path,
      cost,
      moves: path ? path.length - 1 : null,
      expanded: events.length,
      discovered,
      peak,
      ms: performance.now() - t,
    };
  }
  if (start === goal) {
    record(start, []);
    return finish([start]);
  }
  if (method === "bi") {
    const side = new Uint8Array(cells.length);
    side[start] = 1;
    side[goal] = 2;
    const fronts = [[start], [goal]];
    let turn = 0;
    while (fronts[0].length && fronts[1].length) {
      const layer = fronts[turn];
      fronts[turn] = [];
      for (const at of layer) {
        const added = [];
        for (const j of neighbors(at, w, h)) {
          if (!cells[j] || side[j] === side[at]) continue;
          if (side[j]) {
            record(at, added);
            const left = turn ? j : at,
              right = turn ? at : j;
            return finish(
              chain(parent, left).reverse().concat(chain(parent, right)),
            );
          }
          parent[j] = at;
          side[j] = side[at];
          added.push(j);
          fronts[turn].push(j);
        }
        record(at, added);
      }
      turn = 1 - turn;
    }
    return finish(null);
  }
  const distance = new Float64Array(cells.length).fill(Infinity);
  const closed = new Uint8Array(cells.length);
  const queue = [],
    heap = new Heap();
  let head = 0,
    seq = 0;
  const weighted = method === "astar" || method === "dijkstra";
  function put(i, d) {
    distance[i] = d;
    if (method === "dfs" || method === "bfs") {
      queue.push(i);
      return;
    }
    const estimate =
      Math.abs((i % w) - (goal % w)) +
      Math.abs(Math.floor(i / w) - Math.floor(goal / w));
    const key =
      method === "dijkstra" ? d : method === "astar" ? d + estimate : estimate;
    heap.push({ i, key, tie: method === "astar" ? estimate : 0, seq: seq++ });
  }
  put(start, 0);
  while (queue.length > head || heap.items.length) {
    const at =
      method === "dfs"
        ? queue.pop()
        : method === "bfs"
          ? queue[head++]
          : heap.pop().i;
    if (closed[at]) continue;
    closed[at] = 1;
    const added = [];
    if (at === goal) {
      record(at, added);
      return finish(chain(parent, at).reverse());
    }
    for (const j of neighbors(at, w, h)) {
      if (!cells[j] || closed[j]) continue;
      const d = distance[at] + cells[j];
      if (distance[j] === Infinity) added.push(j);
      else if (!weighted || d >= distance[j]) continue;
      parent[j] = at;
      put(j, d);
    }
    record(at, added);
  }
  return finish(null);
}
