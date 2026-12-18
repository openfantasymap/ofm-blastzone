import { test } from "node:test";
import assert from "node:assert/strict";
import { contains, cutWall, planBlast, templatePolygon } from "../scripts/geometry.js";

const circle = templatePolygon({ t: "circle", x: 0, y: 0, distance: 10 }, 10); // r = 100 px

test("shapes", () => {
  assert.ok(contains(circle, 0, 0) && contains(circle, 90, 0) && !contains(circle, 120, 0));
  const cone = templatePolygon({ t: "cone", x: 0, y: 0, distance: 10, direction: 0, angle: 90 }, 10);
  assert.ok(contains(cone, 50, 0) && !contains(cone, -50, 0) && !contains(cone, 10, 50));
  const rect = templatePolygon({ t: "rect", x: 0, y: 0, distance: Math.SQRT2 * 10, direction: 45 }, 10);
  assert.ok(contains(rect, 50, 50) && !contains(rect, 150, 50));
  const ray = templatePolygon({ t: "ray", x: 0, y: 0, distance: 10, direction: 90, width: 2 }, 10);
  assert.ok(contains(ray, 0, 50) && !contains(ray, 20, 50));
  assert.equal(templatePolygon({ t: "star" }, 1), null);
});

test("cutting walls", () => {
  assert.deepEqual(cutWall([-50, 0, 50, 0], circle), []);
  const far = [200, 0, 300, 0];
  assert.equal(cutWall(far, circle)[0], far);
  const across = cutWall([-200, 0, 200, 0], circle);
  assert.equal(across.length, 2);
  assert.ok(Math.abs(across[0][2] + 100) < 1 && Math.abs(across[1][0] - 100) < 1);
  const half = cutWall([0, 0, 200, 0], circle);
  assert.equal(half.length, 1); assert.ok(Math.abs(half[0][0] - 100) < 1);
});

test("plan keeps wall settings", () => {
  const walls = [
    { id: "a", c: [-200, 0, 200, 0], data: { c: [], door: 1, sight: 0 } },
    { id: "b", c: [-10, 0, 10, 0], data: { c: [] } },
    { id: "c", c: [300, 300, 400, 300], data: { c: [] } }
  ];
  const p = planBlast(walls, circle);
  assert.deepEqual(p.destroy, ["a", "b"]);
  assert.equal(p.create.length, 2);
  assert.ok(p.create.every((w) => w.door === 1 && w.sight === 0));
});
