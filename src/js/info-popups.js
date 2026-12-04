"use strict";
/* Help popups for form fields: each (i) button carries its text in data-info. */

const infoPop = $("infoPop");
let infoBtn = null; // the button whose popup is open

function closeInfo() {
  if (!infoBtn) return;
  infoBtn.setAttribute("aria-expanded", "false");
  infoPop.hidden = true;
  infoBtn = null;
}
function openInfo(btn) {
  closeInfo();
  infoBtn = btn;
  btn.setAttribute("aria-expanded", "true");
  infoPop.textContent = btn.dataset.info;
  infoPop.hidden = false;
  // place below the button, kept inside the viewport; flip above if there is no room below
  const b = btn.getBoundingClientRect(), p = infoPop.getBoundingClientRect();
  let x = clamp(b.left - 12, 8, innerWidth - p.width - 8), y = b.bottom + 8;
  if (y + p.height > innerHeight - 8) y = Math.max(8, b.top - p.height - 8);
  infoPop.style.left = x + "px"; infoPop.style.top = y + "px";
}

document.addEventListener("click", e => {
  const btn = e.target.closest("button.info");
  if (btn) { btn === infoBtn ? closeInfo() : openInfo(btn); return; }
  if (!e.target.closest("#infoPop")) closeInfo();
});
document.addEventListener("keydown", e => { if (e.key === "Escape" && infoBtn) { const b = infoBtn; closeInfo(); b.focus(); } });
addEventListener("resize", closeInfo);
addEventListener("scroll", closeInfo, true); // capture: also catches the scrolling form panel
