// 스테이지 4 — 첫 구명정 (서누리): 줄어드는 생명 게이지 + 응급 용품 (작업 지시서 — 스테이지 2~6)
// 생명은 시간이 지날수록 줄고 맞출수록 차오른다. 치료가 100%가 될 때까지 지킨다. 제한 시간 없음.
// 위험은 모니터로 보인다: 생명이 낮을수록 심장 선이 낮고 느려지고 초록 → 주황 → 빨강, 삑 소리도 느려진다.
// 화면 가장자리는 차가운 회색 푸른빛으로 어두워진다 (스테이지 1의 빨간 경보와 다른 느낌).
(function () {
  const HG = (window.HG = window.HG || {});
  const { lerp, clamp } = HG.mathx;

  const L4 = {
    floorY: 272,
    // 수정 지시서 7: 환자는 머리를 왼쪽에 두고 몸이 x 약 60–250 (예전 가운데 186, 키 46)
    // 크기 비율 맞춤(사용자 요청): 부상자 38 → 46, 누리 120 → 100 (머리·손 크기가 비슷하게)
    patient: { x: 130, h: 46, breathT: 4 }, // 예전 x 155, h 38 (발이 도구 버튼에 가려서 왼쪽으로)
    // 누리는 좌우를 뒤집어 왼쪽(환자 쪽)을 보고, 두 손이 환자 가슴(x 약 110–140)에 닿게. 예전 x 52, 오른쪽 보기.
    // dx: 그림마다 무릎이 같은 자리에 오도록 맞춘 값 (누르기 ↔ 맥 짚기 바뀔 때 튀지 않게)
    nuri: { x: 116, h: 100, dy: -8, flip: true, dx: { nuri_press: 0, nuri_pulse: 7 } }, // 예전 x 180, h 120, pulse dx 8. dy: 환자 뒤에 앉아 보이게 바닥보다 조금 위 (예전 0)
    neoul: { from: 400, to: 300, h: 120, walkT: 1.4 },
    monitor: { x: 228, y: 52, w: 122, h: 70 },
    bpm: { hi: 96, lo: 34 },                  // (예전) 생명 100 / 0일 때 심박
    // 수정 지시서 7(수정본): 모니터는 실제 생명과 따로. 기본은 빨강, 초록은 용품 직후 4초 · 첫 용품부터 8초마다 1.5초 · 제세동기 뒤 성공까지.
    mon: {
      afterSupply: 4, backT: 2,               // 용품 직후 초록 4초 → 2초에 걸쳐 다시 빨강
      flashEvery: 8, flashT: 1.5, flashBack: 0.6, // 기다리는 동안 8초마다 초록 1.5초 → 0.6초에 빨강으로 떨어짐
      upT: 0.3,                               // 초록으로 바뀌는 시간
      noGreenBelow: 40, longBelow: 20,        // 실제 생명 40 아래면 초록 없음, 20 아래면 긴 경고음
      flatT: 1,                               // 제세동기: 평평한 선 1초
      green: { bpm: 72 },
      red: { gap: [0.42, 0.85], amp: [0.35, 0.9], spike: 0.18, spikeAmp: 1.35, pause: 1.0, alarmEvery: 1.1 }, // 불규칙: 간격·크기 무작위, 가끔 크게 튀고 멈칫
      longEvery: 2.0,
      pale: 0.15, twitchEvery: 6, twitchT: 0.3, twitchPx: 2, // 빨강일 때 환자: 푸른 회색 15%, 6초마다 2px 떨림 0.3초
      breath: { red: 0.006, green: 0.045 },   // 가슴 오르내림 (빨강: 거의 없음)
      poseT: { red: 0.5, green: 1.2 },        // 누리 누르기 ↔ 맥 짚기 번갈아
      pale_rgb: [90, 110, 140],
    },
  };
  const mixHex = (a, b, k) => { // '#rrggbb' 두 색 섞기
    const p = (h, i) => parseInt(h.slice(1 + i * 2, 3 + i * 2), 16);
    return 'rgb(' + [0, 1, 2].map((i) => Math.round(p(a, i) + (p(b, i) - p(a, i)) * k)).join(',') + ')';
  };

  class Stage4 extends HG.BaseMode {
    constructor(play) {
      super(play);
      const S = this.S;
      this.floorY = L4.floorY;
      this.life = S.life0; this.treat = 0;
      this.got = 1;                        // 받은 용품 수 (붕대는 시작부터)
      this.slow = 1; this.regen = 0; this.hold = 0;
      this.pose = 0; this.poseT = 0;
      this.beatClock = 0; this.trace = []; this.traceX = 0; this.beatPhase = 1;
      this.patientImg = 'patient_unconscious'; this.patientA = { a: 1, dy: 0 };
      this.calm = false; this.flat = false;
      this.lifeFlash = { v: 0 };
      this.cellPop = [0, 0, 0, 0];
      // 모니터 (지시서 7): k 0 = 빨강, 1 = 초록. 첫 프레임부터 빨강
      this.mon = { k: 0, hold: 0, back: 2, flashOn: false, flashClock: 0, flat: 0, locked: false, nextBeat: 0.3, pauseUntil: 0, alarmClock: 0, longClock: 0, twitch: 0, twitchClock: 0, redTurn: 0, wasGreen: false, said: false };
      this.white = { a: 0 };
    }
    drain() {
      const S = this.S, el = this.elapsed();
      return Math.min(S.drainMax, S.drain + S.drainUp * Math.floor(el / S.drainEvery)) * this.slow;
    }
    onBoard(name, d) {
      if (this.frozen || !this.play.rules.running) return;
      const S = this.S;
      if (name === 'clear') {
        const med = d.color === 'medical';
        this.life = Math.min(100, this.life + (med ? S.gain.medical : S.gain.other));
        this.addTreat(med ? S.treat.medical : S.treat.other);
      }
      if (name === 'make') this.life = Math.min(100, this.life + S.gain.make);
      // 예전: 맞출 때마다 누리 자세 바꿈 → 지시서 7: 모니터 색에 따라 0.5초 / 1.2초마다 번갈아 (step)
    }
    addTreat(v) {
      this.treat = Math.min(100, this.treat + v);
      const sup = this.S.supplies;
      while (this.got < sup.length && this.treat >= sup[this.got].at) this.give(this.got++);
    }
    // 응급 용품: 화면 가운데 0.6초 크게 떴다 누리에게 날아감
    give(i) {
      const s = this.S.supplies[i];
      this.cellPop[i] = 1; this.tw.to(this.cellPop, { [i]: 0 }, 0.5);
      const apply = () => {
        if (s.slow) this.slow = 1 - s.slow;
        if (s.now) { this.life = Math.min(100, this.life + s.now); this.lifeFlash.v = 1; this.tw.to(this.lifeFlash, { v: 0 }, 0.4); }
        if (s.regen) this.regen = s.regen;
        if (s.hold) this.hold = s.hold;
        this.monSupply(s);
      };
      const to = { x: L4.nuri.x + 10, y: L4.floorY - 60 };
      // 수정 지시서 7: 지혈대·산소마스크·제세동기는 컷인 1.4초 (누리 얼굴 + 용품 + 한마디). 처음 붕대(시작할 때)는 예전처럼
      if (HG.cutinCfg.supplyFace[s.key]) {
        this.play.cutin.show({ face: HG.cutinCfg.supplyFace[s.key], img: s.img, name: HG.text.cutin.supplyName[s.key], line: HG.text.cutin.supply[s.key], kind: 'big', to }).then(apply);
      } else { this.popItem(s.img, null, to.x, to.y, { h: 110, done: apply }); HG.sfx.play('make'); }
    }
    hintPref(cells, colors) { return colors.indexOf('medical') >= 0; }
    tutorialSteps() {
      const B = HG.layout.board;
      return [{ text: HG.text.tips[4], hole: { x: B.x, y: B.y, w: B.cell * B.cols, h: B.cell * B.rows } }];
    }
    judge() {
      if (this.treat >= 100) return 'win';
      if (this.life <= 0) return 'fail';
      return null;
    }

    step(dt, live) {
      if (this.poseT > 0) this.poseT -= dt;
      if (live) {
        if (this.hold > 0) this.hold -= dt;
        else this.life -= this.drain() * dt;
        this.life = clamp(this.life + this.regen * dt, 0, 100);
        if (this.life < 30 && this.play.tension) this.play.tension.shout(HG.text.shout[4], L4.nuri.x, L4.floorY - 96); // 짧은 외침 (지시서 7, 10초에 한 번까지)
      }
      // 누리 자세: 빨강 0.5초, 초록 1.2초마다 번갈아
      const MO = L4.mon;
      if (!this.frozen || this.calm) {
        this.poseClock = (this.poseClock || 0) + dt;
        if (this.poseClock >= (this.monGreen() ? MO.poseT.green : MO.poseT.red)) { this.poseClock = 0; this.pose = 1 - this.pose; }
      }
      // 시작 직후 첫 말풍선
      if (live && !this.mon.said) { this.mon.said = true; this.nuriSay(HG.text.s4mon.first); }
      this.updateMon(dt, live);
      this.updateMonitor(dt);
    }
    // ---------- 모니터 상태 (실제 생명과 따로) ----------
    monGreen() { return this.mon.k >= 0.5; }
    nuriSay(t) { if (t) this.say(t, L4.nuri.x, L4.floorY - 100, 2.2, { maxW: 150 }); }
    monSupply(s) {
      const M = this.mon, MO = L4.mon;
      M.flashOn = true; M.flashClock = MO.flashEvery;
      if (s.key === 'defib') { // 하얗게 번쩍 + 쿵, 1초 평평한 선 → 초록, 성공까지 유지
        this.white.a = 1; this.tw.to(this.white, { a: 0 }, 0.45);
        HG.sfx.play('thud'); HG.sfx.play('boom'); this.shake(4, 0.25);
        // 2026-12-07 사용자 요청: 제세동기 뒤에도 비상이 이어지게 — 평평한 선 1초 → 다른 용품처럼 초록 4초 → 다시 빨강 (예전: 성공까지 초록 고정 M.locked = true)
        M.flat = MO.flatT; M.hold = Math.max(M.hold, MO.afterSupply); M.back = MO.backT;
        this.nuriSay(HG.text.s4mon.defib);
        return;
      }
      M.hold = Math.max(M.hold, MO.afterSupply); M.back = MO.backT;
    }
    updateMon(dt, live) {
      const M = this.mon, MO = L4.mon;
      if (this.calm) { M.k = Math.min(1, M.k + dt / MO.upT); M.flat = 0; return; }
      if (this.frozen) return;
      if (M.flat > 0) { M.flat -= dt; if (M.flat <= 0) M.k = 1; return; } // 평평한 선이 끝나면 초록(용품 직후 4초) → 다시 빨강
      if (live) {
        if (M.hold > 0) M.hold -= dt;
        if (M.flashOn && !M.locked) {
          M.flashClock -= dt;
          if (M.flashClock <= 0) { M.flashClock = MO.flashEvery; if (M.hold <= 0) { M.hold = MO.flashT; M.back = MO.flashBack; } }
        }
      }
      const want = (M.locked || M.hold > 0) && this.life >= MO.noGreenBelow;
      if (want) M.k = Math.min(1, M.k + dt / MO.upT);
      else M.k = Math.max(0, M.k - dt / M.back);
      // 빨강으로 떨어질 때마다 누리 말풍선 (차례로)
      const g = M.k >= 0.5;
      if (M.wasGreen && !g && live) { const L = HG.text.s4mon.red; this.nuriSay(L[M.redTurn++ % L.length]); }
      M.wasGreen = g;
      if (!live) return;
      // 소리: 빨강 = 급한 삑삑, 생명 20 아래 = 길게, 초록 = 박마다 부드러운 삑 (updateMonitor)
      if (this.life < MO.longBelow) {
        M.longClock -= dt; if (M.longClock <= 0) { M.longClock = MO.longEvery; HG.sfx.play('longBeep'); }
      } else if (!g) {
        M.alarmClock -= dt; if (M.alarmClock <= 0) { M.alarmClock = MO.red.alarmEvery; HG.sfx.play('monAlarm'); }
      }
      // 빨강일 때 환자 경련 (6초마다)
      if (!g) { M.twitchClock += dt; if (M.twitchClock >= MO.twitchEvery) { M.twitchClock = 0; M.twitch = MO.twitchT; } }
      if (M.twitch > 0) M.twitch -= dt;
    }
    // 모니터: 심장 선이 오른쪽으로 흐름 (점을 왼쪽에서 오른쪽으로 써 나감)
    lifeK() { return this.calm ? 1 : clamp(this.life / 100, 0, 1); }
    // 모니터 선: 점을 왼쪽에서 오른쪽으로 써 나감. 초록 = 고른 박, 빨강 = 불규칙(작은 파도 + 가끔 크게 튀고 멈칫)
    updateMonitor(dt) {
      const M = L4.monitor, MO = L4.mon, w = M.w - 12, S = this.mon;
      const green = this.calm || this.monGreen(), flat = this.flat || S.flat > 0;
      this.beatClock += dt; this.beatPhase += dt;
      if (!flat && this.beatClock >= S.nextBeat) {
        this.beatClock = 0; this.beatPhase = 0;
        if (green) { S.nextBeat = 60 / MO.green.bpm; S.amp = 1; if (!this.frozen || this.calm) HG.sfx.play('beep'); }
        else {
          const R = MO.red, big = Math.random() < R.spike;
          S.amp = big ? R.spikeAmp : lerp(R.amp[0], R.amp[1], Math.random());
          S.nextBeat = lerp(R.gap[0], R.gap[1], Math.random()) + (big ? R.pause : 0);
        }
      }
      const ph = this.beatPhase;
      let v = 0;
      if (ph < 0.06) v = -0.25 * (ph / 0.06);
      else if (ph < 0.11) v = -0.25 + 1.25 * ((ph - 0.06) / 0.05);
      else if (ph < 0.17) v = 1 - 1.5 * ((ph - 0.11) / 0.06);
      else if (ph < 0.24) v = -0.5 + 0.5 * ((ph - 0.17) / 0.07);
      v *= flat ? 0 : (S.amp || 1);
      if (!green && !flat) v += 0.07 * Math.sin(this.t * 23) + 0.04 * Math.sin(this.t * 41); // 작은 파도
      this.traceX = (this.traceX + 60 * dt) % w;
      this.trace.push({ x: this.traceX, v });
      this.trace = this.trace.filter((p) => { const ahead = (this.traceX - p.x + w) % w; return ahead < w - 14; });
    }
    // 모니터 색: 빨강 ↔ 초록 (평평한 선 동안은 회색 초록)
    monColor() {
      const K = HG.ui.T.color;
      if (this.mon.flat > 0) return '#8fa89a';
      return mixHex(K.red, K.green, this.calm ? 1 : this.mon.k);
    }
    lifeColor() { return this.monColor(); } // 예전: 생명 50/25로 초록·주황·빨강
    drawMonitor(ctx) {
      const M = L4.monitor, D = HG.ui.draw;
      D.panel(ctx, M.x, M.y, M.w, M.h, { r: 8, rivets: false });
      const x0 = M.x + 6, y0 = M.y + 8, w = M.w - 12, h = M.h - 16;
      ctx.save();
      ctx.beginPath(); ctx.rect(x0, y0, w, h); ctx.fillStyle = '#06140e'; ctx.fill(); ctx.clip();
      ctx.strokeStyle = 'rgba(80,200,140,0.15)'; ctx.lineWidth = 1;
      for (let gx = x0; gx < x0 + w; gx += 10) { ctx.beginPath(); ctx.moveTo(gx, y0); ctx.lineTo(gx, y0 + h); ctx.stroke(); }
      const base = y0 + h * 0.66, sc = h * 0.45; // 예전: 생명이 낮을수록 선이 낮게
      const col = this.monColor();
      // 빛 번짐 대신 굵고 엷은 선을 밑에 한 번 더 (수정 지시서 6: shadowBlur 없음)
      ctx.beginPath(); let prev = null;
      const pts = this.trace.slice().sort((a, b) => a.x - b.x);
      for (const p of pts) {
        const x = x0 + p.x, y = base - p.v * sc;
        if (!prev || p.x < prev.x || p.x - prev.x > 6) ctx.moveTo(x, y); else ctx.lineTo(x, y);
        prev = p;
      }
      ctx.lineJoin = 'round'; ctx.lineCap = 'round';
      ctx.strokeStyle = col; ctx.globalAlpha = 0.25; ctx.lineWidth = 6; ctx.stroke();
      ctx.globalAlpha = 1; ctx.lineWidth = 2; ctx.stroke();
      // 숫자 (생명)
      // 숫자 (실제 생명). 빨강일 때 깜빡임
      if (this.calm || this.monGreen() || Math.floor(this.t / 0.4) % 2 === 0) {
        ctx.font = '900 15px ' + HG.ui.font; ctx.textAlign = 'right'; ctx.textBaseline = 'top'; ctx.fillStyle = col;
        ctx.fillText(String(Math.ceil(this.calm ? 100 : this.life)), x0 + w - 3, y0 + 2);
      }
      ctx.restore();
    }
    drawScene(ctx) {
      HG.scene.drawCover(ctx, HG.img('bg_s4_lifeboat'));
      this.drawMonitor(ctx);
      // 부상자: 4초에 한 번 가슴이 오르내림 (생명이 낮을수록 약하게)
      const P = L4.patient, MO = L4.mon, br = Math.sin(this.t * Math.PI * 2 / P.breathT), gk = this.calm ? 1 : this.mon.k;
      const amp = this.calm ? 0.06 : this.flat ? 0 : lerp(MO.breath.red, MO.breath.green, gk); // 예전: 생명에 따라 0.008~0.045
      // 그리는 순서 (사용자 요청): 누리 → 환자. 누리는 환자 뒤쪽에 무릎 꿇고, 환자가 앞에 보임
      // 예전: 환자 → 누리 (누리 손이 환자 위에 보이게)
      const nimg = this.pose ? 'nuri_pulse' : 'nuri_press', N = L4.nuri;
      HG.scene.drawFig(ctx, nimg, N.x + (N.dx[nimg] || 0), L4.floorY + N.dy, N.h, N.flip);
      if (this.patientA.a > 0) {
        const tw = this.mon.twitch > 0 ? (Math.random() * 2 - 1) * MO.twitchPx : 0, sy = 1 + amp * Math.max(0, br);
        HG.scene.drawFig(ctx, this.patientImg, P.x + tw, L4.floorY + this.patientA.dy, P.h, false, this.patientA.a, sy);
        // 창백함: 푸른 회색 15% (빨강일수록). 물든 그림은 한 번만 만들어 둠
        const pa = MO.pale * (1 - gk) * this.patientA.a;
        if (pa > 0.005) this.drawPale(ctx, this.patientImg, P.x + tw, L4.floorY + this.patientA.dy, P.h, pa, sy);
      }
      this.drawFigs(ctx);
    }
    drawPale(ctx, name, x, footY, h, a, sy) {
      const f = HG.scene.figSize(name, h); if (!f) return;
      const { im, T, H, W } = f, c = L4.mon.pale_rgb;
      this._pale = this._pale || {};
      const key = name + '|' + Math.round(W);
      if (!this._pale[key]) {
        const cv = document.createElement('canvas'); cv.width = Math.ceil(W); cv.height = Math.ceil(H);
        const g = cv.getContext('2d'); g.drawImage(HG.scene.small(im, W), 0, 0, W, H);
        g.globalCompositeOperation = 'source-atop'; g.fillStyle = 'rgb(' + c.join(',') + ')'; g.fillRect(0, 0, W, H);
        this._pale[key] = cv;
      }
      ctx.save(); ctx.globalAlpha = a; ctx.translate(x, footY); if (sy && sy !== 1) ctx.scale(1, sy);
      const cx = -W * (T.l - T.r) / 2;
      ctx.drawImage(this._pale[key], cx - W / 2, -H * (1 - T.b), W, H);
      ctx.restore();
    }
    // 가장자리 차가운 회색 푸른빛 (생명이 낮을수록 진하게)
    drawOver(ctx) {
      if (this.calm) return;
      const k = clamp((70 - this.life) / 70, 0, 1) * (this.frozen && !this.flat ? 0 : 1);
      if (k <= 0) return;
      const g = ctx.createRadialGradient(180, 160, 90, 180, 200, 330);
      g.addColorStop(0, 'rgba(40,56,80,0)'); g.addColorStop(1, 'rgba(40,56,80,' + (0.75 * k).toFixed(2) + ')');
      ctx.fillStyle = g; ctx.fillRect(0, 0, 360, 640);
    }
    drawTop(ctx) { // 제세동기 하얀 번쩍 (판까지 덮음)
      super.drawTop(ctx);
      if (this.white.a > 0) { ctx.fillStyle = 'rgba(255,255,255,' + this.white.a.toFixed(3) + ')'; ctx.fillRect(0, 0, 360, 640); }
    }
    // 상단: 생명(심장 아이콘 + 숫자) + 치료 진행 4칸 (용품 아이콘이 차례로 켜짐)
    drawHud(ctx, t) {
      const D = HG.ui.draw, K = HG.ui.T.color;
      // 지시서 7: 심장 아이콘은 모니터 색을 따라감, 생명 숫자는 실제 값 그대로 주황 (예전: 생명 25 아래 빨강, 그 위 크림)
      const col = this.monColor(), low = this.life <= 25, green = this.calm || this.monGreen();
      const beat = 1 + (green ? 0.08 : 0.15) * Math.pow(Math.max(0, Math.sin(t * Math.PI * 2 * (green ? 1.2 : 1.8))), 6);
      ctx.save(); ctx.translate(24, 22); ctx.scale(beat, beat); D.iconDial(ctx, 0, 0, 32, 'heart', col); ctx.restore();
      D.text(ctx, String(Math.ceil(this.life)), 46, 22, 'number', this.calm ? K.cream : low ? K.red : K.amber, 'left');
      // 치료 4칸
      const x0 = 96, y0 = 7, cw = 44, ch = 30, sup = this.S.supplies;
      for (let i = 0; i < 4; i++) {
        const x = x0 + i * (cw + 2), f = clamp((this.treat - i * 25) / 25, 0, 1), lit = i < this.got;
        D.rr(ctx, x, y0, cw, ch, 6); ctx.fillStyle = K.lampPlate; ctx.fill(); ctx.lineWidth = 1.5; ctx.strokeStyle = K.brassDark; ctx.stroke();
        if (f > 0) { ctx.save(); D.rr(ctx, x + 2, y0 + 2, cw - 4, ch - 4, 5); ctx.clip(); ctx.fillStyle = D.rgba(K.green, 0.55); ctx.fillRect(x + 2, y0 + 2, (cw - 4) * f, ch - 4); ctx.restore(); }
        const im = HG.img(sup[i].img);
        if (im) {
          const s = (ch - 6) / Math.max(im.width, im.height) * (1 + this.cellPop[i] * 0.4);
          const iw = im.width * s, ih = im.height * s, ix = x + cw / 2 - iw / 2, iy = y0 + ch / 2 - ih / 2;
          if (lit) ctx.drawImage(im, ix, iy, iw, ih);
          else { // 아직 못 받은 용품: 흑백 그림을 한 번만 만들어 둠
            ctx.save(); ctx.globalAlpha = 0.35;
            D.sprite(ctx, 'gray|' + sup[i].img + '|' + Math.round(iw) + '|' + Math.round(ih), ix, iy, iw, ih, 0, (g) => { g.filter = 'grayscale(1)'; g.drawImage(im, 0, 0, iw, ih); });
            ctx.restore();
          }
        }
      }
    }
    devText() { return ['생명 ' + this.life.toFixed(1), '치료 ' + this.treat.toFixed(0) + '%', '감소 ' + this.drain().toFixed(2)]; }
    devWin() { this.addTreat(100); }
    devFail() { this.life = 0; }

    // 실패: 삑 소리가 길게 이어지며 화면이 천천히 어두워짐 (1.2초). 사람 모습은 바꾸지 않는다
    async failSequence() {
      this.freeze(); this.flat = true; this.life = 0;
      HG.sfx.play('flatline');
      await this.tw.wait(0.3);
      await this.tw.to(this.dark, { a: 0.7 }, 1.2);
    }

    // ---------- 컷신 ----------
    introSetup() { this.boardDim.a = 0.6; this.patientA.a = 0; }
    introFinish() {
      this.patientA.a = 1; this.patientA.dy = 0;
      if (this.neoul) { this.removeFig(this.neoul); this.neoul = null; }
    }
    async cue(name) {
      const tw = this.tw, N = L4.neoul;
      if (name === 'neoul_enter') {
        // 【너울이 부상자를 부축하고 들어온다(오른쪽에서 가운데로). 부상자가 바닥에 쓰러진다】
        this.neoul = this.addFig({ img: 'neoul_walk_1', frames: ['neoul_walk_1', 'neoul_walk_2'], frameT: 0.3, x: N.from, h: N.h, flip: true });
        await tw.to(this.neoul, { x: N.to }, N.walkT, { ease: 'linear' });
        this.neoul.frames = null; this.neoul.img = 'neoul_stumble';
        this.patientA.dy = -14;
        tw.to(this.patientA, { a: 1 }, 0.15);
        await tw.to(this.patientA, { dy: 0 }, 0.25, { ease: 'inQuad' });
        this.shake(3, 0.2); HG.sfx.play('thud');
        await tw.wait(0.5);
      }
      if (name === 'patient_breathing') {
        // 【부상자 그림이 patient_breathing으로, 모니터가 초록으로 고르게】
        await tw.wait(0.3);
        this.patientImg = 'patient_breathing'; this.calm = true;
        await tw.wait(1.0);
      }
    }
    clearSetup() { this.freeze(); }
    cueSkip(kind) { if (kind === 'start') this.introFinish(); else { this.patientImg = 'patient_breathing'; this.calm = true; } }
  }

  HG.modes.s4 = Stage4;
  HG.modes.L4 = L4;
})();
