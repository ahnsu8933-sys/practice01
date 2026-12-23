// 오프닝 (수정 지시서 1): 장면 0 배경 설명 → 하늘 → 객실 → 통로 → 격납고 → 조종실 → 경보.
// 대사는 비주얼 노벨 방식: 말하는 사람의 큰 상반신, 방송은 둥근 방송 창.
// 새 그림이 없으면 그 그림 없이 진행한다 (HG.has로 확인).
(function () {
  const HG = (window.HG = window.HG || {});
  const { Tweener } = HG.util;
  const { drawFigure, drawFig, darkened } = HG.scene;
  const C = () => HG.colors;

  // ---------- 배치 값 (360×640 기준) — 화면을 보며 여기만 고친다 ----------
  const OP = {
    portrait: { h: 300, bottom: 478, leftX: 80, rightX: 280, slide: 40, inTime: 0.25, jump: 8, jumpTime: 0.15, listenLit: 0.55, listenScale: 0.95, sceneDim: 0.15 },
    broadcast: { cx: 180, cy: 120, d: 110 },   // 장면 6 비상 방송 창
    // 장면 1 방송하는 태산 상반신 (수정 지시서 3): 아래 끝이 대화창 윗변에 6px 겹침 (지시서 5에서 대화창 윗변 470)
    bust: { h: 280, cx: 180, bottom: 476, rise: 30, inT: 0.4, breath: 2, breathT: 1.5, glowR: 150, glowA: 0.35, lines: 0.08,
            speaker: { fx: 0.82, fy: 0.72, d: 36 }, whale: { pivotY: 185, scale: 0.9, up: 40, edge: 3 } },
    placeTag: { x: 12, y: 12, show: 1.5 },
    fade: 0.4,
    // 장면 0 이야기 상자 (수정 지시서 3): x 24–336, y 440–590
    intro: { x: 24, y: 440, w: 312, h: 150, hold: 3, cross: 0.6, endBlack: 0.6, type: 0.04, rise: 20, riseT: 0.4, fade: 0.3, downT: 0.3 },
    // 덧붙임 (2026-12-05 사용자 요청): 밝아지고(0.6초) bustDelay 뒤 바로 태산이 올라옴. 카메라 움직임(time)은 뒤에서 계속
    sky: { from: 1.15, dy: 30, time: 3, bustDelay: 0.2 },
    cabin: { zoomTo: 1.05, zoomTime: 10, chat: { x: 128, footY: 440, h: 247 }, window: { x: 280, footY: 440, h: 208 } }, // 수정 지시서 3: 장면 속 인물 ×1.3
    corridor: { garamH: 360, footY: 600, // 수정 지시서 3: 머리가 화면 위 1/3쯤
                 walkIn: 1.4, salute: 1.3, walkOut: 1.2, frame: 0.25 },
    hangar: { han: { x: 278, footY: 470, h: 200 }, frame: 0.5 },
    // 태산은 bg_s3_bridge_calm 가운데 비어 있는 조종간 자리에 선다
    bridge: { taesan: { x: 180, footY: 405, h: 250 } }, // 발 위치는 조종간 틈(405) 유지
    // 경보 때 유리창 밖 먼 하늘에 나타나는 까만 드론 (창틀 기둥을 피한 자리). s: 크기
    drones: { list: [[52, 158, 1], [92, 186, 0.8], [160, 150, 1.1], [205, 176, 0.85], [268, 160, 1], [312, 190, 0.75]], gap: 0.15, fadeIn: 0.4 },
    alarm: { dark: 0.5, flashHz: 2, rush: 0.4 },
  };

  // 배경: 화면을 꽉 채우게(가운데 기준) + 확대 s, 이동 x,y
  function drawBg(ctx, b) {
    const im = HG.img(b.name); if (!im || b.a <= 0) return;
    const k = Math.max(360 / im.width, 640 / im.height) * b.s;
    const w = im.width * k, h = im.height * k;
    ctx.save(); ctx.globalAlpha = b.a;
    ctx.drawImage(im, 180 - w / 2 + b.x, 320 - h / 2 + b.y, w, h);
    ctx.restore();
  }
  const bgState = (name) => ({ name, s: 1, x: 0, y: 0, a: 1 });

  // ---------- 큰 상반신 (비주얼 노벨 방식) ----------
  // 오프닝과 스테이지 컷신이 함께 쓴다. 쓰는 쪽에 this.tw(Tweener)가 있어야 한다.
  const Portraits = {
    resetPortraits() { this.slots = { L: null, R: null }; this.leaving = []; this.speaker = null; },
    // 대사 줄 → 상반신. 이름표 자리 'L'|'R'를 돌려준다
    portraitLine(line) {
      const P = OP.portrait;
      const side = line.side || 'L';
      if (!line.face || !HG.has(line.face)) { this.setSpeaker(null); return 'L'; } // 상반신 없음: 이름표만, 왼쪽
      let slot = this.slots[side];
      if (slot && slot.who !== line.who) { this.slideOut(side); slot = null; }
      if (!slot) {
        slot = this.slots[side] = { who: line.who, face: line.face, side, off: P.slide, a: 0, s: 1, lit: 1, jump: 0, blinkAt: 3 + Math.random() * 2, blink: 0 };
        this.tw.to(slot, { off: 0, a: 1 }, P.inTime, { ease: 'outQuad' });
      } else slot.face = line.face;
      this.setSpeaker(slot);
      // 대사가 시작될 때 살짝 뛰어오름 (위로 8, 0.15초)
      this.tw.to(slot, { jump: P.jump }, P.jumpTime / 2, { ease: 'outQuad' }).then(() => this.tw.to(slot, { jump: 0 }, P.jumpTime / 2, { ease: 'inQuad' }));
      return side;
    },
    setSpeaker(sp) {
      const P = OP.portrait;
      for (const side of ['L', 'R']) {
        const s = this.slots[side]; if (!s) continue;
        if (s === sp) this.tw.to(s, { lit: 1, s: 1 }, 0.15);
        else this.tw.to(s, { lit: P.listenLit, s: P.listenScale }, 0.15);
      }
      this.speaker = sp;
    },
    slideOut(side) {
      const s = this.slots[side]; if (!s) return;
      this.slots[side] = null;
      this.leaving.push(s);
      this.tw.to(s, { off: OP.portrait.slide, a: 0 }, OP.portrait.inTime, { ease: 'inQuad' }).then(() => { const i = this.leaving.indexOf(s); if (i >= 0) this.leaving.splice(i, 1); });
    },
    slideOutAll() { this.slideOut('L'); this.slideOut('R'); },
    // 눈 깜빡임 (말하는 사람·듣는 사람 모두)
    updatePortraits(dt) {
      for (const s of [this.slots.L, this.slots.R]) if (s) {
        s.blinkAt -= dt; if (s.blink > 0) s.blink -= dt;
        if (s.blinkAt <= 0) { s.blink = 0.12; s.blinkAt = 3 + Math.random() * 2; }
      }
    },
    drawPortraits(ctx) {
      // 상반신: 있는 동안 배경을 15% 어둡게
      const all = this.leaving.concat([this.slots.L, this.slots.R].filter(Boolean));
      if (all.length) {
        ctx.fillStyle = 'rgba(0,0,0,' + OP.portrait.sceneDim + ')'; ctx.fillRect(0, 0, 360, 640);
        // 듣는 사람 먼저, 말하는 사람이 앞에
        all.sort((a, b) => (a === this.speaker) - (b === this.speaker));
        for (const s of all) this.drawPortrait(ctx, s);
      }
    },
    drawPortrait(ctx, s) {
      const P = OP.portrait;
      const blinkName = s.face.split('_face_')[0] + '_face_blink';
      const name = s.blink > 0 && HG.has(blinkName) ? blinkName : s.face;
      const im = HG.img(name); if (!im) return;
      const h = P.h * s.s, w = h * im.width / im.height;
      const cx = s.side === 'L' ? P.leftX - s.off : P.rightX + s.off;
      const bottom = P.bottom - s.jump;
      ctx.save();
      ctx.translate(cx, bottom);
      if (s.side === 'R') ctx.scale(-1, 1); // 오른쪽 자리는 좌우를 뒤집어 가운데를 보게
      ctx.globalAlpha = s.a;
      ctx.drawImage(im, -w / 2, -h, w, h);
      // 듣는 사람: 밝기 55% (어둡게 만든 사본을 겹침)
      const k = (1 - s.lit) / (1 - P.listenLit);
      if (k > 0.01) { ctx.globalAlpha = s.a * Math.min(1, k); ctx.drawImage(darkened(name, 1 - P.listenLit), -w / 2, -h, w, h); }
      ctx.restore();
    },
  };

  class OpeningDirector {
    constructor() {
      this.vn = true;
      this.tw = new Tweener(); this.t = 0;
      this.bg = bgState('bg_intro_1'); this.bg2 = null;
      this.black = { a: 1 };
      this.figs = [];
      this.clouds = null;
      this.sparks = [];
      this.resetPortraits();
      this.bc = null;
      this.dark = 0; this.alarm = false; this.redRush = false; this.drones = null;
      this.shakeAmt = 0; this.sx = 0; this.sy = 0;
      this._tap = null;
    }
    enter(L) {
      this.makeIntroBox(L);
      // 장소 이름표 (지시서 5 nameTag 모양: brass 바탕 + line 테두리, line색 글자)
      // 2026-12-06: 이름표 전체(바탕·테두리·글자)를 캔버스로 그림 — 삼성 인터넷 다크 모드가 HTML 색을 바꾸지 못하게 (예전: div + CSS)
      const cv = HG.ui.partCanvas(L, OP.placeTag.x, OP.placeTag.y, 240, 28, 6);
      Object.assign(cv.style, { opacity: 0, transition: 'opacity 0.25s' });
      this.placeEl = cv; cv.shown = '';
      cv.show = (str) => { cv.shown = str; cv.paint((ctx) => HG.ui.draw.nameTag(ctx, 0, 0, 28, str, null, { maxW: 240 })); };
      // 이 화면 층(L)이 대화창보다 먼저 만들어지므로 앞에 보이도록
      this.placeEl.style.zIndex = 5;
    }

    // ---------- 도구 ----------
    waitTapOr(sec) {
      return new Promise((res) => {
        let done = false;
        const fin = () => { if (!done) { done = true; this._tap = null; res(); } };
        this._tap = fin;
        this.tw.wait(sec).then(fin);
      });
    }
    tap() { if (this.typing) { this.finishTyping(); return; } if (this._tap) this._tap(); }
    shake(a) { if (HG.settings.get('shake')) this.shakeAmt = Math.max(this.shakeAmt, a); }
    async toBlack(t) { await this.tw.to(this.black, { a: 1 }, t == null ? OP.fade : t); }
    async fromBlack(t) { await this.tw.to(this.black, { a: 0 }, t == null ? OP.fade : t); }
    showPlace(key) {
      const el = this.placeEl; if (!el) return;
      el.show(HG.text.places[key]);
      el.style.opacity = 1;
      this.tw.wait(OP.placeTag.show).then(() => { if (el.shown === HG.text.places[key]) el.style.opacity = 0; });
    }
    clearPortraits() { this.resetPortraits(); this.bc = null; }
    // 장소 바꾸기: 0.4초 어두워짐 → 상반신 모두 빠짐 → 새 장소 → 밝아지며 장소 이름표
    async changePlace(key, setup) {
      for (const side of ['L', 'R']) this.slideOut(side);
      this.bc = null;
      await this.toBlack();
      this.clearPortraits();
      this.figs = []; this.clouds = null; this.sparks = []; this.bust = null; this.whale = null;
      setup();
      if (key) this.showPlace(key);
      await this.fromBlack();
    }

    // ---------- 연출 ----------
    async cue(name) {
      const tw = this.tw;
      if (name === 'intro') return this.intro();
      if (name === 'opening_whale') {
        // 장면 1 — 하늘: 1.15배 → 1.0배로 3초 동안 줄이며 아래에서 위로 30. 구름 조각이 앞을 흘러감.
        this.bg = bgState('bg_title'); this.bg.s = OP.sky.from; this.bg.y = OP.sky.dy;
        this.clouds = makeClouds();
        tw.to(this.bg, { s: 1, y: 0 }, OP.sky.time, { ease: 'outCubic' });
        await this.fromBlack(0.6);
        await tw.wait(OP.sky.bustDelay);
        return;
      }
      if (name === 'scene_cabin') {
        return this.changePlace('cabin', () => {
          this.bg = bgState('bg_s1_cabin_calm');
          tw.to(this.bg, { s: OP.cabin.zoomTo }, OP.cabin.zoomTime, { ease: 'linear' });
          // 평온한 승객들 (그림이 없으면 비워 둔다)
          const c = OP.cabin;
          if (HG.has('passengers_calm_chat')) this.figs.push({ img: 'passengers_calm_chat', ...c.chat, a: 1, s: 1, breath: 1.2, ph: 0 });
          if (HG.has('passengers_calm_window_full')) this.figs.push({ img: 'passengers_calm_window_full', ...c.window, a: 1, s: 1, breath: 1.2, ph: 1.7 });
        });
      }
      if (name === 'garam_salute') return this.garamSalute();
      if (name === 'scene_hangar') {
        return this.changePlace('hangar', () => {
          this.bg = bgState('bg_s5_hangar');
          const H = OP.hangar;
          this.figs.push({ img: 'han_wrench_1', frames: ['han_wrench_1', 'han_wrench_2'], frameT: H.frame, ...H.han, a: 1, s: 1, spark: true });
        });
      }
      if (name === 'scene_bridge') {
        return this.changePlace('bridge', () => {
          this.bg = bgState('bg_s3_bridge_calm');
          this.figs.push({ img: 'taesan_hold', ...OP.bridge.taesan, a: 1, s: 1, breath: 1.4, ph: 0, id: 'taesan' });
        });
      }
      if (name === 'alarm') return this.alarmStart();
      if (name === 'alarm_rush') return this.alarmRush();
    }

    // 장면 0 — 배경 설명: 그림 3장 + 확정 글 3줄 (이야기 상자, 수정 지시서 3)
    makeIntroBox(L) {
      const I = OP.intro, el = HG.ui.el;
      // 내레이션 칸 (지시서 5): 대화창과 같은 panel, 위쪽 이름표 자리에 ribbon
      const box = this.introEl = el('div', 'abs', {
        left: I.x + 'px', top: I.y + 'px', width: I.w + 'px', height: I.h + 'px', zIndex: 5,
        opacity: 0, transform: 'translateY(' + I.rise + 'px)',
      }, L);
      HG.ui.partCanvas(box, 0, 0, I.w, I.h, 10).paint((ctx) => HG.ui.draw.panel(ctx, 0, 0, I.w, I.h));
      const rw = 200, rh = 24;
      HG.ui.partCanvas(box, I.w / 2 - rw / 2, -rh / 2, rw, rh, 6).paint((ctx) => HG.ui.draw.ribbon(ctx, rw / 2, 0, rh, HG.text.introTab, { font: [12, 800] }));
      this.introText = el('div', 'abs', {
        left: '16px', right: '16px', top: '12px', bottom: '22px', display: 'flex', alignItems: 'center', justifyContent: 'center',
        textAlign: 'center', fontSize: '21px', fontWeight: '800', lineHeight: '34px', color: HG.ui.T.color.cream, wordBreak: 'keep-all',
        transition: 'opacity ' + I.fade + 's',
      }, box);
      this.introInner = el('div', null, { maxWidth: '296px' }, this.introText);
      const dots = el('div', 'abs', { left: '0', right: '0', bottom: '11px', display: 'flex', justifyContent: 'center', gap: '7px' }, box);
      this.introDots = [0, 1, 2].map(() => el('div', null, { width: '6px', height: '6px', borderRadius: '50%', background: '#6e6e8c' }, dots));
      this.introMore = el('div', 'abs', { right: '14px', bottom: '7px', fontSize: '10px', fontWeight: '700', color: '#f3d38a', opacity: 0 }, box, HG.text.introMore);
    }
    // 한 글자씩 (40ms). 자리를 미리 잡아 두고 보이게만 해서 줄바꿈이 흔들리지 않는다
    typeIntro(text) {
      const inner = this.introInner; inner.textContent = '';
      const spans = Array.from(text).map((ch) => { const sp = HG.ui.el('span', null, { visibility: 'hidden' }, inner); sp.textContent = ch; return sp; });
      return new Promise((done) => { this.typing = { spans, t: 0, shown: 0, done }; });
    }
    finishTyping() {
      const ty = this.typing; if (!ty) return;
      ty.spans.forEach((sp) => (sp.style.visibility = 'visible'));
      this.typing = null; ty.done();
    }
    async intro() {
      const tw = this.tw, I = OP.intro, lines = HG.text.intro, box = this.introEl;
      const moves = [
        { from: { s: 1, x: 0, y: 0 }, to: { s: 1.06, x: 8, y: 0 } },
        { from: { s: 1.06, x: 0, y: 0 }, to: { s: 1, x: 0, y: 0 } },
        { from: { s: 1, x: 0, y: 0 }, to: { s: 1.05, x: 0, y: -10 } },
      ];
      for (let i = 0; i < 3; i++) {
        const b = Object.assign(bgState('bg_intro_' + (i + 1)), moves[i].from);
        tw.to(b, moves[i].to, 8, { ease: 'linear' });
        if (i === 0) {
          this.bg = b; await this.fromBlack(0.6);
          // 상자는 처음 한 번만 20px 아래에서 0.4초 동안 올라온다
          Object.assign(box.style, { transition: 'opacity ' + I.riseT + 's, transform ' + I.riseT + 's ease-out', opacity: 1, transform: 'translateY(0)' });
          await tw.wait(I.riseT);
        } else {
          // 글은 0.3초 사라졌다 0.3초 나타나고, 그림은 0.6초 동안 겹쳐 바뀜
          this.introText.style.opacity = 0; this.introMore.style.opacity = 0; this.introMoreOn = false;
          b.a = 0; this.bg2 = b;
          await tw.to(b, { a: 1 }, I.cross);
          this.bg = b; this.bg2 = null;
        }
        if (i === 1) { this.shake(5); HG.sfx.play('rumble'); }
        this.introDots.forEach((d, k) => (d.style.background = k === i ? '#f3d38a' : '#6e6e8c'));
        const typed = this.typeIntro(lines[i]);
        this.introText.style.opacity = 1;
        await typed;                             // 누르면 한 번에 다 보임
        this.introMoreOn = true;
        await this.waitTapOr(I.hold);            // 다 나온 뒤 3초 또는 누르면 다음
        this.introMoreOn = false; this.introMore.style.opacity = 0;
      }
      // 장면 1로 넘어갈 때 상자는 0.3초 동안 아래로 내려가며 사라짐
      Object.assign(box.style, { transition: 'opacity ' + I.downT + 's, transform ' + I.downT + 's ease-in', opacity: 0, transform: 'translateY(' + I.rise + 'px)' });
      await this.toBlack(I.endBlack);
      box.style.display = 'none';
    }

    // 장면 3 — 통로: 가람이 걸어 들어와 가운데에서 경례하고 나감
    async garamSalute() {
      const tw = this.tw, K = OP.corridor;
      await this.changePlace('corridor', () => { this.bg = bgState('bg_s3_corridor'); });
      const walk = HG.has('garam_walk_1') && HG.has('garam_walk_2') ? ['garam_walk_1', 'garam_walk_2'] : null;
      const canSalute = HG.has('garam_salute');
      const g = { img: walk ? walk[0] : 'garam_guard', frames: walk, frameT: K.frame, x: -130, footY: K.footY, h: K.garamH, a: 1, s: 1 };
      this.figs.push(g);
      if (!canSalute) { // 경례 그림이 없으면 garam_guard로 지나가기만
        g.frames = null; g.img = 'garam_guard';
        await tw.to(g, { x: 500 }, K.walkIn + K.walkOut, { ease: 'linear' });
        return;
      }
      await tw.to(g, { x: 180 }, K.walkIn, { ease: 'outQuad' });
      g.frames = null; g.img = 'garam_salute'; g.s = 1.05;
      g.sparkle = { a: 1, s: 0.3 };
      HG.sfx.play('make');
      tw.to(g, { s: 1 }, 0.25, { ease: 'outBack' });
      tw.to(g.sparkle, { s: 1 }, 0.35, { ease: 'outBack' });
      await tw.wait(K.salute);
      g.sparkle = null; g.frames = walk; g.img = walk ? walk[0] : 'garam_guard';
      await tw.to(g, { x: 500 }, K.walkOut, { ease: 'inQuad' });
    }

    // 장면 6 — 경보: 상반신이 빠지고, 조명이 한번에 어두워진 뒤 빨간 경보등빛이 돈다
    async alarmStart() {
      for (const side of ['L', 'R']) this.slideOut(side);
      await this.tw.wait(0.3);
      this.clearPortraits();
      this.dark = OP.alarm.dark;
      // 배경은 bg_s3_bridge_calm 그대로 (수정 지시서 1 개정). 유리창 밖에 드론 실루엣이 하나씩 나타난다
      const D = OP.drones;
      this.drones = D.list.map(([x, y, s], i) => ({ x, y, s, a: 0, ph: i * 1.7 }));
      this.drones.forEach((d, i) => this.tw.wait(i * D.gap).then(() => this.tw.to(d, { a: 1 }, D.fadeIn)));
      this.alarm = true; this.sirenClock = 0;
      this.shake(6);
      const ts = this.figs.find((f) => f.id === 'taesan');
      if (ts) this.tw.to(ts, { s: 1.05 }, 0.5, { ease: 'outQuad' }); // 조종간을 꽉 잡으며 살짝 앞으로
      await this.tw.wait(1.2);
    }
    // 비상 방송이 끝나면: 통로 → 격납고 → 객실을 0.4초씩, 빨간빛으로 (이름표 없음)
    async alarmRush() {
      this.bc = null;
      this.redRush = true;
      for (const name of ['bg_s3_corridor', 'bg_s5_hangar', 'bg_s1_cabin_calm']) {
        this.bg = bgState(name); this.figs = []; this.drones = null; this.shake(4);
        await this.tw.wait(OP.alarm.rush);
      }
    }

    skip() {
      // 돌고 있던 연출과 소리를 모두 멈춘다
      this.tw.clear(); this.alarm = false; this._tap = null; this.typing = null; this.introMoreOn = false;
      if (this.introEl) this.introEl.style.opacity = 0;
      if (this.placeEl) this.placeEl.style.opacity = 0;
    }

    // ---------- 대사 → 상반신 / 방송 창 ----------
    onLine(line) {
      const broadcast = line.who === '방송' || line.who.indexOf('(방송)') >= 0;
      if (broadcast) {
        // 방송 중에는 큰 상반신을 띄우지 않는다. 있던 상반신은 듣는 사람으로 남는다.
        this.setSpeaker(null);
        const emergency = line.who === '방송';
        if (!emergency) { // 장면 1: 둥근 방송 창 대신 큰 상반신 (처음 한 번만 올라옴)
          const B = OP.bust;
          if (!this.bust) {
            this.bust = { a: 0, dy: B.rise };
            this.tw.to(this.bust, { a: 1, dy: 0 }, B.inT, { ease: 'outCubic' });
            this.whale = this.whale || { k: 0 };
            this.tw.to(this.whale, { k: 1 }, B.inT, { ease: 'outCubic' });
            if (this.dialog) this.dialog.nextDelay = B.inT; // 대화창은 함께 올라오고, 글자는 상반신이 다 올라온 뒤
          }
          this.bust.face = line.face;
          this.bc = null;
          return 'L';
        }
        this.bc = { face: line.face, emergency, pop: 0.6, glitch: 0, glitchAt: 1.5 };
        this.tw.to(this.bc, { pop: 1 }, 0.2, { ease: 'outBack' });
        return 'L';
      }
      this.bc = null; this.bust = null;
      return this.portraitLine(line);
    }

    // ---------- 매 프레임 ----------
    update(dt) {
      this.t += dt; this.tw.update(dt);
      if (this.typing) {
        const ty = this.typing; ty.t += dt;
        const n = Math.min(ty.spans.length, Math.floor(ty.t / OP.intro.type) + 1);
        for (; ty.shown < n; ty.shown++) ty.spans[ty.shown].style.visibility = 'visible';
        if (ty.shown >= ty.spans.length) { this.typing = null; ty.done(); }
      }
      if (this.introMoreOn) this.introMore.style.opacity = (0.5 + 0.5 * Math.cos(this.t * Math.PI * 2)).toFixed(2); // 1초에 한 번 깜빡임
      if (this.shakeAmt > 0.1) {
        this.sx = (Math.random() * 2 - 1) * this.shakeAmt; this.sy = (Math.random() * 2 - 1) * this.shakeAmt;
        this.shakeAmt *= Math.pow(0.02, dt);
      } else { this.shakeAmt = 0; this.sx = this.sy = 0; }
      // 행동 그림 번갈아
      for (const f of this.figs) if (f.frames) {
        f._ft = (f._ft || 0) + dt;
        if (f._ft >= f.frameT) {
          f._ft = 0; f._fi = 1 - (f._fi || 0); f.img = f.frames[f._fi];
          if (f.spark) this.spawnSparks(f);
        }
      }
      // 불꽃 입자
      for (const p of this.sparks) { p.x += p.vx * dt; p.y += p.vy * dt; p.vy += 420 * dt; p.life -= dt; }
      this.sparks = this.sparks.filter((p) => p.life > 0);
      if (this.clouds) for (const c of this.clouds) { c.x -= c.v * dt; if (c.x < -80) c.x = 440; }
      // 눈 깜빡임 (말하는 사람·듣는 사람 모두)
      this.updatePortraits(dt);
      if (this.bc) {
        this.bc.glitchAt -= dt; if (this.bc.glitch > 0) this.bc.glitch -= dt;
        if (this.bc.glitchAt <= 0) { this.bc.glitch = 0.12; this.bc.glitchAt = 1.5 + Math.random() * 2.5; }
      }
      // 경보음 (깜빡임과 같이 1초에 2번)
      if (this.alarm) {
        this.sirenClock -= dt;
        if (this.sirenClock <= 0) { this.sirenClock = 1 / OP.alarm.flashHz; HG.sfx.play('alarm'); }
      }
    }
    spawnSparks(f) {
      const im = HG.img(f.img); if (!im) return;
      const w = f.h * im.width / im.height;
      const x = f.x - w * 0.18, y = f.footY - f.h * 0.42; // 렌치 끝 근처
      for (let i = 0; i < 6; i++) this.sparks.push({ x, y, vx: (Math.random() * 2 - 1) * 90, vy: -60 - Math.random() * 120, life: 0.25 + Math.random() * 0.25 });
    }

    draw(ctx) {
      ctx.save(); ctx.translate(this.sx, this.sy);
      drawBg(ctx, this.bg);
      if (this.bg2) drawBg(ctx, this.bg2);
      if (this.whale && this.whale.k > 0) this.drawWhaleBand(ctx);
      for (const f of this.figs) {
        const breath = f.breath ? Math.sin(this.t * f.breath + (f.ph || 0)) * 2 : 0;
        const h = f.h * f.s;
        drawFig(ctx, f.img, f.x, f.footY + breath, h, f.flip, f.a);
        if (f.sparkle) this.drawSparkle(ctx, f);
      }
      for (const p of this.sparks) {
        ctx.fillStyle = p.life > 0.2 ? '#fff6c0' : C().amber;
        ctx.fillRect(p.x - 1.5, p.y - 1.5, 3, 3);
      }
      ctx.restore();
      if (this.clouds) drawClouds(ctx, this.clouds);
      // 조명이 어두워짐 + 빨간 경보등빛
      if (this.dark > 0) { ctx.fillStyle = 'rgba(0,0,0,' + this.dark + ')'; ctx.fillRect(0, 0, 360, 640); }
      if (this.drones) this.drawDrones(ctx);
      if (this.alarm || this.redRush) this.drawRedLight(ctx);
      if (this.bust) this.drawBust(ctx);
      this.drawPortraits(ctx);
      if (this.bc) this.drawBroadcast(ctx);
    }
    drawFront(ctx) {
      if (this.black.a > 0) { ctx.fillStyle = 'rgba(0,0,0,' + this.black.a + ')'; ctx.fillRect(0, 0, 360, 640); }
    }

    drawSparkle(ctx, f) {
      // 경례하는 손끝 옆의 작은 반짝임 (코드 도형)
      const im = HG.img(f.img); if (!im) return;
      const w = f.h * im.width / im.height;
      const x = f.x + w * 0.30, y = f.footY - f.h * 0.86, sp = f.sparkle;
      const r = 12 * sp.s * (0.8 + 0.2 * Math.sin(this.t * 14));
      ctx.save(); ctx.translate(x, y); ctx.rotate(this.t * 2);
      ctx.fillStyle = '#fff6e0'; ctx.strokeStyle = C().line; ctx.lineWidth = 1.5;
      ctx.beginPath();
      for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4, rr = i % 2 ? r * 0.35 : r; ctx.lineTo(Math.cos(a) * rr, Math.sin(a) * rr); }
      ctx.closePath(); ctx.fill(); ctx.stroke();
      ctx.restore();
    }

    drawDrones(ctx) {
      // 멀리 있는 까만 드론: 작은 몸통 + 양쪽 날개 + 깜빡이는 빨간 눈 (코드 도형)
      ctx.save(); ctx.translate(this.sx, this.sy);
      for (const d of this.drones) {
        if (d.a <= 0) continue;
        const x = d.x + Math.sin(this.t * 0.7 + d.ph) * 4, y = d.y + Math.sin(this.t * 1.3 + d.ph) * 2, r = 5 * d.s;
        ctx.globalAlpha = d.a;
        ctx.fillStyle = '#0b0b12';
        ctx.beginPath(); ctx.ellipse(x, y, r, r * 0.8, 0, 0, Math.PI * 2); ctx.fill();
        ctx.fillRect(x - r * 2.2, y - r * 0.35, r * 1.4, r * 0.5);
        ctx.fillRect(x + r * 0.8, y - r * 0.35, r * 1.4, r * 0.5);
        const glow = 0.6 + 0.4 * Math.sin(this.t * 6 + d.ph);
        ctx.fillStyle = 'rgba(255,40,30,' + (0.35 * glow) + ')';
        ctx.beginPath(); ctx.arc(x, y + r * 0.1, r * 0.9, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#ff3b2e';
        ctx.beginPath(); ctx.arc(x, y + r * 0.1, r * 0.38, 0, Math.PI * 2); ctx.fill();
      }
      ctx.restore();
    }

    drawRedLight(ctx) {
      // 화면 전체에서 도는 듯 깜빡임 (1초에 2번)
      const on = Math.sin(this.t * Math.PI * 2 * OP.alarm.flashHz) > 0;
      ctx.save();
      ctx.fillStyle = 'rgba(232,40,30,' + (on ? 0.32 : 0.1) + ')'; ctx.fillRect(0, 0, 360, 640);
      ctx.globalCompositeOperation = 'lighter';
      const a = this.t * Math.PI * 2 * 0.8;
      ctx.translate(180, 40);
      for (const off of [0, Math.PI]) {
        ctx.beginPath(); ctx.moveTo(0, 0);
        ctx.arc(0, 0, 800, a + off - 0.28, a + off + 0.28); ctx.closePath();
        ctx.fillStyle = 'rgba(255,40,30,0.22)'; ctx.fill();
      }
      ctx.restore();
    }

    // 장면 1: 구름고래를 40px 위로, 90% 크기로 (배경 전체를 줄임).
    // 줄이면 가장자리(옆 18px, 아래)가 비므로, 줄인 그림의 맨 가장자리 몇 픽셀을 그 빈 곳까지 늘려 채운다.
    // 가장자리는 하늘·구름뿐이라 색이 그대로 이어져 경계가 보이지 않는다
    drawWhaleBand(ctx) {
      const W = OP.bust.whale, k = this.whale.k;
      const im = HG.img(this.bg.name); if (!im) return;
      const cs = Math.max(360 / im.width, 640 / im.height), cw = im.width * cs, chh = im.height * cs;
      const s = 1 + (W.scale - 1) * k, dy = -W.up * k;
      const bw = cw * s, bh = chh * s, bx = 180 - bw / 2, by = W.pivotY - (W.pivotY - (320 - chh / 2)) * s + dy;
      const iw = im.width, ih = im.height, e = W.edge; // e: 늘릴 가장자리 두께 (원본 픽셀)
      const bot = by + bh, gapB = 640 - bot;
      ctx.drawImage(im, bx, by, bw, bh);
      if (bx > 0) {
        ctx.drawImage(im, 0, 0, e, ih, 0, by, bx + 0.5, bh);                  // 왼쪽
        ctx.drawImage(im, iw - e, 0, e, ih, bx + bw - 0.5, by, bx + 0.5, bh); // 오른쪽
      }
      if (gapB > 0) {
        ctx.drawImage(im, 0, ih - e, iw, e, bx, bot - 0.5, bw, gapB + 0.5);   // 아래
        if (bx > 0) {
          ctx.drawImage(im, 0, ih - e, e, e, 0, bot - 0.5, bx + 0.5, gapB + 0.5);
          ctx.drawImage(im, iw - e, ih - e, e, e, bx + bw - 0.5, bot - 0.5, bx + 0.5, gapB + 0.5);
        }
      }
    }
    // 장면 1: 방송하는 태산 큰 상반신 + 뒤쪽 크림빛 + 가로줄 무늬 + 어깨 스피커
    drawBust(ctx) {
      const B = OP.bust, b = this.bust, c = C();
      const im = HG.img(b.face); if (!im || b.a <= 0) return;
      const talking = this.dialog && !this.dialog.done;
      const breath = talking ? Math.sin(this.t * Math.PI * 2 / B.breathT) * B.breath : 0;
      const h = B.h, w = h * im.width / im.height, x = B.cx - w / 2, y = B.bottom - h + b.dy + breath;
      ctx.save(); ctx.globalAlpha = b.a;
      // 뒤쪽 둥근 크림빛
      const gcx = B.cx, gcy = y + h * 0.5;
      const g = ctx.createRadialGradient(gcx, gcy, 0, gcx, gcy, B.glowR);
      g.addColorStop(0, 'rgba(255,246,224,' + B.glowA + ')'); g.addColorStop(1, 'rgba(255,246,224,0)');
      ctx.fillStyle = g; ctx.beginPath(); ctx.arc(gcx, gcy, B.glowR, 0, Math.PI * 2); ctx.fill();
      // 상반신 + 그 위에만 가로줄 (2px 간격, 8%)
      if (!this._bustC) { this._bustC = document.createElement('canvas'); }
      const bc = this._bustC; bc.width = Math.ceil(w); bc.height = Math.ceil(h);
      const g2 = bc.getContext('2d');
      g2.drawImage(im, 0, 0, w, h);
      g2.globalCompositeOperation = 'source-atop';
      g2.fillStyle = 'rgba(10,14,30,' + B.lines + ')';
      for (let yy = 0; yy < h; yy += 2) g2.fillRect(0, yy, w, 1);
      ctx.drawImage(bc, x, y, w, h);
      // 오른쪽 어깨 놋쇠 스피커 (지름 36) + 말하는 동안 소리 물결
      const sx = x + w * B.speaker.fx, sy = y + h * B.speaker.fy, r = B.speaker.d / 2;
      ctx.beginPath(); ctx.arc(sx, sy, r, 0, Math.PI * 2);
      ctx.fillStyle = c.brass; ctx.fill(); ctx.lineWidth = 2.5; ctx.strokeStyle = c.line; ctx.stroke();
      ctx.beginPath(); ctx.arc(sx, sy, r - 4, 0, Math.PI * 2); ctx.lineWidth = 1.5; ctx.strokeStyle = c.brassDark; ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(sx - 9, sy - 4); ctx.lineTo(sx - 4, sy - 4); ctx.lineTo(sx + 3, sy - 9); ctx.lineTo(sx + 3, sy + 9); ctx.lineTo(sx - 4, sy + 4); ctx.lineTo(sx - 9, sy + 4); ctx.closePath();
      ctx.fillStyle = c.text; ctx.fill(); ctx.lineWidth = 1.2; ctx.strokeStyle = c.line; ctx.stroke();
      if (talking) {
        ctx.lineWidth = 2; ctx.lineCap = 'round'; ctx.strokeStyle = c.text;
        if (Math.sin(this.t * 12) > -0.3) { ctx.beginPath(); ctx.arc(sx + 4, sy, 9, -0.7, 0.7); ctx.stroke(); }
        if (Math.sin(this.t * 12 - 1.2) > -0.3) { ctx.beginPath(); ctx.arc(sx + 4, sy, 14, -0.7, 0.7); ctx.stroke(); }
      }
      ctx.restore();
    }

    // 방송 창: 둥근 놋쇠 틀 + 얼굴(또는 빨간 경광등) + 주사선 + 스피커
    drawBroadcast(ctx) {
      const B = OP.broadcast, bc = this.bc, c = C();
      const R = B.d / 2, r = R - 8;
      ctx.save();
      ctx.translate(B.cx, B.cy); ctx.scale(bc.pop, bc.pop); ctx.translate(-B.cx, -B.cy);
      // 틀 (지시서 5): 배의 둥근 창문 — 바깥 line + brass 3px + 안쪽 brassDark 가는 줄 + 리벳 4개
      ctx.beginPath(); ctx.arc(B.cx, B.cy, R, 0, Math.PI * 2);
      ctx.fillStyle = c.brassDark; ctx.fill(); ctx.lineWidth = 2; ctx.strokeStyle = c.line; ctx.stroke();
      ctx.beginPath(); ctx.arc(B.cx, B.cy, R - 2.5, 0, Math.PI * 2); ctx.lineWidth = 3; ctx.strokeStyle = c.brass; ctx.stroke();
      ctx.beginPath(); ctx.arc(B.cx, B.cy, r, 0, Math.PI * 2);
      ctx.fillStyle = c.panel; ctx.fill(); ctx.lineWidth = 1.5; ctx.strokeStyle = c.line; ctx.stroke();
      ctx.beginPath(); ctx.arc(B.cx, B.cy, r + 2, 0, Math.PI * 2); ctx.lineWidth = 1; ctx.strokeStyle = c.brassDark; ctx.stroke();
      for (let i = 0; i < 4; i++) { const a = Math.PI / 4 + i * Math.PI / 2; HG.ui.draw.rivet(ctx, B.cx + Math.cos(a) * (R - 4.5), B.cy + Math.sin(a) * (R - 4.5)); }
      // 안쪽
      ctx.save();
      ctx.beginPath(); ctx.arc(B.cx, B.cy, r - 1, 0, Math.PI * 2); ctx.clip();
      if (bc.emergency) this.drawBeacon(ctx, B.cx, B.cy, r);
      else {
        const im = HG.img(bc.face);
        if (im) {
          // 얼굴만 보이게 잘라 넣기
          const sw = im.width * 0.62, sx = (im.width - sw) / 2, sy = im.height * 0.06;
          const gx = bc.glitch > 0 ? (Math.random() * 2 - 1) * 4 : 0;
          ctx.drawImage(im, sx, sy, sw, sw, B.cx - r + gx, B.cy - r, r * 2, r * 2);
          if (bc.glitch > 0) { // 지지직: 가로 조각 하나를 옆으로 밀기
            const yy = B.cy - r + Math.random() * r * 2;
            ctx.drawImage(im, sx, sy + (yy - (B.cy - r)) / (r * 2) * sw, sw, 6 / (r * 2) * sw, B.cx - r - 6, yy, r * 2, 6);
          }
        }
        // 주사선: 가는 가로 줄 + 위에서 아래로 천천히 흐르는 밝은 띠
        ctx.fillStyle = 'rgba(10,14,30,0.22)';
        for (let y = B.cy - r; y < B.cy + r; y += 3) ctx.fillRect(B.cx - r, y, r * 2, 1);
        const band = B.cy - r + ((this.t * 22) % (r * 2 + 16)) - 8;
        ctx.fillStyle = 'rgba(200,230,255,0.12)'; ctx.fillRect(B.cx - r, band, r * 2, 8);
      }
      ctx.restore();
      // 비상: 틀 전체가 빨간빛으로 깜빡임
      if (bc.emergency && Math.sin(this.t * Math.PI * 4) > 0) {
        ctx.beginPath(); ctx.arc(B.cx, B.cy, R + 2, 0, Math.PI * 2);
        ctx.lineWidth = 5; ctx.strokeStyle = 'rgba(232,69,58,0.9)'; ctx.stroke();
      }
      // 스피커 (오른쪽 아래) + 대사 중 소리 물결 호 2개
      const sx = B.cx + R * 0.74, sy = B.cy + R * 0.74;
      ctx.beginPath(); ctx.arc(sx, sy, 13, 0, Math.PI * 2);
      ctx.fillStyle = c.brass; ctx.fill(); ctx.lineWidth = 2; ctx.strokeStyle = c.line; ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(sx - 7, sy - 3); ctx.lineTo(sx - 3, sy - 3); ctx.lineTo(sx + 2, sy - 7); ctx.lineTo(sx + 2, sy + 7); ctx.lineTo(sx - 3, sy + 3); ctx.lineTo(sx - 7, sy + 3); ctx.closePath();
      ctx.fillStyle = c.text; ctx.fill(); ctx.lineWidth = 1.2; ctx.stroke();
      const talking = this.dialog && !this.dialog.done;
      if (talking) {
        ctx.lineWidth = 2; ctx.lineCap = 'round'; ctx.strokeStyle = c.text;
        if (Math.sin(this.t * 12) > -0.3) { ctx.beginPath(); ctx.arc(sx + 2, sy, 9, -0.7, 0.7); ctx.stroke(); }
        if (Math.sin(this.t * 12 - 1.2) > -0.3) { ctx.beginPath(); ctx.arc(sx + 2, sy, 14, -0.7, 0.7); ctx.stroke(); }
      }
      ctx.restore();
    }

    drawBeacon(ctx, cx, cy, r) {
      const c = C();
      ctx.fillStyle = '#3a0d0d'; ctx.fillRect(cx - r, cy - r, r * 2, r * 2);
      const on = Math.sin(this.t * Math.PI * 4) > 0;
      // 빛줄기 (돌아감)
      ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.translate(cx, cy + 2);
      const a = this.t * 6;
      for (const off of [0, Math.PI]) { ctx.beginPath(); ctx.moveTo(0, 0); ctx.arc(0, 0, r * 1.5, a + off - 0.35, a + off + 0.35); ctx.closePath(); ctx.fillStyle = 'rgba(255,60,40,0.35)'; ctx.fill(); }
      ctx.restore();
      // 받침
      ctx.lineWidth = 2; ctx.strokeStyle = c.line;
      ctx.fillStyle = c.brass; HG.ui.draw.rr(ctx, cx - 20, cy + 10, 40, 10, 3); ctx.fill(); ctx.stroke();
      // 둥근 머리
      ctx.beginPath(); ctx.arc(cx, cy + 10, 16, Math.PI, 0); ctx.closePath();
      ctx.fillStyle = on ? c.red : '#9a2a22'; ctx.fill(); ctx.stroke();
      ctx.fillStyle = 'rgba(255,255,255,0.7)'; ctx.fillRect(cx - 9, cy - 1, 4, 7);
    }
  }

  // 글자 외곽선 (text-shadow 고리)
  function ring(px, col) {
    const out = [];
    for (let i = 0; i < 16; i++) { const a = i * Math.PI / 8; out.push((Math.cos(a) * px).toFixed(1) + 'px ' + (Math.sin(a) * px).toFixed(1) + 'px 0 ' + col); }
    return out.join(',');
  }

  // 작은 하얀 구름 조각 (코드로 그림)
  function makeClouds() {
    const list = [];
    for (let i = 0; i < 6; i++) list.push({ x: 40 + i * 75 + Math.random() * 30, y: 380 + Math.random() * 220, s: 0.6 + Math.random() * 0.7, v: 10 + Math.random() * 14 });
    return list;
  }
  function drawClouds(ctx, list) {
    ctx.save(); ctx.fillStyle = 'rgba(255,255,255,0.85)';
    for (const c of list) {
      ctx.beginPath();
      ctx.ellipse(c.x, c.y, 34 * c.s, 12 * c.s, 0, 0, Math.PI * 2);
      ctx.ellipse(c.x - 14 * c.s, c.y - 8 * c.s, 16 * c.s, 12 * c.s, 0, 0, Math.PI * 2);
      ctx.ellipse(c.x + 10 * c.s, c.y - 11 * c.s, 19 * c.s, 14 * c.s, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  Object.assign(OpeningDirector.prototype, Portraits);
  HG.directors = Object.assign(HG.directors || {}, { OpeningDirector });
  HG.vnPortraits = Portraits;
  HG.opening = { OP };
})();
