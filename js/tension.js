// 공통 긴장 연출 (수정 지시서 7, 3부) — 난이도와 상관없이 보이는 것
//  · 심장 소리: 위험 3단계 이상이면 쿵쿵 + 화면 가장자리가 살짝 어두워졌다 밝아짐 (위험이 클수록 빠르게)
//  · 마지막 10초: 시간이 있는 판(1·2·5)에서 매초 째깍 (숫자 두근거림은 draw.js hudTime/hudBand가 같은 박자로)
//  · 음악 층: 위험 3단계부터 북 소리, 4단계에서 빠르기 +10%
//  · 장면 속 움직임: 팔이 칠 때(흔들림 4px 이상) 천장에서 먼지·작은 파편 + 천장 램프 불빛이 흔들림 (코드로 그림)
//  · 짧은 외침: 위험한 사건 때 인물 위 1.2초 말풍선, 같은 말은 10초 안에 다시 안 나옴
// 성능: 가장자리 어둠·램프 빛은 처음 한 번 만든 그림을 다시 씀 (매 프레임 번짐 없음)
(function () {
  const HG = (window.HG = window.HG || {});
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

  const TN = HG.tensionCfg = {
    heart: { 3: 0.95, 4: 0.65 },            // 위험 단계별 심장 간격 (초)
    edge: { 3: 0.22, 4: 0.32, beat: 0.2, fall: 0.45 }, // 가장자리 어둠 바탕 + 박동 때 더함, 박동이 사그라드는 시간
    lastSec: { at: 10, stages: [1, 2, 5] },
    music: { drumsAt: 3, fastAt: 4, fast: 1.1 },
    hit: { minAmp: 4, dust: 14, swing: 2.2, swingAmp: 0.35, dip: 0.12 }, // 먼지 수, 램프가 흔들리는 시간·크기(라디안), 불빛 어두워짐
    lamp: { x: 180, y: 46, len: 70, r: 120 }, // 천장 매달린 불빛 (장면 칸 위쪽 가운데)
    shout: { t: 1.2, again: 10 },
    // 스테이지 4: 생명으로 위험 단계 (다른 판은 장면의 경보 단계를 그대로)
    s4: [{ below: 20, lv: 4 }, { below: 40, lv: 3 }],
  };

  let edgeCv = null, glowCv = null, redCv = null;
  function redCanvas() { // 붉은 가장자리 (스테이지 1 마지막 10초)
    if (redCv) return redCv;
    redCv = document.createElement('canvas'); redCv.width = 180; redCv.height = 320;
    const c = redCv.getContext('2d'), g = c.createRadialGradient(90, 160, 80, 90, 160, 200);
    g.addColorStop(0, 'rgba(232,40,30,0)'); g.addColorStop(0.5, 'rgba(232,40,30,0.4)'); g.addColorStop(1, 'rgba(232,40,30,1)');
    c.fillStyle = g; c.fillRect(0, 0, 180, 320);
    return redCv;
  }
  function edgeCanvas() { // 가운데는 비고 가장자리로 갈수록 검게
    if (edgeCv) return edgeCv;
    edgeCv = document.createElement('canvas'); edgeCv.width = 180; edgeCv.height = 320; // 반 크기로 만들어 늘려 그림
    const c = edgeCv.getContext('2d'), g = c.createRadialGradient(90, 150, 70, 90, 160, 205);
    g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(0.55, 'rgba(0,0,0,0.35)'); g.addColorStop(1, 'rgba(0,0,0,1)');
    c.fillStyle = g; c.fillRect(0, 0, 180, 320);
    return edgeCv;
  }
  function glowCanvas() { // 따뜻한 램프 불빛 한 덩이
    if (glowCv) return glowCv;
    const r = TN.lamp.r; glowCv = document.createElement('canvas'); glowCv.width = glowCv.height = r * 2;
    const c = glowCv.getContext('2d'), g = c.createRadialGradient(r, r, 0, r, r, r);
    g.addColorStop(0, 'rgba(255,214,140,0.5)'); g.addColorStop(0.4, 'rgba(255,200,120,0.18)'); g.addColorStop(1, 'rgba(255,200,120,0)');
    c.fillStyle = g; c.fillRect(0, 0, r * 2, r * 2);
    return glowCv;
  }

  class Tension {
    constructor(play) {
      this.p = play; this.lv = 0; this.heartClock = 0; this.pulse = 0;
      this.lastSec = null; this.swing = 0; this.swingT = 0; this.dust = [];
      this.shouts = []; this.said = {};
      HG.sfx.music.tension(false, 1); // 새 판은 북 소리 없이 원래 빠르기로
      // 장면이 흔들릴 때(팔이 칠 때) 먼지·램프
      const sc = play.scene;
      if (sc && sc.shake) { const orig = sc.shake.bind(sc); sc.shake = (a, d) => { orig(a, d); if (a >= TN.hit.minAmp) this.hit(a); }; }
    }
    live() { const p = this.p; return p.rules.running && !p.holdTime && !p.paused && !p.rules.ending; }
    danger() {
      const p = this.p, sc = p.scene;
      if (!this.live()) return 0;
      if (p.st.id === 4 && p.mode) { const m = p.mode, L = TN.s4.find((e) => m.life < e.below); return m.frozen ? 0 : L ? L.lv : 0; }
      if (sc.frozen || sc.alarmOn === false) return 0;
      return sc.alarmLevel ? sc.alarmLevel() || 0 : 0;
    }
    hit(a) {
      const H = TN.hit;
      this.swing = (Math.random() < 0.5 ? -1 : 1) * H.swingAmp * Math.min(1.5, a / 6); this.swingT = H.swing;
      for (let i = 0; i < H.dust; i++) {
        const big = i % 5 === 0;
        this.dust.push({ x: 20 + Math.random() * 320, y: 44 + Math.random() * 8, vx: (Math.random() - 0.5) * 20, vy: 20 + Math.random() * 40, size: big ? 3 : 1.5 + Math.random(), life: 0.8 + Math.random() * 0.8, col: big ? '#5a4632' : 'rgba(200,180,150,0.8)' });
      }
    }
    // 짧은 외침: 같은 말은 10초 안에 다시 안 나옴
    shout(text, x, y) {
      const now = this.p.t;
      if (!text || (this.said[text] != null && now - this.said[text] < TN.shout.again)) return false;
      this.said[text] = now;
      this.shouts = this.shouts.filter((s) => Math.abs(s.x - x) > 40); // 같은 자리 말풍선은 바꿔 끼움
      this.shouts.push({ text, x, y, t: TN.shout.t });
      HG.sfx.play('bubble');
      return true;
    }
    update(dt) {
      const p = this.p, live = this.live();
      // 위험 단계
      const lv = this.danger();
      // 판이 따로 음악을 올리는 경우 (스테이지 6 마지막 20%: 박자 ×96/84 + 북)
      const sc = p.scene || p.mode, boost = live && sc && sc.musicBoost ? sc.musicBoost() : null, bk = boost ? 1 : 0;
      if (lv !== this.lv || bk !== this.boostK) {
        if (lv >= 3 && lv !== this.lv && this.heartClock <= 0) this.heartClock = 0.05;
        this.lv = lv; this.boostK = bk;
        const drums = lv >= TN.music.drumsAt || !!(boost && boost.drums);
        const tempo = Math.max(lv >= TN.music.fastAt ? TN.music.fast : 1, boost ? boost.tempo : 1);
        HG.sfx.music.danger(drums || tempo > 1, p.music);
      }
      // 심장
      if (lv >= 3) {
        this.heartClock -= dt;
        if (this.heartClock <= 0) { this.heartClock = TN.heart[lv] || TN.heart[3]; this.pulse = 1; HG.sfx.play('heart'); }
      }
      if (this.pulse > 0) this.pulse = Math.max(0, this.pulse - dt / TN.edge.fall);
      // 마지막 10초 째깍
      const L = TN.lastSec;
      if (live && p.st.timeLimit && L.stages.indexOf(p.st.id) >= 0) {
        const left = p.mode && p.mode.left != null ? p.mode.left : p.rules.time;
        const s = Math.ceil(left);
        if (left > 0 && left <= L.at && this.lastSec != null && s !== this.lastSec) HG.sfx.play('tock');
        this.lastSec = s;
      }
      // 램프·먼지
      if (this.swingT > 0) this.swingT = Math.max(0, this.swingT - dt);
      for (const d of this.dust) { d.x += d.vx * dt; d.y += d.vy * dt; d.vy += 120 * dt; d.life -= dt; }
      this.dust = this.dust.filter((d) => d.life > 0 && d.y < 292);
      for (const s of this.shouts) s.t -= dt;
      this.shouts = this.shouts.filter((s) => s.t > 0);
    }
    // 장면 칸 위에 (판 그리기 전): 램프 불빛 흔들림 + 먼지
    drawScene(ctx) {
      if (this.swingT > 0) {
        const H = TN.hit, Lp = TN.lamp, k = this.swingT / H.swing;
        const ang = this.swing * k * Math.cos((H.swing - this.swingT) * Math.PI * 2 * 1.2);
        const gx = Lp.x + Math.sin(ang) * Lp.len, gy = Lp.y + Math.cos(ang) * Lp.len * 0.6;
        ctx.save(); ctx.beginPath(); ctx.rect(0, 44, 360, 248); ctx.clip();
        ctx.globalAlpha = H.dip * k; ctx.fillStyle = '#000'; ctx.fillRect(0, 44, 360, 248); // 불빛이 흔들리며 방이 살짝 어두워짐
        ctx.globalAlpha = k; ctx.globalCompositeOperation = 'lighter';
        const g = glowCanvas(); ctx.drawImage(g, gx - Lp.r, gy - Lp.r);
        ctx.restore();
      }
      if (this.dust.length) {
        ctx.save();
        for (const d of this.dust) { ctx.globalAlpha = clamp(d.life * 2, 0, 1); ctx.fillStyle = d.col; ctx.fillRect(d.x, d.y, d.size, d.size); }
        ctx.restore();
      }
    }
    // 맨 위 (판·정보 띠 위): 가장자리 어둠 + 외침 말풍선
    drawOver(ctx) {
      const lv = this.lv;
      if (lv >= 3) {
        const a = (TN.edge[lv] || TN.edge[3]) + TN.edge.beat * this.pulse;
        ctx.save(); ctx.globalAlpha = clamp(a, 0, 1); ctx.drawImage(edgeCanvas(), 0, 0, 360, 640); ctx.restore();
      }
      const sc = this.p.scene;
      if (this.live() && sc && sc.redEdgeOn && sc.redEdgeOn()) {
        ctx.save(); ctx.globalAlpha = clamp(sc.redEdgeAlpha(), 0, 1); ctx.drawImage(redCanvas(), 0, 0, 360, 640); ctx.restore();
      }
      for (const s of this.shouts) {
        const a = Math.min(1, s.t * 6, (TN.shout.t - s.t) * 10);
        ctx.save(); ctx.globalAlpha = a; ctx.font = '800 13px ' + HG.ui.font;
        const w = ctx.measureText(s.text).width + 18, h = 24, bx = clamp(s.x - w / 2, 4, 356 - w), by = s.y - h - 8;
        HG.ui.draw.bubble(ctx, bx, by, w, h, s.x, s.y);
        ctx.fillStyle = HG.ui.T.color.line; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
        ctx.fillText(s.text, bx + w / 2, by + h / 2 + 1);
        ctx.restore();
      }
    }
    stop() { HG.sfx.music.tension(false, 1); }
  }

  HG.Tension = Tension;
})();
