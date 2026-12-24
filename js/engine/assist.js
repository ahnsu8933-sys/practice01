// 수정 지시서 4: 빛나는 테두리 힌트, 특수 블록 선물, 도구 3종(렌치·증기 펌프·다시 섞기)의 판 쪽 동작.
// 수치는 HG.tuning.hint / 스테이지 bonus·tools (js/stages.js).
(function () {
  const HG = (window.HG = window.HG || {});
  const B = HG.Board.prototype;
  const { pick } = HG.util;
  const K = (r, c) => r * 100 + c;
  const hap = (n) => HG.haptic && HG.haptic.play(n);
  const SP_RANK = { compass: 0, boiler: 1, drone: 2, steam_h: 3, steam_v: 3 }; // 5개 > L·T > 2×2 > 4개

  // ---------- 힌트: 어떤 수를 보여 줄까 ----------
  // 1) 특수 블록끼리 합치기 2) 특수 블록 만들기 3) 잠금·잔해 맞히기 4) 그 밖의 아무 수
  B.bestHint = function () {
    const g = this.grid, moves = this.findMoves();
    let best = null;
    const consider = (h) => { if(this.lightRisk?.(h)) h.score+=100; if (!best || h.score < best.score) best = h; else if (h.score === best.score && Math.random() < 0.3) best = h; };
    for (const [[r1, c1], [r2, c2]] of moves) {
      const a = g[r1][c1].b, b = g[r2][c2].b;
      if (a.sp && b.sp) { consider({ score: 0, mover: [r1, c1], dir: [r2 - r1, c2 - c1], cells: [[r1, c1], [r2, c2]], locks: [], make: true }); continue; }
      if (a.sp || b.sp) { // 특수 블록 하나를 옆으로 밀어 터뜨리는 수
        const [mr, mc, tr, tc] = a.sp ? [r1, c1, r2, c2] : [r2, c2, r1, c1];
        consider({ score: 30, mover: [mr, mc], dir: [tr - mr, tc - mc], cells: [[r1, c1], [r2, c2]], locks: [], make: false });
        continue;
      }
      g[r1][c1].b = b; g[r2][c2].b = a;
      const groups = this.findGroups([[r2, c2], [r1, c1]]).filter((gr) => gr.cells.some(([rr, cc]) => (rr === r1 && cc === c1) || (rr === r2 && cc === c2)));
      g[r1][c1].b = a; g[r2][c2].b = b;
      if (!groups.length) continue;
      const cells = new Map(), locks = new Map();
      let spRank = 9;
      for (const gr of groups) {
        gr.cells.forEach(([r, c]) => cells.set(K(r, c), [r, c]));
        if (gr.sp) spRank = Math.min(spRank, SP_RANK[gr.sp]);
        for (const [r, c] of gr.cells) for (const [dr, dc] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
          const k = this.cell(r + dr, c + dc);
          if (k && !k.wet && (k.lock > 0 || k.debris > 0 || k.fire > 0)) locks.set(K(r + dr, c + dc), [r + dr, c + dc]);
        }
      }
      // 움직일 블록: 바꾼 뒤 맞춰지는 쪽 (둘 다면 a)
      const aIn = cells.has(K(r2, c2));
      const mover = aIn ? [r1, c1] : [r2, c2], to = aIn ? [r2, c2] : [r1, c1];
      // 화면의 셀 목록은 '움직이기 전' 자리로: 맞춰질 블록들(움직일 블록의 도착 칸 대신 움직일 블록 자리)
      const shown = [...cells.values()].filter(([r, c]) => !(r === to[0] && c === to[1]));
      shown.push(mover);
      let score = spRank < 9 ? 10 + spRank : locks.size ? 20 : 40;
      // 스테이지 2~6: 그 판이 먼저 보여 주고 싶은 수 (의료 블록, 덜 찬 목표, 기울기를 줄이는 쪽)
      if (this.hintPref && this.hintPref([...cells.values()], groups.map((gr) => gr.color))) score -= 35;
      consider({ score, mover, dir: [to[0] - mover[0], to[1] - mover[1]], cells: shown, locks: [...locks.values()], make: spRank < 9 });
    }
    return best;
  };

  // 판을 누르거나 도구를 고르면 바로(0.15초) 사라지고 다시 센다
  B.clearHint = function () {
    if (this.hint) {
      const h = this.hint; this.hint = null;
      const k = this.cell(h.mover[0], h.mover[1]); if (k && k.b) { k.b.hx = 0; k.b.hy = 0; }
      h.fading = true; this.hintFade = h;
      this.tw.to(h, { a: 0 }, HG.tuning.hint.fadeOut).then(() => { if (this.hintFade === h) this.hintFade = null; });
    }
    this.idleTime = 0;
  };

  // 매 프레임 (판 시간). 판이 움직이는 동안·대화 중·도구 고르는 중에는 세지 않는다
  B.update = function (dt) {
    this.giftUpdate(dt);
    if (this.busy || !this.enabled || this.toolSel || !HG.settings.get('hint')) { if (this.hint) this.clearHint(); this.idleTime = 0; return; }
    this.idleTime += dt;
    const T = HG.tuning, delay = this.played ? T.hintDelay : T.hintFirst;
    if (!this.hint && this.idleTime >= delay) {
      const h = this.bestHint();
      if (h) { h.a = 1; h.t = 0; this.hint = h; }
    }
    if (this.hint) {
      const h = this.hint, H = T.hint;
      h.t += dt;
      // 움직일 블록: 1.2초마다 가야 할 쪽으로 5px 밀렸다 돌아옴 (0.25초)
      const p = h.t % H.nudgeEvery, k = p < H.nudgeT ? Math.sin(Math.PI * p / H.nudgeT) : 0;
      const cell = this.cell(h.mover[0], h.mover[1]);
      if (cell && cell.b) { const px = H.nudge / HG.layout.board.cell * k; cell.b.hx = h.dir[1] * px; cell.b.hy = h.dir[0] * px; }
    }
  };

  // ---------- 특수 블록 선물 ----------
  B.specialCount = function () { let n = 0; for (const row of this.grid) for (const k of row) if (!k.wet && k.b && k.b.sp && !k.b._dying) n++; return n; };
  const spOf = (kind) => (kind === 'steam' ? pick(['steam_h', 'steam_v']) : kind);
  // 바꿀 수 있는 보통 블록 (잠금·잔해 칸 아님)
  B.giftCells = function (avoid) {
    const out = [];
    for (let r = 0; r < this.R; r++) for (let c = 0; c < this.C; c++) {
      const k = this.grid[r][c];
      if (k.wet || !k.b || k.b.sp || k.lock || k.debris || k.fire || k.b._dying) continue;
      if (avoid && avoid(r, c)) continue;
      out.push([r, c]);
    }
    return out;
  };
  // 시작 선물: 판이 처음 깔릴 때. 잠금 칸, 잔해 줄, 서로 붙은 칸 제외
  B.placeStartGifts = function () {
    const bn = this.st.bonus; if (!bn || !bn.start) return;
    const dcol = this.st.debris ? this.st.debris.col : -1, placed = [];
    for (const kind of bn.start) {
      const cells = this.giftCells((r, c) => c === dcol || placed.some(([pr, pc]) => Math.abs(pr - r) <= 1 && Math.abs(pc - c) <= 1));
      if (!cells.length) break;
      const [r, c] = pick(cells);
      this.grid[r][c].b.sp = spOf(kind); placed.push([r, c]);
    }
  };
  // 보통 블록 하나를 특수 블록으로: 놋쇠빛 반짝임 + 0.2초 커졌다 돌아옴 + '만듦' 소리 + 진동
  B.giftConvert = function (kind) {
    const cells = this.giftCells(); if (!cells.length) return null;
    const [r, c] = pick(cells), b = this.grid[r][c].b;
    b.sp = spOf(kind);
    this.addFx('fx_combo_flash', c + 0.5, r + 0.5, 1.6, 0.4, { s0: 0.4, s1: 1.2 });
    HG.sfx && HG.sfx.play('make'); hap('make');
    this.tw.to(b, { s: 1.25 }, 0.1, { ease: 'outQuad' }).then(() => this.tw.to(b, { s: 1 }, 0.1, { ease: 'inQuad' }));
    this.ev('gift', { kind, r, c });
    return [r, c];
  };
  // 연쇄 보너스: 한 번 움직임의 연쇄가 모두 끝난 뒤에 고른다
  B.comboGift = function (combo) {
    const bn = this.st.bonus; if (!bn) return;
    if (combo >= bn.comboSteam) this.giftConvert('steam');
    if (combo >= bn.comboDrone) this.giftConvert('drone');
  };
  // 떨어지는 선물: 새로 떨어지는 블록 (gravity가 부름)
  B.dropGift = function () {
    const bn = this.st.bonus; if (!bn || !bn.drop) return null;
    if (this.specialCount() + (this._dropping || 0) >= bn.dropMaxOnBoard) return null;
    if (Math.random() >= bn.drop) return null;
    this._dropping = (this._dropping || 0) + 1;
    return spOf(pick(['steam', 'drone']));
  };
  // 도와주는 선물: 10초 동안 특수 블록이 하나도 없으면
  B.giftUpdate = function (dt) {
    const bn = this.st.bonus; if (!bn || !this.enabled) return;
    if (this.specialCount() > 0) { this.noSpecialT = 0; return; }
    this.noSpecialT = (this.noSpecialT || 0) + dt;
    if (this.noSpecialT >= bn.helpAfter && !this.busy) { this.noSpecialT = 0; this.giftConvert('steam'); }
  };

  // 떨어지기: 원래 동작 + 떨어지는 선물 (새 블록 일부가 특수 블록, 빛 꼬리)
  const baseGravity = B.gravity;
  B.gravity = async function () {
    const T = HG.tuning, anims = [];
    this._dropping = 0;
    for (let c = 0; c < this.C; c++) {
      const slots = [];
      for (let r = this.R - 1; r >= 0; r--) if (!this.fixed(r, c)) slots.push(r);
      const blocks = slots.map((r) => this.grid[r][c].b).filter((b) => b);
      const topY = blocks.length ? Math.min(...blocks.map((b) => b.y)) : 0;
      let spawnY = Math.min(-1, Math.floor(topY) - 1), i = 0;
      for (const r of slots) {
        let b = blocks[i++];
        if (!b) {
          b = this.newBlock(pick(this.st.colors), spawnY, c, this.dropGift()); spawnY -= 1;
          if (b.sp) b.trail = 1;
        }
        this.grid[r][c].b = b;
        b.x = c;
        if (Math.abs(b.y - r) > 0.001) {
          const dist = r - b.y, delay = c * T.fallColDelay;
          anims.push(this.tw.to(b, { y: r }, dist / T.fallSpeed + 0.05, { ease: 'inQuad', delay })
            .then(() => { if (b.trail) { b.trail = 0; this.addFx('fx_combo_flash', b.x + 0.5, r + 0.5, 1.2, 0.3, { s0: 0.4, s1: 1.1 }); } return this.bounce(b); }));
        }
      }
    }
    this._dropping = 0;
    if (anims.length) { HG.sfx && HG.sfx.play('land'); await Promise.all(anims); }
  };
  void baseGravity;

  // 바꾸기: 원래 동작 + 연쇄 보너스 + 첫 수 표시
  B.trySwap = async function (r1, c1, r2, c2) {
    if (this.lockCheck && this.lockCheck()) return;
    if (this.busy || !this.enabled || this.toolSel) return;
    if (this.lightLocked?.(c1) || this.lightLocked?.(c2)) { this.blockLight(); return; }
    if (!this.movable(r1, c1) || !this.movable(r2, c2)) return;
    if (Math.abs(r1 - r2) + Math.abs(c1 - c2) !== 1) return;
    this.busy = true; this.clearHint(); this.setSel(null);
    this.moveNo = (this.moveNo || 0) + 1;
    const g = this.grid, T = HG.tuning;
    const a = g[r1][c1].b, b = g[r2][c2].b;
    HG.sfx && HG.sfx.play('swap');
    g[r1][c1].b = b; g[r2][c2].b = a;
    await Promise.all([this.tw.to(a, { x: c2, y: r2 }, T.swapTime), this.tw.to(b, { x: c1, y: r1 }, T.swapTime)]);
    let combo = 0, valid = true;
    if (a.sp || b.sp) {
      hap('swap'); this.played = true; this.ev('swapOk', {}); // 되는 수로 정해진 순간 (수정 지시서 10: 2부 이동 수가 바로 줄도록. 프롤로그는 이 신호를 쓰지 않음)
      await this.swapSpecial(a, b, r2, c2, r1, c1);
      this.rate = T.cascadeRate[0]; // 수정 47
      await this.gravity();
      combo = await this.cascade(0);
    } else if (this.findGroups().length) {
      hap('swap'); this.played = true; this.ev('swapOk', {});
      combo = await this.cascade(0, [[r2, c2], [r1, c1]]);
    } else {
      valid = false;
      HG.sfx && HG.sfx.play('nope'); hap('nope');
      g[r1][c1].b = a; g[r2][c2].b = b;
      await Promise.all([this.tw.to(a, { x: c1, y: r1 }, T.swapTime), this.tw.to(b, { x: c2, y: r2 }, T.swapTime)]);
    }
    this.rate = 1;
    if (combo) { this.ev('moveDone', { combo }); this.comboGift(combo); }
    await this.afterMove();
    this.busy = false;
    this.idleTime = 0;
    if (this.played && valid) this.ev('moved', { n: this.moveNo }); // 되는 수를 하나 둔 뒤 (스테이지 2 공격 세기)
  };
  // 연쇄: 몇 번 이어졌는지 돌려준다
  B.cascade = async function (startCombo, prefer) {
    let combo = startCombo || 0;
    for (let loop = 0; loop < 60; loop++) {
      const groups = this.findGroups(loop === 0 ? prefer : null);
      if (!groups.length) break;
      combo++;
      const CR = HG.tuning.cascadeRate; this.rate = CR[Math.min(combo, CR.length - 1)]; // 수정 47
      if (combo >= 2) hap('combo');
      if (combo >= 3) this.kick(Math.min(6, combo), 0.2);
      await this.clearGroups(groups, combo);
      await this.gravity();
      if (this.onStep) this.onStep();
    }
    this.rate = 1; // 모드가 직접 부른 연쇄도 끝나면 원래 빠르기로
    return combo;
  };

  // ---------- 도구 ----------
  // 렌치: 고른 칸 1개 — 보통 블록 지움, 잠금 1단계, 잔해 1단계, 특수 블록 터짐
  B.toolOk = function (tool, r, c) {
    const k = this.cell(r, c); if (!k || this.lightLocked?.(c)) return false;
    if (tool === 'wrench' && this.wrenchBoundOk && this.wrenchBoundOk(r, c)) return true;
    if (k.wet) return false;
    if (tool === 'wrench') return !!(k.b || k.lock || k.debris || k.fire);
    if (tool === 'pump') return true;
    return false;
  };
  B.useTool = async function (tool, r, c) {
    if (this.busy || (tool!=='shuffle'&&this.lightLocked?.(c))) return false;
    this.busy = true; this.played = true; this.clearHint(); this.setSel(null);
    this.lightTool?.(true);
    hap('tool');
    let combo = 0;
    if (tool === 'wrench') {
      await this.tw.wait(HG.tuning && this.st.tools ? this.st.tools.wrenchT : 0.3); // 렌치가 내려찍는 동안
      this.addFx('fx_shockwave', c + 0.5, r + 0.5, 1.2, 0.3, { s0: 0.3, s1: 1.1 });
      HG.sfx && HG.sfx.play('crack');
      if (!(this.wrenchBoundHit && this.wrenchBoundHit(r, c))) {
        await this.hit(r, c);
      }
    } else if (tool === 'pump') {
      // 증기 캡슐처럼 가로 한 줄
      this.addFx('fx_steam_blast_h', this.C / 2, r + 0.5, this.C, 0.4, { s0: 0.9, s1: 1.05, aspect: 0.35, fit: true });
      HG.sfx && HG.sfx.play('steam');
      await this.hitCells(this.cellsOf('row', r, c));
    } else if (tool === 'shuffle') {
      await this.shuffle();
    }
    if (tool !== 'shuffle') { await this.gravity(); combo = await this.cascade(0); }
    this.rate = 1;
    if (combo) this.comboGift(combo);
    await this.afterMove();
    this.lightTool?.(false);
    this.busy = false; this.idleTime = 0;
    return true;
  };
})();
