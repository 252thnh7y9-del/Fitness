"use strict";
/* Form state: unit conversion, reading inputs, saving to and loading from localStorage. */

/* ============================== state & units ============================== */
const LEN_IDS = ["waist", "neck", "hip"];
const STORE = "fitcalc.v1";
const FIELDS = ["sex","age","units","weight","hFt","hIn","hCm","activity","waist","neck","hip","rhr","pushups","pushType","pullups","situps","grip","srt","balance","balType","run"];
const EXAMPLE = { sex:"m", age:"42", units:"imperial", weight:"185", hFt:"5", hIn:"11", activity:"1.55", waist:"36", neck:"15.5", hip:"40",
                  rhr:"62", pushups:"28", pushType:"toes", pullups:"6", situps:"30", grip:"47", srt:"8", balance:"45", balType:"closed", run:"12:45" };

function applyUnitLabels() {
  const imp = $("units").value === "imperial";
  $("hImp").classList.toggle("hidden", !imp);
  $("hMet").classList.toggle("hidden", imp);
  $("wLabel").textContent = imp ? "Weight (lb)" : "Weight (kg)";
  document.querySelectorAll(".cu").forEach(el => el.textContent = el.textContent.replace(/\((in|cm)\)/, imp ? "(in)" : "(cm)"));
}
let lastUnits = "imperial";
function convertUnits() {
  const imp = $("units").value === "imperial";
  if ((imp ? "imperial" : "metric") === lastUnits) return;
  const r1 = x => Math.round(x * 10) / 10;
  if (imp) { // metric -> imperial
    const w = num("weight"); if (w != null) $("weight").value = r1(w / 0.45359237);
    const h = num("hCm"); if (h != null) { const ti = h / 2.54; let ft = Math.floor(ti / 12), inch = Math.round((ti - ft*12) * 2) / 2; if (inch >= 12) { ft++; inch = 0; } $("hFt").value = ft; $("hIn").value = inch; }
    LEN_IDS.forEach(id => { const v = num(id); if (v != null) $(id).value = r1(v / 2.54); });
  } else {
    const w = num("weight"); if (w != null) $("weight").value = r1(w * 0.45359237);
    const ft = num("hFt"), inch = num("hIn"); if (ft != null) $("hCm").value = r1((ft * 12 + (inch || 0)) * 2.54);
    LEN_IDS.forEach(id => { const v = num(id); if (v != null) $(id).value = r1(v * 2.54); });
  }
  lastUnits = imp ? "imperial" : "metric";
}
function readInputs() {
  const imp = $("units").value === "imperial";
  const L = id => { const v = num(id); return v == null ? null : imp ? v * 2.54 : v; };
  let height = null;
  if (imp) { const ft = num("hFt"), inch = num("hIn"); if (ft != null || inch != null) height = ((ft || 0) * 12 + (inch || 0)) * 2.54; }
  else height = num("hCm");
  let weight = num("weight"); if (weight != null && imp) weight *= 0.45359237;
  let run = null; const rs = $("run").value.trim();
  if (rs) { const m = rs.match(/^(\d+)(?::(\d{1,2}(?:\.\d+)?))?$/); if (m) run = +m[1] + (m[2] ? +m[2] / 60 : 0); }
  return {
    sex: $("sex").value, age: num("age"), imp, height: height > 0 ? height : null, weight,
    activity: +$("activity").value, waist: L("waist"), neck: L("neck"), hip: L("hip"),
    rhr: num("rhr"), pushups: num("pushups"), pushType: $("pushType").value, pullups: num("pullups"),
    situps: num("situps"), grip: num("grip"), srt: num("srt") != null ? clamp(num("srt"), 0, 10) : null,
    balance: num("balance") != null ? clamp(num("balance"), 0, BAL_CAP) : null, balType: $("balType").value, run: run > 0 ? run : null,
  };
}
function save() { const o = {}; FIELDS.forEach(f => o[f] = $(f).value); try { localStorage.setItem(STORE, JSON.stringify(o)); } catch (e) {} }
function load(o) {
  // Entries saved before the 120 s eyes-closed test used a different protocol (eyes open, 45 s cap), so drop that time.
  if (o.balance && !o.balType) o = { ...o, balance: "", balType: "closed" };
  FIELDS.forEach(f => { if (o[f] != null) $(f).value = o[f]; }); lastUnits = $("units").value; applyUnitLabels(); }
