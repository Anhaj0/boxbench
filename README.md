# Boxbench

[Open the live evaluator](https://anhaj0.github.io/boxbench/) · [Matching algorithm](metrics.js) · [Tests](metrics.test.js)

How much precision would you trade for one fewer missed parcel? Boxbench lets you inspect a detector's output one frame at a time. The sample is an illustrated sorting line with synthetic boxes. All calculations run locally in the browser.

## Try it

1. At 0.50 confidence and 0.50 IoU, four parcels match. Two are missed and one prediction has too little overlap.
2. Reduce confidence to 0.45. P5 now matches the lower-left parcel.
3. At 0.40, P7 also becomes active. It overlaps a parcel already claimed by P1. Precision falls while recall stays the same.
4. Export a JSON report to preserve the inputs, thresholds and per-prediction decisions.

## Bring a frame

Paste JSON under **Edit frame data**. Coordinates are continuous pixels measured from the top left on an 800 × 400 canvas. Scale both lists to that canvas first. Each row contains left, top, width and height. Predictions include a fifth number for confidence.

```json
{
  "truth": [[20, 40, 60, 80]],
  "predictions": [[21, 44, 60, 75, 0.94], [24, 43, 58, 78, 0.78]]
}
```

## Evaluation rules

Predictions are processed in descending confidence order. Ties preserve input order. Each claims the highest-IoU unclaimed label meeting the cutoff. A qualifying overlap with only claimed labels counts as a duplicate. The log shows the assigned label for a match or the closest overlapping candidate for an error. Missing denominators yield null in JSON and a dash on screen.

This is a single-class diagnostic for up to 200 labels and 200 predictions. It does not run inference or calculate dataset-wide mAP. With P predictions and G labels, sorting candidates costs O(P G log G) in addition to O(P log P) prediction sorting.

## Run locally

```sh
node --test
python -m http.server 8000
```

Open http://localhost:8000. Tests use Node 22 or newer. The UI has no framework, package install or external data service.
