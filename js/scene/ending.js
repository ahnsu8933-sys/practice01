// 엔딩 「집으로 가는 길」 (185판 뒤): E1~E9 → 뉴스 「영웅의 귀환」 N1~N8 → E10 + 만든 사람들 → 새 타이틀. 글은 js/ending-text.js.
// 프롤로그 끝의 EndingScreen(js/modes/s6.js)과 다른 화면. 화면 하나 = { id, t: 초, says: 멈춤 자리, draw(c, t) }, t가 차면 다음으로.
(function () {
  const H = window.HG, D = H.ui.draw;
  const { clamp, mix, panel } = H.p3ch1Art;
  const { smooth } = H.p5site;
  const { drawLine, glow } = H.p5siteCut;
  const TX = () => H.text.ending;

  // ---------- 본 사람 기억 ----------
  const KEY = 'hg_v2_endingSeen';
  let seenNow = false; // 저장이 안 되는 곳에서는 이번 실행 동안만
  H.ending = {
    seen() { if (seenNow) return true; try { return localStorage.getItem(KEY) === '1'; } catch (e) { return false; } },
    // 185판을 모두 깨고 엔딩을 봤는지: 첫 화면 그림을 바꾸는 기준 (수정 46. 검수 때 엔딩만 봐서는 바뀌지 않음)
    done() { const s = new Set(H.save.cleared()); for (let i = 1; i <= 185; i++) if (!s.has(i)) return false; return this.seen(); },
    mark() { seenNow = true; try { localStorage.setItem(KEY, '1'); } catch (e) { /* 저장이 막힌 곳 */ } },
  };

  // ---------- 배치 값 ----------
  const P = {
    top: 46, h: 430, sayY: 500, cross: 0.6, tempo: 0.86,       // tempo: 타이틀 곡을 이만큼 느리게 (정함)
    env: { x: 180, y: 556, h: 92, textY: 534 },
    lamps: [[0.223, 0.68], [0.345, 0.63], [0.435, 0.70], [0.545, 0.74]],
    names: { at: 1.2, gap: 1.4, inT: 0.8, y: 512, dy: 28 },
    screen: [172, 427, 574, 348],                                // 마을 대형 화면 (원본 px x, y, 폭, 높이)
    full: [0, 0, 1672, 941], narae: [980, 330, 640, 360], faces: [350, 180, 1200, 675], you: [420, 170, 910, 771],
    tv2: { x: 5, y: 95, w: 350, h: 297 }, headY: 425,
    cells: { first: 0.4, gap: 0.6 }, box: { x: 14, y: 524, w: 332, h: 90 },
    title: { at: 1.5, inT: 2, hold: 4, outT: 1, y: 95 }, credit: { in: 1, hold: 3, out: 1, y: 135, dy: 32 }, endHold: 2, endOut: 1.2,
  };
  const NW = () => H.newsCfg; // 2부 1장 뉴스와 같은 값
  const BG = '#070a18', NBG = '#0b0d1c';
  const has = (k) => H.assets.has(k);
  const fill = (c, col, a = 1) => { c.save(); c.globalAlpha *= a; c.fillStyle = col; c.fillRect(0, 0, 360, 640); c.restore(); };
  const withA = (c, a, fn) => { if (a <= 0) return; c.save(); c.globalAlpha *= clamp(a); fn(); c.restore(); };

  // 원본 px 자리 r을 칸(x, y, w, h)에 가득. 비율이 다르면 r의 가운데(top이면 위)를 남기고 잘라냄
  function fillCrop(c, key, r, x, y, w, h, top) {
    if (!has(key)) return;
    const [sx, sy, sw, sh] = H.crop(key, r), k = Math.max(w / sw, h / sh), cw = w / k, ch = h / k;
    c.drawImage(H.img(key), sx + (sw - cw) / 2, top ? sy : sy + (sh - ch) / 2, cw, ch, x, y, w, h);
  }
  // 울면서 웃는 얼굴 (512×600): 동그라미 안에 가득
  function face(c, key, cx, cy, d) {
    c.save(); c.beginPath(); c.arc(cx, cy, d / 2, 0, Math.PI * 2); c.fillStyle = '#26315c'; c.fill();
    if (has(key)) { c.save(); c.clip(); const im = H.img(key), w = d * 1.16, h = w * im.height / im.width; c.drawImage(H.scene.small(im, w), cx - w / 2, cy - d / 2 - d * 0.03, w, h); c.restore(); }
    c.lineWidth = 2; c.strokeStyle = '#c9963a'; c.beginPath(); c.arc(cx, cy, d / 2, 0, Math.PI * 2); c.stroke(); c.restore();
  }
  function lines(c, text, x, y, w, size, dy, color) {
    c.save(); c.font = `700 ${size}px ${H.ui.font}`;
    H.p2.wrap(c, text, w).forEach((ln, i) => D.text(c, ln, x, y + i * dy, [size, 700], color, 'left')); c.restore();
  }
  // E 화면의 말 창 (y 500). 얼굴 그림이 있으면 그 얼굴, 없으면 5부의 말 창 그대로 (도바위 · 트루먼)
  function sayBox(c, line, t) {
    const [who, key, text] = line;
    if (!key) return drawLine(c, line, t, t, { y: P.sayY });
    panel(c, 16, P.sayY, 328, 92, '#c9963a');
    face(c, key, 54, P.sayY + 46, 54);
    D.text(c, who, 90, P.sayY + 20, [13, 900], '#ffd25a', 'left');
    lines(c, text, 90, P.sayY + 42, 240, 13.5, 19, '#fff7e4');
  }
  // 뉴스의 말 창: 아래 상자 + 놋쇠 이름표
  function newsBox(c, line) {
    const [who, key, text] = line, B = P.box, x = B.x + (key ? 82 : 18);
    D.panel(c, B.x, B.y, B.w, B.h);
    if (key) face(c, key, B.x + 44, B.y + 47, 54);
    D.nameTag(c, x - 4, B.y - 12, 24, who, null, { align: 'left' });
    lines(c, text, x, B.y + 33, B.x + B.w - 16 - x, 14, 21, '#fff7e4');
  }

  // ---------- E1~E9 ----------
  // 가로 그림을 높이 430으로 크게 놓고 옆으로 천천히. f = 화면 가운데에 오는 그림의 가로 위치
  function wide(c, key, f, extra) {
    fill(c, BG);
    c.save(); c.beginPath(); c.rect(0, P.top, 360, P.h); c.clip();
    if (has(key)) {
      const im = H.img(key), w = P.h * im.width / im.height, x = Math.min(0, Math.max(360 - w, 180 - f * w));
      c.drawImage(im, x, P.top, w, P.h);
      if (extra) extra((fx, fy) => [x + fx * w, P.top + fy * P.h]);
    }
    c.restore();
    c.save(); c.fillStyle = '#c9963a'; c.fillRect(0, P.top - 2, 360, 2); c.fillRect(0, P.top + P.h, 360, 2); c.restore();
  }
  // o: at 말 창이 나오는 때들, panT 옆으로 움직이는 시간(없으면 장면 시간)
  function person(id, key, f0, f1, t, o = {}) {
    const at = o.at || [1.2];
    return {
      id, t, says: at, sfx: o.sfx, engine: o.engine, quiet: o.quiet, cue: o.cue,
      draw(c, now) {
        wide(c, key, mix(f0, f1, smooth(clamp(now / (o.panT || t)))), o.extra && ((pos) => o.extra(c, now, pos)));
        const L = TX()[id];
        if (L) { let i = -1; at.forEach((a, k) => { if (now >= a) i = k; }); if (i >= 0) withA(c, (now - at[i]) / 0.2, () => sayBox(c, L[i], now - at[i])); }
        if (o.under) o.under(c, now);
      },
    };
  }
  const OPEN = 4.2; // 봉투: 1.2초에 나오고 3초 뒤 열림
  function letter(c, t) {
    const E = P.env, one = (key, a) => withA(c, a, () => {
      if (!has(key)) return;
      const im = H.img(key), w = E.h * im.width / im.height; c.drawImage(H.scene.small(im, w), E.x - w / 2, E.y - E.h / 2, w, E.h);
    });
    if (t < OPEN + 0.3) withA(c, Math.min((t - 1.2) / 0.3, 1 - (t - OPEN) / 0.3), () => { one('letter55_closed', 1); D.text(c, TX().letter, E.x, E.textY, [15, 800], '#4a3020', 'center'); });
    one('letter55_open', (t - OPEN) / 0.3);
  }
  const nameA = (t, i) => clamp((t - P.names.at - P.names.gap * i) / P.names.inT);
  function lanterns(c, t, pos) { P.lamps.forEach((p, i) => { const [x, y] = pos(...p); glow(c, x, y, 34, '255,210,120', 0.5 * nameA(t, i)); }); }
  function names(c, t) { TX().names.forEach((n, i) => withA(c, nameA(t, i), () => D.text(c, n, 180, P.names.y + P.names.dy * i, [17, 800], '#fff3d6', 'center'))); }
  const NAMES_ON = P.names.at + P.names.gap * 3 + P.names.inT;

  // ---------- 뉴스 ----------
  const lerpR = (a, b, k) => a.map((v, i) => mix(v, b[i], k));
  const tvR = () => { const T = NW().tv; return [T.x, T.y, T.w, T.h]; };
  function tvFrame(c, r) { H.NewsScreen.prototype.frame(c, ...r); }
  function tvClip(c, r, fn) { c.save(); H.NewsScreen.prototype.clipR(c, ...r); fn(); c.restore(); }
  // 틀 안의 그림. pics = [[이름, 원본 자리, 진하기]...]
  function tv(c, r, pics) { tvClip(c, r, () => { c.fillStyle = '#0b0d1e'; c.fillRect(...r); for (const [key, crop, a] of pics) withA(c, a, () => fillCrop(c, key, crop, ...r)); }); tvFrame(c, r); }
  // 자막. k: 0 = 2부 1장과 같은 자리, 1 = "영웅의 귀환"만 가운데
  function strip(c, k = 0) {
    const S = NW().strip, y = S.y + S.h / 2, cream = H.ui.T.color.cream, f = H.ui.T.font.title;
    withA(c, 1 - k * 2.5, () => { c.fillStyle = '#d23a32'; c.fillRect(6, S.y, S.boxW, S.h); D.text(c, TX().breaking, 6 + S.boxW / 2, y, 'title', '#ffffff', 'center'); });
    if (k <= 0) { D.text(c, TX().headline, 6 + S.boxW + 12, y, 'title', cream, 'left'); return; }
    const x0 = 6 + S.boxW + 12 + D.measure(c, TX().headline, 'title') / 2, size = mix(f[0], 22, k), fy = mix(y, P.headY, k), x = mix(x0, 180, k);
    withA(c, 1 - k, () => D.text(c, TX().headline, x, fy, [size, f[1]], cream, 'center'));
    withA(c, k, () => D.text(c, TX().headline, x, fy, [size, f[1]], '#ffe3a0', 'center'));
  }
  // ① ② 마을의 대형 화면. k = 화면 속으로 들어간 정도
  function square(c, t, k) {
    const q = 360 / 941, [a, b, w, h] = P.screen, r0 = [a * q, b * q, w * q, h * q];
    const pic0 = [r0[0], r0[1], r0[2], r0[2] * 941 / 1672], r = lerpR(pic0, tvR(), k), z = r[2] / r0[2]; // 그림은 화면의 위에 맞춤
    fill(c, NBG);
    withA(c, 1 - k, () => {
      c.save(); c.translate(r[0], r[1]); c.scale(z, z); c.translate(-r0[0], -r0[1]);
      if (has('end_news_square')) c.drawImage(H.img('end_news_square'), 0, 0, 360, 360 * 1672 / 941);
      c.fillStyle = '#0b0d1e'; c.fillRect(...r0); c.restore();
    });
    const on = clamp((t - 1.3) / 0.35);
    if (t >= 1 && t < 1.3) { // 지지직
      c.save(); c.beginPath(); c.rect(...r0); c.clip(); const n = Math.floor(t * 30);
      for (let i = 0; i < 26; i++) { const s = Math.sin(n * 12.9 + i * 78.2) * 43758.5, u = s - Math.floor(s); c.fillStyle = `rgba(210,220,255,${0.12 + u * 0.4})`; c.fillRect(r0[0] + ((i * 53 + n * 31) % 200), r0[1] + u * r0[3], 30 + u * 120, 1 + (i % 3)); }
      c.restore();
    }
    withA(c, on, () => {
      const pic = () => fillCrop(c, 'end_news_pilots', P.full, ...r);
      if (k > 0) { tvClip(c, r, pic); withA(c, k, () => tvFrame(c, r)); } else pic();
      // 작은 띠 → 큰 자막
      const S = NW().strip, y = mix(r0[1] + r0[3] - 17, S.y, k), sh = mix(17, S.h, k), bw = mix(34, S.boxW, k), x = mix(r0[0], 6, k), f = [mix(9.5, H.ui.T.font.title[0], k), H.ui.T.font.title[1]];
      withA(c, 1 - k, () => { c.fillStyle = '#0b0d1c'; c.fillRect(x, y, r[2], sh); });
      c.fillStyle = '#d23a32'; c.fillRect(x, y, bw, sh);
      D.text(c, TX().breaking, x + bw / 2, y + sh / 2, f, '#ffffff', 'center');
      D.text(c, TX().headline, x + bw + mix(6, 12, k), y + sh / 2, f, H.ui.T.color.cream, 'left');
    });
  }
  // 조종사 네 칸 (이번에는 넷 다 얼굴이 보임)
  function pilots(c, t, a) {
    const N = NW().pilots, gap = (348 - N.w * 4) / 3, S = H.NewsScreen.prototype;
    withA(c, a, () => H.text.p2.news.pilots.forEach((p, i) => {
      const on = clamp((t - P.cells.first - P.cells.gap * i) / 0.25); if (on <= 0) return;
      const last = i === 3, x = 6 + i * (N.w + gap), cx = x + N.w / 2, cy = N.y + N.h / 2, s = last ? 1 + (N.pop - 1) * on : 1;
      withA(c, on, () => {
        c.translate(cx, cy); c.scale(s, s); c.translate(-cx, -cy);
        c.save(); S.clipR(c, x, N.y, N.w, N.h); c.fillStyle = H.ui.T.color.glass; c.fillRect(x, N.y, N.w, N.h); if (has(p.img)) S.fill(c, H.img(p.img), x, N.y, N.w, N.h); c.restore();
        S.frame(c, x, N.y, N.w, N.h, p.color, last ? N.thick : 2.5);
      });
    }));
  }
  const say = (c, t, at, line, outA = 1) => { if (t >= at) withA(c, Math.min((t - at) / 0.2, outA), () => newsBox(c, line)); };
  const G = { crop: null, from: null }; // 틀 안에 지금 보이는 자리 (눌러서 일찍 넘어가도 이어지게)
  const pilotsPic = (c, t, to, sec) => { G.crop = lerpR(G.from, to, smooth(clamp(t / sec))); tv(c, tvR(), [['end_news_pilots', G.crop, 1]]); };
  const NEWS = [
    { id: 'N1', t: 5, says: [], half: true, cue: [[1, 'radio']], draw: (c, t) => square(c, t, 0) },
    { id: 'N2', t: 0.8, says: [], join: true, busy: true, sfx: 'swish', draw: (c, t) => square(c, 9, smooth(clamp(t / 0.8))) },
    { id: 'N3', t: 7, says: [2.6], join: true, cue: [0, 1, 2, 3].map((i) => [P.cells.first + P.cells.gap * i, i === 3 ? 'chime' : 'tap']),
      draw(c, t) { fill(c, NBG); G.from = P.full; pilotsPic(c, t, P.full, 1); strip(c); pilots(c, t, 1); say(c, t, 2.6, TX().maru); } },
    { id: 'N4', t: 4, says: [1.6], join: true,
      draw(c, t) { fill(c, NBG); pilotsPic(c, t, P.narae, 2); strip(c); pilots(c, 9, 1 - t / 0.3); say(c, t, 1.6, TX().daon); } },
    { id: 'N5', t: 6, says: [0.9], join: true,
      draw(c, t) { fill(c, NBG); pilotsPic(c, t, P.full, 0.8); strip(c); say(c, t, 0.9, TX().news); } },
    { id: 'N6', t: 4, says: [], join: true, lock: true, loud: true, // 틀과 자막은 그대로, 그림만
      draw(c, t) { fill(c, NBG); tv(c, tvR(), [['end_news_pilots', G.crop || P.full, 1], ['end_news_faces', P.faces, t / 0.8]]); strip(c); if (t < 0.3) withA(c, 1 - t / 0.3, () => newsBox(c, TX().news)); } },
    { id: 'N7', t: 6, says: [1.8], join: true, lock: true,
      draw(c, t) {
        const T2 = P.tv2, k = smooth(clamp(t / 1.2));
        fill(c, NBG); tv(c, lerpR(tvR(), [T2.x, T2.y, T2.w, T2.h], k), [['end_news_faces', P.faces, 1], ['end_news_you', P.you, t / 0.8]]); strip(c, k); say(c, t, 1.8, TX().bomi);
      } },
    { id: 'N8', t: 1.5, says: [], join: true, lock: true,
      draw(c, t) { const T2 = P.tv2, a = 1 - t / 0.5; fill(c, NBG); withA(c, a, () => { tv(c, [T2.x, T2.y, T2.w, T2.h], [['end_news_you', P.you, 1]]); newsBox(c, TX().bomi); }); strip(c, 1); } },
  ];

  // ---------- E10 ----------
  const creditAt = (i) => P.title.at + P.title.inT + P.title.hold + P.title.outT + i * (P.credit.in + P.credit.hold + P.credit.out);
  const trap = (t, a, inT, hold, out) => Math.min(clamp((t - a) / inT), 1 - clamp((t - a - inT - hold) / out));
  function outlined(c, str, y, size) {
    c.save(); c.font = `900 ${size}px ${H.ui.font}`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.lineJoin = 'round';
    c.lineWidth = Math.max(3, size * 0.2); c.strokeStyle = '#1a2348'; c.strokeText(str, 180, y); c.fillStyle = '#fff3d6'; c.fillText(str, 180, y); c.restore();
  }
  function wayHome() {
    const list = TX().credits, last = creditAt(list.length);
    return {
      id: 'E10', t: last + P.endHold + P.endOut, fade: 1.2, mark: true,
      says: [P.title.at + P.title.inT, ...list.map((_, i) => creditAt(i) + P.credit.in)],
      draw(c, t) {
        const z = 1 + 0.08 * clamp(t / 25), cy = 460; // 다섯의 뒷모습을 가운데로
        fill(c, BG);
        if (has('end_way_home')) { const h = 360 * 1672 / 941; c.drawImage(H.img('end_way_home'), 180 - 180 * z, cy - cy * z, 360 * z, h * z); }
        withA(c, trap(t, P.title.at, P.title.inT, P.title.hold, P.title.outT), () => outlined(c, TX().title, P.title.y, 29));
        list.forEach((g, i) => withA(c, trap(t, creditAt(i), P.credit.in, P.credit.hold, P.credit.out), () => g.forEach((s, j) => outlined(c, s, P.credit.y + (j - (g.length - 1) / 2) * P.credit.dy, 19))));
        const o = clamp((t - this.t + P.endOut) / P.endOut); if (o > 0) fill(c, '#000', o);
      },
    };
  }

  function scenes(from) {
    const L = [
      person('E1', 'end_neoul_broadcast', 0.30, 0.70, 7, { sfx: 'radio' }),
      person('E2', 'end_swallow_letter', 0.72, 0.45, 6, { at: [], engine: true }),
      person('E3', 'end_daon_letter', 0.35, 0.58, 7, { at: [1.5, OPEN + 0.3], quiet: true, under: letter, cue: [[1.2, 'swish'], [OPEN, 'swish']] }),
      person('E4', 'end_nuri_story', 0.40, 0.50, 7),
      // 수정 43: E5 · E6 · E9는 마지막에 사람과 등불이 화면에 남도록 오른쪽에서 왼쪽으로
      person('E5', 'end_sol_goodnight', 0.64, 0.34, 8, { panT: 5, at: [1.2, 4.6], cue: [[4.1, 'radio']] }),
      person('E6', 'end_new_lighthouse', 0.68, 0.36, 8, { panT: 5, sfx: 'tang' }),
      person('E7', 'end_five_wings', 0.30, 0.72, 7, { at: [4], panT: 5, engine: true }), // 다섯 번째 날개가 다 보인 뒤에 말하도록 5초에 다 움직임
      person('E8', 'end_bomi_light', 0.38, 0.62, 7),
      person('E9', 'end_four_lanterns', 0.70, 0.38, 9, { panT: 4, at: [NAMES_ON], extra: lanterns, under: names }),
      ...NEWS, wayHome(),
    ];
    if (from) L.unshift({ id: 'dark', t: 0.8, says: [], busy: true, draw(c, t) { from.drawWorld(c); fill(c, '#000', t / 0.8); } });
    return L;
  }

  class FinalEndingScreen {
    // from: 185판 화면(그 위로 어두워짐), replay: 목록에서 다시 보기, done: 끝난 뒤
    constructor({ from = null, replay = false, done }) {
      this.done = done; this.replay = replay; this.from = from; this.first = !H.ending.seen(); this.music = 'village';
      this.seq = scenes(from); this.i = 0; this.t = 0; this.prev = null; this.fast = -1; this.over = false; this.log = [];
      this.skipT = 0; this.ask = null; this.level = 1;
    }
    get cur() { return this.seq[this.i]; }
    enter() {
      H.ui.clear(); const L = this.layer = H.ui.layer(20);
      const b = this.skipB = H.ui.button(L, TX().skip, 312, 7, () => this.onSkip(), 80, { kind: 'secondary', h: 30, font: [12, 800] });
      H.ui.el('span', 'abs', { left: '-6px', right: '-6px', top: '-7px', bottom: '-7px' }, b); // 누르는 자리는 92×44
      this.begin();
    }
    exit() { H.sfx.engineOff(0.6); H.sfx.music.level(1, 0.5); H.sfx.music.tension(false, 1); H.ui.clear(); }
    // 곡은 끊지 않고 크기만: E3와 뉴스 ①~⑤는 절반, ⑥에서 원래대로
    tune(k, sec) { this.level = k; H.sfx.music.level(k, sec); }
    begin() {
      const s = this.cur; this.t = 0; this.fast = -1; this.cued = 0; this.log.push(s.id); G.from = G.crop || P.full;
      if (s.id === 'N1') G.crop = null;
      if (s.sfx) H.sfx.play(s.sfx);
      if (s.engine) H.sfx.engineOn(1.2); else H.sfx.engineOff(0.8);
      if (s.quiet || s.half) this.tune(0.5, 0.8); else if (s.loud || (this.level < 1 && !/^N/.test(s.id))) this.tune(1, 0.8);
      if (s.mark) { H.ending.mark(); if (!this.replay) this.skipT = 0; }
      this.showSkip();
    }
    next() {
      if (this.over) return;
      if (this.i + 1 >= this.seq.length) { this.over = true; this.done(); return; }
      this.prev = this.cur.join || this.seq[this.i + 1].join ? null : { s: this.cur, t: this.t }; this.i++; this.begin();
    }
    showSkip() { const on = this.replay || (this.skipT > 0 && !this.cur.mark && this.cur.id !== 'dark'); if (this.skipB) this.skipB.style.display = on && !this.ask ? '' : 'none'; }
    onSkip() {
      if (this.over || this.ask) return;
      if (this.replay) { this.over = true; this.done(); return; }
      const close = () => { if (this.ask) this.ask.close(); this.ask = null; this.skipT = 0; this.showSkip(); };
      this.ask = H.ui.win(48, { x: 40, y: 214, w: 280, h: 206, msg: TX().ask, msgY: 236, buttons: [
        { label: TX().keep, kind: 'primary', y: 302, h: 48, w: 200, fn: close },
        { label: TX().skip, kind: 'secondary', y: 360, h: 44, w: 200, fn: () => { close(); this.prev = null; this.i = this.seq.length - 1; this.begin(); } },
      ] });
      this.ask.style.whiteSpace = 'pre-line'; this.showSkip();
    }
    // 누르면: 말이 아직이면 말부터(시간을 빨리 감음), 나왔으면 다음 장면
    pointer(type) {
      if (type !== 'down' || this.over || this.ask) return;
      if (this.first && !this.replay) { this.skipT = 3; this.showSkip(); }
      const s = this.cur;
      if (this.t < P.cross || this.fast >= 0 || s.busy || (s.lock && this.first)) return;
      const n = s.says.find((a) => a > this.t);
      if (n != null) { this.fast = n; return; }
      if (s.mark) { if (this.t < s.t - P.endOut) this.t = s.t - P.endOut; return; } // 만든 사람들 뒤에는 어두워지며 끝
      this.next();
    }
    update(dt) {
      if (this.ask || this.over || document.hidden) return;
      const m = H.sfx.music; // 곡이 켜질 때(첫 터치 등)마다 빠르기와 크기를 맞춤
      if (m.playing && this.tuned !== m.startCount) { this.tuned = m.startCount; m.level(this.level, 0.1); }
      if (m.playing) m.tension(false, P.tempo);
      if (this.skipT > 0) { this.skipT = Math.max(0, this.skipT - dt); if (!this.skipT) this.showSkip(); }
      if (this.from && this.cur.id === 'dark' && this.from.idle) this.from.idle(dt);
      const s = this.cur;
      if (this.fast >= 0) { this.t = Math.min(this.fast, this.t + dt * 8); if (this.t >= this.fast) this.fast = -1; } else this.t += dt;
      while (s.cue && this.cued < s.cue.length && this.t >= s.cue[this.cued][0]) H.sfx.play(s.cue[this.cued++][1]);
      if (this.t >= s.t) { this.t = s.t; this.next(); }
    }
    draw(c) {
      const s = this.cur, f = s.fade || P.cross;
      if (this.prev && this.t < f) { this.prev.s.draw(c, this.prev.t); withA(c, smooth(this.t / f), () => s.draw(c, this.t)); } else { this.prev = null; s.draw(c, this.t); }
    }
  }
  H.FinalEndingScreen = FinalEndingScreen;
})();
