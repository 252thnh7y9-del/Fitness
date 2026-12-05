"use strict";
/* "Load example": builds one believable random person.
   Body size comes from typical adult averages; all fitness results come from the page's own norm
   tables, driven by one hidden fitness level so the results fit together (fit people do well on
   most tests, unfit people on few). */

const randn = () => { // standard normal (Box-Muller)
  let u = 0, v = 0; while (!u) u = Math.random(); while (!v) v = Math.random();
  return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v);
};
const rnd = (mean, sd, lo, hi) => clamp(mean + sd * randn(), lo, hi);
const roundTo = (x, step) => Math.round(x / step) * step;

function randomPerson(units) {
  const sex = Math.random() < 0.5 ? "m" : "f", m = sex === "m";
  const age = Math.round(rnd(45, 15, 18, 80));
  const fit = rnd(0, 1, -2.2, 2.2); // hidden fitness level, in standard deviations

  // ---- body (cm, kg) ----
  const h = rnd(m ? 176 : 162.5, m ? 7 : 6.5, m ? 158 : 147, m ? 198 : 183);
  const bmi = rnd(26.5 - 1.3 * fit + 0.03 * (age - 45), 3.5, 18.5, 39);
  const w = bmi * (h / 100) ** 2;
  const whtr = clamp(0.40 + (bmi - 20) * 0.011 + (age - 30) * 0.0008 + (m ? 0.01 : 0) + 0.02 * randn(), 0.38, 0.72);
  const waist = whtr * h;
  const neck = m ? rnd(38 + (bmi - 25) * 0.5, 1.3, 33, 47) : rnd(32.5 + (bmi - 25) * 0.4, 1.1, 28.5, 41);
  const hip = Math.max(waist + 2, m ? rnd(98 + (bmi - 25) * 1.6, 3, 85, 130) : rnd(101 + (bmi - 25) * 1.9, 3.5, 85, 140));

  // ---- fitness: each test = shared fitness level + its own noise, read from the norm tables ----
  const pctFor = () => clamp(100 * Phi(0.75 * fit + 0.66 * randn()), 3, 97);
  const val = k => valueAt(k, pctFor(), sex, age);
  const vo2 = val("vo2");
  const runMin = clamp(483 / Math.max(vo2 - 3.5, 12), 8.5, 30); // ACSM 1.5-mile equation, inverted
  const knees = !m && Math.random() < 0.7;                      // most women test knee push-ups
  const push = val("pushups") * (m ? 1 : knees ? 1 : 1 / 1.6);   // women's norms are knee push-ups
  const activity = fit > 1 ? "1.725" : fit > 0.2 ? "1.55" : fit > -0.8 ? "1.375" : "1.2";

  const imp = units === "imperial", r1 = x => String(Math.round(x * 10) / 10);
  const len = cm => imp ? r1(roundTo(cm / 2.54, 0.25)) : r1(roundTo(cm, 0.5));
  const o = {
    sex, age: String(age), units, activity,
    weight: imp ? String(Math.round(w / 0.45359237)) : r1(w),
    waist: len(waist), neck: len(neck), hip: len(hip),
    rhr: String(Math.round(val("rhr"))),
    pushups: String(Math.round(push)), pushType: m || !knees ? "toes" : "knees",
    pullups: String(Math.max(0, Math.round(val("pullups")))),
    situps: String(Math.round(val("situps"))),
    grip: String(roundTo(val("grip"), 0.5)),
    srt: String(clamp(roundTo(val("srt"), 0.5), 0, 10)),
    balance: String(clamp(Math.round(val("balance")), 1, BAL_CAP)), balType: "closed",
    run: (sec => `${Math.floor(sec / 60)}:${String(sec % 60).padStart(2, "0")}`)(Math.round(runMin * 60)),
    hFt: "", hIn: "", hCm: "",
  };
  if (imp) { const ti = Math.round(h / 2.54); o.hFt = String(Math.floor(ti / 12)); o.hIn = String(ti % 12); }
  else o.hCm = String(Math.round(h));
  return o;
}
