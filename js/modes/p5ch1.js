// 5부 1장 · 모으는 다리 (스테이지 149~155). [원작]·[리마스터초안] 외 화면 문구는 임시.
(function () {
  const H = window.HG, T = H.text.p5ch1, D = H.ui.draw, base = H.modes.p2.prototype;
  const { panel, bar, clamp, mix } = H.p3ch1Art;
  const { radioP3C5 } = H.p3ch5Art;
  // 수정 37 (§2-1): 다리 실패 상수 (판정·경고·게이지·카드·자동풀이 공통)
  const LEG_FAIL = (H.ruleConst && H.ruleConst.LEG_FAIL) || 5;
  if (H.ruleConst) H.ruleConst.LEG_FAIL = LEG_FAIL;

  // 다리 칸 PNG 투명 여백 잘라내기 캐시 (5-1: 가운데 띠만 잘라 칸 폭 × 칸 높이 78%로 끊김 없이 연결)
  const trimCache = {};
  function getTrimBounds(key, im) {
    if (trimCache[key]) return trimCache[key];
    if (!im || !im.width || !im.height) return null;
    try {
      const cv = document.createElement('canvas');
      cv.width = im.width; cv.height = im.height;
      const g = cv.getContext('2d');
      g.drawImage(im, 0, 0);
      const data = g.getImageData(0, 0, im.width, im.height).data;
      let minX = im.width, minY = im.height, maxX = -1, maxY = -1;
      for (let y = 0; y < im.height; y++) {
        for (let x = 0; x < im.width; x++) {
          if (data[(y * im.width + x) * 4 + 3] > 10) {
            if (x < minX) minX = x;
            if (x > maxX) maxX = x;
            if (y < minY) minY = y;
            if (y > maxY) maxY = y;
          }
        }
      }
      if (maxX >= minX && maxY >= minY) {
        trimCache[key] = { sx: minX, sy: minY, sw: maxX - minX + 1, sh: maxY - minY + 1 };
        return trimCache[key];
      }
    } catch (_) {}
    trimCache[key] = { sx: 0, sy: 0, sw: im.width, sh: im.height };
    return trimCache[key];
  }

  // 관제탑 무전 아이콘 (4부 2장과 동일)
  function drawTowerIcon(c, cx, cy, d) {
    c.save();
    c.translate(cx, cy);
    c.fillStyle = '#1b2640'; c.strokeStyle = '#ffd25a'; c.lineWidth = 1.8;
    c.beginPath(); c.arc(0, 0, d / 2 - 2, 0, Math.PI * 2); c.fill(); c.stroke();
    c.strokeStyle = '#e8f0ff'; c.lineWidth = 2; c.lineCap = 'round';
    c.beginPath(); c.moveTo(0, -10); c.lineTo(0, 11); c.moveTo(-7, 11); c.lineTo(7, 11); c.stroke();
    c.strokeStyle = '#7cd8ff'; c.lineWidth = 1.6;
    c.beginPath(); c.arc(0, -6, 6, -2.5, -0.6); c.stroke();
    c.beginPath(); c.arc(0, -6, 11, -2.5, -0.6); c.stroke();
    c.restore();
  }

  // 알 수 없는 목소리(트루먼) 잡음 아이콘 (7-1: 짙은 남색 동그라미 안 회청색 지지직 줄 4개, 0.1초마다 흔들림)
  function drawUnknownIcon(c, cx, cy, d, t) {
    const r = d / 2 - 2;
    const step = Math.floor((t || 0) / 0.1);
    c.save();
    c.translate(cx, cy);
    c.fillStyle = '#101830';
    c.strokeStyle = '#7e9ab8';
    c.lineWidth = 1.8;
    c.beginPath(); c.arc(0, 0, r, 0, Math.PI * 2); c.fill(); c.stroke();
    c.save();
    c.beginPath(); c.arc(0, 0, r - 2, 0, Math.PI * 2); c.clip();
    c.strokeStyle = '#afc3d8';
    c.lineWidth = 1.6;
    const ys = [-9, -3, 3, 9];
    for (let i = 0; i < 4; i++) {
      c.beginPath();
      const baseY = ys[i];
      for (let x = -r; x <= r; x += 4) {
        const hash = Math.sin((step + 1) * 17.3 + i * 31.7 + x * 0.9);
        const jitter = hash * 2.4;
        if (x === -r) c.moveTo(x, baseY + jitter);
        else c.lineTo(x, baseY + jitter);
      }
      c.stroke();
    }
    c.restore();
    c.restore();
  }

  // 5부 1장 무전 창 (관제탑 / 정비반장 / 다온)
  function drawRadioBox(c, who, text, iconFn, y = 420) {
    const x = 16, w = 328, h = 92;
    c.save();
    panel(c, x, y, w, h, '#7cd8ff');
    if (iconFn) iconFn(c, x + 38, y + h / 2, 54);
    D.text(c, who, x + 74, y + 20, [13, 900], '#7cd8ff', 'left');
    c.font = '700 13.5px ' + H.ui.font;
    const lines = H.p2 && H.p2.wrap ? H.p2.wrap(c, text, w - 88) : [text];
    lines.slice(0, 3).forEach((ln, i) => {
      D.text(c, ln, x + 74, y + 42 + i * 19, [13.5, 700], '#eef7ff', 'left');
    });
    c.restore();
  }

  // 아래에서부터 비율(0~1)만큼 클립해서 집 그림 그리기
  function drawHouseReveal(c, key, cx, bottomY, h, frac) {
    if (frac <= 0.001) return;
    const im = H.img(key); if (!im) return;
    const w = h * im.width / im.height;
    const topY = bottomY - h;
    const showH = h * clamp(frac);
    c.save();
    c.beginPath();
    c.rect(cx - w / 2 - 2, bottomY - showH, w + 4, showH + 2);
    c.clip();
    c.drawImage(im, cx - w / 2, topY, w, h);
    c.restore();
  }

  class Part5Ch1 extends H.modes.PuzzleChapter {
    static boardAt() { return { x: 15, y: 284, cell: 46, rows: 7, cols: 7 }; }
    static prepare(st) {
      Object.assign(st.tools, { x: [247, 291, 335], y: 258, d: 32, teach: null, start: { wrench: 0, pump: 0, shuffle: 0 } });
      if (H.cutinCfg?.toolFace) H.cutinCfg.toolFace[st.id] = st.who + '2_face_1';
    }

    get scene() { return { x: 0, y: 0, w: 360, h: 240 }; }
    get lift() {
      return ({ 149: 20, 150: 20, 151: 70, 152: 70, 153: 70, 154: 20, 155: 20 })[this.id] ?? 20;
    }
    get footY() {
      return ({ 149: 216, 150: 216, 151: 228, 152: 228, 153: 228, 154: 216, 155: 216 })[this.id] ?? 216;
    }

    setupScene() {
      this.id = this.st.id;
      this.hero = { x: 180, foot: this.footY, h: 70, img: '', q: 0 };
      this.crowds = [];
      this.bubbleY = 104;
      this.critical = false;
      this.failDelay = 0;

      // 153판 자재+아무 목표 추적
      this.matGot = 0; this.matPending = 0;
      this.anyGot = 0; this.anyPending = 0;

      // 짓기 단계 막대 (149·150판)
      this.buildStage = 0;
      this.slotPop = [0, 0, 0];
      this.revealCur = 0;
      this.revealTarget = 0;

      // 149 다온 흔들림, 150 너울 측정 전환, 154 지붕 올리기·이웃 구조
      this.daonBobT = 0;
      this.neoulMeasureT = 0;
      this.roofDone = false;
      this.roofFadeT = 0;
      this.neighborState = [
        { saved: false, walkT: 0, x: 112 },
        { saved: false, walkT: 0, x: 88 },
      ];

      // 154판 50% 무전 창 (7-3)
      this.halfRadioIdx = -1;
      this.halfRadioT = 0;
      this.halfRadioDone = false;

      // 문어 다리 상태 (151~154판)
      const legCfg = this.S.leg;
      this.legs = {}; // row -> { row, from }
      this.startedMove = false;
      this.legLeft = legCfg && legCfg.every > 0 ? legCfg.every : 0;
      this.warnedOcto = false;
      this.sceneBendT = 0;
      this.sink153T = -1; // 153판 모든 다리 풀림 시 큰 다리 물속 하강 (0~0.8초)

      // 턴 중 매칭/특수 풀기 기록 + 연출
      this.turnMatched = new Set();
      this.turnReleases = []; // { rows: number[], count: number }
      this.turnSpecialClears = []; // { r, c, color }
      this.enterAnims = [];   // { row, t, dur }
      this.retreatAnims = []; // { row, t, dur }
      this.dragOutAnims = []; // { r, c, color, sp, t, dur }
      this.releaseFx = [];    // { r, c, t, dur }

      if (legCfg && legCfg.start && legCfg.start.length) {
        for (const s of legCfg.start) {
          this.applyLegRow(s.row, s.from);
        }
      }
    }

    applyLegRow(row, from) {
      this.legs[row] = { row, from };
      for (let c = from; c < this.bd.C; c++) {
        const k = this.bd.grid[row][c];
        k.b = null;
        k.tentacle = true;
        k.wet = true;
      }
    }

    activeLegCount() {
      return Object.keys(this.legs).length;
    }

    nextTargetRow() {
      for (let r = this.bd.R - 1; r >= 0; r--) {
        if (!this.legs[r]) return r;
      }
      return -1;
    }

    // 153판: 자재 + 아무 블록 동시 목표 지원
    done() {
      if (this.S.matAny) {
        return Math.min(this.S.matAny.material, this.matGot)
          + Math.min(this.S.matAny.any, this.anyGot);
      }
      return super.done();
    }

    goalDone() {
      if (this.S.matAny) {
        return this.matGot >= this.S.matAny.material
          && this.anyGot >= this.S.matAny.any;
      }
      if (this.S.pair) {
        return Object.keys(this.S.pair).every((k) => (this.received[k] || 0) >= this.S.pair[k]);
      }
      return this.done() >= this.S.need;
    }

    judge() {
      if (this.goalDone()) return 'win';
      if (this.critical) return this.failDelay > 0 ? null : 'fail';
      return super.judge();
    }

    progressK() {
      if (this.S.matAny) {
        const m = this.S.matAny;
        return clamp((Math.min(this.matGot, m.material) + Math.min(this.anyGot, m.any)) / (m.material + m.any));
      }
      return super.progressK();
    }

    accepts(col) {
      if (this.S.matAny) return true;
      return super.accepts(col);
    }

    hintPref(cells, colors) {
      if (this.S.leg && this.activeLegCount() > 0) {
        const adj = cells.some(([r, c]) =>
          [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([dr, dc]) => !!this.bd.cell(r + dr, c + dc)?.tentacle)
        );
        if (adj) return true;
      }
      if (this.S.matAny) {
        return this.matGot < this.S.matAny.material && colors.includes('material');
      }
      if (this.S.pair) {
        return colors.some((col) => this.S.pair[col] && (this.received[col] || 0) < this.S.pair[col]);
      }
      return !this.S.any && colors.includes(this.st.block);
    }

    launchMatAny(img, d) {
      const ma = this.S.matAny;
      const needMat = d.color === 'material' && this.matGot + this.matPending < ma.material;
      const needAny = this.anyGot + this.anyPending < ma.any;
      if (!needMat && !needAny) return;
      if (needMat) this.matPending++;
      if (needAny) this.anyPending++;
      const t = this.flyTarget(d), b = H.layout.board;
      this.flies.push({
        img, x0: b.x + (d.c + 0.5) * b.cell, y0: b.y + (d.r + 0.5) * b.cell,
        x1: t.x, y1: t.y, k: 0, delay: 0, n: 1,
        matAny: { mat: needMat ? 1 : 0, any: needAny ? 1 : 0 },
      });
    }

    onBoard(name, d) {
      // 수정 36 (§2-1): 직접 옮겨 맞춘 묶음(combo === 1)만 다리를 품. 연쇄(combo >= 2)·특수 블록 효과는 세지 않음.
      if (name === 'match' && this.S.leg && d.groups && d.combo === 1) {
        for (const gr of d.groups) {
          const touched = new Set();
          for (const [r, c] of gr.cells) {
            this.turnMatched.add(r * 100 + c);
            for (const [dr, dc] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
              const nb = this.bd.cell(r + dr, c + dc);
              if (nb && nb.tentacle) touched.add(r + dr);
            }
          }
          if (touched.size > 0) {
            const mult = gr.color === 'material' ? 2 : 1;
            this.turnReleases.push({ rows: [...touched], count: gr.cells.length * mult });
          }
        }
      }
      if (name === 'clear') {
        if (this.id === 149 && d.color === 'material') this.daonBobT = 0.5;
        if (this.id === 150 && d.color === 'parts') this.neoulMeasureT = 0.8;
        if (this.S.matAny) {
          this.launchMatAny('block_' + d.color, d);
          return;
        }
      }
      if (name === 'special' && this.S.matAny) {
        const r = d.r ?? 3, c = d.c ?? 3, col = d.color || 'material';
        this.launchMatAny('block_' + col, { r, c, color: col });
        return;
      }
      super.onBoard(name, d);
      if (name === 'moved') this.onMoveDone();
    }

    arrive(f) {
      if (f.matAny) {
        if (f.matAny.mat) { this.matPending--; this.matGot++; }
        if (f.matAny.any) { this.anyPending--; this.anyGot++; }
        this.sparkleAt(f.x1, f.y1, 14, 4);
        H.sfx.play('ding');
        return;
      }
      super.arrive(f);
      this.checkBuildStep();
      if (this.id === 154) this.checkStage154Events();
    }

    checkBuildStep() {
      if (!this.S.buildBar) return;
      const k = clamp(this.done() / this.S.need);
      const target = k >= 1 ? 3 : k >= 2 / 3 ? 2 : k >= 1 / 3 ? 1 : 0;
      while (this.buildStage < target) {
        this.buildStage++;
        this.slotPop[this.buildStage - 1] = 0.3;
        H.sfx.play('chime');
      }
      const map = [0, 0.4, 0.7, 1.0];
      this.revealTarget = map[this.buildStage] || 0;
    }

    checkStage154Events() {
      if (!this.S.pair) return;
      const matGot = this.received.material || 0;
      const medGot = this.received.medical || 0;
      if (!this.roofDone && matGot >= this.S.pair.material) {
        this.roofDone = true;
        this.roofFadeT = 0;
        H.sfx.play('chime');
      }
      const medK = medGot / this.S.pair.medical;
      if (!this.neighborState[0].saved && medK >= 0.5) {
        this.neighborState[0].saved = true;
        this.neighborState[0].walkT = 0;
        H.sfx.play('chime');
      }
      if (!this.neighborState[1].saved && medK >= 1.0) {
        this.neighborState[1].saved = true;
        this.neighborState[1].walkT = 0;
        H.sfx.play('chime');
      }
      if (!this.halfRadioDone && this.progressK() >= 0.5 && !this.goalDone()) {
        this.halfRadioDone = true;
        this.halfRadioIdx = 0;
        this.halfRadioT = 0;
        H.sfx.play('radio');
      }
    }

    // 154판 50%는 무전 창(7-3)으로 처리하므로 기본 말풍선 생략
    checkHalfBubble() {
      if (this.id === 154) return;
      if (super.checkHalfBubble) super.checkHalfBubble();
    }

    releaseTentacles(rows, count) {
      if (count <= 0) return;
      const sorted = rows.slice().sort((a, b) => a - b); // 가장 위 줄부터
      let rem = count;
      const startRow = sorted[0];
      const { pick } = H.util;
      for (let r = startRow; r < this.bd.R && rem > 0; r++) {
        const leg = this.legs[r];
        if (!leg) continue;
        while (leg.from < this.bd.C && rem > 0) {
          const c = leg.from;
          const k = this.bd.grid[r][c];
          k.tentacle = false;
          k.wet = false;
          // 5-2: 풀린 칸은 위에서 떨어뜨리지 않고 그 자리에 새 블록 생성 (0.2초 커지며 나타남, 이번 차례 연쇄 제외)
          const b = this.bd.newBlock(pick(this.st.colors), r, c);
          b.s = 0.01;
          this.bd.tw.to(b, { s: 1 }, 0.2, { ease: 'outBack' });
          k.b = b;
          this.releaseFx.push({ r, c, t: 0, dur: 0.35 });
          leg.from++;
          rem--;
        }
        if (leg.from >= this.bd.C) {
          delete this.legs[r];
          this.retreatAnims.push({ row: r, t: 0, dur: 0.3 });
          H.sfx.play('chime');
        }
      }
      if (this.id === 153 && this.activeLegCount() === 0 && this.sink153T < 0) {
        this.sink153T = 0;
      }
    }

    onMoveDone() {
      this.startedMove = true;
      const legCfg = this.S.leg;

      // 1) 풀기 먼저 (5-2, 수정 36: 직접 맞춘 묶음만 풀기 — 연쇄·특수 블록 효과 제외)
      if (legCfg && this.turnReleases.length > 0) {
        for (const rel of this.turnReleases) {
          this.releaseTentacles(rel.rows, rel.count);
        }
      }
      this.turnMatched.clear();
      this.turnReleases = [];
      this.turnSpecialClears = [];

      // 2) 새 다리 들어오기 나중 (5-2)
      if (!legCfg || !legCfg.every || this.critical || this.goalDone()) return;
      this.legLeft--;
      if (this.legLeft <= 0) {
        this.legLeft = legCfg.every;
        const nr = this.nextTargetRow();
        if (nr >= 0) {
          // 기존 줄 블록 오른쪽으로 끌려가며 사라짐 (목표 세지 않음, 특수 블록 터지지 않음)
          for (let c = 0; c < this.bd.C; c++) {
            const k = this.bd.grid[nr][c];
            if (k.b) {
              this.dragOutAnims.push({ r: nr, c, color: k.b.color, sp: k.b.sp || null, t: 0, dur: 0.3 });
            }
            k.b = null;
            k.tentacle = true;
            k.wet = true;
          }
          this.legs[nr] = { row: nr, from: 0 };
          this.enterAnims.push({ row: nr, t: 0, dur: 0.4 });
          this.sceneBendT = 0.4;
          H.sfx.play('thud');

          const cnt = this.activeLegCount();
          if (cnt >= LEG_FAIL) {
            this.critical = true;
            this.failDelay = 0.4;
            this.bd.enabled = false;
          } else if (cnt === LEG_FAIL - 1 && !this.warnedOcto) {
            this.warnedOcto = true;
            const w = T.warnOcto[this.id];
            if (w) this.say2(w, 2.2, false);
          }
        }
      }
    }

    onTap(x, y) {
      // 154판 50% 무전 창 누르면 다음 줄/닫기
      if (this.halfRadioIdx >= 0) {
        this.halfRadioIdx++;
        this.halfRadioT = 0;
        if (this.halfRadioIdx >= T.halfRadio154.length) {
          this.halfRadioIdx = -1;
        }
        return true;
      }
      return super.onTap ? super.onTap(x, y) : false;
    }

    update(dt, active) {
      super.update(dt, active);
      if (this.failDelay > 0) this.failDelay = Math.max(0, this.failDelay - dt);
      if (this.daonBobT > 0) this.daonBobT = Math.max(0, this.daonBobT - dt);
      if (this.neoulMeasureT > 0) this.neoulMeasureT = Math.max(0, this.neoulMeasureT - dt);
      if (this.sceneBendT > 0) this.sceneBendT = Math.max(0, this.sceneBendT - dt);
      if (this.sink153T >= 0 && this.sink153T < 0.85) this.sink153T = Math.min(0.85, this.sink153T + dt);
      if (this.roofDone && this.roofFadeT < 0.6) this.roofFadeT = Math.min(0.6, this.roofFadeT + dt);
      if (this.revealCur < this.revealTarget) {
        this.revealCur = Math.min(this.revealTarget, this.revealCur + dt / 0.5);
      }
      for (let i = 0; i < 3; i++) {
        if (this.slotPop[i] > 0) this.slotPop[i] = Math.max(0, this.slotPop[i] - dt);
      }
      for (const nb of this.neighborState) {
        if (nb.saved && nb.walkT < 0.85) nb.walkT = Math.min(0.85, nb.walkT + dt);
      }
      if (this.halfRadioIdx >= 0) {
        this.halfRadioT += dt;
        if (this.halfRadioT >= 3.2) {
          this.halfRadioIdx++;
          this.halfRadioT = 0;
          if (this.halfRadioIdx >= T.halfRadio154.length) this.halfRadioIdx = -1;
        }
      }
      this.enterAnims = this.enterAnims.filter((a) => (a.t += dt) < a.dur);
      this.retreatAnims = this.retreatAnims.filter((a) => (a.t += dt) < a.dur);
      this.dragOutAnims = this.dragOutAnims.filter((a) => (a.t += dt) < a.dur);
      this.releaseFx = this.releaseFx.filter((a) => (a.t += dt) < a.dur);
    }

    flyTarget(d) {
      if (this.id === 149) return { x: 165, y: 188 };
      if (this.id === 150) return d?.color === 'parts' ? { x: 256, y: 174 } : { x: 165, y: 176 };
      if (this.id === 151 || this.id === 152 || this.id === 153) return { x: 196, y: 204 };
      if (this.id === 154) return d?.color === 'medical' ? { x: 108, y: 192 } : { x: 165, y: 170 };
      return { x: 178, y: 176 };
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

      this.drawPropsAndActors(c);
      c.restore();

      if (this.zoom.k > 0) return;
      c.fillStyle = '#c9963a'; c.fillRect(0, 240, 360, 3);
      if (!this.boardOff) this.status(c);
    }

    drawPropsAndActors(c) {
      const id = this.id;
      const fig = (key, x, foot, h, flip = false, a = 1) => {
        const im = H.img(key); if (!im) return;
        const w = h * im.width / im.height;
        c.save(); c.translate(x, foot); c.globalAlpha *= a; if (flip) c.scale(-1, 1);
        c.drawImage(im, -w / 2, -h, w, h); c.restore();
      };

      // 집터 판(149, 150, 154, 155) 집 그림
      if (id === 149) {
        drawHouseReveal(c, 'house51_foundation', 165, 214, 86, this.revealCur);
        fig('materials51_full', 286, 214, 26);
        const bob = this.daonBobT > 0 ? Math.sin(this.daonBobT * Math.PI * 6) * 2 : 0;
        fig('daon51_foundation', 96, 216 + bob, 62);
      } else if (id === 150) {
        if (this.revealCur < 0.999) fig('house51_foundation', 165, 214, 86);
        drawHouseReveal(c, 'house51_walls', 165, 214, 86, this.revealCur);
        fig('daon51_wall_raise', 96, 216, 74);
        if (this.neoulMeasureT > 0) fig('neoul51_measure', 262, 216, 60);
        else fig('neoul51_window', 262, 216, 78);
      } else if (id === 151 || id === 152 || id === 153) {
        // 물가 공사장: 자재 더미(151·152) + 큰 다리 + 인물
        if (id === 151 || id === 152) {
          const matKey = this.activeLegCount() >= 3 ? 'materials51_half' : 'materials51_full';
          fig(matKey, 196, 224, 26);
        }
        const tug = Math.sin((this.t / 1.5) * Math.PI * 2) * 2;
        const bend = this.sceneBendT > 0 ? Math.sin((this.sceneBendT / 0.4) * Math.PI) * 4 : 0;
        if (id === 152) {
          fig('tentacle51_rise', 252 + bend * 0.5, 210 + bend * 0.5, 60);
        }
        if (id === 153 && this.sink153T >= 0) {
          const sinkK = clamp(this.sink153T / 0.8);
          if (sinkK < 1) {
            c.save();
            c.beginPath(); c.rect(0, 0, 360, 224); c.clip();
            fig('tentacle51_grab_lumber', 300, 214 + sinkK * 80, 74, false, 1 - sinkK * 0.6);
            c.restore();
          }
        } else {
          fig('tentacle51_grab_lumber', 300 + tug + bend, 214 + bend, 74);
        }
        if (id === 151) {
          fig('daon51_rope_pull', 120, 228, 72);
        } else if (id === 152) {
          fig('sol51_radio_alert', 60, 228, 64);
          fig('daon51_rope_pull', 130, 228, 72);
        } else if (id === 153) {
          if (this.sink153T >= 0) fig('daon51_sky_listen', 120, 228, 78);
          else fig('daon51_rope_pull', 120, 228, 72);
        }
      } else if (id === 154) {
        // 154판: 집(벽→지붕) + 이웃 2명 + 솔 + 다온 + 오른쪽 언덕 끝 문어 다리
        if (!this.roofDone) {
          fig('house51_walls', 165, 214, 86);
        } else {
          const fk = clamp(this.roofFadeT / 0.6);
          if (fk < 1) fig('house51_walls', 165, 214, 86, false, 1 - fk);
          fig('house51_finished', 165, 214, 86, false, fk);
        }
        const medK = this.S.pair ? clamp((this.received.medical || 0) / this.S.pair.medical) : 0;
        const nbDraw = [
          { key: 'site_5_stand', h: 36, label: T.neighbor1, p: clamp(medK * 2), idx: 0, bx: 118 },
          { key: 'kinder_walk_1', h: 24, label: T.neighbor2, p: clamp((medK - 0.5) * 2), idx: 1, bx: 78 },
        ];
        for (const n of nbDraw) {
          const st = this.neighborState[n.idx];
          if (st.saved && st.walkT >= 0.8) continue;
          const wk = st.saved ? clamp(st.walkT / 0.8) : 0;
          const nx = st.x - wk * 96;
          const alpha = 1 - wk;
          fig(n.key, nx, 216, n.h, true, alpha);
          if (!st.saved) {
            const by = 148;
            D.text(c, n.label, n.bx, by - 5, [9, 800], '#fff3cf', 'center');
            bar(c, n.bx - 16, by, 32, 5, n.p, '#78dc8c');
          }
        }
        fig('sol51_lead_left', 136, 216, 62);
        fig('daon51_protect', 252, 216, 70);
        const bend = this.sceneBendT > 0 ? Math.sin((this.sceneBendT / 0.4) * Math.PI) * 4 : 0;
        fig('tentacle51_rise', 330 + bend, 206 + bend, 80);

        // 154판 흐린 보랏빛 오버레이 (3장: 장면만, 판은 그대로)
        c.save();
        c.fillStyle = 'rgba(90,60,140,0.27)';
        c.fillRect(0, 0, 360, 240);
        c.restore();
      } else if (id === 155) {
        fig('house51_finished', 178, 216, 96);
        fig('daon51_nameplate_hang', 104, 216, 66);
        fig('bomi51_lantern', 262, 216, 40);
      }
    }

    status(c) {
      // 장면 게이지 (149·150: "집" 3칸 / 151~154: "문어 다리" 7칸)
      if (this.S.buildBar === 'house') {
        panel(c, 214, 206, 140, 24);
        D.text(c, T.gaugeHouse, 224, 218, [11, 800], '#fff3cf', 'left');
        for (let i = 0; i < 3; i++) {
          const sx = 256 + i * 31, sy = 211, sw = 26, sh = 14;
          const pop = this.slotPop[i] > 0 ? 1 + Math.sin((this.slotPop[i] / 0.3) * Math.PI) * 0.16 : 1;
          c.save();
          c.translate(sx + sw / 2, sy + sh / 2);
          c.scale(pop, pop);
          D.rr(c, -sw / 2, -sh / 2, sw, sh, 4);
          c.fillStyle = i < this.buildStage ? '#ffd25a' : 'rgba(255,255,255,0.12)';
          c.fill();
          c.strokeStyle = i < this.buildStage ? '#fff2b2' : 'rgba(255,240,200,0.45)';
          c.lineWidth = 1.4;
          c.stroke();
          c.restore();
        }
      } else if (this.S.leg) {
        const cnt = this.activeLegCount();
        const warnAt = LEG_FAIL - 1;
        panel(c, 214, 206, 140, 24);
        if (cnt >= warnAt) {
          c.save();
          D.rr(c, 214, 206, 140, 24, 7);
          c.strokeStyle = '#ff5442';
          c.lineWidth = 2;
          c.stroke();
          c.restore();
        }
        D.text(c, T.gaugeOcto, 222, 218, [10, 800], cnt >= warnAt ? '#ff9c90' : '#b8fff0', 'left');
        for (let i = 0; i < LEG_FAIL; i++) {
          const sx = 272 + i * 16, sy = 212, sw = 12, sh = 12;
          D.rr(c, sx, sy, sw, sh, 2.5);
          c.fillStyle = i < cnt ? (cnt >= warnAt ? '#ff6452' : '#3cc8a0') : 'rgba(255,255,255,0.12)';
          c.fill();
          c.strokeStyle = i < cnt ? (cnt >= warnAt ? '#ffd0c8' : '#b8fff0') : 'rgba(255,240,200,0.35)';
          c.lineWidth = 1;
          c.stroke();
        }
      }
    }

    drawTop(c) {
      if (super.drawTop) super.drawTop(c);
      c.save(); if (this.boardOff) c.translate(this.boardOff.x, this.boardOff.y); // 수정 52: 판이 밀려날 때 판 위 표시도 함께
      const b = H.layout.board, cs = b.cell;
      const px = (col) => b.x + col * cs;
      const py = (row) => b.y + row * cs;
      const legCfg = this.S.leg;

      // 1) 끌려가는 블록 연출 (0.3초 오른쪽으로 미끄러지며 사라짐)
      for (const a of this.dragOutAnims) {
        const k = clamp(a.t / a.dur);
        const im = H.img(a.sp === 'steam_v' ? 'special_steam_h' : a.sp ? 'special_' + a.sp : 'block_' + a.color); // 세로 증기 = 가로 그림을 세움 (수정 51)
        if (!im) continue;
        const x = px(a.c) + k * cs * 1.4;
        const y = py(a.r);
        c.save();
        c.globalAlpha = 1 - k;
        c.translate(x + cs / 2, y + cs / 2); if (a.sp === 'steam_v') c.rotate(Math.PI / 2);
        H.drawFit(c, im, 0, 0, cs * 0.86, cs * 0.86);
        c.restore();
      }

      // 2) 판 위 문어 다리 칸 그리기 (5-1: 어두운 청록 바탕 #123432 + 투명 잘라낸 78% 높이 연결 그림)
      if (legCfg) {
        const stitched = !!legCfg.stitched;
        const kBase = stitched ? 'tentacle51_stitched_base' : 'tentacle51_base';
        const kMid = stitched ? 'tentacle51_stitched_middle' : 'tentacle51_middle';
        const kTip = stitched ? 'tentacle51_stitched_tip' : 'tentacle51_tip';

        for (const rStr of Object.keys(this.legs)) {
          const leg = this.legs[rStr];
          const r = leg.row;
          const enter = this.enterAnims.find((a) => a.row === r);
          const enterK = enter ? clamp(enter.t / enter.dur) : 1;
          const rowY = py(r);
          const rowLeft = px(leg.from);
          const rowRight = px(this.bd.C);
          const totalW = rowRight - rowLeft;

          c.save();
          if (enterK < 1) {
            // 오른쪽에서 왼쪽으로 뻗어 들어오는 클립
            const curW = totalW * enterK;
            c.beginPath();
            c.rect(rowRight - curW, rowY, curW, cs);
            c.clip();
          }
          for (let col = leg.from; col < this.bd.C; col++) {
            const x = px(col), y = rowY;
            c.fillStyle = '#123432';
            c.fillRect(x, y, cs, cs);
            // 5-1: 한 칸뿐이면 끝 칸, 여러 칸이면 왼쪽 끝=tip, 오른쪽 끝(7열)=base, 가운데=middle
            const picKey = (leg.from === this.bd.C - 1) ? kTip
              : (col === leg.from ? kTip : (col === this.bd.C - 1 ? kBase : kMid));
            const im = H.img(picKey);
            if (im) {
              const tb = getTrimBounds(picKey, im);
              const dh = cs * 0.78;
              const dy = y + (cs - dh) / 2;
              if (tb) c.drawImage(im, tb.sx, tb.sy, tb.sw, tb.sh, x, dy, cs, dh);
              else c.drawImage(im, x, dy, cs, dh);
            }
          }
          c.restore();
        }

        // 물러나는 뿌리 칸 연출 (0.3초 오른쪽으로 빠져나감)
        for (const a of this.retreatAnims) {
          const k = clamp(a.t / a.dur);
          const x = px(this.bd.C - 1) + k * cs * 1.1;
          const y = py(a.row);
          const im = H.img(kBase);
          if (im) {
            const tb = getTrimBounds(kBase, im);
            const dh = cs * 0.78;
            c.save();
            c.globalAlpha = 1 - k;
            if (tb) c.drawImage(im, tb.sx, tb.sy, tb.sw, tb.sh, x, y + (cs - dh) / 2, cs, dh);
            else c.drawImage(im, x, y + (cs - dh) / 2, cs, dh);
            c.restore();
          }
        }

        // 풀린 칸 반짝임
        for (const fx of this.releaseFx) {
          const k = clamp(fx.t / fx.dur);
          const cx = px(fx.c) + cs / 2, cy = py(fx.r) + cs / 2;
          c.save();
          c.strokeStyle = `rgba(140,255,220,${1 - k})`;
          c.lineWidth = 2.5;
          c.beginPath();
          c.arc(cx, cy, cs * (0.28 + 0.35 * k), 0, Math.PI * 2);
          c.stroke();
          c.restore();
        }

        // 3) 다음 다리 예고: 점선(#8CFFDC) + 옅은 청록 칠(15%) + "▲ N차례" (첫 이동 뒤부터)
        if (this.startedMove && legCfg.every > 0 && !this.critical && !this.goalDone()) {
          const nr = this.nextTargetRow();
          if (nr >= 0) {
            const x0 = px(0), y0 = py(nr), w = cs * this.bd.C;
            c.save();
            c.fillStyle = 'rgba(140,255,220,0.15)';
            c.fillRect(x0, y0, w, cs);
            c.strokeStyle = '#8cffdc';
            c.lineWidth = 2;
            c.setLineDash([6, 4]);
            c.beginPath();
            c.moveTo(x0, y0 + 1);
            c.lineTo(x0 + w, y0 + 1);
            c.stroke();
            c.restore();

            // 이름표 "▲ N차례" (1차례 남으면 흰색 깜빡임, 맨 윗줄 nr===0이면 판 테두리 안쪽 오른쪽 위에)
            const blink = this.legLeft === 1 && Math.floor(this.t * 6) % 2 === 0;
            const bw = 64, bh = 18, bx = x0 + w - bw - 3, by = nr === 0 ? y0 + 3 : y0 - bh - 2;
            c.save();
            D.rr(c, bx, by, bw, bh, 5);
            c.fillStyle = blink ? '#ffffff' : 'rgba(12,32,36,0.92)';
            c.fill();
            c.strokeStyle = '#8cffdc';
            c.lineWidth = 1.4;
            c.stroke();
            D.text(c, `▲ ${this.legLeft}차례`, bx + bw / 2, by + bh / 2 + 0.5, [11, 900], blink ? '#0e1e24' : '#d6fff4', 'center');
            c.restore();
          }
        }
      }
      c.restore();

      // 4) 154판 50% 무전 창 (7-3)
      if (this.halfRadioIdx >= 0 && T.halfRadio154[this.halfRadioIdx]) {
        const line = T.halfRadio154[this.halfRadioIdx];
        const [who, expr, text] = line;
        const isTower = who === '관제탑';
        drawRadioBox(c, who, text, (ctx, cx, cy, d) => {
          if (isTower) drawTowerIcon(ctx, cx, cy, d);
          else if (H.p2) H.p2.drawFace(ctx, 'daon', expr || 3, cx, cy, d, false);
        }, 288);
      }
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
  }

  H.p5ch1Art = { drawTowerIcon, drawUnknownIcon, drawRadioBox, getTrimBounds, drawHouseReveal };
  H.modes.p5ch1 = Part5Ch1;
})();
