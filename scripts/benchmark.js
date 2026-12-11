import { generate } from "../web/world.js";
import { methods, solve } from "../web/search.js";
import { course } from "../web/course.js";
const worlds = [
  ...course,
  ...["open", "dense", "weighted", "sealed", "weave"].flatMap((kind) =>
    Array.from({ length: 10 }, (_, i) =>
      generate(
        kind === "weave" ? 101 : 41,
        kind === "weave" ? 101 : 25,
        i + 1,
        kind,
      ),
    ),
  ),
];
for (const method of Object.keys(methods)) {
  for (const board of worlds.slice(-3)) solve(board, method);
  const rows = worlds.map((board) => solve(board, method));
  const found = rows.filter((r) => r.path);
  const mean = (key, set = rows) =>
    (set.reduce((s, r) => s + r[key], 0) / set.length).toFixed(2);
  console.log(
    [
      method,
      found.length + "/" + rows.length,
      mean("moves", found),
      mean("cost", found),
      mean("expanded"),
      mean("discovered"),
      mean("peak"),
      mean("ms"),
    ].join(" | "),
  );
}
