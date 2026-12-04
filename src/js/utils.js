"use strict";
/* Generic helpers: DOM access, math, formatting, normal CDF, and the five rating tiers. */

const $ = id => document.getElementById(id);
const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
const num = id => { const v = parseFloat($(id).value); return isFinite(v) ? v : null; };
const fmt = (x, d = 0) => x == null || !isFinite(x) ? "–" : x.toFixed(d);
const ord = n => { n = Math.round(n); const s = ["th","st","nd","rd"], v = n % 100; return n + (s[(v-20)%10] || s[v] || s[0]); };
const mean = a => a.length ? a.reduce((s, x) => s + x, 0) / a.length : null;
const wmean = a => { const w = a.reduce((s, x) => s + x[1], 0); return w ? a.reduce((s, x) => s + x[0]*x[1], 0) / w : null; };

function interp(points, x) {  // piecewise-linear, flat beyond ends
  if (x <= points[0][0]) return points[0][1];
  for (let i = 1; i < points.length; i++) {
    if (x <= points[i][0]) {
      const [x0, y0] = points[i-1], [x1, y1] = points[i];
      return x1 === x0 ? y1 : y0 + (y1 - y0) * (x - x0) / (x1 - x0);
    }
  }
  return points[points.length - 1][1];
}
function erf(x) { // Abramowitz-Stegun 7.1.26
  const s = Math.sign(x); x = Math.abs(x);
  const t = 1 / (1 + 0.3275911 * x);
  const y = 1 - (((((1.061405429*t - 1.453152027)*t) + 1.421413741)*t - 0.284496736)*t + 0.254829592)*t*Math.exp(-x*x);
  return s * y;
}
const Phi = z => 0.5 * (1 + erf(z / Math.SQRT2));

/* ============================== tiers ============================== */
// Only Excellent carries an icon; the other tiers are shown by color and label.
const TIERS = [
  { min: 0,  label: "Poor",      cls: "t0", icon: "" },
  { min: 20, label: "Fair",      cls: "t1", icon: "" },
  { min: 40, label: "Average",   cls: "t2", icon: "" },
  { min: 60, label: "Good",      cls: "t3", icon: "" },
  { min: 80, label: "Excellent", cls: "t4", icon: "★" },
];
const tierOf = s => { let t = TIERS[0]; for (const x of TIERS) if (s >= x.min) t = x; return t; };
const cssVar = n => getComputedStyle(document.documentElement).getPropertyValue(n).trim();
const tierColor = s => cssVar("--" + tierOf(s).cls);
const badge = (s, label) => { const t = tierOf(s); return `<span class="badge ${t.cls}">${t.icon ? t.icon + " " : ""}${label || t.label}</span>`; };
const meter = s => `<div class="meter" aria-hidden="true"><div style="width:${clamp(s,2,100)}%;background:${tierColor(s)}"></div></div>`;
