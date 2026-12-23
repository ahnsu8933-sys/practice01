// 바꾸기 → 지우기 → 특수 블록 → 떨어지기 → 연쇄. 방해물(잠금·잔해)에 맞히기도 여기.
(function () {
  const HG = (window.HG = window.HG || {});
  const B = HG.Board.prototype;
  const { pick, rand } = HG.util;
  const K = (r, c) => r * 100 + c;

  // 바꾸기(trySwap)와 연쇄(cascade)는 수정 지시서 4에서 assist.js로 옮김 (연쇄 보너스·진동·첫 수 표시)

  // 움직임이 끝난 뒤: 수가 없으면 막힌 칸 풀기 후 섞기
  B.afterMove = async function () {
    if (this.beforeShuffle) this.beforeShuffle();
    let guard = 0;
    while (!this.findMoves(1).length && guard++ < 5) await this.shuffle();
  };

  // 묶음 지우기 + 옆 칸 방해물 맞히기 + 새 특수 블록
  B.clearGroups = async function (groups, combo) {
    const toClear = new Map();
    const makes = [];
    for (const gr of groups) {
      for (const [r, c] of gr.cells) toClear.set(K(r, c), [r, c]);
      if (gr.sp) makes.push({ at: gr.at, sp: gr.sp, color: gr.color });
    }
    for (const m of makes) toClear.delete(K(m.at[0], m.at[1]));
    // 옆(상하좌우) 칸의 잠금·잔해: 이번 매칭에서 한 번씩만
    const hitSide = new Map();
    for (const gr of groups) for (const [r, c] of gr.cells) for (const [dr, dc] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const k = this.cell(r + dr, c + dc);
      if (k && (k.lock > 0 || k.debris > 0 || k.fire > 0)) hitSide.set(K(r + dr, c + dc), [r + dr, c + dc]);
    }
    this.ev('match', { combo, count: toClear.size + makes.length, color: groups[0].color, groups });
    HG.sfx && HG.sfx.play('match', combo);
    const jobs = [];
    for (const [r, c] of hitSide.values()) jobs.push(this.hitObstacle(r, c));
    jobs.push(this.removeBlocks([...toClear.values()]));
    // 새 특수 블록: 묶음 블록들이 그 자리로 모였다가 바뀐다
    for (const m of makes) {
      const k = this.grid[m.at[0]][m.at[1]];
      const b = k.b;
      if (!b) continue;
      jobs.push((async () => {
        b.flash = 1; await this.tw.to(b, { flash: 0 }, 0.15);
        b.sp = m.sp; b.s = 0.4;
        this.ev('make', { sp: m.sp, r: m.at[0], c: m.at[1], color: m.color });
        HG.sfx && HG.sfx.play('make'); HG.haptic && HG.haptic.play('make');
        await this.tw.to(b, { s: 1 }, 0.22, { ease: 'outBack' });
      })());
    }
    await Promise.all(jobs);
    if (combo >= 3) this.ev('combo', { combo });
  };

  // 블록 지우기 연출 (흰 번쩍 → 터짐 + 조각). 특수 블록은 터진다(hit 경유)
  B.removeBlocks = async function (cells) {
    const T = HG.tuning, jobs = [];
    for (const [r, c] of cells) {
      const k = this.grid[r][c], b = k.b;
      if (!b) continue;
      if (b.sp) { jobs.push(this.hit(r, c)); continue; }
      k.b = null;
      this.ev('clear', { r, c, color: b.color }); // 스테이지 2~6: 지운 블록 하나하나 (피해·기울기·생명·목표)
      this.fx.push(b._ghost = { ghost: b });
      jobs.push((async () => {
        b.flash = 0; await this.tw.to(b, { flash: 1 }, T.clearFlash);
        this.addFx('fx_burst_' + b.color, c + 0.5, r + 0.5, 1.3, 0.35, { s0: 0.4, s1: 1.2 });
        this.addFx('block_' + b.color + '_shards', c + 0.5, r + 0.5, 1.0, 0.35, { s0: 0.8, s1: 1.5, fit: true });
        await this.tw.to(b, { s: 0.1, a: 0 }, T.clearTime, { ease: 'inQuad' });
        const i = this.fx.indexOf(b._ghost); if (i >= 0) this.fx.splice(i, 1);
      })());
    }
    await Promise.all(jobs);
  };

  // ---------- 맞히기 ----------
  // 특수 효과가 칸 하나에 닿았을 때: 잔해 → 단계 줄임, 잠금 → 풀림(블록은 남음), 특수 → 터짐, 보통 → 지움
  B.hit = async function (r, c, src) {
    const k = this.cell(r, c);
    if (!k || k.wet) return;
    if (k.debris > 0 || k.lock > 0 || k.fire > 0) return this.hitObstacle(r, c);
    const b = k.b;
    if (!b || b._dying) return;
    if (b.sp) {
      b._dying = true;
      return this.trigger(r, c, b);
    }
    return this.removeBlocks([[r, c]]);
  };

  B.hitObstacle = async function (r, c) {
    const k = this.grid[r][c];
    if (k.wet || k._hitStamp === this.tw.time) return; // 같은 순간 두 번 맞지 않게
    k._hitStamp = this.tw.time;
    if (k.fire > 0) { // 수정 지시서 13: 옆에서 터지면 불 한 칸이 꺼짐 (블록은 남음)
      k.fire = 0;
      HG.sfx && HG.sfx.play('hiss');
      this.ev('fireOut', { r, c });
      return;
    }
    if (k.debris > 0) {
      k.debris--;
      HG.sfx && HG.sfx.play('crack');
      if (k.debris === 0) {
        k.look = null; // 2부 폭격 잔해 그림 (수정 지시서 13)
        this.addFx('debris_3_crumbling', c + 0.5, r + 0.5, 0.95, 0.35, { s0: 1, s1: 1.3, fit: true });
        this.addFx('fx_shockwave', c + 0.5, r + 0.5, 1.2, 0.3, { s0: 0.3, s1: 1.1 });
        this.ev('debrisBreak', { r, c });
      } else this.ev('debrisCrack', { r, c, left: k.debris });
      return;
    }
    if (k.lock > 0) {
      k.lock--;
      if (k.lock === 0) {
        HG.sfx && HG.sfx.play('unlock'); HG.haptic && HG.haptic.play('unlock');
        this.addFx('lock_break', c + 0.5, r + 0.5, 0.9, 0.4, { s0: 1, s1: 1.25, fit: true });
        const idx = (this.st.locks || []).findIndex(([lr, lc]) => lr === r && lc === c);
        this.ev('unlock', { r, c, index: idx, color: k.b ? k.b.color : 'water', grab: !!k.grab });
        k.grab = false;
      }
    }
  };

  // ---------- 특수 블록 ----------
  // 판 흔들림 (더 센 흔들림이 오면 바꿈)
  B.kick = function (amp, dur) {
    if (!HG.settings.get('shake')) return; // 수정 45
    if (this.kickT > 0 && amp < this.kickAmp * this.kickT / this.kickDur) return;
    this.kickAmp = amp; this.kickDur = dur; this.kickT = dur;
  };
  B.cellsOf = function (kind, r, c) {
    const out = [];
    const add = (rr, cc) => { if (this.inb(rr, cc)) out.push([rr, cc]); };
    if (kind === 'row') for (let i = 0; i < this.C; i++) add(r, i);
    if (kind === 'col') for (let i = 0; i < this.R; i++) add(i, c);
    if (kind === 'area') { const n = arguments[3] || 1; for (let dr = -n; dr <= n; dr++) for (let dc = -n; dc <= n; dc++) add(r + dr, c + dc); }
    return out;
  };

  // 특수 블록 b가 (r,c)에서 터진다
  B.trigger = async function (r, c, b, opt) {
    opt = opt || {};
    const T = HG.tuning;
    b.active = true;
    this.ev('special', { sp: b.sp, r, c });
    HG.haptic && HG.haptic.play('pop');
    await this.tw.wait(T.activeTime);
    const k = this.grid[r][c];
    if (k.b === b) k.b = null;
    if (b.sp === 'drone') return this.launchDrone(r, c, b, opt.carry);
    let cells = [];
    if (b.sp === 'steam_h') {
      cells = this.cellsOf('row', r, c);
      this.addFx('fx_steam_blast_h', this.C / 2, r + 0.5, this.C, 0.4, { s0: 0.9, s1: 1.05, aspect: 0.35, fit: true });
      HG.sfx && HG.sfx.play('steam');
    } else if (b.sp === 'steam_v') {
      cells = this.cellsOf('col', r, c);
      this.addFx('fx_steam_blast_v', c + 0.5, this.R / 2, this.R, 0.4, { s0: 0.9, s1: 1.05, fit: true, vert: true });
      HG.sfx && HG.sfx.play('steam');
    } else if (b.sp === 'boiler') {
      const F = T.specialFx.boiler;
      cells = this.cellsOf('area', r, c, 1);
      this.addFx('fx_shockwave', c + 0.5, r + 0.5, F.ring, 0.45, { s0: 0.3, s1: 1.15 });
      this.addFx('fx_combo_flash', c + 0.5, r + 0.5, F.flash, 0.3, { s0: 0.5, s1: 1.2 });
      HG.sfx && HG.sfx.play('boiler'); HG.haptic && HG.haptic.play('boiler'); this.kick(F.shake, F.T);
    } else if (b.sp === 'compass') {
      const col = opt.color || this.mostColor();
      for (let rr = 0; rr < this.R; rr++) for (let cc = 0; cc < this.C; cc++) {
        const kk = this.grid[rr][cc];
        if (!kk.wet && kk.b && !kk.b.sp && kk.b.color === col) cells.push([rr, cc]);
      }
      const F = T.specialFx.compass;
      this.addFx('fx_combo_flash', c + 0.5, r + 0.5, F.flash, 0.5, { s0: 0.4, s1: 1.4 });
      this.addFx('fx_shockwave', c + 0.5, r + 0.5, F.ring, 0.4, { s0: 0.3, s1: 1.1 });
      HG.sfx && HG.sfx.play('compass'); HG.haptic && HG.haptic.play('compass'); this.kick(F.shake, F.T);
      // 같은 색이 나침반에서 가까운 순서로 차례로 터짐
      cells.sort((p, q) => Math.hypot(p[0] - r, p[1] - c) - Math.hypot(q[0] - r, q[1] - c));
      cells = cells.map((rc, i) => (rc.wait = i * F.stagger, rc));
    }
    // 스스로 사라짐 연출
    b.s = 1; this.fx.push(b._ghost = { ghost: b });
    this.tw.to(b, { s: 1.4, a: 0 }, 0.2).then(() => { const i = this.fx.indexOf(b._ghost); if (i >= 0) this.fx.splice(i, 1); });
    await Promise.all(cells.filter(([rr, cc]) => !(rr === r && cc === c)).map((rc) => rc.wait ? this.tw.wait(rc.wait).then(() => this.hit(rc[0], rc[1])) : this.hit(rc[0], rc[1])));
  };

  B.mostColor = function () {
    const n = {};
    for (const row of this.grid) for (const k of row) if (!k.wet && k.b && !k.b.sp && !k.lock) n[k.b.color] = (n[k.b.color] || 0) + 1;
    let best = null;
    for (const col in n) if (!best || n[col] > n[best]) best = col;
    return best || pick(this.st.colors);
  };

  // 드론 목표: 잠금 칸 → 잔해 → 아무 칸 (이미 노리는 칸은 빼고)
  B.droneTarget = function (fr, fc) {
    const locks = [], debris = [], any = [];
    for (let r = 0; r < this.R; r++) for (let c = 0; c < this.C; c++) {
      if (this.targeted.has(K(r, c)) || (r === fr && c === fc)) continue;
      const k = this.grid[r][c];
      if (k.wet) continue;
      if (k.lock > 0) locks.push([r, c]);
      else if (k.debris > 0) debris.push([r, c]);
      else if (k.b && !k.b._dying) any.push([r, c]);
    }
    return locks.length ? pick(locks) : debris.length ? pick(debris) : any.length ? pick(any) : null;
  };

  // 드론 날리기. carry = 싣고 가는 특수 블록 (도착 자리에서 터뜨림)
  B.launchDrone = async function (r, c, b, carry) {
    const tgt = this.droneTarget(r, c);
    HG.sfx && HG.sfx.play('drone'); HG.haptic && HG.haptic.play('droneGo');
    const fly = { ghost: b, fly: true };
    this.fx.push(fly);
    if (!tgt) { await this.tw.to(b, { a: 0 }, 0.2); this.fx.splice(this.fx.indexOf(fly), 1); return; }
    const [tr, tc] = tgt, tk = this.grid[tr][tc];
    this.targeted.add(K(tr, tc));
    tk.glow = 1;
    b.y = r; b.x = c;
    await this.tw.to(b, { x: tc, y: tr }, HG.tuning.droneFly, { ease: 'inOutQuad' });
    this.fx.splice(this.fx.indexOf(fly), 1);
    tk.glow = 0;
    this.targeted.delete(K(tr, tc));
    this.addFx('fx_burst_' + (tk.b ? tk.b.color : 'energy'), tc + 0.5, tr + 0.5, 1.3, 0.3, { s0: 0.4 });
    { const F = HG.tuning.specialFx.drone; this.addFx('fx_shockwave', tc + 0.5, tr + 0.5, F.ring, 0.3, { s0: 0.3, s1: 1.1 }); HG.sfx && HG.sfx.play('droneHit'); HG.haptic && HG.haptic.play('droneHit'); this.kick(F.shake, F.T); }
    if (carry) {
      // 실은 특수 블록을 목표 자리에서 터뜨린다 (먼저 목표 칸을 맞힘)
      await this.hit(tr, tc);
      carry.x = tc; carry.y = tr; carry.a = 1; carry.s = 1;
      await this.trigger(tr, tc, carry);
    } else {
      await this.hit(tr, tc);
    }
  };

  // ---------- 특수 블록 바꾸기 ----------
  // a: (ra,ca)로 옮겨진 블록, b: (rb,cb)로 옮겨진 블록
  B.swapSpecial = async function (a, b, ra, ca, rb, cb) {
    const g = this.grid;
    const sa = a.sp, sb = b.sp;
    const isSteam = (s) => s === 'steam_h' || s === 'steam_v';
    // 한쪽만 특수
    if (!sa || !sb) {
      const [sp, rs, cs, other] = sa ? [a, ra, ca, b] : [b, rb, cb, a];
      if (sp.sp === 'compass') {
        sp._dying = true;
        await this.trigger(rs, cs, sp, { color: other.color });
      } else {
        sp._dying = true;
        // 보통 블록 쪽 매칭이 있으면 함께
        const groups = this.findGroups([sa ? [rb, cb] : [ra, ca]]);
        await Promise.all([this.trigger(rs, cs, sp), groups.length ? this.clearGroups(groups, 1) : null]);
      }
      return;
    }
    // 둘 다 특수: b 자리(=바꾼 상대 자리)를 중심으로
    a._dying = b._dying = true;
    const has = (x) => sa === x || sb === x;
    const cr = ra, cc = ca; // 중심: 밀어 옮긴 블록이 간 자리
    const removeBoth = () => { if (g[ra][ca].b === a) g[ra][ca].b = null; if (g[rb][cb].b === b) g[rb][cb].b = null; };
    a.active = b.active = true;
    this.ev('special', { sp: sa + '+' + sb, r:ra, c:ca, other:[rb,cb] });
    this.ev('merge', { sp: sa + '+' + sb });
    HG.haptic && HG.haptic.play('merge');
    await this.tw.wait(HG.tuning.activeTime);
    const MF = HG.tuning.specialFx.merge;
    if (!(isSteam(sa) && isSteam(sb))) { this.kick(MF.shake, MF.T); HG.haptic && HG.haptic.play('bigMerge'); } // 특수+특수: 크게 흔들림 (증기+증기는 그대로)

    if (sa === 'compass' && sb === 'compass') {
      removeBoth();
      this.addFx('fx_combo_flash', this.C / 2, this.R / 2, 7, 0.6, { s0: 0.3, s1: 1.3 });
      HG.sfx && HG.sfx.play('compass');
      const all = [];
      for (let r = 0; r < this.R; r++) for (let c = 0; c < this.C; c++) all.push(this.hit(r, c));
      await Promise.all(all);
      return;
    }
    if (has('compass')) {
      // 판에서 가장 많은 색의 블록이 모두 그 특수 블록으로 바뀐 뒤 터짐
      const other = sa === 'compass' ? b : a;
      removeBoth();
      const col = this.mostColor();
      this.addFx('fx_combo_flash', cc + 0.5, cr + 0.5, 3, 0.45, { s0: 0.4, s1: 1.4 });
      HG.sfx && HG.sfx.play('compass');
      const turned = [];
      for (let r = 0; r < this.R; r++) for (let c = 0; c < this.C; c++) {
        const k = g[r][c];
        if (!k.wet && k.b && !k.b.sp && !k.lock && !k.debris && k.b.color === col) {
          k.b.sp = isSteam(other.sp) ? pick(['steam_h', 'steam_v']) : other.sp;
          k.b.s = 0.5; this.tw.to(k.b, { s: 1 }, 0.2, { ease: 'outBack' });
          turned.push([r, c]);
        }
      }
      await this.tw.wait(0.35);
      await Promise.all(turned.map(([r, c]) => this.hit(r, c)));
      return;
    }
    if (has('drone')) {
      // 드론이 다른 특수 블록을 싣고 날아가 목표 자리에서 터뜨림
      const [drone, other, dr, dc] = sa === 'drone' ? [a, b, ra, ca] : [b, a, rb, cb];
      removeBoth();
      other.active = false; other._dying = false;
      await this.launchDrone(dr, dc, drone, other);
      return;
    }
    if (isSteam(sa) && isSteam(sb)) {
      removeBoth();
      this.addFx('fx_steam_blast_h', this.C / 2, cr + 0.5, this.C, 0.4, { s0: 0.9, s1: 1.05, fit: true });
      this.addFx('fx_steam_blast_v', cc + 0.5, this.R / 2, this.R, 0.4, { s0: 0.9, s1: 1.05, fit: true, vert: true });
      HG.sfx && HG.sfx.play('steam');
      await this.hitCells(this.cellsOf('row', cr, cc).concat(this.cellsOf('col', cr, cc)));
      return;
    }
    if (has('boiler') && (isSteam(sa) || isSteam(sb))) {
      removeBoth();
      let cells = [];
      for (let d = -1; d <= 1; d++) { cells = cells.concat(this.cellsOf('row', cr + d, cc)).concat(this.cellsOf('col', cr, cc + d)); }
      for (let d = -1; d <= 1; d++) {
        if (this.inb(cr + d, 0)) this.addFx('fx_steam_blast_h', this.C / 2, cr + d + 0.5, this.C, 0.4, { s0: 0.9, s1: 1.05, fit: true });
        if (this.inb(0, cc + d)) this.addFx('fx_steam_blast_v', cc + d + 0.5, this.R / 2, this.R, 0.4, { s0: 0.9, s1: 1.05, fit: true, vert: true });
      }
      HG.sfx && HG.sfx.play('boiler'); // 예전: boom
      await this.hitCells(cells);
      return;
    }
    if (sa === 'boiler' && sb === 'boiler') {
      removeBoth();
      this.addFx('fx_shockwave', cc + 0.5, cr + 0.5, 5.4, 0.5, { s0: 0.3, s1: 1.1 });
      HG.sfx && HG.sfx.play('boiler'); // 예전: boom
      await this.hitCells(this.cellsOf('area', cr, cc, 2));
    }
  };

  B.hitCells = async function (cells) {
    const seen = new Set(), jobs = [];
    for (const [r, c] of cells) { const k = K(r, c); if (seen.has(k)) continue; seen.add(k); jobs.push(this.hit(r, c)); }
    await Promise.all(jobs);
  };

  // ---------- 잔해 들어오기 (규칙 부품이 부름) ----------
  B.spawnDebris = async function (r, c, level) {
    const k = this.grid[r][c];
    const old = k.b;
    k.b = null; k.debris = k.debrisMax = level || 1;
    k.dx = 2.2; // 판 오른쪽 바깥에서 미끄러져 들어옴 (칸 단위)
    if (old) { this.fx.push(old._ghost = { ghost: old }); this.tw.to(old, { a: 0, s: 0.4 }, 0.25).then(() => { const i = this.fx.indexOf(old._ghost); if (i >= 0) this.fx.splice(i, 1); }); }
    HG.sfx && HG.sfx.play('thud'); HG.haptic && HG.haptic.play('debris');
    await this.tw.to(k, { dx: 0 }, 0.35, { ease: 'outCubic' });
  };

  // ---------- 선택·힌트 ----------
  B.setSel = function (rc) {
    if (this.sel) { const k = this.cell(this.sel[0], this.sel[1]); if (k && k.b) k.b.sel = false; }
    this.sel = rc;
    if (rc) { const k = this.cell(rc[0], rc[1]); if (k && k.b) k.b.sel = true; }
  };
  // 힌트(clearHint, update)는 assist.js — 빛나는 테두리 (수정 지시서 4)
})();
