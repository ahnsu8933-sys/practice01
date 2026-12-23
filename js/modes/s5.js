// 스테이지 5 — 격납고 (문하람 + 한 정비사): 복합 목표 + 예고 카운트다운 (작업 지시서 — 스테이지 2~6)
// 목표 두 개(발사대 부품 = 톱니 블록, 발사 전력 = 번개 블록). 벽은 시간표대로 찌그러지고 40초에 뚫린다.
// 벽 단계 5초 전에는 큰 숫자 5→1. 40초부터 드릴 끝이 벽에서 발사대까지 일정하게 들어온다(드릴 거리 = 남은 시간).
(function () {
  const HG = (window.HG = window.HG || {});
  const { lerp, clamp } = HG.mathx;

  // 배치 값 (bg_s5_side_0~3에서 잰 값)
  const L5 = {
    floorY: 272,
    pod: { x: 60, y: 156, w: 152, h: 118 },  // 그림 속 구명정 (성공 때 떼어 내 왼쪽으로)
    patch: { x: 216, y: 150, w: 70 },        // 구명정이 떠난 자리를 메울 벽 무늬
    clamps: [84, 116, 148, 180], clampY: 268, // 레일 위 고정장치 4개
    engine: { x: 204, y: 214, r: 30 },        // 꼬리 엔진 빛
    han: { x: 34, h: 80 },                    // 레일 왼쪽 아래 (발사구 문 앞). 무릎 꿇은 그림이라 80 (2026-12-05 사용자 요청, 예전 112)
    crowd: { x: 150, h: 90 },                 // 탑승 줄 — 2026-12-06 사용자 요청: 모든 스테이지 90 (예전 h 100 → 86)
    haram: { x: 204, h: 126 },
    wall: { x: 318, y: 205 },                 // 뚫리는 벽 (숫자·파편 자리)
    drill: { from: 330, to: 236, cy: 206 },   // 드릴 끝 x: 벽 → 발사대 (지시서 330 → 160, 구명정 자리에 맞춰 236)
    ceilLights: [[66, 150], [306, 150]],
    // 수정 지시서 7: 다온(아기 봄이를 안음)은 장면에 없어서 왼쪽 위 작은 둥근 창으로 (스테이지 3 기장 창과 같은 모양)
    daon: { x: 46, y: 96, d: 66, rim: 5, sayX: 84, sayY: 112, sayBx: 90, // 말풍선: 창 오른쪽, 목표 글 띠 아래
      crop: { daon_hold_baby: [140, 20, 860, 860], daon_face_worried: [40, 40, 380, 380] } }, // 그림에서 잘라 보일 곳 [x, y, w, h]
    // 수정 지시서 8 — 작별 컷 (pod_launch 시작부터 센 시간). 장면 영역 (0,0)~(360,292)에만 그림
    farewell: {
      h: 292, at: 0.3, inT: 0.25, zoom: 1.06, zoomT: 0.5, dim: 0.6,      // 0.3초에 0.25초 동안 나타남 · 1.06 → 1.0 줌 아웃 · 판 검정 60%
      litAt: 0.4, litGap: 0.15, litT: 0.12, litFrom: 0.3,                // 0.4초부터 0.15초 간격으로 얼굴 밝기 30% → 100%
      outAt: 2.1, outT: 0.3, launchAt: 2.4, engineRise: 1.8,             // 2.1초 0.3초 동안 사라짐 → 2.4초 구명정 출발
      win: { x: [62.7, 143.2, 222.2, 301.8], y: 143.2, faceR: 27.6, glassR: 25.6, back: '#463c50' }, // 그림 속 창 (게임 좌표)
      faces: [ // 창 1~4: 다온과 봄이 → 누리 → 솔 → 너울. 잘라 볼 곳 [x, y, w, h]
        { img: 'daon_hold_baby', crop: [370, 190, 560, 560] }, // 2026-12-11 사용자 요청: 다온 얼굴과 봄이가 잘 보이게 가까이 (예전 지시서 값 [120, 40, 900, 900])
        { img: 'nuri_face_worried', crop: [40, 30, 400, 400] },
        { img: 'sol_face_crying', crop: [40, 40, 420, 420] },
        { img: 'neoul_face_cap_tearful', crop: [40, 10, 420, 390], alt: 'neoul_face_tearful', altCrop: [20, 20, 390, 390] },
      ],
      steam: { n: 5, y0: 240, y1: 292, r: 22, a: 0.45, v: 20 },         // 흰 원 5개 45%, 오른쪽으로 초당 20px
      vignette: { w: 10, a: 0.55 }, line: 4,                            // 가장자리 검정 55% · 아래 놋쇠 선 4px
      // 그림이 없을 때 코드로 그리는 선체
      hull: { cream: '#eee2c8', orange: '#d66228', bandY: 210, band: 8, rivet: 28 },
      wave: { T: 0.6, deg: 2 },                                         // 하람 손 흔들기: 0.6초 주기 2도
      hanTurn: { x: 34, h: 112 },                                       // 마지막 줄: 일어나 돌아선 한 정비사
    },
  };

  class Stage5 extends HG.BaseMode {
    constructor(play) {
      super(play);
      this.floorY = L5.floorY; this.ceilLights = L5.ceilLights;
      const G = this.S.goals;
      this.cnt = G.map(() => 0); this.donePop = G.map(() => 0);
      this.phase = 0; this.bg = this.S.walls[0].bg; this.bgNext = null; this.bgMix = { a: 0 };
      this.cd = null;                 // 카운트다운 숫자 {n, k}
      this.stall = 0; this.hold = 0;
      this.drillOn = false; this.drillSnd = 0;
      this.podX = { v: 0 }; this.podGone = false; this.patchA = { a: 0 };
      this.alarmOn = true;
      this.cryLv = 0; this.cryClock = 1.5; this.flickClock = 0; this.flickT = 0; // 지시서 7: 아기 울음 · 조명 깜박임
    }
    cryLevel() { return this.left <= this.S.cry.lastAt ? 4 : this.phase; }
    wallPhase(left) { return Math.max(0, this.S.walls.findIndex((w) => left > w.above)); }
    setTime(left) {
      this.left = left;
      const idx = this.wallPhase(left);
      if (idx > this.phase) this.setPhase(idx, true);
    }
    setPhase(idx, animate) {
      const W = this.S.walls[idx];
      this.phase = idx;
      if (!animate) { this.bg = W.bg; return; }
      this.bgNext = W.bg; this.bgMix.a = 0;
      this.tw.to(this.bgMix, { a: 1 }, 0.3).then(() => { if (this.bgNext === W.bg) { this.bg = W.bg; this.bgNext = null; } });
      // 격납고 전체가 흔들리고 잔해 1개가 판에 떨어짐
      this.shake(idx === 3 ? 9 : 6, 0.5); HG.sfx.play('boom'); HG.haptic.play('wallPhase');
      this.burst(L5.wall.x, L5.wall.y, 10, 'chunk', { vx: -60 });
      if (this.play.rules.running) this.queue(() => { const c = this.pickN(this.plainCells(), 1)[0]; return c ? this.slamCell(c[0], c[1], 1) : null; });
    }
    goalDone(i) { return this.cnt[i] >= this.S.goals[i].need; }
    combined() { const G = this.S.goals; return G.reduce((s, g, i) => s + Math.min(1, this.cnt[i] / g.need), 0) / G.length; }
    onBoard(name, d) {
      if (this.frozen || !this.play.rules.running) return;
      if (name === 'clear') {
        this.S.goals.forEach((g, i) => {
          if (d.color !== g.color) return;
          if (this.goalDone(i)) { this.hold = Math.min(this.S.doneHoldMax, this.hold + this.S.doneHold); this.stall = Math.max(this.stall, 0.3); return; }
          this.cnt[i]++;
          if (this.goalDone(i)) { this.donePop[i] = 1; this.tw.to(this.donePop, { [i]: 0 }, 0.6); HG.sfx.play('unlock'); HG.haptic.play('unlock'); }
        });
      }
      if (name === 'match' && d.count >= 4 && this.drillOn) { this.stall = this.S.stall4; this.burst(this.drillTip() + 4, L5.drill.cy, 6, 'spark'); HG.sfx.play('spark'); }
    }
    // 힌트: 가장 모자란 목표 색을 먼저 (수정 지시서 6)
    hintPref(cells, colors) {
      const G = this.S.goals; let best = -1, lack = 0;
      G.forEach((g, i) => { const l = 1 - this.cnt[i] / g.need; if (!this.goalDone(i) && l > lack) { lack = l; best = i; } });
      return best >= 0 && colors.indexOf(G[best].color) >= 0;
    }
    judge() {
      if (this.S.goals.every((g, i) => this.goalDone(i))) return 'win';
      if (this.left <= 0) return 'fail';
      return null;
    }
    alarmLevel() { return this.left > this.S.drillAt ? 1 : this.left > 20 ? 3 : 4; }

    drillK() { return clamp((this.S.drillAt - this.left) / this.S.drillAt, 0, 1); }
    drillTip() {
      if (this.failTip != null) return this.failTip.v;
      const J = HG.tuning.armJab, jab = this.frozen || this.stall > 0 ? 0 : J.s5 * HG.util.jab(this.t, J); // 밀어붙이듯 앞뒤로 (2026-12-07)
      return lerp(L5.drill.from, L5.drill.to, this.drillK()) + (this.stall > 0 ? 6 * Math.min(1, this.stall / 0.2) : 0) - jab;
    }

    step(dt, live) {
      if (this.stall > 0) this.stall -= dt;
      if (live) {
        // 다 채운 목표의 블록: 시간(=드릴)을 잠깐 멈춘다
        if (this.hold > 0) { const h = Math.min(this.hold, dt); this.hold -= h; this.play.rules.time += h; }
        this.drillOn = this.left <= this.S.drillAt;
        // 카운트다운: 다음 벽 단계까지 5초 남으면 5→1 (1초마다 쿠궁)
        const nextW = this.S.walls[this.phase];
        const until = nextW && this.phase < this.S.walls.length - 1 ? this.left - nextW.above : 99;
        if (until <= this.S.countdown && until > 0) {
          const n = Math.ceil(until);
          if (!this.cd || this.cd.n !== n) { this.cd = { n, k: 0 }; HG.sfx.play('count'); this.shake(2, 0.15); }
          this.cd.k += dt;
        } else this.cd = null;
        // 지시서 7: 아기 울음 (단계가 오르면 바로 크게 + 다온 말풍선) · 조명 깜박임
        const CR = this.S.cry, lv = this.cryLevel();
        if (lv > this.cryLv) { this.cryLv = lv; this.cryClock = 0; this.say(HG.text.s5daon, L5.daon.sayX, L5.daon.sayY, CR.sayT, { maxW: 140, bx: L5.daon.sayBx }); }
        this.cryClock -= dt; if (this.cryClock <= 0) { this.cryClock = CR.every; HG.sfx.play('cry', CR.vol[this.cryLv]); }
        const FL = this.S.flicker, fe = FL.every[this.cryLv];
        if (this.flickT > 0) this.flickT -= dt;
        else if (fe) { this.flickClock -= dt; if (this.flickClock <= 0) { this.flickClock = fe * (0.5 + Math.random()); this.flickT = lerp(FL.off[0], FL.off[1], Math.random()); if (Math.random() < 0.4) this.flickT2 = 0.12; } }
        if (this.flickT <= 0 && this.flickT2 > 0) { this.flickT2 -= dt; if (this.flickT2 <= 0) this.flickT = FL.off[0]; } // 가끔 두 번 깜박
        if (this.drillOn) { this.drillSnd -= dt; if (this.drillSnd <= 0) { this.drillSnd = 0.45; HG.sfx.play('drill'); } }
      } else this.cd = null;
    }

    // ---------- 그리기 ----------
    podRect() { return L5.pod; }
    drawPod(ctx) {
      // 그림 속 구명정을 떼어 내 그린다 (성공 장면에서 왼쪽으로 미끄러짐)
      const im = HG.img(this.bg); if (!im) return;
      const k = Math.max(360 / im.width, 640 / im.height), ox = (360 - im.width * k) / 2, oy = (640 - im.height * k) / 2, P = L5.pod;
      if (this.patchA.a > 0) { // 떠난 자리: 오른쪽 벽 무늬로 메움
        const Q = L5.patch; ctx.save(); ctx.globalAlpha = this.patchA.a;
        for (let x = P.x; x < P.x + P.w; x += Q.w) ctx.drawImage(im, (Q.x - ox) / k, (P.y - oy) / k, Q.w / k, P.h / k, x, P.y, Math.min(Q.w, P.x + P.w - x), P.h);
        ctx.restore();
      }
      if (this.podX.v) ctx.drawImage(im, (P.x - ox) / k, (P.y - oy) / k, P.w / k, P.h / k, P.x + this.podX.v, P.y, P.w, P.h);
    }
    drawClamps(ctx) {
      const K = HG.ui.T.color, n = this.podGone ? 0 : Math.floor(Math.min(1, this.cnt[0] / this.S.goals[0].need) * 4 + 1e-6);
      L5.clamps.forEach((x, i) => {
        const closed = i < n, y = L5.clampY;
        ctx.save(); ctx.translate(x, y);
        ctx.fillStyle = K.brassDark; ctx.fillRect(-7, -4, 14, 8); ctx.strokeStyle = K.line; ctx.lineWidth = 1.2; ctx.strokeRect(-7, -4, 14, 8);
        ctx.rotate(closed ? 0 : -0.9);
        ctx.fillStyle = closed ? K.brassLight : '#7c6a50'; ctx.fillRect(-2, -16, 4, 13); ctx.strokeRect(-2, -16, 4, 13);
        ctx.restore();
        ctx.beginPath(); ctx.arc(x, y, 2.2, 0, Math.PI * 2); ctx.fillStyle = closed ? K.green : K.red; ctx.fill();
      });
    }
    drawEngine(ctx) {
      if (this.podGone) return;
      const f = Math.min(1, this.cnt[1] / this.S.goals[1].need); if (f <= 0) return;
      const E = L5.engine, fl = 0.85 + 0.15 * Math.sin(this.t * 20);
      const g = ctx.createRadialGradient(E.x + this.podX.v, E.y, 0, E.x + this.podX.v, E.y, E.r * (0.6 + f * 0.6));
      g.addColorStop(0, 'rgba(255,230,140,' + (0.85 * f * fl).toFixed(2) + ')'); g.addColorStop(1, 'rgba(255,150,60,0)');
      ctx.fillStyle = g; ctx.beginPath(); ctx.arc(E.x + this.podX.v, E.y, E.r * 1.3, 0, Math.PI * 2); ctx.fill();
    }
    drawCrowd(ctx) {
      // 두 목표를 합쳐 10%마다 한 명씩 구명정으로 (줄의 왼쪽부터 사라짐)
      const C = L5.crowd, f = HG.scene.figSize('crowd_huddle', C.h); if (!f) return;
      const boarded = this.crowdOut != null ? this.crowdOut : Math.floor(this.combined() * 10 + 1e-6);
      if (boarded >= 10) return;
      const x0 = C.x - f.visW / 2, cut = x0 + f.visW * boarded / 10;
      ctx.save(); ctx.beginPath(); ctx.rect(cut, 0, 400, 300); ctx.clip();
      HG.scene.drawFig(ctx, 'crowd_huddle', C.x, L5.floorY, C.h, false);
      ctx.restore();
    }
    drawDrill(ctx) {
      if (!this.drillOn && this.failTip == null && !this.drillShow) return;
      const head = Math.floor(this.t / 0.08) % 2 ? 'drill1' : 'drill2';
      this.drawArm(ctx, { x: this.drillTip(), y: L5.drill.cy + Math.sin(this.t * 40) * 0.8, ang: 0, head });
    }
    drawScene(ctx) {
      HG.scene.drawCover(ctx, HG.img(this.bg));
      if (this.bgNext) HG.scene.drawCover(ctx, HG.img(this.bgNext), this.bgMix.a);
      this.drawPod(ctx);
      this.drawEngine(ctx);
      this.drawClamps(ctx);
      const FW = L5.farewell;
      if (this.hanTurn && HG.has('han_turn_back')) HG.scene.drawFig(ctx, 'han_turn_back', FW.hanTurn.x, L5.floorY, FW.hanTurn.h, false); // 두 번째 구명정 쪽으로 돌아섬 (수정 지시서 8)
      else HG.scene.drawFig(ctx, Math.floor(this.t / 0.35) % 2 ? 'han_wrench_2' : 'han_wrench_1', L5.han.x, L5.floorY, L5.han.h, false);
      this.drawCrowd(ctx);
      if (this.haramWave && HG.has('haram_wave')) { // 왼쪽(떠나는 구명정)을 보고 손을 흔듦: 0.6초 주기로 2도 기울임
        const a = Math.sin(this.t * Math.PI * 2 / FW.wave.T) * FW.wave.deg * Math.PI / 180, X = L5.haram.x, Y = L5.floorY;
        ctx.save(); ctx.translate(X, Y); ctx.rotate(a); ctx.translate(-X, -Y);
        HG.scene.drawFig(ctx, 'haram_wave', X, Y, L5.haram.h, true);
        ctx.restore();
      } else HG.scene.drawFig(ctx, 'haram_guide', L5.haram.x, L5.floorY, L5.haram.h, false);
      this.drawDrill(ctx);
      if (this.flickT > 0) { ctx.fillStyle = 'rgba(8,6,14,' + this.S.flicker.dark + ')'; ctx.fillRect(-20, -20, 400, 340); } // 조명이 잠깐 꺼짐
      this.drawDaon(ctx);
      this.drawFigs(ctx);
      if (this.cd) HG.ui.draw.bigNumber(ctx, String(this.cd.n), L5.wall.x - 30, L5.wall.y - 20, 64, Math.min(1, this.cd.k * 2.5));
    }
    // 다온 둥근 창: 위험이 낮으면 걱정 얼굴, 높으면 아기를 꼭 안은 그림
    drawDaon(ctx) {
      if (this.podGone || this.podLaunch) return; // pod_launch가 시작되면 숨김
      const W = L5.daon, K = HG.ui.T.color, D = HG.ui.draw, r = W.d / 2;
      const name = this.cryLv >= this.S.holdBabyAt ? 'daon_hold_baby' : 'daon_face_worried', im = HG.img(name), c = W.crop[name];
      ctx.save(); ctx.beginPath(); ctx.arc(W.x, W.y, r, 0, Math.PI * 2); ctx.fillStyle = '#1a1830'; ctx.fill(); ctx.clip();
      if (im) { // 잘라 줄인 그림은 한 번만 만듦 (2배 해상도)
        const C = (this.daonCv = this.daonCv || {});
        if (!C[name]) { const cv = document.createElement('canvas'); cv.width = cv.height = W.d * 2; const q = HG.crop(name, c); cv.getContext('2d').drawImage(im, q[0], q[1], q[2], q[3], 0, 0, W.d * 2, W.d * 2); C[name] = cv; } // 묶음에서 줄어든 그림도 같은 곳
        ctx.drawImage(C[name], W.x - r, W.y - r, W.d, W.d);
      }
      if (this.flickT > 0) { ctx.fillStyle = 'rgba(8,6,14,' + this.S.flicker.dark + ')'; ctx.fillRect(W.x - r, W.y - r, W.d, W.d); }
      ctx.restore();
      ctx.save(); ctx.beginPath(); ctx.arc(W.x, W.y, r, 0, Math.PI * 2);
      ctx.lineWidth = W.rim + 3; ctx.strokeStyle = K.line; ctx.stroke();
      ctx.lineWidth = W.rim; ctx.strokeStyle = K.brass; ctx.stroke();
      ctx.restore();
      for (let i = 0; i < 4; i++) { const a = Math.PI / 4 + i * Math.PI / 2; D.rivet(ctx, W.x + Math.cos(a) * r, W.y + Math.sin(a) * r, 3.5); }
    }
    // 상단: 압력계(시간) + 목표 두 개 (톱니 12/24, 번개 8/20). 다 채우면 아이콘에 초록 램프
    drawHud(ctx, t) {
      const D = HG.ui.draw, K = HG.ui.T.color;
      D.hudTime(ctx, this.left, this.st.timeLimit, t, !!this.cd);
      this.S.goals.forEach((g, i) => {
        const x = 98 + i * 92, done = this.goalDone(i);
        D.iconDial(ctx, x, 22, 30, null, null, { img: 'block_' + g.color, lit: done, pop: this.donePop[i] });
        if (done) { ctx.beginPath(); ctx.arc(x + 11, 11, 4.5, 0, Math.PI * 2); ctx.fillStyle = K.green; ctx.fill(); ctx.lineWidth = 1; ctx.strokeStyle = K.line; ctx.stroke(); }
        D.text(ctx, Math.min(this.cnt[i], g.need) + '/' + g.need, x + 19, 22, 'label', done ? K.green : K.cream, 'left');
      });
    }
    devText() { return ['부품 ' + this.cnt[0], '전력 ' + this.cnt[1], '멈춤 ' + this.hold.toFixed(1)]; }
    devWin() { this.cnt = this.S.goals.map((g) => g.need); }
    devFail() { this.play.rules.time = 0.01; }

    // 실패: 드릴이 발사대에 닿는 순간 불꽃과 함께 어두워짐
    async failSequence() {
      this.freeze();
      this.failTip = { v: this.drillTip() };
      await this.tw.to(this.failTip, { v: L5.drill.to - 6 }, 0.2);
      for (let i = 0; i < 3; i++) this.burst(L5.drill.to, L5.drill.cy, 6, 'spark');
      this.shake(6, 0.4); HG.sfx.play('spark'); HG.sfx.play('thud');
      await this.tw.wait(0.3);
      await this.tw.to(this.dark, { a: 0.7 }, 0.8);
    }

    // ---------- 컷신 ----------
    introSetup() { this.boardDim.a = 0.6; this.alarmOn = false; }
    introFinish() { this.alarmOn = true; }
    async cue(name) {
      const tw = this.tw;
      if (name === 'drill_start') {
        // 【벽 너머 드릴 소리, 빨간 경보 시작】
        HG.sfx.play('drill'); this.shake(2, 0.4);
        await tw.wait(0.45); HG.sfx.play('drill'); this.burst(L5.wall.x, L5.wall.y, 6, 'dust', { vx: -30 });
        this.alarmOn = true;
        await tw.wait(0.6);
      }
      if (name === 'pod_launch') {
        // 【고정장치가 풀리고 증기와 함께 구명정이 왼쪽 발사구로 미끄러져 나간다(1.2초)】
        // 수정 지시서 8: 0초 고정장치가 풀리고 증기 → 0.3~2.4초 작별 컷(박자 A) → 2.4초 구명정 출발 + 하람 손 흔들기(박자 B) → 3.6초 대사
        // 예전: 0.3초에 바로 출발, 끝나고 0.3초 쉼
        const FW = L5.farewell;
        this.podLaunch = true;
        this.cnt[0] = 0; HG.sfx.play('unlock'); // 고정장치가 풀림 (램프는 빨강으로)
        for (let i = 0; i < 4; i++) this.burst(L5.pod.x + L5.pod.w * Math.random(), 250, 6, 'steam', { rx: 20 });
        await tw.wait(FW.at);
        await this.farewell();
        this.haramWave = true;
        this.podX.v = 0.01; this.patchA.a = 1;
        for (let i = 0; i < 4; i++) this.burst(L5.pod.x + L5.pod.w * Math.random(), 250, 6, 'steam', { rx: 20 });
        HG.sfx.play('whoosh'); this.shake(4, 0.6);
        await tw.to(this.podX, { v: -260 }, 1.2, { ease: 'inQuad' });
        this.podGone = true; this.crowdOut = 3;
      }
    }
    clearSetup() { this.freeze(); this.alarmOn = true; this.drillShow = this.left <= this.S.drillAt; }
    cueSkip(kind) {
      if (kind === 'start') return this.introFinish();
      this.podX.v = -260; this.podGone = true; this.patchA.a = 1; this.crowdOut = 3;
      this.podLaunch = true; this.haramWave = true; this.hanTurn = true; this.endFarewell();
    }
    // ---------- 수정 지시서 8: 작별 컷 ----------
    // 박자 A. 끝나면(또는 눌러서 건너뛰면) 2.4초 자리에서 돌아온다
    async farewell() {
      const F = L5.farewell, tw = this.tw;
      const fw = (this.fw = { a: 0, z: F.zoom, lit: [0, 0, 0, 0], jit: false, dim0: this.boardDim.a });
      const skipP = new Promise((r) => { this.fwSkip = r; });
      const W = (s) => Promise.race([tw.wait(s), skipP]);
      this.fwCache(); // 창 얼굴·증기·가장자리는 한 번만 그려 둠
      HG.haptic.play('farewell'); HG.sfx.engineOn(F.engineRise);
      tw.to(fw, { a: 1 }, F.inT); tw.to(fw, { z: 1 }, F.zoomT, { ease: 'outCubic' }); tw.to(this.boardDim, { a: F.dim }, F.inT);
      await W(F.litAt - F.at);
      for (let i = 0; i < 4 && this.fw === fw && !fw.skipped; i++) {
        tw.to(fw.lit, { [i]: 1 }, F.litT); HG.sfx.play('unlock'); // 창마다 딸깍
        if (i === 3) fw.jit = HG.settings.get('shake');
        await W(F.litGap);
      }
      await W(F.outAt - (F.litAt + 4 * F.litGap));
      if (this.fw === fw && !fw.skipped) {
        tw.to(fw, { a: 0 }, F.outT); tw.to(this.boardDim, { a: fw.dim0 }, F.outT);
        await W(F.launchAt - F.outAt);
      }
      this.endFarewell();
    }
    endFarewell() {
      const fw = this.fw; if (!fw) { HG.sfx.engineOff(0.4); return; }
      this.tw.list = this.tw.list.filter((x) => x.obj !== this.boardDim && x.obj !== fw && x.obj !== fw.lit); // 건너뛸 때 남은 움직임 정리
      this.fw = null; this.fwSkip = null; this.boardDim.a = fw.dim0;
      HG.sfx.engineOff(0.6);
    }
    // 작별 컷 중 누르면 컷만 건너뜀 → 바로 박자 B
    cueTap(kind) { if (kind === 'clear' && this.fw && this.fwSkip) { this.fw.skipped = true; this.fwSkip(); } }
    // 마지막 줄 '자, 이제 두 번째 차례야.'에서 한 정비사가 돌아섬
    onCutLine(line, kind) { if (kind === 'clear' && line.who === '한 정비사') this.hanTurn = true; }
    fwCache() {
      if (this.fwCv) return;
      const F = L5.farewell, Wn = F.win, S = Math.round(Wn.faceR * 2 * 2); // 2배 해상도
      const faces = F.faces.map((f) => {
        let name = f.img, c = f.crop;
        if (!HG.has(name) && f.alt) { name = f.alt; c = f.altCrop; }
        const im = HG.img(name), cv = document.createElement('canvas'); cv.width = cv.height = S;
        const g = cv.getContext('2d');
        g.beginPath(); g.arc(S / 2, S / 2, S / 2, 0, Math.PI * 2); g.fillStyle = Wn.back; g.fill(); g.clip();
        if (im) { const q = HG.crop(name, c); g.drawImage(im, q[0], q[1], q[2], q[3], 0, 0, S, S); } // 묶음에서 줄어든 그림도 같은 곳
        return cv;
      });
      const St = F.steam, sr = St.r * 2, steam = document.createElement('canvas'); steam.width = steam.height = sr * 2;
      { const g = steam.getContext('2d'), gr = g.createRadialGradient(sr, sr, 0, sr, sr, sr);
        gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.55, 'rgba(255,255,255,0.75)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
        g.fillStyle = gr; g.fillRect(0, 0, sr * 2, sr * 2); } // 흐린 흰 원 (흐림 8px 대신 부드러운 가장자리)
      const V = F.vignette, vig = document.createElement('canvas'); vig.width = 360; vig.height = F.h;
      { const g = vig.getContext('2d'), c = 'rgba(0,0,0,' + V.a + ')', z = 'rgba(0,0,0,0)';
        const side = (x0, y0, x1, y1, x, y, w, h) => { const gr = g.createLinearGradient(x0, y0, x1, y1); gr.addColorStop(0, c); gr.addColorStop(1, z); g.fillStyle = gr; g.fillRect(x, y, w, h); };
        side(0, 0, V.w, 0, 0, 0, V.w, F.h); side(360, 0, 360 - V.w, 0, 360 - V.w, 0, V.w, F.h);
        side(0, 0, 0, V.w, 0, 0, 360, V.w); side(0, F.h, 0, F.h - V.w, 0, F.h - V.w, 360, V.w); }
      this.fwCv = { faces, steam, vig };
    }
    // 그림이 없을 때 코드로 그리는 선체 (위 크림 · 아래 주황 · 놋쇠 띠 · 리벳 · 놋쇠 창 테)
    drawHullCode(ctx) {
      const F = L5.farewell, Hh = F.hull, Wn = F.win, K = HG.ui.T.color, D = HG.ui.draw;
      ctx.save();
      ctx.beginPath(); ctx.rect(0, 0, 360, F.h);
      for (const x of Wn.x) { ctx.moveTo(x + Wn.glassR, Wn.y); ctx.arc(x, Wn.y, Wn.glassR, 0, Math.PI * 2, true); } // 창 구멍은 비움
      ctx.fillStyle = Hh.cream; ctx.fill('evenodd');
      ctx.fillStyle = Hh.orange; ctx.fillRect(0, Hh.bandY, 360, F.h - Hh.bandY);
      ctx.fillStyle = K.brass; ctx.fillRect(0, Hh.bandY - Hh.band / 2, 360, Hh.band);
      for (let x = Hh.rivet / 2; x < 360; x += Hh.rivet) D.rivet(ctx, x, Hh.bandY, 2.5);
      for (const x of Wn.x) {
        ctx.beginPath(); ctx.arc(x, Wn.y, Wn.glassR + 4.5, 0, Math.PI * 2); ctx.lineWidth = 9; ctx.strokeStyle = K.brassDark; ctx.stroke();
        ctx.beginPath(); ctx.arc(x, Wn.y, Wn.glassR + 1.5, 0, Math.PI * 2); ctx.lineWidth = 3; ctx.strokeStyle = K.brassLight; ctx.stroke();
        ctx.beginPath(); ctx.arc(x, Wn.y, Wn.glassR, 0, Math.PI * 2); ctx.lineWidth = 2; ctx.strokeStyle = K.line; ctx.stroke();
      }
      ctx.restore();
    }
    // 컷신 맨 위 층 (대화 상반신 위): 작별 컷
    drawCutTop(ctx) {
      const fw = this.fw; if (!fw || fw.a <= 0.002 || !this.fwCv) return;
      const F = L5.farewell, Wn = F.win, C = this.fwCv, K = HG.ui.T.color;
      ctx.save();
      ctx.globalAlpha = Math.min(1, fw.a);
      ctx.beginPath(); ctx.rect(0, 0, 360, F.h); ctx.clip();
      ctx.fillStyle = Wn.back; ctx.fillRect(0, 0, 360, F.h);
      ctx.save();
      const jx = fw.jit ? Math.round(Math.random() * 2 - 1) : 0, jy = fw.jit ? Math.round(Math.random() * 2 - 1) : 0; // 선체 1px 떨림
      ctx.translate(180 + jx, F.h / 2 + jy); ctx.scale(fw.z, fw.z); ctx.translate(-180, -F.h / 2);
      const r = Wn.faceR;
      for (let i = 0; i < 4; i++) {
        const x = Wn.x[i], y = Wn.y, b = F.litFrom + (1 - F.litFrom) * fw.lit[i];
        ctx.drawImage(C.faces[i], x - r, y - r, r * 2, r * 2);
        if (b < 0.999) { ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fillStyle = 'rgba(0,0,0,' + (1 - b).toFixed(3) + ')'; ctx.fill(); } // 밝기 30% → 100%
      }
      const hull = HG.img('pod_hull_closeup');
      if (hull) ctx.drawImage(hull, 0, 0, 360, F.h); else this.drawHullCode(ctx);
      ctx.restore();
      const St = F.steam, sd = St.r * 2;
      ctx.globalAlpha = Math.min(1, fw.a) * St.a;
      for (let i = 0; i < St.n; i++) {
        const x = ((i * 83 + this.t * St.v) % 440) - 40, y = St.y0 + ((i * 29) % (St.y1 - St.y0));
        ctx.drawImage(C.steam, x - sd, y - sd, sd * 2, sd * 2);
      }
      ctx.globalAlpha = Math.min(1, fw.a);
      ctx.drawImage(C.vig, 0, 0);
      ctx.restore();
      ctx.save(); ctx.globalAlpha = Math.min(1, fw.a);
      ctx.fillStyle = K.brass; ctx.fillRect(0, F.h - F.line / 2, 360, F.line); // 장면 영역 아래 놋쇠 선
      ctx.restore();
    }
  }

  HG.modes.s5 = Stage5;
  HG.modes.L5 = L5;
})();
