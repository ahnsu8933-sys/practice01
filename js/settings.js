// 수정 45. 설정: 값 저장(HG.settings) + 설정 창(HG.settingsUI.open)
(function () {
  const HG = (window.HG = window.HG || {});
  const KEY = 'hg_v2_settings';
  const reduce = !!(window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches);
  const DEF = { music: 10, sfx: 10, vibe: true, hint: true, shake: !reduce }; // music·sfx는 0~10
  const v = Object.assign({}, DEF);
  try {
    const o = JSON.parse(localStorage.getItem(KEY) || '{}');
    for (const k in DEF) if (typeof o[k] === typeof DEF[k]) v[k] = k === 'music' || k === 'sfx' ? Math.max(0, Math.min(10, Math.round(o[k]) || 0)) : o[k];
  } catch (e) { /* 저장이 막힌 곳·깨진 값: 처음 값으로 */ }
  const apply = () => { if (HG.sfx && HG.sfx.volume) HG.sfx.volume(v.music, v.sfx); };
  HG.settings = {
    get: (k) => v[k],
    set(k, x) { if (!(k in DEF) || v[k] === x) return; v[k] = x; try { localStorage.setItem(KEY, JSON.stringify(v)); } catch (e) { /* 이번 실행 동안만 */ } apply(); },
    apply,
    // 진행 기록 지우기: 게임이 저장한 것 가운데 설정만 남기고 모두 지움
    wipe() {
      try { for (const k of Object.keys(localStorage)) if (/^hg[_.]/.test(k) && k !== KEY) localStorage.removeItem(k); } catch (e) { return false; }
      location.reload(); return true;
    },
  };

  // ---------- 설정 창 ----------
  const S = { x: 30, w: 300, z: 70, labelX: 52, iconX: 62, textX: 84, right: 308, row: 46, bar: { x: 172, w: 128, knob: 11 }, sw: { w: 52, h: 26 } };
  const T = () => HG.text.settings;
  const label = (box, y, text, icon) => HG.ui.partCanvas(box, S.x, y - 20, 150, 40, 0).paint((c) => {
    if (icon) HG.ui.draw.icon(c, icon, S.iconX - S.x, 20, 22);
    HG.ui.draw.text(c, text, (icon ? S.textX : S.labelX) - S.x, 20, [16, 700], HG.ui.T.color.cream, 'left');
  });
  function toggle(box, y, key, text, icon, after) {
    label(box, y, text, icon);
    const ui = HG.ui, K = ui.T.color, x = S.x + 14, w = S.w - 28; // 줄 전체를 눌러도 바뀜
    const b = ui.el('button', 'pbtn abs', { left: x + 'px', top: y - 21 + 'px', width: w + 'px', height: '42px' }, box);
    b.setAttribute('role', 'switch'); b.setAttribute('aria-label', text);
    const cv = ui.partCanvas(b, S.right - S.sw.w - x, 8, S.sw.w, S.sw.h, 3);
    const paint = () => { const on = v[key]; b.setAttribute('aria-checked', on); cv.paint((c) => {
      ui.draw.rr(c, 0, 0, S.sw.w, S.sw.h, 13); c.fillStyle = on ? K.green : '#3a4266'; c.fill(); c.lineWidth = 2; c.strokeStyle = K.line; c.stroke();
      c.beginPath(); c.arc(on ? S.sw.w - 13 : 13, 13, 10, 0, 7); c.fillStyle = K.cream; c.fill(); c.stroke();
    }); };
    b.addEventListener('click', (e) => { e.stopPropagation(); HG.settings.set(key, !v[key]); HG.sfx.play('tap'); paint(); if (after) after(); });
    paint();
  }
  function slider(box, y, key, text) {
    label(box, y, text, 'sound');
    const ui = HG.ui, K = ui.T.color, B = S.bar, pad = 14;
    const b = ui.el('div', 'abs clickable', { left: B.x - pad + 'px', top: y - 21 + 'px', width: B.w + pad * 2 + 'px', height: '42px', touchAction: 'none', cursor: 'pointer', outlineOffset: '-4px' }, box);
    b.tabIndex = 0; b.setAttribute('role', 'slider'); b.setAttribute('aria-label', text); b.setAttribute('aria-valuemin', 0); b.setAttribute('aria-valuemax', 10);
    const cv = ui.partCanvas(b, 0, 0, B.w + pad * 2, 42, 0);
    const paint = () => { const n = v[key], kx = pad + B.w * n / 10; b.setAttribute('aria-valuenow', n); cv.paint((c) => {
      c.lineCap = 'round'; c.lineWidth = 8; c.strokeStyle = '#0c1128'; c.beginPath(); c.moveTo(pad, 21); c.lineTo(pad + B.w, 21); c.stroke();
      if (n) { c.lineWidth = 5; c.strokeStyle = K.gold; c.beginPath(); c.moveTo(pad, 21); c.lineTo(kx, 21); c.stroke(); }
      c.beginPath(); c.arc(kx, 21, B.knob, 0, 7); c.fillStyle = n ? K.brassLight : '#7d86ad'; c.fill(); c.lineWidth = 2; c.strokeStyle = K.line; c.stroke();
    }); };
    const to = (n) => { HG.settings.set(key, Math.max(0, Math.min(10, n))); paint(); };
    const at = (e) => { const r = b.getBoundingClientRect(); to(Math.round(((e.clientX - r.left) / r.width * (B.w + pad * 2) - pad) / B.w * 10)); };
    const sample = () => { if (key === 'sfx') HG.sfx.play('match', 1); }; // 손을 떼면 그 크기로 한 번 들려줌
    let id = null;
    b.addEventListener('pointerdown', (e) => { e.stopPropagation(); HG.sfx.unlock(); id = e.pointerId; try { b.setPointerCapture(id); } catch (x) { /* 무시 */ } at(e); });
    b.addEventListener('pointermove', (e) => { if (e.pointerId === id) at(e); });
    const up = (e) => { if (e.pointerId === id) { id = null; sample(); } };
    b.addEventListener('pointerup', up); b.addEventListener('pointercancel', up);
    b.addEventListener('keydown', (e) => { const d = { ArrowRight: 1, ArrowUp: 1, ArrowLeft: -1, ArrowDown: -1 }[e.key]; if (d) { e.preventDefault(); to(v[key] + d); sample(); } });
    paint();
  }
  const line = (box, y) => HG.ui.el('div', 'abs', { left: '48px', top: y + 'px', width: '264px', height: '1px', background: HG.ui.T.color.brassDark }, box);

  function info() {
    const t = T();
    const L = HG.ui.win(S.z + 1, { x: 40, y: 200, w: 280, h: 236, ribbon: t.info, buttons: [{ label: t.close, y: 366, h: 48, w: 160, kind: 'primary', icon: false, fn: () => L.close() }] });
    HG.ui.partCanvas(L.box, 40, 200, 280, 150, 0).paint((c) => {
      const d = HG.ui.draw, K = HG.ui.T.color;
      d.text(c, HG.text.title.title, 140, 44, [24, 900], K.cream, 'center'); d.text(c, HG.text.title.sub, 140, 70, [13, 800], K.brassLight, 'center');
      if (HG.ending.seen()) HG.text.ending.credits[0].forEach((x, i) => d.text(c, x, 140, 100 + i * 20, [14, 700], K.cream, 'center')); // 엔딩을 본 사람에게만
      d.text(c, t.version + ' ' + HG.config.version + (HG.config.build ? ' · ' + HG.config.build : '') + ' · ' + innerWidth + '×' + innerHeight, 140, HG.ending.seen() ? 146 : 104, [12, 700], K.brassLight, 'center');
    });
  }
  function askWipe() {
    const t = T();
    const L = HG.ui.win(S.z + 1, { x: 40, y: 190, w: 280, h: 250, ribbon: t.wipe, msg: t.wipeAsk, msgY: 222, back: () => L.close(), buttons: [
      { label: t.wipeNo, y: 316, h: 48, w: 220, kind: 'primary', icon: false, fn: () => L.close() },
      { label: t.wipeYes, y: 376, h: 44, w: 220, kind: 'secondary', fn: () => HG.settings.wipe() },
    ] });
  }
  // o.play = 놀이 중(잠시 멈춤 창)에서 열었을 때: 소리·진동·알려 주기·흔들림만
  function open(o) {
    o = o || {}; const t = T(), ui = HG.ui, vibe = HG.haptic.supported;
    const n = vibe ? 5 : 4, h = 34 + n * S.row + 16 + (o.play ? 84 : 84 + 86), y0 = o.play ? 120 : Math.round((640 - h) / 2);
    const L = ui.win(S.z, { x: S.x, y: y0, w: S.w, h, ribbon: t.title, buttons: [{ label: t.close, y: y0 + h - 72, h: 50, w: 180, kind: 'primary', icon: false, fn: () => L.close() }] });
    const B = L.box; let y = y0 + 34 + S.row / 2;
    const next = () => { y += S.row; };
    slider(B, y, 'music', t.music); next(); slider(B, y, 'sfx', t.sfx); next();
    if (vibe) { toggle(B, y, 'vibe', t.vibe, 'vibe', () => HG.haptic.play('tool')); next(); }
    line(B, y - S.row / 2 + 4); y += 8;
    toggle(B, y, 'hint', t.hint); next(); toggle(B, y, 'shake', t.shake); next();
    if (!o.play) {
      line(B, y - S.row / 2 + 4);
      const b = y - S.row / 2 + 14;
      const met = HG.p2intro && HG.p2intro.seen.get(); // 인물 소개는 이야기에서 한 번 본 뒤에만 (미리 알게 되지 않게)
      if (met) ui.button(B, t.people, 112, b, () => { L.close(); HG.flow.peopleIntro(o.back); }, 128, { kind: 'secondary', h: 42, font: [14, 800] });
      ui.button(B, t.info, met ? 248 : 180, b, info, 128, { kind: 'secondary', h: 42, font: [14, 800] });
      for (const [x, name, color, fn] of [[48, t.move.title, ui.T.color.brassLight, () => HG.move.open()], [180, t.wipe, '#ff9a8c', askWipe]]) { // 글자 단추 둘 (수정 57: 기록 옮기기)
        const w = ui.el('button', 'pbtn abs', { left: x + 'px', top: b + 44 + 'px', width: '132px', height: '40px' }, B);
        w.setAttribute('aria-label', name);
        ui.partCanvas(w, 0, 0, 132, 40, 0).paint((c) => ui.draw.text(c, name, 66, 20, [13, 700], color, 'center'));
        w.addEventListener('click', (e) => { e.stopPropagation(); HG.sfx.play('tap'); fn(); });
      }
    }
    return L;
  }
  const gear = (parent, cx, cy, d, o) => HG.ui.roundButton(parent, 'gear', cx, cy, d, () => open(o), { aria: T().title });
  HG.settingsUI = { open, gear };
})();
