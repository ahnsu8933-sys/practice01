// 5부 3장 · 퍼지는 씨앗 (스테이지 163~169): 바닥·진료소 짓기 · 씨앗과 새싹 · 이웃 셋 구하기. 바탕은 js/modes/p5ch2.js의 Part5Site.
(function () {
  const H = window.HG, D = H.ui.draw;
  const { clamp, mix } = H.p3ch1Art;
  const { Part5Site, DIRS, K, fig, bgAt, nameBar, smooth } = H.p5site;
  const { pick } = H.util;

  const FLOOR_X = [360, 280, 200, 0];  // 163판: 이 x 오른쪽이 드러남
  const WALL_Y = [240, 190, 150, 0];   // 164판: 이 y 아래가 드러남
  const KID = { x0: 340, x1: 250, h: 60 };
  const NB = [ // 168판 이웃 셋: 처음 자리 → 침대
    { key: 'baker53', x: 30, bed: 218 }, { key: 'postman53', x: 72, bed: 258 }, { key: 'elder53', x: 114, bed: 294 },
  ];
  const NB_BREAK = 0.35, NB_ROLL = 1.2, NB_DONE = NB_BREAK + NB_ROLL + 0.4;
  const DANDY = { 165: { x: 318, foot: 122, h: 60 }, 166: { x: 322, foot: 118, h: 58 }, 168: { x: 316, foot: 126, h: 72 } };
  // 길 위 새싹 x. 정함: 장면 막대(x 214~354)에 가려지는 자리는 막대 왼쪽으로 옮김
  const STREET = { 165: [92], 166: [92, 128], 167: [24, 58, 92, 126], 168: [10, 52, 142, 200] };

  // ---------- 512×512 그림: 안쪽 (100,105)~(405,400)만 (5-2) ----------
  function sprite(c, key, cx, cy, w, rot = 0, a = 1) {
    const im = H.img(key); if (!im) return;
    const k = im.width / 512, h = w * 295 / 305;
    c.save(); c.translate(cx, cy); if (rot) c.rotate(rot); c.globalAlpha *= a;
    c.drawImage(im, 100 * k, 105 * k, 305 * k, 295 * k, -w / 2, -h / 2, w, h); c.restore();
  }
  // 씨앗 칸(노랑 = 한 번) · 새싹 칸(초록 = 두 번, 의료는 한 번). kind: 'seed' | 'sprout' | 'damaged'
  function drawSeedCell(c, kind, cx, cy, s) {
    const seed = kind === 'seed', w = s * 0.92;
    c.save();
    D.rr(c, cx - w / 2, cy - w / 2, w, w, s * 0.14);
    c.fillStyle = seed ? 'rgba(60,45,10,0.33)' : 'rgba(10,60,20,0.47)'; c.fill();
    c.strokeStyle = seed ? '#FFE16E' : '#6EDC5A'; c.lineWidth = 2; c.stroke();
    c.restore();
    sprite(c, seed ? 'seed53_bound' : kind === 'damaged' ? 'sprout53_damaged' : 'sprout53_full', cx, cy, s * 0.86);
  }
  // 길 위 새싹: 돌 받침을 빼고 위쪽 66%만
  function street(c, key, x, y, h = 16, a = 1) {
    const im = H.img(key); if (!im) return;
    const sh = im.height * 0.66, w = h * im.width / sh;
    c.save(); c.globalAlpha *= a; c.drawImage(im, 0, 0, im.width, sh, x - w / 2, y - h, w, h); c.restore();
  }
  // 바퀴 달린 낮은 나무 의자 (코드로 그림)
  function chair(c, x, foot, s = 1, spin = 0) {
    if (s <= 0.02) return;
    c.save(); c.translate(x, foot); c.scale(s, s);
    c.strokeStyle = '#3a2416'; c.lineWidth = 2;
    c.beginPath(); c.moveTo(-7, -12); c.lineTo(-7, -4); c.moveTo(7, -12); c.lineTo(7, -4); c.stroke();
    D.rr(c, -11, -16, 22, 5, 1.5); c.fillStyle = '#9a6434'; c.fill(); c.lineWidth = 1.2; c.stroke();
    for (const wx of [-7, 7]) {
      c.beginPath(); c.arc(wx, -3, 3, 0, Math.PI * 2); c.fillStyle = '#5a3a20'; c.fill(); c.stroke();
      c.beginPath(); c.moveTo(wx - Math.cos(spin) * 2.4, -3 - Math.sin(spin) * 2.4); c.lineTo(wx + Math.cos(spin) * 2.4, -3 + Math.sin(spin) * 2.4);
      c.lineWidth = 0.8; c.strokeStyle = '#e0b070'; c.stroke(); c.strokeStyle = '#3a2416'; c.lineWidth = 1.2;
    }
    c.restore();
  }
  // 떠다니는 씨앗 n개: 오른쪽 위 → 왼쪽 아래
  function drift(c, t, n, box, size) {
    const [x0, y0, x1, y1] = box;
    for (let i = 0; i < n; i++) {
      const k = (t * (0.035 + i % 3 * 0.008) + i / n) % 1;
      sprite(c, 'seed53_fly', mix(x1, x0, k) + Math.sin(t * 0.9 + i * 2) * 5, mix(y0, y1, k) + (i % 3) * 12, size, Math.sin(t + i) * 0.15, Math.min(1, k * 8, (1 - k) * 8));
    }
  }

  class Part5Ch3 extends Part5Site {
    get T() { return H.text.p5ch3; }
    get lift() { return 68; }
    get footY() { return 232; }
    get dimLight() { return this.id === 168 ? 'rgba(60,45,110,0.33)' : null; }
    get hasBound() { return !!this.S.seed; }

    setupBound() {
      const s = this.S.seed;
      this.preview = null;             // 앉을 칸 [[r, c], …]
      this.spread = null;              // 퍼질 칸 Map(씨앗 칸 → [r, c])
      this.seedLeft = s ? s.every : 0;
      this.flights = [];               // 민들레에서 날아오는 씨앗 { r, c, t, delay }
      this.rescue = [-1, -1, -1];      // 168판 이웃마다 구한 뒤 시간 (-1 = 아직)
      this.streetN = (STREET[this.id] || []).length;
      this.streetPull = [];            // 167판 뽑히는 길 위 새싹 { i, t }
      if (s) for (const [r, c] of s.start) this.plant(r, c, 'sprout');
      this.seedMax0 = this.boundCells().length;
    }
    isBound(r, c) { const k = this.bd.cell(r, c); return !!(k && k.seed); }
    plant(r, c, type) { const k = this.bd.grid[r][c]; k.seed = { type, dmg: 0 }; k.wet = true; }
    freeCell(r, c) {
      const k = this.bd.grid[r][c], type = k.seed && k.seed.type;
      k.seed = null; k.wet = false;
      this.flights = this.flights.filter((f) => f.r !== r || f.c !== c);
      this.freeFx.push({ r, c, t: 0, dur: 0.35, type });
      this.bump(r, c);
    }
    // 씨앗 1번. 새싹 2번(의료는 1번), 한 차례에 여러 번 닿아도 한 번
    releaseTouched(list) {
      let n = 0;
      for (const q of list) {
        if (!this.isBound(q.r, q.c)) continue;
        const s = this.bd.grid[q.r][q.c].seed;
        if (s.type === 'seed' || q.main || s.dmg >= 1) { this.freeCell(q.r, q.c); n++; } else { s.dmg = 1; this.bump(q.r, q.c); H.sfx.play('tok'); }
      }
      return n;
    }
    onFreed() {
      if (this.id === 165) this.flashT = 0.8;
      if (this.id === 167) {
        const show = Math.max(0, STREET[167].length - (this.seedMax0 - this.boundCells().length));
        while (this.streetN > show) this.streetPull.push({ i: --this.streetN, t: 0 });
      }
    }
    // 앉을 수 있는 보통 블록 칸
    normal(r, c) { const k = this.bd.cell(r, c); return !!(k && k.b && !k.b.sp && !this.bd.fixed(r, c)); }
    pickNormal(n, skip = []) {
      const no = new Set(skip.map(([r, c]) => K(r, c))), list = [];
      for (let r = 0; r < this.bd.R; r++) for (let c = 0; c < this.bd.C; c++) if (!no.has(K(r, c)) && this.normal(r, c)) list.push([r, c]);
      const out = [];
      while (out.length < n && list.length) out.push(list.splice(Math.floor(Math.random() * list.length), 1)[0]);
      return out;
    }
    seedsNow() { return this.boundCells().filter(([r, c]) => this.bd.grid[r][c].seed.type === 'seed'); }
    // 퍼질 옆 칸: 그대로 쓸 수 있으면 두고, 막혔으면 다른 옆 칸
    spreadTarget(r, c, taken) {
      const ok = ([a, b]) => this.normal(a, b) && !taken.has(K(a, b));
      const old = this.spread && this.spread.get(K(r, c));
      if (old && ok(old)) return old;
      const near = DIRS.map(([dr, dc]) => [r + dr, c + dc]).filter(ok);
      const free = near.filter(([a, b]) => !(this.preview || []).some((p) => p[0] === a && p[1] === b));
      return free.length ? pick(free) : near.length ? pick(near) : null;
    }
    planSpread() {
      const next = new Map(), taken = new Set();
      for (const [r, c] of this.seedsNow()) { const t = this.spreadTarget(r, c, taken); if (t) { next.set(K(r, c), t); taken.add(K(t[0], t[1])); } }
      this.spread = next;
    }
    nextTurn() {
      const s = this.S.seed; if (!s.every) return;
      if (this.goalFull()) { this.preview = null; this.spread = null; return; }
      if (!this.startedMove) { this.startedMove = true; this.seedLeft = s.every; this.preview = this.pickNormal(s.n); return; }
      this.seedLeft--;
      if (this.seedLeft > 0) {
        if (!this.preview) this.preview = this.pickNormal(s.n);
        if (this.seedLeft === 1) this.planSpread();
        return;
      }
      this.seedLeft = s.every;
      // 1) 남은 씨앗 → 새싹 + 옆 칸 새 씨앗 (새싹은 다시 퍼지지 않음)
      const old = this.seedsNow(), taken = new Set(), born = [];
      for (const [r, c] of old) {
        const t = this.spreadTarget(r, c, taken);
        this.bd.grid[r][c].seed = { type: 'sprout', dmg: 0 }; this.bump(r, c);
        if (t) { taken.add(K(t[0], t[1])); born.push(t); }
      }
      let count = this.boundCells().length;
      for (const [r, c] of born) if (count < s.max) { this.plant(r, c, 'seed'); this.bump(r, c); count++; }
      if (old.length) H.sfx.play('land');
      // 2) 새 씨앗이 예고한 칸에 앉음 (특수 블록이 생겼거나 막혔으면 다른 보통 칸)
      for (const cell of this.preview || []) {
        if (count >= s.max) break;
        const at = this.normal(cell[0], cell[1]) ? cell : this.pickNormal(1, this.preview)[0];
        if (!at) continue;
        this.plant(at[0], at[1], 'seed'); count++;
        this.flights.push({ r: at[0], c: at[1], t: 0, delay: this.id === 168 ? 0.5 : 0 });
      }
      this.spread = null;
      this.preview = this.pickNormal(s.n);
    }

    medK() { return this.id === 168 ? clamp((this.received.medical || 0) / this.S.pair.medical) : 0; }
    get savedN() { return Math.floor(this.medK() * 3 + 1e-6); }
    kidK() { return clamp((this.received.energy || 0) / this.S.pair.energy); }

    update(dt, active) {
      super.update(dt, active);
      for (const f of this.flights) {
        const was = f.t; f.t += dt;
        if (was < f.delay + 0.6 && f.t >= f.delay + 0.6) { H.sfx.play('ding'); this.bump(f.r, f.c); }
      }
      this.flights = this.flights.filter((f) => f.t < f.delay + 0.6);
      for (const p of this.streetPull) p.t += dt;
      this.streetPull = this.streetPull.filter((p) => p.t < 0.4);
      if (this.id === 166) { // 솔과 아이들은 목표만큼 걸어 옴
        const x = mix(KID.x0, KID.x1, this.kidK()); this.kidX = this.kidX === undefined ? x : Math.max(x, this.kidX - 40 * dt);
      }
      if (this.id === 168) for (let i = 0; i < 3; i++) {
        if (this.rescue[i] < 0) { if (this.savedN > i) { this.rescue[i] = 0; H.sfx.play('crack'); } } else this.rescue[i] += dt;
      }
    }
    flyTarget(d) {
      const col = d && d.color;
      switch (this.id) {
        case 163: return { x: 196, y: 196 };
        case 164: return { x: 250, y: 170 };
        case 165: return { x: 182, y: 186 };
        case 166: return col === 'energy' ? { x: this.kidX || KID.x0, y: 190 } : { x: 196, y: 186 };
        case 167: return { x: 170, y: 190 };
        case 168: return col === 'medical' ? { x: NB[Math.min(2, this.savedN)].x, y: 214 } : { x: 258, y: 186 };
        default: return { x: 160, y: 165 };
      }
    }

    // ---------- 장면 ----------
    drawBgs(c) {
      super.drawBgs(c);
      if (this.buildCur <= 0 || (this.id !== 163 && this.id !== 164)) return;
      c.save(); c.beginPath();
      if (this.id === 163) { const x = this.buildAt(FLOOR_X); c.rect(x, -80, 360 - x, 800); }
      else { const y = this.buildAt(WALL_Y); c.rect(0, y, 360, 700 - y); }
      c.clip(); bgAt(c, this.id === 163 ? 'p5c3_clinic_floor' : 'p5c3_clinic_built', this.lift); c.restore();
    }
    dandelion(c) {
      const A = DANDY[this.id]; if (!A) return;
      const y = A.foot + Math.sin(this.t / 3 * Math.PI * 2) * 4;
      fig(c, this.id === 168 && !this.flights.length ? 'dandelion53_full' : 'dandelion53_blow', A.x, y, A.h);
    }
    streets(c) {
      const xs = STREET[this.id]; if (!xs) return;
      if (this.id === 168) {
        const g = 0.5 - 0.5 * Math.cos(this.t * Math.PI * 2);
        for (const x of xs) { street(c, 'sprout53_street', x, 236); street(c, 'sprout53_street_lit', x, 236, 16, g); }
        return;
      }
      xs.slice(0, this.streetN).forEach((x) => street(c, 'sprout53_street', x, 236));
      for (const p of this.streetPull) street(c, 'sprout53_street', xs[p.i], 236 - 14 * smooth(p.t / 0.4), 16, 1 - clamp((p.t - 0.2) / 0.2));
    }
    // 이웃 한 명: 묶임 → 덩굴 터짐 → 의자에 앉아 굴러감 → 침대 (투명해지지 않음)
    neighbor(c, i) {
      const n = NB[i], t = this.rescue[i];
      if (t < 0) { fig(c, n.key + '_bound', n.x, 236, 42); return; }
      const k = smooth((t - NB_BREAK) / NB_ROLL), x = mix(n.x, n.bed, k), y = mix(236, 221, k);
      const out = clamp((t - NB_BREAK - NB_ROLL) / 0.4);
      if (out < 1) chair(c, x + out * 10, y - out * 6, 1 - out, x / 3);
      fig(c, n.key + '_safe', x, y - (k > 0 && k < 1 ? 8 : 8 * (1 - k) * clamp(t / 0.1)), 42);
      if (t < NB_BREAK) sprite(c, 'sprout53_break', n.x, 214, 46 * mix(0.8, 1.25, t / NB_BREAK), 0, 1 - t / NB_BREAK);
    }
    drawActors5(c, z) {
      const id = this.id, F = this.footY;
      if (id === 163) {
        if (this.buildCur >= 3) fig(c, 'nuri53_canvas_hug', 150, F, 78); else fig(c, 'nuri53_floor_plank', 188, F, 56);
      } else if (id === 164) {
        fig(c, 'nuri53_spread_sheet', 196, F, 74); fig(c, 'daon51_wall_raise', 286, F, 74);
      } else if (id === 165) {
        this.dandelion(c); drift(c, this.t, 6, [60, 20, 330, 170], 14);
        this.streets(c);
        if (this.flashT > 0) fig(c, 'nuri53_sweep_seeds', 182, F, 76); else fig(c, 'nuri53_watch_seed', 182, F, 78);
      } else if (id === 166) {
        this.dandelion(c); drift(c, this.t, 6, [60, 20, 330, 170], 14);
        this.streets(c);
        const x = this.kidX === undefined ? KID.x0 : this.kidX, walk = x > mix(KID.x0, KID.x1, this.kidK()) + 0.5;
        fig(c, 'sol53_guide_boy_left', x, F - (walk ? Math.abs(Math.sin(this.t * 9)) * 2 : 0), KID.h);
        fig(c, 'nuri53_sweep_seeds', 196, F, 76);
        if (z === 0) nameBar(c, this.T.kids, Math.min(332, x), F - KID.h - 8, this.kidK());
      } else if (id === 167) {
        this.streets(c);
        if (this.boundCells().length) fig(c, 'nuri53_pull_sprout', 170, F, 76); else fig(c, 'nuri53_radio', 170, F, 78);
      } else if (id === 168) {
        this.dandelion(c);
        this.streets(c);
        const last = Math.min(...this.rescue);
        if (last > NB_DONE) fig(c, 'sol53_guard', mix(-20, 150, smooth((last - NB_DONE) / 0.8)), F, 60);
        fig(c, 'nuri53_pull_sprout', 170, F, 76);
        for (const go of [false, true]) for (let i = 0; i < 3; i++) if ((this.rescue[i] >= 0) === go) this.neighbor(c, i); // 굴러가는 사람이 앞
        this.drawDim(c);
        if (z === 0) for (let i = 0; i < 3; i++) if (this.rescue[i] < 0) nameBar(c, this.T.people[i], NB[i].x, 236 - 42 - 8, clamp(this.medK() * 3 - i), 34);
      } else if (id === 169) {
        fig(c, 'nuri53_hang_sign', 196, F, 90); fig(c, 'sol2_idle', 236, F, 62);
      }
    }
    status(c) {
      if (this.S.buildBar) this.drawBuildBar(c);
      else if (this.id === 168) this.drawCount(c, this.T.saved, this.savedN + '/3');
      else if (this.S.seed) this.drawCount(c, this.T.gauge, this.T.cells(this.boundCells().length));
    }

    // ---------- 판 위 ----------
    drawBound(c, B) {
      const s = B.cell, cx = (q) => B.x + (q + 0.5) * s, cy = (r) => B.y + (r + 0.5) * s;
      const ghost = (r, q) => {
        const w = s - 5;
        c.save(); D.rr(c, cx(q) - w / 2, cy(r) - w / 2, w, w, 6);
        c.fillStyle = 'rgba(255,240,150,0.18)'; c.fill(); c.strokeStyle = '#fff'; c.lineWidth = 1.5; c.stroke(); c.restore();
        sprite(c, 'seed53_fly', cx(q), cy(r), s * 0.7, 0, 0.6);
      };
      const flying = new Set(this.flights.map((f) => K(f.r, f.c)));
      if (this.preview && !this.frozen) for (const [r, q] of this.preview) ghost(r, q);
      const warn = this.seedLeft === 1 && !!this.spread && !this.frozen;
      for (const [r, q] of this.boundCells()) {
        if (flying.has(K(r, q))) { ghost(r, q); continue; }
        const d = this.bd.grid[r][q].seed, shake = warn && d.type === 'seed' ? Math.sin(this.t * 40) * 1.5 : 0;
        drawSeedCell(c, d.type === 'seed' ? 'seed' : d.dmg ? 'damaged' : 'sprout', cx(q) + shake, cy(r), s);
      }
      if (warn && Math.floor(this.t * 5) % 2 === 0) for (const [k, [r, q]] of this.spread) {
        if (!this.isBound(Math.floor(k / 100), k % 100)) continue;
        c.beginPath(); c.arc(cx(q), cy(r), 4, 0, Math.PI * 2); c.fillStyle = '#6EDC5A'; c.fill();
        c.lineWidth = 1.5; c.strokeStyle = '#163a14'; c.stroke();
      }
      const A = DANDY[this.id];
      if (A) for (const f of this.flights) { // 포물선 0.6초
        const k = clamp((f.t - f.delay) / 0.6); if (f.t < f.delay) continue;
        const x0 = A.x - 14, y0 = A.foot - A.h * 0.5;
        sprite(c, 'seed53_fly', mix(x0, cx(f.c), k), mix(y0, cy(f.r), k) - Math.sin(k * Math.PI) * 46, mix(16, s * 0.8, k), Math.sin(k * 6) * 0.3);
      }
      for (const f of this.freeFx) { // 씨앗은 위로 날아가고, 새싹은 터짐
        const k = f.t / f.dur;
        if (f.type === 'seed') sprite(c, 'seed53_fly', cx(f.c) + k * 10, cy(f.r) - k * 26, s * 0.8, k * 0.4, 1 - k);
        else sprite(c, 'sprout53_break', cx(f.c), cy(f.r), s * mix(0.86, 1.15, k), 0, 1 - k);
      }
      if (this.preview && !this.frozen) this.drawTurnLabels(c, B, this.preview, this.seedLeft);
    }
  }
  H.p5seedArt = { sprite, drawSeedCell, street, chair, drift };
  H.modes.p5ch3 = Part5Ch3;
})();
