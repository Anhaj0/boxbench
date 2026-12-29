import test from "node:test";
import assert from "node:assert/strict";
import { iou, evaluate, validate } from "./metrics.js";
const b = [0, 0, 10, 10],
  p = [...b, 0.5];
test("touching edges have zero area", () =>
  assert.equal(iou(b, [10, 0, 10, 10]), 0));
test("intersection over union is symmetric", () => {
  const c = [5, 0, 10, 10];
  assert.equal(iou(b, c), 1 / 3);
  assert.equal(iou(c, b), 1 / 3);
});
test("highest score wins even when listed last", () => {
  const r = evaluate({ truth: [b], predictions: [p, [...b, 0.8]] });
  assert.deepEqual(
    r.results.map((x) => [x.index, x.status]),
    [
      [1, "Match"],
      [0, "Duplicate"],
    ],
  );
  assert.equal(r.f1, 2 / 3);
});
test("thresholds include equality", () =>
  assert.equal(
    evaluate({ truth: [b], predictions: [[0, 0, 5, 10, 0.5]] }).tp,
    1,
  ));
test("can match second-best unclaimed box", () =>
  assert.equal(
    evaluate({ truth: [b, [1, 0, 10, 10]], predictions: [p, p] }).tp,
    2,
  ));
test("empty predictions leave precision undefined", () => {
  const r = evaluate({ truth: [b], predictions: [p] }, 0.6);
  assert.equal(r.precision, null);
  assert.equal(r.recall, 0);
  assert.deepEqual(r.missed, [0]);
});
test("empty scene has no defined F1", () =>
  assert.equal(evaluate({ truth: [], predictions: [] }).f1, null));
test("rejects bad dimensions, types, bounds and scores", () => {
  for (const row of [
    [0, 0, 0, 1, 1],
    [790, 0, 20, 2, 1],
    [0, 0, 1, 1, "1"],
    [...b, 1.2],
  ])
    assert.throws(() => validate({ truth: [], predictions: [row] }));
});
