"use strict";
/* Entry point: event wiring and initial render. */

let rt;
const schedule = () => { clearTimeout(rt); rt = setTimeout(render, 120); };
$("form").addEventListener("input", e => { if (e.target.id === "units") return; schedule(); });
$("units").addEventListener("change", () => { convertUnits(); applyUnitLabels(); render(); });
$("example").addEventListener("click", () => {
  const imp = $("units").value === "imperial";
  load(EXAMPLE); $("units").value = "imperial"; lastUnits = "imperial";
  if (!imp) { $("units").value = "metric"; convertUnits(); applyUnitLabels(); }
  render();
});
$("clear").addEventListener("click", () => { FIELDS.forEach(f => { const el = $(f); if (el.tagName === "INPUT") el.value = ""; }); render(); });
document.addEventListener("mousemove", e => { const el = e.target.closest && e.target.closest("[data-tip]"); if (el) showTip(e, el.getAttribute("data-tip")); else if (e.target.closest && e.target.closest("#results .tiles")) hideTip(); });
document.addEventListener("mouseout", e => { if (e.target.closest && e.target.closest("[data-tip]") && !(e.relatedTarget && e.relatedTarget.closest && e.relatedTarget.closest("[data-tip]"))) hideTip(); });
matchMedia("(prefers-color-scheme: dark)").addEventListener("change", render);
let resizeT; addEventListener("resize", () => { clearTimeout(resizeT); resizeT = setTimeout(hideTip, 100); });
try { const s = JSON.parse(localStorage.getItem(STORE)); if (s && s.age) load(s); else load(EXAMPLE); } catch (e) { load(EXAMPLE); }
render();
