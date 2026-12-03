// 연·월 한 덩어리 버튼 + 롤러 선택기 (일진·좋은 날 공통).
// 원래 연·월 select는 숨겨 두고, 확인하면 값을 넣고 change를 보내서 기존 달력 코드가 그대로 처리하게 한다.
(() => {
  const H = 40;  // 롤러 한 칸 높이(px), CSS와 같아야 함
  let cur = null;  // 열려 있는 선택기 { pop, btn }

  function close(focusBtn) {
    if (!cur) return;
    const { pop, btn } = cur;
    cur = null;
    pop.remove();
    btn.setAttribute("aria-expanded", "false");
    document.removeEventListener("pointerdown", outside, true);
    if (focusBtn) btn.focus();
  }
  function outside(e) { if (cur && !cur.pop.contains(e.target) && !cur.btn.contains(e.target)) close(false); }

  function show(sy, sm, ttl, btn) {
    const cols = [[sy, "연도"], [sm, "월"]].map(([sel, name]) => ({ sel, name, opts: [...sel.options], i: Math.max(0, sel.selectedIndex) }));
    const pop = document.createElement("div");
    pop.className = "ymp";
    pop.setAttribute("role", "dialog");
    pop.setAttribute("aria-label", "연도와 월 선택");
    pop.innerHTML = '<div class="ymp-cols"><div class="ymp-band" aria-hidden="true"></div>' +
      cols.map((c, k) => '<div class="ymp-col" data-k="' + k + '" tabindex="0" role="listbox" aria-label="' + c.name + '"><div class="ymp-pad"></div>' +
        c.opts.map((o, i) => '<div class="ymp-it" role="option" data-i="' + i + '">' + o.text + "</div>").join("") + '<div class="ymp-pad"></div></div>').join("") +
      '</div><p class="ymp-hint">가운데 연도를 누르면 직접 입력할 수 있어요</p>' +
      '<div class="ymp-act"><button type="button" class="no">취소</button><button type="button" class="ok">확인</button></div>';
    ttl.append(pop);
    cur = { pop, btn };
    btn.setAttribute("aria-expanded", "true");

    const els = [...pop.querySelectorAll(".ymp-col")];
    const mark = (k) => {
      const c = cols[k];
      els[k].querySelectorAll(".ymp-it").forEach((it, i) => { it.classList.toggle("on", i === c.i); it.setAttribute("aria-selected", String(i === c.i)); });
    };
    const go = (k, i, smooth) => {
      cols[k].i = Math.max(0, Math.min(cols[k].opts.length - 1, i));
      els[k].scrollTo({ top: cols[k].i * H, behavior: smooth ? "smooth" : "auto" });
      mark(k);
    };
    els.forEach((el, k) => {
      go(k, cols[k].i, false);
      let t = 0;
      el.addEventListener("scroll", () => {
        if (el.querySelector(".ymp-in")) return;
        const i = Math.round(el.scrollTop / H);
        if (i !== cols[k].i && i >= 0 && i < cols[k].opts.length) { cols[k].i = i; mark(k); }
        clearTimeout(t); t = setTimeout(() => { if (Math.abs(el.scrollTop - cols[k].i * H) > 1) go(k, cols[k].i, true); }, 140);
      }, { passive: true });
      el.addEventListener("click", (e) => {
        const it = e.target.closest(".ymp-it");
        if (!it || e.target.closest(".ymp-in")) return;
        const i = +it.dataset.i;
        if (k === 0 && i === cols[0].i) edit(it); else go(k, i, true);
      });
      el.addEventListener("keydown", (e) => {
        if (e.target.closest(".ymp-in")) return;
        if (e.key === "ArrowDown" || e.key === "ArrowUp") { e.preventDefault(); go(k, cols[k].i + (e.key === "ArrowDown" ? 1 : -1), true); }
        else if (e.key === "Enter" && k === 0) edit(el.querySelectorAll(".ymp-it")[cols[0].i]);
      });
    });

    // 가운데(활성) 연도를 누르면 그 자리에서 숫자 입력
    function edit(it) {
      const c = cols[0], before = it.textContent;
      it.innerHTML = '<input class="ymp-in" type="text" inputmode="numeric" maxlength="4" aria-label="연도 직접 입력">';
      const inp = it.firstChild;
      inp.value = parseInt(c.opts[c.i].value, 10);
      inp.focus(); inp.select();
      let done = false;
      const finish = (ok) => {
        if (done) return;
        done = true;
        const y = parseInt(inp.value, 10);
        it.textContent = before;
        if (ok && !isNaN(y)) {
          const vals = c.opts.map((o) => parseInt(o.value, 10));
          const lo = vals[0], hi = vals[vals.length - 1];
          const yy = Math.max(lo, Math.min(hi, y));  // 범위 밖은 가까운 끝으로
          go(0, vals.indexOf(yy), false);
        }
        els[0].focus();
      };
      inp.addEventListener("keydown", (e) => {
        e.stopPropagation();
        if (e.key === "Enter") { e.preventDefault(); finish(true); }
        else if (e.key === "Escape") { e.preventDefault(); finish(false); }
      });
      inp.addEventListener("input", () => { inp.value = inp.value.replace(/\D/g, ""); });
      inp.addEventListener("blur", () => finish(true));
    }

    pop.querySelector(".no").addEventListener("click", () => close(true));
    pop.querySelector(".ok").addEventListener("click", () => {
      const inp = pop.querySelector(".ymp-in");
      if (inp) inp.blur();  // 입력 중이면 먼저 반영
      // 스크롤 이벤트가 늦게 와도(관성 스크롤 등) 지금 가운데 있는 값으로 확정
      cols.forEach((c, k) => { c.i = Math.max(0, Math.min(c.opts.length - 1, Math.round(els[k].scrollTop / H))); });
      cols.forEach((c) => { c.sel.value = c.opts[c.i].value; c.sel.dispatchEvent(new Event("change")); });
      close(true);
    });
    pop.addEventListener("keydown", (e) => { if (e.key === "Escape") { e.preventDefault(); close(true); } });
    document.addEventListener("pointerdown", outside, true);
    els[0].focus({ preventScroll: true });
  }

  for (const [yi, mi, gi] of [["selY", "selM", "grid"], ["gSelY", "gSelM", "gGrid"]]) {
    const sy = document.getElementById(yi), sm = document.getElementById(mi), grid = document.getElementById(gi);
    if (!sy || !sm) continue;
    const ttl = sy.closest(".ttl");
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "ym";
    btn.setAttribute("aria-haspopup", "dialog");
    btn.setAttribute("aria-expanded", "false");
    btn.innerHTML = '<span class="ym-y"></span><span class="ym-m"></span>';
    ttl.append(btn);
    const txt = (s) => (s.options[s.selectedIndex] || {}).text || "";
    const label = () => {
      btn.children[0].textContent = txt(sy);
      btn.children[1].textContent = txt(sm);
      btn.setAttribute("aria-label", txt(sy) + " " + txt(sm) + ", 연도와 월 선택");
    };
    // 달력이 다시 그려질 때마다(달 이동·스와이프 등) 글자를 맞춤
    if (grid) new MutationObserver(label).observe(grid, { childList: true });
    sy.addEventListener("change", label);
    sm.addEventListener("change", label);
    label();
    btn.addEventListener("click", () => { if (cur) close(false); else show(sy, sm, ttl, btn); });
  }
})();
