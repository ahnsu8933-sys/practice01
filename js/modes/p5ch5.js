// 5부 5장 · 내 목소리 (스테이지 178~185): 마을 짓기 · 트루먼 칸 · 코어 조준. 바탕은 js/modes/p5ch2.js의 Part5Site.
// 트루먼 칸 = cell.truman + cell.wet (블록 없음, 떨어지는 블록이 지나감). 굳은 돌은 4장과 같은 잔해 칸(cell.debris = 1, cell.look).
// 규칙은 판이 멈춘 순간 한 번에 정하고(endTurn), 화면은 fxT초 동안 차례로 보여 준 뒤 다음 이동을 받음.
(function () {
  const H = window.HG, D = H.ui.draw, { pick } = H.util;
  const { panel, clamp, mix } = H.p3ch1Art;
  const { Part5Site, DIRS, K, bgAt, smooth } = H.p5site;
  const { fig, drawFake } = H.p5fakeArt, { drawSeedCell } = H.p5seedArt;
  const AROUND = [...DIRS, [1, 1], [1, -1], [-1, 1], [-1, -1]];
  const STONE = 'fake54_dead_block', LIFT = 26, F = 230;
  const LAMPS = [[43, 213], [151, 219], [251, 221], [340, 221]];
  const CORE = { x: 318, y: 94, h: 84 };
  const TILE = { stone: 'copy', alt: 'hesitate', help: 'choose', shield: 'shield' };
  const SLIDE = 0.3, PULL = 0.25, BEAM = 0.25;             // 트루먼 한 칸 · 도움 금빛 선 · 코어의 빛
  const PATH_X = [0, 120, 240, 360], HOME_X = [0, 232, 290, 360]; // 178 · 179판: 이 x 왼쪽이 드러남

  // ---------- 그림 ----------
  function glow(c, x, y, r, rgb, a) {
    if (a <= 0) return;
    const g = c.createRadialGradient(x, y, 1, x, y, r); g.addColorStop(0, `rgba(${rgb},${a})`); g.addColorStop(1, `rgba(${rgb},0)`);
    c.save(); c.globalCompositeOperation = 'lighter'; c.fillStyle = g; c.beginPath(); c.arc(x, y, r, 0, Math.PI * 2); c.fill(); c.restore();
  }
  // 발밑 옅은 그림자 + 사람
  function man(c, key, x, h, foot = F, flip = false) {
    c.save(); c.fillStyle = 'rgba(30,18,10,0.28)'; c.beginPath(); c.ellipse(x, foot, h * 0.24, 3.4, 0, 0, Math.PI * 2); c.fill(); c.restore();
    fig(c, key, x, foot, h, flip);
  }
  function drawCore(c, key, t) {
    const y = CORE.y + Math.sin(t / 2.5 * Math.PI * 2) * 3;
    glow(c, CORE.x, y, 82, '120,170,255', 0.5);
    fig(c, key, CORE.x, y + CORE.h / 2, CORE.h);
  }
  function drawTile(c, mode, x, y, s = 50) { H.drawFit(c, H.scene.small(H.img('truman55_tile_' + TILE[mode]), s), x, y, s, s); }
  // 181판 동그라미: 돌 = 회색 + 작은 돌, 도움 = 주황 + 흰 별
  function drawNext(c, stone, x, y, r = 10) {
    c.save(); c.beginPath(); c.arc(x, y, r, 0, Math.PI * 2); c.fillStyle = stone ? '#4a4a55' : '#c98a10'; c.fill();
    c.lineWidth = 1.6; c.strokeStyle = stone ? '#c9c9d4' : '#fff2b2'; c.stroke(); c.restore();
    if (stone) H.drawFit(c, H.scene.small(H.img(STONE), r * 1.4), x, y, r * 1.4, r * 1.4); else D.text(c, '★', x, y + 0.5, [r * 1.2, 900], '#ffffff', 'center');
  }
  function drawColumn(c, x, y, w, h, safe) {
    c.save(); c.fillStyle = safe ? 'rgba(255,210,90,0.20)' : 'rgba(255,60,50,0.20)'; c.fillRect(x + 1, y, w - 2, h);
    c.setLineDash([7, 5]); c.lineWidth = Math.min(2.5, w * 0.08); c.strokeStyle = safe ? '#ffd25a' : '#ff5a4a'; c.strokeRect(x + 1.5, y + 1, w - 3, h - 2); c.restore();
  }
  function drawLantern(c, x, y, s) {
    glow(c, x, y, s * 0.75, '255,205,90', 0.8);
    c.save(); c.lineWidth = Math.max(1.4, s * 0.06); c.strokeStyle = '#7a4a08'; c.lineJoin = 'round';
    D.rr(c, x - s * 0.22, y - s * 0.22, s * 0.44, s * 0.5, s * 0.08); c.fillStyle = '#ffe28a'; c.fill(); c.stroke();
    c.fillStyle = '#c98a2a'; D.rr(c, x - s * 0.28, y - s * 0.32, s * 0.56, s * 0.12, 2); c.fill(); c.stroke(); D.rr(c, x - s * 0.28, y + s * 0.26, s * 0.56, s * 0.1, 2); c.fill(); c.stroke();
    c.beginPath(); c.arc(x, y - s * 0.34, s * 0.13, Math.PI, 0); c.stroke(); c.restore();
  }
  // 규칙 카드: 작은 그림과 그림 줄
  const ICONS = ['truman_copy', 'truman_alt', 'truman_help', 'core_aim', 'lamp_aim'];
  const has = (k) => H.assets.has(k);
  function drawIcon(c, key, x, y, s) {
    const mode = { truman_copy: 'stone', truman_alt: 'alt', truman_help: 'help' }[key];
    if (mode) { if (has('truman55_tile_' + TILE[mode])) drawTile(c, mode, x, y, s); return; }
    if (key === 'core_aim') { drawColumn(c, x - s * 0.24, y - s * 0.5, s * 0.48, s, false); return; }
    drawLantern(c, x, y + s * 0.03, s * 0.95);
  }
  function drawStrip(c, key, cy, { di, cap, drawArrow }) {
    if (!has('truman55_tile_copy')) return;
    const P = H.text.p5ch5.pic;
    if (key === 'truman_copy') {
      drawTile(c, 'stone', 84, cy, 42); cap(P.truman, 84, cy + 29); drawArrow(c, 122, 162, cy);
      H.drawFit(c, H.img(STONE), 200, cy, 38, 38); cap(P.stone, 200, cy + 29);
    } else if (key === 'truman_alt') {
      drawTile(c, 'alt', 84, cy, 42); drawNext(c, true, 99, cy - 15, 9); cap(P.stone, 84, cy + 29); drawArrow(c, 122, 162, cy);
      drawTile(c, 'alt', 200, cy, 42); drawNext(c, false, 215, cy - 15, 9); cap(P.help, 200, cy + 29);
    } else if (key === 'truman_help') {
      drawTile(c, 'help', 84, cy, 42); cap(P.truman, 84, cy + 29); drawArrow(c, 118, 154, cy);
      drawTile(c, 'help', 206, cy, 22);
      [['material', 206, cy - 21], ['medical', 206, cy + 21], ['energy', 184, cy], ['parts', 228, cy]].forEach(([k, x, y]) => di(c, k, x, y, 19));
    } else if (key === 'core_aim') {
      drawColumn(c, 42, cy - 24, 28, 48, false); cap(P.aim, 56, cy + 31); drawArrow(c, 80, 108, cy);
      drawTile(c, 'shield', 140, cy, 40); cap(P.truman, 140, cy + 31); drawArrow(c, 170, 198, cy);
      drawColumn(c, 212, cy - 24, 28, 48, true); drawTile(c, 'shield', 226, cy, 26); cap(P.block, 226, cy + 31);
    } else {
      drawColumn(c, 60, cy - 24, 30, 48, false); for (let i = 0; i < 3; i++) di(c, 'energy', 52 + i * 23, cy, 21); cap(P.aim, 75, cy + 31);
      drawArrow(c, 124, 164, cy); drawLantern(c, 200, cy, 40); cap(P.lamp, 200, cy + 31);
    }
  }

  // 마을 등불: n(0~3)칸만큼 등불 둘레가 둥글게, 3칸째에 온 마을
  let lampCv = null, lampAt = -1;
  function drawLamps(c, n) {
    if (n <= 0) return;
    const lit = H.img('p5c5_village_lit'); if (!lit) return;
    if (n < 3) {
      lampCv = lampCv || document.createElement('canvas');
      if (lampAt !== n) {
        lampAt = n; lampCv.width = 720; lampCv.height = 560; const q = lampCv.getContext('2d'); q.scale(2, 2);
        LAMPS.forEach(([x, y], i) => {
          const a = clamp(n - [0, 1, 1, 2][i]); if (a <= 0) return;
          const g = q.createRadialGradient(x, y - 20, 34, x, y - 20, 92); g.addColorStop(0, `rgba(0,0,0,${a})`); g.addColorStop(1, 'rgba(0,0,0,0)');
          q.fillStyle = g; q.fillRect(0, 0, 360, 280);
        });
        q.globalCompositeOperation = 'source-in'; q.drawImage(lit, 0, -LIFT, 360, lit.height * 360 / lit.width);
      }
      c.drawImage(lampCv, 0, 0, 360, 280);
    }
    if (n > 2) { c.save(); c.globalAlpha *= clamp(n - 2); bgAt(c, 'p5c5_village_lit', LIFT); c.restore(); }
  }

  class Part5Ch5 extends Part5Site {
    get T() { return H.text.p5ch5; }
    get lift() { return LIFT; }
    get footY() { return F; }
    get gaugeX() { return 8; }
    get hasBound() { return !!(this.S.truman || this.S.aim); }

    setupBound() {
      const S = this.S, m = S.mix || {}, bd = this.bd;
      this.log = { moves: 0, stay: 0, stones: 0, help: 0, block: 0, miss: 0 };
      this.tr = null; this.altN = 0;                 // 트루먼 칸 [줄, 열], 181판에서 움직인 횟수 (짝수 = 다음은 돌)
      this.first = null;                             // 이번 차례에 직접 맞춘 첫 묶음의 칸
      this.aim = null; this.lit = false; this.aimLeft = S.aim ? S.aim.every : 0;
      this.fxT = 0; this.slide = null; this.oldAim = null;
      this.eyes = []; this.pulls = []; this.beams = []; this.words = []; this.puffs5 = []; this.late = [];
      this.stoneT = 0; this.helpT = 0; this.lampT = 0; this.saidFirst = false;
      this.halfI = -1; this.halfT = 0; this.halfDone = false;
      if (S.truman) this.put(...S.truman.at);
      for (const [r, c] of m.web || []) { const k = bd.grid[r][c]; k.web = { line: 1, i: 0 }; k.wet = true; }
      for (const [r, c] of m.sprout || []) { const k = bd.grid[r][c]; k.seed = { type: 'sprout', dmg: 0 }; k.wet = true; }
    }
    setupScene() {
      const at = this.S.truman && this.S.truman.at, gone = at && this.bd.grid[at[0]][at[1]].b;
      super.setupScene();
      if (this.who === 'bomi') this.who = 'nuri';    // 봄이는 일하는 동작·도착 소리가 없어 누리 것을 씀 (목록 얼굴은 봄이)
      const bd = this.bd; if (!this.hasBound) return;
      if (this.tr) this.trCell.b = null;             // 판을 다시 깔았을 때도 트루먼 칸은 비움
      if (gone && gone.sp) { const L = bd.giftCells(); if (L.length) { const [r, c] = pick(L); bd.grid[r][c].b.sp = gone.sp; } } // 시작 선물이 그 칸에 있었으면 옮김
      const n = (this.S.mix || {}).fake || 0;
      for (const b of this.normal().slice(0, n)) b.fake = true;
      const gift = bd.giftCells;                     // 가짜는 특수 블록이 되지 않음 (4장과 같음)
      bd.giftCells = function (avoid) { return gift.call(this, avoid).filter(([r, c]) => !this.grid[r][c].b.fake); };
      if (n) bd.lightRisk = (h) => { const L = h.cells.map(([r, c]) => bd.cell(r, c)?.b).filter(Boolean); return !L.some((b) => b.sp) && L.some((b) => b.fake); };
      bd.cellLook = (c, k, x, y, cs) => {
        const q = k.stoneAt == null ? 1 : (this.t - k.stoneAt) / 0.2; if (q < 0) return;
        H.drawFit(c, H.img(k.look), x + cs / 2 + (q < 1 ? Math.sin(q * 30) * 2 * (1 - q) : 0), y + cs / 2, cs - 3, cs - 3);
      };
      // 차례의 결과를 다 보여 준 뒤에 섞기와 다음 이동
      bd.beforeShuffle = null;
      const after = bd.afterMove;
      bd.afterMove = async () => { this.endTurn(); if (this.fxT > 0) await bd.tw.wait(this.fxT); await after.call(bd); };
    }
    get trCell() { return this.bd.grid[this.tr[0]][this.tr[1]]; }
    put(r, c) { const k = this.bd.grid[r][c]; k.b = null; k.wet = true; k.truman = true; this.tr = [r, c]; }
    normal() { return H.util.shuffle(this.bd.grid.flat().filter((k) => k.b && !k.wet && !k.debris && !k.b.sp && !k.b.fake).map((k) => k.b)); }
    get fakeN() { return this.bd.grid.flat().filter((k) => k.b && k.b.fake).length; }

    // ---------- 묶인 칸 · 가짜 ----------
    isBound(r, c) { const k = this.bd.cell(r, c); return !!(k && (k.web || k.seed)); }
    freeCell(r, c, wait = 0) {
      const k = this.bd.grid[r][c];
      if (wait) this.late.push({ r, c, web: !!k.web, dmg: k.seed && k.seed.dmg, until: this.t + wait });
      this.freeFx.push({ r, c, t: -wait, dur: 0.3, img: k.web ? 'web52_torn' : 'sprout53_break' });
      k.web = k.seed = null; k.wet = false;
      if (!wait) this.bump(r, c);
    }
    // 새싹은 옆에서 두 번(의료 블록이면 한 번), 거미줄은 한 번이고 부품 블록이면 맞닿은 실이 한 칸 더 풀림
    releaseTouched(list) {
      let n = 0; const more = [];
      for (const q of list) {
        if (!this.isBound(q.r, q.c)) continue;
        const k = this.bd.grid[q.r][q.c], s = k.seed;
        if (s && !q.med && !s.dmg) { s.dmg = 1; continue; }
        if (k.web && q.parts) more.push(q);
        this.freeCell(q.r, q.c); n++;
      }
      for (const q of more) {
        const nb = DIRS.map(([dr, dc]) => [q.r + dr, q.c + dc]).filter(([r, c]) => this.bd.cell(r, c)?.web);
        if (nb.length) { this.freeCell(...pick(nb)); n++; }
      }
      return n;
    }
    // match 신호 안: 옆 칸 돌 목록이 이미 정해진 뒤라 방금 굳은 가짜는 이 묶음으로 부서지지 않음
    noteMatch(groups) {
      const bd = this.bd; let fooled = 0, caught = 0;
      for (const g of groups || []) for (const [r, c] of g.cells) for (const [dr, dc] of DIRS) {
        const rr = r + dr, cc = c + dc; if (!this.isBound(rr, cc)) continue;
        const q = this.touched.get(K(rr, cc)) || { r: rr, c: cc };
        q.med = q.med || g.color === 'medical'; q.parts = q.parts || g.color === 'parts';
        this.touched.set(K(rr, cc), q);
      }
      for (const g of groups || []) for (const [r, c] of g.cells) { const k = bd.grid[r][c]; if (k.b && k.b.fake) { this.harden(r, c); fooled++; } }
      for (const g of groups || []) for (const [r, c] of g.cells) for (const [dr, dc] of g.color === 'energy' ? AROUND : DIRS) {
        const b = bd.cell(r + dr, c + dc)?.b; if (b && b.fake) { b.fake = false; caught++; }
      }
      if (fooled) H.sfx.play('thud'); if (caught) H.sfx.play('chime');
    }

    // ---------- 칸 바꾸기 ----------
    // 있던 블록은 wait초 뒤에 사라지는 모습으로 남겨 둠
    ghost(b, r, c, wait) {
      const bd = this.bd, g = { ghost: b }; b.x = c; b.y = r; bd.fx.push(g);
      bd.tw.wait(wait).then(() => bd.tw.to(b, { s: 0.1, a: 0 }, 0.12)).then(() => { const i = bd.fx.indexOf(g); if (i >= 0) bd.fx.splice(i, 1); });
    }
    harden(r, c, wait = 0) {
      const k = this.bd.grid[r][c]; if (wait && k.b) this.ghost(k.b, r, c, wait);
      k.b = null; k.debris = k.debrisMax = 1; k.look = STONE; k.stoneAt = this.t + wait;
      this.puffs5.push({ r, c, t: -wait }); this.log.stones++;
    }
    // 새 블록: 바로 세 개가 이어지지 않는 색
    fresh(r, c, wait = 0) {
      const bd = this.bd, k = bd.grid[r][c], cols = H.util.shuffle(bd.st.colors.slice());
      if (k.debris && wait) this.late.push({ r, c, stone: true, until: this.t + wait });
      k.debris = 0; k.look = null; k.stoneAt = null;
      const b = k.b = bd.newBlock(cols[0], r, c);
      for (const q of cols) { b.color = q; if (!this.inGroup(r, c)) break; }
      if (wait) { b.a = 0; bd.tw.wait(wait).then(() => { b.a = 1; b.s = 0.4; return bd.tw.to(b, { s: 1 }, 0.2, { ease: 'outBack' }); }); }
    }
    inGroup(r, c) { return this.bd.findGroups().some((g) => g.cells.some((q) => q[0] === r && q[1] === c)); }
    // 트루먼이 대신 모으는 칸 하나
    gather(r, c, wait) {
      const k = this.bd.cell(r, c); if (!k || k.truman) return false;
      if (this.isBound(r, c)) { this.freeCell(r, c, wait); return true; }
      if (k.debris > 0) { this.fresh(r, c, wait); return true; }
      if (!k.b || k.b.sp) return false;
      const b = k.b, n = this.flies.length;
      this.ghost(b, r, c, wait); k.b = null;
      Part5Site.prototype.onBoard.call(this, 'clear', { r, c, color: b.color });
      for (const f of this.flies.slice(n)) f.delay += wait;
      this.fresh(r, c, wait); this.log.help++;
      return true;
    }
    cross() {
      const [r, c] = this.tr, from = this.t + this.fxT, cells = [];
      this.fxT += PULL;
      for (const [a, b] of DIRS) if (this.gather(r + a, c + b, this.fxT)) cells.push([r + a, c + b]);
      if (!cells.length) return;
      this.pulls.push({ r, c, cells, at: from });
      this.helpT = 1 + this.fxT; this.later(from - this.t, 'chime');
    }
    later(sec, name) { this.bd.tw.wait(Math.max(0, sec)).then(() => { if (!this.frozen) H.sfx.play(name); }); }

    // ---------- 트루먼 ----------
    onBoard(name, d) {
      if (!this.frozen && !this.first) {
        if (name === 'match') this.first = (d.groups || []).flatMap((g) => g.cells);
        if (name === 'special') this.first = [[d.r, d.c]];
      }
      if (!this.frozen && this.aim != null && !this.S.truman && name === 'match' && d.groups.some((g) => g.cells.some(([, c]) => c === this.aim))) this.lit = true;
      super.onBoard(name, d);
    }
    follow() {
      const F1 = this.first, bd = this.bd; if (!this.tr || !F1 || !F1.length) return;
      const [r, c] = this.tr, mode = this.S.truman.mode;
      if (mode !== 'help' && F1.some(([a, b]) => Math.abs(a - r) + Math.abs(b - c) === 1)) { this.log.stay++; this.eyes.push({ r, c, t: 0 }); return; }
      const cr = F1.reduce((a, q) => a + q[0], 0) / F1.length, cc = F1.reduce((a, q) => a + q[1], 0) / F1.length;
      const dr = Math.abs(cr - r) < 0.5 ? 0 : Math.sign(cr - r), dc = Math.abs(cc - c) < 0.5 ? 0 : Math.sign(cc - c);
      const to = [[dr, dc], [0, dc], [dr, 0]].map(([a, b]) => [r + a, c + b]).find(([a, b]) => { if (a === r && b === c) return false; const k = bd.cell(a, b); return k && k.b && !k.b.sp && !bd.fixed(a, b); });
      if (!to) { this.log.stay++; if (mode === 'help') this.cross(); return; }
      this.log.moves++;
      const old = bd.grid[r][c], b = bd.grid[to[0]][to[1]].b, stone = mode === 'stone' || (mode === 'alt' && this.altN++ % 2 === 0);
      old.truman = false; old.wet = false;
      this.put(...to);
      this.slide = { from: [r, c], at: this.t }; this.fxT += SLIDE; H.sfx.play('tap');
      if (stone) { this.ghost(b, to[0], to[1], 0.12); this.harden(r, c); this.stoneT = 1; H.sfx.play('thud'); return; }
      old.b = b; b.x = to[1]; b.y = to[0]; bd.tw.to(b, { x: c, y: r }, SLIDE, { ease: 'inOutQuad' });
      if (mode !== 'shield') this.cross();
    }
    // 저절로 이어진 묶음은 터뜨리지 않고 한 블록의 색을 바꿈
    unmatch() {
      const bd = this.bd;
      for (let i = 0; i < 40; i++) {
        const g = bd.findGroups()[0]; if (!g) return;
        const [r, c] = pick(g.cells), b = bd.grid[r][c].b, was = b.color;
        for (const q of H.util.shuffle(bd.st.colors.filter((x) => x !== was))) { b.color = q; if (!this.inGroup(r, c)) break; }
        b.fake = false;
      }
    }
    soften() {
      const bd = this.bd;
      for (let i = 0; i < 49 && !bd.findMoves(1).length; i++) {
        const L = []; bd.grid.forEach((row, r) => row.forEach((k, c) => { if (k.debris > 0) L.push([r, c]); }));
        if (!L.length) return;
        const [r, c] = pick(L); this.fresh(r, c); this.bump(r, c); if (!i) H.sfx.play('crack');
      }
    }

    // ---------- 코어 ----------
    // 판이 멈춘 뒤: 묶인 칸 풀기 → 트루먼 한 칸 → 남은 차례 −1 → 빛 → 새 줄 → 맞출 곳이 없으면 돌을 하나씩 새 블록으로
    endTurn() {
      if (this.frozen) return;
      this.fxT = 0;
      const turn = this.turnOn;
      super.endTurn();
      if (!turn && this.hasBound) { this.first = null; if (this.lit) this.lampBlock(); this.unmatch(); this.soften(); }
    }
    nextTurn() {
      this.follow(); this.first = null;
      if (this.S.aim) this.coreTurn();
      this.unmatch(); this.soften();
    }
    coreTurn() {
      const A = this.S.aim;
      if (this.goalFull()) { this.aim = null; this.lit = false; return; }
      if (!this.startedMove) { this.startedMove = true; this.aimLeft = A.every; this.newAim(); return; }
      if (this.lit) { this.lampBlock(); return; }
      if (--this.aimLeft > 0) return;
      const col = this.aim, at = this.fxT, safe = !!this.tr && this.tr[1] === col;
      this.beams.push({ c: col, at: this.t + at, safe, row: safe ? this.tr[0] : this.bd.R - 1 });
      this.later(at, 'boom'); this.fxT += BEAM; this.oldAim = { c: col, until: this.t + this.fxT };
      if (safe) {
        this.log.block++; this.lampT = 0;
        for (let r = 0; r < this.bd.R; r++) this.gather(r, col, this.fxT);
        this.word(this.T.blocked, this.tr[0], col, this.fxT); this.later(this.fxT, 'chime'); this.later(this.fxT + 0.12, 'chime');
      } else {
        this.log.miss++;
        const L = H.util.shuffle(this.bd.grid.map((row, r) => [row[col], r]).filter(([k]) => k.b && !k.b.sp && !k.wet && !k.debris));
        for (const [, r] of L.slice(0, A.stones)) this.harden(r, col, this.fxT);
        this.later(this.fxT, 'thud');
      }
      this.aimLeft = A.every;
      if (this.goalFull()) this.aim = null; else this.newAim();
    }
    // 184판: 겨눈 줄 안에서 맞춤 → 등불이 켜지며 빛이 흩어짐
    lampBlock() {
      this.lit = false; this.log.block++; this.lampT = 0.9;
      this.word(this.saidFirst ? this.T.blocked : this.T.guard, 1.6, this.saidFirst ? this.aim : 3, 0); this.saidFirst = true;
      H.sfx.play('chime');
      this.aimLeft = this.S.aim.every;
      if (this.goalFull()) this.aim = null; else this.newAim();
    }
    newAim() {
      const L = [];
      for (let c = 0; c < this.bd.C; c++) { const d = this.tr ? Math.abs(c - this.tr[1]) : c === this.aim ? 0 : 1; if (d >= 1 && d <= this.S.aim.reach) L.push(c); }
      this.aim = pick(L); this.later(this.fxT, 'radio');
    }
    word(text, r, c, wait) { this.words.push({ text, r, c, t: -wait }); }

    // ---------- 진행 ----------
    onArrive() {
      if (this.id === 183 && !this.halfDone && this.progressK() >= 0.5 && !this.goalDone()) { this.halfDone = true; this.halfI = 0; this.halfT = 0; H.sfx.play('radio'); }
    }
    nextHalf() { this.halfT = 0; if (++this.halfI >= this.T.half183.length) this.halfI = -1; }
    onTap(x, y) {
      if (this.halfI >= 0) { this.nextHalf(); return true; }
      return super.onTap ? super.onTap(x, y) : false;
    }
    drawTop(c) {
      super.drawTop(c);
      if (this.halfI >= 0 && this.zoom.k <= 0 && !this.boardOff) H.p5siteCut.drawLine(c, this.T.half183[this.halfI], this.halfT, this.t, { y: 288 });
    }
    update(dt, active) {
      super.update(dt, active);
      const t = this.t;
      for (const key of ['eyes', 'words', 'puffs5']) for (const f of this[key]) f.t += dt;
      this.eyes = this.eyes.filter((f) => f.t < 0.5);
      this.words = this.words.filter((f) => f.t < 1.1);
      this.puffs5 = this.puffs5.filter((f) => f.t < 0.35);
      this.pulls = this.pulls.filter((f) => t < f.at + PULL + 0.15);
      this.beams = this.beams.filter((f) => t < f.at + BEAM + 0.3);
      this.late = this.late.filter((f) => t < f.until);
      if (this.halfI >= 0) { this.halfT += dt; if (this.halfT >= 3.2 || this.frozen) this.nextHalf(); }
      if (this.slide && t > this.slide.at + SLIDE + 0.1) this.slide = null;
      for (const key of ['stoneT', 'helpT', 'lampT']) if (this[key] > 0) this[key] = Math.max(0, this[key] - dt);
    }
    flyTarget(d) {
      const col = d && d.color;
      switch (this.id) {
        case 178: return { x: 230, y: 224 };
        case 179: return col === 'material' ? { x: 204, y: 190 } : { x: 260, y: 170 };
        case 180: return { x: 292, y: 126 };
        case 181: return { x: 300, y: 152 };
        case 182: return { x: 301, y: 149 };
        case 183: return { x: 204, y: 110 };
        case 184: return { x: 248, y: 170 };
        default: return { x: 150, y: 200 };
      }
    }

    // ---------- 장면 ----------
    drawBgs(c) {
      super.drawBgs(c);
      if (this.buildCur <= 0) return;
      if (this.id === 184) { drawLamps(c, this.buildCur); return; }
      if (this.id !== 178 && this.id !== 179) return;
      c.save(); c.beginPath(); c.rect(0, -80, this.buildAt(this.id === 178 ? PATH_X : HOME_X), 900); c.clip();
      bgAt(c, this.id === 178 ? 'p5c5_village_fence' : 'p5c5_village_day', LIFT); c.restore();
    }
    drawActors5(c) {
      const t = this.t, id = this.id;
      if (id === 178) { man(c, 'sol55_pave', 194, 54, 232); man(c, 'bomi55_pebble', 256, 42, 232); }
      if (id === 179) { if (this.buildCur >= 3) man(c, 'daon51_wall_raise', 204, 80); else man(c, 'daon55_frame_carry', 204, 80); man(c, 'neoul2_idle', 276, 76); man(c, 'nuri2_idle', 316, 74); }
      if (id === 180) {
        man(c, this.stoneT > 0 ? 'truman55_hammer_copy' : 'truman55_wave_copy', 292, 152, 226);
        fig(c, this.progressK() >= 0.7 ? 'village55_fence_mended' : 'village55_fence_broken', 252, 232, 24);
        man(c, 'sol55_wave', 178, 70); man(c, 'bomi55_wave', 214, 46);
      }
      if (id === 181) { man(c, this.helpT > 0 ? 'truman55_watch' : 'truman55_realize', 304, 148); man(c, 'nuri55_touch', 176, 74); man(c, 'neoul55_offer_wrench', 226, 76); }
      if (id === 182) { man(c, 'truman55_carry_beam', 298, 150); man(c, 'sol55_gently', 176, 66); man(c, 'bomi55_flower', 222, 50); }
      if (id === 183 || id === 184) drawCore(c, id === 184 && this.goalDone() ? 'core55_break' : (this.aim != null && this.aimLeft === 1) || this.beams.length ? 'core55_aim' : 'core55_wait', t);
      if (id === 183) {
        const y = 168 + Math.sin(t * 2) * 2; glow(c, 204, y - 58, 40, '255,205,90', this.beams.some((b) => b.safe) ? 0.9 : 0.25);
        fig(c, 'truman55_shield', 204, y, 114);
        man(c, 'daon55_wind_guard', 178, 76); man(c, 'sol55_radio_wind', 226, 64); man(c, 'nuri2_idle', 266, 72); man(c, 'neoul2_idle', 306, 74);
      }
      if (id === 184) {
        if (this.lampT > 0) for (const [x, y] of LAMPS) glow(c, x, y - 14, 46, '255,215,110', 0.9 * Math.sin(this.lampT / 0.9 * Math.PI));
        man(c, 'daon51_home', 182, 78); man(c, 'sol55_lantern_hang', 238, 72); man(c, 'bomi55_wave', 280, 46);
      }
      if (id === 185) {
        man(c, 'truman55_repaired_wave', 316, 148); man(c, 'nuri55_feast_pot', 70, 72); man(c, 'neighbor55_baker', 118, 72);
        man(c, 'neoul2_idle', 160, 76); man(c, 'daon51_home', 198, 78); man(c, 'sol55_wave', 236, 66); man(c, 'bomi55_wave', 266, 44);
      }
    }
    status(c) {
      if (this.S.buildBar) this.drawBuildBar(c);
      else if (this.id === 183) this.drawCount(c, this.T.gauge, this.T.times(this.log.block));
      else if (this.T.mood[this.id]) { panel(c, 8, 206, 140, 24); D.text(c, this.T.mood[this.id], 78, 218, [11.5, 800], '#fff3cf', 'center'); }
    }

    // ---------- 판 위 ----------
    drawBound(c, B) {
      const s = B.cell, X = (q) => B.x + (q + 0.5) * s, Y = (r) => B.y + (r + 0.5) * s, t = this.t, bd = this.bd;
      const old = this.oldAim && t < this.oldAim.until ? this.oldAim : null, col = old ? old.c : this.aim, showAim = col != null && !this.frozen;
      if (showAim) {
        const safe = !!this.tr && this.tr[1] === col, blink = !old && this.aimLeft === 1 && Math.floor(t * 5) % 2 === 0;
        c.save(); if (blink) c.globalAlpha *= 0.55; drawColumn(c, B.x + col * s, B.y, s, s * bd.R, safe); c.restore();
      }
      const web = (r, q) => H.drawFit(c, H.img((r + q) % 2 ? 'web52_bound_b' : 'web52_bound_a'), X(q), Y(r), 45, 45);
      const seed = (r, q, dmg) => drawSeedCell(c, dmg ? 'damaged' : 'sprout', X(q), Y(r), s);
      c.save(); c.beginPath(); c.rect(B.x - 2, B.y - 2, bd.C * s + 4, bd.R * s + 4); c.clip();
      bd.grid.forEach((row, r) => row.forEach((k, q) => {
        if (k.web) web(r, q);
        if (k.seed) seed(r, q, k.seed.dmg);
        const b = k.b; if (b && b.fake && b.a > 0) drawFake(c, B.x + (b.x + (b.hx || 0) + (b.gx || 0) + 0.5) * s, B.y + (b.y + (b.hy || 0) + (b.gy || 0) + 0.5) * s, s * (b.s || 1), t);
      }));
      c.restore();
      for (const f of this.late) { if (f.stone) H.drawFit(c, H.img(STONE), X(f.c), Y(f.r), s - 3, s - 3); else if (f.web) web(f.r, f.c); else seed(f.r, f.c, f.dmg); }
      for (const f of this.freeFx) if (f.t >= 0) { const k = f.t / f.dur, z = 45 * mix(1, 1.25, k); H.drawFit(c, H.img(f.img), X(f.c), Y(f.r), z, z, 0, 1 - k); }
      for (const f of this.puffs5) if (f.t >= 0) { // 돌이 생기는 먼지
        const k = f.t / 0.35; c.save(); c.globalAlpha *= 0.6 * (1 - k); c.fillStyle = '#d9c9ac';
        for (let i = 0; i < 7; i++) { const a = i / 7 * Math.PI * 2; c.beginPath(); c.arc(X(f.c) + Math.cos(a) * mix(12, 27, k), Y(f.r) + 8 + Math.sin(a) * mix(7, 16, k), mix(5, 2.5, k), 0, Math.PI * 2); c.fill(); }
        c.restore();
      }
      if (this.tr) this.drawTruman(c, X, Y);
      for (const b of this.beams) if (t >= b.at) this.drawBeam(c, b, X, Y);
      if (showAim && !old) this.drawTurnLabels(c, B, [[0, col]], this.aimLeft);
      for (const w of this.words) {
        if (w.t < 0) continue;
        const y = Math.max(B.y + 12, Y(w.r) - 14 - 16 * smooth(w.t / 0.5));
        c.save(); c.globalAlpha *= clamp((1.1 - w.t) / 0.25); c.font = '900 15px ' + H.ui.font; c.textAlign = 'center'; c.textBaseline = 'middle'; c.lineJoin = 'round';
        const half = c.measureText(w.text).width / 2 + 4, x = Math.max(B.x + half, Math.min(B.x + bd.C * s - half, X(w.c)));
        c.lineWidth = 4; c.strokeStyle = '#10251a'; c.strokeText(w.text, x, y); c.fillStyle = '#7dffa0'; c.fillText(w.text, x, y); c.restore();
      }
    }
    drawTruman(c, X, Y) {
      const t = this.t, mode = this.S.truman.mode, S = this.slide; let [r, q] = this.tr, sy = 1;
      if (S) {
        const k = (t - S.at) / SLIDE;
        if (k < 1) { const e = smooth(k); r = mix(S.from[0], r, e); q = mix(S.from[1], q, e); } else sy = 1 - 0.14 * Math.sin(clamp((k - 1) * SLIDE / 0.1) * Math.PI); // 도착하면 살짝 눌림
      }
      const x = X(q), y = Y(r);
      if (mode === 'help' || mode === 'shield') glow(c, x, y, 40, '255,205,90', 0.5);
      for (const p of this.pulls) if (t >= p.at) { // 네 칸에서 금빛 선
        const k = clamp((t - p.at) / PULL), a = clamp((p.at + PULL + 0.15 - t) / 0.15);
        c.save(); c.globalAlpha *= a; c.lineCap = 'round';
        for (const [a1, b1] of p.cells) for (const [w, color] of [[7, 'rgba(255,205,90,0.45)'], [3, '#ffe9a0']]) {
          c.lineWidth = w; c.strokeStyle = color; c.beginPath(); c.moveTo(X(b1), Y(a1)); c.lineTo(mix(X(b1), X(p.c), k), mix(Y(a1), Y(p.r), k)); c.stroke();
        }
        c.restore();
      }
      c.save(); c.translate(x, y + 25 * (1 - sy)); c.scale(2 - sy, sy); drawTile(c, mode, 0, 0); c.restore();
      if (mode === 'alt' && !this.frozen) drawNext(c, this.altN % 2 === 0, x + 17, y - 17);
      for (const e of this.eyes) { // 지켜봄
        c.save(); c.globalAlpha *= clamp((0.5 - e.t) / 0.15) * clamp(e.t / 0.08); c.translate(x, y - 27); c.lineWidth = 1.8; c.strokeStyle = '#1a1422';
        c.beginPath(); c.moveTo(-11, 0); c.quadraticCurveTo(0, -10, 11, 0); c.quadraticCurveTo(0, 10, -11, 0); c.closePath(); c.fillStyle = '#fff8e8'; c.fill(); c.stroke();
        c.beginPath(); c.arc(0, 0, 3.6, 0, Math.PI * 2); c.fillStyle = '#5a3aa0'; c.fill(); c.restore();
      }
    }
    // 장면의 코어 → 판의 그 줄. 0.25초에 내려오고 0.3초에 사라짐
    drawBeam(c, b, X, Y) {
      const k = clamp((this.t - b.at) / BEAM), a = clamp((b.at + BEAM + 0.3 - this.t) / 0.3), x = X(b.c), top = Y(0) - 23, end = b.safe ? Y(b.row) - 18 : Y(b.row) + 23;
      const p1 = clamp(k / 0.45), p2 = clamp((k - 0.45) / 0.55);
      c.save(); c.globalAlpha *= a; c.lineCap = 'butt'; c.lineJoin = 'round';
      for (const [w, color] of [[24, 'rgba(120,150,255,0.35)'], [12, 'rgba(190,170,255,0.75)'], [4.5, '#ffffff']]) {
        c.lineWidth = w; c.strokeStyle = color; c.beginPath(); c.moveTo(CORE.x - 14, CORE.y + 8); c.lineTo(mix(CORE.x - 14, x, p1), mix(CORE.y + 8, top, p1)); if (p2 > 0) c.lineTo(x, mix(top, end, p2)); c.stroke();
      }
      c.restore();
      if (b.safe && k >= 1) glow(c, x, Y(b.row) - 10, 60, '255,215,110', 0.95 * a);
    }
    missionDef() {
      const res = super.missionDef(); if (this.id !== 183) return res;
      const keys = Object.keys(this.S.pair);         // 목표 넷: 막대에는 그림과 남은 수만
      res.goalIcon = (c, x, y, s) => H.goalDraw.drawAnyBlocks(c, x, y, s);
      res.drawGoalBand = (c, R) => H.goalDraw.drawGoalItems(c, R, keys.map((k) => { const n = this.S.pair[k] - (this.received[k] || 0); return { icon: k, text: n > 0 ? String(n) : '✓', color: n > 0 ? '#fff4da' : '#7fff94' }; }));
      return res;
    }
  }
  H.p5trumanArt = { ICONS, drawIcon, drawStrip, man, glow, drawCore, drawLamps, LIFT, F };
  H.modes.p5ch5 = Part5Ch5;
})();
