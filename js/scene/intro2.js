// 수정 지시서 12: 2부 인물 소개 카드 — 2부에 처음 들어갈 때 주인공 넷을 한 장씩 소개한다.
// 카드 목록(HG.text.p2intro.cards)만 바꾸면 2장·3장에서도 같은 화면을 쓸 수 있다.
// 배치는 지시서 표(논리 크기 360×640) 그대로. 지시서에 없어 정한 값은 '정함'.
(function () {
  const HG = (window.HG = window.HG || {});
  const { Tweener } = HG.util;
  const W = 360, H = 640;

  const LI = {
    bg: { blurScale: 1 / 3, dark: 0.6 },       // 흐림 3px · 밝기 40% — 작게 줄였다 키워 흐리게(휴대폰 사파리는 캔버스 흐림 필터가 없음), 검은 덮개 60% (정함)
    head: { x: 12, y: 14, w: 138, h: 26, border: 2, size: 13, padL: 12 },
    skip: { x: 262, y: 14, w: 86, h: 26, size: 12 },  // 글자 크기 12 (정함)
    frame: { x: 60, y: 62, w: 240, h: 260, r: 18, border: 4 },
    plate: { x: 100, y: 304, w: 160, h: 48, r: 10, border: 3, size: 28 }, // 모서리 10 (정함)
    info: { y: 362, size: 15 },
    now: { x: 24, y: 394, w: 312, h: 106, r: 12, border: 2, alpha: 0.86, padX: 14, labelY: 410, label: 12, size: 15, top: 434, lineH: 23 }, // 모서리 12 · 투명 0.86 · 안쪽 여백 (정함)
    bubble: { x: 36, y: 516, w: 288, h: 50, r: 12, border: 2, size: 15, tailX: 60, tailW: 14, tailH: 12 }, // 꼬리 자리·크기 (정함)
    dots: { y: 595, gap: 14, r: 4.5 },
    guide: { y: 610, size: 11 },
    t: { firstIn: 0.4, slide: 0.3, faceUp: 0.3, faceDy: 8, out: 0.4 },
    lineC: '#2a1a10', gray: '#6b7088',
  };

  // 저장: 한 번 본 뒤에는 다시 나오지 않음 (저장 이름 p2IntroSeen — 다른 저장과 같은 앞머리 hg_v2_)
  const SEEN_KEY = 'hg_v2_p2IntroSeen';
  const seen = {
    get() { try { return localStorage.getItem(SEEN_KEY) === '1'; } catch (e) { return false; } },
    set() { try { localStorage.setItem(SEEN_KEY, '1'); } catch (e) { /* 저장 불가 환경 */ } },
  };

  // 글을 너비에 맞춰 줄 나누기 (띄어쓰기 단위, 한 낱말이 길면 글자 단위)
  function wrap(ctx, str, maxW) {
    const out = []; let line = '';
    for (const word of str.split(' ')) {
      const t = line ? line + ' ' + word : word;
      if (ctx.measureText(t).width <= maxW) { line = t; continue; }
      if (line) out.push(line);
      line = word;
      while (ctx.measureText(line).width > maxW) { let k = line.length; while (k > 1 && ctx.measureText(line.slice(0, k)).width > maxW) k--; out.push(line.slice(0, k)); line = line.slice(k); }
    }
    if (line) out.push(line);
    return out;
  }
  const font = (size, w) => (w || 700) + ' ' + size + 'px ' + HG.ui.font;

  // 둥근 알약 모양 글자 버튼 (HTML — 누르기·aria는 HTML이 맡음). 2부 목차 「인물」 버튼도 이것을 씀
  function pill(parent, label, x, y, w, h, onClick, o) {
    o = o || {};
    const ui = HG.ui, d = ui.draw;
    const b = ui.el('button', 'pbtn abs', { left: x + 'px', top: y + 'px', width: w + 'px', height: Math.max(h, 26) + 'px' }, parent);
    b.setAttribute('aria-label', o.aria || label);
    const cv = ui.partCanvas(b, 0, 0, w, h, 2);
    cv.paint((g) => {
      d.rr(g, 1, 1, w - 2, h - 2, (h - 2) / 2);
      g.fillStyle = o.fill || 'rgba(0,0,0,0.62)'; g.fill();
      g.lineWidth = o.border || 1.5; g.strokeStyle = o.stroke || d.rgba(HG.ui.T.color.cream, 0.9); g.stroke();
      d.text(g, label, w / 2, h / 2, [o.size || 12, 800], o.color || HG.ui.T.color.cream, 'center');
    });
    b.addEventListener('pointerdown', () => { HG.sfx.unlock(); HG.sfx.play('button'); });
    b.addEventListener('click', (e) => { e.stopPropagation(); onClick(); });
    return b;
  }

  class PeopleIntroScreen {
    // cards: [{ who, name, info, now, line }], onDone: 끝(또는 건너뛰기) 뒤
    constructor(cards, onDone) {
      this.cards = cards; this.onDone = onDone; this.tw = new Tweener();
      this.i = 0; this.a = { v: 0 }; this.slide = { k: 0 }; this.face = { k: 0 }; this.prev = null;
      this.state = 'in'; this.music = true; this.bgs = {};
    }
    enter() {
      const ui = HG.ui, T = HG.text.p2intro, S = LI.skip; ui.clear();
      const L = ui.layer(5);
      pill(L, T.skip, S.x, S.y, S.w, S.h, () => this.finish(), { size: S.size, aria: T.skipAria });
      this.tw.to(this.a, { v: 1 }, LI.t.firstIn).then(() => { if (this.state === 'in') this.state = 'show'; });
      this.tw.to(this.face, { k: 1 }, LI.t.faceUp, { ease: 'outCubic' });
    }
    exit() { HG.ui.clear(); }
    update(dt) { this.tw.update(dt); }
    pointer(type) {
      if (type !== 'up' || this.state === 'out') return;
      if (this.state === 'slide') return; // 넘어가는 0.3초 동안은 한 번만
      if (this.i >= this.cards.length - 1) return this.finish();
      HG.sfx.play('tap');
      this.prev = this.i; this.i++; this.state = 'slide'; this.slide.k = 0; this.face.k = 0;
      this.tw.to(this.slide, { k: 1 }, LI.t.slide, { ease: 'inOutQuad' }).then(() => { this.prev = null; this.state = 'show'; });
      this.tw.to(this.face, { k: 1 }, LI.t.faceUp, { ease: 'outCubic' });
    }
    finish() {
      if (this.state === 'out') return;
      this.state = 'out'; seen.set(); HG.ui.clear();
      this.tw.to(this.a, { v: 0 }, LI.t.out).then(() => this.onDone());
    }
    // 배경: build_<인물>_1을 화면에 맞춰 덮고 흐리게·어둡게 (한 번만 만들어 둠)
    bgFor(who) {
      if (this.bgs[who]) return this.bgs[who];
      const im = HG.img('build_' + who + '_1'); if (!im) return null;
      const s = LI.bg.blurScale, sw = Math.round(W * s), sh = Math.round(H * s);
      const small = document.createElement('canvas'); small.width = sw; small.height = sh;
      const g = small.getContext('2d'); g.imageSmoothingQuality = 'high'; g.scale(s, s); HG.scene.drawCover(g, im);
      const big = document.createElement('canvas'); big.width = W * 2; big.height = H * 2;
      const b = big.getContext('2d'); b.imageSmoothingEnabled = true; b.imageSmoothingQuality = 'high'; b.drawImage(small, 0, 0, W * 2, H * 2);
      b.fillStyle = 'rgba(0,0,0,' + LI.bg.dark + ')'; b.fillRect(0, 0, W * 2, H * 2);
      return (this.bgs[who] = big);
    }
    draw(ctx) {
      ctx.fillStyle = '#0b0d1c'; ctx.fillRect(0, 0, W, H);
      ctx.save(); ctx.globalAlpha = this.a.v;
      if (this.prev != null) {
        const off = -W * this.slide.k;
        this.drawCard(ctx, this.prev, off, 1);
        this.drawCard(ctx, this.i, off + W, this.face.k);
      } else this.drawCard(ctx, this.i, 0, this.face.k);
      this.drawFixed(ctx);
      ctx.restore();
    }
    drawCard(ctx, i, dx, faceK) {
      const c = this.cards[i], d = HG.ui.draw, K = HG.ui.T.color;
      ctx.save(); ctx.translate(dx, 0);
      const bg = this.bgFor(c.who); if (bg) ctx.drawImage(bg, 0, 0, W, H);
      // 상반신 틀: 유리색 바탕 · 놋쇠 테두리 4 · 안에 얼굴 그림(틀 너비에 맞추고 아래를 맞춤, 위가 넘치면 자름)
      const F = LI.frame;
      d.rr(ctx, F.x, F.y, F.w, F.h, F.r); ctx.fillStyle = K.glass; ctx.fill();
      const im = HG.img(c.who + '2_face_1');
      if (im) {
        ctx.save(); d.rr(ctx, F.x, F.y, F.w, F.h, F.r); ctx.clip();
        const w = F.w, h = w * im.height / im.width, y = F.y + F.h - h + LI.t.faceDy * (1 - faceK);
        ctx.globalAlpha *= faceK; ctx.drawImage(HG.scene.small ? HG.scene.small(im, w) : im, F.x, y, w, h);
        ctx.restore();
      }
      d.rr(ctx, F.x + F.border / 2, F.y + F.border / 2, F.w - F.border, F.h - F.border, F.r - F.border / 2);
      ctx.lineWidth = F.border; ctx.strokeStyle = K.brass; ctx.stroke();
      // 이름판
      const P = LI.plate;
      d.rr(ctx, P.x, P.y, P.w, P.h, P.r); ctx.fillStyle = K.brass; ctx.fill();
      d.rr(ctx, P.x + P.border / 2, P.y + P.border / 2, P.w - P.border, P.h - P.border, P.r - P.border / 2); ctx.lineWidth = P.border; ctx.strokeStyle = K.brassDark; ctx.stroke();
      d.text(ctx, c.name, W / 2, P.y + P.h / 2, [P.size, 900], LI.lineC, 'center', P.w - 16);
      // 나이 · 하는 일
      d.text(ctx, c.info, W / 2, LI.info.y, [LI.info.size, 800], K.brassLight, 'center', 330);
      // 「지금」 칸
      const N = LI.now;
      d.rr(ctx, N.x, N.y, N.w, N.h, N.r); ctx.fillStyle = d.rgba(K.glass, N.alpha); ctx.fill();
      ctx.lineWidth = N.border; ctx.strokeStyle = K.brass; ctx.stroke();
      d.text(ctx, HG.text.p2intro.now, N.x + N.padX, N.labelY, [N.label, 800], K.brassLight, 'left');
      ctx.save(); ctx.font = font(N.size, 600);
      wrap(ctx, c.now, N.w - N.padX * 2).slice(0, 3).forEach((ln, k) => d.text(ctx, ln, N.x + N.padX, N.top + k * N.lineH, [N.size, 600], K.cream, 'left'));
      ctx.restore();
      // 대사 말풍선 (왼쪽 위 꼬리)
      const B = LI.bubble;
      ctx.beginPath();
      ctx.moveTo(B.x + B.tailX - B.tailW / 2, B.y + 1); ctx.lineTo(B.x + B.tailX, B.y - B.tailH); ctx.lineTo(B.x + B.tailX + B.tailW / 2, B.y + 1);
      ctx.fillStyle = K.cream; ctx.fill(); ctx.lineWidth = B.border; ctx.strokeStyle = LI.lineC; ctx.stroke();
      d.rr(ctx, B.x, B.y, B.w, B.h, B.r); ctx.fill(); ctx.stroke();
      ctx.fillRect(B.x + B.tailX - B.tailW / 2 + 1.5, B.y - 0.5, B.tailW - 3, B.border + 1); // 꼬리와 풍선 사이 선 지우기
      d.text(ctx, '"' + c.line + '"', W / 2, B.y + B.h / 2, [B.size, 800], LI.lineC, 'center', B.w - 20);
      ctx.restore();
    }
    // 움직이지 않는 것: 머리표 · 점 4개 · 안내 (건너뛰기는 HTML 버튼)
    drawFixed(ctx) {
      const d = HG.ui.draw, K = HG.ui.T.color, T = HG.text.p2intro, Hd = LI.head;
      d.rr(ctx, Hd.x, Hd.y, Hd.w, Hd.h, Hd.h / 2); ctx.fillStyle = K.glass; ctx.fill();
      ctx.lineWidth = Hd.border; ctx.strokeStyle = K.brass; ctx.stroke();
      d.text(ctx, T.head, Hd.x + Hd.padL, Hd.y + Hd.h / 2, [Hd.size, 800], K.brassLight, 'left');
      const n = this.cards.length, D = LI.dots, x0 = W / 2 - (n - 1) * D.gap / 2;
      for (let k = 0; k < n; k++) { ctx.beginPath(); ctx.arc(x0 + k * D.gap, D.y, D.r, 0, Math.PI * 2); ctx.fillStyle = k === this.i ? K.brass : LI.gray; ctx.fill(); }
      d.text(ctx, T.next, W / 2, LI.guide.y, [LI.guide.size, 600], d.rgba(K.cream, 0.75), 'center');
    }
  }

  HG.PeopleIntroScreen = PeopleIntroScreen;
  HG.p2intro = { seen, pill, L: LI };
})();
