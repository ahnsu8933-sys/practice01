// 도구 3종 버튼 (수정 지시서 4, 모양은 지시서 5 roundButton): 장면 오른쪽 아래 동그란 버튼 3개 + 남은 개수 배지. 글자 없이 아이콘만.
// 렌치(칸 1개 부수기), 증기 펌프(가로 한 줄), 다시 섞기(바로 사용). 이름·개수는 임시 — 값은 스테이지 tools.
(function () {
  const HG = (window.HG = window.HG || {});
  const { Tweener } = HG.util;
  const C = () => HG.colors;

  // ---------- 렌치 내려찍기 그림 (판 위) — 버튼 아이콘은 draw.js icon ----------
  function wrenchIcon(ctx, x, y, s, rot) {
    ctx.save(); ctx.translate(x, y); ctx.rotate(rot == null ? -Math.PI / 4 : rot); ctx.scale(s, s);
    ctx.lineJoin = 'round'; ctx.lineWidth = 1.6; ctx.strokeStyle = '#2a1a10';
    // 자루
    HG.ui.draw.rr(ctx, -2.6, -2, 5.2, 13, 2.4); ctx.fillStyle = '#c9963a'; ctx.fill(); ctx.stroke();
    // 머리 (입 벌린 고리)
    ctx.beginPath(); ctx.arc(0, -6, 6.2, 0, Math.PI * 2); ctx.fillStyle = '#e0b354'; ctx.fill(); ctx.stroke();
    ctx.beginPath(); ctx.rect(-2.2, -13.5, 4.4, 6); ctx.fillStyle = '#1e2747'; ctx.fill();
    ctx.beginPath(); ctx.moveTo(-2.2, -12.2); ctx.lineTo(-2.2, -7.5); ctx.lineTo(2.2, -7.5); ctx.lineTo(2.2, -12.2); ctx.stroke();
    ctx.beginPath(); ctx.arc(-2.2, -4.5, 1.3, 0, Math.PI * 2); ctx.fillStyle = '#fff1c0'; ctx.fill();
    ctx.restore();
  }
  class ToolBar {
    constructor(play) {
      this.play = play; this.bd = play.board; this.T = play.st.tools;
      this.tw = new Tweener(); this.t = 0;
      // 수정 49: 7판부터는 판이 바뀌어도 이어지는 도구 창고(HG.bag). 프롤로그는 예전처럼 그 판에서만
      this.bag = play.st.id >= HG.bagCfg.from ? HG.bag : null;
      this.count = this.bag ? this.bag.counts() : Object.assign({}, this.T.start);
      this.used = {}; this.using = false; this.chainBest = 0; this.note = null;
      this.pop = {}; this.T.list.forEach((n) => (this.pop[n] = { v: 0 }));
      this.fly = []; this.strike = null;
      this.teachT = 0; this.pumpGiven = false; this.unlocked = 0; this.mergeMove = -1;
      this.consumed = false;
    }
    get sel() { return this.bd.toolSel || null; }
    pos(i) { return { x: this.T.x[i], y: this.T.y }; }
    hitButton(x, y) {
      for (let i = 0; i < this.T.list.length; i++) { const p = this.pos(i); if (Math.hypot(x - p.x, y - p.y) <= this.T.d / 2 + 4) return i; }
      return -1;
    }
    ready() { return this.bd.enabled && !this.bd.busy && !(this.bd.lockCheck && this.bd.lockCheck()) && this.play.rules.running && !this.play.holdTime; }
    sync() { if (this.bag) this.count = this.bag.counts(); }
    spent(tool) { return !!this.bag && (this.used[tool] || 0) >= HG.bagCfg.perStage; }
    say(text) { this.note = { text, t: 0 }; } // 도구 버튼 아래 짧은 알림
    // 얻는 법 창: 보는 동안 판이 멈춤
    how() { const p = this.play; if (p.paused) return; p.paused = true; HG.bagUI.how().then(() => { p.paused = false; }); }
    cancel() { if (this.bd.toolSel) { this.bd.toolSel = null; HG.sfx.play('tap'); } }

    // 화면 누름 (PlayScreen.pointer가 먼저 부름). true = 도구가 처리함
    pointer(type, x, y) {
      if (type !== 'down') { if (this.consumed) { if (type === 'up') this.consumed = false; return true; } return false; }
      const i = this.hitButton(x, y);
      if (i >= 0) { this.consumed = true; this.tap(this.T.list[i]); return true; }
      if (!this.bd.toolSel) return false;
      this.consumed = true;
      const rc = this.play.view.cellAt(x, y);
      if (!rc) { this.cancel(); return true; }              // 판 밖을 누르면 취소
      if (this.bd.toolOk(this.bd.toolSel, rc[0], rc[1])) this.use(this.bd.toolSel, rc[0], rc[1]);
      return true;
    }
    tap(tool) {
      if (!this.ready()) return;                              // 판이 움직이는 중에는 눌리지 않음
      this.bd.clearHint();
      if (this.spent(tool)) { HG.sfx.play('nope'); HG.haptic.play('nope'); this.say(HG.text.bag.once); return; }
      if (!this.count[tool]) { HG.sfx.play('nope'); HG.haptic.play('nope'); if (this.bag) this.how(); return; }
      this.pressV = this.pressV || {}; const pv = this.pressV[tool] = { v: 1 }; this.tw.to(pv, { v: 0 }, 0.18, { ease: 'outQuad' }); // 눌린 모습
      if (this.bd.toolSel === tool) { this.cancel(); return; } // 같은 버튼을 다시 누르면 취소
      HG.sfx.play('button');
      if (tool === 'shuffle') { this.bd.toolSel = null; this.use('shuffle'); return; }
      this.bd.toolSel = tool;
    }
    use(tool, r, c) {
      this.bd.toolSel = null;
      if (this.bag) { if (!this.bag.take(tool)) { this.sync(); return; } this.used[tool] = (this.used[tool] || 0) + 1; this.sync(); }
      else this.count[tool]--;
      const P = this.pop[tool]; P.v = 1; this.tw.to(P, { v: 0 }, 0.25);
      if (tool === 'wrench') { // 렌치가 그 칸에 내려찍는 모습 (0.3초)
        const B = HG.layout.board, s = { x: B.x + (c + 0.5) * B.cell, y: B.y + (r + 0.5) * B.cell, k: 0, a: 1 };
        this.strike = s;
        this.tw.to(s, { k: 1 }, this.T.wrenchT, { ease: 'inQuad' }).then(() => this.tw.to(s, { a: 0 }, 0.15)).then(() => { if (this.strike === s) this.strike = null; });
      }
      this.using = true;
      this.bd.useTool(tool, r, c).then((ok) => {
        this.using = false;
        if (ok === false && this.bag) { this.bag.giveBack(tool); this.used[tool]--; this.sync(); } // 쓰이지 않았으면 돌려줌
      });
    }
    // 더 얻기: 판 가운데에서 작은 아이콘이 버튼까지 날아가 숫자가 올라감 (0.5초)
    earn(tool) {
      if (this.count[tool] + this.fly.filter((f) => f.tool === tool).length >= this.T.max[tool]) return;
      const i = this.T.list.indexOf(tool), B = HG.layout.board, p = this.pos(i);
      const f = { tool, x: B.x + B.cell * B.cols / 2, y: B.y + B.cell * B.rows / 2, k: 0, x1: p.x, y1: p.y };
      // 수정 지시서 7: 먼저 컷인 0.9초 (그 판 주인공 + 도구), 끝나면 컷인의 도구 자리에서 버튼으로 날아감
      // 예전: 판 가운데에서 바로 날아감 + make 소리
      const C = HG.cutinCfg; f.x = f.x0 = C.item.x; f.y = f.y0 = C.item.y; f.wait = true;
      this.fly.push(f);
      const lines = HG.text.cutin.tool; this.toolLine = ((this.toolLine || 0) + 1) % lines.length;
      this.play.cutin.show({ face: C.toolFace[this.play.st.id], icon: { wrench: 'wrench', pump: 'steam', shuffle: 'shuffle' }[tool], name: HG.text.aria.tool[tool], line: lines[this.toolLine], kind: 'tool', key: 'tool-' + tool })
        .then(() => { f.wait = false; return this.tw.to(f, { k: 1 }, this.T.flyT, { ease: 'inOutQuad' }); }).then(() => {
        this.fly.splice(this.fly.indexOf(f), 1);
        this.count[tool] = Math.min(this.T.max[tool], this.count[tool] + 1);
        const P = this.pop[tool]; P.v = 1; this.tw.to(P, { v: 0 }, 0.3, { ease: 'outQuad' });
      });
    }
    // 판 신호 → 더 얻기
    onBoard(name, d) {
      const T = this.T;
      if (this.bag) { // 펌프: 한 번 움직여 8연속 (도구로 만든 연속은 빼고). 이겨야 받음
        if (name === 'match' && !this.using && d.combo > this.chainBest) {
          this.chainBest = d.combo;
          if (d.combo === HG.bagCfg.chain && HG.save.cleared().indexOf(this.play.st.id) < 0) this.say(HG.text.bag.chain);
        }
        return;
      }
      if (name === 'match' && !this.using) this.chainBest = Math.max(this.chainBest, d.combo); // 수정 54: 프롤로그 성공 창의 「가장 긴 연속」
      if (name === 'merge') { this.mergeMove = this.bd.moveNo; this.earn('wrench'); }
      if (name === 'moveDone' && d.combo >= T.wrenchCombo && this.mergeMove !== this.bd.moveNo) this.earn('wrench');
      if (name === 'unlock') {
        this.unlocked++;
        if (!this.pumpGiven && this.unlocked >= T.pumpLocks) { this.pumpGiven = true; this.earn('pump'); }
      }
    }
    update(dt) {
      this.t += dt; this.tw.update(dt);
      if (this.note && (this.note.t += dt) > 1.8) this.note = null;
      if (this.teachT > 0) this.teachT -= dt;
      // 처음 한 번 알려 주기 (앱 실행마다 한 번): 40초 남고 잠금이 5개 이상이면 렌치 버튼이 3초 빛남
      const R = this.play.rules, th = this.T.teach;
      if (th && !HG._toolTaught && R.running && R.time <= th.at && this.bd.locksLeft() >= th.locksMin && this.count.wrench > 0) { // 렌치가 있을 때만
        HG._toolTaught = true; this.teachT = th.time;
      }
    }

    // 화면을 읽어 주는 기능용 버튼 (보이지 않음, 터치는 캔버스가 받음)
    makeAria(parent) {
      const T = this.T, A = HG.text.aria;
      this.aria = T.list.map((tool, i) => {
        const p = this.pos(i), h = Math.max(HG.ui.T.touch, T.d);
        return HG.ui.ariaButton(parent, '', p.x - h / 2, p.y - h / 2, h, h, () => this.tap(tool));
      });
      this.ariaText = () => T.list.forEach((tool, i) => this.aria[i].setAttribute('aria-label', A.tool[tool] + ' ' + A.count(this.count[tool])));
      this.ariaText();
    }
    // 수정 지시서 5: 도구 버튼은 roundButton 지름 40 (아이콘: 렌치 · 증기 · 섞기). 개수가 바뀌면 배지가 0.2초 130%
    draw(ctx) {
      const T = this.T, D = HG.ui.draw, busy = !this.ready(), ICON = { wrench: 'wrench', pump: 'steam', shuffle: 'shuffle' };
      if (!this.last) { this.last = Object.assign({}, this.count); this.badgePop = {}; this.pressV = this.pressV || {}; }
      T.list.forEach((tool, i) => {
        const p = this.pos(i), sel = this.bd.toolSel === tool, n = this.count[tool];
        if (this.last[tool] !== n) {
          this.last[tool] = n; const bp = this.badgePop[tool] = { v: 1 };
          this.tw.to(bp, { v: 0 }, HG.ui.T.badge.popT, { ease: 'outQuad' });
          if (this.ariaText) this.ariaText();
        }
        const sc = 1 + this.pop[tool].v * 0.12;
        ctx.save(); ctx.translate(p.x, p.y); ctx.scale(sc, sc);
        D.roundButton(ctx, 0, 0, T.d, {
          icon: ICON[tool], disabled: !n || this.spent(tool), sel, badge: n, badgePop: this.badgePop[tool] ? this.badgePop[tool].v : 0,
          press: this.pressV[tool] ? this.pressV[tool].v : 0, dim: n && busy && !sel ? 0.18 : 0,
        });
        // 렌치 알려 주기: 힌트와 같은 빛나는 테두리
        if (tool === 'wrench' && this.teachT > 0) {
          const H = HG.tuning.hint, a = H.aLo + (H.aHi - H.aLo) * (0.5 + 0.5 * Math.cos(this.t * Math.PI * 2 / H.period));
          const R = T.d / 2 + 2;
          ctx.globalAlpha = a;
          D.sprite(ctx, 'teach|' + R, -R, -R, R * 2, R * 2, 24, (g) => {
            g.beginPath(); g.arc(R, R, R, 0, Math.PI * 2);
            g.lineWidth = H.line; g.strokeStyle = H.color; g.shadowColor = H.glow; g.shadowBlur = H.blur; g.stroke(); g.stroke();
          });
          ctx.globalAlpha = 1;
        }
        ctx.restore();
      });
      // 날아가는 얻은 아이콘
      for (const f of this.fly) {
        if (f.wait) continue;
        const x = f.x0 + (f.x1 - f.x0) * f.k, y = f.y0 + (f.y1 - f.y0) * f.k - Math.sin(Math.PI * f.k) * 40;
        D.roundButton(ctx, x, y, 28, { icon: ICON[f.tool] });
      }
    }
    // 판 위에 그리는 것: 렌치 내려찍기
    // 짧은 알림: 목표 블록의 빛 테두리가 글자를 가리지 않게 맨 위에 따로 그림 (play.js draw)
    drawNote(ctx) {
      if (!this.note) return;
      const D = HG.ui.draw, T = this.T;
      const s = this.note, w = D.measure(ctx, s.text, [13, 800]) + 24, cx = Math.max(w / 2 + 6, Math.min(354 - w / 2, (this.pos(0).x + this.pos(2).x) / 2)), y = T.y + T.d / 2 + 8;
      ctx.save(); ctx.globalAlpha = Math.min(1, s.t / 0.15, (1.8 - s.t) / 0.3);
      D.rr(ctx, cx - w / 2, y, w, 26, 13); ctx.fillStyle = 'rgba(14,20,44,0.94)'; ctx.fill(); ctx.lineWidth = 1.5; ctx.strokeStyle = HG.ui.T.color.brassLight; ctx.stroke();
      D.text(ctx, s.text, cx, y + 13.5, [13, 800], HG.ui.T.color.cream, 'center'); ctx.restore();
    }
    drawOnBoard(ctx) {
      const s = this.strike; if (!s) return;
      ctx.save(); ctx.globalAlpha = s.a;
      wrenchIcon(ctx, s.x + 6, s.y - 34 * (1 - s.k) - 4, 1.5, -Math.PI / 3 + (Math.PI / 3 - Math.PI / 4) * s.k);
      ctx.restore();
    }
  }

  HG.ToolBar = ToolBar;
})();
