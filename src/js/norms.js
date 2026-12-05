"use strict";
/* Published normative data and the per-test percentile functions (TESTS). */

/* ============================== norm tables ============================== */
const band = (age, edges) => { let i = 0; while (i < edges.length && age >= edges[i]) i++; return Math.max(0, i - 1); };

// Push-ups: Canadian Society for Exercise Physiology (CSEP-PATH / CPAFLA).
// Lower bounds of Fair, Good, Very good, Excellent. Men = standard push-ups, women = knee push-ups.
const PUSH_EDGES = [0, 20, 30, 40, 50, 60];
const PUSH = {
  m: [[18,23,29,39],[17,22,29,36],[12,17,22,30],[10,13,17,25],[7,10,13,21],[5,8,11,18]],
  f: [[12,18,25,33],[10,15,21,30],[8,13,20,27],[5,11,15,24],[2,7,11,21],[2,5,12,17]],
};
// 1-minute sit-ups: YMCA / ACSM norms. Lower bounds of Poor, Below avg, Average, Above avg, Good, Excellent.
const SIT_EDGES = [0, 26, 36, 46, 56, 66];
const SIT = {
  m: [[25,31,35,39,44,50],[22,29,31,35,40,46],[17,23,27,30,35,42],[13,18,22,25,29,36],[9,13,17,21,28,32],[7,11,15,19,24,29]],
  f: [[18,25,29,33,37,44],[13,21,25,29,33,40],[7,15,19,23,27,34],[5,10,14,18,22,28],[3,7,10,13,18,25],[2,5,11,14,17,24]],
};
// VO2max (ml/kg/min) 50th percentile by age: FRIEND registry treadmill data (Kaminsky et al. 2015), approx. SDs.
const VO2_MED = {
  m: [[20,49.5],[25,48.0],[35,42.4],[45,37.8],[55,32.6],[65,28.2],[75,24.4],[85,20.6],[95,17]],
  f: [[20,38.5],[25,37.6],[35,30.2],[45,26.7],[55,23.4],[65,20.0],[75,18.3],[85,16.6],[95,15]],
};
const VO2_SD = { m: [[25,9],[75,6]], f: [[25,8],[75,4.5]] };
const vo2Med = (s, a) => interp(VO2_MED[s], a);
// Grip strength (kg) medians and SDs, approximated from Dodds et al. 2014 (PLoS ONE, 12 UK studies, n=49,964).
const GRIP_MED = {
  m: [[20,46],[30,50],[40,49],[50,46],[60,41],[70,35],[80,29],[90,23]],
  f: [[20,29],[30,31],[40,30],[50,28],[60,24],[70,20],[80,16],[90,13]],
};
const GRIP_SD = { m: [[30,8.5],[80,7]], f: [[30,5.5],[80,4.5]] };
// One-leg stand (s, 120 s cap), men and women combined: Morioka et al. 2012 (Curr Gerontol Geriatr Res,
// n=1,241 Japanese people aged 2-92), decade means and SDs read from Figure 3, placed at mid-decade.
const BAL_OPEN = { mean: [[16,118],[25,119],[35,118.5],[45,110],[55,101.5],[65,62.5],[75,35.5],[85,9],[95,5]],
                   sd:   [[16,6.5],[25,5.5],[35,7],[45,19],[55,19.5],[65,30.5],[75,15],[85,6],[95,4.5]] };
const BAL_CLOSED = { mean: [[16,93],[25,79],[35,61],[45,55],[55,36.5],[65,27],[75,16],[85,3],[95,1]],
                     sd:   [[16,32],[25,34],[35,34],[45,31],[55,21.5],[65,14.5],[75,9.5],[85,2.8],[95,1.2]] };
const BAL_CAP = 120;
// A time at the 120 s cap scores as the share of people below it, so it's a lower bound on your percentile.
const balPct = N => (v, s, a) => 100 * Phi((Math.min(v, BAL_CAP) - interp(N.mean, a)) / interp(N.sd, a));
// Pull-ups: no large population norm study exists; anchors approximated from military / fitness test data.
const PULL = { m: [[0,0],[1,10],[4,30],[8,50],[12,70],[16,85],[22,96],[30,99.5]],
               f: [[0,0],[1,45],[3,65],[6,82],[10,93],[15,99.5]] };
const pullAgeFactor = a => interp([[29,1],[35,0.9],[45,0.75],[55,0.6],[65,0.45],[80,0.35]], a);

/* ============================== tests ============================== */
// pct(value, sex, age) -> 0..100 percentile vs. same age & sex; better: "high" | "low"
const TESTS = {
  vo2: {
    about: "VO₂max is the most oxygen your body can use during all-out exercise, the standard measure of aerobic (cardio) fitness. Higher is better, and it's one of the strongest predictors of how long people live.",
    name: "VO₂max (estimated)", short: "VO₂max", unit: "ml/kg/min", cat: "cardio", better: "high",
    range: [5, 90], dec: 1,
    pct: (v, s, a) => 100 * Phi((v - vo2Med(s, a)) / interp(VO2_SD[s], a)),
    src: "FRIEND registry, Kaminsky et al. 2015",
  },
  rhr: {
    about: "How many times your heart beats per minute at complete rest. A lower resting rate usually means a stronger, more efficient heart and better aerobic fitness.",
    name: "Resting heart rate", short: "Resting HR", unit: "bpm", cat: "cardio", better: "low",
    range: [25, 140], dec: 0,
    pct: (v, s, a) => 100 * (1 - Phi((v - (s === "m" ? 70 : 73)) / 10.5)),
    src: "NHANES population distribution (Ostchega et al. 2011)",
  },
  pushups: {
    about: "Push-ups measure upper-body muscular endurance in the chest, shoulders, arms and core. In middle-aged men, being able to do more push-ups is linked to lower heart-disease risk.",
    name: "Push-ups", short: "Push-ups", unit: "reps", cat: "strength", better: "high",
    range: [0, 120], dec: 0,
    pct: (v, s, a) => { const r = PUSH[s][band(a, PUSH_EDGES)];
      return interp([[0,0],[r[0],20],[r[1],40],[r[2],60],[r[3],80],[r[3]*1.6,98.5]], v); },
    src: "CSEP Physical Activity, Fitness & Lifestyle Approach",
  },
  pullups: {
    about: "Pull-ups measure upper-body pulling strength relative to your body weight, mainly the back and arms. They're hard for most people, so even a few is a solid result.",
    name: "Pull-ups", short: "Pull-ups", unit: "reps", cat: "strength", better: "high",
    range: [0, 60], dec: 0,
    pct: (v, s, a) => { const f = pullAgeFactor(a); return interp(PULL[s].map(([x, p]) => [x * f, p]), v); },
    src: "Approximate; military & fitness-test data (no large population norms)",
  },
  situps: {
    about: "The 1-minute sit-up test measures how many times your abdominal and hip muscles can repeat a movement quickly. It's a standard part of YMCA and military fitness tests.",
    name: "Sit-ups (1 min)", short: "Sit-ups", unit: "reps", cat: "strength", better: "high",
    range: [0, 100], dec: 0,
    pct: (v, s, a) => { const r = SIT[s][band(a, SIT_EDGES)];
      return interp([[0,0],[r[0],8],[r[1],25],[r[2],40],[r[3],55],[r[4],70],[r[5],90],[r[5]*1.35,99]], v); },
    src: "YMCA / ACSM 1-minute sit-up norms",
  },
  grip: {
    about: "Grip strength is how hard you can squeeze with one hand. It's a simple stand-in for overall muscle strength and a well-established predictor of health and longevity, especially as you age.",
    name: "Grip strength", short: "Grip", unit: "kg", cat: "strength", better: "high",
    range: [0, 100], dec: 1,
    pct: (v, s, a) => 100 * Phi((v - interp(GRIP_MED[s], a)) / interp(GRIP_SD[s], a)),
    src: "Dodds et al. 2014 normative grip data",
  },
  srt: {
    about: "The sitting-rising test checks whether you can get down to the floor and back up without support. It combines leg strength, flexibility, balance and coordination, and low scores are linked to higher mortality in middle-aged and older adults.",
    name: "Sitting-rising test", short: "Sit-rise", unit: "/ 10", cat: "mobility", better: "high",
    range: [0, 10], dec: 1,
    pct: (v, s, a) => { const sh = Math.max(0, a - 45) * 0.05;
      return interp([[0,0],[3-sh,10],[5-sh,30],[6.5-sh,50],[8-sh,70],[9.5-sh,90],[10,99]], v); },
    src: "Brito, Araújo et al. 2012 (Eur J Prev Cardiol)",
  },
  balance: {
    about: "How long you can stand on one leg with your eyes closed, a measure of static balance. Without sight, your body has to rely on the inner ear and the sense of position in your feet and joints. Balance declines steadily with age, and poor balance is linked to falls and higher mortality.",
    name: "One-leg stand, eyes closed", short: "Balance (eyes closed)", unit: "s", cat: "mobility", better: "high",
    range: [0, BAL_CAP], dec: 0, pct: balPct(BAL_CLOSED),
    src: "Morioka et al. 2012 (Curr Gerontol Geriatr Res); 1,241 Japanese people aged 2–92, men and women combined",
  },
  balanceOpen: {
    about: "How long you can stand on one leg with your eyes open, a measure of static balance. Most adults under 50 reach the 120 second limit, so this version mainly separates people over about 60. Poor balance is linked to falls and higher mortality.",
    name: "One-leg stand, eyes open", short: "Balance (eyes open)", unit: "s", cat: "mobility", better: "high",
    range: [0, BAL_CAP], dec: 0, pct: balPct(BAL_OPEN),
    src: "Morioka et al. 2012 (Curr Gerontol Geriatr Res); 1,241 Japanese people aged 2–92, men and women combined",
  },
};
const getPct = (k, v, s, a) => clamp(TESTS[k].pct(v, s, a), 0.5, 99.5);
function valueAt(k, p, s, a) { // invert pct by bisection
  const t = TESTS[k]; let [lo, hi] = t.range; const inc = t.better !== "low";
  for (let i = 0; i < 50; i++) {
    const mid = (lo + hi) / 2, pm = t.pct(mid, s, a);
    if ((pm < p) === inc) lo = mid; else hi = mid;
  }
  return (lo + hi) / 2;
}
const CATS = {
  body:     { name: "Body composition" },
  cardio:   { name: "Cardio fitness" },
  strength: { name: "Strength & endurance" },
  mobility: { name: "Balance & mobility" },
};
