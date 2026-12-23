// 스테이지 6 — 두 번째 구명정 (한 정비사 + 문하람 + 백가람): 버티기 + 수리 게이지 (작업 지시서 — 스테이지 2~6)
// 방어선을 지키는 동안 수리 게이지가 차오른다. 두 팔(벽 팔·천장 팔)이 7초마다 번갈아 공격하고, 3초 예고 안에 피해 12를 주면 막는다.
// 잠금(엔진 부품 4개)·잔해·움켜쥔 칸·무기가 모두 모인다. 성공하면 프롤로그 끝 장면(EndingScreen)으로.
(function () {
  const HG = (window.HG = window.HG || {});
  const { ease } = HG.util;
  const { lerp, clamp } = HG.mathx;

  // 배치 값 (bg_s6_side에서 잰 값)
  const L6 = {
    floorY: 274,
    smoke: { x: 192, y: 182 },                // 열린 엔진 덮개 연기
    han: { x: 184, h: 80 },    // 무릎 꿇은 그림: 선 인물(하람 124)의 약 65% (2026-12-05 사용자 요청, 예전 108)
    crowd: { x: 88, h: 90 },                  // 2026-12-06 사용자 요청: 모든 스테이지 90 (예전 h 96 → 82)
    haram: { x: 138, h: 124 },
    garam: { x: 226, h: 126 },
    line: { x: 244 },                         // 방어선 (노랑·검정 줄무늬)
    barricades: [{ x: 272, w: 36, h: 58 }, { x: 322, w: 36, h: 58 }], // 그림 속 바리케이드 위에 겹쳐 그림 (도구 단추 위로 보이게 높게)
    wallArm: { cy: 204, rest: 338, wind: 368, hit: 252 },             // 벽에서 가로로 (팔 끝 x)
    ceilArm: { ox: 318, oy: 86, rest: 0.22, wind: 0.05, hit: { x: 258, y: 224 } }, // 천장 구멍에서 비스듬히
    bc: { x: 180, y: 56, w: 336 },            // 방송 창
    ceilLights: [[54, 150], [306, 150]],
  };

  class Stage6 extends HG.BaseMode {
    constructor(play) {
      super(play);
      this.floorY = L6.floorY; this.ceilLights = L6.ceilLights;
      this.repair = 0; this.def = this.S.def0; this.dealt = 0; this.weaponLv = 0;
      this.clock = this.S.attackEvery; this.atkNo = 0; this.atk = null; // {arm:'wall'|'ceil', t, dmg}
      this.wall = { k: 0, hit: 0 }; this.ceil = { k: 0, hit: 0 }; // k: 0 쉼, <0 뒤로 감음, 1 내리침
      this.lean = { v: 0 }; this.defFlash = { v: 0 }; this.repairFlash = { v: 0 };
      this.fallen = { v: 0 }; this.bc = null; this.bcDone = false;
      this.boardOut = { v: 0 }; this.alarmOn = true;
    }
    // ---------- 판 신호 ----------
    onBoard(name, d) {
      if (this.frozen || !this.play.rules.running) return;
      const dmg = this.damageOf(name, d) * this.weapon().mult;
      if (dmg > 0) {
        this.dealt += dmg;
        const at = this.S.weaponAt; let lv = 0; for (let i = 0; i < at.length; i++) if (this.dealt >= at[i]) lv = i + 1;
        if (lv > this.weaponLv) this.setWeapon(lv, L6.garam.x, L6.floorY - 70);
        if (this.atk && this.atk.t < this.S.warn) {
          this.atk.dmg += dmg;
          if (this.atk.dmg >= this.S.block) this.blocked();
        }
      }
      if (name === 'match') this.swing();
      if (name === 'unlock' && !d.grab) { this.repair = Math.min(100, this.repair + this.S.lockBonus); this.repairFlash.v = 1; this.tw.to(this.repairFlash, { v: 0 }, 0.4); }
    }
    swing() {
      this.tw.to(this.lean, { v: 1 }, 0.07).then(() => this.tw.to(this.lean, { v: 0 }, 0.08));
      HG.sfx.play('swing');
      if (this.atk) { const p = this.armTip(this.atk.arm); this.burst(p.x, p.y, 4, 'spark'); HG.sfx.play('spark'); }
    }
    // 수정 지시서 7: 수리가 ramp.repairAbove% 넘으면 공격 간격 × ramp.mul (예전: 늘 attackEvery)
    atkGap() { const S = this.S, R = S.ramp; return R && this.repair > R.repairAbove ? S.attackEvery * R.mul : S.attackEvery; }
    // 막음: 공격 취소 + 팔이 튕겨 나감
    blocked() {
      const a = this.atk; this.atk = null; this.bd.edgeWarn = null;
      const A = a.arm === 'wall' ? this.wall : this.ceil;
      const p = this.armTip(a.arm);
      for (let i = 0; i < 3; i++) this.burst(p.x, p.y, 5, 'spark');
      A.k = -1.6; A.hit = 0.6; this.tw.to(A, { k: 0 }, 0.7, { ease: 'outCubic' });
      HG.sfx.play('spark'); HG.sfx.play('thud'); this.shake(3, 0.2);
      this.clock = this.atkGap();
    }
    // 못 막음: 방어선 −20 + 판에 움켜쥔 칸 2개(벽 팔) 또는 잔해 2개(천장 팔)
    strike(arm) {
      const S = this.S, A = arm === 'wall' ? this.wall : this.ceil;
      this.tw.to(A, { k: 1 }, 0.15, { ease: 'inQuad' }).then(() => {
        this.def = Math.max(0, this.def - S.hitDef);
        this.defFlash.v = 1; this.tw.to(this.defFlash, { v: 0 }, 0.4);
        this.shake(7, 0.4); HG.sfx.play('boom'); HG.haptic.play('wallPhase');
        this.burst(L6.barricades[0].x, 250, 8, 'chunk', { vx: -40 });
        this.tw.to(A, { k: 0 }, 0.7, { ease: 'inOutQuad', delay: 0.2 });
      });
      if (arm === 'wall') this.queue(() => Promise.all(this.pickN(this.plainCells(), S.grabN).map(([r, c]) => this.grabCell(r, c))));
      else this.queue(async () => { for (const [r, c] of this.pickN(this.plainCells(), S.slamN)) await this.slamCell(r, c, 1); });
    }
    judge() {
      if (this.repair >= 100) return 'win';
      if (this.def <= 0) return 'fail';
      if (this.st.timeLimit && this.left <= 0) return 'fail'; // 제한 시간 (2026-12-07)
      return null;
    }
    alarmLevel() { const a = this.S.alarm.find((x) => this.def > x.above).lv; return this.st.timeLimit ? Math.max(a, this.left > 30 ? 1 : this.left > 15 ? 3 : 4) : a; } // 남은 시간이 적어도 경보가 커짐

    step(dt, live) {
      if (!live) return;
      const S = this.S;
      // 수리: 판의 장애물 1개당 15% 느려짐 (최소 30%)
      const rate = S.repair * Math.max(S.slowMin, 1 - S.slowPer * this.obstacles());
      this.repair = Math.min(100, this.repair + rate * dt);
      if (!this.bcDone && this.repair >= S.broadcastAt) { this.bcDone = true; this.bc = { t: S.broadcastT, k: 0 }; HG.sfx.play('radio'); }
      if (this.bc) { this.bc.t -= dt; this.bc.k = Math.min(1, this.bc.k + dt * 5); if (this.bc.t <= 0) this.bc = null; }
      // 공격: 7초마다 두 팔이 번갈아, 3초 전 예고 (팔이 뒤로 감음 + 판 가장자리 빨강)
      if (!this.atk) {
        this.clock -= dt;
        if (this.clock <= S.warn) {
          const arm = this.atkNo++ % 2 ? 'ceil' : 'wall';
          this.atk = { arm, t: 0, dmg: 0 }; this.bd.edgeWarn = 'all';
          HG.sfx.play('alarm');
        }
      } else {
        const a = this.atk, A = a.arm === 'wall' ? this.wall : this.ceil;
        a.t += dt;
        A.k = -Math.min(1, a.t / (S.warn * 0.8));     // 뒤로 감음
        if (a.t >= S.warn) { this.atk = null; this.bd.edgeWarn = null; this.strike(a.arm); this.clock = this.atkGap(); }
      }
      if (this.wall.hit > 0) this.wall.hit -= dt;
      if (this.ceil.hit > 0) this.ceil.hit -= dt;
      this.smokeT = (this.smokeT || 0) - dt;
      if (this.smokeT <= 0) { this.smokeT = 0.25; this.burst(L6.smoke.x, L6.smoke.y, 1, 'smoke', { rx: 6, ry: 3 }); }
    }

    // ---------- 팔 자리 ----------
    // 소총 발사 장면 (지시서 7 수정본): 공격 중인 팔, 없으면 벽 팔
    garamAt() { return { x: L6.garam.x, footY: L6.floorY, h: L6.garam.h }; }
    rifleArm() { return this.atk ? this.atk.arm : 'wall'; }
    rifleTarget() { return this.armTip(this.rifleArm()); }
    rifleHit(i) { const R = HG.tuning.rifle, A = this.rifleArm() === 'wall' ? this.wall : this.ceil; A.hit = 0.15; A.k = Math.min(A.k, 0) - R.push / 30; }
    rifleRecoil() {
      const R = HG.tuning.rifle, A = this.rifleArm() === 'wall' ? this.wall : this.ceil; A.hit = R.recoilT;
      this.tw.to(A, { k: -R.recoil / 30 }, 0.15, { ease: 'outCubic' }).then(() => this.tw.wait(R.recoilT)).then(() => { if (!this.atk) this.tw.to(A, { k: 0 }, 0.6); });
    }
    // 공격하지 않는 팔은 계속 앞뒤로 찌름 (그림만). 두 팔이 반 박자씩 엇갈림
    jabK(arm) {
      if (this.frozen || this.armsGone || (this.atk && this.atk.arm === arm)) return 0;
      const J = HG.tuning.armJab; return J.s6 * HG.util.jab(this.t, J, arm === 'wall' ? 0 : 0.5);
    }
    armTip(arm) {
      if (arm === 'wall') {
        const W = L6.wallArm, k = this.wall.k + this.jabK('wall');
        return { x: k < 0 ? lerp(W.rest, W.wind, -k) : lerp(W.rest, W.hit, k), y: W.cy };
      }
      const C = L6.ceilArm, k = this.ceil.k + this.jabK('ceil'), d = { x: C.hit.x - C.ox, y: C.hit.y - C.oy };
      const f = k < 0 ? lerp(C.rest, C.wind, Math.min(1, -k)) : lerp(C.rest, 1, k);
      return { x: C.ox + d.x * Math.max(0.02, f), y: C.oy + d.y * Math.max(0.02, f) };
    }
    drawArms(ctx) {
      if (this.armsGone) return;
      const W = this.armTip('wall'), C = this.armTip('ceil'), O = L6.ceilArm;
      const seg = this.def < 40 ? 'normal' : 'normal';
      this.drawArm(ctx, { x: C.x, y: C.y, ang: Math.atan2(O.oy - C.y, O.ox - C.x), len: Math.hypot(O.ox - C.x, O.oy - C.y) + 4, head: this.ceil.hit > 0 ? 'hit' : 'open', seg, rot: Math.sin(this.t * 3.3) * 0.03 });
      this.drawArm(ctx, { x: W.x, y: W.y + Math.sin(this.t * 3.7) * 1.5, ang: 0, head: this.wall.hit > 0 ? 'hit' : 'open', seg, rot: Math.sin(this.t * 2.9) * 0.03 });
    }
    // 지시서 7: 공격 1.5초 전부터 팔 끝 → 맞을 곳으로 붉은 빛줄기 (깜박이며 굵어짐)
    hitPoint(arm) { return arm === 'wall' ? { x: L6.wallArm.hit, y: L6.wallArm.cy } : L6.ceilArm.hit; }
    drawBeam(ctx) {
      const a = this.atk, B = this.S.beam; if (!a || this.armsGone) return;
      const k = (a.t - (this.S.warn - B.lead)) / B.lead; if (k < 0) return;
      const p = this.armTip(a.arm), q = this.hitPoint(a.arm), d = Math.hypot(q.x - p.x, q.y - p.y) || 1;
      const ex = q.x + (q.x - p.x) / d * B.over, ey = q.y + (q.y - p.y) / d * B.over;
      const fl = 0.65 + 0.35 * Math.sin(this.t * 28);
      ctx.save(); ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(p.x, p.y); ctx.lineTo(ex, ey);
      ctx.strokeStyle = 'rgba(230,20,20,' + (0.4 * fl * Math.min(1, k * 3)).toFixed(3) + ')'; ctx.lineWidth = B.glow * (0.6 + 0.4 * k); ctx.stroke();
      ctx.strokeStyle = 'rgba(255,40,30,' + (0.95 * fl * Math.min(1, k * 3)).toFixed(3) + ')'; ctx.lineWidth = B.w; ctx.stroke();
      ctx.strokeStyle = 'rgba(255,220,200,' + (0.8 * fl * Math.min(1, k * 3)).toFixed(3) + ')'; ctx.lineWidth = 1; ctx.stroke(); // 가운데 밝은 심
      ctx.beginPath(); ctx.arc(q.x, q.y, 4 + 4 * k, 0, Math.PI * 2); ctx.fillStyle = 'rgba(255,40,30,' + (0.7 * fl).toFixed(3) + ')'; ctx.fill(); // 맞을 곳 표시
      ctx.restore();
    }
    // 지시서 7: 마지막 20% 음악 (tension.js가 읽음)
    musicBoost() { const F = this.S.finale; return F && this.repair >= F.repairAbove && this.repair < 100 ? { drums: true, tempo: F.tempo } : null; }
    drawLine(ctx) {
      const x = L6.line.x, y = L6.floorY - 2;
      ctx.save(); ctx.translate(x, y); ctx.transform(1, 0, -0.6, 1, 0, 0);
      for (let i = 0; i < 6; i++) { ctx.fillStyle = i % 2 ? '#1b1b1b' : '#f2c230'; ctx.fillRect(-4 + i * 0, i * 3 - 9, 10, 3); }
      ctx.restore();
      ctx.fillStyle = 'rgba(242,194,48,0.9)'; ctx.fillRect(x - 3, y - 12, 6, 14);
      for (let i = 0; i < 4; i++) { ctx.fillStyle = '#1b1b1b'; ctx.fillRect(x - 3, y - 12 + i * 4, 6, 2); }
    }
    // 바리케이드: 방어선이 줄수록 찌그러지고 기울어짐. 실패 때 넘어짐
    drawBarricades(ctx) {
      const K = HG.ui.T.color, dmg = 1 - this.def / this.S.def0;
      L6.barricades.forEach((b, i) => {
        const tilt = (dmg * (0.35 + i * 0.15) + this.fallen.v * 1.3) * -1, dent = dmg * 8;
        ctx.save(); ctx.translate(b.x - b.w / 2, L6.floorY + 2); ctx.rotate(tilt);
        ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(0, -b.h); ctx.lineTo(b.w, -b.h + dent * 0.4); ctx.lineTo(b.w - dent * 0.3, -b.h / 2 + dent); ctx.lineTo(b.w, 0); ctx.closePath();
        ctx.fillStyle = '#5d6168'; ctx.fill(); ctx.lineWidth = 2; ctx.strokeStyle = K.line; ctx.stroke();
        ctx.save(); ctx.clip();
        for (let s = -b.h; s < b.w + b.h; s += 10) { ctx.beginPath(); ctx.moveTo(s, -b.h + 6); ctx.lineTo(s + 5, -b.h + 6); ctx.lineTo(s + 5 - 12, -b.h + 18); ctx.lineTo(s - 12, -b.h + 18); ctx.fillStyle = '#f2c230'; ctx.fill(); }
        ctx.restore();
        ctx.fillStyle = K.brassDark; ctx.fillRect(3, -b.h + 22, b.w - 6, 4);
        HG.ui.draw.rivet(ctx, 5, -6, 4); HG.ui.draw.rivet(ctx, b.w - 6, -6, 4);
        ctx.restore();
      });
    }
    drawCrowd(ctx) {
      const C = L6.crowd, f = HG.scene.figSize('crowd_huddle', C.h); if (!f) return;
      const n = this.boardAll ? 10 : Math.floor(this.repair / 10 + 1e-6);
      if (n >= 10) return;
      const x0 = C.x - f.visW / 2, cut = x0 + f.visW * n / 10;
      ctx.save(); ctx.beginPath(); ctx.rect(cut, 0, 400, 300); ctx.clip();
      HG.scene.drawFig(ctx, 'crowd_huddle', C.x, L6.floorY, C.h, false);
      ctx.restore();
    }
    drawScene(ctx) {
      HG.scene.drawCover(ctx, HG.img('bg_s6_side'));
      const a = 1 - this.boardOut.v;
      this.drawCrowd(ctx);
      HG.scene.drawFig(ctx, 'haram_guide', L6.haram.x, L6.floorY, L6.haram.h, true, a);
      HG.scene.drawFig(ctx, Math.floor(this.t / 0.35) % 2 ? 'han_wrench_2' : 'han_wrench_1', L6.han.x, L6.floorY, L6.han.h, false, a);
      this.drawLine(ctx);
      this.drawArms(ctx);
      this.drawBarricades(ctx);
      ctx.save(); ctx.globalAlpha = a; ctx.translate(L6.garam.x, L6.floorY); ctx.rotate(this.lean.v * 0.14);
      HG.scene.drawFig(ctx, this.garamImg || this.weapon().img, 0, 0, L6.garam.h, false);
      ctx.restore();
      this.drawRifle(ctx);
      this.drawBeam(ctx); // 빛줄기는 인물·바리케이드 앞에 (잘 보이게)
      this.drawFigs(ctx);
    }
    // 방송 창 (수리 50%): 퍼즐은 멈추지 않고 창만 위에 3초
    drawTop(ctx) {
      super.drawTop(ctx);
      const b = this.bc; if (!b) return;
      const D = HG.ui.draw, K = HG.ui.T.color, B = L6.bc, line = HG.text.broadcast6;
      const a = Math.min(1, b.k, b.t * 4);
      ctx.save(); ctx.globalAlpha = a;
      const x = B.x - B.w / 2, y = B.y + (1 - b.k) * -10, h = 84;
      D.panel(ctx, x, y, B.w, h, { r: 10 });
      const im = HG.img(line.face);
      if (im) { ctx.save(); D.rr(ctx, x + 8, y + 8, 64, h - 16, 8); ctx.clip(); const s = 74 / im.height * 1.3; ctx.drawImage(im, x + 40 - im.width * s / 2, y + 6, im.width * s, im.height * s); ctx.restore(); D.rr(ctx, x + 8, y + 8, 64, h - 16, 8); ctx.lineWidth = 2; ctx.strokeStyle = K.brass; ctx.stroke(); }
      const ch = HG.characters[line.who];
      D.nameTag(ctx, x + 80, y + 6, 22, ch.name, ch.role, { maxW: 220 });
      ctx.font = '700 13px ' + HG.ui.font; ctx.fillStyle = K.cream; ctx.textBaseline = 'middle'; ctx.textAlign = 'left';
      const words = line.text.split(' '), lines = []; let cur = '';
      for (const w of words) { const t = cur ? cur + ' ' + w : w; if (ctx.measureText(t).width > B.w - 96 && cur) { lines.push(cur); cur = w; } else cur = t; }
      lines.push(cur);
      lines.forEach((l, i) => ctx.fillText(l, x + 82, y + 42 + i * 18));
      ctx.restore();
    }
    // 예전 왼쪽 계기: 수리 게이지 (제한 시간이 없을 때만)
    drawRepairGauge(ctx, t) {
      const D = HG.ui.draw, K = HG.ui.T.color, G = HG.ui.cfg.gauge;
      D.gauge(ctx, G.cx, G.cy, HG.ui.T.gauge.d, 0, t);
      // 수리 게이지: 눈금 호 대신 초록이 차오르는 바늘
      const a0 = Math.PI * 0.75, sw = 1.5 * Math.PI, f = this.repair / 100;
      ctx.save(); ctx.beginPath(); ctx.arc(G.cx, G.cy, 10.5, a0, a0 + sw * f); ctx.lineWidth = 3.4; ctx.strokeStyle = K.green; ctx.stroke(); ctx.restore();
      ctx.save(); ctx.beginPath(); ctx.arc(G.cx, G.cy, 11, 0, Math.PI * 2); ctx.fillStyle = K.dial; ctx.globalAlpha = 0; ctx.fill(); ctx.restore();
      const na = a0 + sw * f;
      ctx.beginPath(); ctx.moveTo(G.cx, G.cy); ctx.lineTo(G.cx + Math.cos(na) * 11, G.cy + Math.sin(na) * 11); ctx.lineWidth = 2; ctx.lineCap = 'round'; ctx.strokeStyle = K.line; ctx.stroke();
      D.icon(ctx, 'wrench', G.cx + 1, G.cy + 9, 9, K.brassDark);
      D.text(ctx, Math.floor(this.repair) + '%', 48, 22, 'label', this.repairFlash.v > 0 ? K.green : K.cream, 'left');
    }
    // 상단: 수리 게이지(렌치 아이콘, 바늘이 차오름) + 방어선 막대(방패) + 지금 무기
    drawHud(ctx, t) {
      const D = HG.ui.draw, K = HG.ui.T.color, G = HG.ui.cfg.gauge;
      // 2026-12-07 제한 시간: 왼쪽 계기는 남은 시간 (다른 스테이지와 같은 모양). 수리 %는 아래 목표 이름표(수리 N%)에 그대로 보임
      if (this.st.timeLimit) { D.hudTime(ctx, this.left, this.st.timeLimit, t); }
      else this.drawRepairGauge(ctx, t);
      const dc = this.def > 60 ? K.green : this.def > 30 ? K.amber : K.red;
      D.bar(ctx, 96, 9, 142, 26, this.def / this.S.def0, dc, 'shield', { flash: this.defFlash.v });
      D.iconDial(ctx, 262, 22, 30, this.weapon().icon, K.brassLight);
    }
    devText() { return ['수리 ' + this.repair.toFixed(1), '방어 ' + this.def, '피해 ' + this.dealt.toFixed(0), '장애 ' + this.obstacles()]; }
    devWin() { this.repair = 100; }
    devFail() { this.def = 0; }

    // 실패: 바리케이드가 넘어지고 어두워짐
    async failSequence() {
      this.freeze();
      HG.sfx.play('boom'); this.shake(8, 0.5);
      await this.tw.to(this.fallen, { v: 1 }, 0.35, { ease: 'inQuad' });
      await this.tw.wait(0.2);
      await this.tw.to(this.dark, { a: 0.7 }, 0.8);
    }

    // ---------- 컷신 ----------
    introSetup() { this.boardDim.a = 0.6; }
    async cue(name) {
      const tw = this.tw;
      if (name === 'board_all') {
        // 【승객이 모두 구명정에 탄다】
        this.boardAll = true; HG.sfx.play('thud');
        await tw.to(this.boardOut, { v: 1 }, 1.0);
        await tw.wait(0.4);
      }
      if (name === 'giant_arm') {
        // 【거대한 팔이 구명정을 뚫고 들어온다: 하얗게 번쩍, 크게 흔들림, 굉음, 바로 검은 화면】 결과는 보여 주지 않는다
        HG.sfx.play('roar');
        this.flashWhite.a = 1; this.shake(14, 0.6);
        await tw.wait(0.35);
        this.flashWhite.a = 0; this.dark.a = 1; this.armsGone = true;
        await tw.wait(0.8);
      }
    }
    clearSetup() { this.freeze(); this.alarmOn = true; this.bc = null; }
    cueSkip(kind) { if (kind === 'clear') { this.dark.a = 1; this.flashWhite.a = 0; } }
  }

  // ---------- 프롤로그 끝 장면 ----------
  // 수정 지시서 7 수정본3: 0초 화면이 0.4초 동안 검게(음악도 꺼짐) → 0.4초 낮은 웅웅 → 0.7초 오른쪽 위에서 긴 팔이 대각선으로
  // 1.6초 동안 천천히 내려옴(모터·삐걱) → 2.3초 멈춤(흔들림 4px, 쿵, 진동 80ms) → 2.5초 손을 쫙 폄(0.15초, 5% 커졌다 돌아옴,
  // 손바닥 붉은 빛, 철컥·쉬익, 진동 120ms) → 1초 멈춤(빛만 숨 쉬듯) → 3.5초 팔이 0.8초 녹듯 사라짐(빛은 늦게) → 4.3초 남은 빛 0.5초에 꺼짐
  // → 5초 무전(원작 대사 HG.text.radio 그대로, 한 글자씩). 연출 중 누르면 바로 무전으로.
  // 예전(5부 처음 판): 실루엣 팔이 가로로 0.35초 만에 휙 지나감
  // → 마지막 글자 1초 뒤 무전 글이 0.4초 사라지며 「3년 후」가 0.4초 나타남(겹침). 무전 중 화면을 누르면 바로 「3년 후」로.
  // 예전: 0.8초 잡음 → 무전 → 1.6초 → 정적 3초 → 「3년 후」 1초 나타남
  class EndingScreen {
    constructor(onDone) {
      this.onDone = onDone; this.t = 0; this.n = 0; this.state = 'intro'; this.noise = 0;
      this.late = { a: 0 }; this.radioA = { a: 1 }; this.tw = new HG.util.Tweener();
      this.shakeT = 0; this.cues = {};
    }
    enter() {
      HG.ui.clear(); HG.sfx.music.want(null, HG.tuning.ending.darkT); // 화면이 어두워지며 음악도 꺼짐
      // 앞 화면(성공 장면)의 마지막 모습을 받아 0.3초 동안 검게 덮음
      const src = document.querySelector('canvas');
      if (src && src.width) { const c = document.createElement('canvas'); c.width = 360; c.height = 640; try { c.getContext('2d').drawImage(src, 0, 0, 360, 640); this.prev = c; } catch (e) { this.prev = null; } }
    }
    once(k) { if (this.cues[k]) return false; this.cues[k] = true; return true; }
    update(dt) {
      this.t += dt; this.tw.update(dt);
      const E = HG.tuning.ending, txt = HG.text.radio.text, t = this.t;
      if (this.shakeT > 0) this.shakeT = Math.max(0, this.shakeT - dt);
      if (this.state === 'intro') {
        if (t >= E.humAt && this.once('hum')) HG.sfx.humOn();
        if (t >= E.armAt && this.once('arm')) { HG.sfx.play('swoop'); HG.sfx.play('creak'); } // 훅 내려오는 휘익 + 삐걱 (예전: 1.6초 모터 소리)
        if (t >= E.armAt + E.armT && this.once('stop')) { HG.sfx.play('endThud'); HG.haptic.play('endStop'); this.shakeT = E.stopShakeT; }
        if (t >= E.openAt && this.once('open')) { HG.sfx.play('clank'); HG.sfx.play('hiss'); HG.haptic.play('endArm'); }
        if (t >= E.fadeAt && this.once('humDown')) HG.sfx.humOff(E.outAt + E.outT - E.fadeAt); // 사라지며 웅웅 소리 줄어 꺼짐
        if (t >= E.radioAt) this.toRadio();
        return;
      }
      if (this.state === 'type') {
        this.noiseTick(dt);
        this.clock += dt;
        this.n = Math.min(txt.length, Math.floor(this.clock / 0.075));
        if (this.n >= txt.length) { this.state = 'hold'; this.holdT = E.afterLast; }
      } else if (this.state === 'hold') {
        this.noiseTick(dt);
        this.holdT -= dt; if (this.holdT <= 0) this.toLater();
      } else if (this.state === 'later') {
        this.laterT -= dt; if (this.laterT <= 0) { this.state = 'done'; this.tw.to(this.late, { a: 0 }, E.laterOut).then(() => this.onDone()); }
      }
    }
    toRadio() { if (this.state !== 'intro') return; HG.sfx.humOff(0.3); this.state = 'type'; this.clock = 0; }
    toLater() { // 무전 글이 사라지며 동시에 「3년 후」가 나타남
      const E = HG.tuning.ending;
      this.state = 'later'; this.laterT = E.laterHold;
      this.tw.to(this.radioA, { a: 0 }, E.cross); this.tw.to(this.late, { a: 1 }, E.cross);
    }
    noiseTick(dt) { this.noise -= dt; if (this.noise <= 0) { this.noise = 0.42 + Math.random() * 0.2; HG.sfx.play('radio'); } }
    // 팔 그림 (오므린 손 → 편 손), 자리 k: 0 = 오른쪽 위로 밀려 있음, 1 = 멈춘 자리 (화면 전체에 맞춤)
    drawEndArm(ctx) {
      const E = HG.tuning.ending, t = this.t, ease = HG.util.ease;
      if (t < E.armAt) return;
      const k = ease.outCubic(Math.min(1, (t - E.armAt) / E.armT));
      const ox = (1 - k) * E.from.x * 360, oy = (1 - k) * E.from.y * 640;
      const armA = t < E.fadeAt ? 1 : Math.max(0, 1 - (t - E.fadeAt) / E.fadeT);
      const o = (t - E.openAt) / E.openT; // 손 바뀜 0→1
      const pop = o > 0 && o < 2 ? 1 + E.pop * Math.sin(Math.PI * Math.min(1, o / 2)) : 1; // 5% 커졌다 돌아옴 (0.3초)
      const px = E.palm.x * 360, py = E.palm.y * 640;
      ctx.save(); ctx.translate(ox, oy);
      ctx.translate(px, py); ctx.scale(pop, pop); ctx.translate(-px, -py);
      if (armA > 0) {
        const cl = HG.img('arm_ending_closed'), op = HG.img('arm_ending_open'), mix = Math.max(0, Math.min(1, o));
        ctx.globalAlpha = armA * (1 - mix); if (cl && mix < 1) ctx.drawImage(cl, 0, 0, 360, 640);
        ctx.globalAlpha = armA * mix; if (op && mix > 0) ctx.drawImage(op, 0, 0, 360, 640);
      }
      // 손바닥 붉은 빛: 손을 펴면 켜지고 숨 쉬듯, 팔보다 늦게 남았다가 꺼짐
      if (o > 0) {
        const on = Math.min(1, o), br = 0.7 + 0.3 * Math.sin((t - E.openAt) * Math.PI * 2 / E.palm.breathe);
        const late = t < E.fadeAt + E.glowLate ? 1 : t < E.outAt ? 0.75 : Math.max(0, 0.75 * (1 - (t - E.outAt) / E.outT));
        const a = on * br * late;
        if (a > 0) {
          const g = ctx.createRadialGradient(px, py, 0, px, py, E.palm.r);
          g.addColorStop(0, 'rgba(255,90,60,' + (0.9 * a).toFixed(3) + ')'); g.addColorStop(0.35, 'rgba(240,40,30,' + (0.5 * a).toFixed(3) + ')'); g.addColorStop(1, 'rgba(200,20,20,0)');
          ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'lighter'; ctx.fillStyle = g;
          ctx.beginPath(); ctx.arc(px, py, E.palm.r, 0, Math.PI * 2); ctx.fill();
        }
      }
      ctx.restore();
    }
    draw(ctx) {
      const D = HG.ui.draw, K = HG.ui.T.color, E = HG.tuning.ending, t = this.t;
      ctx.fillStyle = '#000'; ctx.fillRect(0, 0, 360, 640);
      if (this.prev && t < E.darkT) { ctx.save(); ctx.globalAlpha = 1 - t / E.darkT; ctx.drawImage(this.prev, 0, 0); ctx.restore(); }
      ctx.save();
      if (this.shakeT > 0 && HG.settings.get('shake')) { const a = E.stopShake * this.shakeT / E.stopShakeT; ctx.translate((Math.random() * 2 - 1) * a, (Math.random() * 2 - 1) * a); }
      if (this.state === 'intro') this.drawEndArm(ctx);
      ctx.restore();
      if ((this.state === 'type' || this.state === 'hold' || this.state === 'later') && this.radioA.a > 0) {
        ctx.save(); ctx.globalAlpha = this.radioA.a;
        const fl = 0.75 + 0.25 * Math.sin(t * 31) * Math.sin(t * 7);
        ctx.save(); ctx.globalAlpha *= fl;
        D.icon(ctx, 'radio', 180, 236, 44, K.brassLight);
        ctx.fillStyle = 'rgba(255,255,255,0.05)'; // 잡음 줄
        for (let i = 0; i < 6; i++) ctx.fillRect(0, (t * 140 + i * 113) % 640, 360, 1);
        ctx.restore();
        const R = HG.text.radio, shown = R.text.slice(0, this.n);
        D.text(ctx, R.who, 180, 292, 'label', K.brass, 'center');
        ctx.font = '600 16px ' + HG.ui.font; ctx.fillStyle = K.cream; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
        // 줄 나누기: 전체 문장 기준으로 정해 두고 보인 만큼만 (글자가 줄을 옮겨 다니지 않게)
        if (!this.lines) {
          const words = R.text.split(' '), lines = []; let cur = '';
          for (const w of words) { const tt = cur ? cur + ' ' + w : w; if (ctx.measureText(tt).width > 300 && cur) { lines.push(cur); cur = w; } else cur = tt; }
          lines.push(cur); this.lines = lines;
        }
        let used = 0;
        this.lines.forEach((l, i) => {
          const part = shown.slice(used, used + l.length); used += l.length + 1;
          if (part) ctx.fillText(part, 180, 324 + i * 28);
        });
        ctx.restore();
      }
      if (this.late.a > 0) {
        ctx.save(); ctx.globalAlpha = this.late.a;
        D.text(ctx, HG.text.yearsLater, 180, 320, 'title', K.cream, 'center');
        ctx.restore();
      }
    }
    pointer(type) {
      if (type !== 'up') return;
      if (this.state === 'intro') { if (this.t > 0.3) this.toRadio(); return; } // 엔딩 연출 중 누르면 바로 무전 글로
      if (this.state === 'type' || this.state === 'hold') { this.toLater(); return; } // 무전 중 누르면 바로 「3년 후」
      if (this.state === 'later' && this.laterT < HG.tuning.ending.laterHold - 0.8) this.laterT = 0;
    }
  }

  HG.modes.s6 = Stage6;
  HG.modes.L6 = L6;
  HG.EndingScreen = EndingScreen;
})();
