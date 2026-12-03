// 한 달 달력(일진·좋은 날) 두 손가락 확대·축소. 확대 중엔 한 손가락으로 이동. 저장하지 않으므로 새로고침하면 100%.
(() => {
  const MAX = 3;
  for (const id of ["grid", "gGrid"]) {
    const g = document.getElementById(id);
    if (!g) continue;
    const box = document.createElement("div");
    box.className = "pz";
    g.before(box);
    box.append(g);
    let s = 1, x = 0, y = 0, pinch = null, pan = null, multi = false;
    const apply = () => {
      const w = box.clientWidth, h = box.clientHeight;
      x = Math.min(0, Math.max(w * (1 - s), x));
      y = Math.min(0, Math.max(h * (1 - s), y));
      g.style.transform = s > 1 ? `translate(${x}px, ${y}px) scale(${s})` : "";
      box.classList.toggle("zoomed", s > 1);
    };
    const mid = (t) => { const r = box.getBoundingClientRect(); return [(t[0].clientX + t[1].clientX) / 2 - r.left, (t[0].clientY + t[1].clientY) / 2 - r.top]; };
    const dist = (t) => Math.hypot(t[0].clientX - t[1].clientX, t[0].clientY - t[1].clientY);
    // 캡처 단계에서 처리: 핀치·이동 중에는 달력의 스와이프(달 넘김)로 이벤트가 가지 않게 막음
    box.addEventListener("touchstart", (e) => {
      const t = e.touches;
      if (t.length >= 2) {
        multi = true; pan = null;
        const [mx, my] = mid(t);
        pinch = { d: dist(t), s, px: (mx - x) / s, py: (my - y) / s };
      } else if (s > 1) pan = { cx: t[0].clientX, cy: t[0].clientY, x, y };
      if (multi || s > 1) e.stopPropagation();
    }, { capture: true, passive: true });
    box.addEventListener("touchmove", (e) => {
      const t = e.touches;
      if (pinch && t.length >= 2) {
        e.preventDefault();
        const [mx, my] = mid(t);
        s = Math.min(MAX, Math.max(1, pinch.s * dist(t) / pinch.d));
        x = mx - pinch.px * s; y = my - pinch.py * s;
        apply();
      } else if (pan && t.length === 1) {
        e.preventDefault();
        x = pan.x + t[0].clientX - pan.cx; y = pan.y + t[0].clientY - pan.cy;
        apply();
      }
      if (multi || s > 1) e.stopPropagation();
    }, { capture: true, passive: false });
    box.addEventListener("touchend", (e) => {
      if (multi || s > 1) e.stopPropagation();
      if (e.touches.length < 2) pinch = null;
      if (e.touches.length === 1 && s > 1) pan = { cx: e.touches[0].clientX, cy: e.touches[0].clientY, x, y };
      if (e.touches.length === 0) {
        pan = null; multi = false;
        if (s < 1.05) { s = 1; x = 0; y = 0; apply(); }
      }
    }, { capture: true, passive: true });
    box.addEventListener("touchcancel", () => { pinch = pan = null; multi = false; }, { capture: true });
    addEventListener("resize", apply);
  }
})();
