// 캔버스 위 HTML 글자 층: 글자, 버튼, 창.
// 수정 지시서 5: 버튼·창의 모양은 draw.js의 부품 함수로 그린 그림을 HTML 요소 안에 넣는다 (캔버스와 같은 모양).
// 누르기·aria-label·터치는 HTML이 맡는다.
(function () {
  const HG = (window.HG = window.HG || {});
  const root = () => document.getElementById('ui');
  const T = () => HG.ui.T;
  const D = () => HG.ui.draw;
  const { ease } = HG.util;

  function el(tag, cls, style, parent, text) {
    const e = document.createElement(tag);
    if (cls) e.className = cls;
    if (style) Object.assign(e.style, style);
    if (text != null) e.textContent = text;
    (parent || root()).appendChild(e);
    return e;
  }
  function layer(z) { return el('div', 'layer', { zIndex: z || 1 }); }

  // ---------- 움직이는 부품 목록 (main.js가 매 프레임 HG.ui.tick을 부름) ----------
  const live = new Set();
  function tick(dt) {
    for (const p of live) {
      if (!p.el.isConnected) { live.delete(p); continue; }
      p.tick(dt);
    }
  }

  // 부품 그림 캔버스: (x, y, w, h) 자리에 놓고, draw(ctx)는 (0,0)~(w,h) 좌표로 그린다. pad = 빛·그림자 여유
  function partCanvas(parent, x, y, w, h, pad) {
    pad = pad || 0;
    const k = Math.min(4, Math.max(1, HG.ui.pxRatio || window.devicePixelRatio || 1));
    const cv = el('canvas', 'part', { left: x - pad + 'px', top: y - pad + 'px', width: w + pad * 2 + 'px', height: h + pad * 2 + 'px' }, parent);
    cv.width = Math.ceil((w + pad * 2) * k); cv.height = Math.ceil((h + pad * 2) * k);
    const ctx = cv.getContext('2d');
    cv.paint = (fn) => {
      ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.clearRect(0, 0, cv.width, cv.height);
      ctx.setTransform(k, 0, 0, k, pad * k, pad * k);
      fn(ctx);
    };
    return cv;
  }

  // 글자를 캔버스에 그리는 상자 (2026-12-06 삼성 인터넷 다크 모드가 밝은 바탕 위 HTML 글자색을 연분홍으로 바꿔서).
  // rows: [{ text, font(CSS), color, lineH, align:'left'|'right', top }] — 낱말 단위로 줄을 나눔 (word-break: keep-all과 같게)
  // 놓인 자리에서 보통 블록처럼 크기를 차지한다(부모 상자가 글자 크기에 맞춰짐). set(rows, maxW) → {w, h}
  function textCanvas(parent, style) {
    const cv = el('canvas', null, Object.assign({ display: 'block' }, style || {}), parent);
    const k = Math.min(4, Math.max(1, HG.ui.pxRatio || window.devicePixelRatio || 1));
    const ctx = cv.getContext('2d');
    const wrap = (str, maxW) => {
      const out = [];
      for (const para of String(str).split('\n')) {
        let cur = '';
        for (const w of para.split(' ')) {
          const t = cur ? cur + ' ' + w : w;
          if (ctx.measureText(t).width <= maxW || !cur) cur = t; else { out.push(cur); cur = w; }
          while (ctx.measureText(cur).width > maxW && cur.length > 1) { // 너무 긴 낱말은 글자 단위로
            let n = cur.length - 1; while (n > 1 && ctx.measureText(cur.slice(0, n)).width > maxW) n--;
            out.push(cur.slice(0, n)); cur = cur.slice(n);
          }
        }
        out.push(cur);
      }
      return out;
    };
    cv.set = (rows, maxW) => {
      const laid = rows.map((r) => { ctx.font = r.font; const lines = wrap(r.text, maxW); return { r, lines, w: Math.max(0, ...lines.map((l) => ctx.measureText(l).width)) }; });
      const w = Math.ceil(Math.min(maxW, Math.max(1, ...laid.map((x) => x.w)))) + 1;
      const h = Math.ceil(laid.reduce((s, x) => s + (x.r.top || 0) + x.lines.length * x.r.lineH, 0));
      cv.style.width = w + 'px'; cv.style.height = h + 'px'; cv.width = Math.ceil(w * k); cv.height = Math.ceil(h * k);
      ctx.setTransform(k, 0, 0, k, 0, 0); ctx.textBaseline = 'middle';
      let y = 0;
      for (const x of laid) {
        y += x.r.top || 0; ctx.font = x.r.font; ctx.fillStyle = x.r.color; ctx.textAlign = x.r.align === 'right' ? 'right' : 'left';
        for (const l of x.lines) { ctx.fillText(l, x.r.align === 'right' ? w : 0, y + x.r.lineH / 2 + 1); y += x.r.lineH; }
      }
      return { w, h };
    };
    return cv;
  }

  // 누르기 상태 공통: 0.08초 동안 3px 내려가고, 떼면 0.1초에 제자리 + 103% → 100%
  function pressable(b, st, onClick) {
    const B = () => T().button;
    b.addEventListener('pointerdown', (e) => {
      HG.sfx.unlock();
      if (st.disabled) { HG.sfx.play('nope'); return; }
      st.down = true; HG.sfx.play('button');
    });
    const up = () => { if (st.down) { st.down = false; st.bounce = 1; } };
    b.addEventListener('pointerup', up); b.addEventListener('pointerleave', up); b.addEventListener('pointercancel', up);
    b.addEventListener('click', (e) => { e.stopPropagation(); if (st.disabled) return; onClick(b); });
    st.step = (dt) => {
      const target = st.down ? 1 : 0, T0 = st.down ? B().pressT : B().releaseT;
      const prev = st.press;
      st.press = target > st.press ? Math.min(1, st.press + dt / T0) : Math.max(0, st.press - dt / T0);
      if (st.bounce > 0) st.bounce = Math.max(0, st.bounce - dt / B().releaseT);
      const sc = 1 + (B().bounce - 1) * Math.sin(Math.PI * (1 - st.bounce)) * (st.bounce > 0 ? 1 : 0);
      b.style.transform = (b._baseTransform || '') + ' scale(' + sc.toFixed(3) + ')';
      return prev !== st.press;
    };
  }

  // 버튼 뒤 빛 한 장 (가장 밝을 때 모양). 투명도는 CSS 애니메이션 hgGlow (glowLo ↔ glowHi, 주기 glowT)
  let glowCss = false;
  function glowLayer(parent, w, h, pad) {
    const B = T().button, c = T().color;
    if (!glowCss) {
      glowCss = true;
      el('style', null, null, document.head).textContent =
        '@keyframes hgGlow{from{opacity:' + B.glowLo + '}to{opacity:' + B.glowHi + '}}' +
        '.hgGlow{animation:hgGlow ' + (B.glowT / 2) + 's ease-in-out infinite alternate;will-change:opacity}';
    }
    const g = partCanvas(parent, 0, 0, w, h, pad);
    g.classList.add('hgGlow');
    g.style.animationDelay = (-Math.random() * B.glowT).toFixed(2) + 's';
    g.paint((ctx) => {
      const r = Math.max(4, h / 2 - 4);
      ctx.shadowColor = D().rgba(c.glow, 1); ctx.shadowBlur = B.glowBlur;
      D().rr(ctx, 0, 0, w, h, r); ctx.fillStyle = D().rgba(c.glow, 1); ctx.fill();
    });
    return g;
  }

  // ---------- button 주/보조 버튼 ----------
  // (cx = 가운데 x, y = 위). o: { kind: 'primary'|'secondary', icon: true(▶), h, disabled, aria, glow(주 버튼 기본 true) }
  function button(parent, label, cx, y, onClick, w, o) {
    o = o || {};
    const kind = o.kind || 'primary', BT = T().button[kind];
    w = w || BT.w; const h = o.h || BT.h, pad = 16;
    const b = el('button', 'pbtn abs', { left: cx - w / 2 + 'px', top: y + 'px', width: w + 'px', height: h + 'px' }, parent);
    b.setAttribute('aria-label', o.aria || label);
    // 숨쉬는 빛 (주 버튼): 빛만 따로 한 번 그려 두고 CSS 투명도로 숨쉬게 한다 (수정 지시서 6 — 버튼은 매 프레임 다시 그리지 않음)
    const glowOn = kind === 'primary' && o.glow !== false;
    const glowCv = glowOn ? glowLayer(b, w, h, pad) : null;
    const cv = partCanvas(b, 0, 0, w, h, pad);
    const st = { press: 0, bounce: 0, down: false, disabled: !!o.disabled, t: 0, label };
    const paint = () => {
      if (glowCv) glowCv.style.display = st.disabled ? 'none' : '';
      cv.paint((ctx) => D().button(ctx, 0, 0, w, h, { kind, label: st.label, font: o.font, icon: kind === 'primary' && o.icon !== false, press: st.press, glow: 0, disabled: st.disabled }));
    };
    pressable(b, st, () => onClick());
    const part = { el: b, tick(dt) { if (st.step(dt)) paint(); } };
    live.add(part); paint();
    b.setDisabled = (v) => { st.disabled = !!v; b.setAttribute('aria-disabled', v ? 'true' : 'false'); paint(); };
    b.setLabel = (s) => { st.label = s; b.setAttribute('aria-label', s); paint(); };
    return b;
  }

  // ---------- roundButton 동그라미 ----------
  // (cx, cy) = 가운데, d = 지름. o: { aria, off(), lamp(), badge(), label, dim, disabled }
  // 누르는 자리는 최소 40×40
  function roundButton(parent, icon, cx, cy, d, onClick, o) {
    o = o || {};
    const hit = Math.max(T().touch, d), pad = 8;
    const b = el('button', 'pbtn abs', { left: cx - hit / 2 + 'px', top: cy - hit / 2 + 'px', width: hit + 'px', height: hit + 'px', borderRadius: '50%' }, parent);
    const cv = partCanvas(b, (hit - d) / 2, (hit - d) / 2, d, d, pad);
    const st = { press: 0, bounce: 0, down: false, disabled: !!o.disabled };
    const paint = () => cv.paint((ctx) => {
      D().roundButton(ctx, d / 2, d / 2, d, {
        icon: b.icon, off: o.off && o.off(), lamp: o.lamp ? o.lamp() : null, badge: o.badge ? o.badge() : null,
        label: o.label, dim: o.dim, lock: o.lock, done: o.done, press: st.press, disabled: st.disabled,
      });
    });
    b.icon = icon;
    b.refresh = () => { if (o.aria) b.setAttribute('aria-label', typeof o.aria === 'function' ? o.aria() : o.aria); paint(); };
    pressable(b, st, () => onClick(b));
    // 켜짐/꺼짐이 다른 곳(일시정지 창 등)에서 바뀌어도 모양을 맞춘다
    const key = () => String(o.off && o.off()) + '|' + String(o.lamp && o.lamp());
    let last = '';
    live.add({ el: b, tick(dt) { const k = key(); if (k !== last) { last = k; b.refresh(); } else if (st.step(dt)) paint(); } });
    b.refresh();
    return b;
  }

  // ---------- 창 (panel + ribbon + 문구 + 버튼) ----------
  // spec: { x, y, w, h, ribbon, msg, msgY, buttons: [{ label, fn, kind, y, w, h }], glow: 'red', lamps: n, lampsY }
  // 반환한 층의 close()로 위로 올라가며 사라짐
  // 수정 53: 뒤로 가기는 맨 위 창의 L.back()을 부름. spec.back이 없으면 단추가 하나일 때 그 단추
  const wins = [];
  const topWin = () => { while (wins.length && !wins[wins.length - 1].isConnected) wins.pop(); return wins[wins.length - 1] || null; };
  function win(z, spec) {
    const A = T().anim, c = T().color;
    const L = layer(z || 40);
    L.classList.add('clickable');
    const dim = el('div', 'abs hgDim', { left: 0, top: 0, width: '360px', height: '640px', background: D().rgba(c.dim, T().dimA), opacity: 0, transition: 'opacity ' + A.dimIn + 's ease-out' }, L);
    const box = el('div', 'abs', {
      left: 0, top: 0, width: '360px', height: '640px', opacity: 0,
      transform: 'translateY(' + -A.panelDrop + 'px)',
      transition: 'transform ' + A.panelIn + 's cubic-bezier(0.34,1.56,0.64,1), opacity ' + A.panelIn * 0.6 + 's ease-out',
    }, L);
    const pad = 24;
    const pc = partCanvas(box, spec.x, spec.y, spec.w, spec.h, pad);
    const glow = { a: 0 };
    const paintPanel = () => pc.paint((ctx) => D().panel(ctx, 0, 0, spec.w, spec.h, glow.a > 0 ? { glow: { color: c.red, a: glow.a, blur: 22 } } : null));
    paintPanel();
    if (spec.ribbon) {
      const rh = 24, rw = 220, rc = partCanvas(box, 180 - rw / 2, spec.y - rh / 2, rw, rh, 6);
      rc.paint((ctx) => D().ribbon(ctx, rw / 2, 0, rh, spec.ribbon, { font: 'label' }));
    }
    if (spec.msg) el('div', 'txt abs', { left: spec.x + 20 + 'px', width: spec.w - 40 + 'px', top: (spec.msgY || spec.y + 36) + 'px', textAlign: 'center', font: T().fontCss('title'), lineHeight: '26px', wordBreak: 'keep-all' }, box, spec.msg);
    // 성공: 램프가 하나씩 초록으로 켜짐
    let lampState = null;
    if (spec.lamps) {
      const n = spec.lamps, lw = Math.min(spec.w - 60, n * 12.5 + 18), lc = partCanvas(box, 180 - lw / 2, spec.lampsY, lw, 22, 8);
      lampState = { n, on: 0, clock: 0.35, flash: new Array(n).fill(0), cv: lc, w: lw };
    }
    const paintLamps = () => { const s = lampState; s.cv.paint((ctx) => D().lamps(ctx, 0, 0, s.w, 22, s.n, s.on, s.flash)); };
    if (lampState) paintLamps();
    (spec.buttons || []).forEach((bt) => button(box, bt.label, 180, bt.y, bt.fn, bt.w || 220, { kind: bt.kind, h: bt.h, icon: bt.icon }));
    let t = 0;
    live.add({
      el: L, tick(dt) {
        t += dt;
        if (spec.glow && t < 1) { glow.a = 0.85 * Math.sin(Math.PI * Math.min(1, t)); paintPanel(); }
        else if (spec.glow && glow.a) { glow.a = 0; paintPanel(); }
        const s = lampState;
        if (s) {
          let ch = false;
          if (s.on < s.n) { s.clock -= dt; if (s.clock <= 0) { s.flash[s.on] = 1; s.on++; s.clock = 0.12; HG.sfx.play('unlock'); ch = true; } }
          for (let i = 0; i < s.n; i++) if (s.flash[i] > 0) { s.flash[i] = Math.max(0, s.flash[i] - dt / T().lamp.flashT); ch = true; }
          if (ch) paintLamps();
        }
      },
    });
    requestAnimationFrame(() => requestAnimationFrame(() => { dim.style.opacity = 1; box.style.opacity = 1; box.style.transform = 'translateY(0)'; }));
    const only = (spec.buttons || []).length === 1 ? spec.buttons[0].fn : null;
    L.back = spec.back || only; wins.push(L);
    L.close = () => {
      const i = wins.indexOf(L); if (i >= 0) wins.splice(i, 1);
      box.style.transition = 'transform ' + A.panelOut + 's ease-out, opacity ' + A.panelOut + 's ease-out';
      box.style.transform = 'translateY(' + -A.panelRise + 'px)'; box.style.opacity = 0; dim.style.opacity = 0;
      setTimeout(() => L.remove(), A.panelOut * 1000);
    };
    L.box = box;
    return L;
  }

  // 화면을 읽어 주는 기능용 버튼 (보이지 않음, 터치는 아래 캔버스가 받음)
  function ariaButton(parent, label, x, y, w, h, onClick) {
    const b = el('button', 'pbtn abs', { left: x + 'px', top: y + 'px', width: w + 'px', height: h + 'px', pointerEvents: 'none', opacity: 0 }, parent);
    b.setAttribute('aria-label', label);
    b.addEventListener('click', (e) => { e.stopPropagation(); onClick(); });
    return b;
  }

  // CSS도 토큰 값을 쓰게 한다
  function applyTokens() {
    const c = T().color, s = document.documentElement.style;
    for (const k in c) s.setProperty('--' + k, c[k]);
    s.setProperty('--glassA', D().rgba(c.glass, T().glassA));
  }

  Object.assign(HG.ui, { el, layer, button, roundButton, win, topWin, partCanvas, textCanvas, ariaButton, tick, applyTokens });
  HG.ui.clear = () => { root().innerHTML = ''; };
  void ease;
})();
