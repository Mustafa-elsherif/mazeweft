export function validate(value) {
  const { w, h, start, goal, cells } = value ?? {};
  if (
    ![w, h].every((n) => Number.isInteger(n) && n > 0 && n <= 101) ||
    !Array.isArray(cells) ||
    cells.length !== w * h ||
    !Array.from(cells).every((c) => [0, 1, 6].includes(c)) ||
    ![start, goal].every(
      (n) => Number.isInteger(n) && n >= 0 && n < w * h && cells[n] !== 0,
    )
  ) {
    throw new Error(
      "Use a grid up to 101 × 101 with valid endpoints and costs 0, 1 or 6.",
    );
  }
  return { w, h, start, goal, cells: cells.slice() };
}
export function neighbors(i, w, h, step = 1) {
  const x = i % w,
    y = Math.floor(i / w),
    out = [];
  if (x + step < w) out.push(i + step);
  if (y + step < h) out.push(i + w * step);
  if (x >= step) out.push(i - step);
  if (y >= step) out.push(i - w * step);
  return out;
}
export function generate(w, h, seed, kind = "weave") {
  if (
    ![w, h].every((n) => Number.isInteger(n) && n >= 3 && n <= 101 && n % 2) ||
    !Number.isInteger(seed) ||
    seed < 0 ||
    seed > 4294967295 ||
    !["weave", "dense", "open", "weighted", "sealed"].includes(kind)
  )
    throw new Error(
      "Use odd sizes between 3 and 101 and an unsigned 32-bit seed.",
    );
  function rand() {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 4294967296;
  }
  const goal = w * h - 1,
    cells = Array(w * h).fill(1);
  if (kind === "weave") {
    cells.fill(0);
    cells[0] = 1;
    const stack = [0];
    while (stack.length) {
      const i = stack.at(-1);
      const choices = neighbors(i, w, h, 2).filter((j) => !cells[j]);
      if (!choices.length) {
        stack.pop();
        continue;
      }
      const next = choices[Math.floor(rand() * choices.length)];
      cells[next] = cells[(next + i) / 2] = 1;
      stack.push(next);
    }
    for (let i = 1; i < goal; i++) {
      if (
        !cells[i] &&
        neighbors(i, w, h).filter((j) => cells[j]).length === 2 &&
        rand() < 0.14
      )
        cells[i] = 1;
      if (cells[i] && rand() < 0.075) cells[i] = 6;
    }
  }
  if (kind === "dense" || kind === "weighted") {
    for (let i = 1; i < goal; i++)
      cells[i] =
        rand() < (kind === "dense" ? 0.36 : 0.17)
          ? 0
          : kind === "weighted" && rand() < 0.34
            ? 6
            : 1;
  }
  if (kind === "sealed") for (const i of neighbors(goal, w, h)) cells[i] = 0;
  return { w, h, start: 0, goal, cells };
}
