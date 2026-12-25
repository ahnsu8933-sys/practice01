// 타이틀 화면 (수정 지시서 3): 키아트 배경 + 느린 움직임 + 앞 구름 + 빛 알갱이 + 제목 판 + 먼 구름 속 빨간 눈 + 버튼 2개.
// 음악은 main.js의 화면 전환(go)이 켜고 끈다. 모양은 수정 지시서 5(놋쇠 항해 계기판).
(function () {
  const HG = (window.HG = window.HG || {});
  const { Tweener, ease } = HG.util;

  // 배치 값 (360×640) — 화면을 보며 여기만 고친다
  const T = {
    bg: { img: 'bg_title_keyart', w: 389, h: 691, top: -46, bob: 4, bobT: 4, drift: 8, driftT: 20 },
    clouds: [ // 앞쪽 구름 두 겹 (아래 1/3), 왼쪽으로 흘러가며 이어짐
      { y: 470, v: 12, a: 0.40, color: '255,236,214', s: 1.15, n: 4 },
      { y: 560, v: 6, a: 0.28, color: '255,214,196', s: 1.45, n: 3 },
    ],
    motes: { n: 20, x: 96, y: 260, spread: 60, rise: 90, life: [6, 10], size: [2, 5], color: '255,236,170' },
    // 제목 명판 (수정 지시서 5): panel x 60–300, y 12–78, 큰 글자 가운데 y 45, 리본 y 72–96
    plate: { x: 60, y: 12, w: 240, h: 66, logoY: 45, dropT: 0.6, ribbonT: 0.3, sweepEvery: 5, sweepT: 0.8, sweepW: 16, sweepA: 0.3, sweepTilt: 15 },
    ribbon: { y: 72, h: 24 },
    gear: { cx: 334, cy: 26, d: 36 },
    after: 'title_after_ending', // 185판을 모두 깨고 엔딩을 본 사람의 배경 (크기와 흔들림은 bg와 같음, 빨간 눈 없음)
    eyes: { spots: [[318, 236], [286, 252]], r: 3, glow: 6, color: '#ff5a46', every: [6, 9], blink: 0.4 },
    // 시작하기 = 주 버튼(y 508, 190×54), 스테이지 선택 = 보조 버튼(y 572, 190×50). 빛·누르기는 부품(html.js)이 함
    buttons: { w: 190, wide: 218, up: 446, resume: 510, resumeH: 50, start: 508, startH: 54, select: 572, selectH: 50, half: { l: 97, r: 263, w: 150 }, riseY: 40, riseT: 0.4, gap: 0.1 },
  };
  const rand = (a, b) => a + Math.random() * (b - a);

  function cloudShape(ctx, x, y, s) {
    ctx.beginPath();
    ctx.ellipse(x, y, 60 * s, 16 * s, 0, 0, Math.PI * 2);
    ctx.ellipse(x - 26 * s, y - 10 * s, 26 * s, 18 * s, 0, 0, Math.PI * 2);
    ctx.ellipse(x + 14 * s, y - 16 * s, 32 * s, 22 * s, 0, 0, Math.PI * 2);
    ctx.ellipse(x + 44 * s, y - 4 * s, 22 * s, 14 * s, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  class TitleScreen {
    // resume = { id, at: '3부 1장 · 94판', go() } 또는 null (수정 45)
    constructor(onStart, onSelect, resume) {
      this.onStart = onStart; this.onSelect = onSelect; this.resume = resume;
      this.tw = new Tweener(); this.t = 0;
      this.seen = !!HG.ending && HG.ending.done() && HG.has(T.after);
      this.plate = { y: -T.plate.h - 30, ribbon: 0 };
      this.sweep = -1; this.sweepClock = 1.2;
      this.clouds = T.clouds.map((L) => ({ ...L, xs: Array.from({ length: L.n }, (_, i) => i * (360 + 160) / L.n + rand(-20, 20)) }));
      this.motes = []; for (let i = 0; i < T.motes.n; i++) this.motes.push(this.newMote(true));
      this.eye = null; this.eyeClock = rand(2, 4);
    }
    newMote(spread) {
      const M = T.motes, life = rand(M.life[0], M.life[1]);
      return { x: M.x + rand(-M.spread, M.spread), y: M.y + rand(-20, 30), size: rand(M.size[0], M.size[1]), life, age: spread ? rand(0, life) : 0, sway: rand(0, 6.28) };
    }
    enter() {
      const ui = HG.ui, TX = HG.text.title, B = T.buttons, R = this.resume;
      ui.clear();
      const L = ui.layer(5);
      const mk = (label, y, h, kind, fn, o) => {
        const b = ui.button(L, label, (o && o.cx) || 180, y, fn, (o && o.w) || (R ? B.wide : B.w), Object.assign({ kind, h }, o));
        if (o && o.dot) ui.partCanvas(b, o.w - 18, -6, 16, 16, 2).paint((c) => { c.beginPath(); c.arc(8, 8, 6.5, 0, Math.PI * 2); c.fillStyle = ui.T.color.red; c.fill(); c.lineWidth = 2; c.strokeStyle = ui.T.color.cream; c.stroke(); }); // 아직 안 한 날
        return { b, rise: 1 };
      };
      this.btns = [
        mk(TX.start, R ? B.up : B.start, B.startH, 'primary', () => this.onStart()), // 시작하기는 늘 처음부터 (수정 46)
        ...(R ? [mk(R.at, B.resume, B.resumeH, 'secondary', () => R.go(), { font: [15, 800], aria: R.at })] : []),
        ...(HG.daily && HG.daily.isOpen() ? [ // 오늘의 임무: 맨 아래 줄을 둘로 나눔
          mk(TX.select, B.select, B.selectH, 'secondary', () => this.onSelect(), { font: [15, 800], cx: B.half.l, w: B.half.w }),
          mk(HG.text.daily.title, B.select, B.selectH, 'secondary', () => HG.daily.open(), { font: [15, 800], cx: B.half.r, w: B.half.w, dot: HG.daily.fresh() }),
        ] : [mk(TX.select, B.select, B.selectH, 'secondary', () => this.onSelect())]),
      ];
      // 제목 판이 살짝 튕기며 내려온 뒤 띠가 펼쳐지고, 버튼이 0.1초 간격으로 아래에서 올라온다
      this.tw.to(this.plate, { y: T.plate.y }, T.plate.dropT, { ease: 'outBack' })
        .then(() => this.tw.to(this.plate, { ribbon: 1 }, T.plate.ribbonT, { ease: 'outCubic' }));
      this.btns.forEach((st, i) => this.tw.wait(0.3 + i * B.gap).then(() => this.tw.to(st, { rise: 0 }, B.riseT, { ease: 'outCubic' })));
      HG.settingsUI.gear(L, T.gear.cx, T.gear.cy, T.gear.d, { back: () => HG.go(HG.screens.Title()) });
      this.updateButtons();
    }
    exit() { HG.ui.clear(); }

    update(dt) {
      this.t += dt; this.tw.update(dt);
      for (const L of this.clouds) for (let i = 0; i < L.xs.length; i++) { L.xs[i] -= L.v * dt; if (L.xs[i] < -100 * L.s) L.xs[i] += 360 + 200 * L.s; }
      for (let i = 0; i < this.motes.length; i++) { const m = this.motes[i]; m.age += dt; if (m.age >= m.life) this.motes[i] = this.newMote(false); }
      // 제목 판 빛 지나감 (5초마다 0.8초)
      if (this.plate.ribbon >= 1) {
        this.sweepClock -= dt;
        if (this.sweepClock <= 0) { this.sweepClock = T.plate.sweepEvery; this.sweep = 0; }
      }
      if (this.sweep >= 0) { this.sweep += dt / T.plate.sweepT; if (this.sweep > 1) this.sweep = -1; }
      // 빨간 눈: 6~9초마다 한 자리에서 0.4초 켜짐·꺼짐 두 번
      this.eyeClock -= dt;
      if (this.eyeClock <= 0 && !this.seen) { this.eyeClock = rand(T.eyes.every[0], T.eyes.every[1]); this.eye = { spot: T.eyes.spots[Math.floor(Math.random() * T.eyes.spots.length)], t: 0 }; }
      if (this.eye) { this.eye.t += dt; if (this.eye.t > T.eyes.blink * 4) this.eye = null; }
      this.updateButtons();
    }
    updateButtons() {
      if (!this.btns) return;
      for (const st of this.btns) {
        st.b._baseTransform = 'translateY(' + (st.rise * T.buttons.riseY).toFixed(1) + 'px)';
        st.b.style.opacity = (1 - st.rise).toFixed(2);
      }
    }

    // ---------- 그리기 ----------
    bgOffset() {
      const G = T.bg;
      return { x: Math.sin(this.t * Math.PI * 2 / G.driftT) * G.drift / 2, y: Math.sin(this.t * Math.PI * 2 / G.bobT) * G.bob };
    }
    draw(ctx) {
      const G = T.bg, o = this.bgOffset();
      const im = HG.img(this.seen ? T.after : G.img);
      if (im) ctx.drawImage(im, 180 - G.w / 2 + o.x, G.top + o.y, G.w, G.h);
      this.drawEyes(ctx, o);
      this.drawMotes(ctx, o);
      this.drawClouds(ctx);
      this.drawPlate(ctx);
    }
    drawEyes(ctx, o) {
      const e = this.eye, E = T.eyes; if (!e) return;
      const on = Math.floor(e.t / E.blink) % 2 === 0; if (!on) return;
      const [x, y] = [e.spot[0] + o.x, e.spot[1] + o.y];
      const g = ctx.createRadialGradient(x, y, 0, x, y, E.glow);
      g.addColorStop(0, 'rgba(255,90,70,0.7)'); g.addColorStop(1, 'rgba(255,90,70,0)');
      ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y, E.glow, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = E.color; ctx.beginPath(); ctx.arc(x, y, E.r / 2 + 0.5, 0, Math.PI * 2); ctx.fill();
    }
    drawMotes(ctx, o) {
      const M = T.motes;
      for (const m of this.motes) {
        const k = m.age / m.life, a = Math.sin(Math.PI * k) * 0.9;
        const x = m.x + Math.sin(m.sway + m.age * 0.8) * 6 + o.x, y = m.y - k * M.rise + o.y;
        const g = ctx.createRadialGradient(x, y, 0, x, y, m.size);
        g.addColorStop(0, 'rgba(' + M.color + ',' + a.toFixed(2) + ')'); g.addColorStop(1, 'rgba(' + M.color + ',0)');
        ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y, m.size, 0, Math.PI * 2); ctx.fill();
      }
    }
    drawClouds(ctx) {
      for (const L of this.clouds) {
        ctx.fillStyle = 'rgba(' + L.color + ',' + L.a + ')';
        L.xs.forEach((x, i) => cloudShape(ctx, x, L.y + (i % 2) * 14, L.s));
      }
    }
    // 제목 명판: panel + 「구름바다」(logo, 테두리 3px line) + 리본 「— 집으로 가는 길 —」
    drawPlate(ctx) {
      const P = T.plate, d = HG.ui.draw, TK = HG.ui.T, x = P.x, y = this.plate.y, w = P.w, h = P.h;
      if (y + h + 30 < 0) return;
      ctx.save();
      d.panel(ctx, x, y, w, h);
      // 제목 로고 (외곽선은 여기에만)
      const f = TK.font.logo, ly = y + (P.logoY - P.y);
      ctx.font = f[1] + ' ' + f[0] + 'px ' + HG.ui.font; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.lineJoin = 'round'; ctx.lineWidth = TK.logoStroke * 2; ctx.strokeStyle = TK.color.line;
      ctx.strokeText(HG.text.title.title, 180, ly + 1);
      ctx.fillStyle = TK.color.cream; ctx.fillText(HG.text.title.title, 180, ly + 1);
      // 빛 지나감 (판 안에서만)
      if (this.sweep >= 0) {
        ctx.save();
        d.rr(ctx, x, y, w, h, TK.radius.panel); ctx.clip();
        const sx = x - 30 + (w + 60) * ease.inOutQuad(this.sweep);
        ctx.translate(sx, y + h / 2); ctx.rotate(P.sweepTilt * Math.PI / 180);
        ctx.fillStyle = 'rgba(255,255,255,' + P.sweepA + ')';
        ctx.fillRect(-P.sweepW / 2, -h, P.sweepW, h * 2);
        ctx.restore();
      }
      // 리본 (가운데에서 양옆으로 펼쳐짐)
      const rb = T.ribbon, k = this.plate.ribbon;
      if (k > 0) d.ribbon(ctx, 180, rb.y + (this.plate.y - P.y), rb.h, HG.text.title.sub, { k, font: [13, 800] });
      ctx.restore();
    }
  }

  HG.TitleScreen = TitleScreen;
  HG.title = { T };
})();
