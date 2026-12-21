// 퍼즐판: 칸 상태, 매칭 찾기, 떨어지기, 섞기, 가능한 수 찾기. 연출 시간은 HG.tuning.
// 칸 = { b: 블록|null, lock: 잠금 단계(0=없음), debris: 잔해 단계(0=없음), glow: 0~1, fire: 불(0=없음, 2부 공습 판 — 수정 지시서 13) }
// 블록 = { id, color, sp: null|'steam_h'|'steam_v'|'drone'|'boiler'|'compass', x, y(그릴 위치, 칸 단위), s, sy, a, flash, active, sel, hx, hy(힌트로 밀린 정도), trail(떨어지는 선물) }
(function () {
  const HG = (window.HG = window.HG || {});
  const { rand, pick, shuffle } = HG.util;

  let nextId = 1;

  class Board {
    constructor(stage, tw, events) {
      this.st = stage;
      this.R = stage.rows; this.C = stage.cols;
      this.tw = tw;                 // 판 전용 트윈 (일시정지 때 멈춤)
      this.ev = events || (() => {}); // (이름, 자료) — 장면 연출이 듣는다
      this.fx = [];                 // 효과 그림 목록 (view가 그림)
      this.busy = false;            // 블록이 움직이는 동안 true → 입력 받지 않음
      this.enabled = false;         // 규칙(rules)이 켜고 끈다
      this.sel = null;
      this.warn = [];               // 잔해 예고 칸 [{r,c,left}]
      this.idleTime = 0; this.hint = null;
      this.targeted = new Set();
      this.grid = [];
      for (let r = 0; r < this.R; r++) {
        const row = [];
        for (let c = 0; c < this.C; c++) row.push({ b: null, lock: 0, debris: 0, glow: 0, dx: 0, fire: 0 });
        this.grid.push(row);
      }
      for (const [r, c] of stage.locks || []) this.grid[r][c].lock = stage.lockLevel || 1;
      for (const [r, c, lv] of stage.debrisStart || []) this.grid[r][c].debris = lv || 1; // 2부 판단 판: 처음부터 깔린 잔해
      this.fillInitial();
      if (this.placeStartGifts) this.placeStartGifts(); // 시작 선물 (assist.js)
    }

    // ---------- 기본 도구 ----------
    inb(r, c) { return r >= 0 && r < this.R && c >= 0 && c < this.C; }
    cell(r, c) { return this.inb(r, c) ? this.grid[r][c] : null; }
    // 불붙은 칸(fire)은 잠금처럼: 블록이 그 자리에 머물고, 고를 수 없고, 맞춰도 터지지 않음 (수정 지시서 13)
    // 4장의 침수 칸은 블록을 보존하면서 낙하·교환·매칭에서 제외한다.
    fixed(r, c) { const k = this.grid[r][c]; return !!k.wet || k.lock > 0 || k.debris > 0 || k.fire > 0; }
    movable(r, c) { const k = this.cell(r, c); return !!(k && k.b && !this.lightLocked?.(c) && !k.wet && !k.lock && !k.debris && !k.fire); }
    colorAt(r, c) { const k = this.cell(r, c); return k && k.b && !k.wet && !k.lock && !k.debris && !k.fire && !k.b.sp ? k.b.color : null; }
    newBlock(color, r, c, sp) { return { id: nextId++, color, sp: sp || null, x: c, y: r, s: 1, sy: 1, a: 1, flash: 0, active: false, sel: false, hx: 0, hy: 0 }; }
    locksLeft() { let n = 0; for (const row of this.grid) for (const k of row) if (k.lock > 0) n++; return n; }

    fillInitial() {
      for (let tries = 0; tries < 200; tries++) {
        for (let r = 0; r < this.R; r++) for (let c = 0; c < this.C; c++) {
          const k = this.grid[r][c];
          if (k.debris) { k.b = null; continue; }
          let col, guard = 0;
          do { col = pick(this.st.colors); guard++; } while (guard < 50 && this.wouldMatch(r, c, col));
          k.b = this.newBlock(col, r, c);
        }
        if (this.findMoves().length) return;
      }
    }
    // 채울 때 왼쪽·위쪽으로 3개가 되는지
    wouldMatch(r, c, col) {
      const g = this.grid;
      const same = (rr, cc) => this.inb(rr, cc) && g[rr][cc].b && g[rr][cc].b.color === col;
      return (same(r, c - 1) && same(r, c - 2)) || (same(r - 1, c) && same(r - 2, c))
        || (same(r - 1, c) && same(r, c - 1) && same(r - 1, c - 1)); // 2×2 네모도 처음부터 생기지 않게
    }

    // ---------- 매칭 찾기 ----------
    // 같은 색 묶음을 찾아 [{cells:[[r,c]], sp, at:[r,c], color}] 로 돌려준다
    findGroups(prefer) {
      const R = this.R, C = this.C;
      const hRun = [], vRun = [];
      for (let r = 0; r < R; r++) { hRun.push(new Array(C).fill(0)); vRun.push(new Array(C).fill(0)); }
      const runs = [];
      for (let r = 0; r < R; r++) {
        let c = 0;
        while (c < C) {
          const col = this.colorAt(r, c); let e = c + 1;
          if (col) while (e < C && this.colorAt(r, e) === col) e++;
          if (col && e - c >= 3) { const cells = []; for (let i = c; i < e; i++) { cells.push([r, i]); hRun[r][i] = e - c; } runs.push({ cells, dir: 'h', len: e - c, color: col }); }
          c = e;
        }
      }
      for (let c = 0; c < C; c++) {
        let r = 0;
        while (r < R) {
          const col = this.colorAt(r, c); let e = r + 1;
          if (col) while (e < R && this.colorAt(e, c) === col) e++;
          if (col && e - r >= 3) { const cells = []; for (let i = r; i < e; i++) { cells.push([i, c]); vRun[i][c] = e - r; } runs.push({ cells, dir: 'v', len: e - r, color: col }); }
          r = e;
        }
      }
      // 2×2 네모
      const squares = [];
      for (let r = 0; r < R - 1; r++) for (let c = 0; c < C - 1; c++) {
        const col = this.colorAt(r, c);
        if (col && this.colorAt(r, c + 1) === col && this.colorAt(r + 1, c) === col && this.colorAt(r + 1, c + 1) === col)
          squares.push({ cells: [[r, c], [r, c + 1], [r + 1, c], [r + 1, c + 1]], dir: 'sq', len: 4, color: col });
      }
      // 겹치는 것끼리 묶기
      const all = runs.concat(squares);
      const key = (r, c) => r * 100 + c;
      const owner = new Map();
      const parent = all.map((_, i) => i);
      const find = (i) => (parent[i] === i ? i : (parent[i] = find(parent[i])));
      all.forEach((g, i) => g.cells.forEach(([r, c]) => {
        const k = key(r, c);
        if (owner.has(k)) parent[find(i)] = find(owner.get(k)); else owner.set(k, i);
      }));
      const comps = new Map();
      all.forEach((g, i) => { const p = find(i); if (!comps.has(p)) comps.set(p, []); comps.get(p).push(g); });

      const out = [];
      for (const list of comps.values()) {
        const cellMap = new Map();
        list.forEach((g) => g.cells.forEach(([r, c]) => cellMap.set(key(r, c), [r, c])));
        const cells = [...cellMap.values()];
        const lines = list.filter((g) => g.dir !== 'sq');
        const maxH = Math.max(0, ...lines.filter((g) => g.dir === 'h').map((g) => g.len));
        const maxV = Math.max(0, ...lines.filter((g) => g.dir === 'v').map((g) => g.len));
        // 가로와 세로가 만나는 칸 (ㄱ·T자)
        let cross = null;
        for (const [r, c] of cells) if (hRun[r][c] >= 3 && vRun[r][c] >= 3) { cross = [r, c]; break; }
        let sp = null;
        if (maxH >= 5 || maxV >= 5) sp = 'compass';
        else if (cross && cells.length >= 5) sp = 'boiler';
        else if (maxH === 4) sp = 'steam_h';
        else if (maxV === 4) sp = 'steam_v';
        else if (list.some((g) => g.dir === 'sq')) sp = 'drone';
        // 특수 블록이 생길 자리: 방금 바꾼 칸 > 교차점 > 가운데
        let at = null;
        if (sp) {
          if (prefer) for (const [pr, pc] of prefer) if (cellMap.has(key(pr, pc))) { at = [pr, pc]; break; }
          if (!at && sp === 'boiler' && cross) at = cross;
          if (!at) {
            const main = lines.find((g) => g.len === Math.max(maxH, maxV)) || list[0];
            at = main.cells[Math.floor((main.cells.length - 1) / 2)];
          }
        }
        out.push({ cells, sp, at, color: list[0].color });
      }
      return out;
    }

    // ---------- 가능한 수 ----------
    // 바꿔서 매칭이 생기거나, 특수 블록이 끼는 바꾸기 목록
    findMoves(limit) {
      const moves = [];
      const g = this.grid;
      for (let r = 0; r < this.R; r++) for (let c = 0; c < this.C; c++) {
        for (const [dr, dc] of [[0, 1], [1, 0]]) {
          const r2 = r + dr, c2 = c + dc;
          if (!this.movable(r, c) || !this.movable(r2, c2)) continue;
          const a = g[r][c].b, b = g[r2][c2].b;
          let ok = !!(a.sp || b.sp);
          if (!ok) {
            g[r][c].b = b; g[r2][c2].b = a;
            // 바꾼 두 칸 중 하나가 묶음에 들어가야 '되는 수'
            ok = this.findGroups().some((gr) => gr.cells.some(([rr, cc]) => (rr === r && cc === c) || (rr === r2 && cc === c2)));
            g[r][c].b = a; g[r2][c2].b = b;
          }
          if (ok) { moves.push([[r, c], [r2, c2]]); if (limit && moves.length >= limit) return moves; }
        }
      }
      return moves;
    }

    // ---------- 떨어지기 ----------
    // fillMode 'pass': 새 블록·위 블록이 고정 칸(잠금·잔해)을 지나 아래 빈칸으로 떨어진다
    async gravity() {
      const T = HG.tuning, anims = [];
      for (let c = 0; c < this.C; c++) {
        // 5부 1장 문어 다리: 다리 칸은 블록이 지나 떨어지지 않음(위 블록은 다리 칸 위에서 멈춤)
        let hasTentacle = false;
        for (let r = 0; r < this.R; r++) if (this.grid[r][c].tentacle) { hasTentacle = true; break; }
        if (hasTentacle) {
          // 열을 다리 칸 기준으로 구간 분할: 맨 위 구간만 위에서 새 블록 낙하, 아래 구간은 구간 내 낙하 + 빈칸 제자리 생성
          let segStart = 0;
          let isTopSeg = true;
          for (let r = 0; r <= this.R; r++) {
            const isBreak = r === this.R || this.grid[r][c].tentacle;
            if (!isBreak) continue;
            if (r > segStart) {
              const slots = [];
              for (let rr = r - 1; rr >= segStart; rr--) if (!this.fixed(rr, c)) slots.push(rr);
              const blocks = slots.map((rr) => this.grid[rr][c].b).filter((b) => b);
              const topY = blocks.length ? Math.min(...blocks.map((b) => b.y)) : segStart;
              let spawnY = Math.min(segStart - 1, Math.floor(topY) - 1);
              let i = 0;
              for (const rr of slots) {
                let b = blocks[i++];
                if (!b) {
                  if (isTopSeg) {
                    b = this.newBlock(pick(this.st.colors), spawnY, c);
                    spawnY -= 1;
                  } else {
                    b = this.newBlock(pick(this.st.colors), rr, c);
                    b.s = 0.01;
                    anims.push(this.tw.to(b, { s: 1 }, 0.2, { ease: 'outBack' }));
                  }
                }
                this.grid[rr][c].b = b;
                b.x = c;
                if (Math.abs(b.y - rr) > 0.001) {
                  const dist = rr - b.y;
                  const delay = c * T.fallColDelay;
                  anims.push(this.tw.to(b, { y: rr }, dist / T.fallSpeed + 0.05, { ease: 'inQuad', delay })
                    .then(() => this.bounce(b)));
                }
              }
            }
            segStart = r + 1;
            isTopSeg = false;
          }
          continue;
        }
        const slots = [];
        for (let r = this.R - 1; r >= 0; r--) if (!this.fixed(r, c)) slots.push(r);
        const blocks = slots.map((r) => this.grid[r][c].b).filter((b) => b);
        let spawnY = -1;
        // 맨 위 블록보다 더 위에서 새 블록 시작
        const topY = blocks.length ? Math.min(...blocks.map((b) => b.y)) : 0;
        spawnY = Math.min(-1, Math.floor(topY) - 1);
        let i = 0;
        for (const r of slots) {
          let b = blocks[i++];
          if (!b) { b = this.newBlock(pick(this.st.colors), spawnY, c); spawnY -= 1; }
          this.grid[r][c].b = b;
          b.x = c;
          if (Math.abs(b.y - r) > 0.001) {
            const dist = r - b.y;
            const delay = c * T.fallColDelay;
            anims.push(this.tw.to(b, { y: r }, dist / T.fallSpeed + 0.05, { ease: 'inQuad', delay })
              .then(() => this.bounce(b)));
          }
        }
      }
      if (anims.length) { HG.sfx && HG.sfx.play('land'); await Promise.all(anims); }
    }
    async bounce(b) {
      const t = HG.tuning.bounceTime;
      await this.tw.to(b, { sy: 0.84 }, t * 0.4, { ease: 'outQuad' });
      await this.tw.to(b, { sy: 1 }, t * 0.6, { ease: 'outBack' });
    }

    // ---------- 섞기 ----------
    async shuffle() {
      const cells = [];
      for (let r = 0; r < this.R; r++) for (let c = 0; c < this.C; c++) if (this.movable(r, c) && !this.grid[r][c].b.sp) cells.push([r, c]);
      const colors = cells.map(([r, c]) => this.grid[r][c].b.color);
      const blocks = cells.map(([r, c]) => this.grid[r][c].b);
      await Promise.all(blocks.map((b) => this.tw.to(b, { s: 0.2 }, 0.2)));
      for (let tries = 0; tries < 300; tries++) {
        shuffle(colors);
        blocks.forEach((b, i) => (b.color = colors[i]));
        if (!this.findGroups().length && this.findMoves(1).length) break;
        if (tries > 150) { // 색 수가 모자라면 새 색으로 다시 뽑기
          blocks.forEach((b) => (b.color = pick(this.st.colors)));
          if (!this.findGroups().length && this.findMoves(1).length) break;
        }
      }
      this.ev('shuffle');
      await Promise.all(blocks.map((b) => this.tw.to(b, { s: 1 }, 0.25, { ease: 'outBack' })));
    }

    // ---------- 효과 그림 ----------
    // 그림 하나를 칸 좌표(cx,cy 칸 중심)에 띄우고 커지며 사라지게
    addFx(name, cx, cy, size, dur, opt) {
      opt = opt || {};
      const f = { name, x: cx, y: cy, w: size, h: size * (opt.aspect || 0), s: opt.s0 == null ? 0.5 : opt.s0, a: 1, rot: opt.rot || 0, fit: opt.fit, vert: opt.vert };
      this.fx.push(f);
      const p1 = this.tw.to(f, { s: opt.s1 || 1.2 }, dur, { ease: 'outQuad' });
      const p2 = this.tw.to(f, { a: 0 }, dur * 0.6, { delay: dur * 0.4 });
      return Promise.all([p1, p2]).then(() => { const i = this.fx.indexOf(f); if (i >= 0) this.fx.splice(i, 1); });
    }
  }

  HG.Board = Board;
})();
