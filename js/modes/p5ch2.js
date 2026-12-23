// 5부 2장 · 집을 짓는 실 (스테이지 156~162): 짓기 막대 · 거미줄.
// 위쪽 Part5Site는 2장과 3장이 함께 쓰는 바탕: 짓기 3칸, "블록 하나 + 아무 블록" 목표, 막힌 칸(cell.wet)의 풀기 순서와 막힌 판 풀기.
(function () {
  const H = window.HG, D = H.ui.draw, base = H.modes.p2.prototype;
  const { panel, bar, clamp, mix } = H.p3ch1Art;
  const DIRS = [[1, 0], [-1, 0], [0, 1], [0, -1]];
  const K = (r, c) => r * 100 + c;
  const { pick } = H.util;
  const smooth = (k) => { k = clamp(k); return k * k * (3 - 2 * k); };

  function fig(c, key, x, foot, h, flip = false, a = 1) {
    const im = H.img(key); if (!im) return;
    const w = h * im.width / im.height;
    c.save(); c.translate(x, foot); c.globalAlpha *= a; if (flip) c.scale(-1, 1);
    c.drawImage(im, -w / 2, -h, w, h); c.restore();
  }
  function bgAt(c, key, lift) {
    const im = H.img(key); if (!im) return;
    if (bgAt.full && !bgAt.moved) { c.translate(0, lift); bgAt.moved = lift; } // 수정 42. 컷신: 올린 만큼 장면을 통째로 내림 (한 장면에서 한 번만)
    c.drawImage(im, 0, -lift, 360, im.height * 360 / im.width);
  }
  // 머리 위 이름 + 막대
  function nameBar(c, name, x, y, k, w = 40) {
    c.save();
    c.font = '800 10px ' + H.ui.font; c.textAlign = 'center'; c.textBaseline = 'middle';
    c.lineWidth = 3; c.strokeStyle = '#1a1422'; c.lineJoin = 'round'; c.strokeText(name, x, y - 7);
    c.fillStyle = '#fff3cf'; c.fillText(name, x, y - 7);
    c.restore();
    bar(c, x - w / 2, y, w, 6, k, '#78dc8c');
  }
  // 하얀 실 한 가닥 (4-4: #FAF4E4 1.6 + 외곽선 #32231A 2.8)
  function thread(c, x0, y0, x1, y1) {
    c.save(); c.lineCap = 'round';
    c.beginPath(); c.moveTo(x0, y0); c.lineTo(x1, y1);
    c.lineWidth = 2.8; c.strokeStyle = '#32231A'; c.stroke();
    c.lineWidth = 1.6; c.strokeStyle = '#FAF4E4'; c.stroke();
    c.restore();
  }

  // ================= 2장·3장 공용 바탕 =================
  class Part5Site extends H.modes.PuzzleChapter {
    static boardAt() { return { x: 15, y: 284, cell: 46, rows: 7, cols: 7 }; }
    static prepare(st) {
      Object.assign(st.tools, { x: [247, 291, 335], y: 258, d: 32, teach: null, start: { wrench: 0, pump: 0, shuffle: 0 } });
      if (H.cutinCfg?.toolFace) H.cutinCfg.toolFace[st.id] = st.who + '2_face_1';
    }
    get T() { return H.text.p5ch2; }
    get scene() { return { x: 0, y: 0, w: 360, h: 240 }; }
    get dimLight() { return null; }

    setupScene() {
      this.id = this.st.id;
      this.hero = { x: 180, foot: this.footY, h: 70, img: '', q: 0 };
      this.crowds = [];
      this.bubbleY = 104;
      this.splitFlights = true;
      // "블록 하나 + 아무 블록" 목표
      const S = this.S;
      this.mainAny = S.partsAny ? { key: 'parts', need: S.partsAny.parts, any: S.partsAny.any }
        : S.medAny ? { key: 'medical', need: S.medAny.medical, any: S.medAny.any }
        : S.energyAny ? { key: 'energy', need: S.energyAny.energy, any: S.energyAny.any }
        : S.matAny ? { key: 'material', need: S.matAny.material, any: S.matAny.any } : null;
      this.mainGot = 0; this.mainPending = 0; this.anyGot = 0; this.anyPending = 0;
      // 짓기 칸
      this.buildStage = 0; this.buildCur = 0; this.slotPop = [0, 0, 0];
      // 차례
      this.startedMove = false; this.turnOn = false;
      this.touched = new Map(); this.toolFree = [];
      this.flashT = 0;
      this.freeFx = [];
      this.setupBound();
      this.ensureMoves();
      this.bd.beforeShuffle = () => this.endTurn();
      this.bd.wrenchBoundOk = (r, c) => this.isBound(r, c);
      this.bd.wrenchBoundHit = (r, c) => { if (!this.isBound(r, c)) return false; this.toolFree.push([r, c]); return true; };
    }
    setupBound() {}
    get hasBound() { return false; }
    // 처음부터 막힌 칸 때문에 맞출 곳이 없으면 판을 다시 깐다
    ensureMoves() {
      for (let i = 0; i < 20 && !this.bd.findMoves(1).length; i++) {
        this.bd.fillInitial();
        if (this.bd.placeStartGifts) this.bd.placeStartGifts();
      }
    }

    // ---------- 목표 ----------
    done() {
      const m = this.mainAny;
      return m ? Math.min(m.need, this.mainGot) + Math.min(m.any, this.anyGot) : super.done();
    }
    goalDone() {
      const m = this.mainAny;
      if (m) return this.mainGot >= m.need && this.anyGot >= m.any;
      if (this.S.pair) return Object.keys(this.S.pair).every((k) => (this.received[k] || 0) >= this.S.pair[k]);
      return this.done() >= this.S.need;
    }
    // 날아가는 중인 블록까지 세어 목표가 찼는지 (11장: 목표를 다 채운 차례에는 새 실·새 씨앗이 오지 않음)
    goalFull() {
      const m = this.mainAny;
      if (m) return this.mainGot + this.mainPending >= m.need && this.anyGot + this.anyPending >= m.any;
      if (this.S.pair) return Object.keys(this.S.pair).every((k) => (this.received[k] || 0) + (this.pending[k] || 0) >= this.S.pair[k]);
      return !this.needMore();
    }
    accepts(col) { return this.mainAny ? true : super.accepts(col); }
    hintPref(cells, colors) {
      if (cells.some(([r, c]) => DIRS.some(([dr, dc]) => this.isBound(r + dr, c + dc)))) return true;
      const m = this.mainAny;
      if (m) return this.mainGot < m.need && colors.includes(m.key);
      if (this.S.pair) return colors.some((k) => this.S.pair[k] && (this.received[k] || 0) < this.S.pair[k]);
      return !this.S.any && colors.includes(this.st.block);
    }
    launchMainAny(d) {
      const m = this.mainAny;
      const a = d.color === m.key && this.mainGot + this.mainPending < m.need ? 1 : 0;
      const b = this.anyGot + this.anyPending < m.any ? 1 : 0;
      if (!a && !b) return;
      this.mainPending += a; this.anyPending += b;
      const t = this.flyTarget(d), B = H.layout.board;
      this.flies.push({
        img: 'block_' + d.color, x0: B.x + (d.c + 0.5) * B.cell, y0: B.y + (d.r + 0.5) * B.cell,
        x1: t.x, y1: t.y, k: 0, delay: 0, n: 1, mainAny: [a, b],
      });
    }

    onBoard(name, d) {
      if (this.frozen) return;
      if (name === 'swapOk') this.turnOn = true;
      if (name === 'match' && this.hasBound) this.noteMatch(d.groups);
      if (name === 'clear') this.onClear(d);
      if (this.mainAny && name === 'clear') { this.launchMainAny(d); return; }
      if (this.mainAny && name === 'special') {
        const at = d.other ? [[d.r, d.c], d.other] : [[d.r, d.c]];
        for (const [r, c] of at) this.launchMainAny({ r, c, color: this.bd.cell(r, c)?.b?.color || this.st.block });
        return;
      }
      super.onBoard(name, d);
    }
    onClear() {}
    arrive(f) {
      if (f.mainAny) {
        this.mainPending -= f.mainAny[0]; this.mainGot += f.mainAny[0];
        this.anyPending -= f.mainAny[1]; this.anyGot += f.mainAny[1];
        this.sparkleAt(f.x1, f.y1, 14, 4);
        H.sfx.play('ding');
        this.checkStage();
      } else super.arrive(f);
      this.checkBuild();
      this.onArrive();
    }
    onArrive() {}

    // ---------- 짓기 3칸 (3장) ----------
    buildK() { return this.progressK(); }
    checkBuild() {
      if (!this.S.buildBar) return;
      const n = Math.min(3, Math.floor(this.buildK() * 3 + 1e-6));
      while (this.buildStage < n) {
        this.buildStage++;
        this.slotPop[this.buildStage - 1] = 0.3;
        H.sfx.play('chime');
      }
    }
    // 칸 값(0~3)에 맞는 자리를 표에서 이어 읽음
    buildAt(list) {
      const i = Math.min(2, Math.floor(this.buildCur));
      return mix(list[i], list[i + 1], smooth(this.buildCur - i));
    }

    // ---------- 막힌 칸 공통 (4-1, 4-2, 5-1) ----------
    isBound() { return false; }
    boundCells() {
      const out = [];
      for (let r = 0; r < this.bd.R; r++) for (let c = 0; c < this.bd.C; c++) if (this.isBound(r, c)) out.push([r, c]);
      return out;
    }
    // 이번 차례에 맞춘 묶음 옆의 막힌 칸을 적어 둠 (저절로 이어진 묶음도 셈, 특수 블록이 지운 칸은 이 신호가 없음)
    noteMatch(groups) {
      for (const gr of groups || []) for (const [r, c] of gr.cells) for (const [dr, dc] of DIRS) {
        const rr = r + dr, cc = c + dc;
        if (!this.isBound(rr, cc)) continue;
        const k = K(rr, cc), old = this.touched.get(k);
        this.touched.set(k, { r: rr, c: cc, main: !!(old && old.main) || gr.color === this.st.block });
      }
    }
    // 판이 다 멈춘 뒤 한 번: 풀기 → (퍼지기) → 새 것 → 맞출 곳이 없으면 하나씩 풀기 → (기존 섞기)
    endTurn() {
      if (this.frozen) return;
      const turn = this.turnOn, touched = [...this.touched.values()], tool = this.toolFree;
      this.turnOn = false; this.touched = new Map(); this.toolFree = [];
      if (!this.hasBound) return;
      let n = 0;
      for (const [r, c] of tool) if (this.isBound(r, c)) { this.freeCell(r, c); n++; }
      n += this.releaseTouched(touched);
      if (n) { H.sfx.play('chime'); this.onFreed(n); }
      if (turn) this.nextTurn();
      let guard = 0;
      while (!this.bd.findMoves(1).length && guard++ < 49) {
        const list = this.boundCells(); if (!list.length) break;
        const [r, c] = pick(list);
        this.freeCell(r, c);
        if (guard === 1) H.sfx.play('chime');
      }
    }
    releaseTouched() { return 0; }
    nextTurn() {}
    onFreed() {}
    bump(r, c) {
      const b = this.bd.grid[r][c].b; if (!b) return;
      this.bd.tw.to(b, { s: 1.12 }, 0.1, { ease: 'outQuad' }).then(() => this.bd.tw.to(b, { s: 1 }, 0.12, { ease: 'inQuad' }));
    }

    update(dt, active) {
      super.update(dt, active);
      if (this.buildCur < this.buildStage) this.buildCur = Math.min(this.buildStage, this.buildCur + dt / 0.6);
      for (let i = 0; i < 3; i++) if (this.slotPop[i] > 0) this.slotPop[i] = Math.max(0, this.slotPop[i] - dt);
      if (this.flashT > 0) this.flashT = Math.max(0, this.flashT - dt);
      for (const f of this.freeFx) f.t += dt;
      this.freeFx = this.freeFx.filter((f) => f.t < f.dur);
    }

    // ---------- 그리기 ----------
    drawScene(c) {
      const z = this.zoom.k; // 깬 뒤에는 장면이 화면 전체로 (base.zoomXf와 같은 방식)
      c.save();
      c.beginPath(); c.rect(0, 0, 360, 240 + 400 * z); c.clip();
      if (z > 0) c.translate(0, this.lift * z);
      this.drawBgs(c);
      this.drawActors5(c, z);
      this.drawSparks(c);
      c.restore();
      if (z > 0) return;
      c.fillStyle = '#c9963a'; c.fillRect(0, 240, 360, 3);
      if (!this.boardOff) this.status(c);
    }
    drawBgs(c) { bgAt(c, this.st.bg[0], this.lift); }
    drawActors5() {}
    // 흐린 빛: 배경·거미·민들레·사람 위, 말풍선·막대 아래
    drawDim(c) { if (!this.dimLight) return; c.fillStyle = this.dimLight; c.fillRect(0, -80, 360, 800); }

    get gaugeX() { return 214; } // 장면 막대 왼쪽 끝 (4장은 8)
    drawBuildBar(c) {
      const X = this.gaugeX;
      panel(c, X, 206, 140, 24);
      D.text(c, this.T.bar[this.S.buildBar], X + 9, 218, [11, 800], '#fff3cf', 'left');
      for (let i = 0; i < 3; i++) {
        const w = 22, h = 14, cx = X + 72 + i * 26, on = i < this.buildStage;
        const pop = this.slotPop[i] > 0 ? 1 + Math.sin(this.slotPop[i] / 0.3 * Math.PI) * 0.16 : 1;
        c.save(); c.translate(cx, 218); c.scale(pop, pop);
        D.rr(c, -w / 2, -h / 2, w, h, 4);
        c.fillStyle = on ? '#ffd25a' : 'rgba(255,255,255,0.12)'; c.fill();
        c.strokeStyle = on ? '#fff2b2' : 'rgba(255,240,200,0.45)'; c.lineWidth = 1.4; c.stroke();
        c.restore();
      }
    }
    drawCount(c, name, value) {
      const X = this.gaugeX;
      panel(c, X, 206, 140, 24);
      D.text(c, name, X + 9, 218, [11, 800], '#fff3cf', 'left');
      D.text(c, value, X + 131, 218, [12, 900], '#fff3cf', 'right');
    }
    status(c) { if (this.S.buildBar) this.drawBuildBar(c); }

    // 판 위 층 (블록 위). 판이 밀려날 때 함께 움직임
    drawTop(c) {
      if (super.drawTop) super.drawTop(c);
      if (!this.hasBound || this.zoom.k > 0) return;
      const off = this.boardOff;
      c.save();
      if (off) c.translate(off.x, off.y);
      c.globalAlpha = 1 - clamp(this.cover.a);
      this.drawBound(c, H.layout.board);
      c.restore();
    }
    drawBound() {}
    // 이름표 "▲N차례". 서로 겹치면 아래 것을 칸 아래쪽으로 (11장)
    drawTurnLabels(c, B, cells, n) {
      const w = 52, h = 16, used = [];
      const blink = n === 1 && Math.floor(this.t * 5) % 2 === 0;
      for (const [r, col] of cells.slice().sort((a, b) => a[0] - b[0])) {
        const x = Math.max(B.x, Math.min(B.x + this.bd.C * B.cell - w, B.x + (col + 0.5) * B.cell - w / 2));
        let y = Math.max(B.y, B.y + r * B.cell - h * 0.6);
        if (used.some((u) => Math.abs(u.x - x) < w && Math.abs(u.y - y) < h)) y = Math.min(B.y + this.bd.R * B.cell - h, B.y + (r + 1) * B.cell - h * 0.6);
        used.push({ x, y });
        c.save();
        D.rr(c, x, y, w, h, 5);
        c.fillStyle = blink ? '#fff8e0' : '#2e2118'; c.fill();
        c.strokeStyle = '#fff4d8'; c.lineWidth = 1.4; c.stroke();
        D.text(c, this.T.turns(n), x + w / 2, y + h / 2 + 0.5, [10.5, 900], blink ? '#2e2118' : '#fff4d8', 'center');
        c.restore();
      }
    }

    missionDef() {
      const d = base.missionDef.call(this), card = this.T.cards[this.id];
      d.card = () => card;
      d.tip = () => card.failSub;
      d.near = () => card.fail;
      d.people = null;
      d.labelAt = { x: 8, y: 246, w: 218, h: 25 };
      const res = this.goalBand(d), m = this.mainAny;
      if (m) {
        const item = (icon, got, need) => ({ icon, text: Math.min(got, need) + '/' + need + (got >= need ? '✓' : ''), color: got >= need ? '#7fff94' : '#fff4da' });
        res.cells = (p) => p.board.grid.flatMap((row, r) => row.flatMap((k, c) => (k.b && !k.wet ? [[r, c]] : [])));
        res.label = () => [Math.min(this.mainGot, m.need) + '/' + m.need, Math.min(this.anyGot, m.any) + '/' + m.any];
        res.drawGoalBand = (ctx, R) => H.goalDraw.drawGoalItems(ctx, R, [item(m.key, this.mainGot, m.need), item('any', this.anyGot, m.any)]);
      }
      return res;
    }
  }
  H.p5site = { Part5Site, DIRS, K, fig, bgAt, nameBar, thread, smooth };

  // ================= 2장 =================
  const FRAME_Y = [240, 170, 110, 0];   // 156판: 이 y 아래가 드러남
  const ROOF_X = [0, 120, 240, 360];    // 157판: 이 x 왼쪽이 드러남
  const DOOR_DX = [72, 48, 24, 0];      // 161판: 문 열린 정도
  const RING = { x: 180, y: 153 };
  // 거미 자리와 실 끝 (4-4). mouth = 실이 나오는 곳
  const SPIDER = {
    158: { x: 300, foot: 136, mouth: [300, 128], ends: [[328, 112], [231, 152], [272, 240], [308, 240]] },
    159: { x: 302, foot: 88, mouth: [276, 80], ends: [[231, 148], [132, 116], [214, 240], [258, 240]] },
    161: { x: 262, foot: 88, mouth: [236, 80], ends: [[180, 144], [286, 126], [70, 240], [128, 240], [190, 240]] },
  };
  // 161판 큰 문 (문 자리 안으로 잘라서). 송신기 빨간 불은 lit일 때
  function drawDoor(c, dx, t) {
    c.save();
    c.beginPath(); c.rect(250, 124, 72, 88); c.clip();
    fig(c, 'nest52_transmitter', 281, 184, 46);
    if (Math.floor(t / 0.5) % 2 === 0) {
      const g = c.createRadialGradient(284, 158, 0.5, 284, 158, 7);
      g.addColorStop(0, 'rgba(255,90,70,0.95)'); g.addColorStop(1, 'rgba(255,60,50,0)');
      c.fillStyle = g; c.beginPath(); c.arc(284, 158, 7, 0, Math.PI * 2); c.fill();
    }
    const im = H.img('hangar52_door');
    if (im) {
      const bx = 280 + dx * 0.6, fx = 248 + dx, y = 123;
      c.drawImage(H.scene.darkened('hangar52_door', 0.14), bx, y, 43, 90); // 뒤 문짝 밝기 86%
      c.drawImage(im, fx, y, 43, 90);
    }
    c.restore();
  }
  function drawRing(c, k, glow) {
    c.save(); c.lineCap = 'round';
    if (k > 0) {
      c.beginPath(); c.arc(RING.x, RING.y, 11, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * clamp(k));
      c.lineWidth = 5; c.strokeStyle = 'rgba(120,70,10,0.55)'; c.stroke();
      c.lineWidth = 3; c.strokeStyle = '#ffd25a'; c.stroke();
    }
    if (glow > 0) {
      const g = c.createRadialGradient(RING.x, RING.y, 2, RING.x, RING.y, 34);
      g.addColorStop(0, `rgba(255,225,130,${0.9 * glow})`); g.addColorStop(1, 'rgba(255,210,90,0)');
      c.globalCompositeOperation = 'lighter'; c.fillStyle = g;
      c.beginPath(); c.arc(RING.x, RING.y, 34, 0, Math.PI * 2); c.fill();
    }
    c.restore();
  }

  class Part5Ch2 extends Part5Site {
    get lift() { return 57; }
    get footY() { return 230; }
    get dimLight() { return this.id === 161 ? 'rgba(70,50,120,0.29)' : null; }
    get hasBound() { return !!this.S.web; }

    setupBound() {
      const w = this.S.web;
      this.lineNo = 0;
      this.preview = null;
      this.webLeft = w ? w.every : 0;
      this.shots = [];      // 거미가 쏘는 실 { cells, t }
      this.freedT = 0;      // 159판 정비사가 풀린 뒤 시간
      if (w) for (const line of w.start) this.tie(line);
    }
    isBound(r, c) { const k = this.bd.cell(r, c); return !!(k && k.web); }
    tie(cells) {
      const id = ++this.lineNo;
      cells.forEach(([r, c], i) => { const k = this.bd.grid[r][c]; k.web = { line: id, i }; k.wet = true; });
    }
    freeCell(r, c) {
      const k = this.bd.grid[r][c];
      k.web = null; k.wet = false;
      this.freeFx.push({ r, c, t: 0, dur: 0.3 });
      this.bump(r, c);
    }
    // 닿은 칸이 풀리고, 부품 묶음으로 풀린 칸마다 맞닿은 묶인 칸 하나가 더 풀림
    releaseTouched(list) {
      let n = 0;
      const main = [];
      for (const q of list) if (this.isBound(q.r, q.c)) { this.freeCell(q.r, q.c); n++; if (q.main) main.push(q); }
      for (const q of main) {
        const nb = DIRS.map(([dr, dc]) => [q.r + dr, q.c + dc]).filter(([r, c]) => this.isBound(r, c));
        if (nb.length) { const [r, c] = pick(nb); this.freeCell(r, c); n++; }
      }
      return n;
    }
    pickLine() {
      const L = this.S.web.len, out = [];
      for (let r = 0; r < this.bd.R; r++) for (let c = 0; c < this.bd.C; c++) for (const [dr, dc] of [[0, 1], [1, 0]]) {
        const cells = []; for (let i = 0; i < L; i++) cells.push([r + dr * i, c + dc * i]);
        if (cells.every(([a, b]) => this.bd.inb(a, b) && !this.bd.fixed(a, b))) out.push(cells);
      }
      return out.length ? pick(out) : null;
    }
    nextTurn() {
      const w = this.S.web; if (!w.every) return;
      if (this.goalFull()) { this.preview = null; return; }
      if (!this.startedMove) { this.startedMove = true; this.webLeft = w.every; this.preview = this.pickLine(); return; }
      this.webLeft--;
      if (this.webLeft > 0) { if (!this.preview) this.preview = this.pickLine(); return; }
      this.webLeft = w.every;
      if (this.preview) {
        if (this.boundCells().length + this.preview.length > w.max) return; // 넘으면 묶지 않고 예고를 그대로 둠
        this.tie(this.preview);
        this.shots.push({ cells: this.preview, t: 0 });
      }
      this.preview = this.pickLine();
    }
    onFreed() { if (this.id === 158) this.flashT = 0.8; }
    onClear(d) { if (this.id === 156 && d.color === 'parts') this.flashT = 0.8; }
    buildK() {
      if (this.id !== 161) return this.progressK();
      return (this.received.parts || 0) / this.S.pair.parts;
    }
    medK() { return this.id === 159 ? clamp((this.received.medical || 0) / this.S.pair.medical) : 0; }
    get doorDx() { return this.buildAt(DOOR_DX); }

    update(dt, active) {
      super.update(dt, active);
      for (const s of this.shots) {
        const before = Math.floor((s.t - 0.25) / 0.1); s.t += dt;
        const now = Math.floor((s.t - 0.25) / 0.1);
        if (now !== before && now >= 0 && now < s.cells.length) H.sfx.play('thud');
      }
      this.shots = this.shots.filter((s) => s.t < 0.25 + 0.1 * s.cells.length + 0.15);
      if (this.medK() >= 1) this.freedT += dt;
    }
    flyTarget(d) {
      const col = d && d.color;
      switch (this.id) {
        case 156: return { x: 180, y: 128 };
        case 157: return { x: 180, y: 84 };
        case 158: return { x: 176, y: 186 };
        case 159: return col === 'medical' ? { x: 118, y: 206 } : { x: 250, y: 190 };
        case 160: return { x: 180, y: 190 };
        case 161: return col === 'energy' ? RING : { x: 284, y: 168 };
        default: return RING;
      }
    }

    drawBgs(c) {
      const id = this.id;
      super.drawBgs(c);
      if (id !== 156 && id !== 157) return;
      const key = id === 156 ? 'p5c2_hangar_frame' : 'p5c2_hangar_roof';
      if (this.buildCur <= 0) return;
      c.save(); c.beginPath();
      if (id === 156) { const y = this.buildAt(FRAME_Y); c.rect(0, y, 360, 700 - y); }
      else c.rect(0, -80, this.buildAt(ROOF_X), 800);
      c.clip(); bgAt(c, key, this.lift); c.restore();
    }
    drawSpider(c) {
      const A = SPIDER[this.id]; if (!A) return;
      const t = this.t;
      if (this.id === 158) {
        const down = smooth(t / 0.8), sway = Math.sin(t * Math.PI) * 3 * down; // 천장에서 0.8초에 내려와 2초마다 3px 흔들림
        const y = mix(-10, A.foot, down), x = A.x + sway;
        if (down >= 1) for (const [ex, ey] of A.ends) thread(c, x, y - 22, ex, ey);
        thread(c, A.x, 40, x, y - 64);
        fig(c, 'spider52_hang', x, y, 66);
        return;
      }
      for (const [ex, ey] of A.ends) thread(c, A.mouth[0], A.mouth[1], ex, ey);
      if (this.id === 159 || this.shots.length) fig(c, 'spider52_shoot_left', A.x, A.foot, 36);
      else fig(c, 'spider52_guard_left', A.x, A.foot, 30);
    }
    drawActors5(c, z) {
      const id = this.id, F = this.footY, flash = this.flashT > 0;
      if (id === 156) {
        if (this.buildCur < 3) fig(c, 'hangar52_beam', 180, 112, 56);
        if (flash) fig(c, 'neoul52_tighten_bolt', 120, F, 70); else fig(c, 'neoul52_guide_rope', 120, F, 82);
      } else if (id === 157) {
        fig(c, 'neoul52_lift_glass', 150, F, 88);
        fig(c, 'chief52_winch', 262, F, 84);
      } else if (id === 158) {
        this.drawSpider(c);
        if (flash) fig(c, 'neoul52_cut_thread', 150, F, 80); else fig(c, 'neoul52_touch_thread', 150, F, 84);
      } else if (id === 159) {
        this.drawSpider(c);
        fig(c, 'nuri52_unwind', 66, F, 56);
        const k = this.medK();
        if (k >= 1) {
          const pop = this.freedT < 0.3 ? Math.sin(this.freedT / 0.3 * Math.PI) * 3 : 0;
          fig(c, 'mechanic52_freed', 126, F + 1 - pop, 55);
        } else {
          fig(c, 'mechanic52_bound', 118, F, 54);
          if (z === 0) nameBar(c, this.T.mechanic, 118, F - 63, k);
        }
        fig(c, 'neoul52_cut_thread', 232, F, 80);
      } else if (id === 160) {
        if (this.boundCells().length) fig(c, 'thread52_heap_full', 62, 234, 24);
        else fig(c, 'thread52_heap_small', 62, 234, 14);
        fig(c, 'neoul52_cut_thread', 150, F, 80);
      } else if (id === 161) {
        drawDoor(c, this.doorDx, this.t);
        this.drawSpider(c);
        fig(c, 'chief_crossed', 60, F, 84);
        if (this.buildCur >= 3) fig(c, 'neoul52_tighten_bolt', 214, F, 70); else fig(c, 'neoul52_push_door', 214, F, 72);
        this.drawDim(c);
        drawRing(c, (this.received.energy || 0) / this.S.pair.energy, 0);
      } else if (id === 162) {
        fig(c, 'neoul52_hold_hat', 134, F, 80);
        fig(c, 'daon52_column', 252, F, 82);
      }
    }
    status(c) {
      if (this.S.buildBar) this.drawBuildBar(c);
      else if (this.S.web) this.drawCount(c, this.T.gauge, this.T.cells(this.boundCells().length));
    }

    drawBound(c, B) {
      const s = B.cell, cx = (col) => B.x + (col + 0.5) * s, cy = (r) => B.y + (r + 0.5) * s;
      // 예고 칸: 흰 테두리 1.5 · 흰 칠 15% · 흐린 X자 점선
      if (this.preview && !this.frozen) {
        for (const [r, col] of this.preview) {
          const x = B.x + col * s + 2.5, y = B.y + r * s + 2.5, w = s - 5;
          c.save();
          D.rr(c, x, y, w, w, 6); c.fillStyle = 'rgba(255,255,255,0.15)'; c.fill();
          c.strokeStyle = '#ffffff'; c.lineWidth = 1.5; c.stroke();
          c.globalAlpha *= 0.7; c.setLineDash([5, 5]);
          c.beginPath(); c.moveTo(x + 5, y + 5); c.lineTo(x + w - 5, y + w - 5); c.moveTo(x + w - 5, y + 5); c.lineTo(x + 5, y + w - 5); c.stroke();
          c.restore();
        }
      }
      // 묶인 칸
      const showing = new Map(); // 지금 막 묶이는 칸은 차례가 될 때까지 감춤
      for (const sh of this.shots) sh.cells.forEach(([r, col], i) => showing.set(K(r, col), sh.t >= 0.25 + 0.1 * i));
      const shown = (r, col) => this.isBound(r, col) && showing.get(K(r, col)) !== false;
      const con = H.img('thread52_connector');
      const cells = this.boundCells().filter(([r, col]) => shown(r, col));
      for (const [r, col] of cells) {
        const w = this.bd.grid[r][col].web;
        H.drawFit(c, H.img((r + col) % 2 ? 'web52_bound_b' : 'web52_bound_a'), cx(col), cy(r), 45, 45);
        if (con) for (const [dr, dc] of [[0, 1], [1, 0]]) {
          const q = this.bd.cell(r + dr, col + dc);
          if (!q || !q.web || q.web.line !== w.line || !shown(r + dr, col + dc)) continue;
          c.save(); c.translate(cx(col) + dc * s / 2, cy(r) + dr * s / 2); if (dr) c.rotate(Math.PI / 2);
          c.drawImage(con, -8, -2.5, 16, 5); c.restore();
        }
      }
      // 거미에서 판까지 뻗는 실
      const A = SPIDER[this.id];
      if (A) for (const sh of this.shots) {
        const k = clamp(sh.t / 0.25), i = Math.max(0, Math.min(sh.cells.length - 1, Math.floor((sh.t - 0.25) / 0.1)));
        const [r, col] = sh.cells[i], [mx, my] = A.mouth, end = 0.25 + 0.1 * sh.cells.length;
        c.save(); if (sh.t > end) c.globalAlpha *= clamp(1 - (sh.t - end) / 0.15);
        thread(c, mx, my, mix(mx, cx(col), k), mix(my, cy(r), k));
        c.restore();
      }
      // 풀림: 1.0 → 1.25로 커지며 0.3초에 사라짐
      for (const f of this.freeFx) {
        const k = f.t / f.dur, z = 45 * mix(1, 1.25, k);
        H.drawFit(c, H.img('web52_torn'), cx(f.c), cy(f.r), z, z, 0, 1 - k);
      }
      if (this.preview && !this.frozen) this.drawTurnLabels(c, B, [this.preview[this.preview.length - 1]], this.webLeft);
    }
  }
  H.p5ch2Art = { drawDoor, drawRing, RING, SPIDER };
  H.modes.p5ch2 = Part5Ch2;
})();
