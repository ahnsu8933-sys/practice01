// 아이템 컷인 (수정 지시서 7, 3부): 무기·응급 용품·도구를 얻을 때 장면 칸(y 44–292)에만 비스듬한 띠가 들어옴.
// 왼쪽 인물 얼굴(높이 190) · 오른쪽 아이템(높이 110, 130% → 100%, 노란 빛) · 이름(22 heavy) · 크림 말풍선(12 bold).
// 보여 주는 동안 시간·생명·팔은 멈춤(play.holdTime). 화면을 누르면 바로 넘어감. 끝나면 아이템이 인물/버튼으로 날아감.
// 값은 아래 CI 한곳에. 매 프레임 blur(그림자 흐림)는 쓰지 않음.
(function () {
  const HG = (window.HG = window.HG || {});
  const K = () => HG.ui.T.color, D = () => HG.ui.draw;
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const lerp = (a, b, t) => a + (b - a) * t;
  const outCubic = (t) => 1 - Math.pow(1 - t, 3);
  const outBack = (t) => { const c = 1.70158; return 1 + (c + 1) * Math.pow(t - 1, 3) + c * Math.pow(t - 1, 2); };

  const CI = HG.cutinCfg = {
    area: { top: 44, bottom: 292 },        // 장면 칸
    band: { y0: 70, y1: 270, slant: 16, a: 0.92, lineW: 4 }, // 띠: 왼쪽이 slant만큼 낮게 기움 · 유리 92% · 위아래 놋쇠 4px
    inT: 0.2, outT: 0.15,                  // 왼쪽에서 0.2초에 들어옴 / 0.15초에 빠짐
    dur: { big: 1.4, tool: 0.9, rifle: 1.2 }, // 소총은 1.2초 뒤 바로 발사 장면 (지시서 7 수정본)          // 무기·용품 1.4초, 도구 0.9초 (들어오는 시간 포함)
    face: { x: 92, h: 190 },               // 얼굴 가운데 x, 높이 (띠 아래 선에 발이 아니라 어깨가 닿게)
    item: { x: 262, y: 150, h: 110, from: 1.3, popT: 0.25 },
    name: { y: 238, size: 22, stroke: 3 },
    bubble: { x: 150, y: 84, size: 12, maxW: 120 }, // 말풍선 왼쪽 위 (꼬리는 얼굴 쪽)
    fly: { t: 0.35 },
    // 도구를 얻을 때 얼굴: 그 판의 주인공 (1 하람 · 2 가람 · 3 너울 · 4 누리 · 5 한 정비사 · 6 가람)
    toolFace: { 1: 'haram_face_smile', 2: 'garam_face_grin', 3: 'neoul_face_determined', 4: 'nuri_face_focus', 5: 'han_face_focus', 6: 'garam_face_grin' },
    weaponFace: { wrench: 'garam_face_focus', axe: 'garam_face_shout', rifle: 'garam_face_grin' }, // 예전 flare
    // 무기 그림: 가람 무기 자세 그림에서 무기와 손 부분만 잘라 보여 줌 [x, y, 너비, 높이] (원본 픽셀). 새 그림 아님
    weaponCrop: { wrench: [268, 182, 227, 142], axe: [0, 0, 262, 150], rifle: [2, 119, 508, 274] }, // rifle = item_rifle.png의 보이는 부분 (예전 flare: garam_flare [205, 0, 202, 150])
    itemMaxW: 190,                         // 아이템이 이보다 넓으면 높이를 줄여 맞춤
    supplyFace: { tourniquet: 'nuri_face_focus', oxygen: 'nuri_face_worried', defib: 'nuri_face_focus' },
  };

  class CutIn {
    constructor(play) { this.p = play; this.q = []; this.cur = null; this.flies = []; this.holdBefore = false; }
    get active() { return !!this.cur; }
    // spec: { face, img | icon, name, line, kind: 'big'|'tool', to: {x,y} | null, key }
    show(spec) {
      return new Promise((done) => {
        if (spec.key && (this.q.some((s) => s.key === spec.key) || (this.cur && this.cur.key === spec.key))) { done(); return; } // 같은 도구가 줄 서 있으면 하나만
        spec.done = done; this.q.push(spec);
        if (!this.cur) this.next();
      });
    }
    next() {
      const s = this.q.shift(); if (!s) return;
      this.cur = Object.assign({ t: 0, out: 0 }, s);
      this.cur.dur = CI.dur[s.kind] || CI.dur.big;
      this.holdBefore = this.p.holdTime; this.p.holdTime = true;
      HG.sfx.play('swing'); setTimeout(() => HG.sfx.play('chime'), 120); // 휙 + 딩
      HG.haptic.play('make');
    }
    skip() { const c = this.cur; if (c && !c.out) c.out = 1e-6; }
    finish() {
      const c = this.cur; this.cur = null;
      // 2026-12-07 오류 고침: 예전엔 컷인 전 값(holdBefore)으로 되돌렸는데, 소총 발사 장면 중에 도구 컷인이 뜨면 '멈춤'을 기억했다가
      // 발사 장면이 끝난 뒤 다시 '멈춤'으로 되돌려 시간·수리·공격이 영원히 멈췄다 (스테이지 6 수리 72% 정체). 지금 멈출 까닭이 남았는지 직접 본다.
      this.p.holdTime = this.p.holdReason ? this.p.holdReason() : this.holdBefore;
      if (c.to) this.flies.push({ c, k: 0 });
      else c.done();
      if (this.q.length) this.next();
    }
    update(dt) {
      for (const f of this.flies) { f.k += dt / CI.fly.t; if (f.k >= 1 && !f.ended) { f.ended = true; f.c.done(); } }
      this.flies = this.flies.filter((f) => !f.ended);
      const c = this.cur; if (!c) return;
      if (c.out) { c.out += dt / CI.outT; if (c.out >= 1) this.finish(); return; }
      c.t += dt;
      if (c.t >= c.dur) c.out = 1e-6;
    }
    pointer(type) { if (!this.cur) return false; if (type === 'down') this.skip(); return true; }

    drawItem(ctx, c, x, y, h) {
      if (c.img && c.crop) {
        const im = HG.img(c.img); if (!im) return;
        const [sx, sy, sw, sh] = HG.crop(c.img, c.crop); let w = h * sw / sh; // 묶음에서 줄어든 그림도 같은 곳
        if (w > CI.itemMaxW * h / CI.item.h) { w = CI.itemMaxW * h / CI.item.h; h = w * sh / sw; }
        ctx.drawImage(im, sx, sy, sw, sh, x - w / 2, y - h / 2, w, h);
      } else if (c.img) {
        const im = HG.img(c.img); if (!im) return;
        const w = h * im.width / im.height;
        ctx.drawImage(HG.scene.small(im, w), x - w / 2, y - h / 2, w, h);
      } else if (c.icon) D().roundButton(ctx, x, y, h, { icon: c.icon });
    }
    draw(ctx) {
      for (const f of this.flies) { // 띠가 빠진 뒤 아이템이 인물·버튼으로 날아감
        const c = f.c, k = clamp(f.k, 0, 1), e = k * k;
        const x = lerp(CI.item.x, c.to.x, e), y = lerp(CI.item.y, c.to.y, e) - Math.sin(Math.PI * k) * 30;
        ctx.save(); ctx.globalAlpha = 1 - k * 0.4;
        this.drawItem(ctx, c, x, y, CI.item.h * lerp(1, 0.3, e));
        ctx.restore();
      }
      const c = this.cur; if (!c) return;
      const B = CI.band, A = CI.area, k = K(), W = 360;
      const slide = c.out ? -outCubic(clamp(c.out, 0, 1)) * (W + 40) : (1 - outCubic(clamp(c.t / CI.inT, 0, 1))) * -(W + 40);
      ctx.save();
      ctx.beginPath(); ctx.rect(0, A.top, W, A.bottom - A.top); ctx.clip(); // 장면 칸 밖으로는 안 나감
      ctx.translate(slide, 0);
      // 띠 모양 (왼쪽이 낮은 평행사변형)
      const band = () => { ctx.beginPath(); ctx.moveTo(-20, B.y0 + B.slant); ctx.lineTo(W + 20, B.y0 - B.slant); ctx.lineTo(W + 20, B.y1 - B.slant); ctx.lineTo(-20, B.y1 + B.slant); ctx.closePath(); };
      band(); ctx.globalAlpha = B.a; ctx.fillStyle = k.glass; ctx.fill(); ctx.globalAlpha = 1;
      // 뒤에서 퍼지는 빛줄기 (아이템 쪽)
      const ip = clamp((c.t - CI.inT * 0.5) / CI.item.popT, 0, 1);
      ctx.save(); band(); ctx.clip();
      const g = ctx.createRadialGradient(CI.item.x, CI.item.y, 0, CI.item.x, CI.item.y, 110);
      g.addColorStop(0, 'rgba(255,226,120,' + (0.55 * ip) + ')'); g.addColorStop(1, 'rgba(255,226,120,0)');
      ctx.fillStyle = g; ctx.fillRect(CI.item.x - 120, B.y0 - 30, 240, B.y1 - B.y0 + 60);
      // 얼굴 (띠 안에서만 보이게)
      const fim = HG.img(c.face);
      if (fim) {
        const fh = CI.face.h, fw = fh * fim.width / fim.height;
        ctx.drawImage(HG.scene.small(fim, fw), CI.face.x - fw / 2, B.y1 + B.slant - fh + 6, fw, fh);
      }
      ctx.restore();
      // 위아래 놋쇠 줄 4px (바깥 line 1px)
      const edge = (y0) => { ctx.beginPath(); ctx.moveTo(-20, y0 + B.slant); ctx.lineTo(W + 20, y0 - B.slant); };
      for (const y0 of [B.y0, B.y1]) {
        edge(y0); ctx.lineWidth = B.lineW + 2; ctx.strokeStyle = k.line; ctx.stroke();
        edge(y0); ctx.lineWidth = B.lineW; ctx.strokeStyle = k.brass; ctx.stroke();
      }
      // 아이템: 130% → 100% 튀어나옴
      const s = ip <= 0 ? 0 : lerp(CI.item.from, 1, outBack(ip));
      if (s > 0) this.drawItem(ctx, c, CI.item.x, CI.item.y, CI.item.h * s);
      // 이름 (놋쇠 밝은색 + line 3px 테두리)
      if (c.name && ip > 0) {
        ctx.save(); ctx.globalAlpha = ip;
        ctx.font = '900 ' + CI.name.size + 'px ' + HG.ui.font; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.lineJoin = 'round';
        ctx.lineWidth = CI.name.stroke * 2; ctx.strokeStyle = k.line; ctx.strokeText(c.name, CI.item.x, CI.name.y);
        ctx.fillStyle = k.brassLight; ctx.fillText(c.name, CI.item.x, CI.name.y);
        ctx.restore();
      }
      // 말풍선 (얼굴 쪽 꼬리)
      if (c.line && c.t > CI.inT) {
        const b = CI.bubble;
        ctx.save(); ctx.globalAlpha = clamp((c.t - CI.inT) / 0.1, 0, 1);
        ctx.font = '700 ' + b.size + 'px ' + HG.ui.font;
        const words = c.line.split(' '), lines = []; let cur = '';
        for (const w of words) { const t = cur ? cur + ' ' + w : w; if (ctx.measureText(t).width > b.maxW && cur) { lines.push(cur); cur = w; } else cur = t; }
        if (cur) lines.push(cur);
        const lh = b.size + 4, bw = Math.max(...lines.map((l) => ctx.measureText(l).width)) + 18, bh = lines.length * lh + 12;
        D().bubble(ctx, b.x, b.y, bw, bh, b.x - 6, b.y + bh + 10);
        ctx.fillStyle = k.line; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
        lines.forEach((l, i) => ctx.fillText(l, b.x + bw / 2, b.y + 6 + lh * (i + 0.5) + 1));
        ctx.restore();
      }
      ctx.restore();
    }
  }

  HG.CutIn = CutIn;
})();
