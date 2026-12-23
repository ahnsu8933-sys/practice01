// 3부 3장 · 귀환 대기소 (스테이지 109~117). [원작] 표시 외 화면 문구는 임시.
(function () {
  const H = window.HG, T = H.text.p3ch3, D = H.ui.draw, base = H.modes.p2.prototype;
  const { softCrop, bar, panel, meter, frame, clamp, mix } = H.p3ch1Art;
  const { pick } = H.util;

  // 하늘의 그림자 둥지 (3-1, news_shadow_nest [740, 40, 920, 310]에서 잘라 씀)
  function drawShadowNest(c, t, opts = {}) {
    const cv = softCrop('news_shadow_nest', [740, 40, 920, 310], 4);
    if (!cv) return { x: 270, y: 82 };
    const w = opts.w || 150, h = w * cv.height / cv.width;
    const sway = Math.sin(t * 1.4) * 4;
    const x = (opts.x ?? 196) + sway;
    const y = (opts.y ?? 58) + Math.sin(t * 0.9) * 2;
    c.save();
    if (opts.alpha != null) c.globalAlpha *= clamp(opts.alpha);
    c.drawImage(cv, x, y, w, h);
    if (opts.blink > 0) {
      const a = (0.35 + 0.55 * Math.abs(Math.sin(t * 8))) * clamp(opts.blink);
      c.fillStyle = `rgba(255,68,54,${a})`;
      c.beginPath();
      c.ellipse(x + w * 0.5, y + h * 0.72, w * 0.16, h * 0.14, 0, 0, Math.PI * 2);
      c.fill();
    }
    c.restore();
    return { x: x + w * 0.5, y: y + h * 0.74 };
  }

  // 112~114판 및 8-4 컷신용 자료실 초록 모니터 화면 (코드 그림, 89판 스타일)
  function drawArchiveScreen(c, opts = {}) {
    const x = opts.x ?? 137, y = opts.y ?? 66, w = opts.w ?? 120, h = opts.h ?? 66;
    const mode = opts.mode || 'off';
    const t = opts.t || 0;
    c.save();
    // 화면 틀 배경
    D.rr(c, x, y, w, h, 4);
    c.fillStyle = mode === 'off' ? '#0e1714' : '#092418';
    c.fill();
    c.clip();

    if (mode === 'off') {
      // 꺼진 모니터: 은은한 반사선만
      c.strokeStyle = 'rgba(120,210,160,0.12)';
      c.lineWidth = 1;
      c.beginPath(); c.moveTo(x + 6, y + 10); c.lineTo(x + w - 10, y + 6); c.stroke();
    } else {
      // 미세 주사선
      c.fillStyle = 'rgba(90,255,155,0.06)';
      for (let sy = y; sy < y + h; sy += 3) c.fillRect(x, sy, w, 1);

      if (mode === 'searching') {
        D.text(c, T.screenSearching, x + w / 2, y + h / 2, [Math.max(8, Math.round(h * 0.17)), 800], '#7dffb2', 'center');
      } else if (mode === 'grid') {
        // 113판: 4×3 설계도 조각 12칸
        const cols = 4, rows = 3;
        const lit = Math.min(12, Math.floor((opts.partsK || 0) * 12));
        const pad = 4, gw = (w - pad * 2) / cols, gh = (h - pad * 2 - 10) / rows;
        const gy0 = y + pad + 8;
        D.text(c, 'BLUEPRINT', x + w / 2, y + 6, [7, 800], '#7dffb2', 'center');
        for (let r = 0; r < rows; r++) {
          for (let col = 0; col < cols; col++) {
            const idx = r * cols + col;
            const tx = x + pad + col * gw + 1, ty = gy0 + r * gh + 1;
            const tw = gw - 2, th = gh - 2;
            if (idx < lit) {
              c.fillStyle = 'rgba(72,216,138,0.28)';
              c.fillRect(tx, ty, tw, th);
              c.strokeStyle = '#7dffb2';
              c.lineWidth = 0.8;
              c.strokeRect(tx, ty, tw, th);
              // 간략한 설계도 선
              c.beginPath();
              c.moveTo(tx + 2, ty + th * 0.5); c.lineTo(tx + tw - 2, ty + th * 0.5);
              c.moveTo(tx + tw * 0.5, ty + 2); c.lineTo(tx + tw * 0.5, ty + th - 2);
              c.stroke();
            } else {
              c.fillStyle = 'rgba(20,60,40,0.45)';
              c.fillRect(tx, ty, tw, th);
              c.strokeStyle = 'rgba(90,200,135,0.22)';
              c.lineWidth = 0.6;
              c.strokeRect(tx, ty, tw, th);
            }
          }
        }
        // 잡음 게이지에 비례하는 가로 지직거림 선
        const nk = clamp(opts.noiseK || 0);
        const lines = Math.round(nk * 14);
        c.fillStyle = `rgba(180,255,210,${0.25 + nk * 0.5})`;
        for (let i = 0; i < lines; i++) {
          const ly = y + ((Math.sin(t * 23 + i * 7.1) * 0.5 + 0.5) * h);
          c.fillRect(x, ly, w, 1.5);
        }
      } else if (mode === 'ready' || mode === 'reveal') {
        const big = w > 160;
        // 상단 제목
        D.text(c, T.screenTitle, x + w / 2, y + (big ? 20 : 10), [big ? 14 : 7.5, 900], '#a8ffd0', 'center');
        // 중앙 설계도 도면(간략한 대기소 아치/격납 구조)
        const bx = x + w * 0.14, by = y + h * 0.25, bw = w * 0.72, bh = h * 0.44;
        c.strokeStyle = '#6cf0a8';
        c.lineWidth = big ? 1.5 : 0.9;
        c.strokeRect(bx, by, bw, bh);
        c.beginPath();
        c.moveTo(bx, by + bh * 0.45); c.lineTo(bx + bw, by + bh * 0.45);
        c.moveTo(bx + bw * 0.3, by); c.lineTo(bx + bw * 0.3, by + bh);
        c.moveTo(bx + bw * 0.7, by); c.lineTo(bx + bw * 0.7, by + bh);
        c.stroke();
        c.beginPath();
        c.arc(bx + bw * 0.5, by + bh * 0.45, Math.min(bw, bh) * 0.26, Math.PI, 0);
        c.stroke();
        // 하단 설계 책임자 칸
        if (mode === 'reveal') {
          const chars = opts.revealChars ?? 3;
          const name = T.screenDesignerName.slice(0, chars);
          const ly = y + h * 0.83;
          D.text(c, T.screenDesignerLabel + ':', x + w * 0.33, ly, [big ? 13 : 8, 800], '#7dffb2', 'right');
          D.text(c, name, x + w * 0.38, ly, [big ? 18 : 10, 900], '#fff6d8', 'left');
        } else {
          // 114판 판 진행 중에는 이름을 숨김 (끝 컷신 8-4에서만 한 글자씩 공개)
          D.text(c, T.screenDesignerLabel + ': ______', x + w / 2, y + h - 8, [7, 800], '#fff6d8', 'center');
        }
      }
    }
    c.restore();
    // 테두리
    c.save();
    D.rr(c, x, y, w, h, 4);
    c.strokeStyle = mode === 'off' ? 'rgba(90,140,115,0.35)' : '#52d68a';
    c.lineWidth = opts.border || 1.2;
    c.stroke();
    c.restore();
  }

  // 3부 3장 공용 무전 창 (그림자 둥지 / 까마귀 둥지 / 기록 / 기록 · 설계 책임자 한보람)
  function radioP3C3(c, who, line, x, y, w, h, t = 0) {
    const isShadow = who === '그림자 둥지';
    const isReturn = who === '까마귀 둥지';
    const isHan = who.includes('한보람');
    const col = isShadow ? '#e85346' : isReturn ? '#FFCD5A' : '#5ee887';
    panel(c, x, y, w, h, col);
    const big = h > 60;
    const iconBox = h - 10;
    const ix = x + 6 + iconBox / 2, iy = y + h / 2;

    if (isShadow) {
      const cv = softCrop('news_shadow_nest', [740, 40, 920, 310], 3);
      if (cv) H.drawFit(c, cv, ix, iy, iconBox, iconBox);
      // 지직거리는 빨간 잡음선
      c.save();
      c.fillStyle = 'rgba(255,90,78,0.22)';
      for (let i = 0; i < 3; i++) {
        const sy = y + 6 + ((Math.sin(t * 19 + i * 5) * 0.5 + 0.5) * (h - 12));
        c.fillRect(x + 4, sy, w - 8, 1.5);
      }
      c.restore();
    } else if (isReturn) {
      const cv = softCrop('news_nest_return', [270, 95, 270, 180], 3);
      if (cv) H.drawFit(c, cv, ix, iy, iconBox, iconBox);
    } else if (isHan) {
      const im = H.img('han_face_radio');
      if (im) {
        c.save();
        c.beginPath(); c.arc(ix, iy, iconBox * 0.46, 0, Math.PI * 2); c.clip();
        H.drawFit(c, im, ix, iy, iconBox, iconBox);
        c.fillStyle = 'rgba(180,120,50,0.34)';
        c.fillRect(ix - iconBox / 2, iy - iconBox / 2, iconBox, iconBox);
        c.restore();
        c.save();
        c.strokeStyle = col; c.lineWidth = 1.5;
        c.beginPath(); c.arc(ix, iy, iconBox * 0.46, 0, Math.PI * 2); c.stroke();
        c.restore();
      }
    } else {
      // 기록: 테이프 릴 아이콘
      c.save();
      c.translate(ix, iy);
      c.strokeStyle = '#5ee887'; c.fillStyle = '#0d291a'; c.lineWidth = 1.6;
      const r = iconBox * 0.24;
      for (const dx of [-r * 0.95, r * 0.95]) {
        c.beginPath(); c.arc(dx, 0, r, 0, Math.PI * 2); c.fill(); c.stroke();
        c.beginPath();
        for (let k = 0; k < 3; k++) {
          const a = t * 2.5 + k * Math.PI * 2 / 3;
          c.moveTo(dx, 0); c.lineTo(dx + Math.cos(a) * r * 0.72, Math.sin(a) * r * 0.72);
        }
        c.stroke();
      }
      c.beginPath(); c.moveTo(-r * 0.95, r); c.lineTo(r * 0.95, r); c.stroke();
      c.restore();
    }

    const tx = x + 6 + iconBox + 8;
    const tw = w - (tx - x) - 10;
    D.text(c, who, tx, y + (big ? 16 : 12), [big ? 12 : 10, 900], col, 'left');
    c.save();
    const fsz = big ? 13 : 11;
    c.font = '800 ' + fsz + 'px ' + H.ui.font;
    H.p2.wrap(c, line, tw).forEach((s, i) => {
      D.text(c, s, tx, y + (big ? 38 : 26) + i * (big ? 17 : 13), [fsz, 800], '#fff6d8', 'left');
    });
    c.restore();
  }

  H.p3ch3Art = { drawShadowNest, drawArchiveScreen, radioP3C3 };

  class P3Ch3 extends H.modes.PuzzleChapter {
    static boardAt() { return { x: 15, y: 284, cell: 46, rows: 7, cols: 7 }; }
    static prepare(st) {
      Object.assign(st.tools, { x: [247, 291, 335], y: 258, d: 32, teach: null });
      if (H.cutinCfg?.toolFace) H.cutinCfg.toolFace[st.id] = st.who + '2_face_1';
    }
    get scene() { return { x: 0, y: 0, w: 360, h: 240 }; }
    get lift() {
      return ({ 109: 103, 110: 103, 111: 103, 112: 36, 113: 36, 114: 36, 115: 65, 116: 65, 117: 0 })[this.id] ?? 65;
    }
    get footY() {
      return ({ 109: 228, 110: 228, 111: 228, 112: 226, 113: 226, 114: 226, 115: 226, 116: 226, 117: 166 })[this.id] ?? 226;
    }

    setupScene() {
      this.id = this.st.id;
      this.hero = { x: 180, foot: this.footY, h: 70, img: '', q: 0 };
      this.crowds = [];
      this.bubbleY = 104;
      this.critical = false;
      this.fxList = [];
      this.turnCleared = [];
      this.shakeT = 0;

      // 109판 자재+아무블록 복합 목표
      this.matGot = 0; this.matPending = 0;
      this.anyGot = 0; this.anyPending = 0;

      // 109~111판: 드론 알 + 지붕 게이지
      this.roof = this.S.eggs ? this.S.eggs.roofMax : 100;
      this.eggPreviews = [];
      this.dropAnims = [];
      this.hatchDrones = [];
      this.warnedRoof = false;

      // 110판 구조 아이들
      this.rescued = 0;
      this.kids = this.id === 110 ? [
        { img: 'kid33_boy', x: 260, toX: 122, h: 36, state: 'scared', walkK: 0 },
        { img: 'kid33_girl', x: 310, toX: 146, h: 32, state: 'scared', walkK: 0 },
      ] : [];
      this.solMeetT = 0;

      // 112~113판: 화면 잡음 칸
      this.noisePreview = null;
      this.noiseCount = 0;
      this.tipped112 = false;
      this.warnedNoise = false;
      if (this.S.noise) {
        this.placeInitialNoise(this.S.noise.start);
      }

      // 115 끝 너울 등장
      this.neoulWalkIn = null;
      // 116 50% 망치 멈춤 대화 (8-5)
      this.mid116Done = false;
      this.mid116 = null;
    }

    placeInitialNoise(count) {
      const coords = [];
      for (let r = 1; r <= 5; r++) for (let c = 1; c <= 5; c++) coords.push([r, c]);
      const chosen = [];
      for (let guard = 0; chosen.length < count && guard < 200; guard++) {
        const [r, c] = pick(coords);
        const k = this.bd.cell(r, c);
        if (!k || k.static || !k.b || k.b.sp) continue;
        if (chosen.some(([rr, cc]) => Math.abs(rr - r) + Math.abs(cc - c) <= 1)) continue;
        k.static = 1; k.staticAge = 0; k.wet = true;
        chosen.push([r, c]);
      }
      this.recountNoise();
      if (!this.bd.findMoves().length) this.bd.shuffle();
    }

    recountNoise() {
      let n = 0;
      for (let r = 0; r < this.bd.R; r++) {
        for (let c = 0; c < this.bd.C; c++) {
          if (this.bd.grid[r][c].static > 0) n++;
        }
      }
      this.noiseCount = n;
      return n;
    }

    countEggs() {
      let n = 0;
      for (let r = 0; r < this.bd.R; r++) {
        for (let c = 0; c < this.bd.C; c++) {
          const e = this.bd.grid[r][c].egg;
          if (e && !e.broken) n++;
        }
      }
      return n;
    }

    accepts(color) {
      if (this.S.matAny) return true;
      return super.accepts(color);
    }

    hintPref(cells, colors) {
      if (this.S.eggs) {
        const adjEgg = cells.some(([r, c]) =>
          [[r - 1, c], [r + 1, c], [r, c - 1], [r, c + 1]].some(([rr, cc]) => {
            const e = this.bd.cell(rr, cc)?.egg;
            return e && !e.broken;
          })
        );
        if (adjEgg) return true;
      }
      if (this.S.noise) {
        const adjStatic = cells.some(([r, c]) =>
          [[r - 1, c], [r + 1, c], [r, c - 1], [r, c + 1]].some(([rr, cc]) => (this.bd.cell(rr, cc)?.static || 0) > 0)
        );
        if (adjStatic) return true;
      }
      if (this.S.matAny) {
        if (this.matGot < this.S.matAny.material && colors.includes('material')) return true;
        return false;
      }
      if (this.S.pair) {
        return colors.some((col) => this.S.pair[col] && (this.received[col] || 0) < this.S.pair[col]);
      }
      return !this.S.any && colors.includes(this.st.block);
    }

    onBoard(name, d) {
      if (name === 'clear') {
        this.turnCleared.push([d.r, d.c]);
        if (this.S.matAny) {
          this.launchMatAny('block_' + d.color, d);
          return;
        }
      }
      if (name === 'special' && this.S.matAny) {
        for (const [r, c] of d.other ? [[d.r, d.c], d.other] : [[d.r, d.c]]) {
          const col = this.bd.cell(r, c)?.b?.color || 'material';
          this.launchMatAny('block_' + col, { r, c, color: col });
        }
        return;
      }
      super.onBoard(name, d);
    }

    launchMatAny(img, d) {
      const ma = this.S.matAny;
      const needMat = d.color === 'material' && (this.matGot + this.matPending < ma.material);
      const needAny = (this.anyGot + this.anyPending < ma.any);
      if (!needMat && !needAny) return;
      const b = H.layout.board, t = this.flyTarget(d);
      this.flies.push({
        img, x0: b.x + (d.c + 0.5) * b.cell, y0: b.y + (d.r + 0.5) * b.cell,
        x1: t.x, y1: t.y, k: 0, delay: 0, n: 1,
        matAny: { mat: needMat ? 1 : 0, any: needAny ? 1 : 0 },
      });
      if (needMat) this.matPending++;
      if (needAny) this.anyPending++;
    }

    arrive(f) {
      if (f.matAny) {
        if (f.matAny.mat) { this.matPending--; this.matGot++; }
        if (f.matAny.any) { this.anyPending--; this.anyGot++; }
        this.got = this.matGot + this.anyGot;
        this.checkStage();
        return;
      }
      super.arrive(f);
      // 110판 구조 아이들 진행
      if (this.id === 110 && this.S.people) {
        const saved = Math.min(this.kids.length, Math.floor(this.got / this.S.per));
        while (this.rescued < saved) {
          const kid = this.kids[this.rescued];
          if (kid && kid.state === 'scared') {
            kid.state = 'walk'; kid.walkK = 0;
            this.solMeetT = 1.0;
          }
          this.rescued++;
        }
      }
      // 116판 50% 8-5 대화 트리거
      if (this.id === 116 && !this.mid116Done && this.progressK() >= 0.5) {
        this.mid116Done = true;
        this.mid116 = { phase: 'talk', t: 0 };
        this.bd.enabled = false;
      }
    }

    goalDone() {
      if (this.S.matAny) {
        return this.matGot >= this.S.matAny.material && this.anyGot >= this.S.matAny.any;
      }
      if (this.S.pair) {
        return Object.keys(this.S.pair).every((k) => (this.received[k] || 0) >= this.S.pair[k]);
      }
      if (this.kind === 'rescue') return this.got >= this.S.need;
      return this.done() >= this.S.need;
    }

    goalProjectedDone() {
      if (this.S.matAny) {
        return (this.matGot + this.matPending) >= this.S.matAny.material && (this.anyGot + this.anyPending) >= this.S.matAny.any;
      }
      if (this.S.pair) {
        return Object.keys(this.S.pair).every((k) => ((this.received[k] || 0) + (this.pending[k] || 0)) >= this.S.pair[k]);
      }
      if (this.kind === 'rescue') return (this.got + this.pend) >= this.S.need;
      return (this.done() + this.flies.length) >= this.S.need;
    }

    progressK() {
      if (this.S.matAny) {
        const m = this.S.matAny;
        return clamp((Math.min(this.matGot, m.material) + Math.min(this.anyGot, m.any)) / (m.material + m.any));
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
      if (this.S.matAny) {
        const ma = this.S.matAny;
        res.drawGoalBand = (ctx, R) => {
          const mDone = this.matGot >= ma.material;
          const aDone = this.anyGot >= ma.any;
          H.goalDraw.drawGoalItems(ctx, R, [
            { icon: 'material', text: `${Math.min(this.matGot, ma.material)}/${ma.material}` + (mDone ? '✓' : ''), color: mDone ? '#7fff94' : '#fff4da' },
            { icon: 'any', text: `${Math.min(this.anyGot, ma.any)}/${ma.any}` + (aDone ? '✓' : ''), color: aDone ? '#7fff94' : '#fff4da' },
          ]);
        };
      }
      return res;
    }

    convo(lines, skip) { if (!this.play.opt.retry) return super.convo(lines, skip); }

    flyTarget() {
      if (this.id <= 111) return { x: 135, y: 175 };
      if (this.id <= 114) return { x: 216, y: 145 };
      if (this.id <= 116) return { x: 176, y: 165 };
      return { x: 155, y: 145 };
    }

    locked() {
      return !!this.mid116 || !!this.neoulWalkIn || this.hatchDrones.length > 0;
    }

    judge() {
      if (this.mid116 || this.neoulWalkIn) return null;
      if (this.goalDone()) return 'win';
      if (this.critical) return 'fail';
      if (this.locked()) return null;
      return this.used >= this.S.moves ? 'fail' : null;
    }

    onClear() {
      if (this.id === 115 && !this.neoulWalkIn) {
        this.neoulWalkIn = { x: 340, toX: 260, t: 0 };
      }
      return super.onClear();
    }

    tap(x, y) {
      if (this.mid116) {
        if (this.mid116.phase === 'talk' && this.mid116.t > 0.25) {
          this.mid116 = { phase: 'stop', t: 0 };
        }
        return true;
      }
      return super.tap ? super.tap(x, y) : false;
    }

    addFx(r, c, text, color) {
      const b = this.boardBox();
      this.fxList.push({ x: b.x + (c + 0.5) * b.cs, y: b.y + (r + 0.5) * b.cs, text, color, t: 0, dur: 0.85 });
    }

    isAdjCleared(r, c) {
      return this.turnCleared.some(([cr, cc]) => Math.abs(cr - r) + Math.abs(cc - c) <= 1);
    }

    finishMove(used, tool) {
      const wonNow = this.goalDone() || this.goalProjectedDone();

      // 1) 드론 알 처리 (109~111)
      if (this.S.eggs && !wonNow && !this.critical) {
        const E = this.S.eggs;
        // 1-a. 지난 차례 깨진 껍질 제거 & 새 블록 채우기
        for (let r = 0; r < this.bd.R; r++) {
          for (let c = 0; c < this.bd.C; c++) {
            const k = this.bd.grid[r][c];
            if (k.egg && k.egg.broken) {
              k.egg = null; k.wet = false;
              k.b = this.bd.newBlock(pick(this.st.colors), r, c);
            }
          }
        }
        // 1-b. 인접 매칭으로 알 타격
        for (let r = 0; r < this.bd.R; r++) {
          for (let c = 0; c < this.bd.C; c++) {
            const k = this.bd.grid[r][c];
            if (!k.egg || k.egg.broken) continue;
            if (this.isAdjCleared(r, c)) {
              k.egg.hp--;
              if (k.egg.hp <= 0) {
                k.egg.broken = true;
                this.addFx(r, c, T.eggBreakText, '#ffe878');
                H.sfx.play('chime');
              } else {
                H.sfx.play('thud');
              }
            }
          }
        }
        // 1-c. 남은 알 카운트다운 → 0이면 깨어남
        const b = this.boardBox();
        for (let r = 0; r < this.bd.R; r++) {
          for (let c = 0; c < this.bd.C; c++) {
            const k = this.bd.grid[r][c];
            if (!k.egg || k.egg.broken) continue;
            k.egg.cd--;
            if (k.egg.cd <= 0) {
              k.egg = null; k.wet = false;
              k.b = this.bd.newBlock(pick(this.st.colors), r, c);
              this.hatchDrones.push({
                x0: b.x + (c + 0.5) * b.cs, y0: b.y + (r + 0.5) * b.cs,
                x1: 135, y1: 158, t: 0, dur: 0.72, exploded: false,
              });
              this.roof = Math.max(0, this.roof - E.dmg);
              this.shakeT = 0.25;
              H.sfx.play('thud');
              if (this.roof < 40 && this.roof > 0 && !this.warnedRoof) {
                this.warnedRoof = true;
                this.say2(T.alert.roofLow, 1.8, false);
              }
              if (this.roof <= 0) {
                this.critical = true;
              }
            }
          }
        }
        // 1-d. 예고된 자리에 알 떨어뜨리기
        if (!this.critical && this.eggPreviews.length) {
          for (const [r, c] of this.eggPreviews) {
            if (this.countEggs() >= E.max) break;
            const k = this.bd.cell(r, c);
            if (!k || k.egg || k.wet) continue;
            k.wet = true; k.b = null;
            k.egg = { hp: 2, cd: E.cd, broken: false };
            this.dropAnims.push({ r, c, t: 0, dur: 0.35 });
          }
          this.eggPreviews = [];
          if (!this.bd.findMoves().length) this.bd.shuffle();
        }
        // 1-e. 다음 차례 알 예고
        if (!this.critical && used > 0 && (used + 1) % E.gap === 0) {
          const room = E.max - this.countEggs();
          const want = Math.min(E.count, room);
          if (want > 0) {
            const cands = [];
            for (let r = 1; r <= 5; r++) {
              for (let c = 0; c < this.bd.C; c++) {
                const k = this.bd.grid[r][c];
                if (!k.egg && !k.wet && k.b && !k.b.sp) cands.push([r, c]);
              }
            }
            for (let i = 0; i < want && cands.length; i++) {
              const idx = Math.floor(Math.random() * cands.length);
              this.eggPreviews.push(cands.splice(idx, 1)[0]);
            }
          }
        }
      }

      // 2) 화면 잡음 칸 처리 (112~113)
      if (this.S.noise && !wonNow && !this.critical) {
        const N = this.S.noise;
        if (this.id === 112 && used === 1 && !this.tipped112) {
          this.tipped112 = true;
          this.say2(T.alert.staticTip112, 1.9, false);
        }
        // 2-a. 인접 매칭으로 잡음 걷기
        for (let r = 0; r < this.bd.R; r++) {
          for (let c = 0; c < this.bd.C; c++) {
            const k = this.bd.grid[r][c];
            if (!k.static) continue;
            if (this.isAdjCleared(r, c)) {
              if (k.static === 2) {
                k.static = 1; k.staticAge = 0;
                H.sfx.play('thud');
              } else {
                k.static = 0; k.staticAge = 0; k.wet = false;
                this.addFx(r, c, T.staticClearText, '#7dffb2');
                H.sfx.play('chime');
              }
            }
          }
        }
        // 2-b. 짙어짐 (6수 동안 안 걷히면 2단계)
        for (let r = 0; r < this.bd.R; r++) {
          for (let c = 0; c < this.bd.C; c++) {
            const k = this.bd.grid[r][c];
            if (k.static === 1) {
              k.staticAge = (k.staticAge || 0) + 1;
              if (k.staticAge >= N.thickenAfter) k.static = 2;
            }
          }
        }
        // 2-c. 113판 번짐 실행 & 다음 예고
        if (N.spreadGap > 0) {
          if (this.noisePreview) {
            const [pr, pc] = this.noisePreview;
            const k = this.bd.cell(pr, pc);
            if (k && !k.static && k.b) {
              k.static = 1; k.staticAge = 0; k.wet = true;
            }
            this.noisePreview = null;
          }
          if (used > 0 && (used + 1) % N.spreadGap === 0) {
            const adj = [];
            for (let r = 0; r < this.bd.R; r++) {
              for (let c = 0; c < this.bd.C; c++) {
                const k = this.bd.grid[r][c];
                if (k.static || !k.b || k.b.sp) continue;
                const near = [[r - 1, c], [r + 1, c], [r, c - 1], [r, c + 1]]
                  .some(([rr, cc]) => this.bd.cell(rr, cc)?.static > 0);
                if (near) adj.push([r, c]);
              }
            }
            if (adj.length) {
              this.noisePreview = pick(adj);
            } else {
              // 모두 걷혔으면 가운데 쪽 한 칸 예고
              const anyFree = [];
              for (let r = 1; r <= 5; r++) for (let c = 1; c <= 5; c++) {
                const k = this.bd.grid[r][c];
                if (!k.static && k.b && !k.b.sp) anyFree.push([r, c]);
              }
              if (anyFree.length) this.noisePreview = pick(anyFree);
            }
          }
          this.recountNoise();
          if (this.noiseCount >= 14 && !this.warnedNoise) {
            this.warnedNoise = true;
            this.say2(T.alert.noiseHigh, 1.8, false);
          }
          if (N.max && this.noiseCount >= N.max) {
            this.critical = true;
          }
          if (!this.bd.findMoves().length) this.bd.shuffle();
        } else {
          this.recountNoise();
        }
      }

      this.turnCleared = [];
      super.finishMove(used, tool);
    }

    step(dt, active) {
      super.step(dt, active);
      if (this.shakeT > 0) this.shakeT = Math.max(0, this.shakeT - dt);
      if (this.solMeetT > 0) this.solMeetT = Math.max(0, this.solMeetT - dt);

      // 110판 구조 아이들 이동
      for (const kid of this.kids) {
        if (kid.state === 'walk') {
          kid.walkK = Math.min(1, kid.walkK + dt / 1.1);
          if (kid.walkK >= 1) kid.state = 'safe';
        }
      }
      // 115판 끝 너울 등장
      if (this.neoulWalkIn) {
        this.neoulWalkIn.t = Math.min(1, this.neoulWalkIn.t + dt / 0.9);
        if (this.neoulWalkIn.t >= 1) this.neoulWalkIn = null;
      }
      // 116판 50% 망치 멈춤 대화 (8-5)
      if (this.mid116) {
        this.mid116.t += dt;
        if (this.mid116.phase === 'talk' && this.mid116.t >= 2.8) {
          this.mid116 = { phase: 'stop', t: 0 };
        } else if (this.mid116.phase === 'stop' && this.mid116.t >= 1.0) {
          this.mid116 = null;
        }
      }
      // 드론 알 낙하 & 부화 드론
      this.dropAnims = this.dropAnims.filter((a) => (a.t += dt) < a.dur);
      this.hatchDrones = this.hatchDrones.filter((d) => (d.t += dt) < d.dur);
      this.fxList = this.fxList.filter((f) => (f.t += dt) < f.dur);

      if (active) this.bd.enabled = !this.locked() && !this.judge();
    }

    drawScene(c) {
      const s = this.scene;
      c.save();
      c.beginPath(); c.rect(s.x, s.y, s.w, s.h); c.clip();
      if (this.shakeT > 0 && H.settings.get('shake')) {
        const a = (this.shakeT / 0.25) * 3;
        c.translate((Math.random() - 0.5) * 2 * a, (Math.random() - 0.5) * 2 * a);
      }
      // 116판 50% 확대 카메라
      if (this.mid116) {
        c.translate(180, 120);
        c.scale(1.32, 1.32);
        c.translate(-180, -148);
      }
      // 배경
      const bg = H.img(this.st.bg[0]);
      if (bg) {
        const scale = s.w / bg.width;
        const dh = bg.height * scale;
        c.drawImage(bg, 0, -this.lift, s.w, dh);
      }
      this.drawPropsAndActors(c);
      c.restore();

      if (this.zoom.k > 0) return;
      c.fillStyle = '#c9963a'; c.fillRect(0, 240, 360, 3);
      if (!this.boardOff && !this.mid116) this.status(c);
    }

    drawPropsAndActors(c) {
      const k = this.progressK();
      const foot = this.footY;

      // 109~111: 공터 · 임시 지붕 · 그림자 둥지
      if (this.id <= 111) {
        // 하늘의 그림자 둥지
        const nestPt = drawShadowNest(c, this.t, { blink: this.eggPreviews.length ? 1 : 0 });
        this._nestPt = nestPt;

        // 임시 지붕 (109: 0%/50%/100%, 110~111: 완성 상태 canopy_3)
        const cStage = this.S.canopyFixed || (k >= 1 ? 3 : k >= 0.5 ? 2 : 1);
        H.scene.drawFig(c, 'canopy_' + cStage, 145, 224, 96);

        // 지붕 밑 사람들
        if ((this.id === 109 && k >= 0.5) || this.id === 111) {
          H.scene.drawFig(c, 'shelter_family', 124, 222, 40);
        }
        if (this.id === 111 && k >= 0.5) {
          H.scene.drawFig(c, 'shelter_elders', 152, 222, 40);
        }

        // 인물
        if (this.id === 109) {
          H.scene.drawFig(c, 'daon33_post', 110, foot, 78);
        } else if (this.id === 110) {
          const solImg = this.solMeetT > 0 ? 'sol2_run_' + frame(this.t, 0.16) : 'sol31_call_friends';
          H.scene.drawFig(c, solImg, 90, foot, 74);
          // 구조 아이들 2명 + 머리 위 사람 게이지 (지붕 게이지 y 206~232 위에 서도록 footY=200, 걸어올 때 자연스럽게 내려옴)
          this.kids.forEach((kid, idx) => {
            const x = kid.state === 'scared' ? kid.x : mix(kid.x, kid.toX, kid.walkK);
            const ky = kid.state === 'scared' ? 200 : mix(200, foot, kid.walkK);
            const flip = kid.state !== 'scared';
            const img = kid.img + (kid.state === 'scared' ? '_scared' : '_safe');
            H.scene.drawFig(c, img, x, ky, kid.h, flip);
            if (kid.state === 'scared') {
              const pNeed = this.S.per;
              const pGot = Math.max(0, Math.min(pNeed, this.got - idx * pNeed));
              bar(c, x - 16, ky - kid.h - 10, 32, 6, pGot / pNeed, '#ffd15c');
            }
          });
        } else if (this.id === 111) {
          H.scene.drawFig(c, 'sol31_call_friends', 90, foot, 74);
          H.scene.drawFig(c, 'daon33_protect', 200, foot, 78);
        }
        return;
      }

      // 112~114: 정비 자료실 · 기억 장치 · 초록 화면
      if (this.id <= 114) {
        const mStage = this.S.memoryFixed || (k >= 1 ? 3 : k >= 0.5 ? 2 : 1);
        H.scene.drawFig(c, 'memory_' + mStage, 212, 168, 42);

        // 초록 모니터 화면
        if (this.id === 112) {
          drawArchiveScreen(c, { mode: k >= 1 ? 'searching' : 'off', t: this.t });
        } else if (this.id === 113) {
          drawArchiveScreen(c, {
            mode: 'grid', t: this.t,
            partsK: k,
            noiseK: this.S.noise.max ? this.noiseCount / this.S.noise.max : 0,
          });
        } else {
          drawArchiveScreen(c, { mode: 'ready', t: this.t });
        }

        // 인물
        if (this.id === 112) {
          H.scene.drawFig(c, 'neoul33_clean_memory', 90, foot, 70);
        } else if (this.id === 113) {
          H.scene.drawFig(c, 'neoul33_insert_cartridge', 130, foot, 74);
        } else {
          H.scene.drawFig(c, 'neoul33_screen_shock', 150, foot, 74);
          H.scene.drawFig(c, 'chief_crossed', 290, foot, 72, true);
        }
        return;
      }

      // 115~116: 마을 공사 현장 · 지붕 단계
      if (this.id <= 116) {
        let rStage = 0;
        if (this.id === 115) rStage = k >= 0.5 ? 1 : 0;
        else rStage = k >= 1 ? 3 : k >= 0.5 ? 2 : 1;
        if (rStage > 0) {
          H.scene.drawFig(c, 'roof_' + rStage, 180, 152, 68);
        }
        const daonImg = (this.mid116 && this.mid116.phase === 'stop')
          ? 'daon33_hammer_stop'
          : (frame(this.t, 0.35) === 1 ? 'daon2_hammer_up' : 'daon2_hammer_down');
        H.scene.drawFig(c, daonImg, 150, foot, 70);

        if (this.id === 115 && this.neoulWalkIn) {
          const nx = mix(this.neoulWalkIn.x, this.neoulWalkIn.toX, this.neoulWalkIn.t);
          H.scene.drawFig(c, 'neoul33_walk_blueprint', nx, foot, 70, true);
        } else if (this.id === 116) {
          H.scene.drawFig(c, 'neoul33_lift_roofboard', 246, foot, 66);
        }
        return;
      }

      // 117: 노을 지붕 위
      H.scene.drawFig(c, 'daon33_sit_sunset', 120, foot, 60);
      H.scene.drawFig(c, 'neoul33_sit_offer_blueprint', 190, foot, 58);
    }

    status(c) {
      if (this.S.eggs) {
        const col = this.roof < 40 ? '#ff6951' : '#76d584';
        meter(c, T.gaugeRoof, this.roof, col);
      } else if (this.S.noise && this.S.noise.max > 0) {
        const pct = (this.noiseCount / this.S.noise.max) * 100;
        const col = this.noiseCount >= 14 ? '#ff6951' : '#5ee887';
        panel(c, 214, 206, 140, 26, this.noiseCount >= 14 ? '#ff6951' : '#5ee887');
        D.text(c, `${T.gaugeNoise} ${this.noiseCount}/${this.S.noise.max}`, 223, 219, [11, 900], '#fff4d8', 'left');
        bar(c, 294, 215, 52, 8, pct / 100, col);
      }
    }

    drawTop(c) {
      super.drawTop(c);
      if (this.frozen || this.boardOff) return;
      const b = this.boardBox(), cs = b.cs;

      // 1) 드론 알 예고 (붉은 점선 테두리 + 어두운 원 + ↓ + 둥지에서 내려오는 붉은 선)
      if (this.eggPreviews.length) {
        const np = this._nestPt || { x: 270, y: 82 };
        for (const [r, col] of this.eggPreviews) {
          const cx = b.x + (col + 0.5) * cs, cy = b.y + (r + 0.5) * cs;
          const x = b.x + col * cs, y = b.y + r * cs;
          c.save();
          // 둥지에서 칸으로 붉은 안내선
          c.setLineDash([4, 4]);
          c.strokeStyle = 'rgba(255,75,62,0.72)';
          c.lineWidth = 1.6;
          c.beginPath(); c.moveTo(np.x, np.y); c.lineTo(cx, cy - cs * 0.35); c.stroke();
          // 칸 테두리
          c.fillStyle = 'rgba(20,10,16,0.45)';
          c.beginPath(); c.arc(cx, cy, cs * 0.34, 0, Math.PI * 2); c.fill();
          c.strokeStyle = '#ff4b3e'; c.lineWidth = 2.2;
          D.rr(c, x + 2, y + 2, cs - 4, cs - 4, 6); c.stroke();
          c.setLineDash([]);
          D.text(c, '↓', cx, cy + 1, [18, 900], '#ff7a6b', 'center');
          c.restore();
        }
      }

      // 2) 드론 알 칸 (egg_1~3 + 카운트다운 숫자)
      if (this.S.eggs) {
        for (let r = 0; r < this.bd.R; r++) {
          for (let col = 0; col < this.bd.C; col++) {
            const e = this.bd.grid[r][col].egg;
            if (!e) continue;
            const cx = b.x + (col + 0.5) * cs, cy = b.y + (r + 0.5) * cs;
            const drop = this.dropAnims.find((a) => a.r === r && a.c === col);
            let drawX = cx, drawY = cy;
            if (drop) {
              const dk = clamp(drop.t / drop.dur);
              const np = this._nestPt || { x: 270, y: 82 };
              drawX = mix(np.x, cx, dk);
              drawY = mix(np.y, cy, dk);
            }
            const imgName = e.broken ? 'egg_3' : e.hp === 1 ? 'egg_2' : 'egg_1';
            const im = H.img(imgName);
            if (im) H.drawFit(c, im, drawX, drawY, cs * 0.92, cs * 0.92);
            if (!e.broken) {
              const badgeX = drawX + cs * 0.27, badgeY = drawY - cs * 0.27;
              c.save();
              c.fillStyle = e.cd <= 1 ? '#e02820' : '#1b1d33';
              c.strokeStyle = e.cd <= 1 ? '#ffd87a' : '#ff6a5b';
              c.lineWidth = 1.6;
              c.beginPath(); c.arc(badgeX, badgeY, 9.5, 0, Math.PI * 2); c.fill(); c.stroke();
              D.text(c, String(e.cd), badgeX, badgeY + 0.5, [11, 900], '#fff6d8', 'center');
              c.restore();
            }
          }
        }
      }

      // 3) 깨어난 드론 비행 & 폭발
      for (const d of this.hatchDrones) {
        const dk = clamp(d.t / d.dur);
        if (dk < 0.75) {
          const p = dk / 0.75;
          const x = mix(d.x0, d.x1, p);
          const y = mix(d.y0, d.y1, p) - 24 * Math.sin(p * Math.PI);
          H.scene.drawFig(c, 'drone_s_fly_' + frame(this.t, 0.1), x, y + 14, 28);
        } else {
          H.scene.drawFig(c, 'drone_s_explode', d.x1, d.y1 + 18, 44);
        }
      }

      // 4) 화면 잡음 칸 (static_1·2) + 번짐 예고
      if (this.S.noise) {
        for (let r = 0; r < this.bd.R; r++) {
          for (let col = 0; col < this.bd.C; col++) {
            const st = this.bd.grid[r][col].static;
            if (!st) continue;
            const x = b.x + col * cs, y = b.y + r * cs;
            const cx = x + cs / 2, cy = y + cs / 2;
            c.save();
            // 아래 블록을 완전히 가리는 어두운 녹색 바탕
            D.rr(c, x + 2, y + 2, cs - 4, cs - 4, 6);
            c.fillStyle = st === 2 ? '#0b2218' : '#122b20';
            c.fill();
            const im = H.img(st === 2 ? 'static_2' : 'static_1');
            if (im) H.drawFit(c, im, cx, cy, cs * 0.9, cs * 0.9);
            if (st === 2) {
              // 2단계 짙은 잡음 표시 테두리
              D.rr(c, x + 2, y + 2, cs - 4, cs - 4, 6);
              c.strokeStyle = '#ff9d52'; c.lineWidth = 2; c.stroke();
            }
            c.restore();
          }
        }
        // 번짐 예고 칸 (초록 주사선 깜빡임 + 점선 테두리)
        if (this.noisePreview) {
          const [pr, pc] = this.noisePreview;
          const x = b.x + pc * cs, y = b.y + pr * cs;
          const pulse = 0.4 + 0.45 * Math.abs(Math.sin(this.t * 7));
          c.save();
          D.rr(c, x + 2, y + 2, cs - 4, cs - 4, 6);
          c.fillStyle = `rgba(60,220,130,${pulse * 0.32})`;
          c.fill();
          c.setLineDash([4, 3]);
          c.strokeStyle = `rgba(110,255,165,${0.55 + pulse * 0.4})`;
          c.lineWidth = 2.2;
          c.stroke();
          c.setLineDash([]);
          for (let sy = y + 6; sy < y + cs - 6; sy += 6) {
            c.fillStyle = `rgba(140,255,185,${pulse * 0.6})`;
            c.fillRect(x + 5, sy, cs - 10, 1.5);
          }
          c.restore();
        }
      }

      // 5) 짧은 팝업 글자 ("깼다!", "걷혔다!")
      for (const f of this.fxList) {
        const fk = clamp(f.t / f.dur);
        c.save();
        c.globalAlpha = 1 - fk * fk;
        D.text(c, f.text, f.x, f.y - fk * 22, [14, 900], f.color, 'center');
        c.restore();
      }

      // 6) 116판 50% 망치 멈춤 대화 (8-5) 오버레이
      if (this.mid116) {
        c.save();
        c.fillStyle = 'rgba(6,8,23,0.42)';
        c.fillRect(0, 243, 360, 397);
        if (this.mid116.phase === 'talk') {
          const [who, face, line] = T.cut.mid116Neoul;
          const box = { x: 14, y: 266, w: 332, h: 82 };
          panel(c, box.x, box.y, box.w, box.h, '#c9963a');
          H.p2.drawFace(c, 'neoul', face, box.x + 36, box.y + 41, 56, false);
          D.text(c, who, box.x + 72, box.y + 18, [13, 900], '#FFCD5A', 'left');
          c.font = '800 13px ' + H.ui.font;
          H.p2.wrap(c, line, box.w - 84).forEach((s, i) => {
            D.text(c, s, box.x + 72, box.y + 42 + i * 18, [13, 800], '#fff6d8', 'left');
          });
        } else {
          // 다온 상반신(2) 1초, 대사 없음
          const im = H.img('daon2_face_2');
          if (im) H.drawFit(c, im, 180, 375, 190, 190);
        }
        c.restore();
      }
    }
  }

  H.modes.p3ch3 = P3Ch3;
})();
