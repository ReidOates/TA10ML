const M = window.MODEL;
const LABEL = { sepal_length: "Panjang sepal", sepal_width: "Lebar sepal", petal_length: "Panjang petal", petal_width: "Lebar petal" };
const SHORT = { sepal_length: "Sepal L", sepal_width: "Sepal W", petal_length: "Petal L", petal_width: "Petal W" };
const SHAPE = ["circle", "triangle", "rectRot"];
const SVG = [
  '<circle cx="8" cy="8" r="6"/>',
  '<path d="M8 1.5 14.5 14H1.5z"/>',
  '<path d="M8 1 15 8 8 15 1 8z"/>',
];
const $ = (s) => document.querySelector(s);
const css = (v) => getComputedStyle(document.documentElement).getPropertyValue(v).trim();
const nm = (c) => c.replace("Iris-", "Iris ");
const sw = (i) => `<svg class="sw" viewBox="0 0 16 16" aria-hidden="true" fill="var(--c${i})">${SVG[i]}</svg>`;
const Z = M.X.map((r) => r.map((x, i) => (x - M.mean[i]) / M.scale[i]));
const state = { v: [6.0, 2.8, 4.8, 1.8], k: M.k, ax: 2, ay: 3, nb: [] };
let scatter, curve;

function knn(v, k) {
  const z = v.map((x, i) => (x - M.mean[i]) / M.scale[i]);
  const nb = Z.map((r, j) => ({ j, d: Math.hypot(...r.map((x, i) => x - z[i])) }))
    .sort((a, b) => a.d - b.d).slice(0, k);
  const counts = M.classes.map((c) => nb.filter((n) => M.y[n.j] === c).length);
  const top = Math.max(...counts);
  return { nb, counts, pred: counts.indexOf(top), tie: counts.filter((c) => c === top).length > 1 };
}

/* ---------- build static UI ---------- */
function buildUI() {
  $("#stats").innerHTML = [
    [(M.accuracy * 100).toFixed(1) + "%", "Akurasi uji"],
    ["K = " + M.k, "K optimal"],
    [M.X.length, "Data latih"],
    ["4 / 3", "Fitur / kelas"],
  ].map(([b, s]) => `<li><b>${b}</b><span>${s}</span></li>`).join("");

  $("#fields").innerHTML = M.features.map((f, i) => {
    const col = M.X.map((r) => r[i]);
    const lo = Math.floor(Math.min(...col) * 10 - 5) / 10, hi = Math.ceil(Math.max(...col) * 10 + 5) / 10;
    return `<div class="field"><label for="f${i}">${LABEL[f]}</label><output id="o${i}" for="f${i}"></output>
      <input type="range" id="f${i}" min="${lo}" max="${hi}" step="0.1"></div>`;
  }).join("");
  M.features.forEach((_, i) => $("#f" + i).addEventListener("input", (e) => { state.v[i] = +e.target.value; render(); }));

  const opts = M.features.map((f, i) => `<option value="${i}">${LABEL[f]}</option>`).join("");
  $("#ax").innerHTML = opts; $("#ay").innerHTML = opts;
  $("#ax").value = state.ax; $("#ay").value = state.ay;
  $("#ax").onchange = (e) => { state.ax = +e.target.value; refreshScatter(); render(); };
  $("#ay").onchange = (e) => { state.ay = +e.target.value; refreshScatter(); render(); };

  document.querySelectorAll(".presets button").forEach((b) => b.onclick = () => { state.v = b.dataset.p.split(",").map(Number); render(); });
  $("#k").addEventListener("input", (e) => { state.k = +e.target.value; render(); });
  $("#k-reset").textContent = `Pakai K optimal (${M.k})`;
  $("#k-reset").onclick = () => { state.k = M.k; render(); };

  $("#cm").innerHTML = `<tr><th>Aktual \\ Prediksi</th>${M.classes.map((c) => `<th>${nm(c).replace("Iris ", "")}</th>`).join("")}</tr>` +
    M.cm.map((row, i) => `<tr><th><span class="tag">${sw(i)}${nm(M.classes[i]).replace("Iris ", "")}</span></th>${row.map((n, j) => `<td class="${i === j ? "diag" : ""}">${n}</td>`).join("")}</tr>`).join("");
}

/* ---------- charts ---------- */
const linesPlugin = {
  id: "lines",
  beforeDatasetsDraw(c) {
    const { ctx, scales: { x, y } } = c;
    const [qx, qy] = [state.v[state.ax], state.v[state.ay]];
    ctx.save(); ctx.strokeStyle = css("--ink"); ctx.globalAlpha = 0.35; ctx.setLineDash([4, 4]);
    state.nb.forEach((n) => {
      ctx.beginPath(); ctx.moveTo(x.getPixelForValue(qx), y.getPixelForValue(qy));
      ctx.lineTo(x.getPixelForValue(M.X[n.j][state.ax]), y.getPixelForValue(M.X[n.j][state.ay])); ctx.stroke();
    });
    ctx.restore();
  },
};
const kMarkPlugin = {
  id: "kmark",
  afterDatasetsDraw(c) {
    const { ctx, chartArea: a, scales: { x } } = c;
    const mark = (k, color, dash, label, dy) => {
      const px = x.getPixelForValue(k - 1);
      ctx.save(); ctx.strokeStyle = color; ctx.fillStyle = color; ctx.lineWidth = 2; ctx.setLineDash(dash);
      ctx.beginPath(); ctx.moveTo(px, a.top); ctx.lineTo(px, a.bottom); ctx.stroke();
      ctx.setLineDash([]); ctx.font = `500 12px ${css("--font-body")}`;
      ctx.textAlign = px > a.right - 90 ? "right" : "left";
      ctx.fillText(label, px + (ctx.textAlign === "left" ? 6 : -6), a.top + dy); ctx.restore();
    };
    if (state.k !== M.k) mark(M.k, css("--muted"), [4, 4], `K optimal = ${M.k}`, 14);
    mark(state.k, css("--primary"), [], `K = ${state.k}`, state.k === M.k ? 14 : 30);
  },
};

function buildCharts() {
  scatter?.destroy(); curve?.destroy();
  Chart.defaults.font.family = css("--font-body"); Chart.defaults.font.size = 12;
  Chart.defaults.color = css("--muted"); Chart.defaults.borderColor = css("--line");
  const ds = M.classes.map((c, i) => ({
    label: nm(c), data: [], pointStyle: SHAPE[i], pointRadius: 5, pointHoverRadius: 7,
    backgroundColor: css("--c" + i) + "B3", borderColor: css("--c" + i),
  }));
  ds.push({ label: "Tetangga terdekat", data: [], pointStyle: "circle", pointRadius: 11, backgroundColor: "transparent", borderColor: css("--ink"), borderWidth: 1.5 });
  ds.push({ label: "Data baru", data: [], pointStyle: "star", pointRadius: 14, backgroundColor: "transparent", borderColor: css("--ink"), borderWidth: 2.5 });
  scatter = new Chart($("#scatter"), {
    type: "scatter", data: { datasets: ds }, plugins: [linesPlugin],
    options: {
      responsive: true, maintainAspectRatio: false, animation: false,
      plugins: {
        legend: { position: "bottom", labels: { usePointStyle: true, boxWidth: 8, padding: 14 } },
        tooltip: { callbacks: { label: (c) => `${c.dataset.label}: ${LABEL[M.features[state.ax]]} ${c.parsed.x}, ${LABEL[M.features[state.ay]]} ${c.parsed.y}` } },
      },
      scales: { x: { title: { display: true } }, y: { title: { display: true } } },
    },
  });
  curve = new Chart($("#curve"), {
    type: "line", plugins: [kMarkPlugin],
    data: {
      labels: M.k_curve.map((r) => r.k),
      datasets: [
        { label: "Error uji (%)", data: M.k_curve.map((r) => r.test_error * 100), borderColor: css("--c0"), backgroundColor: css("--c0"), pointStyle: "circle", pointRadius: 3, borderWidth: 2, tension: 0 },
        { label: "Error CV 5-fold (%)", data: M.k_curve.map((r) => r.cv_error * 100), borderColor: css("--c1"), backgroundColor: css("--c1"), pointStyle: "rectRot", pointRadius: 3, borderWidth: 2, borderDash: [6, 4], tension: 0 },
      ],
    },
    options: {
      responsive: true, maintainAspectRatio: false, animation: false,
      interaction: { mode: "index", intersect: false },
      plugins: { legend: { position: "bottom", labels: { usePointStyle: true, boxWidth: 8, padding: 14 } } },
      scales: {
        x: { title: { display: true, text: "Nilai K" }, ticks: { autoSkip: true, maxTicksLimit: 20 } },
        y: { title: { display: true, text: "Error rate (%)" }, beginAtZero: true },
      },
    },
  });
  refreshScatter();
}

function refreshScatter() {
  const [fx, fy] = [state.ax, state.ay];
  M.classes.forEach((c, i) => {
    scatter.data.datasets[i].data = M.X.filter((_, j) => M.y[j] === c).map((r) => ({ x: r[fx], y: r[fy] }));
  });
  const pad = (i) => { const col = M.X.map((r) => r[i]); return [Math.max(0, Math.floor(Math.min(...col) - 0.5)), Math.ceil(Math.max(...col) + 0.5)]; };
  const [xr, yr] = [pad(fx), pad(fy)];
  Object.assign(scatter.options.scales.x, { min: xr[0], max: xr[1] }); Object.assign(scatter.options.scales.y, { min: yr[0], max: yr[1] });
  scatter.options.scales.x.title.text = LABEL[M.features[fx]] + " (cm)";
  scatter.options.scales.y.title.text = LABEL[M.features[fy]] + " (cm)";
}

/* ---------- render ---------- */
function render() {
  const { v, k } = state;
  const r = knn(v, k);
  state.nb = r.nb;
  M.features.forEach((_, i) => { $("#f" + i).value = v[i]; $("#o" + i).textContent = v[i].toFixed(1) + " cm"; });
  $("#k").value = k; $("#k-out").textContent = k;
  $("#k-hint").textContent = k <= 3 ? "K kecil: prediksi bergantung pada sedikit tetangga, rentan noise (overfitting)."
    : k >= 25 ? "K besar: terlalu banyak tetangga ikut voting, ciri lokal kelas terabaikan (underfitting)."
    : k === M.k ? "K optimal hasil eksperimen K = 1 s.d. 40." : "K sedang: keseimbangan antara noise dan detail lokal.";

  const p = r.pred, pc = r.counts[p] / k;
  $("#h-res").innerHTML = `${sw(p)}${nm(M.classes[p])}`;
  $("#h-res").style.color = `var(--t${p})`;
  const conf = pc >= 0.8 ? "Keyakinan tinggi" : pc >= 0.6 ? "Keyakinan sedang" : "Keyakinan rendah: bunga berada di area tumpang tindih";
  $("#pred-sub").textContent = `${r.counts[p]} dari ${k} tetangga memilih kelas ini. ${conf}.` +
    (r.tie ? " Hasil seri: kelas dipilih berdasarkan urutan kelas, sama seperti scikit-learn. Gunakan K ganjil." : "");
  $("#bars").innerHTML = M.classes.map((c, i) => `<div class="bar-row"><span class="name">${sw(i)}${nm(c)}</span>
    <span class="val">${r.counts[i]}/${k} &middot; ${(r.counts[i] / k * 100).toFixed(1)}%</span>
    <div class="track"><div class="fill" style="width:${r.counts[i] / k * 100}%;background:var(--c${i})"></div></div></div>`).join("");

  $("#nb").innerHTML = `<tr><th>#</th><th>Kelas</th><th>Jarak</th>${M.features.map((f) => `<th title="${LABEL[f]}">${SHORT[f]}</th>`).join("")}</tr>` +
    r.nb.map((n, i) => { const ci = M.classes.indexOf(M.y[n.j]);
      return `<tr class="${ci === p ? "win" : ""}"><td class="num">${i + 1}</td><td><span class="tag" style="color:var(--t${ci})">${sw(ci)}${nm(M.y[n.j])}</span></td>
      <td class="num">${n.d.toFixed(3)}</td>${M.X[n.j].map((x) => `<td class="num">${x.toFixed(1)}</td>`).join("")}</tr>`; }).join("");

  const d = scatter.data.datasets, L = M.classes.length;
  d[L].data = r.nb.map((n) => ({ x: M.X[n.j][state.ax], y: M.X[n.j][state.ay] }));
  d[L + 1].data = [{ x: v[state.ax], y: v[state.ay] }];
  scatter.update("none"); curve.update("none");
  $("#scatter").setAttribute("aria-label", `Diagram sebaran data latih. Data baru diprediksi ${nm(M.classes[p])} dengan ${k} tetangga terdekat.`);
}

buildUI(); buildCharts(); render();
matchMedia("(prefers-color-scheme: dark)").addEventListener("change", () => { buildCharts(); render(); });