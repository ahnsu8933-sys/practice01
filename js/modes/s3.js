// 스테이지 3 — 조종실 + 복도 (오태산): 균형(수평계) (작업 지시서 — 스테이지 2~6)
// 위쪽을 둘로 나눈다: 왼쪽 창 = 조종실(태산), 오른쪽 창 = 복도(너울이 구명정 문으로 걸어감).
// 기울기 −100(왼쪽이 내려감) ~ +100. 위쪽 장면 전체가 기울기만큼 돈다(100 = 12도). 퍼즐판은 돌지 않는다.
// 제한 시간은 없고 너울의 걸음이 진행 막대다.
(function () {
  const HG = (window.HG = window.HG || {});
  const { lerp, clamp } = HG.mathx;

  // 배치 값 — 수정 지시서 7(4부): 위쪽 장면 전체를 기울어지는 복도로. 기장은 왼쪽 위 작은 둥근 창.
  // (예전: 왼쪽 창 조종실 176px + 오른쪽 창 복도 176px, 기장 키 200)
  const L3 = {
    sceneH: 292,
    bgOver: 1.15,                          // 복도 배경 115% (돌아갈 때 빈 구석이 안 보이게)
    pivot: { x: 180, y: 170 },             // 장면을 돌리는 중심
    floorY: 268,                           // 복도 바닥 (발끝, 115% 배경에서 잰 값)
    neoul: { from: 330, to: 60, h: 120, braceH: 112, braceDy: 18, frameT: 0.3 }, // braceDy: 버팀 그림을 18px 아래로 → 놋쇠 손잡이(그림 위에서 29%)가 벽 난간 높이(약 y 206)에 옴 (이전 0) // 너울과 부상자: x 330 → 구명정 문 x 60
    crowd: { gap: 60, maxX: 345, h: 90, /* 2026-12-06 사용자 요청: 엎드린 승객 모든 스테이지 90 (예전 110) */ holdPush: 2, slideV: 10, slideMax: 46, back: 12, fallT: 0.8, fallFrame: 0.12, shrink: 0.9 },
    // 승객 무리: 너울 뒤(오른쪽) gap만큼. 그림 높이 비율(같은 배율): huddle 657 · hold 663 · slide 395 · fall 371/266
    crowdPx: { crowd_huddle: 657, crowd_tilt_hold: 663, crowd_tilt_slide: 395, crowd_tilt_fall_1: 371, crowd_tilt_fall_2: 266 },
    bags: [{ img: 'props_suitcase_brown', x: 150, h: 24 }, { img: 'props_bag_duffel', x: 226, h: 20 }, { img: 'props_case_blue', x: 300, h: 23 }],
    bagV: { slow: 8, fast: 46, wallL: 14, wallR: 346 }, // 30~60: 천천히, 60 이상: 빠르게 → 벽에 부딪힘
    lamps: [{ x: 52, y: 30 }, { x: 168, y: 30 }, { x: 285, y: 30 }], // 천장 램프 매단 곳 (배경 그림 속 램프)
    lampBox: { w: 44, h: 46 },             // 배경에서 잘라 흔드는 램프 크기
    win: { x: 50, y: 92, d: 76, rim: 5, tagY: 134 }, // 기장 둥근 창 (돌지 않음)
    jokeAt: { x: 168, y: 120 },            // 기장 농담·예고 말풍선 (창 오른쪽, 말풍선은 이 점 위)
    arrow: { L: 24, R: 336, y: 150 },      // 기울 쪽 빨간 아래 화살표
    ceilY: 82,                             // 천장 선 (115% 배경의 놋쇠 들보 아래)
    straps: [167 / 900, 323 / 900, 490 / 900, 652 / 900, 815 / 900], // crowd_tilt_hold 속 손잡이 끈 x (그림 너비 비율)
  };

  class Stage3 extends HG.BaseMode {
    constructor(play) {
      super(play);
      this.floorY = L3.floorY;
      this.tilt = 0; this.walk = 0; this.slips = 0;
      this.slamClock = this.S.firstSlam + this.S.slamWarn; this.warnSide = null; this.warnT = 0; this.slamNo = 0;
      this.jokeClock = this.S.jokeEvery; this.jokeNo = 0;
      this.slipFlash = new Array(this.S.slips).fill(0);
      this.others = { dx: 0 };            // (예전 문 앞 승객 무리) 실패 때 쏠림에도 씀
      this.crowd = { dx: 0, scale: 1, fall: null }; // 지시서 7: 승객 무리 밀림 · 크기(미끄러질 때마다 90%) · 넘어져 나가는 한 사람
      this.bags = L3.bags.map((b) => ({ img: b.img, x: b.x, h: b.h, hit: 0 }));
      this.creakClock = 0; this.face = 'taesan_face_strain'; this.armSweep = { k: -1 };
      this.rightDark = { a: 0 };
      this.alarmOn = true;
      this.taught = false;
      this.hat = false;
    }
    // ---------- 판 신호: 왼쪽 3열은 왼쪽을, 오른쪽 3열은 오른쪽을 올린다 ----------
    onBoard(name, d) {
      if (this.frozen || !this.play.rules.running) return;
      if (name === 'clear') {
        if (d.c <= 2) this.tilt += this.S.colPow;
        else if (d.c >= 4) this.tilt -= this.S.colPow;
      }
    }
    // 힌트: 기울기를 줄이는 쪽 열의 수를 먼저
    hintPref(cells) {
      const L = cells.filter(([, c]) => c <= 2).length, R = cells.filter(([, c]) => c >= 4).length;
      if (this.tilt < -8) return L > R;
      if (this.tilt > 8) return R > L;
      return false;
    }
    judge() {
      if (this.walk >= 100) return 'win';
      if (this.slips >= this.S.slips) return 'fail';
      return null;
    }
    // 수정 지시서 7: 너울이 ramp.walkAbove% 넘게 걸었으면 내리치기가 잦고 세짐
    rampOn() { const R = this.S.ramp; return !!R && this.walk > R.walkAbove; }
    alarmLevel() { const a = Math.abs(this.tilt); return a < 30 ? 1 : a < 60 ? 2 : 3; }

    // ---------- 매 프레임 ----------
    step(dt, live) {
      const S = this.S;
      for (let i = 0; i < this.slipFlash.length; i++) if (this.slipFlash[i] > 0) this.slipFlash[i] = Math.max(0, this.slipFlash[i] - dt * 3);
      if (!live) return;
      // 저절로 기울기
      if (this.tilt) this.tilt += Math.sign(this.tilt) * S.drift * dt;
      // 팔의 내리치기: 2초 전 예고 (창밖 팔 그림자 + 판 가장자리 빨강)
      this.slamClock -= dt;
      if (!this.warnSide && this.slamClock <= S.slamWarn) {
        this.warnSide = Math.random() < 0.5 ? 'L' : 'R'; this.warnT = 0;
        this.bd.edgeWarn = this.warnSide;
        HG.sfx.play('alarm'); HG.sfx.play('drag'); // 선체가 끌리는 낮은 소리 (지시서 7)
        this.say(HG.text.s3warn, L3.jokeAt.x, L3.jokeAt.y, this.S.slamWarn, { maxW: 150 }); // 기장 창에서 「꽉 잡아요! 기울어집니다!」
        if (this.play.opt.tutorial && !this.taught) { // 첫 내리치기 때 말풍선 한 번
          this.taught = true;
          const B = HG.layout.board, cs = B.cell;
          const x = this.warnSide === 'L' ? B.x : B.x + cs * 4;
          this.play.tip(HG.text.tips[3], { x, y: B.y, w: cs * 3, h: cs * 7 });
        }
      }
      if (this.warnSide) this.warnT += dt;
      if (this.slamClock <= 0) {
        const side = this.warnSide || 'L';
        const pw = S.slamPow * (this.rampOn() ? S.ramp.powMul : 1);
        this.tilt += side === 'L' ? -pw : pw;
        this.shake(5, 0.35); HG.sfx.play('boom'); HG.haptic.play('wallPhase');
        this.burst(side === 'L' ? 20 : 340, 60, 6, 'dust', { vx: 0 });
        this.armSweep.k = 0; this.tw.to(this.armSweep, { k: 1 }, 0.4, { ease: 'inOutQuad' }).then(() => { this.armSweep.k = -1; }); // 창밖으로 팔 그림자가 스침
        this.warnSide = null; this.bd.edgeWarn = null; this.slamNo++;
        this.slamClock = this.rampOn() ? S.ramp.every : S.slamEvery;
      }
      // 미끄러짐
      if (Math.abs(this.tilt) >= S.slipAt) {
        const sg = Math.sign(this.tilt);
        this.slipFlash[this.slips] = 1; this.slips++;
        this.tilt = sg * S.slipBack;
        this.shake(6, 0.4); HG.sfx.play('thud'); HG.haptic.play('fail');
        if (this.play.tension) this.play.tension.shout(HG.text.shout[3], this.neoulX(), L3.floorY - L3.neoul.h - 2); // 짧은 외침 (지시서 7)
        // 지시서 7: 한 사람이 넘어져 기운 쪽 화면 밖으로 미끄러져 나감(0.8초) + 비명, 무리는 90% 크기로
        const C = L3.crowd, cx = this.crowdX();
        this.crowd.fall = { x: cx, to: sg > 0 ? 420 : -60, k: 0, flip: sg < 0 };
        this.tw.to(this.crowd.fall, { k: 1 }, C.fallT, { ease: 'inQuad' }).then(() => { this.crowd.fall = null; });
        this.crowd.scale = Math.pow(C.shrink, this.slips);
        this.say(HG.text.s3scream, cx, L3.floorY - C.h * this.crowd.scale - 4, 1.2, { maxW: 120 });
      }
      this.tilt = clamp(this.tilt, -100, 100);
      this.stepTiltLook(dt);
      // 너울의 걸음
      const a = Math.abs(this.tilt), W = S.walk.find((w) => a < w.below);
      if (W) this.walk = Math.min(100, this.walk + W.v * dt);
      else this.walk = Math.max(0, this.walk - S.slide * dt);
      // 태산 농담 (20초마다, 2.5초)
      this.jokeClock -= dt;
      if (this.jokeClock <= 0) {
        this.jokeClock = S.jokeEvery;
        const J = HG.text.jokes3;
        if (!this.warnSide) this.say(J[this.jokeNo++ % J.length], L3.jokeAt.x, L3.jokeAt.y, S.jokeT, { maxW: 150, joke: true }); // 지시서 7: 둥근 창 옆 (예전: 왼쪽 창 안)
      }
    }
    // 기울기 단계별 승객·짐·소리 (지시서 7): 30 미만 조용 · 30~60 버팀(2px 밀림, 가방 천천히, 끼익) · 60 이상 미끄러짐(초당 10px, 가방 빠르게, 계속 작게 흔들림)
    stepTiltLook(dt) {
      const a = Math.abs(this.tilt), sg = Math.sign(this.tilt), C = L3.crowd, V = L3.bagV;
      if (a >= 60) this.crowd.dx = clamp(this.crowd.dx + sg * C.slideV * dt, -C.slideMax, C.slideMax);
      else if (a >= 30) { const want = sg * C.holdPush; this.crowd.dx += clamp(want - this.crowd.dx, -C.back * dt, C.back * dt); }
      else this.crowd.dx += clamp(-this.crowd.dx, -C.back * dt, C.back * dt);
      const v = a >= 60 ? V.fast : a >= 30 ? V.slow : 0;
      for (const b of this.bags) {
        if (b.hit > 0) b.hit -= dt;
        if (!v) continue;
        b.x += sg * v * dt;
        if (b.x < V.wallL || b.x > V.wallR) { b.x = clamp(b.x, V.wallL, V.wallR); if (a >= 60 && b.hit <= 0) { b.hit = 0.5; HG.sfx.play('land'); } }
      }
      if (a >= 30 && a < 60) { this.creakClock -= dt; if (this.creakClock <= 0) { this.creakClock = 2.6; HG.sfx.play('creak'); } }
      if (a >= 60 && this.shakeT <= 0) this.shake(1.2, 0.25); // 계속 작게 흔들림
    }
    neoulX() { return lerp(L3.neoul.from, L3.neoul.to, this.walk / 100); }
    crowdX() { return Math.min(L3.crowd.maxX, this.neoulX() + L3.crowd.gap) + this.crowd.dx; } // 처음엔 화면 안(최대 x 345)에 보이게
    // 너울과 부상자: 30 미만 걸음, 30 이상 부상자를 붙잡고 버팀 (예전: 60 넘으면 neoul_stumble)
    neoulImg() {
      if (Math.abs(this.tilt) >= 30) return 'neoul_tilt_brace';
      const moving = this.running;
      return moving && Math.floor(this.t / L3.neoul.frameT) % 2 ? 'neoul_walk_2' : 'neoul_walk_1';
    }
    crowdImg() { const a = Math.abs(this.tilt); return a >= 60 ? 'crowd_tilt_slide' : a >= 30 ? 'crowd_tilt_hold' : 'crowd_huddle'; }

    // ---------- 그리기 ----------
    // 그림 높이: 같은 배율 (승객 무리 그림 663px = 키 110)
    crowdH(img) { return L3.crowd.h * this.crowd.scale * (L3.crowdPx[img] || 663) / 663; }
    drawCorridorBg(ctx) {
      const im = HG.img('bg_s3_corridor_side'); if (!im) return;
      const k = Math.max(360 / im.width, 640 / im.height) * L3.bgOver, w = im.width * k, h = im.height * k;
      ctx.drawImage(HG.scene.small(im, w), (360 - w) / 2, (640 - h) / 2, w, h);
      return { im, k, ox: (360 - w) / 2, oy: (640 - h) / 2 };
    }
    // 천장 램프: 배경 속 램프를 잘라 매단 곳을 중심으로 흔듦. 장면이 기운 반대로(아래를 향하게), 끝에서 더 크게 + 맞으면 흔들림
    drawLamps(ctx, bg, deg) {
      if (!bg) return;
      const B = L3.lampBox, a = Math.abs(this.tilt) / 100;
      const sw = (-deg * (1 + 0.6 * a) + Math.sin(this.t * 2.4) * (2 + 6 * a)) * Math.PI / 180;
      for (const Lp of L3.lamps) {
        const sx = (Lp.x - B.w / 2 - bg.ox) / bg.k, sy = (Lp.y - bg.oy) / bg.k;
        ctx.save(); ctx.translate(Lp.x, Lp.y); ctx.rotate(sw);
        ctx.drawImage(bg.im, sx, sy, B.w / bg.k, B.h / bg.k, -B.w / 2, 0, B.w, B.h);
        ctx.restore();
      }
    }
    drawScene(ctx) {
      // 아래(퍼즐판 쪽)는 복도 배경을 돌리지 않고 깐다
      HG.scene.drawCover(ctx, HG.img('bg_s3_corridor_side'));
      ctx.save();
      ctx.beginPath(); ctx.rect(0, 0, 360, L3.sceneH); ctx.clip();
      ctx.fillStyle = '#0b0d1c'; ctx.fillRect(0, 0, 360, L3.sceneH);
      const P = L3.pivot, deg = this.tilt / 100 * this.S.maxDeg, flipT = this.tilt < 0; // 그림은 오른쪽으로 기우는 모습 → 왼쪽으로 기울면 뒤집음
      ctx.translate(P.x, P.y); ctx.rotate(deg * Math.PI / 180); ctx.translate(-P.x, -P.y);
      const bg = this.drawCorridorBg(ctx);
      this.drawLamps(ctx, bg, deg);
      // 짐 (바닥, 기운 쪽으로 미끄러짐)
      for (const b of this.bags) {
        const im = HG.img(b.img); if (!im) continue;
        const w = b.h * im.width / im.height, j = b.hit > 0 ? Math.sin(b.hit * 40) * 1.5 : 0;
        ctx.drawImage(HG.scene.small(im, w), b.x - w / 2 + j, L3.floorY - b.h + 1, w, b.h);
      }
      // 승객 무리 (너울 뒤를 따라감)
      if (this.othersOn !== false) {
        const ci = this.crowdImg(), flip = ci === 'crowd_huddle' ? true : flipT, cx = this.crowdX() + this.others.dx;
        if (ci === 'crowd_tilt_hold') this.drawStraps(ctx, cx, flip);
        HG.scene.drawFig(ctx, ci, cx, L3.floorY, this.crowdH(ci), flip);
        if (ci === 'crowd_tilt_slide') { // 발밑 선 효과
          ctx.save(); ctx.strokeStyle = 'rgba(255,240,210,0.7)'; ctx.lineWidth = 1.5; const sgn = flipT ? 1 : -1, x0 = this.crowdX() + sgn * 40;
          for (let i = 0; i < 3; i++) { const y = L3.floorY - 3 - i * 5, o = (this.t * 60 + i * 9) % 18; ctx.beginPath(); ctx.moveTo(x0 + sgn * o, y); ctx.lineTo(x0 + sgn * (o + 14), y); ctx.stroke(); }
          ctx.restore();
        }
      }
      // 넘어져 미끄러져 나가는 한 사람
      const F = this.crowd.fall;
      if (F) { const img = Math.floor(F.k * L3.crowd.fallT / L3.crowd.fallFrame) % 2 ? 'crowd_tilt_fall_2' : 'crowd_tilt_fall_1'; HG.scene.drawFig(ctx, img, lerp(F.x, F.to, F.k), L3.floorY, this.crowdH(img) / this.crowd.scale, F.flip); }
      // 너울과 부상자 (걸음은 왼쪽을 봄, 버팀 그림은 기운 방향을 따름)
      if (!this.neoulGone) {
        const ni = this.neoulImg(), brace = ni === 'neoul_tilt_brace', j = Math.abs(this.tilt) >= 60 ? Math.sin(this.t * 30) : 0;
        HG.scene.drawFig(ctx, ni, this.neoulX() + j, L3.floorY + (brace ? L3.neoul.braceDy : 0), brace ? L3.neoul.braceH : L3.neoul.h, brace ? flipT : true);
      }
      this.drawFigs(ctx);
      if (this.rightDark.a > 0) { ctx.fillStyle = 'rgba(5,6,14,' + this.rightDark.a + ')'; ctx.fillRect(-60, -60, 480, 420); }
      ctx.restore();
      this.drawArrow(ctx);
      this.drawWindow(ctx);
      this.drawWarnFrame(ctx);
    }
    // 손잡이 끈: 사람 키 110에 맞추면 그림 속 끈이 천장까지 안 닿아서, 끈 위끝에서 천장 선(y 82)까지 같은 색 끈을 이어 그림
    drawStraps(ctx, cx, flip) {
      const f = HG.scene.figSize('crowd_tilt_hold', this.crowdH('crowd_tilt_hold')); if (!f) return;
      const top = L3.floorY - f.H + f.H * 5 / 663, w = Math.max(1.5, f.W * 14 / 900);
      ctx.save(); ctx.lineCap = 'butt';
      for (const fx of L3.straps) {
        const x = cx - f.W / 2 + f.W * (flip ? 1 - fx : fx);
        ctx.beginPath(); ctx.moveTo(x, L3.ceilY); ctx.lineTo(x, top + 1);
        ctx.strokeStyle = 'rgba(42,26,16,0.8)'; ctx.lineWidth = w + 1.2; ctx.stroke();
        ctx.strokeStyle = '#97602a'; ctx.lineWidth = w; ctx.stroke();
      }
      ctx.restore();
    }
    // 기울 쪽 장면 가장자리에 빨간 아래 화살표 (예고 2초)
    drawArrow(ctx) {
      if (!this.warnSide) return;
      const A = L3.arrow, x = this.warnSide === 'L' ? A.L : A.R, y = A.y + Math.sin(this.t * 10) * 4;
      if (Math.floor(this.t / 0.2) % 2) return;
      ctx.save(); ctx.fillStyle = '#e8453a'; ctx.strokeStyle = HG.ui.T.color.line; ctx.lineWidth = 2; ctx.lineJoin = 'round';
      ctx.beginPath(); ctx.moveTo(x - 6, y - 18); ctx.lineTo(x + 6, y - 18); ctx.lineTo(x + 6, y); ctx.lineTo(x + 13, y); ctx.lineTo(x, y + 14); ctx.lineTo(x - 13, y); ctx.lineTo(x - 6, y); ctx.closePath();
      ctx.stroke(); ctx.fill(); ctx.restore();
    }
    // 기장 둥근 창 (돌지 않음): 얼굴 + 놋쇠 테두리 + 리벳 4개 + 아래 이름표. 예고 땐 걱정 얼굴, 농담 땐 웃는 얼굴
    drawWindow(ctx) {
      const W = L3.win, K = HG.ui.T.color, D = HG.ui.draw, r = W.d / 2;
      const face = this.warnSide ? 'taesan_face_worried' : (this.talk && this.talk.t > 0 && this.talk.o.joke) ? 'taesan_face_laugh' : 'taesan_face_strain';
      ctx.save(); ctx.beginPath(); ctx.arc(W.x, W.y, r, 0, Math.PI * 2); ctx.fillStyle = '#1a1830'; ctx.fill(); ctx.clip();
      const im = HG.img(face);
      if (im) { const s = W.d * 1.15 / Math.min(im.width, im.height), w = im.width * s, h = im.height * s; ctx.drawImage(HG.scene.small(im, w), W.x - w / 2, W.y - r * 0.95, w, h); }
      if (this.armSweep.k >= 0) { // 내리치는 순간 창밖으로 팔 그림자가 스침
        const k = this.armSweep.k; ctx.globalAlpha = 0.75; ctx.fillStyle = '#0c0910';
        ctx.translate(lerp(W.x + r + 30, W.x - r - 30, k), W.y - 6); ctx.rotate(-0.35);
        ctx.beginPath(); ctx.ellipse(0, 0, 46, 12, 0, 0, Math.PI * 2); ctx.fill();
        ctx.beginPath(); ctx.ellipse(-40, 4, 16, 18, 0, 0, Math.PI * 2); ctx.fill();
      }
      ctx.restore();
      ctx.save(); ctx.beginPath(); ctx.arc(W.x, W.y, r, 0, Math.PI * 2);
      ctx.lineWidth = W.rim + 3; ctx.strokeStyle = K.line; ctx.stroke();
      ctx.lineWidth = W.rim; ctx.strokeStyle = K.brass; ctx.stroke();
      ctx.beginPath(); ctx.arc(W.x, W.y, r - W.rim / 2 + 0.5, 0, Math.PI * 2); ctx.lineWidth = 1; ctx.strokeStyle = D.rgba(K.brassLight, 0.8); ctx.stroke();
      ctx.restore();
      for (let i = 0; i < 4; i++) { const a = Math.PI / 4 + i * Math.PI / 2; D.rivet(ctx, W.x + Math.cos(a) * r, W.y + Math.sin(a) * r, 3.5); }
      const tag = HG.text.s3window, tw = 58;
      D.nameTag(ctx, W.x - tw / 2, W.tagY, 20, tag, null, { maxW: 90 });
    }
    // 장면 바깥 틀 (돌지 않음) — 아래 놋쇠 줄
    drawWarnFrame(ctx) {
      const K = HG.ui.T.color;
      ctx.fillStyle = K.brass; ctx.fillRect(0, L3.sceneH - 3, 360, 4);
      ctx.fillStyle = K.line; ctx.fillRect(0, L3.sceneH + 1, 360, 1.5);
    }
    // 상단: 수평계(기포) + 램프 3개(미끄러진 수) + 너울 진행 막대
    drawHud(ctx, t) {
      const D = HG.ui.draw, K = HG.ui.T.color;
      D.levelTube(ctx, 62, 22, 108, 18, this.tilt / 100, t);
      D.lamps(ctx, 124, 9, 54, 26, this.S.slips, this.S.slips - this.slips, this.slipFlash);
      D.iconDial(ctx, 196, 22, 28, null, null, { img: 'neoul_face_determined' });
      D.bar(ctx, 212, 12, 66, 20, this.walk / 100, K.green, null);
    }
    devText() { return ['기울기 ' + this.tilt.toFixed(0), '너울 ' + this.walk.toFixed(0) + '%', '미끄러짐 ' + this.slips]; }
    devWin() { this.walk = 100; }
    devFail() { this.slips = this.S.slips; }

    // 실패: 세 번째 미끄러짐에서 오른쪽 창의 사람들이 한쪽으로 쏠리는 순간 어두워짐
    async failSequence() {
      this.freeze();
      const sg = Math.sign(this.tilt) || 1;
      this.tw.to(this.crowd, { dx: sg * 40 }, 0.3, { ease: 'inQuad' });
      await this.tw.wait(0.25);
      await this.tw.to(this.dark, { a: 0.7 }, 0.8);
    }

    // ---------- 컷신 ----------
    introSetup() { this.boardDim.a = 0.6; this.walk = 0; this.tilt = 0; }
    introFinish() {}
    async cue(name) {
      if (name === 'hat') {
        // 【태산이 자기 모자를 너울에게 씌운다(화면 하얗게 0.2초 + 모자 소리)】
        HG.sfx.play('hat');
        this.flashWhite.a = 1; await this.tw.to(this.flashWhite, { a: 0 }, 0.2);
        this.hat = true;
        await this.tw.wait(0.3);
      }
      if (name === 'corridor_dark') {
        // 【너울이 구명정 문에 닿는다. 오른쪽 창이 어두워지고 왼쪽 태산만 남는다】
        await this.tw.wait(0.3);
        await this.tw.to(this.rightDark, { a: 0.85 }, 0.8);
        await this.tw.wait(0.2);
      }
    }
    clearSetup() { this.freeze(); this.walk = 100; this.tilt = this.tilt * 0.3; }
    cueSkip(kind) { if (kind === 'start') this.flashWhite.a = 0; else this.rightDark.a = 0.85; }
  }

  HG.modes.s3 = Stage3;
  HG.modes.L3 = L3;
})();
