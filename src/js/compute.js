"use strict";
/* Turns inputs into metrics, test percentiles, category scores and research flags. */

/* ============================== compute ============================== */
function compute(d) {
  const R = { d, tests: {}, metrics: {}, cats: {}, flags: [] };
  const s = d.sex, a = d.age;
  if (a == null) return R;
  const h = d.height, w = d.weight, hm = h ? h / 100 : null;

  // ---- body composition ----
  const M = R.metrics;
  if (h && w) {
    M.bmi = w / (hm * hm);
    M.bfDeur = 1.2 * M.bmi + 0.23 * a - 10.8 * (s === "m" ? 1 : 0) - 5.4; // Deurenberg 1991
    M.healthyW = [18.5 * hm * hm, 24.9 * hm * hm];
    M.bmrMifflin = 10 * w + 6.25 * h - 5 * a + (s === "m" ? 5 : -161);
  }
  if (h && d.waist) {
    M.whtr = d.waist / h;
    M.bfRfm = (s === "m" ? 64 : 76) - 20 * (h / d.waist); // Woolcott & Bergman 2018
    const e = Math.pow(d.waist / (2 * Math.PI), 2) / Math.pow(0.5 * h, 2);
    M.bri = e < 1 ? 364.2 - 365.5 * Math.sqrt(1 - e) : null; // Thomas et al. 2013
  }
  if (h && d.waist && d.neck) { // US Navy, Hodgdon & Beckett 1984 (cm)
    if (s === "m" && d.waist > d.neck) M.bfNavy = 495 / (1.0324 - 0.19077 * Math.log10(d.waist - d.neck) + 0.15456 * Math.log10(h)) - 450;
    if (s === "f" && d.hip && d.waist + d.hip > d.neck) M.bfNavy = 495 / (1.29579 - 0.35004 * Math.log10(d.waist + d.hip - d.neck) + 0.22100 * Math.log10(h)) - 450;
  }
  if (d.waist && d.hip) M.whr = d.waist / d.hip;
  if (M.bmi != null && d.waist) { // A Body Shape Index: WC(m) / (BMI^(2/3) · height(m)^(1/2))
    M.absi = (d.waist / 100) / (Math.pow(M.bmi, 2 / 3) * Math.sqrt(hm));
    const [rm, rsd] = absiRef(s, a);
    M.absiMean = rm; M.absiSd = rsd; M.absiAge = clamp(Math.floor(a), 2, 85);
    M.absiZ = (M.absi - rm) / rsd;
  }
  const goodBF = [M.bfNavy, M.bfRfm].filter(x => x != null && isFinite(x));
  M.bf = goodBF.length ? mean(goodBF) : (M.bfDeur != null ? M.bfDeur : null);
  M.bfBasis = M.bfNavy != null && M.bfRfm != null ? "average of Navy & RFM" : M.bfNavy != null ? "Navy method" : M.bfRfm != null ? "RFM" : M.bf != null ? "BMI-based (least accurate)" : "";
  if (M.bf != null) M.bf = clamp(M.bf, 2, 65);
  if (M.bf != null && w) {
    M.fatMass = w * M.bf / 100; M.lbm = w - M.fatMass;
    if (hm) { M.ffmi = M.lbm / (hm * hm); M.ffmiN = M.ffmi + 6.1 * (1.8 - hm); }
    M.bmrKatch = 370 + 21.6 * M.lbm;
    const [lo, hi] = gallagherRange(s, a), tgt = lo + (hi - lo) * 0.4;
    M.targetBF = tgt; M.targetW = M.lbm / (1 - tgt / 100);
  }
  const bmr = M.bmrKatch != null && M.bmrMifflin != null ? (M.bmrKatch + M.bmrMifflin) / 2 : (M.bmrMifflin ?? M.bmrKatch);
  if (bmr != null) { M.bmr = bmr; M.tdee = bmr * d.activity; }

  const bodyParts = [];
  if (M.bf != null) bodyParts.push([bfScore(s, a, M.bf), 0.45]);
  if (M.whtr != null) bodyParts.push([whtrScore(M.whtr), 0.40]);
  if (M.bmi != null) bodyParts.push([bmiScore(M.bmi), M.bf != null ? 0.15 : 0.6]);
  if (bodyParts.length) R.cats.body = wmean(bodyParts);

  // ---- heart ----
  M.hrMax = 208 - 0.7 * a; // Tanaka et al. 2001
  if (d.run) { M.vo2 = 3.5 + 483 / d.run; M.vo2Src = "1.5-mile run (ACSM equation)"; }
  else if (d.rhr) { M.vo2 = 15.3 * M.hrMax / d.rhr; M.vo2Src = "heart-rate ratio (Uth et al. 2004); a run time is more accurate"; }
  if (M.vo2 != null) {
    M.mets = M.vo2 / 3.5;
    // fitness age: age at which the median VO2max equals yours
    const med = x => vo2Med(s, x);
    if (M.vo2 >= med(20)) M.fitAge = "≤20";
    else if (M.vo2 <= med(95)) M.fitAge = "≥95";
    else { let lo = 20, hi = 95; for (let i = 0; i < 40; i++) { const m = (lo + hi) / 2; if (med(m) > M.vo2) lo = m; else hi = m; } M.fitAge = Math.round((lo + hi) / 2); }
  }

  // ---- tests ----
  const T = R.tests, add = (k, v, note) => { if (v != null) T[k] = { v, p: getPct(k, v, s, a), note }; };
  add("vo2", M.vo2, M.vo2Src);
  add("rhr", d.rhr);
  if (d.pushups != null) {
    let v = d.pushups, note = null;
    if (s === "f" && d.pushType === "toes") { v = d.pushups * 1.6; note = `Converted to ≈${Math.round(v)} knee push-ups (women's norms use knee push-ups).`; }
    if (s === "m" && d.pushType === "knees") { v = d.pushups / 1.6; note = `Converted to ≈${Math.round(v)} standard push-ups (men's norms use standard push-ups).`; }
    add("pushups", v, note); T.pushups.raw = d.pushups;
  }
  add("pullups", d.pullups); add("situps", d.situps); add("grip", d.grip); add("srt", d.srt);
  const balKey = d.balType === "open" ? "balanceOpen" : "balance";
  add(balKey, d.balance, d.balance >= BAL_CAP ? "You reached the 120 second limit, so your true percentile may be higher." : null);

  for (const c of ["cardio", "strength", "mobility"]) {
    const parts = Object.entries(T).filter(([k]) => TESTS[k].cat === c).map(([k, t]) => [t.p, k === "vo2" ? 2 : 1]);
    if (parts.length) R.cats[c] = wmean(parts);
  }
  const cv = Object.values(R.cats);
  R.overall = cv.length ? mean(cv) : null;

  // ---- flags (research-linked observations) ----
  const F = R.flags;
  if (M.whtr != null && M.whtr >= 0.5) F.push(["warn", `Waist-to-height ratio ${fmt(M.whtr, 2)} is ≥ 0.5, the threshold linked to higher cardiometabolic risk (Ashwell et al. 2012). Aim to keep your waist under half your height.`]);
  if (d.waist && ((s === "m" && d.waist > 102) || (s === "f" && d.waist > 88))) F.push(["warn", "Waist circumference is in the WHO 'substantially increased risk' range."]);
  if (T.pushups && s === "m" && d.pushType === "toes") F.push([d.pushups > 40 ? "good" : d.pushups < 10 ? "warn" : "info", `In a 10-year study of firefighters, men who could do more than 40 push-ups had a 96% lower risk of cardiovascular events than those who could do fewer than 10 (Yang et al. 2019, JAMA Netw Open). You did ${d.pushups}.`]);
  if (T.srt) F.push([d.srt < 3.5 ? "warn" : d.srt >= 8 ? "good" : "info", `Sitting-rising scores of 0–3 were linked to 5–6 times higher mortality than scores of 8–10 in adults aged 51–80 (Brito et al. 2012). Your score: ${d.srt}.`]);
  if (T.balanceOpen && a >= 50 && d.balance < 10) F.push(["warn", "Being unable to stand on one leg for 10 seconds was linked to an 84% higher risk of death over ~7 years in people aged 51–75 (Araújo et al. 2022, BJSM)."]);
  if (T.vo2) F.push([T.vo2.p < 25 ? "warn" : T.vo2.p >= 75 ? "good" : "info", `Cardiorespiratory fitness is one of the strongest predictors of lifespan: in 122,007 patients, the lowest-fitness group had about 5 times the mortality of the highest (Mandsager et al. 2018, JAMA Netw Open). Your estimated fitness is at the ${ord(T.vo2.p)} percentile.`]);
  if (T.grip && T.grip.p < 15) F.push(["warn", "Low grip strength predicts all-cause and cardiovascular mortality; each 5 kg lower grip was linked to a 16% higher risk of death (Leong et al. 2015, PURE study, Lancet)."]);
  if (d.rhr && d.rhr > 80) F.push(["warn", "Resting heart rates above 80 bpm are associated with higher cardiovascular and all-cause mortality (Zhang et al. 2016, CMAJ meta-analysis)."]);
  if (M.ffmiN != null && s === "m" && M.ffmiN > 25.5) F.push(["info", "Normalized FFMI above ~25 is rare without performance-enhancing drugs (Kouri et al. 1995); double-check your measurements."]);
  return R;
}
