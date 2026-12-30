// 스테이지 1 장면: 객실을 옆에서 자른 그림 (수정 지시서 2, 긴박함은 수정 지시서 3).
// 벽은 6초 만에 부서지고(110→104초, 수정 지시서 6, 팔은 벽 밖에서 두드림), 팔은 곧바로 승객 바로 앞까지 뻗은 뒤 0초까지 찌르고 물러나기를 반복한다.
// 팔의 기준선은 남은 시간만으로 정해진다. 찌르기는 기준선보다 왼쪽으로 가지 않아서 0초 전에는 승객에게 닿지 않는다.
// 퍼즐 반응은 보여 주기만 하고 남은 시간과 기준선은 바꾸지 않는다.
(function () {
  const HG = (window.HG = window.HG || {});
  const { Tweener, ease } = HG.util;
  const { drawCover, drawFig, figSize } = HG.scene;
  const C = () => HG.colors;

  // 배치 값 (bg_s1_side_0을 360×640에 깔고 잰 값) — 화면을 보며 여기만 고친다
  const SIDE = {
    floorY: 272,                                   // 모든 인물의 발끝
    haram: { x: 84, h: 126 },                      // 머리 끝 y 146 (짐칸 아래)
    crowd: { h: 118, scaredH: 90, swap: 0.2, jump: 3, jumpT: 0.15, flinch: 0.98, flinchT: 0.15 }, // 오른쪽 끝 = danger.reachX
    garam: { from: 20, to: 60, h: 130, walk: 0.6, frame: 0.15 },
    door: { x: 12, y: 140, w: 54, h: 122 },
    lamps: { x: 20, y: 168, w: 38, h: 36, r: 3.6 }, // 2줄×4
    arm: {
      cy: 214, thick: 30, overlap: 2,              // 팔 중심선, 화면에서 팔 굵기(이음 고리 높이)
      heads: {
        open: { img: 'arm_side_head_open', ring: 254, cy: 239 },
        grab: { img: 'arm_side_head_grab', ring: 254, cy: 150 },
        hit: { img: 'arm_side_head_hit', ring: 255, cy: 254 },
      },
      segs: {
        normal: { img: 'arm_side_segment', ring: 310, cy: 174 },
        damaged: { img: 'arm_side_segment_damaged', ring: 309, cy: 257 },
      },
      outX: 372,          // 화면 밖 (시작 장면에서 처음 나타나기 전)
      waitX: 345,         // 벽 단계: 벽 밖 하늘 띠(345~360)에 머리만 살짝
      enterT: 0.6,        // 벽을 뚫고 들어오는 시간
      wobbleY: 1.5, wobbleT: 1.2, wobbleRot: 2, // 다가오는 동안 흔들림 (px, 초, 도)
      knockX: 6, knockT: 0.25,
      hitPush: 20, hitIn: 0.1, hitBack: 0.6,     // 퍼즐로 맞았을 때: 20px 밀려났다가 0.6초에 돌아옴
      grabMore: 12, grabT: 0.3,
    },
    wallX: 340,           // 먼지·파편이 나오는 벽 자리
    bgSwap: 0.3,
    sceneBottom: 292,     // 빨간 경보는 이 위(장면)에만
    ceilLights: [[68, 90], [170, 90], [272, 90]], // 배경 천장등 3개 자리
    ceilR: 28,
    cheer: { show: 1.2 },
  };
  let CUR = null; // 이 판의 스테이지 1 설정 (실패 도움이 들어간 사본, 수정 지시서 6)
  const ST = () => CUR || HG.stages[1];
  const D = () => ST().danger;
  const lerp = (a, b, k) => a + (b - a) * k;

  class SideScene {
    constructor(st) {
      if (st) CUR = st;
      this.tw = new Tweener();
      this.t = 0;
      this.left = ST().timeLimit;
      this.phase = 0;
      this.bg = D().phases[0].bg; this.bgNext = null; this.bgMix = { a: 0 };
      this.shakeAmp = 0; this.shakeDur = 1; this.shakeT = 0; this.sx = 0; this.sy = 0;
      this.armIn = { v: 1 };          // 0 = 화면 밖, 1 = 제자리 (시작 장면에서만 0부터)
      this.enter = { p: 0 };          // 벽을 뚫고 들어오기 0→1
      this.knockT = 0; this.knockPow = 1; this.knockClock = D().phases[0].knock; this.skipOne = false;
      this.thrust = null;             // {t} 찌르기 진행 (초)
      this.thrustClock = 0;
      this.hitT = 0;                  // 맞음 반응 남은 시간
      this.failTip = null;
      this.grab = false; this.armOnTop = false;
      this.frozen = false;
      this.alarmOn = false; this.sirenClock = 0;
      this.lamps = []; for (let i = 0; i < 8; i++) this.lamps.push({ on: false, pop: 0 });
      this.lampFlash = { a: 0 };
      this.crowd = { cur: null, prev: null, mix: { a: 1 }, dy: { v: 0 }, sq: { v: 1 } };
      this.crowdForce = null;         // 컷신에서 승객 그림을 정할 때
      this.haramForce = null;         // {img, flip}
      this.extras = [];               // 장면에 더 올리는 인물 {img, frames, frameT, x, h, a}
      this.parts = [];                // 먼지·파편·불꽃
      this.dustRain = 0;
      this.cheerT = 0;
      this.doorDX = { v: 0 };
      this.boardDim = { a: 0 };       // 시작 장면: 퍼즐판 어둡게
      this.flashWhite = { a: 0 };
      this.dark = { a: 0 };
      this.heartClock = 0;
      this.updateCrowd(true);
    }

    // ---------- 남은 시간 → 단계 ----------
    phaseOf(left) { return Math.max(0, D().phases.findIndex((p) => left > p.above)); }
    setTime(left) {
      this.left = left;
      const idx = this.phaseOf(left);
      if (idx > this.phase) this.setPhase(idx, true); // 단계는 올라가기만 한다
    }
    setPhase(idx, animate) {
      const ph = D().phases[idx];
      this.phase = idx;
      this.knockClock = ph.knock;
      if (!animate) { this.bg = ph.bg; this.bgNext = null; if (idx === 3) this.enter.p = 1; return; }
      // 배경 바꾸기: 0.3초 겹쳐 바꾸기 + 흔들림 4px 0.3초 + 큰 쿠궁 + 벽 쪽 작은 파편
      this.bgNext = ph.bg; this.bgMix.a = 0;
      this.tw.to(this.bgMix, { a: 1 }, SIDE.bgSwap).then(() => { if (this.bgNext === ph.bg) { this.bg = ph.bg; this.bgNext = null; } });
      this.shake(4, 0.3); HG.sfx.play('boom'); HG.haptic.play('wallPhase');
      this.burst(SIDE.wallX, 150, 8, 'chunk');
      this.dustRain = Math.max(this.dustRain || 0, D().wallBreakDust || 0); // 지시서 7: 돌가루도 함께
      if (idx === 3) { this.tw.to(this.enter, { p: 1 }, SIDE.arm.enterT, { ease: 'outCubic' }); this.thrustClock = 1.0; }
    }
    stageB() { return this.phase >= 3; }
    // 기준선: 뚫고 들어오면 approach초 동안 승객 바로 앞(reachX + hoverD)까지 빠르게 뻗고,
    // 그 뒤 0초까지 승객 오른쪽 끝(reachX)으로 아주 천천히 다가간다 (남은 시간만으로 정해짐)
    baseX() {
      const d = D(), el = d.breakAt - this.left, near = d.reachX + d.hoverD;
      if (el <= 0) return d.enterX;
      if (el < d.approach) return d.enterX + (near - d.enterX) * ease.outCubic(el / d.approach);
      return d.reachX + d.hoverD * Math.max(0, this.left) / (d.breakAt - d.approach);
    }
    dist() { return this.baseX() - D().reachX; }
    thrustEvery() { return D().thrustEvery.find((e) => this.left > e.above).t; }
    // 찌르기 정도 0(쉬는 자리)~1(기준선)
    thrustK() {
      const th = this.thrust; if (!th) return 0;
      const T = D().thrust, t = th.t;
      if (t < T.in) return Math.min(1, th.from + (1 - th.from) * ease.outCubic(t / T.in));
      if (t < T.in + T.hold) return 1;
      return 1 - ease.inOutQuad(Math.min(1, (t - T.in - T.hold) / T.out));
    }

    // 팔 끝(왼쪽 끝) x
    baseTip() {
      const A = SIDE.arm;
      let x = A.waitX;
      if (this.stageB()) {
        const J = HG.tuning.armJab, jab = this.frozen ? 0 : J.s1 * HG.util.jab(this.t, J) * (1 - this.thrustK()) * this.enter.p; // 찌르기 사이에도 앞뒤로 위협 (2026-12-07)
        x = lerp(A.waitX, this.baseX() + D().rest * (1 - this.thrustK()) - jab, this.enter.p);
      }
      return lerp(A.outX, x, this.armIn.v);
    }
    hitPush() {
      const A = SIDE.arm, h = this.hitT; if (h <= 0) return 0;
      if (h > A.hitBack) return lerp(this.hitFrom || 0, A.hitPush, (A.hitIn + A.hitBack - h) / A.hitIn); // 빠르게 밀려남
      return A.hitPush * ease.inOutQuad(h / A.hitBack);                          // 천천히 돌아옴
    }
    tipX() {
      if (this.failTip) return this.failTip.v;
      const A = SIDE.arm;
      const knock = this.knockT > 0 ? A.knockX * this.knockPow * Math.sin(Math.PI * (1 - this.knockT / A.knockT)) : 0;
      return this.baseTip() - knock + this.hitPush();
    }

    // ---------- 연출 ----------
    shake(amp, dur) {
      if (!HG.settings.get('shake')) return; // 수정 45
      if (this.shakeT > 0 && amp < this.shakeAmp * (this.shakeT / this.shakeDur)) return;
      this.shakeAmp = amp; this.shakeDur = dur; this.shakeT = dur;
    }
    // 두드리기: 머리가 왼쪽으로 나갔다 0.25초에 돌아옴 + 흔들림 + 쿠궁 + 벽에서 먼지. 첫 타격부터 빨간 경보
    knock(pow) {
      this.knockPow = pow || 1; this.knockT = SIDE.arm.knockT;
      if (pow > 1) { this.shake(6, 0.4); HG.sfx.play('boom'); }
      else { this.shake(2, 0.15); HG.sfx.play('thud'); }
      this.burst(SIDE.wallX, SIDE.arm.cy, 4 + Math.floor(Math.random() * 3), 'dust');
      if (!this.frozen) this.alarmOn = true;
    }
    // 찌르기 한 번: 쉬는 자리 → 기준선 0.3초 → 0.2초 멈춤 → 0.9초에 물러남
    startThrust() { this.thrust = { t: 0, from: 0, hitDone: false }; }
    thrustReached() {
      this.shake(3, 0.15); HG.sfx.play('thud'); HG.haptic.play('thrust');
      const T7 = HG.screen && HG.screen.tension; if (T7) T7.shout(HG.text.shout[1], D().reachX - 40, SIDE.floorY - SIDE.crowd.h - 2); // 짧은 외침 (지시서 7)
      this.burst(this.baseX() - 4, SIDE.arm.cy, 3 + Math.floor(Math.random() * 3), 'spark');
      const q = this.crowd.sq, K = SIDE.crowd; // 승객이 움찔 (세로 98%로 눌렸다 돌아옴)
      this.tw.to(q, { v: K.flinch }, K.flinchT / 2).then(() => this.tw.to(q, { v: 1 }, K.flinchT / 2));
    }
    burst(x, y, n, kind) {
      for (let i = 0; i < n; i++) {
        const chunk = kind === 'chunk', spark = kind === 'spark';
        this.parts.push({
          x: x + (Math.random() * 2 - 1) * 6, y: y + (Math.random() * 2 - 1) * (chunk ? 60 : 18),
          vx: spark ? (Math.random() * 2 - 1) * 110 : -20 - Math.random() * 60, vy: spark ? -40 - Math.random() * 110 : -30 - Math.random() * 50,
          g: spark ? 380 : 260, life: spark ? 0.3 + Math.random() * 0.2 : 0.6 + Math.random() * 0.4,
          size: chunk ? 3 + Math.random() * 3 : spark ? 2.5 : 2 + Math.random() * 2,
          color: chunk ? '#5a4030' : spark ? '#fff2a8' : '#d8c3a0', kind,
        });
      }
    }

    // ---------- 퍼즐 → 장면 반응 ----------
    onUnlock(index) {
      const L = this.lamps[index]; if (!L) return;
      L.on = true; L.pop = 1; this.tw.to(L, { pop: 0 }, 0.3, { ease: 'outBack' });
    }
    // 4개 이상 맞춤·특수 블록: 팔이 맞음 → 20px 밀려났다 0.6초에 돌아오고 다음 찌르기(두드리기) 한 번 건너뜀.
    // 이미 밀려나 있으면 처음부터 다시 하지 않고 돌아오는 길이만 다시 센다.
    onHit() {
      if (this.frozen || this.grab || this.armIn.v < 1) return;
      const A = SIDE.arm, fresh = this.hitT <= 0;
      // 찌르던 중이면 그 자리에서 쉬는 자리+20px로 튕겨 나간다 (찌르기는 끝냄)
      const from = this.stageB() ? -D().rest * this.thrustK() : 0, sparkX = this.tipX() + 8;
      this.thrust = null;
      if (fresh) { this.hitT = A.hitIn + A.hitBack; this.hitFrom = from; }
      else if (this.hitT <= A.hitBack) this.hitT = A.hitBack; // 돌아오는 중이면 돌아오기만 처음부터
      this.skipOne = true;
      if (fresh) this.burst(sparkX, A.cy, 6, 'spark');
    }
    onMatch(d) { if (d && d.count >= 4) this.onHit(); }
    onSpecial() { this.onHit(); }
    onCombo(d) { if (d && d.combo >= 3) this.cheerT = SIDE.cheer.show; }
    onDebrisWarn() { this.dustRain = ST().debris.warn; }
    onDebrisIn() { this.shake(2, 0.15); }
    allLampsFlash() {
      this.lamps.forEach((L) => (L.on = true));
      this.lampFlash.a = 1; this.tw.to(this.lampFlash, { a: 0 }, 0.6);
    }
    freeze() { this.frozen = true; this.dustRain = 0; this.alarmOn = false; }
    // 실패: 머리를 잡는 그림으로, 인물 위로 올라와 승객 쪽으로 12px 더 뻗음 → 흔들림 → 0.8초 동안 70% 어두워짐
    async failSequence() {
      const A = SIDE.arm;
      this.failTip = { v: this.tipX() };
      this.frozen = true; this.alarmOn = false; this.hitT = 0;
      this.grab = true; this.armOnTop = true;
      this.tw.to(this.failTip, { v: D().reachX - A.grabMore }, A.grabT, { ease: 'outQuad' });
      this.shake(6, 0.4); HG.sfx.play('thud');
      await this.tw.wait(0.4);
      await this.tw.to(this.dark, { a: 0.7 }, 0.8);
    }

    // ---------- 승객·하람 ----------
    crowdWant() {
      if (this.crowdForce) return this.crowdForce;
      if (!this.stageB()) return D().phases[this.phase].crowd;
      return this.dist() <= D().close ? 'crowd_brace' : 'crowd_huddle';
    }
    updateCrowd(now) {
      const want = this.crowdWant(), c = this.crowd;
      if (want === c.cur) return;
      c.prev = now ? null : c.cur; c.cur = want; c.mix.a = now ? 1 : 0;
      if (!now) this.tw.to(c.mix, { a: 1 }, SIDE.crowd.swap).then(() => { if (c.cur === want) c.prev = null; });
      if (!now && want === 'passengers_calm_window_full') { // 소리에 놀라 위로 살짝 움찔
        const K = SIDE.crowd;
        this.tw.to(c.dy, { v: -K.jump }, K.jumpT / 2, { ease: 'outQuad' }).then(() => this.tw.to(c.dy, { v: 0 }, K.jumpT / 2, { ease: 'inQuad' }));
      }
    }
    haramPose() {
      if (this.haramForce) return this.haramForce;
      // 평소: 문 쪽(왼쪽)을 보고 안내. 가까워지면 오른쪽을 보고 팔을 벌려 막음
      if (this.stageB() && this.dist() <= D().close) return { img: 'haram_guide', flip: false };
      return { img: 'haram_guide', flip: true };
    }
    // 빨간 경보 단계 1~4 (0 = 꺼짐)
    alarmLevel() {
      if (!this.alarmOn || this.frozen) return 0;
      if (!this.stageB()) return this.phase < 2 ? 1 : 2;
      return D().alarmByTime.find((e) => this.left > e.above).lv;
    }

    // 지시서 7: 벽 25% 아래 또는 마지막 10초 붉은 가장자리 (tension.js가 화면 전체에 그림)
    redEdgeOn() { const R = D().redEdge; return !!R && this.alarmOn !== false && !this.frozen && this.left != null && this.left > 0 && (this.left <= R.at || this.phase >= R.wallPhase); }
    redEdgeAlpha() { const R = D().redEdge, k = 0.5 + 0.5 * Math.sin(this.t * Math.PI * 2 / R.period); return R.lo + (R.hi - R.lo) * k; }

    // ---------- 매 프레임 ----------
    // active: 시간이 흐르는 중 (튜토리얼·일시정지·컷신 때는 false)
    update(dt, active) {
      this.t += dt;
      this.tw.update(dt);
      if (this.shakeT > 0) {
        this.shakeT = Math.max(0, this.shakeT - dt);
        const a = this.shakeAmp * (this.shakeT / this.shakeDur);
        this.sx = (Math.random() * 2 - 1) * a; this.sy = (Math.random() * 2 - 1) * a;
      } else this.sx = this.sy = 0;
      const live = active && !this.frozen && this.armIn.v >= 1;
      if (live && this.stageB()) this.alarmOn = true; // 다시 하기에서 시간을 건너뛰어도 경보가 켜지게
      // 벽 단계: 두드리기
      if (live && !this.stageB()) {
        this.knockClock -= dt;
        if (this.knockClock <= 0) {
          this.knockClock = D().phases[this.phase].knock;
          if (this.skipOne) this.skipOne = false; else this.knock(1);
        }
      }
      // 벽을 뚫은 뒤: 찌르고 물러나기
      if (live && this.stageB() && this.enter.p >= 1) {
        this.thrustClock -= dt;
        if (this.thrustClock <= 0) {
          this.thrustClock = this.thrustEvery();
          if (this.skipOne) this.skipOne = false; else this.startThrust();
        }
      }
      if (this.thrust && !this.frozen) {
        const T = D().thrust;
        this.thrust.t += dt;
        if (!this.thrust.hitDone && this.thrust.t >= T.in) { this.thrust.hitDone = true; this.thrustReached(); }
        if (this.thrust.t >= T.in + T.hold + T.out) this.thrust = null;
      }
      if (this.knockT > 0) this.knockT = Math.max(0, this.knockT - dt);
      if (this.hitT > 0) this.hitT = Math.max(0, this.hitT - dt);
      // 경보음 (소리 끄기 설정을 따름, 효과음의 절반 크기)
      const lv = this.alarmLevel();
      if (lv && active) {
        this.sirenClock -= dt;
        if (this.sirenClock <= 0) { this.sirenClock = this.redEdgeOn() ? D().redEdge.siren : D().alarm[lv - 1].siren; HG.sfx.play('siren'); }
      }
      if (this.dustRain > 0) {
        this.dustRain -= dt;
        if (Math.random() < dt * 14) this.parts.push({ x: 326 + Math.random() * 22, y: 44 + Math.random() * 16, vx: (Math.random() * 2 - 1) * 8, vy: 10 + Math.random() * 20, g: 60, life: 1.4, size: 1.5 + Math.random() * 1.5, color: '#d8c3a0', kind: 'dust' });
      }
      for (const p of this.parts) { p.x += p.vx * dt; p.y += p.vy * dt; p.vy += p.g * dt; p.life -= dt; }
      this.parts = this.parts.filter((p) => p.life > 0 && p.y < 300);
      if (this.cheerT > 0) this.cheerT -= dt;
      for (const e of this.extras) if (e.frames) {
        e._ft = (e._ft || 0) + dt;
        if (e._ft >= e.frameT) { e._ft = 0; e._fi = 1 - (e._fi || 0); e.img = e.frames[e._fi]; }
      }
      this.updateCrowd(false);
      if (active && !this.frozen && this.left <= 10) { this.heartClock -= dt; if (this.heartClock <= 0) { this.heartClock = 1; HG.Tension.heart(); } } // 수정 57: 위험 연출(tension.js)이 북에 맞춰 내고 있으면 겹치지 않게
    }

    // ---------- 그리기 ----------
    // 배경 + 문 + 램프 + 로봇 팔 + 인물 (흔들림 적용). 퍼즐판 아래 층
    drawBack(ctx) {
      ctx.save();
      ctx.translate(this.sx, this.sy);
      drawCover(ctx, HG.img(this.bg));
      if (this.bgNext) drawCover(ctx, HG.img(this.bgNext), this.bgMix.a);
      if (this.doorDX.v) this.drawDoor(ctx);
      this.drawLamps(ctx);
      if (!this.armOnTop) this.drawArm(ctx);
      this.drawCrowd(ctx);
      const hp = this.haramPose();
      drawFig(ctx, hp.img, SIDE.haram.x, SIDE.floorY, SIDE.haram.h, hp.flip);
      for (const e of this.extras) drawFig(ctx, e.img, e.x, SIDE.floorY, e.h, e.flip, e.a);
      if (this.armOnTop) this.drawArm(ctx);
      for (const p of this.parts) {
        ctx.globalAlpha = Math.min(1, p.life * 3);
        ctx.fillStyle = p.color; ctx.fillRect(p.x - p.size / 2, p.y - p.size / 2, p.size, p.size);
      }
      ctx.globalAlpha = 1;
      if (this.cheerT > 0) this.drawCheer(ctx);
      ctx.restore();
    }
    // 승객 무리: 보이는 몸의 오른쪽 끝을 팔이 닿는 지점(reachX)에 맞춘다
    drawCrowd(ctx) {
      const c = this.crowd, K = SIDE.crowd, R = D().reachX;
      const one = (name, a) => {
        const h = /^crowd_/.test(name) ? K.scaredH : K.h; // 엎드린 승객만 작게 (2026-12-06 사용자 요청: 모든 스테이지 90, 예전 118 → 100). 평온한 승객은 그대로
        const f = figSize(name, h); if (!f || a <= 0) return;
        drawFig(ctx, name, R - f.visW / 2, SIDE.floorY + c.dy.v, h, false, a, c.sq.v);
      };
      if (c.prev) one(c.prev, 1 - c.mix.a);
      one(c.cur, c.prev ? c.mix.a : 1);
    }
    // 그림 속 문만 떼어 내 흔든다 (성공 장면)
    drawDoor(ctx) {
      const im = HG.img(this.bg); if (!im) return;
      const k = Math.max(360 / im.width, 640 / im.height), ox = (360 - im.width * k) / 2, oy = (640 - im.height * k) / 2;
      const d = SIDE.door;
      ctx.drawImage(im, (d.x - ox) / k, (d.y - oy) / k, d.w / k, d.h / k, d.x + this.doorDX.v, d.y, d.w, d.h);
    }
    drawLamps(ctx) {
      const L = SIDE.lamps, dr = HG.ui.draw, c = C();
      dr.brassFrame(ctx, L.x - 4, L.y - 3, L.w + 8, L.h + 6, 6, 2.5, c.panel);
      const blink = 0.7 + 0.3 * Math.sin(this.t * 3);
      this.lamps.forEach((lp, i) => {
        const cx = L.x + ((i % 4) + 0.5) * L.w / 4, cy = L.y + (Math.floor(i / 4) + 0.5) * L.h / 2;
        const r = L.r * (1 + lp.pop * 0.5);
        ctx.beginPath(); ctx.arc(cx, cy, r + 1.3, 0, Math.PI * 2); ctx.fillStyle = c.line; ctx.fill();
        ctx.beginPath(); ctx.arc(cx, cy, r, 0, Math.PI * 2);
        if (lp.on) ctx.fillStyle = c.green; else { ctx.globalAlpha = blink; ctx.fillStyle = c.red; }
        ctx.fill(); ctx.globalAlpha = 1;
        ctx.beginPath(); ctx.arc(cx - r * 0.3, cy - r * 0.35, r * 0.32, 0, Math.PI * 2); ctx.fillStyle = 'rgba(255,255,255,0.7)'; ctx.fill();
        if (this.lampFlash.a > 0) { ctx.beginPath(); ctx.arc(cx, cy, r + 2, 0, Math.PI * 2); ctx.fillStyle = 'rgba(200,255,200,' + this.lampFlash.a + ')'; ctx.fill(); }
      });
    }
    // 집게 머리 1개 + 마디를 화면 오른쪽 밖까지. 머리·마디는 배율을 따로 준다(이음 고리 높이를 30px로)
    drawArm(ctx) {
      const A = SIDE.arm;
      const tip = this.tipX();
      if (tip >= 362) return;
      const hit = this.hitT > A.hitBack * 0.5;
      const H = this.grab ? A.heads.grab : hit ? A.heads.hit : A.heads.open;
      const S = hit ? A.segs.damaged : A.segs.normal;
      const him = HG.img(H.img), sim = HG.img(S.img); if (!him || !sim) return;
      const hk = A.thick / H.ring, sk = A.thick / S.ring;
      const moving = this.stageB() && !this.frozen;
      const cy = A.cy + (moving ? Math.sin(this.t * Math.PI * 2 / A.wobbleT) * A.wobbleY : 0);
      const hw = him.width * hk, right = tip + hw;
      const sw = sim.width * sk, sh = sim.height * sk, sy = cy - S.cy * sk;
      for (let x = right - A.overlap; x < 360; x += sw - A.overlap) ctx.drawImage(sim, x, sy, sw, sh);
      const rot = moving ? Math.sin(this.t * Math.PI * 2 / 1.7) * A.wobbleRot * Math.PI / 180 : 0;
      ctx.save(); ctx.translate(right, cy); ctx.rotate(rot);
      ctx.drawImage(him, -hw, -H.cy * hk, hw, him.height * hk);
      ctx.restore();
    }
    // 하람 머리 위 짧은 말풍선 (사용자 확정 2026-12-05)
    drawCheer(ctx) {
      const txt = HG.text.cheer, x = SIDE.haram.x, y = SIDE.floorY - SIDE.haram.h - 8;
      const a = Math.min(1, this.cheerT * 5, (SIDE.cheer.show - this.cheerT) * 8);
      ctx.save(); ctx.globalAlpha = a;
      ctx.font = '800 13px ' + HG.ui.font;
      const w = ctx.measureText(txt).width + 16, h = 22, bx = x - w / 2 + 14, by = y - h - 6;
      HG.ui.draw.bubble(ctx, bx, by, w, h, x + 4, y);
      ctx.fillStyle = C().line; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText(txt, bx + w / 2, by + h / 2 + 1);
      ctx.restore();
    }
    // 빨간 경보: 위쪽 장면(y 0–292)에만. 가장자리로 갈수록 진한 빨강 + 천장등 3개가 빨간 경보등처럼
    drawAlarm(ctx) {
      const lv = this.alarmLevel(); if (!lv) return;
      const L = D().alarm[lv - 1];
      const k = 0.5 + 0.5 * Math.sin(this.t * Math.PI * 2 / L.blink);
      const a = L.lo + (L.hi - L.lo) * k, Hs = SIDE.sceneBottom;
      const red = (al) => 'rgba(232,69,58,' + al + ')';
      ctx.save();
      ctx.beginPath(); ctx.rect(0, 0, 360, Hs); ctx.clip();
      const band = (x0, y0, x1, y1, rx, ry, rw, rh) => {
        const g = ctx.createLinearGradient(x0, y0, x1, y1);
        g.addColorStop(0, red(a)); g.addColorStop(1, red(0));
        ctx.fillStyle = g; ctx.fillRect(rx, ry, rw, rh);
      };
      band(0, 0, 70, 0, 0, 0, 70, Hs);              // 왼쪽
      band(360, 0, 290, 0, 290, 0, 70, Hs);         // 오른쪽
      band(0, 0, 0, 60, 0, 0, 360, 60);             // 위
      band(0, Hs, 0, Hs - 50, 0, Hs - 50, 360, 50); // 아래 (퍼즐판 쪽 경계)
      for (const [x, y] of SIDE.ceilLights) {
        const g = ctx.createRadialGradient(x, y, 0, x, y, SIDE.ceilR);
        g.addColorStop(0, red(0.35 + 0.5 * k)); g.addColorStop(0.55, red(0.2 + 0.3 * k)); g.addColorStop(1, red(0));
        ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y, SIDE.ceilR, 0, Math.PI * 2); ctx.fill();
      }
      ctx.restore();
    }

    // 판 위에 겹치는 것: 빨간 경보(장면만), [mid: 도구 버튼], 하얀 번쩍임, 어두워짐
    drawFront(ctx, mid) {
      this.drawAlarm(ctx);
      if (mid) mid(ctx);
      if (this.flashWhite.a > 0) { ctx.fillStyle = 'rgba(255,255,255,' + this.flashWhite.a + ')'; ctx.fillRect(0, 0, 360, 640); }
      if (this.dark.a > 0) { ctx.fillStyle = 'rgba(0,0,0,' + this.dark.a + ')'; ctx.fillRect(0, 0, 360, 640); }
    }
  }

  HG.scene.SideScene = SideScene;
  HG.scene.SIDE = SIDE;
})();
