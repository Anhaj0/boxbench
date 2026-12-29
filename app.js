import { evaluate, validate } from "./metrics.js";
const get = (id) => document.getElementById(id);
const example = {
  truth: [
    [60, 72, 142, 100],
    [293, 57, 115, 140],
    [522, 76, 164, 98],
    [130, 251, 136, 87],
    [369, 244, 150, 93],
    [634, 233, 105, 111],
  ],
  predictions: [
    [56, 73, 145, 104, 0.96],
    [296, 58, 117, 135, 0.93],
    [530, 69, 163, 103, 0.89],
    [384, 245, 147, 97, 0.79],
    [142, 246, 131, 92, 0.46],
    [585, 249, 102, 112, 0.62],
    [78, 85, 134, 95, 0.41],
    [255, 214, 65, 60, 0.29],
  ],
};
let frame = example;
const palette = ["#e0a567", "#c98a53", "#e6bb88", "#b87746"];
function parcel([x, y, w, h], i) {
  return `<g transform="translate(${x} ${y})"><rect x="5" y="8" width="${w}" height="${h}" fill="#050c12" opacity=".7" rx="4"/>
 <rect width="${w}" height="${h}" rx="3" fill="${palette[i % 4]}"/>
 <path d="M0 ${h / 2}h${w}" stroke="#734625" stroke-width="2"/>
 <rect y="${h / 2 - 11}" width="${w}" height="22" fill="#f8df9a" opacity=".5"/>
 <rect x="12" y="10" width="44" height="28" fill="#fff6e8"/>
 <path d="M17 16h31m-31 5h21m-21 8h30" stroke="#453428" stroke-width="2"/>
 <path d="M${w - 40} ${h - 19}h30" stroke="#774727" stroke-width="14" stroke-dasharray="2 3 1 3 4 1"/></g>`;
}
function outline([x, y, w, h], color, text = "", dashed = false) {
  return (
    `<g stroke="${color}" fill="none"><rect x="${x}" y="${y}" width="${w}" height="${h}" stroke-width="2" ${dashed ? 'stroke-dasharray="6 5"' : ""}/></g>` +
    (text
      ? `<g transform="translate(${Math.min(x, 711)},${Math.max(0, y - 22)})"><rect width="88" height="22" fill="${color}" rx="2"/><text x="5" y="16" fill="#09131d" font-family="monospace" font-weight="bold" font-size="14">${text}</text></g>`
      : "")
  );
}
function render() {
  const confidence = get("confidence").value / 100,
    cutoff = get("overlap").value / 100;
  get("score").value = confidence.toFixed(2);
  get("cutoff").value = cutoff.toFixed(2);
  const r = evaluate(frame, confidence, cutoff);
  get("frame").textContent =
    frame === example ? "Parcel line · synthetic" : "Custom frame";
  get("view").innerHTML =
    `<defs><pattern id="mesh" patternUnits="userSpaceOnUse" width="25" height="25"><path d="M25 0H0V25" stroke="#33414d" fill="none"/></pattern></defs><rect width="800" height="400" fill="url(#mesh)"/>` +
    (frame === example
      ? '<path d="M0 19H800 M0 381H800" stroke="#506070" stroke-width="8" stroke-dasharray="28 10"/>' +
        frame.truth.map(parcel).join("")
      : "") +
    frame.truth
      .map((v, i) =>
        r.missed.includes(i)
          ? outline(v, "#ffd476", "Missed " + (i + 1), true)
          : get("labels").checked
            ? outline(v, "white", "", true)
            : "",
      )
      .join("") +
    r.results
      .filter((p) => p.status !== "Filtered")
      .reverse()
      .map((p) =>
        outline(
          p.box,
          p.status === "Match" ? "#68edb8" : "#ff8d7c",
          "P" + (p.index + 1) + "  " + p.score.toFixed(2),
        ),
      )
      .join("");
  get("stats").innerHTML = [
    ["Precision", r.precision],
    ["Recall", r.recall],
    ["F1", r.f1],
  ]
    .map(
      ([key, v]) => `<div>${key}<b>${v == null ? "—" : v.toFixed(2)}</b></div>`,
    )
    .join("");
  get("counts").textContent = `${r.tp} TP  /  ${r.fp} FP  /  ${r.fn} FN`;
  get("summary").textContent =
    r.tp + r.fp + " of " + r.results.length + " active";
  get("trace").innerHTML = r.results
    .map(
      (p) =>
        `<tr><td>P${p.index + 1}</td><td>${p.score.toFixed(2)}</td><td>${p.target == null ? "—" : p.target + 1}</td><td>${p.overlap?.toFixed(3) ?? "—"}</td><td class="${p.status === "Match" ? "match" : p.status === "Filtered" ? "" : "bad"}">${p.status}</td></tr>`,
    )
    .join("");
  get("missing").textContent = r.fn
    ? "Missed labels · " + r.missed.map((i) => i + 1).join(", ")
    : "All labels matched";
  return {
    confidence,
    cutoff,
    truth: frame.truth,
    predictions: frame.predictions,
    ...r,
  };
}
for (const key of ["labels", "confidence", "overlap"])
  get(key).oninput = render;
get("reset").onclick = () => {
  get("overlap").value = get("confidence").value = 50;
  get("labels").checked = true;
  render();
};
get("apply").onclick = () => {
  try {
    const { truth, predictions } = JSON.parse(get("data").value);
    frame = validate({ truth, predictions });
    get("error").textContent = "";
    render();
    get("view").scrollIntoView({ block: "center" });
  } catch (e) {
    get("error").textContent = e.message;
  }
};
get("sample").onclick = () => {
  frame = example;
  get("data").value = JSON.stringify(example, null, 2);
  get("error").textContent = "";
  get("reset").click();
};
get("save").onclick = () => {
  const a = document.createElement("a");
  a.href = URL.createObjectURL(
    new Blob([JSON.stringify(render(), null, 2)], { type: "application/json" }),
  );
  a.download = "boxbench-report.json";
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
};
get("sample").click();
