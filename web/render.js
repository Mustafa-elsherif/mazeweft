export function draw(canvas, b, replay, cursor) {
  const { w, h, cells, start, goal } = b;
  const field = canvas.parentElement;
  const width =
    field.clientWidth - 2 * parseFloat(getComputedStyle(field).paddingLeft);
  const scale = Math.min(width / w, Math.max(350, innerHeight * 0.62) / h, 76);
  const unit = Math.max(1, Math.floor(scale * devicePixelRatio));
  canvas.width = unit * w;
  canvas.height = unit * h;
  canvas.style.width = scale * w + "px";
  canvas.style.height = scale * h + "px";
  const ctx = canvas.getContext("2d");
  ctx.scale(unit, unit);
  function rect(x, y, size, color) {
    ctx.fillStyle = color;
    ctx.fillRect(x + (1 - size) / 2, y + (1 - size) / 2, size, size);
  }
  function line(points, color, size) {
    ctx.strokeStyle = color;
    ctx.lineWidth = size;
    ctx.beginPath();
    for (const [x, y] of points) ctx.lineTo(x, y);
    ctx.stroke();
  }
  ctx.fillStyle = "#192c48";
  ctx.fillRect(0, 0, w, h);
  for (const [i, c] of cells.entries()) {
    if (!c) continue;
    const x = i % w,
      y = Math.floor(i / w);
    const state = replay?.state[i];
    rect(x, y, 1, state === 2 ? "#4ca4c4" : "#e2eaf3");
    if (state === 2 && scale >= 10) {
      ctx.fillStyle = "#226087";
      ctx.beginPath();
      ctx.arc(x + 0.5, y + 0.5, 0.105, 0, Math.PI * 2);
      ctx.fill();
    }
    if (c === 6) {
      rect(x, y, 0.82, "#ffcf72");
      for (const d of [-0.25, 0, 0.25])
        line(
          [
            [x + 0.25 + d / 2, y + 0.75 + d / 2],
            [x + 0.75 + d / 2, y + 0.25 + d / 2],
          ],
          "#74461a",
          0.065,
        );
    }
    if (state === 1) {
      ctx.save();
      ctx.translate(x + 0.5, y + 0.5);
      ctx.rotate(Math.PI / 4);
      rect(-0.5, -0.5, 0.65, "#163b32");
      rect(-0.5, -0.5, 0.47, "#c9ff65");
      ctx.restore();
    }
  }
  if (replay?.done && replay.result.path) {
    const centers = replay.result.path.map((i) => [
      (i % w) + 0.5,
      Math.floor(i / w) + 0.5,
    ]);
    ctx.lineJoin = "round";
    line(centers, "#662c27", 0.38);
    line(centers, "#ff8966", 0.25);
  }
  for (const i of new Set([start, goal])) {
    const x = i % w,
      y = Math.floor(i / w);
    rect(x, y, 1, i === start ? "#063f47" : "#92263a");
    ctx.fillStyle = "white";
    ctx.font = "bold .72px monospace";
    ctx.textAlign = "center";
    ctx.fillText(
      start === goal ? "◎" : i === start ? "S" : "G",
      x + 0.5,
      y + 0.75,
    );
  }
  if (cursor !== null) {
    const x = cursor % w,
      y = Math.floor(cursor / w);
    ctx.lineWidth = 0.12;
    ctx.strokeStyle = "#050b16";
    ctx.strokeRect(x + 0.08, y + 0.08, 0.84, 0.84);
    ctx.lineWidth = 0.08;
    ctx.strokeStyle = "#ffec62";
    ctx.strokeRect(x + 0.14, y + 0.14, 0.72, 0.72);
  }
}
