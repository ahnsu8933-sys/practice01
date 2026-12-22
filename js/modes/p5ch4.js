// 5부 4장 · 우리라고 부르는 목소리 (스테이지 170~177): 탑·무전실·확성기 짓기 · 가짜 블록. 바탕은 js/modes/p5ch2.js의 Part5Site.
// 가짜 표시는 칸이 아니라 블록에 붙음: block.fake = 가짜, block.omen = 곧 가짜. 굳은 돌 = 잔해 칸(cell.debris = 1, cell.look).
(function () {
  const H = window.HG, D = H.ui.draw;
  const { clamp, mix } = H.p3ch1Art;
  const { Part5Site, DIRS, bgAt, nameBar, smooth } = H.p5site;
  const AROUND = [...DIRS, [1, 1], [1, -1], [-1, 1], [-1, -1]];
  const STONE = 'fake54_dead_block';
  const WAVE_T = 0.3;                      // 달무리에서 판까지 물결
  const TOWER_Y = [240, 170, 110, 0];      // 170판: 이 y 아래가 드러남
  const ROOM_X = [158, 215, 258, 360];     // 171판: 이 x 왼쪽이 드러남 (무전실이 x 160쯤에서 시작)
  const LAMP = { x: 310, foot: 80, h: 24 };
  const MOON = {
    172: { key: 'moon54_one_ring', x: 222, foot: 136, h: 70, waves: [40, 52, 64, 76] },
    174: { key: 'moon54_one_ring', x: 222, foot: 136, h: 70, waves: [] },
    176: { key: 'moon54_two_rings', x: 196, foot: 140, h: 86, waves: [48, 60, 72, 84, 96] },
  };
  MOON[173] = MOON[172];
  const DIM = { 172: 'rgba(70,40,130,0.22)', 173: 'rgba(70,40,130,0.22)', 174: 'rgba(70,40,130,0.14)', 176: 'rgba(38,22,92,0.47)' };
  const FALL_T = 1.0, AWAY_T = 1.5;        // 174판: 위성이 떨어져 두 번 튐 → 달무리가 물러남

  // 큰 그림을 작게 그리므로(확성기 16, 위성 16) 먼저 부드럽게 줄인 그림을 씀
  function fig(c, key, x, foot, h, flip = false) {
    const im = H.img(key); if (!im) return;
    const w = h * im.width / im.height;
    c.save(); c.translate(x, foot); if (flip) c.scale(-1, 1);
    c.drawImage(H.scene.small(im, w), -w / 2, -h, w, h); c.restore();
  }

  // ---------- 가짜·예고 표시 ----------
  function moonBadge(c, x, y, d) {
    c.save();
    c.beginPath(); c.arc(x, y, d / 2, 0, Math.PI * 2); c.fillStyle = '#3A1C68'; c.fill();
    c.lineWidth = 1.2; c.strokeStyle = '#D7B9FF'; c.stroke();
    // 초승달: 밝은 원에서 오른쪽 위를 가림
    const r = d * 0.34;
    c.beginPath(); c.arc(x - r * 0.08, y + r * 0.08, r, 0, Math.PI * 2); c.fillStyle = '#FFF3C4'; c.fill();
    c.beginPath(); c.arc(x + r * 0.42, y - r * 0.34, r * 0.86, 0, Math.PI * 2); c.fillStyle = '#3A1C68'; c.fill();
    c.restore();
  }
  function drawFake(c, cx, cy, s, t) {
    const w = s - 4, x = cx - w / 2, y = cy - w / 2, g = 0.5 - 0.5 * Math.cos(t / 1.2 * Math.PI * 2);
    c.save();
    D.rr(c, x, y, w, w, s * 0.17); c.fillStyle = 'rgba(178,120,255,0.23)'; c.fill();
    c.lineWidth = 3; c.strokeStyle = '#B278FF'; c.stroke();
    c.globalAlpha *= 0.45 * g; c.lineWidth = 2; c.strokeStyle = '#F0E0FF'; c.stroke();
    c.restore();
    moonBadge(c, x + w - 6 * s / 46, y + 6 * s / 46, 15 * s / 46);
  }
  function drawOmen(c, cx, cy, s, n, t) {
    const w = s - 5, x = cx - w / 2, y = cy - w / 2, blink = n === 1 && Math.floor(t * 5) % 2 === 0;
    c.save();
    D.rr(c, x, y, w, w, s * 0.15); c.setLineDash([6, 4]); c.lineWidth = blink ? 3 : 2; c.strokeStyle = blink ? '#ffffff' : '#D7B9FF'; c.stroke();
    c.setLineDash([]);
    const bx = x + w - 6, by = y + 6;
    c.beginPath(); c.arc(bx, by, 7.5, 0, Math.PI * 2); c.fillStyle = blink ? '#F0E0FF' : '#3A1C68'; c.fill();
    c.lineWidth = 1.2; c.strokeStyle = '#D7B9FF'; c.stroke();
    D.text(c, String(n), bx, by + 0.5, [10.5, 900], blink ? '#3A1C68' : '#FFF3C4', 'center');
    c.restore();
  }
  // 보라 테두리가 유리처럼 깨지는 모양 (k 0→1)
  function drawShatter(c, cx, cy, s, k) {
    c.save(); c.globalAlpha *= 1 - k; c.lineCap = 'round'; c.lineWidth = 2.5;
    for (let i = 0; i < 12; i++) {
      const a = i / 12 * Math.PI * 2, r = s * 0.46 / Math.max(Math.abs(Math.cos(a)), Math.abs(Math.sin(a))) * (1 + 0.35 * k), px = cx + Math.cos(a) * r, py = cy + Math.sin(a) * r;
      const q = a + Math.PI / 2 + k * (i % 2 ? 1.6 : -1.6), L = 5.5 * (1 - k * 0.5);
      c.strokeStyle = i % 3 ? '#B278FF' : '#F0E0FF';
      c.beginPath(); c.moveTo(px - Math.cos(q) * L, py - Math.sin(q) * L); c.lineTo(px + Math.cos(q) * L, py + Math.sin(q) * L); c.stroke();
    }
    c.restore();
  }

  // ---------- 통신소 ----------
  function drawSpeakers(c, n, loud) {
    for (let i = 0; i < n; i++) fig(c, loud ? 'speaker_3' : 'speaker_1', i ? 334 : 286, 82, 16, i === 1);
  }
  function drawLamp(c, on, t) {
    if (on) {
      const a = 0.42 + 0.12 * Math.sin(t * 3), y = LAMP.foot - 13, g = c.createRadialGradient(LAMP.x, y, 2, LAMP.x, y, 34);
      c.save(); c.globalCompositeOperation = 'lighter';
      g.addColorStop(0, `rgba(255,215,110,${a})`); g.addColorStop(1, 'rgba(255,200,80,0)');
      c.fillStyle = g; c.beginPath(); c.arc(LAMP.x, y, 34, 0, Math.PI * 2); c.fill(); c.restore();
    }
    fig(c, on ? 'signal54_on' : 'signal54_off', LAMP.x, LAMP.foot, LAMP.h);
  }
  // 보라 물결 반원: 달무리에서 오른쪽 탑 쪽으로, 1.2초마다 안쪽부터 차례로 밝아짐
  function drawWaves(c, x, y, radii, t) {
    c.save(); c.lineCap = 'round'; c.lineWidth = 2.2; c.strokeStyle = '#C79BFF';
    radii.forEach((r, i) => {
      const p = ((t / 1.2 - i / (radii.length + 1)) % 1 + 1) % 1;
      c.globalAlpha = 0.18 + 0.72 * Math.max(0, Math.sin(p * Math.PI * 2)) * (1 - i * 0.12);
      c.beginPath(); c.arc(x, y, r, -Math.PI * 0.3, Math.PI * 0.3); c.stroke();
    });
    c.restore();
  }
  // 편대 길: 신호등 → 오른쪽 위 하늘 → 달무리. k(0~1)만큼 금빛 점이 이어짐
  const ROUTE = [[303, 64], [286, 50], [262, 58], [244, 80]];
  function curve(P, k) {
    const q = 1 - k, a = q * q * q, b = 3 * q * q * k, d = 3 * q * k * k, e = k * k * k;
    return [P[0][0] * a + P[1][0] * b + P[2][0] * d + P[3][0] * e, P[0][1] * a + P[1][1] * b + P[2][1] * d + P[3][1] * e];
  }
  function drawRoute(c, P, k, n) {
    c.save();
    for (let i = 0; i < n; i++) {
      if ((i + 0.5) / n > k) break;
      const [x, y] = curve(P, (i + 0.5) / n);
      c.beginPath(); c.arc(x, y, 2.3, 0, Math.PI * 2); c.fillStyle = '#FFD25A'; c.fill();
      c.lineWidth = 0.9; c.strokeStyle = '#7a4a08'; c.stroke();
    }
    c.restore();
  }

  class Part5Ch4 extends Part5Site {
    get T() { return H.text.p5ch4; }
    get lift() { return 82; }
    get footY() { return 230; }
    get gaugeX() { return 8; }              // 오른쪽에 무전실이 있어 왼쪽 아래
    get dimLight() { return DIM[this.id] || null; }
    get hasBound() { return !!this.S.fake; } // 판 위에 표시를 그리는 판인지

    setupBound() {
      const f = this.S.fake;
      this.fakeLeft = f ? f.every : 0;
      this.fooledN = 0;
      this.fakeFx = [];                      // 들통: 깨지는 테두리 { b, t }
      this.words = [];                       // "들통!" "속았다!"
      this.waves = [];                       // 판으로 내려오는 물결
      this.rings = [];                       // 176판 신호등 고리
      this.leaveT = -1;                     // 174판 물러난 뒤 시간
      this.backX = -50;                      // 173판 돌아오는 사람
      this.solT = 0; this.neoulT = 0;        // 171판 자리 옮김
      this.halfI = -1; this.halfT = 0; this.halfDone = false;
      if (f) for (const [r, c] of f.dead || []) { const k = this.bd.grid[r][c]; k.b = null; this.harden(k); }
    }
    setupScene() {
      super.setupScene();
      const f = this.S.fake, bd = this.bd; if (!f) return;
      for (const b of this.pickNormal(f.start || 0)) b.fake = true;
      const gift = bd.giftCells;             // 가짜는 특수 블록이 되지 않음
      bd.giftCells = function (avoid) { return gift.call(this, avoid).filter(([r, c]) => !this.grid[r][c].b.fake); };
      // 힌트: 가짜가 섞인 수는 그런 수밖에 없을 때만
      bd.lightRisk = (h) => { const L = h.cells.map(([r, c]) => bd.cell(r, c)?.b).filter(Boolean); return !L.some((b) => b.sp) && L.some((b) => b.fake); };
      bd.cellLook = (c, k, x, y, cs) => {
        const q = k.stoneAt == null ? 1 : (this.t - k.stoneAt) / 0.25, dx = q < 1 ? Math.sin(q * 34) * 2 * (1 - q) : 0;
        H.drawFit(c, H.img(k.look), x + cs / 2 + dx, y + cs / 2, cs - 3, cs - 3);
      };
    }

    // ---------- 가짜 블록 (4장) ----------
    harden(k) { k.debris = k.debrisMax = 1; k.look = STONE; }
    blocks() { return this.bd.grid.flat().map((k) => k.b).filter(Boolean); }
    get fakeN() { return this.blocks().filter((b) => b.fake).length; }
    pickNormal(n) {
      const list = this.bd.grid.flat().filter((k) => k.b && !k.debris && !k.b.sp && !k.b.fake && !k.b.omen).map((k) => k.b), out = [];
      while (out.length < n && list.length) out.push(list.splice(Math.floor(Math.random() * list.length), 1)[0]);
      return out;
    }
    // match 신호 안: 옆 칸 돌 목록이 이미 정해진 뒤라 방금 굳은 돌은 이 묶음으로 부서지지 않고, 칸이 비어 목표에도 세지 않음
    noteMatch(groups) {
      const bd = this.bd, B = [], F = [];
      for (const gr of groups || []) for (const [r, c] of gr.cells) {
        const k = bd.grid[r][c];
        if (!k.b || !k.b.fake) continue;
        k.b = null; this.harden(k); k.stoneAt = this.t; F.push([r, c]);
      }
      for (const gr of groups || []) for (const [r, c] of gr.cells) for (const [dr, dc] of gr.color === 'energy' ? AROUND : DIRS) {
        const b = bd.cell(r + dr, c + dc)?.b;
        if (!b || !b.fake) continue;
        b.fake = false; B.push([r + dr, c + dc]); this.fakeFx.push({ b, t: 0 });
      }
      if (F.length) { H.sfx.play('thud'); if (this.fooledN++ < 3) this.word(this.T.fooled, F, '#DCC4FF'); }
      if (B.length) { H.sfx.play('chime'); this.word(this.T.caught, B, '#7dffa0'); }
    }
    word(text, cells, color) {
      const n = cells.length;
      this.words.push({ text, color, r: cells.reduce((a, q) => a + q[0], 0) / n, c: cells.reduce((a, q) => a + q[1], 0) / n, t: 0 });
    }
    // 판이 멈춘 뒤 한 번: 예고된 블록이 가짜로 → 새 예고 → 맞출 곳이 없으면 돌을 하나씩 새 블록으로 → (기존 섞기)
    endTurn() {
      if (this.frozen) return;
      const turn = this.turnOn; this.turnOn = false; this.toolFree = [];
      if (!this.hasBound) return;
      for (const b of this.blocks()) if (b.sp || b.fake) { b.omen = false; if (b.sp) b.fake = false; }
      if (turn) this.nextTurn();
      const bd = this.bd;
      for (let guard = 0; guard < 49 && !bd.findMoves(1).length; guard++) {
        const list = []; for (let r = 0; r < bd.R; r++) for (let c = 0; c < bd.C; c++) if (bd.grid[r][c].debris > 0) list.push([r, c]);
        if (!list.length) break;
        this.soften(...H.util.pick(list));
      }
    }
    soften(r, c) {
      const bd = this.bd, k = bd.grid[r][c], cols = H.util.shuffle(bd.st.colors.slice()) || bd.st.colors.slice();
      k.debris = 0; k.look = null; k.stoneAt = null;
      k.b = bd.newBlock(cols[0], r, c);
      for (const col of cols) { k.b.color = col; if (!bd.findGroups().length) break; }
      this.bump(r, c); H.sfx.play('crack');
    }
    nextTurn() {
      const f = this.S.fake; if (!f.every) return;
      const omens = this.blocks().filter((b) => b.omen);
      if (this.goalFull()) { for (const b of omens) b.omen = false; return; }
      if (!this.startedMove) { this.startedMove = true; this.fakeLeft = f.every; this.foretell(); return; }
      if (--this.fakeLeft > 0) return;
      this.fakeLeft = f.every;
      let n = this.fakeN, made = 0;
      for (const b of omens) { b.omen = false; if (n < f.max) { b.fake = true; b.fakeAt = this.t + WAVE_T; n++; made++; } }
      if (made) { this.waves.push({ t: 0 }); this.flashT = 1.2; H.sfx.play('radio'); }
      this.foretell();
    }
    foretell() { for (const b of this.pickNormal(this.S.fake.n)) b.omen = true; }
    hintPref(cells, colors) {
      if (this.hasBound && cells.some(([r, c]) => DIRS.some(([dr, dc]) => this.bd.cell(r + dr, c + dc)?.b?.fake))) return true;
      return super.hintPref(cells, colors);
    }

    // ---------- 진행 ----------
    onClear(d) {
      if (this.id === 170 && d.color === 'energy') this.flashT = 0.35;
      if (this.id === 177) this.flashT = 0.7;
    }
    checkBuild() {
      const was = this.buildStage; super.checkBuild();
      if (this.id === 176) for (let i = was; i < this.buildStage; i++) this.rings.push({ t: 0 });
    }
    backK() { return this.id === 173 ? clamp((this.received.medical || 0) / this.S.pair.medical) : 0; }
    onArrive() {
      if (this.id === 176 && !this.halfDone && this.progressK() >= 0.5 && !this.goalDone()) { this.halfDone = true; this.halfI = 0; this.halfT = 0; H.sfx.play('radio'); }
    }
    nextHalf() { this.halfT = 0; if (++this.halfI >= this.T.half176.length) this.halfI = -1; }
    onTap(x, y) {
      if (this.halfI >= 0) { this.nextHalf(); return true; }
      return super.onTap ? super.onTap(x, y) : false;
    }
    update(dt, active) {
      super.update(dt, active);
      for (const key of ['fakeFx', 'words', 'waves', 'rings']) for (const f of this[key]) f.t += dt;
      this.fakeFx = this.fakeFx.filter((f) => f.t < 0.3);
      this.words = this.words.filter((f) => f.t < 0.9);
      this.waves = this.waves.filter((f) => f.t < WAVE_T + 0.1);
      this.rings = this.rings.filter((f) => f.t < 0.9);
      if (this.halfI >= 0) { this.halfT += dt; if (this.halfT >= 3.2 || this.frozen) this.nextHalf(); }
      if (this.id === 171) {
        if (this.buildCur >= 2) this.solT += dt;
        if (this.buildCur >= 3) this.neoulT += dt;
      }
      if (this.id === 173) this.backX = Math.min(mix(-50, 56, this.backK()), this.backX + 45 * dt);
      if (this.id === 174) {
        if (this.leaveT < 0) { if (this.progressK() >= 0.7 || !this.fakeN) { this.leaveT = 0; H.sfx.play('swish'); } } else {
          const was = this.leaveT; this.leaveT += dt;
          for (const at of [0.5, 0.82]) if (was < at && this.leaveT >= at) H.sfx.play('thud');
        }
      }
    }
    flyTarget(d) {
      const col = d && d.color;
      switch (this.id) {
        case 170: return { x: 310, y: 150 };
        case 171: return { x: 240, y: 200 };
        case 173: return col === 'medical' ? { x: 138, y: 190 } : { x: 270, y: 205 };
        case 175: return col === 'material' ? { x: 286, y: 74 } : { x: 310, y: 70 };
        case 176: return col === 'parts' ? { x: 270, y: 205 } : { x: 310, y: 70 };
        case 177: return { x: 310, y: 74 };
        default: return { x: 270, y: 205 };
      }
    }

    // ---------- 장면 ----------
    drawBgs(c) {
      super.drawBgs(c);
      if (this.buildCur <= 0 || (this.id !== 170 && this.id !== 171)) return;
      c.save(); c.beginPath();
      if (this.id === 170) { const y = this.buildAt(TOWER_Y); c.rect(0, y, 360, 800 - y); } else c.rect(0, -80, this.buildAt(ROOM_X), 900);
      c.clip(); bgAt(c, this.id === 170 ? 'p5c4_station_tower' : 'p5c4_station_built', this.lift); c.restore();
    }
    moonY() { return Math.sin(this.t / 2.5 * Math.PI * 2) * 3; }
    drawMoon(c) {
      const M = MOON[this.id]; if (!M) return;
      const away = this.leaveT < 0 ? 0 : clamp((this.leaveT - FALL_T) / AWAY_T), q = away * away;
      if (away < 1) {
        const h = M.h * mix(1, 0.4, q), y = M.foot + this.moonY() - q * 130, x = M.x + q * 210;
        if (M.waves.length) drawWaves(c, x, y - h / 2, M.waves, this.t);
        fig(c, M.key, x, y, h);
      }
      if (this.leaveT >= 0) this.satellite(c, this.leaveT);
    }
    satellite(c, t) {
      let x, y, rot = 0;
      if (t < 0.5) { const k = t / 0.5; x = mix(214, 184, k); y = mix(126, 232, k * k); rot = k * 5; }
      else if (t < 0.82) { const k = (t - 0.5) / 0.32; x = mix(184, 175, k); y = 232 - Math.sin(k * Math.PI) * 20; rot = 5 + k; }
      else { const k = clamp((t - 0.82) / 0.18); x = mix(175, 170, k); y = 232 - Math.sin(k * Math.PI) * 7; rot = mix(6, Math.PI * 2, k); }
      const im = H.img('moon54_satellite_fallen'); if (!im) return;
      const w = 16 * im.width / im.height;
      c.save(); c.translate(x, y - 8); c.rotate(rot); c.drawImage(H.scene.small(im, w), -w / 2, -8, w, 16); c.restore();
    }
    drawActors5(c, z) {
      const id = this.id, t = this.t, flash = this.flashT > 0;
      if (id === 170) {
        if (this.buildCur >= 3) fig(c, 'sol2_antenna', 250, 230, 56); else fig(c, 'sol54_rope_pull', 236 - (flash ? 2 : 0), 230, 72);
      } else if (id === 171) {
        const RUN = 0.6;
        if (this.buildCur < 2) fig(c, 'sol42_lookup_hope', 200, 230, 62);
        else if (this.solT < RUN) fig(c, Math.floor(t / 0.12) % 2 ? 'sol2_run_1' : 'sol2_run_2', mix(200, 258, this.solT / RUN), 230, 58);
        else fig(c, 'sol54_dial_listen', 258, 230, 52);
        const GO = 1.2;
        if (this.buildCur < 3) fig(c, 'neoul34_plug_radio', 150, 232, 58);
        else if (this.neoulT < GO) fig(c, 'neoul2_idle', mix(150, 330, smooth(this.neoulT / GO)), 233 - Math.abs(Math.sin(t * 10)) * 2, 78);
        else fig(c, 'neoul31_speaker_wire', 330, 234, 84);
      } else if (id === 172) {
        this.drawMoon(c);
        fig(c, flash ? 'sol54_hear_wrong' : 'sol54_dial_listen', 252, 226, 50);
      } else if (id === 173) {
        this.drawMoon(c);
        const walk = this.backX < mix(-50, 56, this.backK()) - 0.3;
        fig(c, 'site_neighbors', this.backX, 234 - (walk ? (Math.sin(t * Math.PI * 4) + 1) * 0.75 : 0), 66);
        fig(c, 'nuri31_call', 138, 234, 74);
        fig(c, 'sol54_wait_listen', 214, 227, 60);
      } else if (id === 174) {
        this.drawMoon(c);
        fig(c, this.leaveT >= FALL_T + AWAY_T ? 'sol42_lookup_hope' : 'sol54_wait_listen', 214, 227, 60);
      } else if (id === 175) {
        fig(c, 'sol54_lever_pull', 262, 227, 58);
        fig(c, Math.floor(t / 0.45) % 2 ? 'daon32_hammer_down' : 'daon32_hammer_up', 330, 234, 92);
        drawSpeakers(c, Math.min(2, this.buildStage), this.slotPop.some((p) => p > 0));
        drawLamp(c, this.buildStage >= 3, t);
      } else if (id === 176) {
        this.drawMoon(c);
        fig(c, 'chief_crossed', 196, 228, 66);
        fig(c, 'neoul42_tune_desk', 250, 227, 50);
        fig(c, 'sol54_call_point', 258, 162, 52);
        drawSpeakers(c, 2, false);
      } else if (id === 177) {
        fig(c, 'sol54_town_cheer', 212, 162, 52); fig(c, 'nuri43_walk_wave', 250, 162, 62);
        drawSpeakers(c, 2, flash); drawLamp(c, true, t);
      }
      this.drawDim(c);
      if (id === 176) {
        drawLamp(c, true, t);
        drawRoute(c, ROUTE, this.buildCur / 3, 12);
        for (const r of this.rings) {
          const k = r.t / 0.9;
          c.save(); c.globalAlpha *= 1 - k; c.lineWidth = 3; c.strokeStyle = '#FFD25A';
          c.beginPath(); c.arc(LAMP.x, LAMP.foot - 13, mix(8, 70, k), 0, Math.PI * 2); c.stroke(); c.restore();
        }
      }
      if (id === 173 && z === 0 && this.backX > -30) nameBar(c, this.T.back, Math.max(30, this.backX), 234 - 66 - 8, this.backK());
    }
    status(c) {
      if (this.S.buildBar) this.drawBuildBar(c);
      else if (this.id === 172 || this.id === 174) this.drawCount(c, this.T.gauge, this.T.cells(this.fakeN));
    }

    // ---------- 판 위 ----------
    drawTop(c) {
      super.drawTop(c);
      if (this.halfI >= 0 && this.zoom.k <= 0 && !this.boardOff) H.p5siteCut.drawLine(c, this.T.half176[this.halfI], this.halfT, this.t, { y: 288, echo: '#CDA6FF' });
    }
    drawBound(c, B) {
      const s = B.cell, t = this.t;
      const at = (b) => [B.x + (b.x + (b.hx || 0) + (b.gx || 0) + 0.5) * s, B.y + (b.y + (b.hy || 0) + (b.gy || 0) + 0.5) * s];
      c.save();
      c.beginPath(); c.rect(B.x - 2, B.y - 2, this.bd.C * s + 4, this.bd.R * s + 4); c.clip();
      for (const b of this.blocks()) {
        if (b.sp || (!b.fake && !b.omen) || (this.frozen && b.omen)) continue;
        const [x, y] = at(b), z = s * (b.s || 1) * (b.gs || 1), since = b.fakeAt == null ? 9 : t - b.fakeAt;
        c.save(); c.globalAlpha *= b.a;
        if (!b.fake) drawOmen(c, x, y, z, this.fakeLeft, t);
        else if (since < 0) drawOmen(c, x, y, z, 1, t);
        else {
          drawFake(c, x, y, z, t);
          if (since < 0.3) { // 보랏빛이 한 번 훑고 지나감
            const p = since / 0.3, w = z - 6; D.rr(c, x - w / 2, y - w / 2, w, w, 6); c.clip();
            const X = mix(x - z, x + z, p), g = c.createLinearGradient(X - 14, y - 6, X + 14, y + 6);
            g.addColorStop(0, 'rgba(200,150,255,0)'); g.addColorStop(0.5, 'rgba(240,220,255,0.95)'); g.addColorStop(1, 'rgba(200,150,255,0)');
            c.fillStyle = g; c.fillRect(x - z, y - z, z * 2, z * 2);
          }
        }
        c.restore();
      }
      for (const f of this.fakeFx) { const [x, y] = at(f.b); drawShatter(c, x, y, s, f.t / 0.3); }
      c.restore();
      // 달무리에서 판으로 내려오는 물결
      const M = MOON[this.id];
      if (M) for (const w of this.waves) {
        const k = clamp(w.t / WAVE_T), x = mix(M.x, 180, k), y = mix(M.foot - M.h * 0.4, B.y + 60, k);
        c.save(); c.globalAlpha *= w.t > WAVE_T ? clamp(1 - (w.t - WAVE_T) / 0.1) : 0.9; c.lineCap = 'round'; c.strokeStyle = '#C79BFF';
        for (let i = 0; i < 4; i++) { c.lineWidth = 3.5 - i * 0.6; c.beginPath(); c.arc(x, y - i * 14 - 30, mix(26, 130, k) - i * 6, Math.PI * 0.2, Math.PI * 0.8); c.stroke(); }
        c.restore();
      }
      for (const w of this.words) {
        const x = Math.max(B.x + 18, Math.min(B.x + this.bd.C * s - 18, B.x + (w.c + 0.5) * s)), y = Math.max(B.y + 8, B.y + (w.r + 0.5) * s - 8 - 14 * smooth(w.t / 0.5));
        c.save(); c.globalAlpha *= clamp((0.9 - w.t) / 0.25);
        c.font = '900 9px ' + H.ui.font; c.textAlign = 'center'; c.textBaseline = 'middle'; c.lineJoin = 'round';
        c.lineWidth = 3; c.strokeStyle = '#160d26'; c.strokeText(w.text, x, y); c.fillStyle = w.color; c.fillText(w.text, x, y);
        c.restore();
      }
    }
  }
  H.p5fakeArt = { fig, drawFake, drawOmen, drawSpeakers, drawLamp, drawRoute, drawWaves, curve, ROUTE, LAMP, MOON, DIM };
  H.modes.p5ch4 = Part5Ch4;
})();
