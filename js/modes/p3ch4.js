// 3부 4장 · 이어 붙인 목소리 (스테이지 118~125). [원작]·[원작 수정]·[확정] 외 화면 문구는 임시.
(function () {
  const H = window.HG, T = H.text.p3ch4, D = H.ui.draw, base = H.modes.p2.prototype;
  const { softCrop, bar, panel, frame, clamp, mix } = H.p3ch1Art;
  const { pick } = H.util;

  // 하늘의 그림자 새벽별 (수정 51: 배경 없이 오려 낸 그림. 자리와 크기는 예전 잘라 쓴 것과 같음)
  function drawShadowDawnstar(c, t, opts = {}) {
    const cv = H.img('shadow_dawnstar_fly');
    if (!cv) return { x: 280, y: 90 };
    const w = opts.w || 110, h = w * cv.height / cv.width;
    const sway = opts.noSway ? 0 : Math.sin(t * 1.3) * 6;
    const x = (opts.x ?? 232) + sway;
    const y = (opts.y ?? 62) + (opts.noSway ? 0 : Math.sin(t * 0.9) * 2);
    c.save();
    if (opts.alpha != null) c.globalAlpha *= clamp(opts.alpha);
    c.drawImage(cv, x, y, w, h);
    c.restore();
    return { x: x + w * 0.12, y: y + h * 0.62 };
  }

  // 121~122판 하늘 추격 (그림자 새벽별 + 매호·올빼미호 + 회보라/흰 비행운)
  function drawSkyChase(c, t, opts = {}) {
    const bright = opts.bright ? 1 : 0;
    const tail = drawShadowDawnstar(c, t, { x: 232, y: 58, w: 110, alpha: opts.shadowAlpha ?? 1 });
    // 그림자 새벽별 회보라 끊어진 점선 비행운 (끝이 판 쪽으로 휘어 내려옴)
    if ((opts.shadowAlpha ?? 1) > 0.05) {
      c.save();
      c.globalAlpha *= (opts.shadowAlpha ?? 1) * (bright ? 0.95 : 0.72);
      c.strokeStyle = bright ? '#d8b4ff' : '#9c86c4';
      c.lineWidth = bright ? 3.2 : 2.2;
      c.setLineDash([7, 5, 3, 5]);
      c.beginPath();
      c.moveTo(tail.x, tail.y);
      c.quadraticCurveTo(tail.x - 42, tail.y + 32, tail.x - 18, 228);
      c.stroke();
      c.setLineDash([]);
      c.restore();
    }
    // 매호·올빼미호 (3초마다 위아래 4px 엇갈려 움직임 + 짧은 흰 비행운)
    const bobH = Math.sin(t * Math.PI * 2 / 3) * 4;
    const bobO = -bobH;
    const hx = 170, hy = 92 + bobH;
    const ox = 138, oy = 108 + bobO;
    c.save();
    c.strokeStyle = 'rgba(255,255,255,0.68)';
    c.lineWidth = 1.6;
    c.beginPath(); c.moveTo(hx - 14, hy - 6); c.lineTo(hx - 62, hy + 8); c.stroke();
    c.beginPath(); c.moveTo(ox - 12, oy - 5); c.lineTo(ox - 58, oy + 10); c.stroke();
    c.restore();
    H.scene.drawFig(c, 'plane_hawk_side', hx, hy, 18, true); // 그림은 왼쪽을 봄 → 뒤집어 새벽별을 뒤쫓게 (수정 51)
    H.scene.drawFig(c, 'plane_owl_side', ox, oy, 16, true);
    return { x: tail.x - 22, y: tail.y + 20 };
  }

  // 120~122판 왼쪽 위 작은 초록 무전기 화면 상자 (줄 4개)
  function drawMiniRadioScreen(c, litCount, noiseK, t) {
    const x = 8, y = 62, w = 96, h = 40;
    c.save();
    D.rr(c, x, y, w, h, 5);
    c.fillStyle = '#092218';
    c.fill();
    c.strokeStyle = '#c9963a';
    c.lineWidth = 1.8;
    c.stroke();
    c.save();
    D.rr(c, x + 2, y + 2, w - 4, h - 4, 3);
    c.clip();
    for (let i = 0; i < 4; i++) {
      const ly = y + 8 + i * 8;
      if (i < litCount) {
        c.fillStyle = '#7dffb2';
        c.fillRect(x + 8, ly, w - 16, 4);
      } else {
        c.strokeStyle = 'rgba(110,220,160,0.35)';
        c.lineWidth = 1.5;
        c.setLineDash([4, 3]);
        c.beginPath(); c.moveTo(x + 8, ly + 2); c.lineTo(x + w - 8, ly + 2); c.stroke();
        c.setLineDash([]);
      }
    }
    const nk = clamp(noiseK || 0);
    const lines = Math.round(nk * 8);
    c.fillStyle = `rgba(182,146,232,${0.28 + nk * 0.48})`;
    for (let i = 0; i < lines; i++) {
      const sy = y + 4 + ((Math.sin(t * 21 + i * 5.7) * 0.5 + 0.5) * (h - 8));
      c.fillRect(x + 3, sy, w - 6, 1.5);
    }
    c.restore();
    c.restore();
  }

  // 3부 4장 공용 무전 창 (무전기 / 새벽별(그림자) / 새벽별 / 윤새벽 / 강마루)
  function radioP3C4(c, who, line, x, y, w, h, t = 0) {
    const isRadio = who === '무전기';
    const isShadow = who === '새벽별(그림자)';
    const isStar = who === '새벽별';
    const isSaebyeok = who === '윤새벽';
    const isMaru = who === '강마루';
    const col = isShadow ? '#e85346' : isRadio ? '#c9963a' : '#FFCD5A';
    const label = isShadow ? '새벽별' : who;
    panel(c, x, y, w, h, col);
    const big = h > 60;
    const iconBox = h - 10;
    const ix = x + 6 + iconBox / 2, iy = y + h / 2;

    if (isRadio) {
      // 무전기 아이콘 (코드)
      c.save();
      c.translate(ix, iy);
      c.fillStyle = '#252c3f'; c.strokeStyle = '#d4a34a'; c.lineWidth = 1.6;
      D.rr(c, -11, -12, 22, 26, 4); c.fill(); c.stroke();
      // 안테나
      c.beginPath(); c.moveTo(6, -12); c.lineTo(6, -22); c.stroke();
      // 스피커 그릴 & 작은 초록 불
      c.fillStyle = '#6dff9b';
      c.beginPath(); c.arc(-4, -5, 2.5, 0, Math.PI * 2); c.fill();
      c.strokeStyle = 'rgba(212,163,74,0.7)'; c.lineWidth = 1.1;
      for (let gy = 2; gy <= 9; gy += 3) { c.beginPath(); c.moveTo(-6, gy); c.lineTo(6, gy); c.stroke(); }
      c.restore();
    } else if (isShadow) {
      const cv = softCrop('news_shadow_dawnstar', [905, 105, 610, 385], 3);
      if (cv) H.drawFit(c, cv, ix, iy, iconBox, iconBox);
      c.save();
      c.fillStyle = 'rgba(255,90,78,0.22)';
      for (let i = 0; i < 3; i++) {
        const sy = y + 6 + ((Math.sin(t * 19 + i * 5) * 0.5 + 0.5) * (h - 12));
        c.fillRect(x + 4, sy, w - 8, 1.5);
      }
      c.restore();
    } else if (isStar) {
      // 금빛 별 아이콘 (코드)
      c.save();
      c.translate(ix, iy);
      c.fillStyle = '#ffe27a'; c.strokeStyle = '#c9963a'; c.lineWidth = 1.4;
      c.beginPath();
      for (let i = 0; i < 10; i++) {
        const r = i % 2 === 0 ? 15 : 6.5;
        const a = -Math.PI / 2 + i * Math.PI / 5;
        if (i === 0) c.moveTo(Math.cos(a) * r, Math.sin(a) * r);
        else c.lineTo(Math.cos(a) * r, Math.sin(a) * r);
      }
      c.closePath(); c.fill(); c.stroke();
      c.restore();
    } else if (isSaebyeok || isMaru) {
      const im = H.img(isSaebyeok ? 'pilot_saebyeok_bust' : 'pilot_maru_bust');
      if (im) H.drawFit(c, im, ix, iy, iconBox, iconBox);
    }

    const tx = x + 6 + iconBox + 8;
    const tw = w - (tx - x) - 10;
    D.text(c, label, tx, y + (big ? 16 : 12), [big ? 12 : 10, 900], col, 'left');
    c.save();
    // 무전기 지직거림: 그리기로만 표현 (글자 그대로 유지, 아주 잠깐만 옅어짐)
    if (isRadio) {
      const flicker = Math.sin(t * 17) > 0.88 ? 0.72 : 1;
      c.globalAlpha *= flicker;
    }
    const fsz = big ? 13 : 11;
    c.font = '800 ' + fsz + 'px ' + H.ui.font;
    H.p2.wrap(c, line, tw).forEach((s, i) => {
      D.text(c, s, tx, y + (big ? 38 : 26) + i * (big ? 17 : 13), [fsz, 800], '#fff6d8', 'left');
    });
    c.restore();
  }

  H.p3ch4Art = { drawShadowDawnstar, drawSkyChase, drawMiniRadioScreen, radioP3C4 };

  class P3Ch4 extends H.modes.PuzzleChapter {
    static boardAt() { return { x: 15, y: 284, cell: 46, rows: 7, cols: 7 }; }
    static prepare(st) {
      Object.assign(st.tools, { x: [247, 291, 335], y: 258, d: 32, teach: null });
      if (H.cutinCfg?.toolFace) H.cutinCfg.toolFace[st.id] = st.who + '2_face_1';
    }
    get scene() { return { x: 0, y: 0, w: 360, h: 240 }; }
    get lift() {
      return ({ 118: 28, 119: 70, 120: 145, 121: 145, 122: 145, 123: 62, 124: 62, 125: 70 })[this.id] ?? 70;
    }
    get footY() {
      return ({ 118: 222, 119: 222, 120: 210, 121: 210, 122: 210, 123: 228, 124: 228, 125: 196 })[this.id] ?? 222;
    }

    setupScene() {
      this.id = this.st.id;
      this.hero = { x: 180, foot: this.footY, h: 70, img: '', q: 0 };
      this.crowds = [];
      this.bubbleY = 104;
      this.critical = false;
      this.fxList = [];
      this.turnCleared = [];
      this.dustStreaks = [];

      // 124판 의료 + 아무 블록 복합 목표
      this.medGot = 0; this.medPending = 0;
      this.anyGot = 0; this.anyPending = 0;

      // 118판 50% 솔 라디오 들어올리기 타이머
      this.solHighT = 0;
      this.solHighDone = false;

      // 119판 그림자 새벽별 지나감
      this.flyby119 = null;
      this.flyby119Done = false;

      // 120~122판 신호 줄
      this.cable = [];
      this.cableMap = new Map();
      this.cableLinked = false;
      this.linkAnim = null;
      if (this.S.cable) {
        const pts = this.S.cable;
        for (let i = 0; i < pts.length; i++) {
          const [c, r] = pts[i];
          let kind = 'straight', rot = 0;
          if (i === 0) { kind = 'input'; }
          else if (i === pts.length - 1) { kind = 'output'; }
          else {
            const [pc, pr] = pts[i - 1], [nc, nr] = pts[i + 1];
            if (pr === r && nr === r) { kind = 'straight'; rot = 0; }
            else if (pc === c && nc === c) { kind = 'straight'; rot = Math.PI / 2; }
            else if ((pc < c && nr > r) || (nc < c && pr > r)) { kind = 'corner'; rot = 0; } // 왼→아래
            else if ((pr < r && nc > c) || (nr < r && pc > c)) { kind = 'corner'; rot = Math.PI; } // 위→오른
            else { kind = 'corner'; rot = 0; }
          }
          const node = { r, c, kind, rot, on: false, flash: 0 };
          this.cable.push(node);
          this.cableMap.set(r * 10 + c, node);
        }
      }

      // 118~122판 비행운 잡음 칸
      this.spreadPreviews = [];
      this.newLinePreview = [];
      this.noiseCount = 0;
      this.tipped118 = false;
      this.tipped120 = false;
      this.warnedNoise = false;
      if (this.S.contrail) {
        for (const line of this.S.contrail.lines) {
          for (const [r, c] of line) {
            const k = this.bd.cell(r, c);
            if (k && k.b) { k.cstatic = 1; k.cstaticAge = 0; k.wet = true; }
          }
        }
        this.recountNoise();
        if (!this.bd.findMoves().length) this.bd.shuffle();
      }

      // 121판 50% 하늘 추격 컷신 (8-4)
      this.mid121Done = false;
      this.mid121 = null;

      // 123·124판 병동 환자
      this.patients = [];
      this.nurseVisit = null; // { who, x, t, dur }
      if (this.S.ward) {
        this.patients = [
          { key: 'ward34_oldman', x: 108, y: 181, w: 56, asleep: this.id === 124 },
          { key: 'ward34_woman', x: 181, y: 181, w: 56, asleep: false },
          { key: 'ward34_boy', x: 251, y: 181, w: 40, asleep: false },
        ];
      }
    }

    recountNoise() {
      let n = 0;
      for (let r = 0; r < this.bd.R; r++) {
        for (let c = 0; c < this.bd.C; c++) {
          if (this.bd.grid[r][c].cstatic > 0) n++;
        }
      }
      this.noiseCount = n;
      return n;
    }

    accepts(color) {
      if (this.S.medAny) return true;
      return super.accepts(color);
    }

    hintPref(cells, colors) {
      // 1) 신호 줄이 아직 안 이어졌으면: 안 켜진 줄 칸 위 매치 또는 줄 칸 위 잡음 옆 매치를 최우선
      if (this.cable.length && !this.cableLinked) {
        const onUnlitCable = cells.some(([r, c]) => {
          const nd = this.cableMap.get(r * 10 + c);
          return nd && !nd.on;
        });
        if (onUnlitCable) return true;
        const adjCableNoise = cells.some(([r, c]) =>
          [[r - 1, c], [r + 1, c], [r, c - 1], [r, c + 1]].some(([rr, cc]) => {
            const k = this.bd.cell(rr, cc);
            return k && k.cstatic > 0 && this.cableMap.has(rr * 10 + cc);
          })
        );
        if (adjCableNoise) return true;
        return false;
      }
      // 2) 잡음이 10칸 이상 쌓였으면 잡음 걷기 우선
      if (this.S.contrail && this.noiseCount >= 10) {
        const adjNoise = cells.some(([r, c]) =>
          [[r - 1, c], [r + 1, c], [r, c - 1], [r, c + 1]].some(([rr, cc]) => (this.bd.cell(rr, cc)?.cstatic || 0) > 0)
        );
        if (adjNoise) return true;
      }
      // 3) 덜 찬 목표 색 우선
      if (this.S.medAny) {
        return this.medGot < this.S.medAny.medical && colors.includes('medical');
      }
      if (this.S.pair) {
        return colors.some((col) => this.S.pair[col] && (this.received[col] || 0) < this.S.pair[col]);
      }
      return !this.S.any && colors.includes(this.st.block);
    }

    onBoard(name, d) {
      if (name === 'clear') {
        this.turnCleared.push([d.r, d.c]);
        // 신호 줄 칸 위 블록이 매치되면 켜짐
        if (this.cable.length && !this.cableLinked) {
          const nd = this.cableMap.get(d.r * 10 + d.c);
          const k = this.bd.cell(d.r, d.c);
          if (nd && !nd.on && (!k || !k.cstatic)) {
            nd.on = true; nd.flash = 0.35;
            H.sfx.play('chime');
          }
        }
        if (this.S.medAny) {
          this.launchMedAny('block_' + d.color, d);
          return;
        }
      }
      if (name === 'special' && this.S.medAny) {
        for (const [r, c] of d.other ? [[d.r, d.c], d.other] : [[d.r, d.c]]) {
          const col = this.bd.cell(r, c)?.b?.color || 'medical';
          this.launchMedAny('block_' + col, { r, c, color: col });
        }
        return;
      }
      super.onBoard(name, d);
      if (name === 'moved') this.finishMove(this.used);
    }

    launchMedAny(img, d) {
      const ma = this.S.medAny;
      const needMed = d.color === 'medical' && (this.medGot + this.medPending < ma.medical);
      const needAny = (this.anyGot + this.anyPending < ma.any);
      if (!needMed && !needAny) return;
      const b = H.layout.board, t = this.flyTarget(d);
      this.flies.push({
        img, x0: b.x + (d.c + 0.5) * b.cell, y0: b.y + (d.r + 0.5) * b.cell,
        x1: t.x, y1: t.y, k: 0, delay: 0, n: 1,
        medAny: { med: needMed ? 1 : 0, any: needAny ? 1 : 0 },
      });
      if (needMed) this.medPending++;
      if (needAny) this.anyPending++;
    }

    arrive(f) {
      if (f.medAny) {
        if (f.medAny.med) { this.medPending--; this.medGot++; }
        if (f.medAny.any) { this.anyPending--; this.anyGot++; }
        this.got = this.medGot + this.anyGot;
        this.checkStage();
        this.checkWardProgress();
        return;
      }
      super.arrive(f);
      this.checkWardProgress();

      // 118판 50% 솔 라디오 높게 들기
      if (this.id === 118 && !this.solHighDone && this.progressK() >= 0.5) {
        this.solHighDone = true;
        this.solHighT = 1.5;
      }
      // 121판 50% 하늘 추격 컷신 (8-4)
      if (this.id === 121 && !this.mid121Done && this.progressK() >= 0.5) {
        this.mid121Done = true;
        this.mid121 = { t: 0, dur: 2.4 };
        this.boardOff = true;
        this._savedLabel = this.play.mission.labelStr;
        this.play.mission.labelStr = null;
        this.bd.enabled = false;
      }
    }

    checkWardProgress() {
      if (!this.S.ward) return;
      const k = this.progressK();
      if (this.id === 123) {
        const thresholds = [1 / 3, 2 / 3, 1];
        for (let i = 0; i < 3; i++) {
          if (!this.patients[i].asleep && k >= thresholds[i]) {
            this.patients[i].asleep = true;
            this.nurseVisit = { who: 'nuri', x: this.patients[i].x + 34, t: 0, dur: 0.8 };
          }
        }
      } else if (this.id === 124) {
        if (!this.patients[2].asleep && k >= 0.5) {
          this.patients[2].asleep = true;
          this.nurseVisit = { who: 'sol', x: this.patients[2].x - 28, t: 0, dur: 1.0 };
        }
        if (!this.patients[1].asleep && k >= 1) {
          this.patients[1].asleep = true;
          this.nurseVisit = { who: 'nuri', x: this.patients[1].x + 34, t: 0, dur: 0.8 };
        }
      }
    }

    blocksDone() {
      if (this.S.medAny) {
        return this.medGot >= this.S.medAny.medical && this.anyGot >= this.S.medAny.any;
      }
      if (this.S.pair) {
        return Object.keys(this.S.pair).every((k) => (this.received[k] || 0) >= this.S.pair[k]);
      }
      return this.done() >= this.S.need;
    }

    goalDone() {
      if (this.cable.length && !this.cableLinked) return false;
      return this.blocksDone();
    }

    progressK() {
      if (this.S.medAny) {
        const m = this.S.medAny;
        return clamp((Math.min(this.medGot, m.medical) + Math.min(this.anyGot, m.any)) / (m.medical + m.any));
      }
      return super.progressK();
    }

    missionDef() {
      const d = base.missionDef.call(this), card = T.cards[this.id];
      d.card = () => card;
      d.tip = () => card.failSub;
      d.near = () => card.fail;
      d.people = null;
      d.labelAt = { x: 8, y: 246, w: 218, h: 25 };
      const res = this.goalBand(d);

      if (this.S.medAny) {
        const ma = this.S.medAny;
        res.drawGoalBand = (ctx, R) => {
          const mDone = this.medGot >= ma.medical;
          const aDone = this.anyGot >= ma.any;
          H.goalDraw.drawGoalItems(ctx, R, [
            { icon: 'medical', text: `${Math.min(this.medGot, ma.medical)}/${ma.medical}` + (mDone ? '✓' : ''), color: mDone ? '#7fff94' : '#fff4da' },
            { icon: 'any', text: `${Math.min(this.anyGot, ma.any)}/${ma.any}` + (aDone ? '✓' : ''), color: aDone ? '#7fff94' : '#fff4da' },
          ]);
        };
      } else if (this.cable.length) {
        res.drawGoalBand = (ctx, R) => {
          const items = [{
            iconFn: (g, x, y, s) => {
              const im = H.img('signal_straight_on');
              if (im) H.drawFit(g, im, x, y, s, s);
            },
            text: this.cableLinked ? '1/1✓' : '0/1',
            color: this.cableLinked ? '#7fff94' : '#fff4da',
          }];
          if (this.S.pair) {
            for (const k of Object.keys(this.S.pair)) {
              const cur = this.received[k] || 0, need = this.S.pair[k], done = cur >= need;
              items.push({ icon: k, text: `${cur}/${need}` + (done ? '✓' : ''), color: done ? '#7fff94' : '#fff4da' });
            }
          } else {
            const cur = this.done(), need = this.S.need, done = cur >= need;
            items.push({ icon: this.st.block, text: `${cur}/${need}` + (done ? '✓' : ''), color: done ? '#7fff94' : '#fff4da' });
          }
          H.goalDraw.drawGoalItems(ctx, R, items);
        };
      }
      return res;
    }

    convo(lines, skip) { if (!this.play.opt.retry) return super.convo(lines, skip); }

    flyTarget() {
      if (this.id === 118) return { x: 92, y: 185 };
      if (this.id === 119) return { x: mix(60, 290, this.progressK()), y: 185 };
      if (this.id <= 122) return { x: 196, y: 180 };
      if (this.id <= 124) return { x: 181, y: 165 };
      return { x: 181, y: 155 };
    }

    locked() {
      return !!this.mid121 || !!this.linkAnim;
    }

    judge() {
      if (this.mid121 || this.linkAnim) return null;
      if (this.goalDone()) return 'win';
      if (this.critical) return 'fail';
      return this.used >= this.S.moves ? 'fail' : null;
    }

    tap() {
      if (this.mid121 && this.mid121.t > 0.4) {
        this.mid121 = null;
        this.boardOff = false;
        if (this._savedLabel) { this.play.mission.labelStr = this._savedLabel; this._savedLabel = null; }
        return true;
      }
      return false;
    }

    addFx(r, c, text, color) {
      const b = this.boardBox();
      this.fxList.push({ x: b.x + (c + 0.5) * b.cs, y: b.y + (r + 0.5) * b.cs, text, color, t: 0, dur: 0.65 });
    }

    addDust(r, c) {
      const b = this.boardBox();
      const tx = b.x + (c + 0.5) * b.cs, ty = b.y + (r + 0.5) * b.cs;
      const src = this._contrailPt || { x: 245, y: 110 };
      this.dustStreaks.push({ x0: src.x, y0: src.y, x1: tx, y1: ty, t: 0, dur: 0.4 });
    }

    isAdjCleared(r, c) {
      return this.turnCleared.some(([cr, cc]) => Math.abs(cr - r) + Math.abs(cc - c) <= 1);
    }

    triggerCableLink() {
      this.cableLinked = true;
      this.linkAnim = { t: 0, dur: 1.0 };
      this.spreadPreviews = [];
      this.newLinePreview = [];
      for (let r = 0; r < this.bd.R; r++) {
        for (let c = 0; c < this.bd.C; c++) {
          const k = this.bd.grid[r][c];
          if (k.cstatic) { k.cstatic = 0; k.cstaticAge = 0; k.wet = false; }
        }
      }
      this.recountNoise();
      H.sfx.play('chime');
    }

    pickSpreadCells() {
      // 각 가로 잡음 줄의 양 끝 중 한 칸 (막혔으면 위/아래)
      const out = [], seen = new Set();
      for (let r = 0; r < this.bd.R; r++) {
        let c = 0;
        while (c < this.bd.C) {
          if (this.bd.grid[r][c].cstatic > 0) {
            const start = c;
            while (c < this.bd.C && this.bd.grid[r][c].cstatic > 0) c++;
            const end = c - 1;
            const cands = [];
            if (start > 0 && !this.bd.grid[r][start - 1].cstatic && this.bd.grid[r][start - 1].b) cands.push([r, start - 1]);
            if (end < this.bd.C - 1 && !this.bd.grid[r][end + 1].cstatic && this.bd.grid[r][end + 1].b) cands.push([r, end + 1]);
            if (!cands.length) {
              for (const rr of [r - 1, r + 1]) {
                if (rr >= 0 && rr < this.bd.R) {
                  for (const cc of [start, end]) {
                    if (!this.bd.grid[rr][cc].cstatic && this.bd.grid[rr][cc].b) cands.push([rr, cc]);
                  }
                }
              }
            }
            if (cands.length) {
              const p = pick(cands);
              const key = p[0] * 10 + p[1];
              if (!seen.has(key)) { seen.add(key); out.push(p); }
            }
          } else c++;
        }
      }
      // 최대 2칸씩 번지게 제한(급격한 폭주 방지)
      return out.slice(0, 2);
    }

    pickNewLine() {
      const rows = [1, 2, 3, 4, 5];
      const best = [];
      for (const r of rows) {
        for (let c = 1; c <= 3; c++) {
          const seg = [[r, c], [r, c + 1], [r, c + 2]].filter(([rr, cc]) => !this.bd.grid[rr][cc].cstatic && this.bd.grid[rr][cc].b);
          if (seg.length >= 2) best.push(seg);
        }
      }
      return best.length ? pick(best) : [];
    }

    finishMove(used, tool) {
      // 1) 신호 줄 완성 체크 (최우선: 번짐/실패보다 줄 이음이 먼저!)
      if (this.cable.length && !this.cableLinked && this.cable.every((nd) => nd.on)) {
        this.triggerCableLink();
        this.turnCleared = [];
        return;
      }

      const wonNow = this.goalDone();

      // 2) 비행운 잡음 칸 처리 (118~122, 줄 이음 뒤엔 중단)
      if (this.S.contrail && !this.cableLinked && !wonNow && !this.critical) {
        const N = this.S.contrail;
        if (this.id === 118 && used === 1 && !this.tipped118) {
          this.tipped118 = true;
          this.say2(T.alert.staticTip118, 2.0, false);
        }
        if (this.id === 120 && used === 1 && !this.tipped120) {
          this.tipped120 = true;
          this.say2(T.alert.cableTip120, 2.0, false);
        }

        // 2-a. 옆 매치로 잡음 걷기
        for (let r = 0; r < this.bd.R; r++) {
          for (let c = 0; c < this.bd.C; c++) {
            const k = this.bd.grid[r][c];
            if (!k.cstatic) continue;
            if (this.isAdjCleared(r, c)) {
              if (k.cstatic === 2) {
                k.cstatic = 1; k.cstaticAge = 0;
                H.sfx.play('thud');
              } else {
                k.cstatic = 0; k.cstaticAge = 0; k.wet = false;
                this.addFx(r, c, T.staticClearText, '#c6a4ff');
                H.sfx.play('chime');
              }
            }
          }
        }
        // 2-b. 짙어짐 (6수 동안 안 걷히면 2단계)
        for (let r = 0; r < this.bd.R; r++) {
          for (let c = 0; c < this.bd.C; c++) {
            const k = this.bd.grid[r][c];
            if (k.cstatic === 1) {
              k.cstaticAge = (k.cstaticAge || 0) + 1;
              if (k.cstaticAge >= N.thickenAfter) k.cstatic = 2;
            }
          }
        }
        // 2-c. 번짐 실행 & 다음 예고
        if (N.spreadGap > 0) {
          if (this.spreadPreviews.length) {
            for (const [r, c] of this.spreadPreviews) {
              const k = this.bd.cell(r, c);
              if (k && !k.cstatic && k.b) {
                k.cstatic = 1; k.cstaticAge = 0; k.wet = true;
                this.addDust(r, c);
              }
            }
            this.spreadPreviews = [];
            if (this.id === 119 && !this.flyby119Done) {
              this.flyby119Done = true;
              this.flyby119 = { t: 0, dur: 3.0 };
            }
          }
          if (used > 0 && (used + 1) % N.spreadGap === 0) {
            this.spreadPreviews = this.pickSpreadCells();
          }
        }
        // 2-d. 새 줄 실행 & 다음 예고 (121~122)
        if (N.newLineGap > 0) {
          if (this.newLinePreview.length) {
            for (const [r, c] of this.newLinePreview) {
              const k = this.bd.cell(r, c);
              if (k && !k.cstatic && k.b) {
                k.cstatic = 1; k.cstaticAge = 0; k.wet = true;
                this.addDust(r, c);
              }
            }
            this.newLinePreview = [];
          }
          if (used > 0 && (used + 1) % N.newLineGap === 0) {
            this.newLinePreview = this.pickNewLine();
          }
        }

        this.recountNoise();
        if (N.max > 0) {
          if (this.noiseCount >= 14 && !this.warnedNoise) {
            this.warnedNoise = true;
            this.say2(this.id === 119 ? T.alert.noiseHigh119 : T.alert.noiseHigh120, 1.8, false);
          }
          if (this.noiseCount >= N.max) {
            this.critical = true;
          }
        }
        if (!this.bd.findMoves().length) this.bd.shuffle();
      }

      this.turnCleared = [];
    }

    step(dt, active) {
      super.step(dt, active);
      if (this.solHighT > 0) this.solHighT = Math.max(0, this.solHighT - dt);
      if (this.flyby119) {
        this.flyby119.t += dt;
        if (this.flyby119.t >= this.flyby119.dur) this.flyby119 = null;
      }
      if (this.linkAnim) {
        this.linkAnim.t += dt;
        if (this.linkAnim.t >= this.linkAnim.dur) this.linkAnim = null;
      }
      if (this.mid121) {
        this.mid121.t += dt;
        if (this.mid121.t >= this.mid121.dur) {
          this.mid121 = null; this.boardOff = false;
          if (this._savedLabel) { this.play.mission.labelStr = this._savedLabel; this._savedLabel = null; }
        }
      }
      if (this.nurseVisit) {
        this.nurseVisit.t += dt;
        if (this.nurseVisit.t >= this.nurseVisit.dur) this.nurseVisit = null;
      }
      for (const nd of this.cable) if (nd.flash > 0) nd.flash = Math.max(0, nd.flash - dt);
      this.dustStreaks = this.dustStreaks.filter((s) => (s.t += dt) < s.dur);
      this.fxList = this.fxList.filter((f) => (f.t += dt) < f.dur);

      if (active) this.bd.enabled = !this.locked() && !this.judge();
    }

    drawScene(c) {
      const s = this.scene;
      c.save();
      c.beginPath(); c.rect(s.x, s.y, s.w, s.h); c.clip();
      const bg = H.img(this.st.bg[0]);
      if (bg) {
        const scale = s.w / bg.width;
        c.drawImage(bg, 0, -this.lift, s.w, bg.height * scale);
      }
      // 118·119판 옅은 밤 덮개
      if (this.id === 118 || this.id === 119) {
        c.fillStyle = 'rgba(12,16,38,0.16)';
        c.fillRect(0, 0, s.w, s.h);
      }
      // 125판 새벽 하늘: 오른쪽(해 뜨는 쪽)부터 왼쪽으로 밝아짐
      if (this.S.dawnRoof) {
        const k = this.progressK();
        const aLeft = 0.45 * (1 - k);
        const aRight = Math.max(0, 0.45 * (1 - k * 1.45));
        if (aLeft > 0.01) {
          const g = c.createLinearGradient(0, 0, s.w, 0);
          g.addColorStop(0, `rgba(10,16,44,${aLeft})`);
          g.addColorStop(1, `rgba(10,16,44,${aRight})`);
          c.fillStyle = g;
          c.fillRect(0, 0, s.w, s.h);
        }
      }
      this.drawPropsAndActors(c);
      c.restore();

      if (this.zoom.k > 0) return;
      c.fillStyle = '#c9963a'; c.fillRect(0, 240, 360, 3);
      if (!this.boardOff && !this.mid121) this.status(c);
    }

    drawPropsAndActors(c) {
      const k = this.progressK();
      const foot = this.footY;

      // 118: 솔의 집 (창밖 옅은 회보라 비행운 + 솔)
      if (this.id === 118) {
        c.save();
        c.strokeStyle = 'rgba(176,148,224,0.45)';
        c.lineWidth = 2; c.setLineDash([6, 4]);
        c.beginPath(); c.moveTo(64, 108); c.lineTo(132, 92); c.stroke();
        c.setLineDash([]); c.restore();
        const img = this.solHighT > 0 ? 'sol32_radio_high' : 'sol34_radio_ear';
        H.scene.drawFig(c, img, 92, foot, this.solHighT > 0 ? 54 : 44);
        return;
      }

      // 119: 밤 골목 (솔 걸어감 + 그림자 새벽별 지나감)
      if (this.id === 119) {
        if (this.flyby119) {
          const fk = clamp(this.flyby119.t / this.flyby119.dur);
          const sx = mix(-80, 340, fk); // 새벽별은 오른쪽을 봄 (수정 51)
          drawShadowDawnstar(c, this.t, { x: sx, y: 58, w: 70, noSway: true });
        }
        const sx = mix(60, 290, k);
        H.scene.drawFig(c, 'sol34_walk_radio_' + frame(this.t, 0.3), sx, foot, 54);
        return;
      }

      // 120~122: 아지트 (하늘 추격 + 무전기 화면 + 신호 장치 + 솔·너울)
      if (this.id <= 122) {
        if (this.S.skyChase) {
          this._contrailPt = drawSkyChase(c, this.t, {
            bright: this.spreadPreviews.length || this.newLinePreview.length,
          });
        }
        const litLines = (this.S.screenBase || 0) + (this.cableLinked ? 1 : 0);
        const nk = this.S.contrail?.max ? this.noiseCount / this.S.contrail.max : 0;
        drawMiniRadioScreen(c, litLines, nk, this.t);

        // 신호 장치 (120: 1→2→3, 121~122: 3)
        const rStage = this.S.radioSetFixed || (k >= 1 ? 3 : k >= 0.5 ? 2 : 1);
        H.scene.drawFig(c, 'radio_set_' + rStage, 196, 210, 50);
        if (rStage === 3) {
          c.save();
          c.strokeStyle = '#1b1d28'; c.lineWidth = 2;
          c.beginPath(); c.moveTo(214, 196); c.quadraticCurveTo(285, 204, 360, 192); c.stroke();
          c.restore();
        }

        if (this.id === 120) {
          H.scene.drawFig(c, 'sol34_lay_cable', 140, foot, 50);
          H.scene.drawFig(c, 'neoul34_plug_radio', 246, foot, 58);
        } else if (this.id === 121) {
          H.scene.drawFig(c, 'sol32_tune', 150, foot, 52);
          H.scene.drawFig(c, 'neoul34_plug_radio', 246, foot, 58);
        } else {
          H.scene.drawFig(c, 'sol34_radio_ear', 150, foot, 44);
          H.scene.drawFig(c, k >= 0.75 ? 'neoul34_read_screen' : 'neoul34_plug_radio', 246, foot, 58);
        }
        return;
      }

      // 123~124: 병원 새 병동 (환자 3명 + 누리·솔)
      if (this.id <= 124) {
        for (const p of this.patients) {
          const dy = p.asleep
            ? Math.sin(this.t * 1.4) * 0.8
            : (Math.sin(this.t * Math.PI) > 0.7 ? -1 : 0);
          const im = H.img(p.key + (p.asleep ? '_asleep' : '_restless'));
          if (im) {
            const h = p.w * im.height / im.width;
            c.drawImage(im, p.x - p.w / 2, p.y - h + dy, p.w, h);
          }
        }
        if (this.id === 123) {
          const solImg = this.t < 1.0 ? 'sol34_pant' : 'sol2_idle';
          H.scene.drawFig(c, solImg, 40, foot, 52);
          const nx = this.nurseVisit ? this.nurseVisit.x : 300;
          const nImg = this.nurseVisit ? 'nuri34_check_drip' : 'nuri34_chart';
          H.scene.drawFig(c, nImg, nx, foot, 74);
        } else {
          const nVisit = this.nurseVisit && this.nurseVisit.who === 'nuri';
          const sVisit = this.nurseVisit && this.nurseVisit.who === 'sol';
          H.scene.drawFig(c, 'nuri34_check_drip', nVisit ? this.nurseVisit.x : 300, foot, 74);
          H.scene.drawFig(c, sVisit || k >= 0.5 ? 'sol34_tuck_blanket' : 'sol34_carry_water', sVisit ? this.nurseVisit.x : 150, foot, 52);
        }
        return;
      }

      // 125: 병원 옥상 새벽
      H.scene.drawFig(c, 'sol34_sit_dawn', 166, foot, 46);
      H.scene.drawFig(c, 'nuri34_sit_dawn', 196, foot, 52);
    }

    status(c) {
      if (this.S.contrail) {
        const max = this.S.contrail.max || 20;
        const pct = Math.min(1, this.noiseCount / max);
        const warn = this.S.contrail.max > 0 && this.noiseCount >= 14;
        const col = warn ? '#ff6951' : '#b28cff';
        panel(c, 214, 206, 140, 26, col);
        const label = this.S.contrail.max > 0 ? `${T.gaugeNoise} ${this.noiseCount}/${max}` : T.gaugeNoise;
        D.text(c, label, 223, 219, [11, 900], '#fff4d8', 'left');
        bar(c, 294, 215, 52, 8, pct, col);
      }
    }

    drawMiniBlock(c, b, cx, cy, size, alpha = 1) {
      if (!b) return;
      let name = 'block_' + b.color, rot = 0;
      if (b.sp === 'steam_h') { name = 'special_steam_h'; rot = 0; }
      else if (b.sp === 'steam_v') { name = 'special_steam_h'; rot = Math.PI / 2; }
      else if (b.sp) { name = 'special_' + b.sp; }
      const im = H.img(name);
      if (!im) return;
      c.save();
      c.globalAlpha *= alpha * (b.a ?? 1);
      c.translate(cx, cy);
      if (rot) c.rotate(rot);
      H.drawFit(c, im, 0, 0, size * (b.s || 1), size * (b.s || 1));
      c.restore();
    }

    drawTop(c) {
      super.drawTop(c);
      // 121판 50% 하늘의 추격 컷신 (8-4) 오버레이 (boardOff 상태에서도 그려야 함)
      if (this.mid121) {
        c.save();
        c.fillStyle = 'rgba(6,8,23,0.92)';
        c.fillRect(0, 0, 360, 640);
        const im = H.img('news_shadow_dawnstar');
        if (im) {
          const pan = -18 * clamp(this.mid121.t / this.mid121.dur);
          c.save();
          c.beginPath(); c.rect(0, 195, 360, 204); c.clip();
          c.drawImage(im, pan, 195, 382, 214);
          c.restore();
        }
        const [who, , text] = T.cut.mid121Maru;
        radioP3C4(c, who, text, 14, 430, 332, 86, this.t);
        c.restore();
        return;
      }
      if (this.frozen || this.boardOff) return;
      const b = this.boardBox(), cs = b.cs;

      // 1) 신호 줄 칸 (바닥 케이블 → 입구~출구 안내 선 → 위 55% 크기 블록)
      if (this.cable.length) {
        // 1-a. 각 칸 바닥 케이블 그림
        for (const nd of this.cable) {
          const x = b.x + nd.c * cs, y = b.y + nd.r * cs;
          const cx = x + cs / 2, cy = y + cs / 2;
          c.save();
          D.rr(c, x + 2, y + 2, cs - 4, cs - 4, 6);
          c.fillStyle = '#151b33'; c.fill();
          let imgName = 'signal_straight_' + (nd.on ? 'on' : 'off');
          if (nd.kind === 'input') imgName = 'signal_input';
          else if (nd.kind === 'output') imgName = 'signal_output';
          else if (nd.kind === 'corner') imgName = 'signal_corner_' + (nd.on ? 'on' : 'off');
          const im = H.img(imgName);
          if (im) {
            c.save();
            c.translate(cx, cy);
            if (nd.rot) c.rotate(nd.rot);
            H.drawFit(c, im, 0, 0, cs * 0.94, cs * 0.94);
            c.restore();
          }
          if ((nd.kind === 'input' || nd.kind === 'output') && nd.on) {
            c.fillStyle = '#ffe066';
            c.beginPath(); c.arc(cx, cy - cs * 0.22, 4, 0, Math.PI * 2); c.fill();
          }
          if (nd.flash > 0) {
            c.fillStyle = `rgba(255,228,120,${(nd.flash / 0.35) * 0.45})`;
            D.rr(c, x + 2, y + 2, cs - 4, cs - 4, 6); c.fill();
          }
          c.restore();
        }
        // 1-b. 입구~출구 연속 선 (블록 뒤, 칸 가장자리·꺾임까지 끊김 없이 표시)
        for (let i = 0; i < this.cable.length - 1; i++) {
          const a = this.cable[i], b2 = this.cable[i + 1];
          const x1 = b.x + (a.c + 0.5) * cs, y1 = b.y + (a.r + 0.5) * cs;
          const x2 = b.x + (b2.c + 0.5) * cs, y2 = b.y + (b2.r + 0.5) * cs;
          const lit = a.on && b2.on;
          c.save();
          c.lineCap = 'round';
          if (lit) {
            c.strokeStyle = '#ffd070';
            c.lineWidth = 3;
            c.shadowColor = '#ffd070';
            c.shadowBlur = 6;
          } else {
            // 꺼진 길: 진한 갈색 #5a3a22 3px 80% 점선(6,4) + 어두운 바탕에서도 잘 보이게 옅은 테두리 받침
            c.strokeStyle = 'rgba(220,175,115,0.45)';
            c.lineWidth = 5;
            c.setLineDash([6, 4]);
            c.beginPath(); c.moveTo(x1, y1); c.lineTo(x2, y2); c.stroke();
            c.strokeStyle = '#5a3a22';
            c.globalAlpha = 0.8;
            c.lineWidth = 3;
          }
          c.beginPath(); c.moveTo(x1, y1); c.lineTo(x2, y2); c.stroke();
          c.setLineDash([]);
          c.restore();
        }
        // 1-c. 잡음 칸이 아닌 신호 줄 칸 위의 55% 크기 블록
        for (const nd of this.cable) {
          const k = this.bd.grid[nd.r][nd.c];
          if (!k.cstatic && k.b) {
            const cx = b.x + (nd.c + 0.5) * cs, cy = b.y + (nd.r + 0.5) * cs;
            const ox = (k.b.x - nd.c + (k.b.hx || 0) + (k.b.gx || 0)) * cs;
            const oy = (k.b.y - nd.r + (k.b.hy || 0) + (k.b.gy || 0)) * cs;
            this.drawMiniBlock(c, k.b, cx + ox, cy + oy, cs * 0.56, 1);
          }
        }
      }

      // 2) 줄 이음 금빛 전류 애니메이션 + 너울 상반신(2)
      if (this.linkAnim && this.cable.length) {
        const lk = clamp(this.linkAnim.t / 0.6);
        const pos = lk * (this.cable.length - 1);
        const idx = Math.min(this.cable.length - 1, Math.floor(pos));
        const nextIdx = Math.min(this.cable.length - 1, idx + 1);
        const frac = pos - idx;
        c.save();
        c.strokeStyle = '#ffe57a';
        c.lineWidth = 5;
        c.shadowColor = '#ffbe3b';
        c.shadowBlur = 10;
        c.beginPath();
        for (let i = 0; i <= idx; i++) {
          const nd = this.cable[i];
          const px = b.x + (nd.c + 0.5) * cs, py = b.y + (nd.r + 0.5) * cs;
          if (i === 0) c.moveTo(px, py); else c.lineTo(px, py);
        }
        const a = this.cable[idx], n2 = this.cable[nextIdx];
        const curX = b.x + (mix(a.c, n2.c, frac) + 0.5) * cs;
        const curY = b.y + (mix(a.r, n2.r, frac) + 0.5) * cs;
        c.lineTo(curX, curY);
        c.stroke();
        c.fillStyle = '#ffffff';
        c.beginPath(); c.arc(curX, curY, 6, 0, Math.PI * 2); c.fill();
        c.restore();
        if (this.linkAnim.t >= 0.35) {
          const im = H.img('neoul2_face_2');
          if (im) H.drawFit(c, im, 180, 175, 110, 110);
        }
      }

      // 3) 비행운 잡음 칸 (아래 블록 35% + 위 잡음 그림 옅음 70% / 짙음 85%, 가운데 비침 + 놋쇠 테두리)
      if (this.S.contrail) {
        for (let r = 0; r < this.bd.R; r++) {
          for (let col = 0; col < this.bd.C; col++) {
            const k = this.bd.grid[r][col];
            if (!k.cstatic) continue;
            const x = b.x + col * cs, y = b.y + r * cs;
            const cx = x + cs / 2, cy = y + cs / 2;
            const onCable = this.cableMap.has(r * 10 + col);
            const thick = k.cstatic === 2;
            c.save();
            if (!onCable) {
              D.rr(c, x + 2, y + 2, cs - 4, cs - 4, 6);
              c.fillStyle = '#18192e'; c.fill();
            }
            // 1단계: 아래 블록을 흐리게 먼저 그림 (옅은 잡음 48% > 짙은 잡음 35%)
            if (k.b) {
              this.drawMiniBlock(c, k.b, cx, cy, onCable ? cs * 0.56 : cs * 0.84, thick ? 0.35 : 0.48);
            }
            // 2단계: 잡음 그림을 겹침 (가운데는 screen 혼합으로 아래 블록 모양이 비치고, 놋쇠 테두리는 또렷하게 유지)
            const im = H.img(thick ? 'contrail_static_2' : 'contrail_static_1');
            if (im) {
              c.save();
              D.rr(c, x + 5, y + 5, cs - 10, cs - 10, 4);
              c.clip();
              c.fillStyle = thick ? 'rgba(26,16,44,0.38)' : 'rgba(26,20,46,0.22)';
              c.fillRect(x + 4, y + 4, cs - 8, cs - 8);
              c.globalCompositeOperation = 'screen';
              c.globalAlpha = thick ? 0.52 : 0.65;
              H.drawFit(c, im, cx, cy, cs * 0.92, cs * 0.92);
              c.restore();
            }
            // 3단계: 놋쇠 테두리 (짙은 잡음은 보라 강조 테두리)
            D.rr(c, x + 3, y + 3, cs - 6, cs - 6, 5);
            c.strokeStyle = thick ? '#d38aff' : '#c29248';
            c.lineWidth = thick ? 2.2 : 1.8;
            c.stroke();
            c.restore();
          }
        }
        // 번짐 예고 (회보라 점선 테두리)
        const pulse = 0.45 + 0.45 * Math.abs(Math.sin(this.t * 7));
        for (const [r, col] of this.spreadPreviews) {
          const x = b.x + col * cs, y = b.y + r * cs;
          c.save();
          D.rr(c, x + 2, y + 2, cs - 4, cs - 4, 6);
          c.fillStyle = `rgba(176,136,240,${pulse * 0.25})`; c.fill();
          c.setLineDash([4, 3]);
          c.strokeStyle = `rgba(202,164,255,${0.6 + pulse * 0.35})`;
          c.lineWidth = 2.2; c.stroke();
          c.setLineDash([]);
          c.restore();
        }
        // 새 줄 예고 (위아래 회보라 점선)
        if (this.newLinePreview.length) {
          c.save();
          c.setLineDash([5, 3]);
          c.strokeStyle = `rgba(216,176,255,${0.65 + pulse * 0.35})`;
          c.lineWidth = 2.2;
          for (const [r, col] of this.newLinePreview) {
            const x = b.x + col * cs, y = b.y + r * cs;
            c.fillStyle = `rgba(176,136,240,${pulse * 0.22})`;
            c.fillRect(x + 2, y + 2, cs - 4, cs - 4);
            c.beginPath();
            c.moveTo(x + 2, y + 3); c.lineTo(x + cs - 2, y + 3);
            c.moveTo(x + 2, y + cs - 3); c.lineTo(x + cs - 2, y + cs - 3);
            c.stroke();
          }
          c.setLineDash([]);
          c.restore();
        }
      }

      // 4) 장면 비행운 → 판으로 떨어지는 회보라 가루 선
      for (const s of this.dustStreaks) {
        const sk = clamp(s.t / s.dur);
        const px = mix(s.x0, s.x1, sk), py = mix(s.y0, s.y1, sk);
        c.save();
        c.strokeStyle = `rgba(196,158,248,${1 - sk * 0.6})`;
        c.lineWidth = 2.2; c.setLineDash([4, 3]);
        c.beginPath(); c.moveTo(s.x0, s.y0); c.lineTo(px, py); c.stroke();
        c.setLineDash([]);
        c.fillStyle = '#e5ccff';
        c.beginPath(); c.arc(px, py, 3.5, 0, Math.PI * 2); c.fill();
        c.restore();
      }

      // 5) 짧은 팝업 글자 ("걷혔다!")
      for (const f of this.fxList) {
        const fk = clamp(f.t / f.dur);
        c.save();
        c.globalAlpha = 1 - fk * fk;
        D.text(c, f.text, f.x, f.y - fk * 20, [13, 900], f.color, 'center');
        c.restore();
      }
    }
  }

  H.modes.p3ch4 = P3Ch4;
})();
