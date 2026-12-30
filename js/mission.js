// 미션 안내 (수정 지시서 6): 임무 카드 · 목표 이름표 · 시작 직후 강조 · 막혔을 때 알림 · 실패 창 내용.
// 모양은 참고그림/지시서6_미션안내_미리보기.png, 좌표·색은 지시서 글. 문구는 script.js HG.text.mission (사용자 확정).
(function () {
  const HG = (window.HG = window.HG || {});
  const D = () => HG.ui.draw, TK = () => HG.ui.T, K = () => HG.ui.T.color;

  // 배치 값
  const MI = {
    card: { x: 30, y: 170, w: 300, h: 282, btnY: 380, btnH: 54, retryShow: 1.5 },  // 임무 카드 (panel x 30–330, y 170–452)
    label: { y: 46, h: 20, font: 11, pad: 10, popT: 0.2, pop: 0.18 },             // 목표 이름표 (상단 정보 아래 y 46–66)
    fly: { t: 0.4, size: 16, gap: 0.08, max: 3 },                                 // 판에서 이름표로 날아가는 아이콘
    focus: { t: 3, dangerT: 1.5, bubbleY: 0 },                                    // 시작 직후 강조 3초, 위험 빨간 테두리 1.5초
    stuck: { t: 15, max: 2 },                                                     // 15초 동안 목표가 그대로면 다시 강조 (한 판에 2번)
  };

  // 스테이지마다: 목표 아이콘, 이름표 글, 진행 값(막힘 판단), 강조할 곳, 위험한 곳, 날아갈 아이콘
  const B = () => HG.layout.board;
  const cellsOf = (play, test) => {
    const bd = play.board, out = [];
    for (let r = 0; r < bd.R; r++) for (let c = 0; c < bd.C; c++) { const k = bd.grid[r][c]; if (test(k, r, c)) out.push([r, c]); }
    return out;
  };
  const S = {
    1: {
      icon: 'lock',
      nums: (p) => [p.lampN - p.board.locksLeft(), p.lampN],
      progress: (p) => p.lampN - p.board.locksLeft(),
      cells: (p) => cellsOf(p, (k) => k.lock > 0),
      danger: (p) => { const bx = p.scene.baseX ? p.scene.baseX() : 999, x = Math.min(236, bx - 30); return { x, y: 130, w: 356 - x, h: 150 }; }, // 팔 (벽 밖이면 벽 쪽)
      flyOn: (n, d) => (n === 'unlock' && !d.grab ? 'lock' : null),
    },
    2: {
      icon: 'claw',
      nums: (p) => [Math.ceil(p.mode.hp)],
      progress: (p) => Math.ceil(p.mode.hp),
      rects: (p) => { const a = p.mode.tip(); const x0 = Math.min(a.x, 212) - 34, y0 = 60; return [{ x: x0, y: y0, w: Math.max(a.x, 212) + 34 - x0, h: a.y + 40 - y0 }]; },
      danger: () => ({ x: 4, y: 3, w: 78, h: 38 }),                       // 남은 시간
      flyOn: (n, d) => (n === 'clear' ? 'block_' + d.color : null),
    },
    3: {
      icon: 'level',
      nums: (p) => [Math.floor(p.mode.walk)],
      progress: (p) => Math.floor(p.mode.walk),
      halves: true,                                                         // 판 왼쪽·오른쪽 절반 테두리 (번갈아)
      danger: () => ({ x: 56, y: 14, w: 120, h: 30 }),                      // 수평계
      flyOn: (n, d) => (n === 'clear' && d.c !== 3 ? 'block_' + d.color : null),
    },
    4: {
      icon: 'heart',
      nums: (p) => [Math.floor(p.mode.treat)],
      progress: (p) => Math.floor(p.mode.treat),
      cells: (p) => cellsOf(p, (k) => k.b && !k.b.sp && k.b.color === 'medical' && !(k.lock > 0)),
      danger: () => ({ x: 228, y: 52, w: 122, h: 70 }),                     // 모니터
      flyOn: (n, d) => (n === 'clear' && d.color === 'medical' ? 'block_medical' : null),
    },
    5: {
      icon: 'gears',
      nums: (p) => { const G = p.mode.S.goals; return [p.mode.cnt[0], G[0].need, p.mode.cnt[1], G[1].need]; },
      progress: (p) => p.mode.cnt[0] + p.mode.cnt[1],
      cells: (p) => { const G = p.mode.S.goals.map((g) => g.color); return cellsOf(p, (k) => k.b && !k.b.sp && G.indexOf(k.b.color) >= 0 && !(k.lock > 0)); },
      danger: () => ({ x: 230, y: 168, w: 126, h: 76 }),                    // 드릴
      flyOn: (n, d, p) => { if (n !== 'clear') return null; const G = p.mode.S.goals; const i = G.findIndex((g) => g.color === d.color); return i >= 0 && p.mode.cnt[i] < G[i].need ? 'block_' + d.color : null; },
    },
    6: {
      icon: 'wrench',
      nums: (p) => [Math.floor(p.mode.repair)],
      progress: (p) => Math.floor(p.mode.dealt || 0), // 수리는 저절로 오르니 쌓인 피해(맞춘 블록)로 판단
      rects: () => [{ x: 236, y: 196, w: 108, h: 80 }],                    // 방어선 (바리케이드)
      danger: () => ({ x: 250, y: 150, w: 106, h: 110 }),                   // 벽 쪽 팔
      flyOn: (n, d) => (n === 'unlock' && !d.grab ? 'lock' : null),
    },
  };

  class Mission {
    constructor(play) {
      this.p = play; this.id = play.st.id; this.s = S[this.id] || (play.mode && play.mode.missionDef ? play.mode.missionDef() : null); // 2부: 모드가 줌
      this.T = HG.text.mission;
      this.flies = []; this.flyGap = 0;
      this.labelStr = ''; this.labelPop = 0;
      this.focusT = 0; this.dangerT = 0; this.bubble = null;
      this.stuckT = 0; this.stuckN = 0; this.lastProg = null;
      this.on = false;
    }
    // ---------- 문구 ----------
    nums() { return this.s ? this.s.nums(this.p) : []; }
    labelText() { if (this.s && this.s.label) return this.s.label().join('  '); const f = this.T.label[this.id]; return f ? f.apply(null, this.nums()) : ''; }
    hasCard() { return !!(this.s && (this.s.card || this.T.card[this.id])); }
    nearText() { if (this.s && this.s.near) return this.s.near(); const f = this.T.near[this.id]; if (!f) return ''; if (this.id === 2) { const S0 = this.p.mode.S.hp; return f(Math.round((1 - this.p.mode.hp / S0) * 100)); } return f.apply(null, this.nums()); }
    cardText() {
      if (this.s && this.s.card) return this.s.card(); // 2부: 모드가 채운 글 (작업 지시서3)
      const c = Object.assign({}, this.T.card[this.id]), st = this.p.st;
      const sub = (s) => s.replace('{l}', (st.locks || []).length).replace('{s}', st.S && st.S.slips || '').replace('{t}', st.timeLimit).replace('{a}', st.S && st.S.goals ? st.S.goals[0].need : '').replace('{b}', st.S && st.S.goals ? st.S.goals[1].need : '');
      for (const k in c) c[k] = sub(c[k]);
      return c;
    }

    // ---------- 임무 카드 (판 시작 직전, 시간은 멈춰 있음) ----------
    // retry면 1.5초 보여 주고 저절로 닫힘 (누르면 바로)
    card(retry) {
      if (!this.hasCard()) return Promise.resolve();
      const ui = HG.ui, C = MI.card, c = this.cardText(), k = K();
      const help = HG.text.stageHelp && HG.text.stageHelp[this.id];
      // 수정 지시서 27·29 (화면 ③): 2·3부 판 시작 임무 카드 (임무 이름 + 자동 목표 줄 + 할 일 + 규칙 보기·시작!)
      if (help && HG.ruleUI) {
        return new Promise((done) => {
          let closed = false;
          const close = () => { if (closed) return; closed = true; L.close(); HG.sfx.play('button'); done(); };
          const RU = HG.text.ruleUi, f = ui.font;
          // 수정 49: 글씨를 키우고, 카드 높이는 내용에 맞춤. 너무 길면 한 단계씩 줄임
          const x = 12, w = 336, px = x + 18, tw = w - 36, goals = HG.ruleUI.goalLines(this.p);
          const draw = (box, y0, S) => {
            let curY = y0 + 32;
            const txt = (font, lh, color, s, dx, w1) => { const e = ui.el('div', 'txt abs', { left: px + (dx || 0) + 'px', top: curY + 'px', width: (w1 || tw) + 'px', font: font + 'px ' + f, lineHeight: lh + 'px', color, textAlign: 'left', wordBreak: 'keep-all' }, box, s); return Math.max(lh, (e && e.offsetHeight) || lh); };
            curY += txt('900 ' + (S + 7), S + 13, k.cream, help.name) + 6; // 임무 이름
            for (const g of goals) { // 목표 줄 (자동)
              ui.partCanvas(box, px, curY, 28, 28, 3).paint((ctx) => HG.ruleUI.drawIcon(ctx, g.icon, 14, 14, 26));
              const y1 = curY; curY += 2; const hh = txt('800 ' + (S + 1), 24, '#ffe69a', g.text, 38, tw - 38); curY = y1 + Math.max(30, hh + 6);
            }
            curY += 4;
            ui.el('div', 'abs', { left: px + 'px', top: curY + 'px', width: tw + 'px', height: '1px', background: D().rgba(k.brassLight, 0.35) }, box);
            curY += 10;
            curY += txt('800 ' + (S - 1), 20, k.brassLight, RU.todoHead) + 5; // 이번 판에서 할 일
            for (const ln of help.todo) curY += txt('700 ' + S, Math.round(S * 1.4), k.cream, HG.ruleUI.formatHelpText ? HG.ruleUI.formatHelpText(ln, this.id) : ln) + 8;
            return curY;
          };
          const probe = ui.el('div', 'abs', { left: 0, top: 0, width: '360px', visibility: 'hidden' }, document.getElementById('ui'));
          let S = 16, need = 0;
          for (; S >= 13; S--) { probe.innerHTML = ''; need = draw(probe, 0, S); if (need <= 440) break; }
          S = Math.max(13, S); probe.remove();
          const h = Math.max(320, need + 72), y = Math.round(320 - h / 2);
          const L = ui.win(42, { x, y, w, h, ribbon: '스테이지 ' + this.id, back: () => { closed = true; this.p.opt.onList(); }, buttons: [] }); // 수정 53: 뒤로 가기 = 목록
          draw(L.box, y, S); this.cardSize = S; this.cardH = h;
          // 버튼 2개: 규칙 보기(왼쪽, 남색) · 시작!(오른쪽, 금색)
          const btnY = y + h - 64, btnW = 142, btnH = 46;
          ui.button(L.box, RU.btnRules, x + 18 + btnW / 2, btnY, () => HG.ruleUI.showModal(this.id), btnW, { kind: 'secondary', h: btnH });
          ui.button(L.box, RU.btnStart, x + w - 18 - btnW / 2, btnY, close, btnW, { kind: 'primary', h: btnH, icon: false });
          if (retry) setTimeout(close, C.retryShow * 1000);
        });
      }
      return new Promise((done) => {
        let closed = false;
        const close = () => { if (closed) return; closed = true; L.close(); HG.sfx.play('button'); done(); };
        const L = ui.win(42, { x: C.x, y: C.y, w: C.w, h: C.h, ribbon: this.T.ribbon, back: () => { closed = true; this.p.opt.onList(); }, buttons: [{ label: this.T.start, fn: close, kind: 'primary', y: C.btnY, h: C.btnH, w: 200 }] });
        this.rows(L.box, C.x + 22, C.y + 34, C.w - 44, c, 1);
        if (retry) setTimeout(close, C.retryShow * 1000);
      });
    }
    // 목표 줄 + 구분선 + 실패 줄 (scale 1 = 카드, 작게 = 일시정지 창)
    rows(parent, x, y, w, c, sc) {
      const ui = HG.ui, k = K(), f = HG.ui.font;
      const ic = 30 * sc, gap = 12 * sc, tx = x + ic + gap, tw = w - ic - gap;
      const line = (yy, iconFn, main, sub, col) => {
        ui.partCanvas(parent, x, yy, ic, ic, 4).paint((ctx) => iconFn(ctx, ic));
        const m = ui.el('div', 'txt abs', { left: tx + 'px', top: yy - 2 * sc + 'px', width: tw + 'px', font: '800 ' + Math.round(16 * sc) + 'px ' + f, color: col || k.cream, lineHeight: Math.round(21 * sc) + 'px', wordBreak: 'keep-all', textAlign: 'left' }, parent, main);
        // 지시서 7: 설명이 길어져서 실제 줄 수만큼 아래로 내림
        const mh = Math.max(21 * sc, (m && m.offsetHeight) || 21 * sc), sy = yy - 2 * sc + mh;
        let bottom = sy;
        if (sub) { const e = ui.el('div', 'txt abs', { left: tx + 'px', top: sy + 'px', width: tw + 'px', font: '600 ' + Math.round(12 * sc) + 'px ' + f, color: 'rgba(232,224,204,0.72)', lineHeight: Math.round(16 * sc) + 'px', wordBreak: 'keep-all', textAlign: 'left' }, parent, sub); bottom = sy + ((e && e.offsetHeight) || 16 * sc); }
        return bottom;
      };
      // 수정 지시서 28·29: 2·3부(stageHelp가 있는 판) 잠시 멈춤 창은 새 임무 이름 + 할 일 첫 줄 표시
      const help3 = sc < 1 && HG.text.stageHelp && HG.text.stageHelp[this.id];
      const goalTitle = help3 ? help3.name : c.goal;
      const gb = line(y + 8 * sc, (ctx, s) => this.s.goalIcon ? this.s.goalIcon(ctx,s/2,s/2,s) : drawGoalIcon(ctx, this.s.icon, s / 2, s / 2, s), goalTitle, sc === 1 ? c.goalSub : null);
      // 13장: 2부·3부 임무 카드·일시정지 창 목표 줄에 블록 그림 + 목표 수 함께 표시
      let gb2 = gb;
      if (this.p.st.part >= 2 && this.s.drawGoalBand && sc >= 0.7) {
        const bh = Math.round(22 * sc), bw = Math.round(tw);
        const by = sc === 1 ? gb + 3 : y + 26 * sc;
        ui.partCanvas(parent, tx, by, bw, bh, 4).paint((ctx) => {
          D().panel(ctx, 0, 0, bw, bh, { r: 6 });
          this.s.drawGoalBand(ctx, { x: 0, y: 0, w: bw, h: bh });
        });
        gb2 = by + bh;
      }
      const midY = sc === 1 ? Math.max(y + 88, gb2 + 8) : Math.max(y + 30 * sc, gb2 + 5);  // 예전: y + 88 고정
      ui.el('div', 'abs', { left: x + 'px', top: midY + 'px', width: w + 'px', height: '1px', background: D().rgba(k.brassLight, 0.35) }, parent);
      if (help3 && help3.todo && help3.todo.length && HG.ruleUI) {
        const rawTodo1 = help3.todo[0].replace(/^①\s*/, '');
        const todo1 = HG.ruleUI.formatHelpText ? HG.ruleUI.formatHelpText(rawTodo1, this.id) : rawTodo1;
        const gl = HG.ruleUI.goalLines ? HG.ruleUI.goalLines(this.p) : [];
        let iconKey = (gl[0] && gl[0].icon) || this.p.st.block || 'any';
        if (/홀린/.test(todo1)) iconKey = 'lure';
        else if (/빗물/.test(todo1)) iconKey = 'rain';
        else if (/잡음/.test(todo1)) iconKey = 'static';
        else if (/전선/.test(todo1)) iconKey = 'cable';
        else if (/방패/.test(todo1)) iconKey = 'shield';
        else if (/붉은 원|원 안/.test(todo1)) iconKey = 'aim';
        const yy = midY + 6;
        ui.partCanvas(parent, x, yy, ic, ic, 4).paint((ctx) => HG.ruleUI.drawIcon(ctx, iconKey, ic / 2, ic / 2, ic * 0.92));
        ui.el('div', 'txt abs', {
          left: tx + 'px', top: yy - 1 + 'px', width: tw + 'px',
          font: '700 10.5px ' + f, color: k.cream, lineHeight: '13.5px', wordBreak: 'keep-all', textAlign: 'left',
        }, parent, todo1);
      } else {
        line(midY + (sc === 1 ? 18 : 6 * sc), (ctx, s) => drawBang(ctx, s / 2, s / 2, s * 0.9), c.fail, sc === 1 ? c.failSub : null);
      }
    }

    // ---------- 시작 ----------
    begin() { this.on = true; this.lastProg = this.prog(); this.focus(); }
    prog() { return this.s ? this.s.progress(this.p) : 0; }
    // 목표 강조 3초 + 말풍선 한 번 (+ 처음에는 위험한 곳 빨간 테두리 1.5초)
    focus(again) {
      if (!this.s) return;
      this.focusT = MI.focus.t;
      if (!again) this.dangerT = MI.focus.dangerT;
      const t = this.s.card ? this.s.bubble : this.T.bubble[this.id]; // 2부: 종류 첫 판만 (작업 지시서3)
      if (t) this.bubble = { text: t, t: MI.focus.t };
      HG.sfx.play('tap');
    }

    update(dt) {
      if (this.labelPop > 0) this.labelPop = Math.max(0, this.labelPop - dt / MI.label.popT);
      const str = this.labelText();
      if (str !== this.labelStr) { if (this.labelStr) this.labelPop = 1; this.labelStr = str; }
      for (const f of this.flies) f.k += dt / MI.fly.t;
      this.flies = this.flies.filter((f) => f.k < 1);
      if (this.flyGap > 0) this.flyGap -= dt;
      if (!this.on || this.p.paused) return;
      const running = this.p.rules.running && !this.p.holdTime && !this.p.rules.ending;
      if (this.focusT > 0) this.focusT -= dt;
      if (this.dangerT > 0) this.dangerT -= dt;
      if (this.bubble) { this.bubble.t -= dt; if (this.bubble.t <= 0) this.bubble = null; }
      if (!running) return;
      // 막혔을 때: 15초 동안 목표가 그대로면 강조를 한 번 더 (한 판에 최대 2번)
      const pr = this.prog();
      if (pr !== this.lastProg) { this.lastProg = pr; this.stuckT = 0; }
      else if ((this.stuckT += dt) >= MI.stuck.t && this.stuckN < MI.stuck.max && this.focusT <= 0) { this.stuckN++; this.stuckT = 0; this.focus(true); }
    }

    // 판 신호 → 목표가 진행되면 판에서 아이콘이 이름표로 날아감
    onBoard(name, d) {
      if (!this.s || !this.s.flyOn || !this.on) return;
      const img = this.s.flyOn(name, d, this.p);
      if (!img || this.flyGap > 0 || this.flies.length >= MI.fly.max) return;
      const b = B();
      this.flies.push({ img, x0: b.x + (d.c + 0.5) * b.cell, y0: b.y + (d.r + 0.5) * b.cell, k: 0 });
      this.flyGap = MI.fly.gap;
    }

    // ---------- 그리기 ----------
    // 목표 이름표: 작은 glass 판 + brass 2px 테두리, 글자 11 굵게 cream. 숫자가 바뀌면 0.2초 커졌다 돌아옴
    drawLabel(ctx) {
      if (!this.s || !this.labelStr) return;
      if (this.s.labelAt) return this.drawBand(ctx);
      if (this.s.badge) return this.drawPill(ctx); // 2부 상하 배치 (수정 지시서 11: 앞에 판 종류 그림)
      const L = MI.label, k = K();
      ctx.save();
      ctx.font = '800 ' + L.font + 'px ' + HG.ui.font;
      const w = ctx.measureText(this.labelStr).width + L.pad * 2, x = 180 - w / 2, y = L.y;
      const sc = 1 + L.pop * Math.sin(Math.PI * this.labelPop);
      ctx.translate(180, y + L.h / 2); ctx.scale(sc, sc); ctx.translate(-180, -(y + L.h / 2));
      D().rr(ctx, x, y, w, L.h, L.h / 2); ctx.fillStyle = D().rgba(k.glass, 0.92); ctx.fill();
      ctx.lineWidth = 2; ctx.strokeStyle = k.brass; ctx.stroke();
      ctx.fillStyle = k.cream; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText(this.labelStr, 180, y + L.h / 2 + 0.5);
      ctx.restore();
      // 날아가는 아이콘
      for (const f of this.flies) {
        const e = HG.util.ease.inOutQuad ? HG.util.ease.inOutQuad(f.k) : f.k;
        const tx = 180, ty = L.y + L.h / 2;
        const x = f.x0 + (tx - f.x0) * e, yy = f.y0 + (ty - f.y0) * e - Math.sin(Math.PI * e) * 30;
        const s = MI.fly.size * (1 - 0.3 * e);
        ctx.save(); ctx.globalAlpha = f.k > 0.85 ? (1 - f.k) / 0.15 : 1;
        HG.drawFit(ctx, HG.img(f.img === 'lock' ? 'lock' : f.img), x, yy, s, s);
        ctx.restore();
      }
    }
    // 2부 좌우 배치 목표 띠 (지시서2: 판 칸 위 y 64~92). "목표"는 brassLight, 나머지 cream. 넘치면 글자를 줄임
    // 수정 지시서 11: 글 앞에 판 종류 그림(badge), 구하기 판은 숫자 대신 사람 아이콘을 수만큼 (구한 사람은 채움)
    drawBand(ctx) {
      const R = this.s.labelAt, k = K(), s = this.s, ppl = s.people ? s.people() : null, parts = ppl ? s.label().slice(0, -1) : s.label(), cx = R.x + R.w / 2, cy = R.y + R.h / 2;
      const sc = 1 + MI.label.pop * Math.sin(Math.PI * this.labelPop);
      D().panel(ctx, R.x, R.y, R.w, R.h, { r: 8 });
      if (s.drawGoalBand) return s.drawGoalBand(ctx,R);
      let fs = 13; const font = () => '800 ' + fs + 'px ' + HG.ui.font, gap = () => fs * 0.6, bs = () => fs * 1.25, ps = () => fs * 0.8;
      ctx.save(); ctx.font = font();
      const width = () => parts.reduce((s, p) => s + ctx.measureText(p).width, 0) + gap() * (parts.length - 1)
        + (s.badge ? bs() + gap() : 0) + (ppl ? gap() + ppl[1] * (ps() + 1.5) - 1.5 : 0);
      while (width() > R.w - (s.badge ? 16 : 28) && fs > 9) { fs -= 0.5; ctx.font = font(); }
      ctx.translate(cx, cy); ctx.scale(sc, sc); ctx.translate(-cx, -cy);
      let x = cx - width() / 2; ctx.textBaseline = 'middle'; ctx.textAlign = 'left';
      if (s.badge) { s.badge(ctx, x + bs() / 2, cy, bs()); x += bs() + gap(); }
      parts.forEach((p, i) => { ctx.fillStyle = i === 0 ? k.brassLight : k.cream; ctx.fillText(p, x, cy + 0.5); x += ctx.measureText(p).width + gap(); });
      if (ppl) for (let i = 0; i < ppl[1]; i++) { s.person(ctx, x + ps() / 2, cy, ps(), i < ppl[0]); x += ps() + 1.5; }
      ctx.restore();
      for (const f of this.flies) this.drawFly(ctx, f, cx, cy);
    }
    // 2부 상하 배치 목표 이름표 (이름표 모양은 drawLabel과 같음) + 앞에 판 종류 그림 + 구하기 판 사람 아이콘 (수정 지시서 11, 13장)
    drawPill(ctx) {
      const L = MI.label, k = K(), s = this.s;
      if (s.drawGoalBand) {
        const w = 136, x = 180 - w / 2, y = L.y, cy = y + L.h / 2;
        const sc = 1 + L.pop * Math.sin(Math.PI * this.labelPop);
        ctx.save();
        ctx.translate(180, cy); ctx.scale(sc, sc); ctx.translate(-180, -cy);
        D().rr(ctx, x, y, w, L.h, L.h / 2); ctx.fillStyle = D().rgba(k.glass, 0.92); ctx.fill();
        ctx.lineWidth = 2; ctx.strokeStyle = k.brass; ctx.stroke();
        s.drawGoalBand(ctx, { x, y, w, h: L.h });
        ctx.restore();
        return;
      }
      const ppl = s.people ? s.people() : null, parts = ppl ? s.label().slice(0, -1) : s.label();
      ctx.save(); ctx.font = '800 ' + L.font + 'px ' + HG.ui.font;
      const str = parts.join('  '), g = 6, bs = L.font * 1.4, ps = L.font * 0.95, tw = ctx.measureText(str).width;
      const w = bs + g + tw + (ppl ? g + ppl[1] * (ps + 2) - 2 : 0) + L.pad * 2, x = 180 - w / 2, y = L.y, cy = y + L.h / 2;
      const sc = 1 + L.pop * Math.sin(Math.PI * this.labelPop);
      ctx.translate(180, cy); ctx.scale(sc, sc); ctx.translate(-180, -cy);
      D().rr(ctx, x, y, w, L.h, L.h / 2); ctx.fillStyle = D().rgba(k.glass, 0.92); ctx.fill();
      ctx.lineWidth = 2; ctx.strokeStyle = k.brass; ctx.stroke();
      let xx = x + L.pad; s.badge(ctx, xx + bs / 2, cy, bs); xx += bs + g;
      ctx.fillStyle = k.cream; ctx.textAlign = 'left'; ctx.textBaseline = 'middle'; ctx.fillText(str, xx, cy + 0.5); xx += tw + g;
      if (ppl) for (let i = 0; i < ppl[1]; i++) { s.person(ctx, xx + ps / 2, cy, ps, i < ppl[0]); xx += ps + 2; }
      ctx.restore();
    }
    drawFly(ctx, f, tx, ty) {
      const e = HG.util.ease.inOutQuad ? HG.util.ease.inOutQuad(f.k) : f.k;
      const x = f.x0 + (tx - f.x0) * e, yy = f.y0 + (ty - f.y0) * e - Math.sin(Math.PI * e) * 30;
      const s = MI.fly.size * (1 - 0.3 * e);
      ctx.save(); ctx.globalAlpha = f.k > 0.85 ? (1 - f.k) / 0.15 : 1;
      HG.drawFit(ctx, HG.img(f.img === 'lock' ? 'lock' : f.img), x, yy, s, s);
      ctx.restore();
    }
    // 시작 직후 강조 (노란 테두리 깜빡임) + 위험 빨간 테두리 + 말풍선
    drawOver(ctx, t) {
      if (!this.s || !this.on) return;
      const view = this.p.view, b = B();
      if (this.focusT > 0) {
        const fade = Math.min(1, this.focusT / 0.3);
        const s = this.s;
        if (s.cells) { const cells = s.cells(this.p); if (cells.length) view.drawHint(ctx, { cells, locks: [], a: fade }, t); }
        if (s.rects) for (const r of s.rects(this.p)) glowRect(ctx, r, t, fade, 'yellow');
        if (s.halves) { // 판 왼쪽·오른쪽 3열 테두리를 번갈아
          const left = Math.floor(t / 0.6) % 2 === 0, w = b.cell * 3;
          glowRect(ctx, { x: left ? b.x : b.x + b.cell * 4, y: b.y, w, h: b.cell * 7 }, t, fade, 'yellow');
        }
      }
      if (this.dangerT > 0 && this.s.danger) {
        const r = this.s.danger(this.p), a = Math.min(1, this.dangerT / 0.3);
        glowRect(ctx, r, t, a, 'red');
        drawBang(ctx, r.x + r.w - 2, r.y + 2, 18, a);
      }
      if (this.bubble) this.drawBubble(ctx);
    }
    drawBubble(ctx) {
      const s = this.s, b = B(), k = K(), str = this.bubble.text;
      ctx.save();
      ctx.font = '800 14px ' + HG.ui.font;
      const w = Math.min(300, ctx.measureText(str).width + 24), h = 30;
      // 꼬리가 가리킬 곳: 강조 칸들의 가운데 위 (없으면 판 위 가운데)
      let tx = 180, ty = b.y;
      const cells = s.cells ? s.cells(this.p) : [];
      if (cells.length) {
        const top = Math.min(...cells.map((c) => c[0]));
        const row = cells.filter((c) => c[0] === top).map((c) => c[1]);
        tx = b.x + ((Math.min(...row) + Math.max(...row)) / 2 + 0.5) * b.cell; ty = b.y + top * b.cell + 2;
      } else if (s.rects) { const r = s.rects(this.p)[0]; tx = r.x + r.w / 2; ty = r.y + r.h; }
      let y = ty - 12 - h;
      if (s.rects && !cells.length) y = ty + 12; // 장면 쪽을 가리키면 그 아래
      if (y < 70) y = ty + 12;
      const x = Math.max(10, Math.min(350 - w, tx - w / 2));
      const a = Math.min(1, this.bubble.t / 0.3);
      ctx.globalAlpha = a;
      D().bubble(ctx, x, y, w, h, tx, y < ty ? ty - 2 : ty + 2);
      ctx.fillStyle = k.line; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText(str, x + w / 2, y + h / 2 + 1);
      ctx.restore();
    }

    // ---------- 실패 창 내용 (아이콘 + 이유를 크게, 얼마나 가까웠는지, 팁). '다음 판은 조금 쉬워져요'는 2026-12-05 사용자 요청으로 뺌 ----------
    failContent(box, helpUp, y0) {
      const ui = HG.ui, k = K(), f = HG.ui.font, msg = HG.text.stageFail[this.id] || (this.p.st.part >= 2 ? '' : HG.text.fail.msg); // 2부 이후: 큰 실패 문구는 비움
      const up = msg ? 0 : 40; // 2부: 큰 문구가 없으면 '얼마나 가까웠나'와 팁을 그만큼 올림 (정함)
      const help = HG.text.stageHelp && HG.text.stageHelp[this.id];
      // 수정 지시서 27·29 (화면 ④): 2·3부 실패 창 (실패 큰 글자 + 실패 이유 + 다음엔 이렇게 해 봐요 상자)
      if (help && HG.ruleUI) {
        const RU = HG.text.ruleUi;
        const mode = this.p.mode;
        const crit = !!(mode && (mode.critical || mode.lost || (mode.movesLeft && mode.movesLeft() > 0)));
        const title = crit ? help.fail : (help.fail === '이동이 모자랐어요' ? help.fail : '이동이 모자랐어요');
        const rawReason = crit ? help.reason : RU.moveReason;
        let reason = rawReason.replace(/\{limit\}/g, String((mode && mode.limit) || 5));
        if (HG.ruleUI.formatHelpText) reason = HG.ruleUI.formatHelpText(reason, this.id);
        const tips = crit ? help.tips : (help.fail === '이동이 모자랐어요' ? help.tips : RU.moveTips);
        ui.partCanvas(box, 180 - 20, y0, 40, 40, 6).paint((ctx) => drawBang(ctx, 20, 20, 36));
        ui.el('div', 'txt abs', {
          left: '40px', width: '280px', top: (y0 + 46) + 'px', textAlign: 'center',
          font: '900 17px ' + f, color: '#ffd070', lineHeight: '22px', wordBreak: 'keep-all',
        }, box, title);
        ui.el('div', 'txt abs', {
          left: '40px', width: '280px', top: (y0 + 72) + 'px', textAlign: 'center',
          font: '600 11.5px ' + f, color: 'rgba(232,224,204,0.85)', lineHeight: '16px', wordBreak: 'keep-all',
        }, box, reason);
        // "다음엔 이렇게 해 봐요" 상자
        const nTip = Math.min(3, tips.length), bx = 42, by = y0 + 102, bw = 276, bh = 88 + (nTip > 2 ? 28 : 0); // 5부 2·3장 장치 판은 팁 3개
        ui.el('div', 'abs', {
          left: bx + 'px', top: by + 'px', width: bw + 'px', height: bh + 'px',
          borderRadius: '8px', background: 'rgba(12,16,36,0.72)',
          border: '1px solid ' + D().rgba(k.brassLight, 0.45),
        }, box);
        ui.el('div', 'txt abs', {
          left: (bx + 12) + 'px', top: (by + 8) + 'px', width: (bw - 24) + 'px',
          font: '800 11px ' + f, color: '#7dffb2', textAlign: 'left',
        }, box, RU.tipsHead);
        tips.slice(0, nTip).forEach(([ic, txt], idx) => {
          const ty = by + 28 + idx * 28;
          ui.partCanvas(box, bx + 12, ty, 22, 22, 3).paint((ctx) => HG.ruleUI.drawIcon(ctx, ic, 11, 11, 20));
          ui.el('div', 'txt abs', {
            left: (bx + 42) + 'px', top: (ty + 3) + 'px', width: (bw - 52) + 'px',
            font: '700 12px ' + f, color: k.cream, textAlign: 'left', wordBreak: 'keep-all',
          }, box, txt);
        });
        return;
      }
      ui.partCanvas(box, 180 - 22, y0, 44, 44, 6).paint((ctx) => drawBang(ctx, 22, 22, 40));
      const t = (top, str, font, col, lh) => ui.el('div', 'txt abs', { left: '56px', width: '248px', top: top + 'px', textAlign: 'center', font, color: col, lineHeight: lh + 'px', wordBreak: 'keep-all' }, box, str);
      t(y0 + 50, msg, '800 18px ' + f, k.cream, 24);
      t(y0 + 104 - up, this.nearText(), '800 14px ' + f, k.amber || k.brassLight, 18);
      t(y0 + 126 - up, (this.s && this.s.tip ? this.s.tip() : this.T.tip[this.id]) || '', '600 12px ' + f, 'rgba(232,224,204,0.8)', 16);
    }
  }

  // ---------- 그림 ----------
  // 목표 아이콘 (놋쇠색). gears = 톱니·번개 블록 그림 둘, level = 수평계
  function drawGoalIcon(ctx, name, cx, cy, s) {
    const k = K();
    if (name === 'fire') {
      ctx.save(); ctx.translate(cx,cy); ctx.scale(s/30,s/30);
      for (const [scale,color] of [[1,'#f25421'],[0.65,'#ffb32c'],[0.35,'#fff3bc']]) {
        ctx.save(); ctx.translate(0,14); ctx.scale(scale,scale);
        ctx.beginPath(); ctx.moveTo(0,0); ctx.bezierCurveTo(-20,-3,-4,-18,-3,-29);
        ctx.bezierCurveTo(5,-24,12,-13,10,-7); ctx.quadraticCurveTo(8,0,0,0);
        ctx.fillStyle=color; ctx.fill(); ctx.restore();
      }
      ctx.restore(); return;
    }
    if (name === 'gears') {
      HG.drawFit(ctx, HG.img('block_parts'), cx - s * 0.24, cy, s * 0.62, s * 0.62);
      HG.drawFit(ctx, HG.img('block_energy'), cx + s * 0.24, cy, s * 0.62, s * 0.62);
      return;
    }
    if (name === 'level') {
      ctx.save(); ctx.translate(cx, cy);
      D().rr(ctx, -s * 0.46, -s * 0.16, s * 0.92, s * 0.32, s * 0.16); ctx.fillStyle = k.brassDark; ctx.fill();
      ctx.lineWidth = 2; ctx.strokeStyle = k.brassLight; ctx.stroke();
      ctx.beginPath(); ctx.arc(0, 0, s * 0.1, 0, Math.PI * 2); ctx.fillStyle = k.green; ctx.fill();
      ctx.beginPath(); ctx.moveTo(-s * 0.18, -s * 0.16); ctx.lineTo(-s * 0.18, s * 0.16); ctx.moveTo(s * 0.18, -s * 0.16); ctx.lineTo(s * 0.18, s * 0.16); ctx.lineWidth = 1.5; ctx.stroke();
      ctx.restore();
      return;
    }
    if (/^(block_|debris_)/.test(name)) { HG.drawFit(ctx, HG.img(name), cx, cy, s, s); return; } // 2부: 블록·잔해 그림
    D().icon(ctx, name, cx, cy, s, k.brassLight);
  }
  // 빨간 동그라미 느낌표
  function drawBang(ctx, cx, cy, s, a) {
    const k = K();
    ctx.save(); if (a != null) ctx.globalAlpha *= a;
    ctx.beginPath(); ctx.arc(cx, cy, s / 2, 0, Math.PI * 2); ctx.fillStyle = k.red; ctx.fill();
    ctx.lineWidth = Math.max(1.5, s / 14); ctx.strokeStyle = k.line; ctx.stroke();
    ctx.fillStyle = '#fff'; ctx.font = '900 ' + Math.round(s * 0.62) + 'px ' + HG.ui.font; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText('!', cx, cy + s * 0.04);
    ctx.restore();
  }
  // 빛나는 테두리 (힌트 테두리와 같은 모양). 번짐은 미리 그린 그림 (매 프레임 shadowBlur 없음)
  function glowRect(ctx, r, t, a, kind) {
    const H = HG.tuning.hint, red = kind === 'red';
    const blink = H.aLo + (H.aHi - H.aLo) * (0.5 + 0.5 * Math.cos(t * Math.PI * 2 / (red ? 0.5 : H.period)));
    const w = Math.round(r.w), h = Math.round(r.h);
    ctx.save(); ctx.globalAlpha = blink * a;
    D().sprite(ctx, 'mglow|' + kind + '|' + w + '|' + h, r.x, r.y, w, h, 24, (c) => {
      c.lineWidth = 3; c.strokeStyle = red ? '#ff6a5a' : H.color;
      c.shadowColor = red ? '#ff3020' : H.glow; c.shadowBlur = red ? 12 : H.blur;
      D().rr(c, 1.5, 1.5, w - 3, h - 3, 10); c.stroke(); c.stroke();
    });
    ctx.restore();
  }

  HG.Mission = Mission;
  HG.mission = { MI, drawGoalIcon, drawBang };
})();
