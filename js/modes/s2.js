// 스테이지 2 — 대피 통로 (백가람): 보스 체력 + 무기 단계 (작업 지시서 — 스테이지 2~6)
// 천장 구멍에서 나온 팔이 승객 무리 앞으로 비스듬히 내려온다. 팔 끝 위치는 남은 시간만으로 정해진다(남은 시간 = 남은 거리).
// 퍼즐로 팔의 체력을 깎고, 체력이 줄수록 가람의 무기가 올라간다. 5수마다 팔이 움켜쥐기 ↔ 내리치기로 판을 공격한다.
(function () {
  const HG = (window.HG = window.HG || {});
  const { ease } = HG.util;
  const { lerp, clamp } = HG.mathx;

  // 배치 값 (bg_s2_side_0~2를 360×640에 깔고 잰 값)
  const L2 = {
    floorY: 272,                         // 발끝 (난간 아래 바닥 선)
    door: { cx: 44, cy: 212, r: 37 },    // 왼쪽 둥근 문(구명정 쪽) 열린 곳
    crowd: { x: 62, h: 90 },             // 2026-12-06 사용자 요청으로 작게 (예전 h 116 → 104 → 90), 뒤로 (예전 x 82 → 72 → 62)            // 승객 무리 (누리·솔 포함), 보이는 몸 가운데
    garam: { x: 150, h: 126 },           // 오른쪽(팔)을 보고 섬. 2026-12-06 사용자 요청으로 뒤로 (예전 190 → 172 → 164 → 150)
    hole: { x: 212, y: 82 },             // 천장 구멍 가운데 (bg_s2_side_2에서 잰 값 — 지시서 (300, 50)과 다름)
    tipStart: 0.3,                       // 팔 끝 처음 자리: 구멍에서 끝 자리까지의 30%
    tipEnd: { x: 115, y: 228 },          // 0초에 닿는 승객 무리 앞 (무리 앞쪽 끝이 왼쪽으로 17 옮겨져 같이 옮김, 예전 x 132)
    ceilLights: [[68, 90], [170, 90], [272, 90]],
    run: { to: -70, time: 1.5 },         // 성공: 승객 무리가 왼쪽 문으로
  };

  class Stage2 extends HG.BaseMode {
    constructor(play) {
      super(play);
      const S = this.S;
      this.floorY = L2.floorY; this.ceilLights = L2.ceilLights;
      this.hp = S.hp; this.weaponLv = 0;
      this.bg = 'bg_s2_side_2'; this.bgNext = null; this.bgMix = { a: 0 };
      this.armIn = { v: 1 };           // 0 = 구멍 안, 1 = 나와 있음
      this.push = 0; this.pushHold = 0; // 맞아서 물러난 거리 (px)
      this.thrust = null; this.thrustClock = 1.2;
      this.hitT = 0; this.lean = { v: 0 };
      this.moves = 0; this.next = null; // 다음 공격 {kind, cells}
      this.grabK = 0; this.failTip = null;
      this.crowd = { img: 'crowd_huddle', x: L2.crowd.x, flip: false, a: 1 };
      this.doorK = { v: 0 };            // 문 닫힘 0~1
      this.garamFlip = false; this.garamImg = null;
      this.alarmOn = true;
      this.hpFlash = { v: 0 };
      this.peek = { clock: this.S.peek.first, t: -1 }; // 지시서 7: 오른쪽 끝 팔 그림자
      this.runClock = { step: 0, breath: 0.3 };       // 지시서 7: 마지막 15초 발소리·숨소리
    }
    // ---------- 팔 자리 ----------
    // 기준선: 구멍 → 승객 앞 (남은 시간 100 → 0이 일정하게)
    progress() { return clamp(1 - this.left / this.st.timeLimit, 0, 1); }
    baseTip() {
      const k = lerp(L2.tipStart, 1, this.progress());
      return { x: lerp(L2.hole.x, L2.tipEnd.x, k), y: lerp(L2.hole.y, L2.tipEnd.y, k) };
    }
    dir() { const dx = L2.hole.x - L2.tipEnd.x, dy = L2.hole.y - L2.tipEnd.y, d = Math.hypot(dx, dy); return { x: dx / d, y: dy / d }; }
    thrustK() {
      const th = this.thrust; if (!th) return 0;
      const T = this.S.thrust, t = th.t;
      if (t < T.in) return ease.outCubic(t / T.in);
      if (t < T.in + T.hold) return 1;
      return 1 - ease.inOutQuad(Math.min(1, (t - T.in - T.hold) / T.out));
    }
    tip() {
      if (this.failTip) return this.failTip;
      const b = this.baseTip(), u = this.dir();
      const J = HG.tuning.armJab, jab = this.frozen ? 0 : J.s2 * HG.util.jab(this.t, J) * (1 - this.thrustK()); // 찌르기 사이에도 앞뒤로 위협 (2026-12-07)
      const back = Math.max(0, this.S.thrust.depth * (1 - this.thrustK()) + this.push - jab); // 쉬는 자리는 기준선 뒤, 맞으면 더 뒤로 (위협해도 기준선 앞으로는 안 감)
      const d = Math.min(back, Math.hypot(b.x - L2.hole.x, b.y - L2.hole.y)); // 구멍보다 뒤로는 안 감
      let x = b.x + u.x * d, y = b.y + u.y * d;
      const out = this.armIn.v; // 구멍에서 나오기
      return { x: lerp(L2.hole.x + u.x * 10, x, out), y: lerp(L2.hole.y + u.y * 10, y, out) };
    }

    // ---------- 판 신호 ----------
    onBoard(name, d) {
      if (this.frozen) return;
      const dmg = this.damageOf(name, d);
      if (dmg > 0 && this.play.rules.running) this.damage(dmg * this.weapon().mult);
      if (name === 'match') this.swing();
      if (name === 'moved') this.onMoved();
    }
    damage(v) {
      this.hp = Math.max(0, this.hp - v);
      this.push = Math.min(this.S.pushMax, this.push + v * this.S.pushPer); this.pushHold = 0.1;
      this.hpFlash.v = 1; this.tw.to(this.hpFlash, { v: 0 }, 0.25);
      // 무기 단계: 체력 비율
      const r = this.hp / this.S.hp, at = this.S.weaponAt;
      let lv = 0; for (let i = 0; i < at.length; i++) if (r <= at[i]) lv = i + 1;
      if (lv > this.weaponLv) this.setWeapon(lv, L2.garam.x, L2.floorY - 70);
    }
    // 소총 발사 장면 (지시서 7 수정본)
    garamAt() { return { x: L2.garam.x, footY: L2.floorY, h: L2.garam.h }; }
    rifleTarget() { return this.tip(); }
    rifleHit(i) { const R = HG.tuning.rifle; this.hitT = 0.15; this.push = R.push * (i + 1); this.pushHold = 5; }
    rifleRecoil() { const R = HG.tuning.rifle; this.hitT = R.recoilT; this.tw.to(this, { push: R.recoil }, 0.15, { ease: 'outCubic' }); this.pushHold = R.recoilT + 0.2; }
    // 가람이 휘두름 (0.15초 앞으로 기울임) + 팔에 불꽃
    swing() {
      this.tw.to(this.lean, { v: 1 }, 0.07).then(() => this.tw.to(this.lean, { v: 0 }, 0.08));
      const p = this.tip();
      this.burst(p.x, p.y, 5, 'spark'); this.hitT = 0.3;
      HG.sfx.play('swing'); HG.sfx.play('spark');
      this.thrust = null;
    }
    // 5수마다 공격: 한 수 전에 대상 칸을 빨갛게 예고
    onMoved() {
      const S = this.S, bd = this.bd;
      this.moves++;
      // 수정 지시서 7: 팔 체력이 반 아래면 공격 간격이 attackEvery → attackLow. 간격이 바뀌어도 어긋나지 않게 지난 공격부터 센다
      // (예전: this.moves % S.attackEvery 로 판단)
      const every = S.attackLow && this.hp / S.hp < 0.5 ? S.attackLow : S.attackEvery;
      this.since = (this.since || 0) + 1;
      if (this.next && this.since >= every) {
        const nx = this.next; this.next = null; this.since = 0;
        bd.warn = bd.warn.filter((w) => !w.s2);
        this.queue(() => this.attack(nx));
      } else if (!this.next && this.since >= every - 1) {
        this.attackNo = (this.attackNo || 0) + 1;
        const kind = this.attackNo % 2 ? 'grab' : 'slam';
        const cells = kind === 'grab' ? this.pickN(this.plainCells(), S.grabN) : this.slamCells();
        this.next = { kind, cells };
        for (const [r, c] of cells) bd.warn.push({ r, c, left: 9, s2: true });
      }
    }
    slamCells() {
      const bd = this.bd, cols = [];
      for (let c = 0; c < bd.C; c++) {
        let ok = true;
        for (let i = 0; i < this.S.slamN; i++) { const k = bd.grid[bd.R - 1 - i][c]; if (k.lock || k.debris) ok = false; }
        if (ok) cols.push(c);
      }
      if (!cols.length) return [];
      const c = cols[Math.floor(Math.random() * cols.length)], out = [];
      for (let i = 0; i < this.S.slamN; i++) out.push([this.bd.R - 1 - i, c]);
      return out;
    }
    async attack(nx) {
      // 팔이 찌르듯 앞으로 + 흔들림
      this.thrust = { t: 0 }; this.shake(4, 0.25); HG.sfx.play('thud');
      if (this.play.tension) this.play.tension.shout(HG.text.shout[2], L2.crowd.x, L2.floorY - L2.crowd.h - 2); // 짧은 외침 (지시서 7)
      const ok = (r, c) => { const k = this.bd.grid[r][c]; return k.b && !k.lock && !k.debris; };
      if (nx.kind === 'grab') {
        let cells = nx.cells.filter(([r, c]) => ok(r, c) && !this.bd.grid[r][c].b.sp);
        if (cells.length < nx.cells.length) cells = cells.concat(this.pickN(this.plainCells((r, c) => !cells.some(([a, b]) => a === r && b === c)), nx.cells.length - cells.length));
        await Promise.all(cells.map(([r, c]) => this.grabCell(r, c)));
      } else {
        const cells = nx.cells.filter(([r, c]) => { const k = this.bd.grid[r][c]; return !k.lock && !k.debris; });
        for (const [r, c] of cells) await this.slamCell(r, c, 1);
      }
    }

    judge() {
      if (this.hp <= 0) return 'win';
      if (this.left <= 0) return 'fail';
      return null;
    }
    alarmLevel() { return this.left > 30 ? 2 : this.left > 10 ? 3 : 4; }

    // ---------- 매 프레임 ----------
    step(dt, live) {
      if (this.pushHold > 0) this.pushHold -= dt;
      else if (this.push > 0) this.push = Math.max(0, this.push - dt * this.S.pushMax / this.S.pushBack);
      if (this.hitT > 0) this.hitT -= dt;
      if (live && this.armIn.v >= 1) {
        this.thrustClock -= dt;
        if (this.thrustClock <= 0) { this.thrustClock = this.S.thrust.every; if (!this.thrust) this.thrust = { t: 0 }; }
      }
      if (this.thrust) {
        const T = this.S.thrust; this.thrust.t += dt;
        if (!this.thrust.hit && this.thrust.t >= T.in) { this.thrust.hit = true; this.shake(2, 0.12); HG.sfx.play('thud'); }
        if (this.thrust.t >= T.in + T.hold + T.out) this.thrust = null;
      }
      // 지시서 7: 팔 그림자 (8초마다) · 마지막 15초 발소리와 숨소리
      const PK = this.S.peek;
      if (this.peek.t >= 0) { this.peek.t += dt; if (this.peek.t >= PK.dur) this.peek.t = -1; }
      else if (live) { this.peek.clock -= dt; if (this.peek.clock <= 0) { this.peek.clock = PK.every; this.peek.t = 0; } }
      const RN = this.S.run;
      if (live && this.left > 0 && this.left <= RN.at) {
        const k = 1 - this.left / RN.at, rc = this.runClock;
        rc.step -= dt; if (rc.step <= 0) { rc.step = lerp(RN.step.slow, RN.step.fast, k); HG.sfx.play('step'); }
        rc.breath -= dt; if (rc.breath <= 0) { rc.breath = lerp(RN.breath.slow, RN.breath.fast, k); HG.sfx.play('breath'); }
      }
      // 예고 칸 깜빡임 시간 (다음 수까지 유지)
      for (const w of this.bd.warn) if (w.s2) w.left = 9;
    }

    // ---------- 그리기 ----------
    drawBg(ctx) {
      const real = HG.assets.real(this.bg);
      if (real) {
        HG.scene.drawCover(ctx, HG.img(this.bg));
        if (this.bgNext) HG.scene.drawCover(ctx, HG.img(this.bgNext), this.bgMix.a);
        return;
      }
      // 새 배경이 없을 때: 스테이지 1 배경을 80% 어둡게 + 코드로 그린 구멍
      HG.scene.drawCover(ctx, HG.scene.darkened('bg_s1_side_0', 0.8) || HG.img('bg_s1_side_0'));
      if (this.bg === 'bg_s2_side_2' || this.bgNext === 'bg_s2_side_2') {
        const h = L2.hole; ctx.save(); ctx.globalAlpha = this.bgNext ? this.bgMix.a : 1;
        ctx.beginPath();
        for (let i = 0; i <= 16; i++) { const a = i / 16 * Math.PI * 2, r = (i % 2 ? 30 : 40); ctx.lineTo(h.x + Math.cos(a) * r * 1.3, h.y + Math.sin(a) * r * 0.7); }
        ctx.fillStyle = '#3a2a22'; ctx.fill();
        ctx.beginPath(); ctx.ellipse(h.x, h.y, 34, 18, 0, 0, Math.PI * 2); ctx.fillStyle = '#07070c'; ctx.fill();
        ctx.restore();
      }
    }
    drawDoor(ctx) {
      if (this.doorK.v <= 0) return;
      const d = L2.door, k = this.doorK.v, K = HG.ui.T.color;
      ctx.save(); ctx.beginPath(); ctx.arc(d.cx, d.cy, d.r, 0, Math.PI * 2); ctx.clip();
      // 문짝이 오른쪽에서 미끄러져 닫힘
      const x = d.cx - d.r + 2 * d.r * (1 - k);
      ctx.fillStyle = '#6d4a2a'; ctx.fillRect(x, d.cy - d.r, 2 * d.r, 2 * d.r);
      ctx.fillStyle = K.brassDark; ctx.fillRect(x + 4, d.cy - 3, 2 * d.r - 8, 6);
      ctx.beginPath(); ctx.arc(x + 10, d.cy, 4, 0, Math.PI * 2); ctx.fillStyle = K.brassLight; ctx.fill();
      ctx.restore();
    }
    drawArmNow(ctx) {
      if (this.armIn.v <= 0 && !this.failTip) return;
      const p = this.tip(), h = L2.hole;
      const ang = Math.atan2(h.y - p.y, h.x - p.x), len = Math.hypot(h.x - p.x, h.y - p.y) + 4;
      const head = this.failTip ? 'grab' : this.hitT > 0 ? 'hit' : 'open';
      const rot = this.frozen ? 0 : Math.sin(this.t * Math.PI * 2 / 1.7) * 2 * Math.PI / 180;
      this.drawArm(ctx, { x: p.x, y: p.y, ang, len, head, seg: this.hp / this.S.hp < 0.5 ? 'damaged' : 'normal', rot });
    }
    drawScene(ctx) {
      this.drawBg(ctx);
      this.drawDoor(ctx);
      const cr = this.crowd;
      if (cr.a > 0) HG.scene.drawFig(ctx, cr.img, cr.x, L2.floorY, L2.crowd.h, cr.flip, cr.a);
      this.drawArmNow(ctx);
      if (this.peek.t >= 0) { // 오른쪽 끝에서 보였다 사라지는 팔 그림자
        const PK = this.S.peek, sil = HG.BaseMode.armSil(PK.thick, 160, 0.08), k = Math.sin(Math.PI * this.peek.t / PK.dur);
        if (sil) { ctx.save(); ctx.globalAlpha = PK.a * Math.min(1, k * 1.6); ctx.drawImage(sil, 360 - PK.reach * ease.outCubic(k), PK.y - sil.cy); ctx.restore(); }
      }
      // 가람: 무기별 그림, 휘두를 때 앞으로 기울임
      const img = this.garamImg || this.weapon().img;
      ctx.save(); ctx.translate(L2.garam.x, L2.floorY); ctx.rotate((this.garamFlip ? -1 : 1) * this.lean.v * 0.14);
      HG.scene.drawFig(ctx, img, 0, 0, L2.garam.h, this.garamFlip);
      ctx.restore();
      this.drawRifle(ctx);
      this.drawFigs(ctx);
    }
    // 상단: 압력계(시간) + 팔 체력 막대(빨강, 집게 아이콘) + 지금 무기 아이콘
    drawHud(ctx, t) {
      const D = HG.ui.draw, K = HG.ui.T.color;
      D.hudTime(ctx, this.left, this.st.timeLimit, t);
      D.bar(ctx, 92, 9, 148, 26, this.hp / this.S.hp, K.red, 'claw', { flash: this.hpFlash.v, marks: this.S.weaponAt });
      D.iconDial(ctx, 262, 22, 30, this.weapon().icon, K.brassLight);
    }
    devText() { return ['팔 체력 ' + this.hp.toFixed(0), '무기 ' + this.weaponLv, '수 ' + this.moves]; }
    devWin() { this.damage(this.hp); }
    devFail() { this.play.rules.time = 0.01; }

    // ---------- 실패: 팔이 승객 무리 앞에 닿는 순간 집게를 오므리고 어두워짐 ----------
    async failSequence() {
      this.freeze();
      const p = this.tip(); this.failTip = { x: p.x, y: p.y };
      this.tw.to(this.failTip, { x: L2.tipEnd.x - 6, y: L2.tipEnd.y + 6 }, 0.25, { ease: 'outQuad' });
      this.shake(6, 0.4); HG.sfx.play('thud');
      await this.tw.wait(0.3);
      await this.tw.to(this.dark, { a: 0.7 }, 0.8);
    }

    // ---------- 컷신 ----------
    introSetup() {
      this.bg = 'bg_s2_side_0'; this.armIn.v = 0; this.alarmOn = false;
      this.garamImg = 'garam_guard'; this.boardDim.a = 0.6;
    }
    introFinish() {
      this.bg = 'bg_s2_side_2'; this.bgNext = null; this.armIn.v = 1; this.alarmOn = true; this.garamImg = null;
    }
    swapBg(name, t) {
      this.bgNext = name; this.bgMix.a = 0;
      return this.tw.to(this.bgMix, { a: 1 }, t).then(() => { this.bg = name; this.bgNext = null; });
    }
    async cue(name, dir) {
      const tw = this.tw;
      if (name === 'ceiling_breach') {
        // 【천장이 터지며 팔이 나온다. 화면 흔들림, 빨간 경보 시작】
        await tw.wait(0.3);
        this.shake(4, 0.3); HG.sfx.play('thud');
        await this.swapBg('bg_s2_side_1', 0.2);
        await tw.wait(0.35);
        this.shake(8, 0.5); HG.sfx.play('boom'); HG.haptic.play('wallPhase');
        this.burst(L2.hole.x, L2.hole.y + 10, 14, 'chunk', { rx: 30, ry: 10, vx: 0 });
        this.burst(L2.hole.x, L2.hole.y + 10, 10, 'dust', { rx: 30, ry: 10, vx: 0 });
        await this.swapBg('bg_s2_side_2', 0.15);
        this.alarmOn = true;
        await tw.to(this.armIn, { v: 1 }, 0.5, { ease: 'outCubic' });
        this.garamImg = null; // 맨주먹으로 막아섬
        await tw.wait(0.5);
      }
      if (name === 'arm_retreat') {
        // 【팔이 불꽃을 튀며 천장 구멍으로 끌려 올라간다. 승객 무리가 왼쪽 문으로】
        const p = this.tip(); this.failTip = { x: p.x, y: p.y }; this.retreat = true;
        for (let i = 0; i < 4; i++) this.burst(p.x, p.y, 4, 'spark');
        HG.sfx.play('spark'); this.shake(4, 0.4);
        tw.to(this.failTip, { x: L2.hole.x + 4, y: L2.hole.y - 6 }, 0.9, { ease: 'inQuad' }).then(() => { this.armIn.v = 0; this.failTip = null; });
        this.crowd.img = 'crowd_run'; this.crowd.flip = true;
        await tw.to(this.crowd, { x: L2.run.to }, L2.run.time, { ease: 'inQuad' });
        this.crowd.a = 0; this.alarmOn = false;
      }
      if (name === 'door_close') {
        // 【문이 닫힌다. 가람이 뒤를 돌아본다. 통로 안쪽에서 도움을 요청하는 소리】
        HG.sfx.play('thud');
        await tw.to(this.doorK, { v: 1 }, 0.5, { ease: 'inOutQuad' });
        await tw.wait(0.3);
        this.garamFlip = true; // 뒤(통로 안쪽 = 오른쪽 반대)… 문 쪽을 본 뒤 다시 안쪽으로
        await tw.wait(0.5);
        this.garamFlip = false;
        HG.sfx.play('radio'); await tw.wait(0.25); HG.sfx.play('radio');
        await tw.wait(0.6);
      }
    }
    clearSetup() { this.freeze(); this.alarmOn = true; }
    cueSkip(kind) {
      if (kind === 'start') this.introFinish();
      else { this.armIn.v = 0; this.failTip = null; this.crowd.a = 0; this.doorK.v = 1; this.garamFlip = false; }
    }
  }

  HG.modes.s2 = Stage2;
  HG.modes.L2 = L2;
})();
