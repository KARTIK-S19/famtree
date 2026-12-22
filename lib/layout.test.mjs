import assert from "node:assert/strict";
import test from "node:test";
import { getNewNodePosition } from "./layout.ts";

test("places relatives around the selected person", () => {
  assert.deepEqual(getNewNodePosition({ x: 0, y: 0 }, [], "Mother"), {
    x: -130,
    y: -160,
  });
  assert.deepEqual(getNewNodePosition({ x: 0, y: 0 }, [], "Child"), {
    x: 0,
    y: 160,
  });
});

test("shifts new relatives away from occupied space", () => {
  assert.deepEqual(
    getNewNodePosition({ x: 0, y: 0 }, [{ x: 0, y: 160 }], "Child"),
    { x: 260, y: 160 },
  );
});
