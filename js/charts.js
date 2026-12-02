"use strict";
/* SVG helpers, tooltip, and all chart renderers. */

/* ============================== SVG + tooltip ============================== */
const NS = "http://www.w3.org/2000/svg";
function S(tag, attrs = {}, parent) {
  const e = document.createElementNS(NS, tag);
  for (const k in attrs) e.setAttribute(k, attrs[k]);
  if (parent) parent.appendChild(e);
  return e;
}
function svgText(parent, x, y, str, attrs = {}) { const t = S("text", Object.assign({ x, y, "font-size": 12, fill: cssVar("--text-2") }, attrs), parent); t.textContent = str; return t; }
const tip = $("tip");
function showTip(ev, html) {
  tip.innerHTML = html; tip.style.opacity = 1;
  const r = tip.getBoundingClientRect(); let x = ev.clientX + 14, y = ev.clientY + 14;
  if (x + r.width > innerWidth - 8) x = ev.clientX - r.width - 14;
  if (y + r.height > innerHeight - 8) y = ev.clientY - r.height - 14;
  tip.style.left = x + "px"; tip.style.top = y + "px";
}
const hideTip = () => tip.style.opacity = 0;
function hover(el, fn) { el.addEventListener("mousemove", e => showTip(e, fn(e))); el.addEventListener("mouseleave", hideTip); }
function roundRectPath(x, y, w, h, rl, rr) { // rounded right end (data end), square left (baseline)
  rr = Math.min(rr, w / 2, h / 2); rl = Math.min(rl, w / 2, h / 2);
  return `M${x+rl},${y}H${x+w-rr}Q${x+w},${y} ${x+w},${y+rr}V${y+h-rr}Q${x+w},${y+h} ${x+w-rr},${y+h}H${x+rl}Q${x},${y+h} ${x},${y+h-rl}V${y+rl}Q${x},${y} ${x+rl},${y}Z`;
}
const valStr = (k, v) => fmt(v, TESTS[k].dec) + " " + TESTS[k].unit;

/* ---- chart 1: percentile profile (horizontal bars) ---- */
function percentileChart(R) {
  const keys = Object.keys(R.tests);
  const W = 680, L = 120, Rr = 120, rowH = 30, top = 22, H = top + keys.length * rowH + 22;
  const svg = S("svg", { viewBox: `0 0 ${W} ${H}`, role: "img", "aria-label": "Percentile for each fitness test" });
  const x = p => L + (W - L - Rr) * p / 100;
  for (const g of [0, 20, 40, 60, 80, 100]) {
    S("line", { x1: x(g), x2: x(g), y1: top - 6, y2: H - 20, stroke: g === 0 ? cssVar("--axis") : cssVar("--grid"), "stroke-width": 1 }, svg);
    svgText(svg, x(g), H - 6, g === 0 ? "0" : ord(g), { "text-anchor": "middle", "font-size": 11 });
  }
  svgText(svg, x(50), 10, "Percentile vs. your age & sex  (50th = typical)", { "text-anchor": "middle", "font-size": 11 });
  keys.forEach((k, i) => {
    const t = R.tests[k], y = top + i * rowH, tr = tierOf(t.p);
    svgText(svg, L - 10, y + rowH / 2 + 4, TESTS[k].short, { "text-anchor": "end", fill: cssVar("--text"), "font-size": 12.5 });
    S("path", { d: roundRectPath(x(0), y + 7, Math.max(4, x(t.p) - x(0)), rowH - 14, 0, 4), fill: tierColor(t.p) }, svg);
    svgText(svg, x(t.p) + 6, y + rowH / 2 + 4, `${ord(t.p)} · ${tr.icon ? tr.icon + " " : ""}${tr.label}`, { fill: cssVar("--text"), "font-size": 12 });
    const hit = S("rect", { x: 0, y, width: W, height: rowH, fill: "transparent" }, svg);
    hover(hit, () => `<b>${TESTS[k].name}</b><br>Your result: ${k === "pushups" && t.raw != null ? t.raw + " reps" : valStr(k, t.v)}<br>Percentile: <b>${ord(t.p)}</b> (${tr.label})<br>Typical (50th) for you: ${valStr(k, valueAt(k, 50, R.d.sex, R.d.age))}`);
  });
  return svg;
}

/* ---- chart 2: bullet strip per test ---- */
function bulletStrip(k, t, s, a) {
  const W = 300, H = 46, pad = 6, low = TESTS[k].better === "low";
  const svg = S("svg", { viewBox: `0 0 ${W} ${H}`, role: "img", "aria-label": `${TESTS[k].name} rating bands` });
  const lo = valueAt(k, 2, s, a), hi = valueAt(k, 98.5, s, a);
  let vmin = Math.min(lo, hi), vmax = Math.max(lo, hi, t.v);
  vmin = Math.min(vmin, t.v);
  const span = vmax - vmin || 1;
  const x = v => { const f = (v - vmin) / span; return pad + (W - 2 * pad) * (low ? 1 - f : f); };
  const cuts = [2, 20, 40, 60, 80, 99.5].map(p => valueAt(k, p, s, a));
  cuts[0] = low ? vmax : vmin; cuts[5] = low ? vmin : vmax;
  let lastLab = null; // x of the last tick label drawn; skip labels that would overlap it
  for (let i = 0; i < 5; i++) {
    const x0 = x(cuts[i]), x1 = x(cuts[i + 1]), xa = Math.min(x0, x1), xb = Math.max(x0, x1);
    if (xb - xa < 0.5) continue;
    const r = S("rect", { x: xa + 1, y: 8, width: Math.max(0.5, xb - xa - 2), height: 12, rx: 2, fill: cssVar("--" + TIERS[i].cls), opacity: 0.9 }, svg);
    const range = `${fmt(Math.min(cuts[i], cuts[i+1]), TESTS[k].dec)}–${fmt(Math.max(cuts[i], cuts[i+1]), TESTS[k].dec)}`;
    hover(r, () => `<b>${TIERS[i].icon ? TIERS[i].icon + " " : ""}${TIERS[i].label}</b><br>${range} ${TESTS[k].unit}<br><span style="color:var(--text-2)">for your age &amp; sex</span>`);
    const lx = x(cuts[i]);
    if (i > 0 && lx > pad + 8 && lx < W - pad - 8 && (lastLab == null || Math.abs(lx - lastLab) >= 28)) {
      svgText(svg, lx, 34, fmt(cuts[i], TESTS[k].dec), { "text-anchor": "middle", "font-size": 10.5 });
      lastLab = lx;
    }
  }
  const mx = clamp(x(t.v), pad, W - pad);
  const mk = S("g", { "pointer-events": "none" }, svg); // marker lets hovers reach the band underneath
  S("line", { x1: mx, x2: mx, y1: 3, y2: 25, stroke: cssVar("--surface"), "stroke-width": 5 }, mk);
  S("line", { x1: mx, x2: mx, y1: 3, y2: 25, stroke: cssVar("--text"), "stroke-width": 2 }, mk);
  S("path", { d: `M${mx-5},0 L${mx+5},0 L${mx},6 Z`, fill: cssVar("--text") }, mk);
  svgText(svg, pad, 45, low ? "← worse" : "worse", { "font-size": 10 });
  svgText(svg, W - pad, 45, "better →", { "font-size": 10, "text-anchor": "end" });
  return svg;
}

/* ---- chart 3: your result vs. age norms ---- */
function ageNormChart(k, R) {
  const s = R.d.sex, a = R.d.age, t = R.tests[k];
  const W = 680, H = 300, L = 48, Rt = 16, T = 16, B = 34;
  // Axis normally spans 18-80; widen it so the user's own age is always on the chart.
  const aMin = Math.min(18, Math.floor(a)), aMax = Math.min(100, Math.max(80, Math.ceil(a / 5) * 5));
  const ages = []; for (let x = aMin; x <= aMax; x++) ages.push(x);
  const rows = ages.map(x => ({ age: x, p20: valueAt(k, 20, s, x), p50: valueAt(k, 50, s, x), p80: valueAt(k, 80, s, x) }));
  let ymin = Infinity, ymax = -Infinity;
  rows.forEach(r => { ymin = Math.min(ymin, r.p20, r.p80); ymax = Math.max(ymax, r.p20, r.p80); });
  if (t) { ymin = Math.min(ymin, t.v); ymax = Math.max(ymax, t.v); }
  const padY = (ymax - ymin) * 0.1 || 1; ymin = Math.max(0, ymin - padY); ymax += padY;
  const xs = v => L + (W - L - Rt) * (v - aMin) / (aMax - aMin), ys = v => T + (H - T - B) * (1 - (v - ymin) / (ymax - ymin));
  const svg = S("svg", { viewBox: `0 0 ${W} ${H}`, role: "img", "aria-label": `${TESTS[k].name} norms by age` });
  // grid
  const step = niceStep((ymax - ymin) / 5);
  for (let g = Math.ceil(ymin / step) * step; g <= ymax; g += step) {
    S("line", { x1: L, x2: W - Rt, y1: ys(g), y2: ys(g), stroke: cssVar("--grid") }, svg);
    svgText(svg, L - 6, ys(g) + 4, fmt(g, step < 1 ? 1 : 0), { "text-anchor": "end", "font-size": 11, style: "font-variant-numeric:tabular-nums" });
  }
  S("line", { x1: L, x2: W - Rt, y1: H - B, y2: H - B, stroke: cssVar("--axis") }, svg);
  for (let g = Math.ceil(aMin / 10) * 10; g <= aMax; g += 10) svgText(svg, xs(g), H - B + 16, g, { "text-anchor": "middle", "font-size": 11 });
  svgText(svg, (L + W - Rt) / 2, H - 3, "Age", { "text-anchor": "middle", "font-size": 11 });
  svgText(svg, 4, 10, TESTS[k].unit, { "font-size": 11 });
  // band 20th-80th
  const up = rows.map(r => `${xs(r.age)},${ys(r.p80)}`).join(" L"), dn = rows.slice().reverse().map(r => `${xs(r.age)},${ys(r.p20)}`).join(" L");
  S("path", { d: `M${up} L${dn} Z`, fill: cssVar("--band"), opacity: 0.85 }, svg);
  S("path", { d: "M" + rows.map(r => `${xs(r.age)},${ys(r.p50)}`).join(" L"), fill: "none", stroke: cssVar("--s1"), "stroke-width": 2, "stroke-linejoin": "round" }, svg);
  // direct label for median
  const lastR = rows[rows.length - 1];
  const youNearEnd = t && xs(clamp(a, aMin, aMax)) > W - Rt - 90 && Math.abs(ys(t.v) - ys(lastR.p50)) < 18;
  if (!youNearEnd) svgText(svg, xs(aMax) - 4, ys(lastR.p50) - 6, "50th", { "text-anchor": "end", "font-size": 11, fill: cssVar("--text-2") });
  // crosshair
  const cross = S("line", { y1: T, y2: H - B, stroke: cssVar("--axis"), "stroke-width": 1, opacity: 0 }, svg);
  const cdot = S("circle", { r: 4, fill: cssVar("--s1"), stroke: cssVar("--surface"), "stroke-width": 2, opacity: 0 }, svg);
  // you
  if (t) {
    const ax = xs(clamp(a, aMin, aMax)), ay = ys(t.v), flip = ax > W - Rt - 90;
    S("circle", { cx: ax, cy: ay, r: 7, fill: tierColor(t.p), stroke: cssVar("--surface"), "stroke-width": 2 }, svg);
    S("circle", { cx: ax, cy: ay, r: 9, fill: "none", stroke: cssVar("--text"), "stroke-width": 1.5 }, svg);
    svgText(svg, flip ? ax - 13 : ax + 13, ay + 4, `You: ${fmt(t.v, TESTS[k].dec)}`, { fill: cssVar("--text"), "font-size": 12, "font-weight": 600, "text-anchor": flip ? "end" : "start" });
  }
  const hit = S("rect", { x: L, y: T, width: W - L - Rt, height: H - T - B, fill: "transparent" }, svg);
  hit.addEventListener("mousemove", e => {
    const pt = svg.createSVGPoint(); pt.x = e.clientX; pt.y = e.clientY;
    const p = pt.matrixTransform(svg.getScreenCTM().inverse());
    const age = clamp(Math.round(aMin + (p.x - L) / (W - L - Rt) * (aMax - aMin)), aMin, aMax), r = rows[age - aMin];
    cross.setAttribute("x1", xs(age)); cross.setAttribute("x2", xs(age)); cross.setAttribute("opacity", 1);
    cdot.setAttribute("cx", xs(age)); cdot.setAttribute("cy", ys(r.p50)); cdot.setAttribute("opacity", 1);
    const lo = Math.min(r.p20, r.p80), hi = Math.max(r.p20, r.p80), d = TESTS[k].dec;
    showTip(e, `<b>Age ${age}</b><br>Typical (50th): <b>${fmt(r.p50, d)}</b> ${TESTS[k].unit}<br>Middle 60% (20th–80th): ${fmt(lo, d)}–${fmt(hi, d)}`);
  });
  hit.addEventListener("mouseleave", () => { hideTip(); cross.setAttribute("opacity", 0); cdot.setAttribute("opacity", 0); });
  return svg;
}
function niceStep(raw) { const p = Math.pow(10, Math.floor(Math.log10(raw))), f = raw / p; return (f < 1.5 ? 1 : f < 3 ? 2 : f < 7 ? 5 : 10) * p; }

/* ---- chart 4: body-fat estimates on category scale ---- */
function bodyFatChart(R) {
  const s = R.d.sex, a = R.d.age, M = R.metrics;
  const W = 680, H = 128, L = 16, Rt = 16, xmax = s === "m" ? 40 : 50;
  const x = v => L + (W - L - Rt) * clamp(v, 0, xmax) / xmax;
  const svg = S("svg", { viewBox: `0 0 ${W} ${H}`, role: "img", "aria-label": "Body fat estimates" });
  const cats = s === "m" ? [[0,6,"Essential"],[6,14,"Athletic"],[14,18,"Fitness"],[18,25,"Average"],[25,xmax,"Obese"]]
                         : [[0,14,"Essential"],[14,21,"Athletic"],[21,25,"Fitness"],[25,32,"Average"],[32,xmax,"Obese"]];
  const [glo, ghi] = gallagherRange(s, a);
  S("rect", { x: x(glo), y: 22, width: x(ghi) - x(glo), height: 50, fill: cssVar("--t3"), opacity: 0.14 }, svg);
  svgText(svg, (x(glo) + x(ghi)) / 2, 16, `Healthy range for age ${a}: ${glo}–${ghi}%`, { "text-anchor": "middle", "font-size": 11, fill: cssVar("--text") });
  cats.forEach(([c0, c1, lab], i) => {
    if (i) S("line", { x1: x(c0), x2: x(c0), y1: 22, y2: 72, stroke: cssVar("--axis") }, svg);
    svgText(svg, (x(c0) + x(c1)) / 2, 88, lab, { "text-anchor": "middle", "font-size": 11 });
  });
  S("line", { x1: L, x2: W - Rt, y1: 72, y2: 72, stroke: cssVar("--axis") }, svg);
  for (let g = 0; g <= xmax; g += 5) svgText(svg, x(g), 104, g + "%", { "text-anchor": "middle", "font-size": 10.5 });
  const pts = [["US Navy", M.bfNavy, "--s1"], ["RFM", M.bfRfm, "--s2"], ["BMI-based", M.bfDeur, "--s3"]].filter(p => p[1] != null && isFinite(p[1]));
  pts.forEach(([lab, v, c], i) => {
    const cy = 34 + i * 14;
    const dot = S("circle", { cx: x(v), cy, r: 6, fill: cssVar(c), stroke: cssVar("--surface"), "stroke-width": 2 }, svg);
    hover(dot, () => `<b>${lab}</b>: ${fmt(v, 1)}% body fat`);
  });
  if (M.bf != null) {
    S("line", { x1: x(M.bf), x2: x(M.bf), y1: 22, y2: 76, stroke: cssVar("--text"), "stroke-width": 2 }, svg);
    svgText(svg, x(M.bf), 122, `Best estimate ${fmt(M.bf, 1)}%`, { "text-anchor": "middle", "font-size": 11.5, fill: cssVar("--text"), "font-weight": 600 });
  }
  const wrap = document.createElement("div");
  wrap.innerHTML = `<div class="legend">${pts.map(([lab, v, c]) => `<span><i style="background:var(${c})"></i>${lab}: ${fmt(v, 1)}%</span>`).join("")}<span><i class="line" style="background:var(--text)"></i>Best estimate (${M.bfBasis})</span></div>`;
  wrap.appendChild(svg);
  return wrap;
}

/* ---- chart 5: heart-rate zones ---- */
function hrZones(R) {
  const M = R.metrics, rhr = R.d.rhr, max = M.hrMax;
  const pct = [0.5, 0.6, 0.7, 0.8, 0.9, 1.0];
  const bpm = pct.map(p => rhr ? rhr + (max - rhr) * p : max * p); // Karvonen if RHR known
  const names = ["Recovery", "Endurance", "Aerobic", "Threshold", "Max effort"];
  const W = 680, H = 78, L = 0;
  const svg = S("svg", { viewBox: `0 0 ${W} ${H}`, role: "img", "aria-label": "Heart-rate training zones" });
  const x = v => L + (W - L) * (v - bpm[0]) / (bpm[5] - bpm[0]);
  for (let i = 0; i < 5; i++) {
    const x0 = x(bpm[i]), x1 = x(bpm[i + 1]), fill = cssVar("--z" + (i + 1));
    const r = S("rect", { x: x0 + (i ? 1 : 0), y: 0, width: x1 - x0 - (i ? 1 : 0) - (i < 4 ? 1 : 0), height: 34, rx: 3, fill }, svg);
    const ink = i < 2 ? cssVar("--z-ink-light") : "#ffffff";
    svgText(svg, (x0 + x1) / 2, 15, `Zone ${i + 1} · ${names[i]}`, { "text-anchor": "middle", fill: ink, "font-size": 11.5, "font-weight": 600 });
    svgText(svg, (x0 + x1) / 2, 28, `${Math.round(bpm[i])}–${Math.round(bpm[i + 1])} bpm`, { "text-anchor": "middle", fill: ink, "font-size": 11 });
    hover(r, () => `<b>Zone ${i + 1}: ${names[i]}</b><br>${Math.round(bpm[i])}–${Math.round(bpm[i + 1])} bpm<br>${Math.round(pct[i]*100)}–${Math.round(pct[i+1]*100)}% of ${rhr ? "heart-rate reserve" : "max HR"}`);
  }
  svgText(svg, 0, 54, rhr ? `Karvonen method: resting ${rhr} + % of reserve (${Math.round(max - rhr)} bpm)` : "Percent of estimated max HR (add resting HR for Karvonen zones)", { "font-size": 11 });
  svgText(svg, W, 54, `Est. max HR ${Math.round(max)} bpm (Tanaka: 208 − 0.7 × age)`, { "font-size": 11, "text-anchor": "end" });
  return svg;
}

function bandStripSVG(bands, v, fv) {
  const W = 200, H = 40, pad = 5, lo = bands[0][0], hi = bands[bands.length - 1][1];
  const x = u => pad + (W - 2 * pad) * (clamp(u, lo, hi) - lo) / (hi - lo);
  let out = `<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="Rating bands; marker shows your value">`;
  let lastLab = -99;
  bands.forEach(([a, b, t, name], i) => {
    const x0 = x(a), x1 = x(b), T = TIERS[t];
    const rng = i === 0 ? `below ${fv(b)}` : i === bands.length - 1 ? `${fv(a)} and above` : `${fv(a)}${/[+−-]/.test(fv(a) + fv(b)) ? " to " : "–"}${fv(b)}`;
    out += `<rect x="${x0 + (i ? 1 : 0)}" y="8" width="${Math.max(0.5, x1 - x0 - (i ? 1 : 0) - (i < bands.length - 1 ? 1 : 0))}" height="12" rx="2" style="fill:var(--${T.cls})" opacity="0.9" data-tip="<b>${T.icon ? T.icon + " " : ""}${name || T.label}</b><br>${rng}"></rect>`;
    if (i > 0 && x0 - lastLab >= 24) { out += `<text x="${x0}" y="33" text-anchor="middle" font-size="10" style="fill:var(--text-2)">${fv(a)}</text>`; lastLab = x0; }
  });
  const mx = x(v);
  // marker ignores the mouse so the band underneath still shows its tooltip
  out += `<g style="pointer-events:none"><line x1="${mx}" x2="${mx}" y1="3" y2="25" style="stroke:var(--surface)" stroke-width="5"/>`
       + `<line x1="${mx}" x2="${mx}" y1="3" y2="25" style="stroke:var(--text)" stroke-width="2"/>`
       + `<path d="M${mx-5},0 L${mx+5},0 L${mx},6 Z" style="fill:var(--text)"/></g></svg>`;
  return out;
}
