// 스테이지 플레이 화면: 옆 단면 장면 + 판 + 상단 정보 띠 + 일시정지 + ?dev (수정 지시서 2)
(function () {
  const HG = (window.HG = window.HG || {});
  const { Tweener } = HG.util;
  const D = () => HG.ui.draw;

  class PlayScreen {
    // opt: { stageId, tutorial: bool, onWin, onFail, onTitle, onRetry, onList }
    constructor(opt) {
      this.opt = opt;
      this.music = HG.sfx.music.forStage(opt.stageId); // 홀수·짝수 판에 고정, 재도전도 같은 곡
      this.st = (opt.make || HG.stages.make)(opt.stageId, opt.helpLv || 0); // opt.make = 오늘의 임무 // 실패 도움 단계를 넣은 사본 (수정 지시서 6)
      // 판 자리: 프롤로그 값(HG.layout.board0)에 모드가 정한 값을 덮어씀 (2부 좌우 배치 4×12 판). 프롤로그는 그대로
      const M0 = this.st.mode && HG.modes && HG.modes[this.st.mode];
      if (!HG.layout.board0) HG.layout.board0 = HG.layout.board;
      HG.layout.board = Object.assign({}, HG.layout.board0, M0 && M0.boardAt ? M0.boardAt(this.st) : null);
      if (M0 && M0.prepare) M0.prepare(this.st);
      if (opt.noTools) this.st.tools = null; // 오늘의 임무: 모아 둔 도구를 쓰지 않음
      this.tw = new Tweener();            // 판 시간 (일시정지 때 멈춤)
      this.board = new HG.Board(this.st, this.tw, (n, d) => this.onBoard(n, d));
      this.view = new HG.BoardView(this.board);
      this.rules = new HG.Rules(this.st, this.board, (n, d) => this.onRules(n, d));
      // 스테이지 2~6: 모드 하나가 장면 + 규칙 + 상단 정보를 맡는다 (js/modes/). 스테이지 1은 SideScene + 잠금 규칙
      const M = this.st.mode && HG.modes && HG.modes[this.st.mode];
      this.mode = M ? new M(this) : null;
      this.scene = this.mode || new HG.scene.SideScene(this.st);
      if (this.mode) {
        if (this.mode.judge) this.rules.judge = () => this.mode.judge();
        if (this.mode.hintPref) this.board.hintPref = (cells, colors) => this.mode.hintPref(cells, colors);
        if (typeof this.mode.movesLeft === 'function') this.board.lockCheck = () => this.mode.movesLeft() <= 0;
      }
      this.paused = false;
      this.holdTime = false;               // 튜토리얼·대화 중 시간 멈춤
      this.locksShown = this.board.locksLeft();
      // 위쪽 정보 띠 (수정 지시서 5): 압력계 = 남은 시간 비율, 램프 = 처음 잠금 수 (풀린 만큼 초록)
      this.totalTime = this.rules.time;
      this.lampN = this.locksShown;
      this.lampFlash = new Array(this.lampN).fill(0);
      this.t = 0;
      this.scene.setTime(this.rules.time);
      this.tools = this.st.tools ? new HG.ToolBar(this) : null; // 도구 3종 (수정 지시서 4)
      this.mission = new HG.Mission(this);                        // 미션 안내 (수정 지시서 6)
      this.cutin = new HG.CutIn(this);                            // 아이템 컷인 (수정 지시서 7)
      this.tension = new HG.Tension(this);                        // 공통 긴장 연출 (수정 지시서 7)
      // 스테이지 1 힌트: 잠금 바로 옆에서 맞추는 수를 가장 먼저 (수정 지시서 6)
      if (!this.mode) this.board.hintPref = (cells) => cells.some(([r, c]) => [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([dr, dc]) => { const k = this.board.cell(r + dr, c + dc); return k && k.lock > 0; }));
    }

    enter() {
      const ui = HG.ui, cfg = ui.cfg;
      ui.clear();
      this.hud = ui.layer(10);
      // 수정 지시서 27 (3-3): 소리 버튼 왼쪽에 둥근 "?" 규칙 버튼 (지름 28, roundButton이 40×40 터치 영역 자동 보장)
      if (HG.ruleUI) {
        const qx = cfg.helpBtn.cx, qy = cfg.helpBtn.cy;
        this.helpBtn = ui.roundButton(this.hud, null, qx, qy, cfg.helpBtn.d, () => {
          if (this.paused || this.rules.ending) return;
          this.paused = true;
          HG.ruleUI.showModal(this.st.id, () => { this.paused = false; });
        }, { label: '?', aria: HG.text.ruleUi.modalTitle });
        this.helpBtn.style.display = 'none';
      }
      ui.roundButton(this.hud, 'pause', cfg.pauseBtn.cx, cfg.pauseBtn.cy, cfg.pauseBtn.d, () => this.pause(), { aria: HG.text.aria.pause });
      if (this.tools) this.tools.makeAria(this.hud);
      if (HG.dev) this.makeDev();
      this.updateHud();
      // 시작 장면에서 넘어오면: 퍼즐판이 0.4초 동안 밝아진 뒤 시간이 흐르기 시작한다
      const dim = this.scene.boardDim;
      const ready = dim.a > 0 ? this.scene.tw.to(dim, { a: 0 }, 0.4) : Promise.resolve();
      // 수정 지시서 27: 새 장치 자동 카드(처음만) → 임무 카드 → 튜토리얼(처음만) → 판 처음 대화 → 시작
      ready.then(() => { // 수정 49: 도구 첫 선물 (7판부터, 평생 한 번)
        if (this.leftScreen || this.st.id < HG.bagCfg.from || this.opt.noTools) return null; // 도구 버튼이 없는 59판도 받음
        return HG.bagUI.gift(HG.bag.first()).then(() => { if (this.tools) this.tools.sync(); });
      }).then(() => (!this.leftScreen && !this.opt.retry && HG.ruleUI ? HG.ruleUI.showAuto(this.st.id) : null))
        .then(() => (!this.leftScreen ? this.mission.card(!!this.opt.retry) : null))
        .then(() => (!this.leftScreen && this.opt.tutorial ? this.runTutorial() : null))
        .then(() => (!this.leftScreen && this.mode && this.mode.preStart ? this.mode.preStart() : null)) // 2부: 판 처음 상반신 대화 (수정 지시서 11). 프롤로그 모드에는 없음
        .then(() => {
          if (this.leftScreen) return;
          if (this.helpBtn) this.helpBtn.style.display = '';
          this.start();
          this.mission.begin();
        });
    }
    get band() { return { top: [45, 50], bottom: '#141a38' }; } // 수정 45: 긴 화면의 위아래 띠
    start() { this.rules.start(); if (this.mode && this.mode.onStart) this.mode.onStart(); }

    // ---------- 튜토리얼 (처음 할 때만) ----------
    // 판 위에 말풍선으로 하나씩, 화면을 누르면 다음. 안내 중에는 시간이 멈춘다.
    runTutorial() {
      if (this.mode) { // 스테이지 2~6: 모드가 정한 말풍선 (없으면 건너뜀)
        const steps = this.mode.tutorialSteps ? this.mode.tutorialSteps() : null;
        return steps && steps.length ? this.runBubbles(steps) : null;
      }
      const B = HG.layout.board, cs = B.cell, T = HG.text.tutorial;
      const mv = this.board.findMoves()[0];
      const ctr = ([r, c]) => ({ x: B.x + (c + 0.5) * cs, y: B.y + (r + 0.5) * cs });
      const steps = [];
      if (mv) {
        const a = ctr(mv[0]), b = ctr(mv[1]);
        const x0 = Math.min(a.x, b.x) - cs / 2, y0 = Math.min(a.y, b.y) - cs / 2;
        const hole = { x: x0, y: y0, w: Math.abs(a.x - b.x) + cs, h: Math.abs(a.y - b.y) + cs };
        steps.push({ text: T[0], hole, finger: [a, b] });
      } else steps.push({ text: T[0], hole: { x: B.x, y: B.y, w: cs * 7, h: cs * 7 } });
      const locks = this.st.locks;
      const rs = locks.map((l) => l[0]), cs2 = locks.map((l) => l[1]);
      steps.push({ text: T[1], hole: { x: B.x + Math.min(...cs2) * cs, y: B.y + Math.min(...rs) * cs, w: (Math.max(...cs2) - Math.min(...cs2) + 1) * cs, h: (Math.max(...rs) - Math.min(...rs) + 1) * cs } });
      steps.push({ text: T[2], hole: { x: 4, y: 3, w: 78, h: 38 } }); // 상단 왼쪽 남은 시간 (압력계 + 숫자)
      return this.runBubbles(steps);
    }
    // 판 도중 말풍선 (스테이지 3 첫 내리치기 등): 시간이 멈추고, 누르면 이어짐
    tip(text, hole) {
      if (this.tut || this.rules.ending) return Promise.resolve();
      return this.runBubbles([{ text, hole }]);
    }
    // 말풍선 여러 개를 차례로 (판 위에 구멍 + 말풍선). 안내 중에는 시간이 멈춘다
    runBubbles(steps) {
      this.holdTime = true; this.board.enabled = false;
      // 말풍선 글자: 크림 바탕 위 진한 갈색 (수정 지시서 2 — 16px 굵게, 줄 간격 22px, 안쪽 여백 12px, 최대 폭 300px)
      const Bc = HG.ui.cfg.bubble, C = HG.colors;
      const box = HG.ui.el('div', 'abs', { width: 'max-content', maxWidth: Bc.maxW + 'px', padding: Bc.pad + 'px', zIndex: 15, wordBreak: 'keep-all' }, this.hud);
      // 글자는 캔버스에 그림 (2026-12-06 삼성 인터넷 다크 모드가 HTML 글자색을 바꿔 안 보이던 문제. 예전: div 글자)
      const tc = HG.ui.textCanvas(box), F = (px) => '700 ' + px + 'px ' + HG.ui.font;
      const txt = { set textContent(v) {
        tc.set([{ text: v, font: F(Bc.font), color: C.line, lineH: Bc.lineH }, { text: HG.text.tutorialMore, font: F(Bc.more), color: C.brassDark, lineH: 16, align: 'right', top: 2 }], Bc.maxW - Bc.pad * 2);
      } };
      return new Promise((done) => {
        let i = 0;
        const show = () => {
          const st = steps[i];
          txt.textContent = st.text;
          // 글자 크기에 맞춰 말풍선 크기를 정하고, 대상 아래 공간이 넉넉하면 아래, 아니면 위
          const bw = box.offsetWidth, bh = box.offsetHeight;
          const below = st.hole.y + st.hole.h + 18 + bh < 630;
          const by = below ? st.hole.y + st.hole.h + 18 : st.hole.y - 18 - bh;
          const bx = Math.max(10, Math.min(350 - bw, st.hole.x + st.hole.w / 2 - bw / 2));
          st.bubble = { x: bx, y: by, w: bw, h: bh, tx: st.hole.x + st.hole.w / 2, ty: below ? st.hole.y + st.hole.h + 2 : st.hole.y - 2 };
          Object.assign(box.style, { left: bx + 'px', top: by + 'px' });
          this.tut = st; this.tutT = 0;
        };
        this.tutNext = () => {
          if (this.tutT < 0.3) return; // 실수로 두 번 넘기지 않게
          HG.sfx.play('tap');
          i++;
          if (i >= steps.length) { this.tut = null; this.tutNext = null; box.remove(); this.holdTime = false; if (this.rules.running) this.board.enabled = true; done(); }
          else show();
        };
        show();
      });
    }
    drawTutorial(ctx) {
      const st = this.tut, h = st.hole, d = D();
      ctx.save();
      d.rr(ctx, h.x, h.y, h.w, h.h, 10); // rr이 새 경로를 시작하므로 바깥 사각형은 그다음에 더한다
      ctx.rect(0, 0, 360, 640);
      ctx.fillStyle = 'rgba(8,10,25,0.55)'; ctx.fill('evenodd');
      d.rr(ctx, h.x, h.y, h.w, h.h, 10); ctx.lineWidth = 3; ctx.strokeStyle = HG.colors.text; ctx.stroke();
      ctx.restore();
      const b = st.bubble;
      d.bubble(ctx, b.x, b.y, b.w, b.h, b.tx, b.ty);
      if (st.finger) {
        const [p, q] = st.finger, k = 0.5 - 0.5 * Math.cos(this.tutT * 3); // 두 블록 사이 왕복
        d.finger(ctx, p.x + (q.x - p.x) * k, p.y + (q.y - p.y) * k + 6);
      }
    }
    exit() { this.leftScreen = true; if (this.tension) this.tension.stop(); if (!this.clearHandedOff) HG.sfx.music.cancelSuccess(this); HG.ui.clear(); }

    // ---------- 판·규칙 신호 → 장면 (보여 주기만 — 남은 시간과 팔 위치는 바꾸지 않는다) ----------
    onBoard(name, d) {
      const sc = this.scene;
      if (this.tools) this.tools.onBoard(name, d);
      else if (name === 'match') this.chainBest = Math.max(this.chainBest || 0, d.combo); // 도구 버튼이 없는 59판도 연속을 셈
      this.mission.onBoard(name, d);
      if (name === 'match' && d.combo >= 2) { // 수정 47: 「2연속!」
        const cs = d.groups[0].cells, B = HG.layout.board, n = cs.length, mid = (i) => cs.reduce((s, q) => s + q[i], 0) / n + 0.5;
        this.chain = { n: d.combo, t: 0, x: Math.max(B.x + 60, Math.min(B.x + B.cell * B.cols - 60, B.x + mid(1) * B.cell)), y: Math.max(B.y + 30, B.y + mid(0) * B.cell) };
      }
      if (this.mode) { if (this.mode.onBoard) this.mode.onBoard(name, d); return; }
      if (name === 'match') sc.onMatch(d);
      if (name === 'unlock') sc.onUnlock(d.index);
      if (name === 'special') sc.onSpecial(d);
      if (name === 'combo') sc.onCombo(d);
    }
    onRules(name, d) {
      const sc = this.scene;
      if (name === 'debrisWarn' && sc.onDebrisWarn) sc.onDebrisWarn(d);
      if (name === 'debrisIn' && sc.onDebrisIn) sc.onDebrisIn(d);
      if (name === 'fail') HG.sfx.music.want(null, 0.8);
      if (name === 'win') this.win();
      if (name === 'fail') this.fail();
    }
    // 성공 판정 순간에 연주한다. 판 끝 대화가 끝날 때 다시 재생하지 않는다.
    beginClearMusic() {
      if (this.leftScreen || this.winStarted) return false;
      this.winStarted = true;
      HG.sfx.music.want('title');
      HG.sfx.play('win', { owner: this });
      return true;
    }
    clearStillActive() { return !this.leftScreen && HG.screen === this; }
    // 퍼즐을 다 풀면 시간과 팔이 그 자리에서 멈추고 성공 장면으로
    async win() {
      if (!this.beginClearMusic()) return;
      const S = this.st.S, left = this.mode && this.mode.movesLeft && S && S.moves ? this.mode.movesLeft() / S.moves : 0; // 수정 49: 남긴 이동 비율
      this.scene.freeze();
      HG.haptic.play('win');
      await this.scene.tw.wait(0.5);
      if (!this.clearStillActive()) return;
      if (this.mode && this.mode.winTalk) await this.mode.winTalk(); // 2부: 판 끝 대사 (+ 징조)
      if (!this.clearStillActive()) return;
      const fresh = HG.save.cleared().indexOf(this.st.id) < 0;
      HG.save.markCleared(this.st.id);
      const got = HG.bag.win(this.st.id, fresh, left, this.tools ? this.tools.chainBest : this.chainBest || 0); // 저장부터 하고 창을 보여 줌
      if (this.st.id !== 185) await HG.bagUI.gift(got); // 185판은 엔딩을 끊지 않게 조용히
      if (!this.clearStillActive()) return;
      this.clearHandedOff = true; // 정상적인 결과·후속 컷신에서는 성공 연주를 마저 들려준다.
      this.opt.onWin && this.opt.onWin();
    }
    async fail() {
      HG.sfx.play('fail'); HG.haptic.play('fail');
      this.helpUp = HG.flow && HG.flow.failed ? HG.flow.failed(this.st.id) : false; // 다음 판이 쉬워지는지
      const cheer = HG.bag.fail(this.st.id); // 수정 49: 응원 선물
      await this.scene.failSequence();
      await HG.bagUI.gift(cheer);
      this.showFail();
    }
    // 실패 결과 창 (지시서 5): panel x 40–320, y 190–450, 리본 제목, 판 테두리 red 번짐 1초. 주 = 다시 하기, 보조 = 스테이지 목록
    showFail() {
      // 수정 지시서 27·29 (화면 ④): 2·3부 실패 창 (넓은 다시 하기 + 나란히 규칙 보기·스테이지 목록)
      const T = HG.text.fail, id = this.st.id;
      if (HG.text.stageHelp && HG.text.stageHelp[id] && HG.ruleUI) {
        const RU = HG.text.ruleUi;
        const L = HG.ui.win(40, {
          x: 24, y: 122, w: 312, h: 404, ribbon: this.opt.failRibbon || HG.text.failRibbon(id), glow: 'red', back: () => this.opt.onList(),
          buttons: [
            { label: T.retry, fn: () => this.opt.onRetry(), kind: 'primary', y: 392, w: 264, h: 48 },
          ],
        });
        HG.ui.button(L.box, RU.btnRules, 48 + 63, 452, () => HG.ruleUI.showModal(id), 126, { kind: 'secondary', h: 44 });
        HG.ui.button(L.box, this.opt.listLabel || T.list, 186 + 63, 452, () => this.opt.onList(), 126, { kind: 'secondary', h: 44 });
        this.mission.failContent(L.box, this.helpUp, 148);
        return;
      }
      // 수정 지시서 6: 실패 아이콘 + 이유를 크게, 얼마나 가까웠는지, 한 줄 팁 (다음 판 알림 문구는 사용자 요청으로 뺌)
      const L = HG.ui.win(40, {
        x: 40, y: 160, w: 280, h: 330, ribbon: this.opt.failRibbon || HG.text.failRibbon(id), glow: 'red', back: () => this.opt.onList(),
        buttons: [
          { label: T.retry, fn: () => this.opt.onRetry(), kind: 'primary', y: 340 },
          { label: this.opt.listLabel || T.list, fn: () => this.opt.onList(), kind: 'secondary', y: 410 },
        ],
      });
      this.mission.failContent(L.box, this.helpUp, 178);
    }

    // ---------- 일시정지 (지시서 5) ----------
    // 뒤 화면을 검은 남색 60%로 덮고, panel x 40–320, y 150–500 + 리본 「잠시 멈춤」.
    // 버튼: ▶ 계속하기(주, y 196) → 다시 하기(보조, y 262) → 스테이지 목록(보조, y 322).
    // 가는 줄(y 390) 아래 소리·진동 동그라미 지름 48, 중심 (140, 436) / (220, 436), 오른쪽 아래 켜짐/꺼짐 불.
    onBack() { this.pause(); } // 수정 53: 뒤로 가기
    pause() {
      if (this.paused || this.rules.ending) return;
      this.paused = true;
      const T = HG.text.pause, ui = HG.ui, TK = ui.T;
      // 수정 지시서 27: 잠시 멈춤 창에 "규칙 보기" 버튼 추가 (계속하기와 다시 하기 사이)
      const hasRules = !!HG.ruleUI;
      const dy = hasRules ? 58 : 54;
      const buttons = [
        { label: T.resume, fn: () => { L.close(); this.paused = false; }, kind: 'primary', y: 196 - 24 + dy, h: 48 },
      ];
      if (hasRules) {
        buttons.push({ label: HG.text.ruleUi.btnRules, fn: () => HG.ruleUI.showModal(this.st.id), kind: 'secondary', y: 252 - 24 + dy, h: 44 });
        buttons.push({ label: T.retry, fn: () => this.opt.onRetry(), kind: 'secondary', y: 304 - 24 + dy, h: 44 });
        buttons.push({ label: this.opt.listLabel || T.list, fn: () => this.opt.onList(), kind: 'secondary', y: 356 - 24 + dy, h: 44 });
      } else {
        buttons.push({ label: T.retry, fn: () => this.opt.onRetry(), kind: 'secondary', y: 262 - 24 + dy, h: 50 });
        buttons.push({ label: this.opt.listLabel || T.list, fn: () => this.opt.onList(), kind: 'secondary', y: 322 - 24 + dy, h: 50 });
      }
      const lineY = (hasRules ? 412 : 390) - 24 + dy;
      const L = this.pauseLayer = ui.win(45, {
        x: 40, y: 150 - 30, w: 280, h: lineY + 80 - 120, ribbon: T.ribbon, back: buttons[0].fn,
        buttons,
      });
      if (this.mission.hasCard()) this.mission.rows(L.box, 62, 142, 236, this.mission.cardText(), 0.75);
      ui.el('div', 'abs', { left: '60px', top: lineY + 'px', width: '240px', height: '1px', background: TK.color.brassDark }, L.box);
      ui.button(L.box, HG.text.settings.title, 180, lineY + 14, () => HG.settingsUI.open({ play: true }), 220, { kind: 'secondary', h: 44 }); // 수정 45: 소리·진동은 설정 창으로
    }

    // ---------- ?dev ----------
    makeDev() {
      const box = HG.ui.el('div', 'dev', null, this.hud);
      const btn = (label, fn) => { const b = HG.ui.el('button', null, null, box, label); b.onclick = (e) => { e.stopPropagation(); fn(); }; };
      btn('즉시 성공', () => {
        if (this.mode) return this.mode.devWin();
        for (const row of this.board.grid) for (const k of row) k.lock = 0;
        this.scene.lamps.forEach((_, i) => this.scene.onUnlock(i));
      });
      btn('즉시 실패', () => { if (this.mode) return this.mode.devFail(); this.rules.time = 0.01; });
      btn('시간 +10', () => { this.rules.time += 10; });
      btn('시간 -10', () => { this.rules.time = Math.max(0.5, this.rules.time - 10); });
      this.devStat = HG.ui.el('div', 'stat', null, box, '');
    }

    // 시간을 멈출 까닭이 지금 남아 있는가: 컷인 · 튜토리얼 · 소총 발사 장면
    holdReason() { return !!(this.cutin.active || this.tut || (this.mode && this.mode.rifle)); }

    // ---------- 매 프레임 ----------
    update(dt) {
      this.t += dt;
      if (!this.paused) {
        this.tw.update(dt * (this.board.rate || 1)); // 수정 47: 연쇄는 점점 빠르게
        if (this.chain) { this.chain.t += dt; if (this.chain.t > 0.8) this.chain = null; }
        this.board.update(dt);
        this.view.update(dt); // 누른 블록 크기·따라오기, 기억해 둔 밀기 실행
        if (this.tut) this.tutT += dt;
        if (!this.holdTime) this.rules.update(dt);
        if (this.tools) this.tools.update(dt);
        this.cutin.update(dt);
        this.tension.update(dt);
        this.scene.setTime(this.rules.time);
        this.scene.update(dt, this.rules.running && !this.holdTime);
      } else this.tension.rest(); // 수정 57: 멈춤 창에서는 북도 멈춤
      this.updateHud();
      this.mission.update(dt);
      for (let i = 0; i < this.lampFlash.length; i++) if (this.lampFlash[i] > 0) this.lampFlash[i] = Math.max(0, this.lampFlash[i] - dt / HG.ui.T.lamp.flashT);
    }
    // 컷신이 이 화면을 뒤에 그릴 때 (시간은 흐르지 않음)
    idle(dt) {
      this.t += dt;
      this.tw.update(dt);
      this.board.update(dt);
      this.scene.setTime(this.rules.time);
      this.scene.update(dt, false);
    }
    updateHud() {
      const n = this.board.locksLeft();
      if (n !== this.locksShown) {
        // 램프가 하나 켜질 때마다 0.2초 하얀 번쩍 (딸깍 소리는 잠금이 풀릴 때 이미 남)
        for (let i = this.lampN - this.locksShown; i < this.lampN - n; i++) if (i >= 0 && i < this.lampN) this.lampFlash[i] = 1;
        this.locksShown = n;
      }
      if (this.devStat) {
        const r = this.rules;
        this.devStat.textContent = ['fps ' + (HG.fps | 0), '시간 ' + r.time.toFixed(1), '잠금 ' + n, '잔해시계 ' + r.debrisClock.toFixed(1), 'busy ' + this.board.busy].concat(this.mode && this.mode.devText ? this.mode.devText() : []).join('\n');
      }
    }

    // 이어서 터질 때 「2연속!」이 톡 튀어나왔다 떠오르며 사라짐 (수정 47)
    drawChain(ctx) {
      const q = this.chain, k = q.t < 0.12 ? 0.5 + 0.7 * q.t / 0.12 : Math.max(1, 1.2 - (q.t - 0.12) * 2.5), size = Math.min(40, 22 + q.n * 3);
      ctx.save(); ctx.globalAlpha = Math.min(1, (0.8 - q.t) / 0.25); ctx.translate(q.x, q.y - 26 * Math.min(1, q.t / 0.8)); ctx.scale(k, k);
      ctx.font = '900 ' + size + 'px ' + HG.ui.font; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.lineJoin = 'round';
      const s = HG.text.chain(q.n), K = HG.ui.T.color;
      ctx.lineWidth = 7; ctx.strokeStyle = K.line; ctx.strokeText(s, 0, 0); ctx.fillStyle = q.n >= 4 ? K.glow : K.cream; ctx.fillText(s, 0, 0);
      ctx.restore();
    }
    // 장면 + 판 + 상단 정보 띠 (컷신에서도 이것을 그린다)
    drawWorld(ctx) {
      const sc = this.scene, B = HG.layout.board;
      sc.drawBack(ctx);
      if (this.tension) this.tension.drawScene(ctx); // 램프 불빛 흔들림 · 천장 먼지
      const bd = this.board, kick = bd.kx || bd.ky; // 특수 블록 판 흔들림
      const off = this.mode && this.mode.boardOff; // 2부: 판을 깨면 판·도구·목표 띠가 화면 밖으로 밀려남 (수정 지시서 11). 프롤로그는 없음
      if (off) { ctx.save(); ctx.translate(off.x, off.y); }
      if (kick) { ctx.save(); ctx.translate(bd.kx, bd.ky); }
      this.view.drawFrame(ctx);
      this.view.draw(ctx, this.t);
      if (kick) ctx.restore();
      if (this.chain && HG.screen === this) this.drawChain(ctx); // 컷신이 이 화면을 뒤에 그릴 때는 안 나옴
      if (sc.boardDim.a > 0) { ctx.fillStyle = 'rgba(0,0,0,' + sc.boardDim.a + ')'; ctx.fillRect(B.x - 10, B.y - 10, B.cell * B.cols + 20, B.cell * B.rows + 20); }
      if (this.tools) this.tools.drawOnBoard(ctx);
      if (off) ctx.restore();
      const tools = this.tools && !this.story ? (c) => { if (off) { c.save(); c.translate(off.x, off.y); } this.tools.draw(c); if (off) c.restore(); } : null;
      sc.drawFront(ctx, tools); // 도구 버튼은 팔·인물·경보빛 위
      // 위쪽 정보 띠는 경보빛 위 (지시서 5: 띠는 불투명한 계기판)
      if (this.story) D().hudBase(ctx); // 이야기 다시 보기의 배경: 숫자와 도구 없이 띠만 (수정 55)
      else if (this.mode) { D().hudBase(ctx); this.mode.drawHud(ctx, this.t); }
      else D().hudBand(ctx, this.rules.time, this.totalTime, this.lampN, Math.max(0, this.lampN - this.board.locksLeft()), this.lampFlash, this.t);
      if (this.mode && this.mode.drawTop) this.mode.drawTop(ctx); // 띠 위 (무기 바뀜·용품 받기·방송 창)
    }
    draw(ctx) {
      this.drawWorld(ctx);
      this.tension.drawOver(ctx);       // 가장자리 어둠(심장 박동) · 외침 말풍선
      const off = this.mode && this.mode.boardOff;
      if (off) { ctx.save(); ctx.translate(off.x, off.y); }
      this.mission.drawLabel(ctx);     // 목표 이름표 (상단 정보 아래, 플레이 화면에만)
      if (!this.cutin.active) this.mission.drawOver(ctx, this.t); // 시작 직후 강조·위험 표시·말풍선 (컷인 중에는 쉼)
      if (this.tools) this.tools.drawNote(ctx); // 도구 짧은 알림 (수정 49)
      if (off) ctx.restore();
      this.cutin.draw(ctx);              // 아이템 컷인 (장면 칸 안)
      if (this.tut) this.drawTutorial(ctx);
      if (this.mode && this.mode.drawConvo) this.mode.drawConvo(ctx); // 2부 상반신 대화 (맨 위)
    }

    pointer(type, x, y) {
      if (this.paused) return;
      if (this.mode && this.mode.pointer && this.mode.pointer(type, x, y)) return; // 2부 판 끝 대사: 누르면 넘김
      if (this.tut) { if (type === 'up' && this.tutNext) this.tutNext(); return; }
      if (this.cutin.pointer(type)) return; // 컷인 중: 누르면 넘어감
      if (this.tools && this.tools.pointer(type, x, y)) return;
      if (type === 'down') this.view.pointerDown(x, y);
      else if (type === 'move') this.view.pointerMove(x, y);
      else this.view.pointerUp(x, y);
    }
  }

  HG.PlayScreen = PlayScreen;
})();
