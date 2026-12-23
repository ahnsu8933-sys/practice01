// 스테이지 2~6 공통 틀 (작업 지시서 — 스테이지 2~6). 모드 하나 = 장면 + 규칙 + 상단 정보.
// PlayScreen이 부르는 것: setTime, update(dt, active), drawBack, drawFront(ctx, mid), drawHud, drawTop,
//   onBoard(이름, 자료), judge() → 'win'|'fail'|null, hintPref(칸, 색), freeze, failSequence, cue(이름)(컷신 연출), devWin/devFail.
// 수치는 js/stages.js의 각 스테이지 값, 장면 배치는 각 모드 파일 맨 위 배치 값.
(function () {
  const HG = (window.HG = window.HG || {});
  const { Tweener, ease, pick } = HG.util;
  const lerp = (a, b, k) => a + (b - a) * k;
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

  // 무기 (스테이지 2·6): 맨주먹 → 렌치 → 소방 도끼 → 소총 (지시서 7 수정본: 신호탄 발사기 → 소총, 효과 크기는 같음)
  const WEAPONS = [
    { key: 'fist', img: 'garam_fist', icon: 'fist', mult: 1.0 },
    { key: 'wrench', img: 'garam_wrench', icon: 'wrench', mult: 1.2 },
    { key: 'axe', img: 'garam_axe', icon: 'axe', mult: 1.5 },
    { key: 'rifle', img: 'garam_rifle_aim', icon: 'rifle', mult: 2.0, item: 'item_rifle', shoot: true }, // 예전: { key: 'flare', img: 'garam_flare', icon: 'flare', mult: 2.0 }
  ];

  class BaseMode {
    constructor(play) {
      this.play = play; this.st = play.st; this.bd = play.board;
      this.tw = new Tweener();
      this.t = 0; this.left = this.st.timeLimit || 0;
      this.shakeAmp = 0; this.shakeDur = 1; this.shakeT = 0; this.sx = 0; this.sy = 0;
      this.parts = [];
      this.boardDim = { a: 0 }; this.flashWhite = { a: 0 }; this.dark = { a: 0 };
      this.frozen = false; this.alarmOn = false; this.sirenClock = 0;
      this.jobs = [];            // 판을 바꾸는 공격 (판이 멈췄을 때 하나씩)
      this.pops = [];            // 화면 가운데 떴다 날아가는 그림 (무기·응급 용품)
      this.figs = [];            // 컷신에서 더 올리는 인물 {img, frames, frameT, x, footY, h, flip, a}
      this.ending = null;        // 'win' | 'fail' (판정 뒤)
      this.lamps = [];           // (스테이지 1과 같은 이름 — ?dev 즉시 성공이 씀)
    }
    get S() { return this.st.S; }               // 스테이지 수치 (stages.js)
    get running() { return this.play.rules.running && !this.play.holdTime && !this.frozen; }

    // ---------- 시간 ----------
    setTime(left) { this.left = left; }
    elapsed() { return this.play.rules.elapsed; }

    // ---------- 연출 도우미 ----------
    shake(amp, dur) {
      if (!HG.settings.get('shake')) return; // 수정 45
      if (this.shakeT > 0 && amp < this.shakeAmp * (this.shakeT / this.shakeDur)) return;
      this.shakeAmp = amp; this.shakeDur = dur; this.shakeT = dur;
    }
    burst(x, y, n, kind, o) {
      o = o || {};
      for (let i = 0; i < n; i++) {
        const chunk = kind === 'chunk', spark = kind === 'spark', smoke = kind === 'smoke', steam = kind === 'steam';
        this.parts.push({
          x: x + (Math.random() * 2 - 1) * (o.rx || 6), y: y + (Math.random() * 2 - 1) * (o.ry || (chunk ? 30 : 12)),
          vx: spark ? (Math.random() * 2 - 1) * 120 : smoke || steam ? (Math.random() * 2 - 1) * 14 + (o.vx || 0) : (o.vx != null ? o.vx : -20 - Math.random() * 60) * (0.6 + Math.random() * 0.8),
          vy: spark ? -40 - Math.random() * 110 : smoke || steam ? -20 - Math.random() * 25 : -30 - Math.random() * 50,
          g: spark ? 380 : smoke || steam ? -8 : 260, life: spark ? 0.3 + Math.random() * 0.2 : smoke || steam ? 1 + Math.random() * 0.6 : 0.6 + Math.random() * 0.4,
          size: chunk ? 3 + Math.random() * 3 : spark ? 2.5 : smoke || steam ? 5 + Math.random() * 5 : 2 + Math.random() * 2,
          color: chunk ? '#5a4030' : spark ? '#fff2a8' : smoke ? 'rgba(70,70,80,0.5)' : steam ? 'rgba(240,240,245,0.55)' : '#d8c3a0', kind,
          floor: o.floor || 300,
        });
      }
    }
    // 장면 위 사람 (발 위치·키). frames가 있으면 frameT마다 번갈아
    addFig(f) { const g = Object.assign({ a: 1, flip: false, footY: this.floorY || 272 }, f); this.figs.push(g); return g; }
    removeFig(f) { const i = this.figs.indexOf(f); if (i >= 0) this.figs.splice(i, 1); }
    drawFigs(ctx, list) {
      for (const f of list || this.figs) if (f.a > 0 && !f.hidden) HG.scene.drawFig(ctx, f.img, f.x, f.footY, f.h, f.flip, f.a, f.sy);
    }

    // ---------- 늘어나는 팔 (스테이지 1 그림을 어느 방향으로든) ----------
    // tip: 집게 끝(화면), ang: 집게 끝에서 뿌리 쪽 방향(라디안, 0 = 오른쪽), len: 끝에서 뿌리까지 길이(그 너머는 그리지 않음)
    // head: 'open'|'grab'|'hit'|'drill1'|'drill2', seg: 'normal'|'damaged', rot: 머리 흔들림(라디안)
    drawArm(ctx, o) {
      const A = HG.scene.SIDE.arm, thick = o.thick || A.thick;
      const DR = { drill1: { img: 'arm_side_drill_1', ring: 310, cy: 174 }, drill2: { img: 'arm_side_drill_2', ring: 310, cy: 174 } };
      const H = DR[o.head] || A.heads[o.head || 'open'], S = A.segs[o.seg || 'normal'];
      const him = HG.img(H.img), sim = HG.img(S.img); if (!him || !sim) return;
      const hk = thick / H.ring, sk = thick / S.ring;
      const hw = him.width * hk, sw = sim.width * sk, sh = sim.height * sk;
      ctx.save();
      ctx.translate(o.x, o.y); ctx.rotate(o.ang || 0);
      if (o.flipY) ctx.scale(1, -1);
      if (o.len != null) { ctx.beginPath(); ctx.rect(-hw - 40, -200, hw + 40 + o.len, 400); ctx.clip(); }
      const end = o.len != null ? o.len : 600;
      for (let x = hw - A.overlap; x < end; x += sw - A.overlap) ctx.drawImage(sim, x, -S.cy * sk, sw, sh);
      ctx.translate(hw, 0); ctx.rotate(o.rot || 0);
      ctx.drawImage(him, -hw, -H.cy * hk, hw, him.height * hk);
      ctx.restore();
    }

    // 팔 실루엣 (지시서 7): 머리 + 마디를 한 장에 그려 어둡게 만든 그림. 처음 한 번 만들어 다시 씀
    //  len: 머리 뒤로 이어지는 마디 길이, bright: 남는 밝기 (0.25 = 25%), rim: 테두리 빛 색 (없으면 테두리 없음)
    static armSil(thick, len, bright, rim) {
      const key = [thick, len, bright, rim].join('|'), C = (HG._armSil = HG._armSil || {});
      if (C[key]) return C[key];
      const A = HG.scene.SIDE.arm, H = A.heads.open, S = A.segs.normal;
      const him = HG.img(H.img), sim = HG.img(S.img); if (!him || !sim) return null;
      const hk = thick / H.ring, sk = thick / S.ring, pad = 6;
      const hh = him.height * hk, sh = sim.height * sk, cy = Math.max(H.cy * hk, S.cy * sk) + pad;
      const w = Math.ceil(him.width * hk + len + pad * 2), h = Math.ceil(Math.max(cy + hh - H.cy * hk, cy + sh - S.cy * sk) + pad);
      const arm = document.createElement('canvas'); arm.width = w; arm.height = h;
      HG.BaseMode.prototype.drawArm.call({}, arm.getContext('2d'), { x: pad, y: cy, len: him.width * hk + len, thick }); // len = 머리 뒤 마디 길이
      const out = document.createElement('canvas'); out.width = w; out.height = h;
      const c = out.getContext('2d');
      if (rim) { // 붉은 테두리: 빨갛게 칠한 실루엣을 사방으로 2px 밀어 깔고 그 위에 어두운 팔
        const r = document.createElement('canvas'); r.width = w; r.height = h; const rc = r.getContext('2d');
        rc.drawImage(arm, 0, 0); rc.globalCompositeOperation = 'source-in'; rc.fillStyle = rim; rc.fillRect(0, 0, w, h);
        for (const [dx, dy] of [[-2, 0], [2, 0], [0, -2], [0, 2], [-1.5, -1.5], [1.5, 1.5], [-1.5, 1.5], [1.5, -1.5]]) c.drawImage(r, dx, dy);
      }
      const d = document.createElement('canvas'); d.width = w; d.height = h; const dc = d.getContext('2d');
      dc.drawImage(arm, 0, 0); dc.globalCompositeOperation = 'source-atop'; dc.fillStyle = 'rgba(6,5,10,' + (1 - bright) + ')'; dc.fillRect(0, 0, w, h);
      c.drawImage(d, 0, 0);
      out.cy = cy;
      return (C[key] = out);
    }

    // ---------- 빨간 경보 (스테이지 1과 같은 단계 표) ----------
    alarmLevel() { return 0; }
    drawAlarm(ctx) {
      const lv = this.alarmOn && !this.frozen ? this.alarmLevel() : 0; if (!lv) return;
      const L = HG.stages[1].danger.alarm[lv - 1];
      const k = 0.5 + 0.5 * Math.sin(this.t * Math.PI * 2 / L.blink);
      const a = L.lo + (L.hi - L.lo) * k, Hs = 292;
      const red = (al) => 'rgba(232,69,58,' + al + ')';
      ctx.save(); ctx.beginPath(); ctx.rect(0, 0, 360, Hs); ctx.clip();
      const band = (x0, y0, x1, y1, rx, ry, rw, rh) => {
        const g = ctx.createLinearGradient(x0, y0, x1, y1);
        g.addColorStop(0, red(a)); g.addColorStop(1, red(0));
        ctx.fillStyle = g; ctx.fillRect(rx, ry, rw, rh);
      };
      band(0, 0, 70, 0, 0, 0, 70, Hs); band(360, 0, 290, 0, 290, 0, 70, Hs);
      band(0, 0, 0, 60, 0, 0, 360, 60); band(0, Hs, 0, Hs - 50, 0, Hs - 50, 360, 50);
      for (const [x, y] of this.ceilLights || []) {
        const g = ctx.createRadialGradient(x, y, 0, x, y, 26);
        g.addColorStop(0, red(0.35 + 0.5 * k)); g.addColorStop(0.55, red(0.2 + 0.3 * k)); g.addColorStop(1, red(0));
        ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y, 26, 0, Math.PI * 2); ctx.fill();
      }
      ctx.restore();
    }

    // ---------- 판을 바꾸는 공격 (잔해·움켜쥔 칸) ----------
    // 판이 멈춰 있을 때 하나씩 실행한다. fn은 Promise를 돌려줌
    queue(fn) { this.jobs.push(fn); }
    runJobs() {
      const bd = this.bd;
      if (!this.jobs.length || bd.busy || !this.play.rules.running || this.play.holdTime || this.play.rules.ending) return;
      const fn = this.jobs.shift();
      bd.busy = true; bd.setSel(null); bd.clearHint();
      Promise.resolve(fn()).then(async () => { await bd.gravity(); await bd.cascade(0); await bd.afterMove(); bd.busy = false; });
    }
    // 바꿀 수 있는 보통 블록 칸 (잠금·잔해·특수 블록 아님)
    plainCells(filter) {
      const out = [], bd = this.bd;
      for (let r = 0; r < bd.R; r++) for (let c = 0; c < bd.C; c++) {
        const k = bd.grid[r][c];
        if (!k.b || k.b.sp || k.lock || k.debris || k.b._dying) continue;
        if (filter && !filter(r, c)) continue;
        out.push([r, c]);
      }
      return out;
    }
    pickN(list, n) { const a = list.slice(), out = []; while (out.length < n && a.length) out.push(a.splice(Math.floor(Math.random() * a.length), 1)[0]); return out; }
    // 움켜쥔 칸: 보통 블록이 잠금 1단계가 되고 위에 작은 집게 (집게가 위에서 내려옴)
    grabCell(r, c) {
      const k = this.bd.grid[r][c]; if (!k || !k.b || k.lock || k.debris) return Promise.resolve();
      k.lock = 1; k.grab = true; k.grabDrop = 1;
      HG.sfx.play('crack'); HG.haptic.play('debris');
      return this.bd.tw.to(k, { grabDrop: 0 }, 0.25, { ease: 'outCubic' });
    }
    // 잔해: 그 칸에 잔해 1단계
    slamCell(r, c, level) {
      const k = this.bd.grid[r][c]; if (!k || k.lock || k.debris) return Promise.resolve();
      return this.bd.spawnDebris(r, c, level || 1);
    }
    // 판 위 장애물 수 (스테이지 6 수리 속도)
    obstacles() { let n = 0; for (const row of this.bd.grid) for (const k of row) if (k.debris > 0 || (k.lock > 0 && k.grab)) n++; return n; }

    // ---------- 피해 계산 (스테이지 2·6) ----------
    // 지운 보통 블록 1 · 특수 블록 만들기 +5 · 움켜쥔 칸·잔해 풀기 +3, 여기에 무기 배율
    damageOf(name, d) {
      const D = HG.stages.common.damage;
      if (name === 'clear') return D.block;
      if (name === 'make') return D.make;
      if (name === 'unlock' && d.grab) return D.free;
      if (name === 'debrisBreak') return D.free;
      return 0;
    }
    weapon() { return WEAPONS[this.weaponLv || 0]; }
    setWeapon(lv, toX, toY) {
      if (lv <= (this.weaponLv || 0)) return;
      this.weaponLv = lv;
      const W = WEAPONS[lv], label = HG.text.weapons[W.key];
      // 수정 지시서 7: 화면 가운데 0.6초 → 컷인 1.4초 (가람 얼굴 + 무기 + 한마디), 끝나면 가람에게 날아감
      // 예전: this.popItem(W.img, label, toX, toY, { h: 150 }); HG.sfx.play('weapon');
      const C = HG.cutinCfg;
      if (W.shoot) { // 소총: 컷인 1.2초(날아가지 않음) → 이어서 장면 속에서 3발 쏘기 (시간은 멈춘 채)
        HG.sfx.play('cock');
        this.play.cutin.show({ face: C.weaponFace[W.key], img: W.item, crop: C.weaponCrop[W.key], name: label, line: HG.text.cutin.weapon[W.key], kind: 'rifle' }).then(() => this.rifleShow());
        return;
      }
      this.play.cutin.show({ face: C.weaponFace[W.key], img: W.img, crop: C.weaponCrop[W.key], name: label, line: HG.text.cutin.weapon[W.key], kind: 'big', to: { x: toX, y: toY } });
    }

    // ---------- 소총 발사 장면 (지시서 7 수정본, 스테이지 2·6). 컷인 1.2초 뒤 이어서, 시간은 멈춘 채 ----------
    // 1.2초 겨눔 + 팔 머리 위 빨간 조준점 → 1.6초부터 3발(0.25초 간격) → 2.4초 팔이 40px 크게 물러남 + 연기 → 2.9초 플레이 재개
    // 각 판은 garamAt() {x, footY, h} · rifleTarget() · rifleHit(i) · rifleRecoil() 를 준다. 총알은 기계팔에만 맞는다.
    async rifleShow() {
      const R = HG.tuning.rifle, w = (s) => this.tw.wait(s);
      this.rifle = { tracer: 0, from: null, to: null };
      const art = this.rifleArtNow(); this.rifle.art = art; // 한 번 쏘기(3발) 동안 그림을 바꾸지 않음
      this.garamImg = art.aim; this.lean.v = 0;
      await w(R.aimT);
      for (let i = 0; i < R.shots; i++) {
        const m = this.muzzle(), p = this.rifleTarget();
        this.garamImg = art.fire;
        this.rifle.tracer = R.tracerT; this.rifle.from = m; this.rifle.to = p;
        HG.sfx.play('shot'); HG.sfx.play('clang'); HG.haptic.play('shot');
        for (let k = 0; k < 6 + (i % 3); k++) this.parts.push({ x: p.x, y: p.y, vx: (Math.random() * 2 - 1) * 110, vy: -30 - Math.random() * 100, g: 380, life: 0.25 + Math.random() * 0.2, size: 2.5, color: k % 2 ? '#ff9a3c' : '#ffc061', kind: 'spark', floor: 300 }); // 주황 불꽃 점
        this.parts.push({ x: m.x - 18, y: m.y + 4, vx: 30 + Math.random() * 30, vy: -70 - Math.random() * 30, g: 420, life: 0.7, size: 3, color: '#d9a441', kind: 'shell', floor: this.floorY + 2 }); // 놋쇠 탄피
        this.rifleHit(i); this.shake(R.shake, 0.12);
        await w(R.fireT); this.garamImg = art.aim;
        await w(R.gap - R.fireT);
      }
      await w(R.recoilAt);
      this.rifleRecoil(); HG.sfx.play('groan');
      const p = this.rifleTarget(); this.burst(p.x, p.y, 5, 'smoke', { rx: 8, ry: 6 });
      await w(R.recoilT);
      this.rifle = null; this.garamImg = null;
      this.play.holdTime = this.play.holdReason(); // 플레이 재개 (컷인·튜토리얼이 남아 있으면 계속 멈춤)
    }
    // 위로 겨눌지 정면으로 겨눌지 (지시서 7 수정본2): 팔 머리가 어깨보다 60px 넘게 위면 위로. 정면 그림은 스테이지 6만
    rifleArtNow() {
      const A = HG.tuning.rifleArt, g = this.garamAt(), p = this.rifleTarget();
      const shoulderY = g.footY - g.h * A.shoulder;
      const up = A.frontStages.indexOf(this.st.id) < 0 || shoulderY - p.y >= A.upBy;
      return up ? A.up : A.front;
    }
    muzzle() { // 총구 끝: 지금 그림의 비율 값 (stages.js rifleArt)
      const art = (this.rifle && this.rifle.art) || HG.tuning.rifleArt.up;
      const g = this.garamAt(), f = HG.scene.figSize(art.aim, g.h); if (!f) return { x: g.x, y: g.footY - g.h };
      return { x: g.x - f.W / 2 + f.W * art.muzzle.x, y: g.footY - f.H * (1 - f.T.b) + f.H * art.muzzle.y };
    }
    drawRifle(ctx) {
      const r = this.rifle; if (!r) return;
      const p = this.rifleTarget();
      if (Math.floor(this.t / 0.12) % 2 === 0) { // 조준점 깜빡임
        ctx.save(); ctx.strokeStyle = '#e8453a'; ctx.lineWidth = 1.5;
        ctx.beginPath(); ctx.arc(p.x, p.y, 5, 0, Math.PI * 2); ctx.stroke();
        ctx.fillStyle = '#e8453a'; ctx.beginPath(); ctx.arc(p.x, p.y, 1.6, 0, Math.PI * 2); ctx.fill();
        ctx.restore();
      }
      if (r.tracer > 0 && r.from) { // 총구에서 팔 머리까지 노란 가는 선
        ctx.save(); ctx.strokeStyle = 'rgba(255,226,110,0.95)'; ctx.lineWidth = 1.4;
        ctx.beginPath(); ctx.moveTo(r.from.x, r.from.y); ctx.lineTo(r.to.x, r.to.y); ctx.stroke(); ctx.restore();
      }
    }

    // ---------- 화면 가운데 떴다 날아가는 그림 (무기 0.6초, 응급 용품 0.6초) ----------
    popItem(img, label, toX, toY, o) {
      o = o || {};
      const p = { img, label, k: 0, fly: 0, x1: toX, y1: toY, h: o.h || 120, a: 1 };
      this.pops.push(p);
      this.tw.to(p, { k: 1 }, 0.2, { ease: 'outBack' })
        .then(() => this.tw.wait(0.4))
        .then(() => this.tw.to(p, { fly: 1 }, 0.35, { ease: 'inQuad' }))
        .then(() => { this.pops.splice(this.pops.indexOf(p), 1); if (o.done) o.done(); });
      return p;
    }
    drawPops(ctx) {
      const D = HG.ui.draw;
      for (const p of this.pops) {
        const im = HG.img(p.img); if (!im) continue;
        const cx = lerp(180, p.x1, p.fly), cy = lerp(300, p.y1, p.fly);
        const s = p.k * (1 - p.fly * 0.8), h = p.h * s, w = h * im.width / im.height;
        ctx.save(); ctx.globalAlpha = 1 - p.fly * 0.5;
        if (p.fly < 0.05) { // 뒤에 빛
          const g = ctx.createRadialGradient(cx, cy, 0, cx, cy, p.h * 0.75 * p.k);
          g.addColorStop(0, 'rgba(255,236,140,0.55)'); g.addColorStop(1, 'rgba(255,236,140,0)');
          ctx.fillStyle = g; ctx.beginPath(); ctx.arc(cx, cy, p.h * 0.75 * p.k, 0, Math.PI * 2); ctx.fill();
        }
        ctx.drawImage(im, cx - w / 2, cy - h / 2, w, h);
        ctx.restore();
        if (p.label && p.fly < 0.3) {
          ctx.save(); ctx.globalAlpha = Math.min(1, p.k) * (1 - p.fly / 0.3);
          D.ribbon(ctx, 180, cy + p.h * 0.5 * p.k + 6, 30, p.label, { k: Math.min(1, p.k), font: 'title' });
          ctx.restore();
        }
      }
    }

    // ---------- 짧은 말풍선 (태산 농담 등) ----------
    say(text, x, y, dur, o) { this.talk = { text, x, y, t: dur, dur, o: o || {} }; HG.sfx.play('bubble'); }
    drawTalk(ctx) {
      const b = this.talk; if (!b || b.t <= 0) return;
      const a = Math.min(1, b.t * 5, (b.dur - b.t) * 8);
      ctx.save(); ctx.globalAlpha = a;
      const fs = b.o.size || 13, maxW = b.o.maxW || 160;
      ctx.font = '800 ' + fs + 'px ' + HG.ui.font;
      // 줄 나누기 (낱말 단위)
      const words = b.text.split(' '), lines = []; let cur = '';
      for (const w of words) { const t = cur ? cur + ' ' + w : w; if (ctx.measureText(t).width > maxW && cur) { lines.push(cur); cur = w; } else cur = t; }
      if (cur) lines.push(cur);
      const lh = fs + 4, w = Math.max(...lines.map((l) => ctx.measureText(l).width)) + 16, h = lines.length * lh + 10;
      const bx = b.o.bx != null ? b.o.bx : clamp(b.x - w / 2, 4, (b.o.right || 356) - w), by = b.y - h - 8; // o.bx: 왼쪽 끝을 정해 둠 (5판 다온 창 옆)
      HG.ui.draw.bubble(ctx, bx, by, w, h, b.x, b.y);
      ctx.fillStyle = HG.ui.T.color.line; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      lines.forEach((l, i) => ctx.fillText(l, bx + w / 2, by + 5 + lh * (i + 0.5) + 1));
      ctx.restore();
    }

    // ---------- 매 프레임 ----------
    update(dt, active) {
      this.t += dt;
      this.tw.update(dt);
      if (this.shakeT > 0) {
        this.shakeT = Math.max(0, this.shakeT - dt);
        const a = this.shakeAmp * (this.shakeT / this.shakeDur);
        this.sx = (Math.random() * 2 - 1) * a; this.sy = (Math.random() * 2 - 1) * a;
      } else this.sx = this.sy = 0;
      for (const p of this.parts) { p.x += p.vx * dt; p.y += p.vy * dt; p.vy += p.g * dt; p.life -= dt; }
      this.parts = this.parts.filter((p) => p.life > 0 && p.y < p.floor);
      for (const f of this.figs) if (f.frames) {
        f._ft = (f._ft || 0) + dt;
        if (f._ft >= f.frameT) { f._ft = 0; f._fi = ((f._fi || 0) + 1) % f.frames.length; f.img = f.frames[f._fi]; }
      }
      if (this.talk && this.talk.t > 0) this.talk.t -= dt;
      if (this.rifle) { this.play.holdTime = true; if (this.rifle.tracer > 0) this.rifle.tracer -= dt; } // 발사 장면 중에는 시간 멈춤
      const lv = this.alarmOn && !this.frozen ? this.alarmLevel() : 0;
      if (lv && active) {
        this.sirenClock -= dt;
        if (this.sirenClock <= 0) { this.sirenClock = HG.stages[1].danger.alarm[lv - 1].siren; HG.sfx.play('siren'); }
      }
      if (active && !this.frozen) this.runJobs();
      this.step(dt, active && !this.frozen);
    }
    step() {}

    drawParts(ctx) {
      for (const p of this.parts) {
        ctx.globalAlpha = Math.min(1, p.life * 3);
        ctx.fillStyle = p.color;
        if (p.kind === 'smoke' || p.kind === 'steam') { ctx.beginPath(); ctx.arc(p.x, p.y, p.size * (1.6 - p.life * 0.4), 0, Math.PI * 2); ctx.fill(); }
        else ctx.fillRect(p.x - p.size / 2, p.y - p.size / 2, p.size, p.size);
      }
      ctx.globalAlpha = 1;
    }
    drawBack(ctx) {
      ctx.save();
      ctx.translate(this.sx, this.sy);
      this.drawScene(ctx);
      this.drawParts(ctx);
      this.drawTalk(ctx);
      ctx.restore();
    }
    drawScene() {}
    drawFront(ctx, mid) {
      this.drawAlarm(ctx);
      if (this.drawOver) this.drawOver(ctx);
      if (mid) mid(ctx);
      if (this.flashWhite.a > 0) { ctx.fillStyle = 'rgba(255,255,255,' + this.flashWhite.a + ')'; ctx.fillRect(0, 0, 360, 640); }
      if (this.dark.a > 0) { ctx.fillStyle = 'rgba(0,0,0,' + this.dark.a + ')'; ctx.fillRect(0, 0, 360, 640); }
    }
    drawTop(ctx) { this.drawPops(ctx); }
    freeze() { this.frozen = true; this.alarmOn = false; this.bd.edgeWarn = null; this.bd.warn = []; this.jobs = []; }
    async failSequence() {
      this.freeze();
      await this.tw.to(this.dark, { a: 0.7 }, 0.8);
    }
    // 컷신 연출 (모드마다)
    async cue() {}
    cueSkip() {}
    devWin() {}
    devFail() {}
  }

  HG.modes = HG.modes || {};
  HG.BaseMode = BaseMode;
  HG.WEAPONS = WEAPONS;
  HG.mathx = { lerp, clamp };
})();
