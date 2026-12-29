// A box is [left, top, width, height] in pixels. Coordinates are continuous.
export function iou([x, y, w, h], [a, b, c, d]) {
  const overlap = (x, w, a, c) =>
    Math.max(0, Math.min(x + w, a + c) - Math.max(x, a));
  const intersection = overlap(x, w, a, c) * overlap(y, h, b, d);
  return intersection / (w * h + c * d - intersection);
}

export function validate(frame) {
  for (const field of ["truth", "predictions"]) {
    const rows = frame?.[field];
    if (!Array.isArray(rows) || rows.length > 200)
      throw Error("Provide up to 200 boxes per list.");
    rows.forEach((row, i) => {
      const error = () => {
        throw Error(
          "Check " +
            field +
            " row " +
            (i + 1) +
            ". Use a positive box inside 800 × 400 and a score between 0 and 1 for each prediction.",
        );
      };
      if (
        !Array.isArray(row) ||
        row.length !== (field === "truth" ? 4 : 5) ||
        !row.every(Number.isFinite)
      )
        error();
      const [x, y, w, h, score = 1] = row;
      if (
        x < 0 ||
        y < 0 ||
        w < 0.01 ||
        h < 0.01 ||
        x + w > 800 ||
        y + h > 400 ||
        score < 0 ||
        score > 1
      )
        error();
    });
  }
  return frame;
}

// Greedy, score-ordered matching. A label can be consumed just once.
export function evaluate(frame, confidence = 0.5, cutoff = 0.5) {
  validate(frame);
  if (
    ![confidence, cutoff].every(
      (x) => Number.isFinite(x) && x >= 0 && x <= 1,
    ) ||
    !cutoff
  )
    throw RangeError("Invalid threshold");
  const claimed = new Set();
  const results = frame.predictions
    .map((box, index) => ({ box, index, score: box[4] }))
    .sort((a, b) => b.score - a.score)
    .map((p) => {
      if (p.score < confidence) return { ...p, status: "Filtered" };
      const candidates = frame.truth
        .map((box, id) => ({ id, overlap: iou(box, p.box) }))
        .sort((a, b) => b.overlap - a.overlap);
      const match = candidates.find(
        (c) => c.overlap >= cutoff && !claimed.has(c.id),
      );
      if (match) claimed.add(match.id);
      const best = match ?? candidates[0];
      const status = match
        ? "Match"
        : best?.overlap >= cutoff
          ? "Duplicate"
          : best?.overlap > 0
            ? "Low overlap"
            : "Background";
      return {
        ...p,
        status,
        overlap: best?.overlap ?? 0,
        target: best?.id ?? null,
      };
    });
  const missed = frame.truth.map((_, i) => i).filter((i) => !claimed.has(i));
  const tp = claimed.size,
    total = results.filter((p) => p.status !== "Filtered").length;
  const ratio = (x, n) => (n ? x / n : null);
  return {
    results,
    missed,
    tp,
    fp: total - tp,
    fn: missed.length,
    precision: ratio(tp, total),
    recall: ratio(tp, frame.truth.length),
    f1: ratio(2 * tp, total + frame.truth.length),
  };
}
