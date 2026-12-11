import { course } from "./course.js";
import { generate, validate } from "./world.js";
import { methods, solve } from "./search.js";
import { Replay } from "./replay.js";
import { draw } from "./render.js";
const el = (id) => document.getElementById(id);
const canvas = el("grid"),
  algorithm = el("algorithm"),
  kind = el("kind"),
  speed = el("speed");
let board,
  replay = null,
  tool = "0",
  cursor = 0,
  dragging = false,
  running = false,
  frame,
  last,
  credit;
function message(id, text) {
  el(id).textContent = text;
}
for (const [id, [name]] of Object.entries(methods))
  algorithm.add(new Option(name, id));
["Easy", "Medium", "Hard", "Trap map A", "Trap map B", "Trap map C"].forEach(
  (name, i) => kind.add(new Option("CET251 · " + name, String(i))),
);
if (matchMedia("(prefers-reduced-motion: reduce)").matches) speed.value = "0";
function redraw() {
  draw(canvas, board, replay, canvas.matches(":focus-visible") ? cursor : null);
}
function locationInfo() {
  const b = board,
    c = b.cells[cursor];
  message(
    "cursor",
    "Row " +
      (Math.floor(cursor / b.w) + 1) +
      " · Col " +
      ((cursor % b.w) + 1) +
      " · " +
      (cursor === b.start ? "Start " : "") +
      (cursor === b.goal ? "Goal " : "") +
      (c === 0 ? "Wall" : c === 6 ? "Trap" : "Floor"),
  );
}
function duration(ms) {
  return ms < 0.01 ? "<0.01" : ms.toFixed(2);
}
function refresh() {
  redraw();
  const done = replay?.done,
    r = replay?.result;
  message("play", running ? "Pause" : done ? "Replay" : "Play");
  el("step").disabled = !!done;
  const label = done
    ? r.path
      ? "Path found"
      : "Unreachable"
    : running
      ? "Searching"
      : replay
        ? "Paused"
        : "Ready";
  if (el("status").textContent !== label) message("status", label);
  message("expanded", replay?.position ?? 0);
  message("discovered", replay?.discovered ?? 0);
  message("frontier", replay ? replay.discovered - replay.position : 0);
  message("moves", done ? (r.moves ?? "—") : "—");
  message("cost", done ? (r.cost ?? "—") : "—");
  message("ms", done ? duration(r.ms) + " ms" : "—");
  el("progress").max = r?.expanded ?? 1;
  el("progress").value = replay?.position ?? 0;
}
function pause() {
  cancelAnimationFrame(frame);
  running = false;
}
function reset() {
  pause();
  replay = null;
  refresh();
}
function show(result) {
  pause();
  replay = new Replay(result, board.cells.length);
  replay.step(Infinity);
  refresh();
}
function init() {
  return new Replay(solve(board, algorithm.value), board.cells.length);
}
function tick(now) {
  if (!running) return;
  const rate = Number(speed.value);
  credit += (Math.min(now - last, 120) * rate) / 1000;
  last = now;
  const count = rate === 0 ? Infinity : Math.floor(credit);
  if (count) {
    replay.step(count);
    credit = rate ? credit - count : 0;
    if (replay.done) pause();
    refresh();
  }
  if (running) frame = requestAnimationFrame(tick);
}
el("play").onclick = () => {
  if (running) {
    pause();
    refresh();
    return;
  }
  if (!replay || replay.done) replay = init();
  running = true;
  last = performance.now();
  credit = 0;
  refresh();
  frame = requestAnimationFrame(tick);
};
el("step").onclick = () => {
  pause();
  replay ??= init();
  replay.step();
  refresh();
};
el("reset").onclick = reset;
algorithm.onchange = () => {
  message("explain", methods[algorithm.value][1]);
  reset();
};
function changed() {
  el("results").hidden = true;
  document.querySelector("tbody").replaceChildren();
  message("error", "");
  reset();
  locationInfo();
}
function setBoard(next, label) {
  board = validate(next);
  cursor = board.start;
  message("origin", board.w + " × " + board.h + " / " + label);
  changed();
}
kind.onchange = () => {
  el("size").disabled = el("seed").disabled = Number.isInteger(
    Number(kind.value),
  );
};
function generateBoard() {
  const [w, h] = el("size").value.split(" × ").map(Number);
  const seed = Number(el("seed").value);
  const preset = course[Number(kind.value)];
  setBoard(
    preset || generate(w, h, seed, kind.value),
    preset ? kind.selectedOptions[0].text : kind.value + " / seed " + seed,
  );
}
el("scenario").onsubmit = (e) => {
  e.preventDefault();
  generateBoard();
};
for (const button of document.querySelectorAll("[data-tool]"))
  button.onclick = () => {
    tool = button.dataset.tool;
    for (const b of document.querySelectorAll("[data-tool]"))
      b.setAttribute("aria-pressed", String(b === button));
  };
function apply() {
  if (tool === "start" || tool === "goal") {
    if (!board.cells[cursor]) {
      message("error", "Place endpoints on open terrain.");
      return;
    }
    board[tool] = cursor;
  } else {
    if (tool === "0" && (cursor === board.start || cursor === board.goal)) {
      message("error", "Move the endpoint before drawing a wall here.");
      return;
    }
    board.cells[cursor] = Number(tool);
  }
  message("origin", board.w + " × " + board.h + " / edited");
  changed();
}
function pointer(e) {
  const box = canvas.getBoundingClientRect();
  const x = Math.floor(((e.clientX - box.left) * board.w) / box.width),
    y = Math.floor(((e.clientY - box.top) * board.h) / box.height);
  if (x < 0 || y < 0 || x >= board.w || y >= board.h) return;
  const i = y * board.w + x;
  if (e.type === "pointermove" && i === cursor) return;
  if (e.type === "pointermove" && ["0", "1", "6"].includes(tool)) {
    const fromX = cursor % board.w,
      fromY = Math.floor(cursor / board.w);
    const steps = Math.max(Math.abs(x - fromX), Math.abs(y - fromY));
    for (let n = 1; n <= steps; n++) {
      const at =
        Math.round(fromX + ((x - fromX) * n) / steps) +
        board.w * Math.round(fromY + ((y - fromY) * n) / steps);
      if (tool !== "0" || !(at === board.start || at === board.goal))
        board.cells[at] = Number(tool);
    }
    cursor = i;
    message("origin", board.w + " × " + board.h + " / edited");
    changed();
    return;
  }
  cursor = i;
  apply();
}
canvas.onpointerdown = (e) => {
  if (!e.isPrimary || e.button !== 0) return;
  dragging = true;
  canvas.setPointerCapture(e.pointerId);
  pointer(e);
};
canvas.onpointermove = (e) => {
  if (dragging && e.isPrimary) pointer(e);
};
canvas.onlostpointercapture = () => {
  dragging = false;
};
canvas.onfocus = canvas.onblur = redraw;
canvas.onkeydown = (e) => {
  const { w, h } = board;
  const dirs = {
    ArrowLeft: cursor % w ? -1 : 0,
    ArrowRight: cursor % w < w - 1 ? 1 : 0,
    ArrowUp: cursor >= w ? -w : 0,
    ArrowDown: cursor < w * (h - 1) ? w : 0,
  };
  if (e.key === " ") {
    e.preventDefault();
    apply();
  } else if (Object.hasOwn(dirs, e.key)) {
    e.preventDefault();
    cursor += dirs[e.key];
    redraw();
    locationInfo();
  }
};
el("compare").onclick = () => {
  pause();
  refresh();
  const tbody = document.querySelector("tbody");
  tbody.replaceChildren();
  for (const [key, [name]] of Object.entries(methods)) {
    const r = solve(board, key);
    const row = tbody.insertRow();
    const button = document.createElement("button");
    button.textContent = name;
    button.onclick = () => {
      algorithm.value = key;
      algorithm.onchange();
      show(r);
      canvas.scrollIntoView({ block: "center" });
    };
    row.insertCell().append(button);
    for (const [i, v] of [
      r.moves ?? "No path",
      r.cost ?? "—",
      r.expanded,
      r.discovered,
      r.peak,
      duration(r.ms),
    ].entries()) {
      const cell = row.insertCell();
      cell.textContent = v;
      cell.dataset.label = document.querySelectorAll("th")[i + 1].textContent;
    }
  }
  el("results").hidden = false;
  el("results").scrollIntoView({ block: "nearest" });
};
el("export").onclick = () => {
  const a = document.createElement("a");
  a.href = URL.createObjectURL(
    new Blob([JSON.stringify(board)], { type: "application/json" }),
  );
  a.download = "mazeweft.json";
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
};
el("import").onclick = () => el("file").click();
el("file").onchange = async (e) => {
  const file = e.target.files[0];
  if (!file) return;
  try {
    if (file.size > 65536) throw Error();
    setBoard(JSON.parse(await file.text()), "imported");
  } catch {
    message(
      "error",
      "Invalid map. Choose a Mazeweft JSON file up to 64 KiB with open endpoints.",
    );
  } finally {
    e.target.value = "";
  }
};
window.onresize = redraw;
if (matchMedia("(max-width: 540px)").matches) el("size").selectedIndex = 0;
generateBoard();
algorithm.onchange();
show(solve(board, algorithm.value));
