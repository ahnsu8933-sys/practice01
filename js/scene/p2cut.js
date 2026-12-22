// 2부 1장 컷신 (작업 지시서2): 판 앞뒤 컷신 8개 + 새벽 편대 출격 뉴스 + 1장 끝 표시.
// 판 앞뒤 컷신은 프롤로그 컷신과 같은 방식 — 배경(화면 전체) + 인물 그림 + 대화창, 누르면 다음 줄. 대사는 script.js HG.cutscenes.p2_*
(function () {
  const HG = (window.HG = window.HG || {});
  const { Tweener } = HG.util;
  const rnd = (a, b) => a + Math.random() * (b - a);

  // ---------- 배치 값 (화면 전체 360×640) ----------
  // 판 배경을 화면 전체로 그릴 때 인물 자리 = 판 화면 자리를 같은 그림 위치로 옮긴 값. 키는 원본 픽셀 × 배율(sc)
  // 어린이집: 인물은 인도 위, 그림 높이의 약 73% (지시서). 다온·선생님 크기는 그림을 보고 정함
  const C2 = {
    fade: 0.4,                                                     // 검은 화면에서 밝아지기·어두워지기 (초)
    daon: { x: 206, foot: 365, sc: 0.2423 },                       // 다온 공사장 (판: x 112, 발 388, 키 92 → 화면 전체 배율 1.127)
    nuri: { x: 165, foot: 309, sc: 0.1981 },                       // 누리 병동 (판: x 226, 발 338, 키 90)
    neoul: { x: 120, foot: 304, sc: 0.1908 },                      // 너울 창고 (판과 같은 배율, 올려 그린 12px만 내림)
    sol: { x: 70, foot: 360, sc: 0.1844 },                         // 솔 놀이터 (70px 내림)
    friends: { x: 262, foot: 360, sc: 0.187 },
    neighbors: { x: 114, foot: 365, sc: 0.1553 },                  // 11판 이웃 — 정함
    huddle: { x: 217, foot: 432, sc: 0.149 },                      // 20판 가운데 층 복도 — 정함
    juniors: { x: 268, foot: 304, sc: 0.125 },                     // 24판 후배들 — 정함
    kinder: { foot: 467, daon: 0.257, teacher: 0.128, door: 236, walkIn: [-60, 146], walkT: 2.2, strapT: 1.2, outT: 2.0 }, // 정함
    run: { from: 150, to: 430, t: 1.1, inFrom: -70, inTo: 116, inT: 0.9 },              // 17판 뒤 달리기 — 정함
    dots: { n: 3, h: 16, y: [70, 120], v: [14, 24] },              // 11판 하늘의 작은 점들 (무인기 16px, 지시서)
  };
  const H = (name) => (HG.p2 && HG.p2.SRC_H[name]) || 400;

  class P2CutDirector {
    constructor(name) {
      this.name = name; this.vn = false; this.round = true; // 대화창 안 둥근 얼굴 (2부)
      this.tw = new Tweener(); this.t = 0;
      this.bg = null; this.bg2 = null; this.mix = { v: 0 }; this.smoke = 0;
      this.figs = []; this.dots = []; this.cover = { a: 1 };
      this.skipNow = null; this.ended = false;
    }
    fig(o) { const f = Object.assign({ a: 1, flip: false, sc: 0.2 }, o); this.figs.push(f); return f; }
    clearFigs() { this.figs = []; }
    walk(f, frames, t) { f.frames = frames; f.ft = t || 0.3; f.fc = 0; f.fi = 0; f.img = frames[0]; }
    still(f, img) { f.frames = null; f.img = img; }
    fadeIn() { return this.tw.to(this.cover, { a: 0 }, C2.fade); }
    fadeOut() { return this.tw.to(this.cover, { a: 1 }, C2.fade); }
    // 연출 중 누르면 그 연출을 끝 모습으로 건너뜀
    wait(s) { return new Promise((done) => { let over = false; const fin = () => { if (!over) { over = true; this.skipNow = null; done(); } }; this.skipNow = fin; this.tw.wait(s).then(fin); }); }
    tap() { if (this.skipNow) this.skipNow(); }
    move(f, props, t, ease) { return this.tw.to(f, props, t, { ease: ease || 'linear' }); }
    // 무리를 어떤 배치 값으로
    at(img, P, o) { return this.fig(Object.assign({ img, x: P.x, foot: P.foot, sc: P.sc }, o)); }

    async cue(name) {
      const K = C2.kinder, fin = (p) => p; // 누르면 바로 끝 모습
      switch (name) {
        // ----- 7판 앞: 어린이집 앞 아침 -----
        case 'k7_in': {
          this.bg = 'kinder_calm';
          this.teacher = this.fig({ img: 'teacher_welcome', x: K.door, foot: K.foot, sc: K.teacher }); // welcome은 왼쪽을 봄
          this.daon = this.fig({ x: K.walkIn[0], foot: K.foot, sc: K.daon });
          this.walk(this.daon, ['daon2_bomi_walk_1', 'daon2_bomi_walk_2'], 0.28);
          this.fadeIn();
          const go = this.move(this.daon, { x: K.walkIn[1] }, K.walkT);
          this.stepSound(K.walkT);
          await Promise.race([go, this.wait(K.walkT)]);
          this.daon.x = K.walkIn[1]; this.still(this.daon, 'daon2_bomi_strap'); // 앉아 가방 끈을 고쳐 줌
          await this.wait(K.strapT);
          return fin();
        }
        case 'k7_hand': // 봄이는 선생님 손을 잡고 손을 흔든다 (오른쪽을 보는 그림이라 뒤집어 왼쪽을 보게)
          this.still(this.teacher, 'teacher_hold_hand'); this.teacher.flip = true; this.teacher.x = K.door - 6;
          this.still(this.daon, 'daon2_idle'); this.daon.x = K.walkIn[1] - 16;
          HG.sfx.play('bubble');
          await this.wait(0.5);
          return fin();
        case 'k7_out': { // 다온은 공구함을 들고 왼쪽으로 걸어 나간다
          this.walk(this.daon, ['daon2_walk_1', 'daon2_walk_2'], 0.3); this.daon.flip = true;
          this.move(this.daon, { x: -70 }, K.outT); this.stepSound(K.outT);
          await this.wait(K.outT - C2.fade);
          await this.fadeOut();
          return fin();
        }
        // ----- 8·9·10판 앞 -----
        case 'c8': // 너울이 벽의 할아버지 모자와 사진을 본다 (벽은 왼쪽이라 뒤집음)
          this.bg = 'bg2_neoul_shop_calm'; this.at('neoul2_idle', C2.neoul, { flip: true });
          await this.fadeIn(); return fin();
        case 'c9': // 누리가 솔과 통화한다
          this.bg = 'bg2_nuri_ward_calm'; this.at('nuri2_phone_smile', C2.nuri);
          await this.fadeIn(); return fin();
        case 'c10': // 솔과 친구들
          this.bg = 'bg2_sol_park_calm'; this.at('sol2_idle', C2.sol); this.at('friends_talk', C2.friends);
          await this.fadeIn(); return fin();
        // ----- 11판 뒤: 이웃이 묻고, 하늘에 작은 점들 -----
        case 'c11':
          this.bg = 'build_daon_4'; this.at('site_neighbors', C2.neighbors); this.at('daon2_idle', C2.daon, { flip: true });
          for (let i = 0; i < C2.dots.n; i++) this.dots.push({ x: 380 + i * 60, y: rnd(C2.dots.y[0], C2.dots.y[1]), v: rnd(C2.dots.v[0], C2.dots.v[1]), ph: rnd(0, 1) });
          await this.fadeIn(); return fin();
        // ----- 17판 뒤: 연기 속을 달려 어린이집으로 -----
        case 'c17_run': {
          const R = C2.run;
          this.bg = 'build_daon_raid'; this.smoke = 0.35;
          const d = this.at('daon2_run', C2.daon);
          HG.sfx.play('rumble'); this.fadeIn();
          this.move(d, { x: R.to }, R.t, 'inQuad'); this.stepSound(R.t, 0.16);
          await this.wait(R.t);
          await this.fadeOut();
          this.clearFigs(); this.bg = 'kinder_raid'; this.smoke = 0;
          this.teacher = this.fig({ img: 'teacher_carry_worried', x: K.door, foot: K.foot, sc: K.teacher, flip: true }); // 문 앞에서 봄이를 안고 기다림
          this.daon = this.fig({ img: 'daon2_run', x: R.inFrom, foot: K.foot, sc: K.daon });
          await this.fadeIn();
          this.move(this.daon, { x: R.inTo }, R.inT, 'outQuad'); this.stepSound(R.inT, 0.16);
          await this.wait(R.inT);
          this.daon.x = R.inTo; this.still(this.daon, 'daon2_shout');
          return fin();
        }
        case 'c17_hand': // 선생님이 봄이를 건네고(handover, 뒤집음), 다온이 봄이를 받아 안는다
          this.still(this.teacher, 'teacher_handover'); this.teacher.x = K.door - 14;
          await this.wait(0.7);
          this.still(this.daon, 'daon2_carry_bomi'); this.daon.x = R2(C2.run.inTo + 10);
          this.still(this.teacher, 'teacher_idle'); this.teacher.flip = false; this.teacher.x = K.door;
          HG.sfx.play('heart');
          await this.wait(0.5);
          return fin();
        // ----- 20판 뒤: 전화가 닿지 않는다 -----
        case 'c20':
          this.bg = 'build_nuri_raid'; this.at('hosp_huddle', C2.huddle); this.at('nuri2_phone_worried', C2.nuri);
          await this.fadeIn();
          HG.sfx.play('beep'); await this.wait(0.6); HG.sfx.play('beep'); await this.wait(0.6);
          return fin();
        // ----- 24판 뒤: 멈추지 않는 엔진 소리 -----
        case 'c24':
          this.bg = 'build_neoul_raid'; this.at('shop_juniors_cheer', C2.juniors); this.at('neoul2_lookup', C2.neoul);
          HG.sfx.engineOn(0.6); this.engine = true;
          await this.fadeIn(); return fin();
        case 'out':
          await this.fadeOut();
          return fin();
      }
    }
    stepSound(t, gap) { const g = gap || 0.3; for (let s = 0; s < t - 0.05; s += g) this.tw.wait(s).then(() => HG.sfx.play('step')); }
    skip() { this.finish(); }
    finish() { if (this.engine) { HG.sfx.engineOff(0.8); this.engine = false; } }

    update(dt) {
      this.t += dt; this.tw.update(dt);
      for (const f of this.figs) if (f.frames) { f.fc += dt; if (f.fc >= f.ft) { f.fc = 0; f.fi = (f.fi + 1) % f.frames.length; f.img = f.frames[f.fi]; } }
      for (const d of this.dots) { d.x -= d.v * dt; d.ph += dt; if (d.x < -20) d.x = 380; }
    }
    draw(ctx) {
      ctx.fillStyle = '#000'; ctx.fillRect(0, 0, 360, 640);
      if (this.bg) HG.scene.drawCover(ctx, HG.img(this.bg));
      if (this.smoke) { ctx.fillStyle = 'rgba(150,104,82,' + this.smoke + ')'; ctx.fillRect(0, 0, 360, 640); }
      for (const d of this.dots) { // 아주 작게 멀리 지나가는 무인기
        const im = HG.img(Math.floor(d.ph / 0.1) % 2 ? 'drone_s_fly_2' : 'drone_s_fly_1'); if (!im) continue;
        const h = C2.dots.h, w = h * im.width / im.height;
        ctx.save(); ctx.globalAlpha = 0.85; ctx.drawImage(HG.scene.small(im, w), d.x - w / 2, d.y - h / 2, w, h); ctx.restore();
      }
      for (const f of this.figs) if (f.img && f.a > 0) HG.scene.drawFig(ctx, f.img, f.x, f.foot, H(f.img) * f.sc, f.flip, f.a);
      if (this.cover.a > 0) { ctx.fillStyle = 'rgba(0,0,0,' + this.cover.a + ')'; ctx.fillRect(0, 0, 360, 640); }
    }
  }
  const R2 = (v) => Math.round(v);

  // ---------- 새벽 편대 출격 뉴스 (26판 뒤) — 미리보기 참고그림/2부1장_뉴스_미리보기.png ----------
  // 1) 뉴스 화면 약 5초 → 2) 네 칸 (칸마다 약 1.5초) → 3) 다온 크게 + 대화창. 누르면 다음 장면, 마지막에 누르면 1장 끝
  const NW = {
    tv: { x: 6, y: 148, w: 348, h: 198, inT: 0.4 },                            // TV 틀 (지시서)
    strip: { y: 362, h: 30, boxW: 66, at: 0.6 },                                 // 속보 칸 + 자막 — 정함
    pilots: { y: 408, w: 80, h: 100, gap: 0.6, first: 1.2, nameY: 524, pop: 1.08, thick: 4 }, // 조종사 칸 80×100, 0.6초 간격 (지시서)
    newsT: 5,
    cells: [[6, 40], [183, 40], [6, 342], [183, 342]], cellW: 171, cellH: 294,  // 네 칸 (지시서)
    order: ['news_neoul', 'news_nuri', 'news_sol', 'news_daon'], cellGap: 1.5, cellIn: 0.4, hold: 1.2,
    growT: 0.8,                                                                    // 다온 칸이 화면 전체로 (지시서)
  };
  class NewsScreen {
    constructor(onDone) {
      this.onDone = onDone; this.tw = new Tweener(); this.t = 0; this.phase = 1; this.pt = 0;
      this.cover = { a: 1 }; this.grow = { k: 0 }; this.typed = 0; this.out = false;
    }
    enter() { HG.ui.clear(); this.tw.to(this.cover, { a: 0 }, 0.5); HG.sfx.play('alarm'); }
    exit() { HG.ui.clear(); }
    toPhase(n) {
      this.phase = n; this.pt = 0;
      if (n === 3) { this.tw.to(this.grow, { k: 1 }, NW.growT, { ease: 'inOutCubic' }).then(() => { this.typing = true; HG.sfx.play('bubble'); }); }
    }
    update(dt) {
      this.t += dt; this.pt += dt; this.tw.update(dt);
      const nT = NW.pilots.first + NW.pilots.gap * 3;
      if (this.phase === 1) {
        for (let i = 0; i < 4; i++) if (this.pt >= NW.pilots.first + NW.pilots.gap * i && (this.lit || 0) <= i) { this.lit = i + 1; HG.sfx.play(i === 3 ? 'chime' : 'tap'); }
        if (this.pt >= Math.max(NW.newsT, nT + 1)) this.toPhase(2);
      } else if (this.phase === 2) {
        for (let i = 0; i < 4; i++) if (this.pt >= NW.cellGap * i && (this.cellsOn || 0) <= i) { this.cellsOn = i + 1; if (i === 2) HG.sfx.play('radio'); }
        if (this.pt >= NW.cellGap * 3 + NW.cellIn + NW.hold) this.toPhase(3);
      } else if (this.typing) {
        const txt = HG.text.p2.news.daon.text;
        this.typed = Math.min(txt.length, this.typed + dt / 0.06);
      }
    }
    // 그림을 칸에 가득 채우고 남는 가장자리는 잘라냄
    fill(ctx, im, x, y, w, h) {
      if (!im) return;
      const k = Math.max(w / im.width, h / im.height), cv = HG.scene.small(im, im.width * k), r = cv.width / im.width;
      const sw = w / k, sh = h / k;
      ctx.drawImage(cv, (im.width - sw) / 2 * r, (im.height - sh) / 2 * r, sw * r, sh * r, x, y, w, h);
    }
    frame(ctx, x, y, w, h, col, lw) {
      const D = HG.ui.draw, K = HG.ui.T.color;
      ctx.save(); D.rr(ctx, x, y, w, h, 8); ctx.lineWidth = (lw || 3) + 2; ctx.strokeStyle = K.line; ctx.stroke();
      ctx.lineWidth = lw || 3; ctx.strokeStyle = col || K.brass; ctx.stroke(); ctx.restore();
    }
    clipR(ctx, x, y, w, h) { ctx.beginPath(); HG.ui.draw.rr(ctx, x, y, w, h, 8); ctx.clip(); }
    draw(ctx) {
      const K = HG.ui.T.color, D = HG.ui.draw, N = HG.text.p2.news;
      ctx.fillStyle = '#0b0d1c'; ctx.fillRect(0, 0, 360, 640);
      if (this.phase === 1) {
        const T = NW.tv, a = Math.min(1, this.pt / T.inT);
        ctx.save(); ctx.globalAlpha = a; ctx.save(); this.clipR(ctx, T.x, T.y, T.w, T.h); this.fill(ctx, HG.img('news_formation'), T.x, T.y, T.w, T.h); ctx.restore();
        this.frame(ctx, T.x, T.y, T.w, T.h); ctx.restore();
        if (this.pt >= NW.strip.at) { // 빨간 속보 칸 + 자막
          const S = NW.strip, k = Math.min(1, (this.pt - S.at) / 0.25);
          ctx.save(); ctx.globalAlpha = k;
          ctx.fillStyle = '#d23a32'; ctx.fillRect(6, S.y, S.boxW, S.h);
          D.text(ctx, N.breaking, 6 + S.boxW / 2, S.y + S.h / 2, 'title', '#ffffff', 'center');
          D.text(ctx, N.headline, 6 + S.boxW + 12, S.y + S.h / 2, 'title', K.cream, 'left');
          ctx.restore();
        }
        const P = NW.pilots, gap = (348 - P.w * 4) / 3;
        N.pilots.forEach((p, i) => {
          if ((this.lit || 0) <= i) return;
          const on = Math.min(1, (this.pt - P.first - P.gap * i) / 0.25), last = i === 3;
          const x = 6 + i * (P.w + gap), cx = x + P.w / 2, cy = P.y + P.h / 2, s = last ? 1 + (P.pop - 1) * Math.min(1, on) : 1;
          ctx.save(); ctx.globalAlpha = on; ctx.translate(cx, cy); ctx.scale(s, s); ctx.translate(-cx, -cy);
          ctx.save(); this.clipR(ctx, x, P.y, P.w, P.h); ctx.fillStyle = K.glass; ctx.fillRect(x, P.y, P.w, P.h); this.fill(ctx, HG.img(p.img), x, P.y, P.w, P.h); ctx.restore();
          this.frame(ctx, x, P.y, P.w, P.h, p.color, last ? P.thick : 2.5);
          ctx.restore();
          ctx.save(); ctx.globalAlpha = on; ctx.font = '800 12px ' + HG.ui.font; ctx.fillStyle = p.color; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
          ctx.fillText(p.name + ' · ' + p.plane, cx, P.nameY); ctx.restore();
        });
      } else {
        const g = this.phase === 3 ? HG.util.ease.inOutCubic ? HG.util.ease.inOutCubic(this.grow.k) : this.grow.k : 0;
        NW.order.forEach((name, i) => {
          if (this.phase === 2 && (this.cellsOn || 0) <= i) return;
          if (this.phase === 3 && i !== 3 && g >= 1) return;
          const [x0, y0] = NW.cells[i], a = this.phase === 2 ? Math.min(1, (this.pt - NW.cellGap * i) / NW.cellIn) : 1 - (i !== 3 ? g : 0);
          let x = x0, y = y0, w = NW.cellW, h = NW.cellH;
          if (i === 3 && this.phase === 3) { x = x0 * (1 - g); y = y0 * (1 - g); w = w + (360 - w) * g; h = h + (640 - h) * g; }
          ctx.save(); ctx.globalAlpha = a;
          ctx.save(); this.clipR(ctx, x, y, w, h); this.fill(ctx, HG.img(name), x, y, w, h); ctx.restore();
          if (!(i === 3 && g >= 1)) this.frame(ctx, x, y, w, h);
          ctx.restore();
          if (this.phase === 2 && a > 0.6) {
            if (i === 0) this.cellBubble(ctx, N.neoulSay, x + 10, y + 16, w - 20, a);
            if (i === 2) this.radioText(ctx, N.solRadio, x + w / 2, y + h - 34, w - 16, a);
          }
        });
        if (this.phase === 3 && this.typing) this.drawDialog(ctx);
      }
      if (this.cover.a > 0) { ctx.fillStyle = 'rgba(0,0,0,' + this.cover.a + ')'; ctx.fillRect(0, 0, 360, 640); }
    }
    cellBubble(ctx, str, x, y, maxW, a) { // 너울 칸 말풍선
      ctx.save(); ctx.globalAlpha = a; ctx.font = '800 12px ' + HG.ui.font;
      const lines = HG.p2.wrap(ctx, str, maxW - 20), w = Math.max(...lines.map((l) => ctx.measureText(l).width)) + 20, h = lines.length * 16 + 12;
      HG.ui.draw.bubble(ctx, x, y, w, h, x + w * 0.6, y + h + 12);
      ctx.fillStyle = HG.ui.T.color.line; ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
      lines.forEach((l, i) => ctx.fillText(l, x + 10, y + 6 + 16 * (i + 0.5) + 1));
      ctx.restore();
    }
    radioText(ctx, str, cx, y, maxW, a) { // 솔 칸 무전 글 (어두운 띠 위 크림 글자)
      ctx.save(); ctx.globalAlpha = a; ctx.font = '800 12px ' + HG.ui.font;
      const lines = HG.p2.wrap(ctx, str, maxW - 12), h = lines.length * 16 + 10;
      ctx.fillStyle = 'rgba(8,10,24,0.7)'; HG.ui.draw.rr(ctx, cx - maxW / 2, y - 4, maxW, h, 6); ctx.fill();
      ctx.fillStyle = HG.ui.T.color.cream; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      lines.forEach((l, i) => ctx.fillText(l, cx, y + 1 + 16 * (i + 0.5)));
      ctx.restore();
    }
    drawDialog(ctx) { // 아래 대화창: 다온 얼굴(5번) + "…나래야."
      const d = HG.ui.cfg.dialog, R = { cx: 44, cy: 78, d: 62, textDx: 70 } /* 컷신 대화창 Dialog.ROUND와 같은 값 */, L = HG.text.p2.news.daon, K = HG.ui.T.color, G = HG.ui.cfg.dialogTag;
      HG.ui.draw.dialogBox(ctx, 0, 1);
      HG.p2.drawFace(ctx, 'daon', 5, d.x + R.cx, d.y + R.cy, R.d, false);
      HG.ui.draw.nameTag(ctx, G.x + R.textDx, G.y, G.h, (HG.characters[L.who] || {}).name || L.who, null, { align: 'left', maxW: G.maxW });
      const str = L.text.slice(0, Math.floor(this.typed));
      ctx.save(); ctx.font = HG.ui.T.fontCss('body'); ctx.fillStyle = K.cream; ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
      ctx.fillText(str, HG.ui.cfg.dialogText.x + R.textDx, HG.ui.cfg.dialogText.firstY); ctx.restore();
      if (this.typed >= L.text.length) HG.ui.draw.nextMark(ctx, d.x + d.w - 22, d.y + d.h - 18, this.t);
    }
    pointer(type) {
      if (type !== 'up' || this.out) return;
      if (this.phase === 1 && this.pt > 0.5) return this.toPhase(2);
      if (this.phase === 2 && this.pt > 0.5) return this.toPhase(3);
      if (this.phase === 3) {
        const L = HG.text.p2.news.daon.text;
        if (!this.typing) return;
        if (this.typed < L.length) { this.typed = L.length; return; }
        this.out = true; HG.sfx.play('tap');
        this.tw.to(this.cover, { a: 1 }, 0.8).then(() => this.onDone()); // 검게 사라짐
      }
    }
  }

  // ---------- 1장 끝 표시 (프롤로그 끝 「3년 후」와 같은 방식: 검은 화면 가운데 글이 0.4초 켜지고 3.2초 뒤 0.8초 사라짐) ----------
  // 수정 지시서 12: 2부에 처음 들어갈 때 장 제목 「2부 1장 · 3년 후의 삶」에도 같은 화면을 씀 (str 주면 그 글, 없으면 1장 끝 글)
  class ChapterEndScreen {
    constructor(onDone, str, holdT) { this.onDone = onDone; this.str = str || null; this.holdT = holdT || HG.tuning.ending.laterHold; // holdT: 5부 2·3장 제목 카드 2초
      this.tw = new Tweener(); this.a = { v: 0 }; this.hold = 0; this.state = 'in'; }
    enter() {
      HG.ui.clear(); HG.sfx.music.want(null, 0.8);
      const E = HG.tuning.ending;
      this.tw.to(this.a, { v: 1 }, E.cross).then(() => { this.state = 'hold'; this.hold = this.holdT; });
    }
    exit() { HG.ui.clear(); }
    update(dt) {
      this.tw.update(dt);
      if (this.state === 'hold') { this.hold -= dt; if (this.hold <= 0) this.leave(); }
    }
    leave() { if (this.state === 'out') return; this.state = 'out'; this.tw.to(this.a, { v: 0 }, HG.tuning.ending.laterOut).then(() => this.onDone()); }
    draw(ctx) {
      ctx.fillStyle = '#000'; ctx.fillRect(0, 0, 360, 640);
      if (this.a.v > 0) { ctx.save(); ctx.globalAlpha = this.a.v; HG.ui.draw.text(ctx, this.str || HG.text.p2.nextChapter, 180, 320, 'title', HG.ui.T.color.cream, 'center'); ctx.restore(); }
    }
    pointer(type) { if (type === 'up' && this.state === 'hold' && this.hold < this.holdT - 0.8) this.hold = 0; }
  }

  HG.directors = Object.assign(HG.directors || {}, { P2CutDirector });
  HG.NewsScreen = NewsScreen;
  HG.ChapterEndScreen = ChapterEndScreen;
  HG.cut2Cfg = C2; HG.newsCfg = NW;
})();
