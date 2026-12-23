import { SOLIDS } from "../src/scene/layout.ts";
import test from "node:test";
import assert from "node:assert/strict";
import { walls, floors, rooms } from "../src/plan.ts";

test("openings fit on walls, separated and ordered", () => {
  for (const { x, z, endX, endZ, openings } of walls) {
    const length = Math.hypot(endX - x, endZ - z);
    let last = 0;
    for (const { at, width } of openings) {
      assert.ok(at - width / 2 > last && width > 0 && at + width / 2 < length);
      last = at + width / 2;
    }
  }
  const sliders = walls.filter((w) =>
    w.openings.some((o) => o.kind === "slider"),
  );
  assert.equal(sliders.length, 1);
  const [wall] = sliders;
  assert.equal(wall.openings[0].width, 0.9);
  assert.equal(wall.x + wall.openings[0].at, 9.25);
  assert.equal(wall.z, 4.3);
});

test("no overlapping floors or holes in the footprint", () => {
  for (let x = -1.025; x < 18.4; x += 0.05)
    for (let z = 0.025; z < 11.4; z += 0.05) {
      const expected =
        (x >= 0 && x < 18) ||
        (x < 0 && z > 3.4 && z < 7.1) ||
        (x >= 18 && z > 3.6 && z < 7.5);
      assert.equal(
        floors.filter(
          (f) => x >= f.x && x < f.x + f.w && z >= f.z && z < f.z + f.d,
        ).length,
        Number(expected),
        `at ${x},${z}`,
      );
    }
});

test("every camera accessible from entrance through openings", () => {
  const size = 200,
    key = (i, j) => i + j * size,
    visited = new Set(),
    queue = [[117, 52]];
  while (queue.length) {
    const [i, j] = queue.pop(),
      x = (i + 0.5) / 10,
      z = (j + 0.5) / 10;
    if (visited.has(key(i, j))) continue;
    if (
      !floors.some(
        (f) =>
          f.kind !== "core" &&
          x >= f.x &&
          x <= f.x + f.w &&
          z >= f.z &&
          z <= f.z + f.d,
      )
    )
      continue;
    if (
      walls.some((w) => {
        const horizontal = w.z === w.endZ,
          distance = Math.abs(horizontal ? z - w.z : x - w.x),
          along = horizontal ? x - w.x : z - w.z;
        return (
          distance < w.thickness / 2 + 0.18 &&
          along > -0.18 &&
          along < Math.hypot(w.endX - w.x, w.endZ - w.z) + 0.18 &&
          !w.openings.some(
            (o) =>
              !["window", "high"].includes(o.kind) &&
              Math.abs(along - o.at) < o.width / 2 - 0.18,
          )
        );
      })
    )
      continue;
    if (
      SOLIDS.some(
        (s) =>
          x > s.x0 - 0.16 &&
          x < s.x1 + 0.16 &&
          z > s.z0 - 0.16 &&
          z < s.z1 + 0.16,
      )
    )
      continue;
    visited.add(key(i, j));
    queue.push([i + 1, j], [i - 1, j], [i, j + 1], [i, j - 1]);
  }
  for (const r of rooms)
    assert.ok(
      visited.has(key(Math.floor(r.x * 10), Math.floor(r.z * 10))),
      r.name,
    );
});
