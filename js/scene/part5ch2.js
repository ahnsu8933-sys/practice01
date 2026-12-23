// 5부 2장 컷신·끝 장면 (9-1 ~ 9-6). [리마스터초안]·임시 표시는 js/part5ch2-text.js.
// 위쪽 P5SiteScreen은 2장과 3장이 함께 쓰는 화면: 걸음(step)마다 { t: 초 } 또는 { lines: 대사 }, art(c, 화면, k) 하나씩.
(function () {
  const H = window.HG, D = H.ui.draw, T = H.text.p5ch2.cut;
  const { clamp, mix, panel, softCrop } = H.p3ch1Art;
  const { drawTowerIcon, drawUnknownIcon } = H.p5ch1Art;
  const { fig, bgAt, thread, smooth } = H.p5site;
  const { drawDoor, drawRing } = H.p5ch2Art;
  const FACE = { '다온': 'daon', '너울': 'neoul', '누리': 'nuri', '솔': 'sol', '봄이': 'bomi', '정비반장': 'chief' };

  // ---------- 가로 컷신 (4초, 1.0 → 1.05) ----------
  const WIDE_CY = 286;
  // 그림 비율 (fx, fy) → 화면
  function widePos(key, k) {
    const im = H.img(key), z = mix(1, 1.05, clamp(k)), w = 360 * z, h = (im ? 360 * im.height / im.width : 203) * z;
    return (fx, fy) => ({ x: 180 - w / 2 + fx * w, y: WIDE_CY - h / 2 + fy * h, z });
  }
  function drawWide(c, key, k, extra) {
    c.fillStyle = '#070a18'; c.fillRect(0, 0, 360, 640);
    const im = H.img(key); if (!im) return;
    const bh = Math.round(360 * im.height / im.width), z = mix(1, 1.05, clamp(k)), dw = 360 * z, dh = bh * z;
    c.save();
    c.beginPath(); c.rect(0, WIDE_CY - bh / 2, 360, bh); c.clip();
    c.drawImage(im, 180 - dw / 2, WIDE_CY - dh / 2, dw, dh);
    if (extra) extra(c, widePos(key, k));
    c.restore();
    c.fillStyle = '#c9963a';
    c.fillRect(0, WIDE_CY - bh / 2 - 2, 360, 2); c.fillRect(0, WIDE_CY + bh / 2, 360, 2);
  }
  function glow(c, x, y, r, rgb, a) {
    if (a <= 0) return;
    c.save(); c.globalCompositeOperation = 'lighter';
    const g = c.createRadialGradient(x, y, 0.5, x, y, r);
    g.addColorStop(0, `rgba(${rgb},${a})`); g.addColorStop(1, `rgba(${rgb},0)`);
    c.fillStyle = g; c.beginPath(); c.arc(x, y, r, 0, Math.PI * 2); c.fill(); c.restore();
  }
  // 그림 안의 작은 조각 옮기기: 조각보다 넉넉한 하늘까지 가장자리를 흐려 옮기면 원래 자리도 함께 덮임. rect = 원본 픽셀 [x, y, w, h]
  function movePiece(c, key, at, rect, dx, dy, rot = 0) {
    const im = H.img(key), cv = im && softCrop(key, rect, 10); if (!cv) return;
    const src = window.HG_SRC && window.HG_SRC[key], W = src ? src[0] : im.width, HH = src ? src[1] : im.height;
    const p = at((rect[0] + rect[2] / 2) / W, (rect[1] + rect[3] / 2) / HH), s = 360 / W * p.z;
    c.save(); c.translate(p.x + dx, p.y + dy); if (rot) c.rotate(rot);
    c.drawImage(cv, -rect[2] * s / 2, -rect[3] * s / 2, rect[2] * s, rect[3] * s); c.restore();
  }
  // 위로 뜨는 조각: 위쪽은 그대로 올리고, bend 아래(줄기 끝)는 늘여서 아래 그림과 이어지게
  let liftCv = null;
  function liftPiece(c, key, at, rect, bend, up) {
    const im = H.img(key); if (!im) return;
    const src = window.HG_SRC && window.HG_SRC[key], W = src ? src[0] : im.width, HH = src ? src[1] : im.height, q = im.width / W;
    const [x, y, w, h] = rect, s = 360 / W * at(0, 0).z, d = up / s;
    liftCv = liftCv || document.createElement('canvas'); liftCv.width = w; liftCv.height = h;
    const g = liftCv.getContext('2d');
    g.drawImage(im, x * q, y * q, w * q, bend * q, 0, -d, w, bend);
    g.drawImage(im, x * q, (y + bend) * q, w * q, (h - bend) * q, 0, bend - d, w, h - bend + d);
    g.globalCompositeOperation = 'destination-in';
    const f = g.createLinearGradient(0, 0, w, 0);
    f.addColorStop(0, 'rgba(0,0,0,0)'); f.addColorStop(0.12, '#000'); f.addColorStop(0.9, '#000'); f.addColorStop(1, 'rgba(0,0,0,0)');
    g.fillStyle = f; g.fillRect(0, 0, w, h);
    const p = at(x / W, y / HH);
    c.drawImage(liftCv, p.x, p.y, w * s, h * s);
  }

  // ---------- 무전·대사 창 ----------
  // ???·메아리: 0.05초씩 한 글자, 쉼표·점에서 0.1초
  function typed(text, elapsed) {
    let t = 0, out = '';
    for (const ch of text) { t += ch === '…' || ch === '.' || ch === ' ' ? 0.1 : 0.05; if (elapsed >= t) out += ch; else break; }
    return out;
  }
  function boxLines(c, text, x, y, w, color) {
    c.font = '700 13.5px ' + H.ui.font;
    H.p2.wrap(c, text, w).slice(0, 3).forEach((ln, i) => D.text(c, ln, x, y + i * 19, [13.5, 700], color, 'left'));
  }
  const BUST = { '윤새벽': 'pilot_saebyeok_bust', '강마루': 'pilot_maru_bust', '도바위': 'pilot_bawi_bust' };
  // 트루먼 창 (5부 5장). 줄의 네 번째 값 { tile: 칸 그림, own: 자기 목소리 }. 남의 목소리는 한 글자씩 지지직, 자기 목소리는 한 번에 또렷하게
  function trumanLine(c, line, t, totalT, x, y, w, h) {
    const [who, , text, more] = line, own = !!more.own, col = own ? '#ffd25a' : '#c9a8ff';
    panel(c, x, y, w, h, own ? '#ffd25a' : '#b98cff');
    H.drawFit(c, H.img('truman55_tile_' + more.tile), x + 38, y + h / 2, 56, 56);
    D.text(c, who, x + 74, y + 20, [13, 900], col, 'left');
    if (own) { boxLines(c, text, x + 74, y + 42, w - 88, '#fff2c4'); return; }
    const s = typed(text, t), q = Math.floor(totalT * 16), jit = s.length < text.length ? ((q * 7) % 5 - 2) * 0.7 : 0;
    c.save(); if (jit && q % 3 === 0) c.globalAlpha *= 0.55;
    boxLines(c, s, x + 74 + jit, y + 42, w - 88, '#cdb9ea');
    if (s.length < text.length) { c.fillStyle = 'rgba(205,185,234,0.35)'; for (let i = 0; i < 5; i++) c.fillRect(x + 74 + ((q * 37 + i * 61) % (w - 100)), y + 34 + ((q * 13 + i * 17) % 44), 10 + (q + i) % 14, 1.2); }
    c.restore();
  }
  // opt: y 창 위치, echo 메아리 글자색 (5부 4장은 보라). 줄의 네 번째 값 { faint } = 작고 흐린 글자
  function drawLine(c, line, t, totalT, opt = {}) {
    if (!line) return;
    const [who, expr, text, more] = line, x = 16, y = opt.y || 420, w = 328, h = 92, cy = y + h / 2;
    c.save();
    if (more && more.tile) trumanLine(c, line, t, totalT, x, y, w, h);
    else if (who === '???' || who === '메아리') { // 잡음 아이콘
      const col = (who === '메아리' && opt.echo) || '#afc3d8';
      panel(c, x, y, w, h, '#7e9ab8');
      drawUnknownIcon(c, x + 38, cy, 52, totalT);
      D.text(c, who, x + 74, y + 20, [13, 900], col, 'left');
      if (more && more.faint) { c.globalAlpha *= 0.55; D.text(c, typed(text, t), x + 74, y + 44, [11, 700], col, 'left'); }
      else boxLines(c, typed(text, t), x + 74, y + 42, w - 88, col);
    } else if (BUST[who]) {
      panel(c, x, y, w, h, '#c9b6ff');
      H.drawFit(c, H.img(BUST[who]), x + 38, cy, 58, 58);
      D.text(c, who, x + 74, y + 20, [13, 900], '#c9b6ff', 'left');
      boxLines(c, text, x + 74, y + 42, w - 88, '#eef7ff');
    } else if (who === '관제탑' || who === '정비반') {
      panel(c, x, y, w, h, '#7cd8ff');
      if (who === '관제탑') drawTowerIcon(c, x + 38, cy, 54);
      else H.drawFit(c, H.img('chief_face_' + (expr || 1)), x + 38, cy, 54, 54); // 정비반: 정비반장 얼굴, 이름만 "정비반"
      D.text(c, who, x + 74, y + 20, [13, 900], '#7cd8ff', 'left');
      boxLines(c, text, x + 74, y + 42, w - 88, '#eef7ff');
    } else {
      panel(c, x, y, w, h, '#c9963a');
      H.p2.drawFace(c, FACE[who] || 'neoul', expr || 1, x + 38, cy, 54, false);
      D.text(c, who, x + 74, y + 20, [13, 900], '#ffd25a', 'left');
      boxLines(c, text, x + 74, y + 42, w - 88, '#fff7e4');
    }
    c.restore();
  }

  class P5SiteScreen {
    constructor(steps, done) {
      this.steps = steps; this.done = done;
      this.i = 0; this.t = 0; this.line = 0; this.totalT = 0; this.music = true;
    }
    enter() { H.ui.clear(); this.sfx(); }
    cur() { return this.steps[this.i]; }
    sfx() { const s = this.cur(); if (s && s.sfx) H.sfx.play(s.sfx); }
    advance() {
      const s = this.cur(); if (!s) return;
      if (s.lines && this.line + 1 < s.lines.length) { this.line++; this.t = 0; return; }
      this.i++; this.t = 0; this.line = 0;
      if (this.i >= this.steps.length) { this.done && this.done(); return; }
      this.sfx();
    }
    pointer(type) { if (type === 'down' && this.t >= 0.15) this.advance(); }
    update(dt) {
      this.t += dt; this.totalT += dt;
      const s = this.cur();
      if (s && !s.lines && this.t >= s.t) this.advance();
    }
    draw(c) {
      const s = this.cur() || this.steps[this.steps.length - 1];
      const k = s.lines ? 1 : clamp(this.t / s.t);
      if (s.art) { // 수정 42. 컷신에서는 bgAt이 장면을 내려 그림 전체가 보임 (js/modes/p5ch2.js)
        bgAt.full = true; bgAt.moved = 0; c.save();
        try { s.art(c, this, k); } finally { c.restore(); bgAt.full = false; }
      } else { c.fillStyle = '#070a18'; c.fillRect(0, 0, 360, 640); }
      if (s.lines) { if (s.box) s.box(c, s.lines[this.line], this); else drawLine(c, s.lines[this.line], this.t, this.totalT, this.lineOpt); }
      if (s.over) s.over(c, this);
      if (s.fade) { c.fillStyle = `rgba(6,8,23,${k})`; c.fillRect(0, 0, 360, 640); }
    }
  }
  H.p5siteCut = { P5SiteScreen, drawWide, glow, movePiece, liftPiece, drawLine };

  // ================= 2장 =================
  const F = 230, LIFT = 57;
  const site = (key, people) => (c, s, k) => { bgAt(c, key, LIFT); if (people) people(c, s, k); };
  const wide = (key, extra) => (c, s, k) => drawWide(c, key, k, (g, at) => extra && extra(g, at, s, k));
  const blink = (t, every) => Math.floor(t / every) % 2 === 0;

  const siteOpen = site('p5c2_hangar_site', (c) => { fig(c, 'neoul51_measure', 130, F, 60); fig(c, 'chief_crossed', 240, F, 84); });
  const nest = wide('news_spider_nest');
  const spiderDown = site('p5c2_hangar_roof', (c, s, k) => {
    const d = smooth(k), y = mix(-10 - LIFT, 136, d); // 내려간 장면에서도 화면 위 밖에서 내려옴 (수정 42)
    thread(c, 300, -10 - LIFT, 300, y - 64); fig(c, 'spider52_hang', 300, y, 66);
    if (d >= 1) for (const [x, yy] of [[328, 112], [231, 152]]) thread(c, 300, y - 22, x, yy);
    fig(c, 'neoul52_touch_thread', 150, F, 84);
  });
  // 왼쪽 위 작은 그림자가 천천히 왼쪽으로 12px
  const retreat = wide('news_spider_retreat', (c, at, s, k) => {
    movePiece(c, 'news_spider_retreat', at, [20, 440, 300, 165], -12 * k, 0);
  });
  const hearRadio = site('p5c2_hangar_roof', (c) => { fig(c, 'thread52_heap_small', 62, 234, 14); fig(c, 'neoul42_hear_speaker', 150, F, 80); });
  const back = wide('news_spider_return', (c, at, s) => {
    if (!blink(s.totalT, 0.5)) return;
    const p = at(0.636, 0.457); glow(c, p.x, p.y, 13, '255,80,60', 0.95);
  });
  // 문이 다 닫히고 고리가 금빛으로 한 번 빛남
  const doorShut = site('p5c2_hangar_done', (c, s, k) => {
    drawDoor(c, 0, s.totalT);
    fig(c, 'chief_crossed', 60, F, 84); fig(c, 'neoul52_tighten_bolt', 214, F, 70);
    drawRing(c, 1, Math.sin(Math.PI * k));
  });
  // 씨앗이 위로 8px 떠오르며 0.8초마다 밝아짐
  const firstSeed = wide('news_spider_seed', (c, at, s, k) => {
    liftPiece(c, 'news_spider_seed', at, [1130, 0, 300, 290], 215, 8 * k);
    const p = at(0.793, 0.11); glow(c, p.x, p.y - 8 * k, 26, '255,205,100', 0.12 + 0.38 * (0.5 - 0.5 * Math.cos(s.totalT / 0.8 * Math.PI * 2)));
  });
  // 9-6. 등불과 모자
  function lamp(c, no, warm) {
    fig(c, 'whale_lantern_' + no, 180, 192, 46);
    if (warm > 0) glow(c, 180, 170, 95, '255,190,90', 0.5 * warm);
  }
  const night = (lampFn, people) => site('p5c2_hangar_night', (c, s, k) => { const L = lampFn(s, k); lamp(c, L[0], L[1]); people(c, s, k); });
  const lit = () => [4, 1];
  const daonAt = (c) => fig(c, 'daon52_column', 252, F, 82);
  const hat = (c, a = 1) => { const im = H.img('captain52_hat'); if (im) { c.save(); c.globalAlpha *= a; c.drawImage(im, 209 - 24 * im.width / im.height / 2, 146, 24 * im.width / im.height, 24); c.restore(); } };
  const lampOn = night((s) => {
    const n = Math.floor(s.t / 0.3); // 걸린 뒤 0.3초씩 _1 → _2 → _3 → _4
    return [Math.min(4, 1 + n), clamp((s.t - 0.9) / 0.4)];
  }, (c) => { fig(c, 'neoul52_hang_lantern', 166, F, 88); daonAt(c); });
  const holdHat = night(lit, (c) => { fig(c, 'neoul52_hold_hat', 134, F, 80); daonAt(c); });
  const hatHung = night(lit, (c) => { hat(c); fig(c, 'neoul2_lookup', 134, F, 80); daonAt(c); });

  const seq = {
    before156: () => [{ lines: T.before156, art: siteOpen }, { t: 0.3, fade: 1, art: siteOpen }],
    before158: () => [
      { t: 4, sfx: 'rumble', art: nest }, { lines: T.before158Echo, sfx: 'radio', art: nest },
      { t: 0.8, art: spiderDown }, { lines: T.before158, art: spiderDown }, { t: 0.3, fade: 1, art: (c, s) => spiderDown(c, s, 1) },
    ],
    160: () => [
      { t: 4, art: retreat }, { lines: T.after160Tower, sfx: 'radio', art: retreat },
      { t: 0.6, art: hearRadio }, { lines: T.after160Unknown, sfx: 'radio', art: hearRadio },
      { lines: T.after160, art: hearRadio }, { t: 0.35, fade: 1, art: hearRadio },
    ],
    before161: () => [
      { t: 4, sfx: 'rumble', art: back }, { lines: T.before161, art: back }, { t: 0.3, fade: 1, art: (c, s) => back(c, s, 1) },
    ],
    161: () => [
      { t: 1.2, sfx: 'chime', art: doorShut }, { t: 4, art: firstSeed },
      { lines: T.after161, sfx: 'radio', art: firstSeed }, { t: 0.35, fade: 1, art: (c, s) => firstSeed(c, s, 1) },
    ],
    162: () => [
      { t: 1.7, sfx: 'chime', art: lampOn }, { t: 0.8, art: holdHat }, { t: 0.7, sfx: 'tok', art: hatHung },
      { lines: T.after162Neoul, art: hatHung }, { lines: T.after162Daon, art: hatHung },
      { lines: T.after162Unknown, sfx: 'radio', art: hatHung }, { lines: T.after162Last, art: hatHung },
      { t: 0.6, fade: 1, art: hatHung },
    ],
  };
  H.P5Ch2Screen = class extends P5SiteScreen { constructor(kind, done) { super(seq[kind](), done); this.kind = kind; } };
})();
