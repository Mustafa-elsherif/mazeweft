import { chromium } from "playwright";
import assert from "node:assert/strict";
import { server } from "../scripts/serve.js";
import { mkdirSync } from "node:fs";
const remote = process.env.APP_URL;
if (!remote) await new Promise((done) => server.listen(0, "127.0.0.1", done));
const url = remote || "http://127.0.0.1:" + server.address().port + "/";
const browser = await chromium.launch(
  process.platform === "win32"
    ? { channel: "msedge", chromiumSandbox: true }
    : {},
);
const errors = [];
try {
  for (const width of [360, 390, 768, 1024, 1440]) {
    const p = await browser.newPage({
      viewport: { width, height: width < 600 ? 844 : 980 },
      reducedMotion: width === 360 ? "reduce" : "no-preference",
      acceptDownloads: true,
    });
    p.setDefaultTimeout(8000);
    p.on("pageerror", (e) => errors.push(e.message));
    p.on("console", (e) => {
      if (e.type() === "error") errors.push(e.text());
    });
    p.on("response", (r) => {
      if (r.status() >= 400) errors.push(r.url());
    });
    p.on("requestfailed", (r) => errors.push(r.url()));
    await p.addInitScript({ path: "node_modules/axe-core/axe.min.js" });
    await p.goto(url, { waitUntil: "networkidle" });
    async function layout() {
      assert.ok(
        await p.evaluate(
          () => document.documentElement.scrollWidth <= innerWidth,
        ),
        "overflow " + width,
      );
    }
    async function shot() {
      if (process.env.CAPTURE && [390, 1440].includes(width)) {
        mkdirSync("assets", { recursive: true });
        await p.screenshot({
          path: "assets/" + width + ".png",
          fullPage: true,
        });
      }
    }
    async function access() {
      const violations = await p.evaluate(async () =>
        (
          await window.axe.run(document, {
            runOnly: {
              type: "tag",
              values: ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"],
            },
          })
        ).violations.map((v) => [v.id, v.nodes.map((n) => n.target)]),
      );
      assert.deepEqual(violations, []);
    }

    const status = () => p.textContent("#status");
    const click = (id) => p.click("#" + id);
    const choose = (id, v) => p.selectOption("#" + id, v);
    assert.equal(await status(), "Path found");
    await layout();
    await shot();
    await access();
    await click("reset");
    await click("step");
    assert.equal(await p.textContent("#expanded"), "1");
    await choose("speed", "5");
    await click("play");
    await p.waitForTimeout(250);
    await click("play");
    assert.equal(await status(), "Paused");
    const position = await p.textContent("#expanded");
    await p.waitForTimeout(240);
    assert.equal(await p.textContent("#expanded"), position);
    await click("play");
    await click("reset");
    await p.waitForTimeout(250);
    assert.equal(await p.textContent("#expanded"), "0");
    await choose("kind", "open");
    await click("generate");
    await p.locator("#grid").scrollIntoViewIfNeeded();
    const box = await p.locator("#grid").boundingBox();
    await p.mouse.move(box.x + box.width * 0.12, box.y + box.height * 0.5);
    await p.mouse.down();
    await p.mouse.move(box.x + box.width * 0.8, box.y + box.height * 0.5);
    await p.mouse.up();
    const [walls] = await Promise.all([
      p.waitForEvent("download"),
      click("export"),
    ]);
    const map = JSON.parse(
      (await import("node:fs")).readFileSync(await walls.path()),
    );
    assert.deepEqual(await p.locator("#grid").boundingBox(), box);
    assert.ok(
      map.cells
        .slice(
          Math.floor(map.h / 2) * map.w + Math.ceil(map.w * 0.2),
          Math.floor(map.h / 2) * map.w + Math.floor(map.w * 0.75),
        )
        .every((c) => c === 0),
    );
    await click("generate");
    await p.focus("#grid");
    await p.keyboard.press("ArrowRight");
    await p.keyboard.press("Space");
    assert.match(await p.textContent("#cursor"), /Wall/);
    await p.click('[data-tool="6"]');
    await p.focus("#grid");
    await p.keyboard.press("Space");
    assert.match(await p.textContent("#cursor"), /Trap/);
    await p.click('[data-tool="start"]');
    await p.locator("#grid").click({ position: { x: 10, y: 10 } });
    await p.click('[data-tool="goal"]');
    await p.locator("#grid").click({ position: { x: 10, y: 10 } });
    await choose("speed", "0");
    await click("play");
    await p.waitForFunction(
      () => document.querySelector("#moves").textContent === "0",
    );
    await choose("kind", "sealed");
    await click("generate");
    await click("play");
    await p.waitForFunction(
      () => document.querySelector("#status").textContent === "Unreachable",
    );
    await choose("kind", "1");
    await click("generate");
    await click("compare");
    assert.equal(await p.locator("tbody tr").count(), 6);
    await layout();
    await access();
    await p.locator("tbody button").nth(2).click();
    assert.equal(await p.inputValue("#algorithm"), "dijkstra");
    assert.equal(await status(), "Path found");
    const [dl] = await Promise.all([
      p.waitForEvent("download"),
      click("export"),
    ]);
    await p.setInputFiles("#file", {
      name: "bad.json",
      mimeType: "application/json",
      buffer: Buffer.from('{"cells":[]}'),
    });
    await p.waitForSelector("#error:not(:empty)");
    assert.equal(await status(), "Path found");
    await p.setInputFiles("#file", await dl.path());
    await p.waitForSelector("#origin:text('imported')");
    assert.equal(await status(), "Ready");
    await choose("kind", "weave");
    await choose("size", "101 × 61");
    await p.fill("#seed", "37");
    await click("generate");
    await choose("algorithm", "bi");
    await click("play");
    await p.waitForFunction(
      () => document.querySelector("#status").textContent === "Path found",
    );
    await layout();

    console.log(width, "passed");
    await p.close();
  }

  assert.deepEqual(errors, []);
} finally {
  await browser.close();
  server.close();
}
