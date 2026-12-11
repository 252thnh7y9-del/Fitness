"use strict";
/* Body-composition reference data, scoring curves, ABSI reference table, and color bands. */

/* ============================== body composition ============================== */
function gallagherRange(s, a) { // healthy body-fat ranges, Gallagher et al. 2000 (Am J Clin Nutr)
  const r = { m: [[8,19],[11,21],[13,24]], f: [[21,32],[23,33],[24,35]] }[s];
  return a < 40 ? r[0] : a < 60 ? r[1] : r[2];
}
function aceCategory(s, bf) {
  const c = s === "m" ? [[2,"Essential fat"],[6,"Athletic"],[14,"Fitness"],[18,"Average"],[25,"Obese"]]
                      : [[10,"Essential fat"],[14,"Athletic"],[21,"Fitness"],[25,"Average"],[32,"Obese"]];
  let lab = "Below essential"; for (const [m, l] of c) if (bf >= m) lab = l; return lab;
}
function bfScore(s, a, bf) {
  const [lo, hi] = gallagherRange(s, a);
  return interp([[lo-7,30],[lo-3,70],[lo,88],[lo+(hi-lo)*0.35,100],[hi,72],[hi+5,40],[hi+12,15],[hi+20,3]], bf);
}
const bmiScore = b => interp([[15,10],[17,40],[18.5,70],[21,100],[24.9,85],[27,65],[30,38],[35,15],[40,3]], b);
const whtrScore = r => interp([[0.33,40],[0.40,85],[0.45,100],[0.50,78],[0.55,50],[0.60,28],[0.70,5]], r);
// BRI is a fixed function of waist-to-height ratio (Thomas et al. 2013): BRI = 364.2 − 365.5·√(1 − (WHtR/π)²).
const briFromWhtr = r => 364.2 - 365.5 * Math.sqrt(1 - (r / Math.PI) ** 2);
const ffmiScore = (s, f) => interp(s === "m" ? [[14,10],[16,25],[17.5,45],[19,62],[20.5,78],[22,90],[24,98]]
                                              : [[11,10],[12.5,25],[14,45],[15.5,62],[17,78],[18.5,90],[20,98]], f);
function bmiCat(b) { return b < 18.5 ? "Underweight" : b < 25 ? "Healthy weight" : b < 30 ? "Overweight" : b < 35 ? "Obesity class I" : b < 40 ? "Obesity class II" : "Obesity class III"; }

// Krakauer & Krakauer 2012 (PLoS ONE 7:e39504), Table S1: NHANES 1999–2004 smoothed ABSI mean & SD by age.
// Index 0 = age 2 … index 83 = age 85 (85 = original combined 85+ group). [mean, sd]
const ABSI_REF = {
  m: [[0.07890,0.00384],[0.07915,0.00384],[0.07937,0.00383],[0.07955,0.00383],[0.07964,0.00382],[0.07966,0.00382],[0.07958,0.00382]
      ,[0.07942,0.00381],[0.07917,0.00381],[0.07886,0.00381],[0.07849,0.00380],[0.07810,0.00380],[0.07772,0.00380],[0.07739,0.00379]
      ,[0.07716,0.00379],[0.07703,0.00378],[0.07702,0.00378],[0.07711,0.00378],[0.07728,0.00377],[0.07750,0.00377],[0.07777,0.00377]
      ,[0.07804,0.00376],[0.07831,0.00376],[0.07858,0.00376],[0.07882,0.00375],[0.07904,0.00375],[0.07922,0.00374],[0.07938,0.00374]
      ,[0.07951,0.00374],[0.07963,0.00373],[0.07975,0.00373],[0.07988,0.00373],[0.08000,0.00372],[0.08013,0.00372],[0.08027,0.00371]
      ,[0.08042,0.00371],[0.08057,0.00371],[0.08072,0.00370],[0.08087,0.00370],[0.08102,0.00370],[0.08117,0.00369],[0.08132,0.00369]
      ,[0.08148,0.00368],[0.08165,0.00368],[0.08183,0.00368],[0.08201,0.00367],[0.08221,0.00367],[0.08240,0.00367],[0.08260,0.00366]
      ,[0.08279,0.00366],[0.08297,0.00365],[0.08315,0.00365],[0.08334,0.00365],[0.08352,0.00364],[0.08369,0.00364],[0.08386,0.00364]
      ,[0.08403,0.00363],[0.08419,0.00363],[0.08436,0.00362],[0.08454,0.00362],[0.08471,0.00362],[0.08489,0.00361],[0.08506,0.00361]
      ,[0.08522,0.00360],[0.08537,0.00360],[0.08551,0.00360],[0.08565,0.00359],[0.08578,0.00359],[0.08591,0.00359],[0.08604,0.00358]
      ,[0.08616,0.00358],[0.08629,0.00357],[0.08641,0.00357],[0.08653,0.00357],[0.08665,0.00356],[0.08675,0.00356],[0.08685,0.00355]
      ,[0.08695,0.00355],[0.08705,0.00355],[0.08714,0.00354],[0.08723,0.00354],[0.08732,0.00354],[0.08742,0.00353],[0.08811,0.00356]],
  f: [[0.08031,0.00363],[0.08016,0.00366],[0.08001,0.00369],[0.07985,0.00372],[0.07969,0.00375],[0.07952,0.00378],[0.07935,0.00380]
      ,[0.07917,0.00383],[0.07899,0.00386],[0.07881,0.00389],[0.07863,0.00392],[0.07846,0.00395],[0.07829,0.00397],[0.07814,0.00400]
      ,[0.07799,0.00403],[0.07787,0.00406],[0.07775,0.00408],[0.07765,0.00411],[0.07757,0.00414],[0.07750,0.00416],[0.07744,0.00419]
      ,[0.07740,0.00422],[0.07737,0.00424],[0.07735,0.00427],[0.07734,0.00429],[0.07735,0.00432],[0.07736,0.00435],[0.07739,0.00437]
      ,[0.07743,0.00440],[0.07747,0.00442],[0.07752,0.00445],[0.07759,0.00447],[0.07766,0.00450],[0.07773,0.00452],[0.07782,0.00454]
      ,[0.07790,0.00457],[0.07800,0.00459],[0.07810,0.00462],[0.07820,0.00464],[0.07831,0.00466],[0.07842,0.00469],[0.07854,0.00471]
      ,[0.07866,0.00473],[0.07879,0.00476],[0.07892,0.00478],[0.07905,0.00480],[0.07919,0.00483],[0.07933,0.00485],[0.07947,0.00487]
      ,[0.07962,0.00489],[0.07977,0.00492],[0.07992,0.00494],[0.08007,0.00496],[0.08023,0.00498],[0.08039,0.00501],[0.08055,0.00503]
      ,[0.08072,0.00505],[0.08088,0.00507],[0.08105,0.00509],[0.08122,0.00511],[0.08139,0.00514],[0.08156,0.00516],[0.08174,0.00518]
      ,[0.08191,0.00520],[0.08208,0.00522],[0.08226,0.00524],[0.08243,0.00526],[0.08261,0.00528],[0.08278,0.00530],[0.08296,0.00533]
      ,[0.08313,0.00535],[0.08330,0.00537],[0.08346,0.00539],[0.08363,0.00541],[0.08380,0.00543],[0.08396,0.00545],[0.08412,0.00547]
      ,[0.08428,0.00549],[0.08444,0.00551],[0.08460,0.00553],[0.08476,0.00555],[0.08492,0.00557],[0.08508,0.00559],[0.08533,0.00528]],
};
function absiRef(s, age) { return ABSI_REF[s][clamp(Math.floor(age), 2, 85) - 2]; }
// Display groups (Wikipedia, after Krakauer & Krakauer 2012). Reference risk groups, not a diagnosis.
function absiGroup(z) {
  if (z < -0.868) return { label: "Very low", score: 90 };
  if (z < -0.272) return { label: "Low", score: 72 };
  if (z < 0.229)  return { label: "Average", score: 50 };
  if (z <= 0.798) return { label: "High", score: 30 };
  return { label: "Very high", score: 10 };
}

/* ---- colored band strips for body-composition tiles ----
   Each band: [from, to, tierIndex, name?] in ascending value order. Many body metrics are U-shaped
   (too low is also a risk), so tiers can go back down on the right. */
// The optional 4th element of a band is its category name, shown in the tooltip and on the card's badge
// (falls back to the tier name: Poor / Fair / Average / Good / Excellent).
const BODY_BANDS = {
  bf(s, a) { // Gallagher et al. 2000: underfat / healthy / overweight / obese by age & sex; ACE essential-fat floor
    const [lo, hi] = gallagherRange(s, a), e = s === "m" ? 3 : 11, mid = lo + 0.6 * (hi - lo);
    const ob = (s === "m" ? [25, 28, 30] : [39, 40, 42])[a < 40 ? 0 : a < 60 ? 1 : 2];
    const b = [[s === "m" ? 0 : 5, e, 0, "Below essential fat"]];
    if (lo - 5 > e) b.push([e, lo - 5, 2, "Underfat"]);
    b.push([Math.max(e, lo - 5), lo, 3, "Lean (slightly under healthy range)"], [lo, mid, 4, "Healthy"], [mid, hi, 3, "Healthy (upper range)"],
           [hi, ob, 2, "Overweight (over-fat)"], [ob, ob + 5, 1, "Obese"], [ob + 5, s === "m" ? 45 : 55, 0, "Obese (severe)"]);
    return b;
  },
  bmi: [[14,16,0,"Underweight"],[16,17,1,"Underweight"],[17,18.5,2,"Underweight"],[18.5,20,3,"Healthy weight"],[20,25,4,"Healthy weight"],
        [25,30,2,"Overweight"],[30,35,1,"Obesity"],[35,45,0,"Obesity"]],
  whtr: [[0.30,0.36,1,"Very slim"],[0.36,0.40,2,"Slim"],[0.40,0.46,4,"Healthy"],[0.46,0.50,3,"Healthy"],
         [0.50,0.55,2,"Increased risk"],[0.55,0.60,1,"Increased risk"],[0.60,0.75,0,"High risk"]],
  waist: s => s === "m" ? [[65,85,4,"Low risk"],[85,94,3,"Low risk"],[94,102,2,"Increased risk"],[102,112,1,"Substantially increased risk"],[112,135,0,"Substantially increased risk"]]
                        : [[55,72,4,"Low risk"],[72,80,3,"Low risk"],[80,88,2,"Increased risk"],[88,98,1,"Substantially increased risk"],[98,125,0,"Substantially increased risk"]],
  whr: s => s === "m" ? [[0.70,0.80,4,"Low risk"],[0.80,0.85,3,"Low risk"],[0.85,0.90,2,"Moderate risk"],[0.90,0.95,1,"High risk"],[0.95,1.10,0,"High risk"]]
                      : [[0.60,0.75,4,"Low risk"],[0.75,0.80,3,"Low risk"],[0.80,0.85,2,"Moderate risk"],[0.85,0.90,1,"High risk"],[0.90,1.05,0,"High risk"]],
  absiz: [[-2.5,-0.868,4,"Very low"],[-0.868,-0.272,3,"Low"],[-0.272,0.229,2,"Average"],[0.229,0.798,1,"High"],[0.798,2.5,0,"Very high"]],
  ffmi: s => s === "m" ? [[13,16,0,"Very low muscle"],[16,17.5,1,"Low muscle"],[17.5,19,2,"Average"],[19,21,3,"Above average"],[21,27,4,"High muscle"]]
                       : [[10,13,0,"Very low muscle"],[13,14,1,"Low muscle"],[14,15.5,2,"Average"],[15.5,17,3,"Above average"],[17,23,4,"High muscle"]],
};
// BRI is waist-to-height ratio on another scale, so its bands are the WHtR bands converted to BRI;
// otherwise the two cards could rate the same waist differently.
BODY_BANDS.bri = BODY_BANDS.whtr.map(([lo, hi, t, name]) => [+briFromWhtr(lo).toFixed(2), +briFromWhtr(hi).toFixed(2), t, name]);
function bandAt(bands, v) {
  for (const b of bands) if (v < b[1]) return b;
  return bands[bands.length - 1];
}
