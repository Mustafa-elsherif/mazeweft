import { test } from "node:test";
import assert from "node:assert/strict";
import { generate, validate } from "../web/world.js";
import { solve, methods } from "../web/search.js";
import { course } from "../web/course.js";
import { Replay } from "../web/replay.js";
const names = Object.keys(methods);
function check(b, method) {
  const r = solve(b, method);
  if (r.path) {
    assert.equal(r.path[0], b.start);
    assert.equal(r.path.at(-1), b.goal);
    assert.equal(new Set(r.path).size, r.path.length);
    for (const [k, i] of r.path.entries()) {
      assert.ok(b.cells[i]);
      if (k) {
        const prev = r.path[k - 1];
        assert.equal(
          Math.abs((i % b.w) - (prev % b.w)) +
            Math.abs(Math.floor(i / b.w) - Math.floor(prev / b.w)),
          1,
        );
      }
    }
    assert.equal(
      r.cost,
      r.path.slice(1).reduce((s, i) => s + b.cells[i], 0),
    );
  }
  const replay = new Replay(r, b.cells.length);
  let peak = r.initial.length;
  for (const { at, added } of r.events) {
    assert.equal(replay.state[at], 1);
    for (const i of added) assert.equal(replay.state[i], 0);
    replay.step();
    peak = Math.max(peak, replay.discovered - replay.position);
  }
  assert.ok(replay.done);
  assert.equal(peak, r.peak);
  assert.equal(replay.discovered, r.discovered);
  return r;
}
test("empty grid, boundaries, coincident endpoints and unreachable goals", () => {
  for (const name of names) {
    const open = generate(5, 7, 0, "open");
    assert.ok(check(open, name).path);
    assert.equal(check({ ...open, start: open.goal }, name).cost, 0);
    assert.equal(check(generate(9, 7, 0, "sealed"), name).path, null);
    assert.equal(
      check({ w: 2, h: 2, start: 1, goal: 2, cells: [0, 1, 1, 0] }, name).path,
      null,
    );
    assert.deepEqual(
      check({ w: 1, h: 3, start: 2, goal: 0, cells: [1, 6, 1] }, name).path,
      [2, 1, 0],
    );
  }
});
test("two extra steps avoid the penalty", () => {
  const board = { w: 3, h: 2, start: 0, goal: 2, cells: [1, 6, 1, 1, 1, 1] };
  for (const m of ["bfs", "bi"]) assert.equal(check(board, m).cost, 7);
  for (const m of ["astar", "dijkstra"]) assert.equal(check(board, m).cost, 4);
});
test("reject invalid scenarios and algorithm names", () => {
  const b = course[0];
  for (const v of [
    null,
    {},
    ...[
      { start: -1 },
      { goal: b.cells.length },
      { start: 6 },
      { cells: [] },
      { w: 999 },
      { cells: b.cells.map(() => -1) },
      { h: 1.1 },
      { cells: b.cells.map(() => true) },
    ].map((o) => ({ ...b, ...o })),
  ])
    assert.throws(() => validate(v));
  assert.throws(() => solve(b, "__proto__"));
  assert.throws(() => generate(4, 3, 0));
  assert.throws(() => generate(5, 3, -1));
});
test("seed and trace determinism, course layouts and large grid", () => {
  const b = generate(101, 101, 42);
  assert.deepEqual(b, generate(101, 101, 42));
  assert.notDeepEqual(b, generate(101, 101, 43));
  for (const board of [...course, b]) {
    for (const name of names) {
      const r = check(board, name);
      assert.ok(r.path);
      assert.deepEqual(r.events, solve(board, name).events);
    }
  }
});
// Independent relaxation oracle, checking adjacency by coordinates.
function oracle(b, weighted) {
  const d = b.cells.map(() => Infinity);
  d[b.start] = 0;
  for (let pass = 0; pass < d.length; pass++) {
    let updated = false;
    for (let i = 0; i < d.length; i++) {
      if (!b.cells[i]) continue;
      const x = i % b.w,
        y = Math.floor(i / b.w);
      for (const [a, c] of [
        [x, y - 1],
        [x - 1, y],
        [x, y + 1],
        [x + 1, y],
      ]) {
        if (a < 0 || c < 0 || c >= b.h || a >= b.w) continue;
        const v = d[c * b.w + a] + (weighted ? b.cells[i] : 1);
        if (v < d[i]) {
          d[i] = v;
          updated = true;
        }
      }
    }
    if (!updated) break;
  }
  return Number.isFinite(d[b.goal]) ? d[b.goal] : null;
}
test("200 seeded worlds agree with independent relaxation", () => {
  for (let i = 1; i <= 200; i++) {
    const b = generate(11, 9, i, i % 2 ? "dense" : "weighted");
    const cost = oracle(b, true),
      moves = oracle(b, false);
    for (const name of names) {
      const result = check(b, name);
      assert.equal(!!result.path, cost !== null);
      if (["astar", "dijkstra"].includes(name)) assert.equal(result.cost, cost);
      if (["bfs", "bi"].includes(name)) assert.equal(result.moves, moves);
    }
  }
});
