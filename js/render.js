"use strict";
/* Builds the results page (cards, tiles, tables) from compute() output. */

/* (i) button for a card's corner; the note's text (HTML allowed) opens in the shared help popup. */
function escAttr(t) { return t.replace(/&/g, "&amp;").replace(/"/g, "&quot;").replace(/</g, "&lt;").replace(/>/g, "&gt;"); }
function cornerInfo(...notesHtml) {
  const tmp = document.createElement("div"), parts = [];
  for (const h of notesHtml) if (h) { tmp.innerHTML = h; parts.push(tmp.textContent.trim()); }
  if (!parts.length) return "";
  return `<button type="button" class="info corner" data-info="${escAttr(parts.join("\n\n"))}" aria-label="More information" aria-expanded="false">i</button>`;
}

/* Plain-language summary shown first in each metric card's (i) popup, keyed by card title. */
const CARD_ABOUT = {
  "Body fat (best estimate)":
    "The percentage of your body weight that is fat. This is the page's best estimate, combining the US Navy and RFM tape-measure methods.",
  "Body fat: US Navy method":
    "A tape-measure formula developed by the US Navy that estimates body fat from your height and your neck and waist measurements (plus hips for women).",
  "Body fat: Relative Fat Mass (RFM)":
    "Relative Fat Mass estimates body fat from just your height and waist. It was designed to be simple and was checked against DXA body scans.",
  "Body Mass Index":
    "Body Mass Index is your weight divided by your height squared. It's a quick screen for weight-related health risk, but it can't tell muscle from fat.",
  "Waist-to-height ratio":
    "Your waist measurement divided by your height, a simple indicator of belly fat. Keeping your waist under half your height is linked to lower heart and diabetes risk.",
  "Waist circumference":
    "Your waist size on its own. A larger waist reflects more belly (visceral) fat, which carries more health risk than fat stored elsewhere.",
  "Waist-to-hip ratio":
    "Your waist divided by your hips. It shows how much of your fat sits around your middle rather than your hips; more around the middle means higher risk.",
  "Body Roundness Index":
    "The Body Roundness Index estimates how round your body is from your waist and height, as a proxy for body and belly fat. Both very low and high values are linked to higher mortality.",
  "ABSI z-score":
    "A Body Shape Index measures how large your waist is for your height and weight, capturing belly fat that BMI misses. The z-score compares you with US adults of your age and sex; higher means a larger waist than typical.",
  "Lean mass / fat mass":
    "Your weight split into lean mass and fat mass. Lean mass is everything except fat: muscle, bone, organs and water.",
  "Fat-free mass index":
    "Fat-free mass index is your lean mass adjusted for height, a measure of how muscular you are. It lets people of different heights be compared fairly.",
  "Weight at healthy body fat":
    "An estimate of what you would weigh at a healthy body-fat level for your age if you kept all your current lean mass.",
  "Estimated max heart rate":
    "The highest heart rate you can reach during all-out effort, estimated from your age. It's used to set the heart-rate training zones above.",
  "Resting heart rate":
    "How many times your heart beats per minute at complete rest. A lower resting rate usually means a stronger, more efficient heart and better aerobic fitness.",
  "VO₂max (estimated)":
    "VO₂max is the most oxygen your body can use during all-out exercise, the standard measure of aerobic (cardio) fitness. Higher is better, and it's one of the strongest predictors of how long people live.",
  "Peak aerobic capacity":
    "Your VO₂max expressed in METs, multiples of the energy you use at rest. Doctors often use METs from exercise tests to judge heart health.",
  "Fitness age":
    "The age at which a typical person has the same VO₂max as you. A fitness age below your real age means your cardio fitness is better than average for your age.",
  "Basal metabolic rate":
    "The calories your body burns at complete rest just to stay alive: breathing, circulation, and keeping your organs running.",
  "Daily calorie needs":
    "Your estimated total calories burned per day, including activity. Eating about this much keeps your weight stable.",
};

function bandTile(label, value, unit, bands, v, badgeLabel, note, fv) {
  const band = bandAt(bands, v), T = TIERS[band[2]];
  return `<div class="tile">${cornerInfo(CARD_ABOUT[label], note)}<div class="k">${label}</div><div class="v">${value}${unit ? ` <small>${unit}</small>` : ""}</div>
    ${bandStripSVG(bands, v, fv)}
    <div style="margin-top:2px"><span class="badge ${T.cls}">${T.icon ? T.icon + " " : ""}${badgeLabel || band[3] || T.label}</span></div></div>`;
}

/* ============================== render ============================== */
let normKey = null;
function metricTile(label, value, unit, score, badgeLabel, note) {
  return `<div class="tile">${cornerInfo(CARD_ABOUT[label], note)}<div class="k">${label}</div><div class="v">${value}${unit ? ` <small>${unit}</small>` : ""}</div>
    ${score != null ? meter(score) + `<div style="margin-top:6px">${badge(score, badgeLabel)}</div>` : badgeLabel ? `<div><span class="badge tn">${badgeLabel}</span></div>` : ""}</div>`;
}
function render() {
  const d = readInputs(); save();
  const out = $("results");
  if (d.age == null) {
    out.innerHTML = `<div class="card"><h2>Start with your age</h2><p class="sub">Enter at least your age and sex, then any measurements or test results you have. Or press <b>Load example</b>.</p>${tierKey()}</div>`;
    return;
  }
  const R = compute(d), M = R.metrics, imp = d.imp;
  const kg = v => imp ? fmt(v / 0.45359237, 0) + " lb" : fmt(v, 1) + " kg";
  out.innerHTML = "";
  const card = html => { const c = document.createElement("div"); c.className = "card"; c.innerHTML = html; out.appendChild(c); return c; };

  // ---- overview ----
  const catTiles = Object.entries(CATS).map(([k, c]) => R.cats[k] != null
    ? metricTile(c.name, Math.round(R.cats[k]), "/ 100", R.cats[k])
    : `<div class="tile"><div class="k">${c.name}</div><div class="v" style="color:var(--text-2)">–</div><div class="note">No data entered</div></div>`).join("");
  card(`<div class="hero">
      <div><div class="k" style="color:var(--text-2);font-size:13px">Overall health &amp; fitness score</div>
        ${R.overall != null ? `<div class="hero-num">${Math.round(R.overall)}<span> / 100</span></div><div style="margin:8px 0">${badge(R.overall)}</div>${meter(R.overall)}` : `<div class="empty">Add measurements or test results.</div>`}
        ${M.fitAge != null ? `<div style="margin-top:12px;font-size:13px">Fitness age: <b style="font-size:18px">${M.fitAge}</b> <span style="color:var(--text-2)">(actual ${d.age})</span></div>` : ""}
      </div>
      <div class="tiles">${catTiles}</div>
    </div>
    <p class="sub" style="margin:12px 0 0">Scores are roughly the percentile you'd rank at among people of your age and sex. Each category averages its tests; the overall score averages the categories you filled in. ${tierKey()}</p>`);

  // ---- percentile chart ----
  const tk = Object.keys(R.tests);
  if (tk.length) {
    const c = card(`<h2>Fitness percentiles</h2><p class="sub">Where each result ranks among people your age and sex. Hover a bar for details.</p>`);
    c.appendChild(percentileChart(R));
    const det = document.createElement("details");
    det.innerHTML = `<summary>Show as table</summary><table><thead><tr><th>Test</th><th>Result</th><th>Typical for you (50th)</th><th>Percentile</th><th>Rating</th></tr></thead><tbody>${
      tk.map(k => { const t = R.tests[k]; return `<tr><td>${TESTS[k].name}</td><td class="num">${k === "pushups" ? t.raw + " reps" : valStr(k, t.v)}</td><td class="num">${valStr(k, valueAt(k, 50, d.sex, d.age))}</td><td class="num">${ord(t.p)}</td><td>${badge(t.p)}</td></tr>`; }).join("")}</tbody></table>`;
    c.appendChild(det);

    // ---- test cards ----
    const tc = card(`<h2>Test details</h2><p class="sub">The colored strip shows the rating bands for your age and sex; the black marker is you. Hover a band to see its range.</p><div class="tests"></div>`);
    const grid = tc.querySelector(".tests");
    for (const k of tk) {
      const t = R.tests[k], el = document.createElement("div"); el.className = "test";
      const shown = k === "pushups" ? `${t.raw} <small>reps</small>` : `${fmt(t.v, TESTS[k].dec)} <small>${TESTS[k].unit}</small>`;
      el.innerHTML = `<div class="test-head"><b>${TESTS[k].name}</b><span class="test-tags">${badge(t.p)}${cornerInfo(TESTS[k].about, t.note, `Norms: ${TESTS[k].src}`)}</span></div><div class="val">${shown} <small>· ${ord(t.p)} percentile</small></div>`;
      el.appendChild(bulletStrip(k, t, d.sex, d.age));
      grid.appendChild(el);
    }

    // ---- age norm chart ----
    if (!normKey || !R.tests[normKey]) normKey = R.tests.vo2 ? "vo2" : tk[0];
    const nc = card(`<h2>You vs. age norms</h2><p class="sub">How the typical result changes with age for your sex, and where you sit. Most source tables stop around age 65–70 (VO₂max data reaches the late 70s); past that, the oldest group’s values are carried forward.</p>
      <div class="chart-controls"><label style="flex-direction:row;align-items:center;gap:8px">Test <select id="normSel">${Object.keys(TESTS).map(k => `<option value="${k}" ${k === normKey ? "selected" : ""}>${TESTS[k].name}${R.tests[k] ? "" : " (no result)"}</option>`).join("")}</select></label></div>
      <div class="legend"><span><i class="line" style="background:var(--s1)"></i>Median (50th percentile)</span><span><i style="background:var(--band)"></i>20th–80th percentile</span><span><i style="background:var(--text);border-radius:50%"></i>You (colored by rating)</span></div>
      <div id="normChart"></div>`);
    const drawNorm = () => { const h = nc.querySelector("#normChart"); h.innerHTML = ""; h.appendChild(ageNormChart(normKey, R)); };
    nc.querySelector("#normSel").addEventListener("change", e => { normKey = e.target.value; drawNorm(); });
    drawNorm();
  }

  // ---- body composition ----
  if (M.bmi != null || M.whtr != null || M.bf != null) {
    const tiles = [], B = BODY_BANDS, S_ = d.sex;
    const cmU = v => imp ? +(v / 2.54).toFixed(1) + "" : fmt(v, 0);
    if (M.bf != null) {
      const bb = B.bf(S_, d.age), [glo, ghi] = gallagherRange(S_, d.age);
      const bfNote = `Green = healthy range for your age (${glo}–${ghi}%, Gallagher 2000). `;
      tiles.push(bandTile("Body fat (best estimate)", fmt(M.bf, 1), "%", bb, M.bf, null, bfNote + `ACE category: ${aceCategory(S_, M.bf)}. Based on ${M.bfBasis}.`, v => fmt(v, 0)));
      if (M.bfNavy != null) tiles.push(bandTile("Body fat: US Navy method", fmt(M.bfNavy, 1), "%", bb, M.bfNavy, null, `ACE category: ${aceCategory(S_, M.bfNavy)}. Height, waist and neck${S_ === "f" ? ", hips" : ""} (Hodgdon &amp; Beckett 1984).`, v => fmt(v, 0)));
      if (M.bfRfm != null) tiles.push(bandTile("Body fat: Relative Fat Mass (RFM)", fmt(M.bfRfm, 1), "%", bb, M.bfRfm, null, `ACE category: ${aceCategory(S_, M.bfRfm)}. ${S_ === "m" ? 64 : 76} − 20 × height ÷ waist (Woolcott &amp; Bergman 2018; checked against DXA scans).`, v => fmt(v, 0)));
    }
    if (M.bmi != null) tiles.push(bandTile("Body Mass Index", fmt(M.bmi, 1), "kg/m²", B.bmi, M.bmi, bmiCat(M.bmi), `WHO categories; lowest mortality at 20–25 (Global BMI Mortality Collaboration 2016). Healthy weight for your height: ${kg(M.healthyW[0])}–${kg(M.healthyW[1])}.`, v => +v.toFixed(1) + ""));
    if (M.whtr != null) tiles.push(bandTile("Waist-to-height ratio", fmt(M.whtr, 2), "", B.whtr, M.whtr, null, "Ashwell 2012: 0.4–0.5 healthy, 0.5–0.6 increased risk, 0.6+ high risk.", v => fmt(v, 2)));
    if (d.waist != null) {
      const [t1, t2] = S_ === "m" ? [94, 102] : [80, 88];
      tiles.push(bandTile("Waist circumference", imp ? fmt(d.waist / 2.54, 1) : fmt(d.waist, 1), imp ? "in" : "cm", B.waist(S_), d.waist, null,
        `WHO: increased risk above ${cmU(t1)}, substantially increased above ${cmU(t2)} ${imp ? "in" : "cm"}.`, cmU));
    }
    if (M.whr != null) { const cut = S_ === "m" ? 0.90 : 0.85; tiles.push(bandTile("Waist-to-hip ratio", fmt(M.whr, 2), "", B.whr(S_), M.whr, null, `WHO: at or above ${cut} means substantially increased risk.`, v => fmt(v, 2))); }
    if (M.bri != null) tiles.push(bandTile("Body Roundness Index", fmt(M.bri, 2), "", B.bri, M.bri, null, "Bands follow mortality by BRI group; lowest at 4.45–5.46, higher at both ends (Zhang et al. 2024, JAMA Netw Open).", v => +v.toFixed(2) + ""));
    if (M.absiZ != null) { const g = absiGroup(M.absiZ);
      tiles.push(bandTile("ABSI z-score", (M.absiZ >= 0 ? "+" : "−") + Math.abs(M.absiZ).toFixed(2), "", B.absiz, M.absiZ, null,
        `ABSI ${M.absi.toFixed(5)} vs. reference ${M.absiMean.toFixed(5)} ± ${M.absiSd.toFixed(5)} (${S_ === "m" ? "men" : "women"}, age ${M.absiAge === 85 ? "85+" : M.absiAge}; Krakauer &amp; Krakauer 2012, NHANES 1999–2004). A reference risk group, not a diagnosis or a personal probability of death.`, v => (v > 0 ? "+" : v < 0 ? "−" : "") + Math.abs(v).toFixed(3))); }
    if (M.lbm != null) tiles.push(metricTile("Lean mass / fat mass", kg(M.lbm), "", null, `Fat mass: ${kg(M.fatMass)}`, "Both numbers come from your body-fat estimate and your weight."));
    if (M.ffmiN != null) tiles.push(bandTile("Fat-free mass index", fmt(M.ffmiN, 1), "kg/m²", B.ffmi(S_), M.ffmiN, null, "Typical: men 18–20, women 14–17. Above ~25 (men) is rare without drugs (Kouri 1995).", v => +v.toFixed(1) + ""));
    if (M.targetW != null) tiles.push(metricTile("Weight at healthy body fat", kg(M.targetW), "", null, `${fmt(M.targetBF, 0)}% body fat`, "Target is the lower-middle of the healthy body-fat range for your age and sex (Gallagher 2000)."));
    const c = card(`<h2>Body composition</h2><p class="sub">Estimated from your measurements. Tape-measure methods are typically within ±3–4% body fat of lab (DXA) results.</p>`);
    if (M.bf != null) c.appendChild(bodyFatChart(R));
    c.insertAdjacentHTML("beforeend", `<div class="tiles wide" style="margin-top:14px">${tiles.join("")}</div>`);
  }

  // ---- heart & energy ----
  {
    const tiles = [];
    tiles.push(metricTile("Estimated max heart rate", Math.round(M.hrMax), "bpm", null, null, "Tanaka et al. 2001; individual values vary ±10 bpm."));
    if (d.rhr) { const p = getPct("rhr", d.rhr, d.sex, d.age); tiles.push(metricTile("Resting heart rate", d.rhr, "bpm", p, d.rhr < 50 ? "Athletic" : d.rhr < 60 ? "Excellent" : d.rhr < 70 ? "Good" : d.rhr < 80 ? "Average" : d.rhr <= 100 ? "Elevated" : "High (>100)")); }
    if (M.vo2 != null) tiles.push(metricTile("VO₂max (estimated)", fmt(M.vo2, 1), "ml/kg/min", R.tests.vo2.p, null, `From ${M.vo2Src}.`));
    if (M.mets != null) tiles.push(metricTile("Peak aerobic capacity", fmt(M.mets, 1), "METs", null, null, "Each 1-MET gain is linked to ~13–15% lower mortality (Kodama et al. 2009, JAMA)."));
    if (M.fitAge != null) tiles.push(metricTile("Fitness age", M.fitAge, "years", null, typeof M.fitAge === "number" ? (M.fitAge < d.age ? `${d.age - M.fitAge} years younger` : M.fitAge > d.age ? `${M.fitAge - d.age} years older` : "Same as your age") : null, "Concept from Nes et al. 2013; uses FRIEND registry VO₂max medians by age."));
    if (M.bmr != null) tiles.push(metricTile("Basal metabolic rate", Math.round(M.bmr), "kcal/day", null, null, M.bmrKatch != null ? `Avg of Mifflin-St Jeor (${Math.round(M.bmrMifflin)}) and Katch-McArdle (${Math.round(M.bmrKatch)}).` : "Mifflin-St Jeor equation."));
    if (M.tdee != null) tiles.push(metricTile("Daily calorie needs", Math.round(M.tdee), "kcal/day", null, null, `To lose ~0.5 kg (1 lb)/week: about ${Math.round(M.tdee - 500)} kcal/day.`));
    const c = card(`<h2>Heart &amp; energy</h2><p class="sub">Heart-rate training zones and metabolic estimates.</p>`);
    const zonesInfo = cornerInfo(
      "Heart-rate ranges for training, from easy (Recovery) to all-out (Max effort). Each range trains your body in a different way.",
      d.rhr ? `Karvonen method: resting ${d.rhr} + % of reserve (${Math.round(M.hrMax - d.rhr)} bpm). The zones are 50–60, 60–70, 70–80, 80–90 and 90–100% of that reserve.`
            : "Percent of estimated max HR (50–60, 60–70, 70–80, 80–90 and 90–100%). Add your resting heart rate for Karvonen zones.",
      `Est. max HR ${Math.round(M.hrMax)} bpm (Tanaka: 208 − 0.7 × age). Individual values vary by about ±10 bpm.`);
    c.classList.add("has-corner");
    c.insertAdjacentHTML("afterbegin", zonesInfo); // (i) in the section's top-right corner
    c.appendChild(hrZones(R));
    c.insertAdjacentHTML("beforeend", `<div class="tiles" style="margin-top:14px">${tiles.join("")}</div>`);
  }

  // ---- flags ----
  if (R.flags.length) {
    const ic = { warn: "<b style='color:var(--t0)'>▼</b>", good: "<b style='color:var(--t3)'>★</b>", info: "<b style='color:var(--accent)'>●</b>" };
    card(`<h2>What the research says about your results</h2><ul class="flags" style="list-style:none;padding:0">${R.flags.map(([k, t]) => `<li>${ic[k]} ${t}</li>`).join("")}</ul>`);
  }

  // ---- method ----
  card(`<h2>Methods &amp; sources</h2>
  <ul class="sources">
    <li><b>Body fat:</b> US Navy circumference method (Hodgdon &amp; Beckett 1984); Relative Fat Mass, RFM (Woolcott &amp; Bergman 2018, Sci Rep); BMI-based (Deurenberg et al. 1991). Healthy ranges by age: Gallagher et al. 2000 (Am J Clin Nutr). Categories: American Council on Exercise.</li>
    <li><b>Waist:</b> waist-to-height ratio (Ashwell et al. 2012, Obes Rev); WHO waist circumference &amp; waist-to-hip cut-offs (2008); Body Roundness Index (Thomas et al. 2013; Zhang et al. 2024); A Body Shape Index z-score from Table S1 of Krakauer &amp; Krakauer 2012 (PLoS ONE), NHANES 1999–2004 smoothed values by single year of age and sex (85+ uses the combined group). Groups: very low &lt; −0.868, low −0.868 to &lt; −0.272, average −0.272 to &lt; +0.229, high +0.229 to +0.798, very high &gt; +0.798.</li>
    <li><b>Cardio:</b> max HR (Tanaka et al. 2001); VO₂max from HR ratio (Uth et al. 2004) or 1.5-mile run (ACSM: 3.5 + 483 / minutes); VO₂max norms from the FRIEND registry (Kaminsky et al. 2015, Mayo Clin Proc); mortality (Mandsager et al. 2018; Kodama et al. 2009).</li>
    <li><b>Strength:</b> push-ups (CSEP-PATH norms; Yang et al. 2019); 1-min sit-ups (YMCA/ACSM); grip (Dodds et al. 2014; Leong et al. 2015); pull-ups are approximate, since no large population norm dataset exists.</li>
    <li><b>Mobility:</b> sitting-rising test (Brito et al. 2012); one-leg stand (Springer et al. 2007; Araújo et al. 2022, BJSM).</li>
    <li><b>Metabolism:</b> Mifflin-St Jeor (1990), Katch-McArdle; FFMI (Kouri et al. 1995).</li>
  </ul>
  <p class="sub" style="margin-top:10px">Percentiles are interpolated from published category tables or modeled as normal distributions around published medians, so treat them as estimates (±5–10 percentile points). This is an educational tool, not medical advice. Talk to a clinician before starting hard exercise if you have heart, joint or other health concerns.</p>`);
}
function tierKey() { return `<span class="tierkey">${TIERS.map((t, i) => `<span class="badge ${t.cls}">${t.icon ? t.icon + " " : ""}${t.label} ${t.min}${i < 4 ? "–" + TIERS[i + 1].min : "+"}</span>`).join("")}</span>`; }
