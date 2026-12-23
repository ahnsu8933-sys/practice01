// 3부 5장 · 공장을 멈추러 (스테이지 126~132). [원작]·[원작 수정] 외 화면 문구는 임시.
(function () {
  const H = window.HG, T = H.text.p3ch5, D = H.ui.draw, base = H.modes.p2.prototype;
  const { softCrop, bar, panel, frame, clamp, mix } = H.p3ch1Art;
  const { drawArchiveScreen } = H.p3ch3Art;
  const { pick } = H.util;

  // 태풍의 눈(3,3) 기준 거리 dist 고리의 시계 방향 칸 목록
  function ringCells(dist) {
    const out = [];
    const r0 = 3 - dist, r1 = 3 + dist, c0 = 3 - dist, c1 = 3 + dist;
    for (let c = c0; c <= c1; c++) out.push([r0, c]);
    for (let r = r0 + 1; r <= r1; r++) out.push([r, c1]);
    for (let c = c1 - 1; c >= c0; c--) out.push([r1, c]);
    for (let r = r1 - 1; r >= r0 + 1; r--) out.push([r, c0]);
    return out;
  }

  // 하늘의 그림자 폭풍눈 (3-1, news_shadow_stormeye [600, 190, 1660, 650]에서 잘라 씀)
  function drawShadowStormeye(c, t, opts = {}) {
    const cv = softCrop('news_shadow_stormeye', [600, 190, 1060, 460], 6);
    if (!cv) return { x: 260, y: 74 };
    const w = opts.w || 150, h = w * cv.height / cv.width;
    const period = opts.period || 4;
    const amp = opts.amp ?? 6;
    const sway = opts.noSway ? 0 : Math.sin(t * Math.PI * 2 / period) * amp;
    const x = (opts.x ?? 206) + sway;
    const y = (opts.y ?? 40) + (opts.noSway ? 0 : Math.sin(t * 1.1) * 1.5);
    c.save();
    if (opts.clipH) {
      c.beginPath(); c.rect(0, 0, 360, opts.clipH); c.clip();
    }
    if (opts.alpha != null) c.globalAlpha *= clamp(opts.alpha);
    c.drawImage(cv, x, y, w, h);
    if (opts.blink > 0) {
      const a = (0.35 + 0.55 * Math.abs(Math.sin(t * 9))) * clamp(opts.blink);
      c.fillStyle = `rgba(255,62,50,${a})`;
      c.beginPath();
      c.arc(x + w * 0.5, y + h * 0.52, w * 0.085, 0, Math.PI * 2);
      c.fill();
    }
    c.restore();
    return { x: x + w * 0.5, y: y + h * 0.72 };
  }

  // 3-2. 비스듬한 빗줄기 (코드)
  function drawRain(c, t, opts = {}) {
    const alpha = opts.alpha ?? 0.45;
    if (alpha <= 0.01) return;
    const outdoor = !!opts.outdoor;
    const count = outdoor ? 44 : 20;
    c.save();
    c.strokeStyle = `rgba(220,236,255,${alpha})`;
    c.lineWidth = outdoor ? 1.4 : 0.9;
    for (let i = 0; i < count; i++) {
      const seed = (i * 73.13) % 1;
      const sx = outdoor ? ((seed * 420 + (t * 210 + i * 29)) % 420) - 20
        : (i < 12 ? (75 + ((seed * 210 + t * 90 + i * 19) % 210)) : (4 + ((seed * 55 + t * 70 + i * 13) % 55)));
      const sy = outdoor ? ((i * 37 + t * 380) % 250) - 10
        : (i < 12 ? ((i * 23 + t * 220) % 92) : (60 + ((i * 19 + t * 210) % 170)));
      const len = outdoor ? 18 : 11;
      c.beginPath();
      c.moveTo(sx, sy);
      c.lineTo(sx - len * 0.45, sy + len);
      c.stroke();
    }
    c.restore();
  }

  // 129·130판 기록실 화면 (수정 31: 3부 3장 설계도 대신 기억 장치 복구 화면, 영어 없음)
  function drawRecoveryScreen(c, opts = {}) {
    const x = opts.x ?? 137, y = opts.y ?? 66, w = opts.w ?? 120, h = opts.h ?? 66;
    const mode = opts.mode || 'recovering';
    const prog = clamp(opts.prog || 0);
    const nk = clamp(opts.noiseK || 0);
    const t = opts.t || 0;
    c.save();
    D.rr(c, x, y, w, h, 4);
    c.fillStyle = '#092418';
    c.fill();
    c.clip();

    // 미세 주사선
    c.fillStyle = 'rgba(90,255,155,0.06)';
    for (let sy = y; sy < y + h; sy += 3) c.fillRect(x, sy, w, 1);

    if (mode === 'recovering') {
      // 129판: 맨 위 "기억 장치 복구 중" + 가로 진행 막대 + 흐린 점선 줄 4개
      D.text(c, T.screenRecovering, x + w / 2, y + 10, [8, 800], '#7dffb2', 'center');
      const bx = x + 10, by = y + 19, bw = w - 20, bh = 7;
      D.rr(c, bx, by, bw, bh, 3);
      c.fillStyle = '#0c1a14'; c.fill();
      if (prog > 0) {
        D.rr(c, bx, by, Math.max(4, bw * prog), bh, 3);
        c.fillStyle = '#6cf0a8'; c.fill();
      }
      D.rr(c, bx, by, bw, bh, 3);
      c.strokeStyle = 'rgba(125,255,178,0.65)'; c.lineWidth = 1; c.stroke();

      c.strokeStyle = 'rgba(110,220,160,0.38)';
      c.lineWidth = 1.4;
      c.setLineDash([4, 3]);
      for (let i = 0; i < 4; i++) {
        const ly = y + 34 + i * 8;
        c.beginPath(); c.moveTo(x + 10, ly); c.lineTo(x + w - 10, ly); c.stroke();
      }
      c.setLineDash([]);

      // 잡음 지직거림 선
      const lines = Math.round(nk * 10);
      c.fillStyle = `rgba(180,255,210,${0.22 + nk * 0.45})`;
      for (let i = 0; i < lines; i++) {
        const ly = y + ((Math.sin(t * 23 + i * 7.1) * 0.5 + 0.5) * h);
        c.fillRect(x, ly, w, 1.4);
      }
    } else {
      // 130판: 맨 위 "복구 완료" + 흐린 점선 줄 5개 (최종 로그 5줄 자리)
      D.text(c, T.screenRecovered, x + w / 2, y + 11, [8.5, 900], '#98ffc4', 'center');
      c.strokeStyle = 'rgba(125,255,178,0.48)';
      c.lineWidth = 1.5;
      c.setLineDash([5, 3]);
      for (let i = 0; i < 5; i++) {
        const ly = y + 23 + i * 8.5;
        c.beginPath(); c.moveTo(x + 10, ly); c.lineTo(x + w - 10, ly); c.stroke();
      }
      c.setLineDash([]);
    }
    c.restore();
  }

  // 3부 5장 공용 무전 창 (폭풍눈 / 강마루 / 관제탑)
  function radioP3C5(c, who, line, x, y, w, h, t = 0) {
    const isTower = who === '관제탑';
    const isMaru = who === '강마루';
    const col = isTower ? '#c9963a' : '#FFCD5A';
    panel(c, x, y, w, h, col);
    const big = h > 60;
    const iconBox = h - 10;
    const ix = x + 6 + iconBox / 2, iy = y + h / 2;

    if (isTower) {
      // 관제탑 아이콘 (코드)
      c.save();
      c.translate(ix, iy);
      c.strokeStyle = '#d4a34a'; c.fillStyle = '#252c44'; c.lineWidth = 1.6;
      c.beginPath();
      c.moveTo(-10, 14); c.lineTo(-6, -4); c.lineTo(6, -4); c.lineTo(10, 14); c.closePath();
      c.fill(); c.stroke();
      D.rr(c, -13, -12, 26, 9, 2); c.fillStyle = '#334268'; c.fill(); c.stroke();
      c.beginPath(); c.moveTo(0, -12); c.lineTo(0, -21); c.stroke();
      c.fillStyle = '#7dffb2';
      c.beginPath(); c.arc(0, -22, 2.2, 0, Math.PI * 2); c.fill();
      c.restore();
    } else if (isMaru) {
      const im = H.img('pilot_maru_bust');
      if (im) H.drawFit(c, im, ix, iy, iconBox, iconBox);
    } else {
      // 폭풍눈 (원본, 왼쪽 크림색 삼각형 오려 씀, 정함: [100, 210, 500, 380])
      const cv = softCrop('news_shadow_stormeye', [100, 210, 500, 380], 4);
      if (cv) H.drawFit(c, cv, ix, iy, iconBox, iconBox);
    }

    const tx = x + iconBox + 14;
    D.text(c, who, tx, y + (big ? 17 : 14), [big ? 13 : 11, 900], col, 'left');
    c.save();
    c.font = `800 ${big ? 12.5 : 11}px ` + H.ui.font;
    const lines = H.p2.wrap(c, line, w - (tx - x) - 10);
    lines.forEach((s, i) => D.text(c, s, tx, y + (big ? 38 : 30) + i * (big ? 17 : 14), [big ? 12.5 : 11, 800], '#fff6d8', 'left'));
    c.restore();
  }

  class Part3Ch5 extends H.modes.PuzzleChapter {
    static boardAt() { return { x: 15, y: 284, cell: 46, rows: 7, cols: 7 }; }
    static prepare(st) {
      Object.assign(st.tools, { x: [247, 291, 335], y: 258, d: 32, teach: null, start: { wrench: 0, pump: 0, shuffle: 0 } });
      if (H.cutinCfg?.toolFace) H.cutinCfg.toolFace[st.id] = st.who + '2_face_1';
    }

    get scene() { return { x: 0, y: 0, w: 360, h: 240 }; }
    get lift() {
      return ({ 126: 64, 127: 64, 128: 64, 129: 36, 130: 36, 131: 64, 132: 64 })[this.id] ?? 64;
    }
    get footY() {
      return ({ 126: 228, 127: 228, 128: 228, 129: 226, 130: 226, 131: 228, 132: 228 })[this.id] ?? 228;
    }

    setupScene() {
      this.id = this.st.id;
      this.hero = { x: 180, foot: this.footY, h: 70, img: '', q: 0 };
      this.crowds = [];
      this.bubbleY = 104;
      this.critical = false;
      this.turnCleared = [];
      this.fxList = [];
      this.shakeT = 0;

      // 126~128: 태풍 회전 & 문 버팀
      const ty = this.S.typhoon;
      this.door = ty ? ty.doorStart : 100;
      this.rotIndex = 0;
      this.previewRing = null; // { dist, dir } — 첫 이동 전에는 꺼짐
      this.previewCount = 0;
      this.previewTextT = 0;
      this.vortexAnim = null;  // { t, dur }
      this.windAnim = null;    // { t, dur }
      this.doorBeams = [];     // 자재 → 문 날아가는 선
      this.warnedDoor = false;
      this.introTipDone = false;
      this.hammerT = 0;
      this.sandbagT = 0;
      this.steadyWingT = 0;
      this.shieldChildT = 0;
      this.solShieldT = 0;
      this.rotating = false;
      this.eyeAngle = 0;

      // 126~128 가운데 (3,3) = 태풍의 눈 (막힌 구멍 칸)
      if (ty) {
        const center = this.bd.grid[3][3];
        center.wet = true;
        center.eye = true;
        center.b = null;
        // 시작 판에 즉시 매치가 남아 있지 않도록 정리
        for (let tries = 0; tries < 20 && this.bd.findGroups().length; tries++) {
          for (let r = 0; r < this.bd.R; r++) {
            for (let c = 0; c < this.bd.C; c++) {
              const k = this.bd.grid[r][c];
              if (k.b && !k.eye) k.b.color = pick(this.st.colors);
            }
          }
        }
      }

      // 128판 구조 2명 + 50% 강마루 무전(8-2)
      this.rescued = 0;
      this.rescues = this.id === 128 ? [
        { who: 'sol', x: 96, toX: 294, state: 'wait', walkK: 0, h: 62 },
        { who: 'kinder', x: 60, toX: 264, state: 'wait', walkK: 0, h: 42 },
      ] : [];
      this.maru128Done = false;
      this.maru128Active = false;
      this.winWalkWait = 0;

      // 129판 잡음 칸 (3부 3장 규칙)
      this.noisePreview = null;
      this.noiseCount = 0;
      this.warnedNoise = false;
      if (this.S.noise) {
        this.placeInitialNoise(this.S.noise.start);
      }

      // 127판 다친 정비사 끝 상태
      this.mechThumbs = false;
    }

    placeInitialNoise(count) {
      const cands = [];
      for (let r = 1; r <= 5; r++) {
        for (let c = 1; c <= 5; c++) cands.push([r, c]);
      }
      for (let i = 0; i < count && cands.length; i++) {
        const idx = Math.floor(Math.random() * cands.length);
        const [r, c] = cands.splice(idx, 1)[0];
        const k = this.bd.grid[r][c];
        k.static = 1; k.staticAge = 0; k.wet = true;
      }
      this.recountNoise();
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

    nextRingSpec() {
      const ty = this.S.typhoon;
      if (!ty) return null;
      const i = this.rotIndex % ty.rings.length;
      return { dist: ty.rings[i], dir: ty.dirs[i], isInnerRed: this.id === 128 && ty.rings[i] === 1 };
    }

    hintPref(cells, colors) {
      // 문 버팀 40 이하이면 자재 블록 최우선 (자동 풀이 및 힌트)
      if (this.S.typhoon && this.door <= 40 && colors.includes('material')) return true;
      if (this.S.noise && this.noiseCount >= 10) {
        const adj = cells.some(([r, c]) =>
          [[r - 1, c], [r + 1, c], [r, c - 1], [r, c + 1]].some(([rr, cc]) => (this.bd.cell(rr, cc)?.static || 0) > 0)
        );
        if (adj) return true;
      }
      if (this.S.pair) {
        return colors.some((col) => this.S.pair[col] && (this.received[col] || 0) < this.S.pair[col]);
      }
      return !this.S.any && colors.includes(this.st.block);
    }

    onBoard(name, d) {
      if (name === 'clear') {
        this.turnCleared.push([d.r, d.c]);
        // 4-2: 자재 블록을 맞출 때마다 문 버팀 +1 (126~128, 목표 여부 무관)
        if (this.S.typhoon && d.color === 'material' && !this.critical) {
          const prev = this.door;
          this.door = Math.min(this.S.typhoon.doorMax, this.door + 1);
          if (this.door > prev) {
            const b = this.boardBox();
            this.doorBeams.push({
              x0: b.x + (d.c + 0.5) * b.cs, y0: b.y + (d.r + 0.5) * b.cs,
              x1: this.id === 126 ? 56 : 26, y1: 182, t: 0, dur: 0.3,
            });
            if (this.id === 126) this.sandbagT = 0.6;
          }
        }
        if (this.id === 126 && d.color === 'material') {
          this.hammerT = 0.6;
        }
      }
      super.onBoard(name, d);
      if (name === 'moved') this.finishMove(this.used);
    }

    arrive(f) {
      super.arrive(f);
      // 128판 구조 2명 진행 체크 + 50% 강마루 무전
      if (this.id === 128) {
        const k = this.progressK();
        if (k >= 0.5 && this.rescues[0].state === 'wait') {
          this.rescues[0].state = 'walk';
          this.rescued = Math.max(this.rescued, 1);
        }
        if (k >= 1 && this.rescues[1].state === 'wait') {
          this.rescues[1].state = 'walk';
          this.rescued = 2;
        }
        if (k >= 0.5 && !this.maru128Done && !this.play.opt.retry) {
          this.maru128Done = true;
          this.maru128Active = true;
          this.frozen = true;
          H.sfx.play('radio');
        }
      }
    }

    goalProjectedDone() {
      if (this.S.pair) {
        return Object.entries(this.S.pair).every(([col, need]) => (this.received[col] || 0) + (this.pendBy?.[col] || 0) >= need);
      }
      return this.got + this.pend >= this.S.need;
    }

    isAdjCleared(r, c) {
      return this.turnCleared.some(([cr, cc]) => Math.abs(cr - r) + Math.abs(cc - c) <= 1);
    }

    finishMove(used) {
      const wonNow = this.goalDone() || this.goalProjectedDone();

      // 1) 태풍 회전 & 문 버팀 (126~128)
      if (this.S.typhoon && !wonNow && !this.critical) {
        const ty = this.S.typhoon;
        // 돌 차례인지 확인 (이긴 차례면 돌지 않음 — §10)
        if (used > 0 && used % ty.gap === 0) {
          const spec = this.nextRingSpec();
          this.previewRing = null;
          this.rotIndex++;
          this.queue(() => this.runTyphoonRotate(spec, ty));
        } else if ((used + 1) % ty.gap === 0) {
          // 한 차례 전 예고 켜기
          this.previewRing = this.nextRingSpec();
          this.previewCount++;
          if (this.previewCount <= 2) this.previewTextT = 0.8;
          H.sfx.play('tap');
        } else {
          this.previewRing = null;
        }
      }

      // 2) 129판 잡음 칸 (3부 3장 규칙 그대로)
      if (this.S.noise && !wonNow && !this.critical) {
        const N = this.S.noise;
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
        for (let r = 0; r < this.bd.R; r++) {
          for (let c = 0; c < this.bd.C; c++) {
            const k = this.bd.grid[r][c];
            if (k.static === 1) {
              k.staticAge = (k.staticAge || 0) + 1;
              if (k.staticAge >= N.thickenAfter) k.static = 2;
            }
          }
        }
        if (this.noisePreview) {
          const [pr, pc] = this.noisePreview;
          const pk = this.bd.cell(pr, pc);
          if (pk && !pk.static) {
            pk.static = 1; pk.staticAge = 0; pk.wet = true;
          }
          this.noisePreview = null;
        }
        this.recountNoise();
        if (N.max > 0 && this.noiseCount >= N.max) {
          this.critical = true;
        } else if (N.spreadGap > 0 && used > 0 && (used + 1) % N.spreadGap === 0) {
          const adj = [];
          for (let r = 0; r < this.bd.R; r++) {
            for (let c = 0; c < this.bd.C; c++) {
              const k = this.bd.grid[r][c];
              if (k.static || k.wet) continue;
              const near = [[r - 1, c], [r + 1, c], [r, c - 1], [r, c + 1]].some(([rr, cc]) => (this.bd.cell(rr, cc)?.static || 0) > 0);
              if (near) adj.push([r, c]);
            }
          }
          if (adj.length) this.noisePreview = pick(adj);
        }
      }

      this.turnCleared = [];
      this.checkStage();
    }

    async runTyphoonRotate(spec, ty) {
      if (this.goalDone() || this.critical) return;
      this.rotDone = (this.rotDone || 0) + 1;
      this.rotating = true;
      this.vortexAnim = { t: 0, dur: 0.4 };
      this.windAnim = { t: 0, dur: 0.4 };
      this.shakeT = 0.35;
      if (this.id === 127) this.steadyWingT = 0.8;
      if (this.id === 128) this.shieldChildT = 0.8;
      H.sfx.play('swish');

      // 문 버팀 감소
      this.door = Math.max(0, this.door - ty.dmg);
      if (this.id === 128 && this.door <= 30) this.solShieldT = 1.2;

      // 고리 블록 한 칸씩 이동 (0.35초)
      const coords = ringCells(spec.dist);
      const len = coords.length;
      const prevBlocks = coords.map(([r, c]) => this.bd.grid[r][c].b);
      const anims = [];
      for (let i = 0; i < len; i++) {
        const srcIdx = (i - spec.dir + len) % len;
        const [tr, tc] = coords[i];
        const b = prevBlocks[srcIdx];
        this.bd.grid[tr][tc].b = b;
        if (b) {
          anims.push(this.bd.tw.to(b, { x: tc, y: tr }, 0.35, { ease: 'inOutQuad' }));
        }
      }
      if (anims.length) await Promise.all(anims);

      // 돈 뒤 새로 맞춰진 줄이 있으면 보통 매치처럼 터뜨리고 연쇄 포함
      if (this.bd.findGroups().length && this.play && this.play.rules && this.play.rules.cascade) {
        await this.play.rules.cascade();
      }
      if (!this.bd.findMoves(1).length && !this.goalDone()) {
        await this.bd.shuffle();
      }

      // 다음 차례가 바로 예고 차례이면(예: gap=2 이하) 체크
      if ((this.used + 1) % ty.gap === 0 && !this.goalDone()) {
        this.previewRing = this.nextRingSpec();
      }

      if (this.door <= 30 && this.door > 0 && !this.warnedDoor) {
        this.warnedDoor = true;
        this.say2(this.id === 126 ? T.alert.doorLow126 : T.alert.doorLowHangar, 1.8, false);
      }
      if (this.door <= 0 && !this.goalDone()) {
        this.critical = true;
      }
      this.rotating = false;
      this.checkStage();
    }

    addFx(r, c, text, color) {
      const b = this.boardBox();
      this.fxList.push({ x: b.x + (c + 0.5) * b.cs, y: b.y + (r + 0.5) * b.cs, text, color, t: 0, dur: 0.75 });
    }

    goalDone() {
      if (this.S.pair) {
        return Object.entries(this.S.pair).every(([col, need]) => (this.received[col] || 0) >= need);
      }
      return this.got >= this.S.need;
    }

    stageResult() {
      if (this.goalDone()) {
        // 128판: 2명째 구조 걷기가 끝나야 승리 (§10)
        if (this.id === 128 && this.rescues[1] && this.rescues[1].walkK < 1) return null;
        return 'win';
      }
      if (this.critical || !this.movesLeft()) return 'fail';
      return null;
    }

    progressK() {
      if (this.S.pair) {
        const vals = Object.entries(this.S.pair).map(([col, need]) => Math.min(1, (this.received[col] || 0) / need));
        return vals.reduce((a, b) => a + b, 0) / vals.length;
      }
      return clamp(this.got / this.S.need);
    }

    missionDef() {
      const card = T.cards[this.id];
      const def = base.missionDef.call(this);
      def.card = () => ({ goal: card.goal, goalSub: '', fail: card.fail, failSub: card.failSub });
      def.labelAt = { x: 8, y: 246, w: 218, h: 25 };
      def.label = () => [(H.text.stageHelp?.[this.id]?.name) || card.goal, this.got + '/' + this.S.need];
      const d = this.goalBand(def);
      // 128판 목표 막대에 "2명" 표시 추가 (4-3)
      if (this.id === 128 && d.drawGoalBand) {
        const origBand = d.drawGoalBand;
        d.drawGoalBand = (ctx, R) => {
          const leftR = { x: R.x, y: R.y, w: R.w - 38, h: R.h };
          origBand(ctx, leftR);
          D.text(ctx, `${this.rescued}/2명`, R.x + R.w - 20, R.y + R.h / 2 + 0.5, [10.5, 900], '#ffe69a', 'center');
        };
      }
      return d;
    }

    boardBox() {
      const b = H.layout.board;
      return { x: b.x, y: b.y, cs: b.cell, w: b.cell * this.bd.C, h: b.cell * this.bd.R };
    }

    flyTarget(d) {
      if (this.id === 126) return { x: 56, y: 184 };
      if (this.id === 127) return d?.color === 'medical' ? { x: 278, y: 196 } : { x: 165, y: 198 };
      if (this.id === 128) return d?.color === 'material' ? { x: 38, y: 192 } : { x: 130, y: 196 };
      if (this.id === 129 || this.id === 130) return { x: 212, y: 158 };
      if (this.id === 131) return { x: 200, y: 200 };
      return { x: 165, y: 188 };
    }

    async onStart() {
      await super.onStart();
      if (!this.play.opt.retry && !this.introTipDone) {
        this.introTipDone = true;
        if (this.id === 126) this.say2(T.alert.intro126, 2.4, false);
        else if (this.id === 128) this.say2(T.alert.intro128, 2.4, false);
      }
    }

    async onWin() {
      if (this.id === 127) this.mechThumbs = true;
      await super.onWin();
    }

    pointer(type, x, y) {
      if (this.maru128Active) {
        if (type === 'up') {
          this.maru128Active = false;
          this.frozen = false;
          H.sfx.play('tap');
        }
        return true;
      }
      return super.pointer ? super.pointer(type, x, y) : false;
    }

    update(dt, active) {
      super.update(dt, active);
      this.eyeAngle += dt * (Math.PI * 2 / 3);
      if (this.shakeT > 0) this.shakeT = Math.max(0, this.shakeT - dt);
      if (this.previewTextT > 0) this.previewTextT = Math.max(0, this.previewTextT - dt);
      if (this.hammerT > 0) this.hammerT = Math.max(0, this.hammerT - dt);
      if (this.sandbagT > 0) this.sandbagT = Math.max(0, this.sandbagT - dt);
      if (this.steadyWingT > 0) this.steadyWingT = Math.max(0, this.steadyWingT - dt);
      if (this.shieldChildT > 0) this.shieldChildT = Math.max(0, this.shieldChildT - dt);
      if (this.solShieldT > 0) this.solShieldT = Math.max(0, this.solShieldT - dt);

      if (this.vortexAnim) {
        this.vortexAnim.t += dt;
        if (this.vortexAnim.t >= this.vortexAnim.dur) this.vortexAnim = null;
      }
      if (this.windAnim) {
        this.windAnim.t += dt;
        if (this.windAnim.t >= this.windAnim.dur) this.windAnim = null;
      }
      for (const db of this.doorBeams) db.t += dt;
      this.doorBeams = this.doorBeams.filter((db) => db.t < db.dur);
      for (const fx of this.fxList) fx.t += dt;
      this.fxList = this.fxList.filter((fx) => fx.t < fx.dur);

      // 128판 구조 걷기 (1.2초)
      if (this.id === 128 && !this.maru128Active) {
        for (const r of this.rescues) {
          if (r.state === 'walk') {
            if (r.who === 'sol' && this.solShieldT > 0) continue; // 바람 세면 제자리 감싸기
            r.walkK = Math.min(1, r.walkK + dt / 1.2);
            if (r.walkK >= 1) {
              r.state = 'safe';
              this.checkStage();
            }
          }
        }
      }
    }

    drawScene(c) {
      const s = this.scene;
      c.save();
      c.beginPath(); c.rect(s.x, s.y, s.w, s.h); c.clip();
      const sx = this.shakeT > 0 && H.settings.get('shake') ? Math.sin(this.t * 48) * 2 : 0;
      c.translate(sx, 0);

      // 배경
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
      const k = this.progressK();
      const foot = this.footY;

      // 126: 격납고 큰 문 · 문 보강 1~3 · 하늘 폭풍눈 · 빗줄기
      if (this.id === 126) {
        this._stormPt = drawShadowStormeye(c, this.t, {
          x: 206, y: 40, w: 150, alpha: 1, amp: 6, period: 4,
          blink: this.previewRing ? 1 : 0,
        });
        drawRain(c, this.t, { outdoor: true, alpha: 0.48 });

        // 큰 문 보강 3단계 (처음 없음 → 1/3 _1 → 2/3 _2 → 100% _3)
        const bStage = k >= 1 ? 3 : k >= 2 / 3 ? 2 : k >= 1 / 3 ? 1 : 0;
        if (bStage > 0) {
          H.scene.drawFig(c, 'door_brace_' + bStage, 50, 224, 92);
        }

        // 다온
        let dImg = 'daon35_place_beam', dh = 70;
        if (this.sandbagT > 0) { dImg = 'daon31_sandbag'; dh = 72; }
        else if (this.hammerT > 0) { dImg = frame(this.t, 0.3) === 1 ? 'daon32_hammer_up' : 'daon32_hammer_down'; dh = 72; }
        H.scene.drawFig(c, dImg, 118, foot, dh);
        this.drawWindEffects(c);
        return;
      }

      // 127: 격납고 안 · 기체 묶기 + 다친 정비사
      if (this.id === 127) {
        this._stormPt = drawShadowStormeye(c, this.t, {
          x: 150, y: 6, w: 90, alpha: 0.8, amp: 4, period: 4, clipH: 86,
          blink: this.previewRing ? 1 : 0,
        });
        drawRain(c, this.t, { outdoor: false, alpha: 0.32 });
        H.scene.drawFig(c, 'door_brace_3', 22, 226, 88);
        H.scene.drawFig(c, 'plane_sun_side', 170, 224, 52);

        const partsK = this.S.pair ? clamp((this.received.parts || 0) / this.S.pair.parts) : k;
        const medK = this.S.pair ? clamp((this.received.medical || 0) / this.S.pair.medical) : k;
        let nImg = partsK >= 2 / 3 ? 'neoul35_push_chock' : partsK >= 1 / 3 ? 'neoul35_hook_strap' : 'neoul35_pull_rope';
        if (this.steadyWingT > 0) nImg = 'neoul35_steady_wing';
        H.scene.drawFig(c, nImg, 120, foot, 62);

        const nuriImg = medK >= 0.5 ? 'nuri35_compress' : 'nuri35_bandage';
        H.scene.drawFig(c, nuriImg, 240, foot, 58);

        const mechKey = this.mechThumbs ? 'mechanic35_thumbs_up' : medK >= 0.5 ? 'mechanic35_rest' : 'mechanic35_hurt';
        const mim = H.img(mechKey);
        if (mim) {
          const mw = 60, mh = mw * mim.height / mim.width;
          c.drawImage(mim, 292 - mw / 2, 222 - mh, mw, mh);
        }
        this.drawWindEffects(c);
        return;
      }

      // 128: 격납고 안 · 문 지키며 아이들 옮기기 (3부 최고 난이도)
      if (this.id === 128) {
        this._stormPt = drawShadowStormeye(c, this.t, {
          x: 150, y: 6, w: 110, alpha: 0.9, amp: 4, period: 4, clipH: 86,
          blink: this.previewRing ? 1 : 0,
        });
        drawRain(c, this.t, { outdoor: false, alpha: 0.4 });
        H.scene.drawFig(c, 'door_brace_3', 22, 226, 88);
        // 기체만 게이지 뒤에 둠 (x=292)
        H.scene.drawFig(c, 'plane_sun_side', 292, 224, 52);

        // 다온 문 밀기
        H.scene.drawFig(c, 'daon35_push_door', 36, foot, 66);

        // 누리 + 다친 정비사
        const nuriImg = this.shieldChildT > 0 ? 'nuri35_shield_children' : 'nuri35_bandage';
        H.scene.drawFig(c, nuriImg, 150, foot, this.shieldChildT > 0 ? 64 : 58);
        const mim = H.img('mechanic35_rest');
        if (mim) {
          const mw = 50, mh = mw * mim.height / mim.width;
          c.drawImage(mim, 190 - mw / 2, 222 - mh, mw, mh);
        }

        // 구조 2명 (솔+봄이, 어린이집 아이) — 안쪽(오른쪽) 도착 후에도 멈춰 서 있음
        const r0 = this.rescues[0], r1 = this.rescues[1];
        const sx0 = mix(r0.x, r0.toX, r0.walkK);
        const solImg = this.solShieldT > 0
          ? 'sol35_shield_bomi_child'
          : (r0.state === 'walk' ? 'sol31_bomi_walk_' + frame(this.t, 0.2) : 'sol31_bomi_walk_1');
        H.scene.drawFig(c, solImg, sx0, foot, r0.h);

        if (r1.state !== 'wait') {
          const sx1 = mix(r1.x, r1.toX, r1.walkK);
          const kImg = r1.state === 'walk' ? 'kinder_walk_' + frame(this.t, 0.2) : 'kinder_walk_1';
          H.scene.drawFig(c, kImg, sx1, foot, r1.h);
        }
        this.drawWindEffects(c);
        return;
      }

      // 129~130: 기록실 (수정 31: 기억 장치 복구 화면)
      if (this.id === 129 || this.id === 130) {
        const mStage = this.S.memoryFixed || (k >= 1 ? 3 : k >= 0.5 ? 2 : 1);
        H.scene.drawFig(c, 'memory_' + mStage, 212, 168, 42);
        if (this.id === 129) {
          drawRecoveryScreen(c, {
            mode: 'recovering', t: this.t, prog: k,
            noiseK: this.S.noise.max ? this.noiseCount / this.S.noise.max : 0,
          });
          const nImg = k >= 0.5 ? 'neoul33_insert_cartridge' : 'neoul33_clean_memory';
          H.scene.drawFig(c, nImg, 118, foot, 72);
        } else {
          drawRecoveryScreen(c, { mode: 'done', t: this.t });
          H.scene.drawFig(c, 'neoul34_read_screen', 124, foot, 72);
        }
        return;
      }

      // 131: 공구함 구석
      if (this.id === 131) {
        const tStage = k >= 1 ? 3 : k >= 0.5 ? 2 : 1;
        H.scene.drawFig(c, 'toolbox_' + tStage, 200, 213, 34);
        const dImg = k >= 0.5 ? 'daon35_clean_chisel' : 'daon35_remember_wrench';
        H.scene.drawFig(c, dImg, 118, foot, 64);
        return;
      }

      // 132: 구름고래 칸 밤 장면 (4-5: 등불은 꺼진 채 걸려 있음, 작업등 빛만 작게)
      // 꺼진 등불 (3부 2장 108판 끝과 같은 자리)
      H.scene.drawFig(c, 'whale_lantern_1', 180, 122, 34);
      // 옅은 남색 밤 덮개 (25%)
      c.save();
      c.fillStyle = 'rgba(10,16,42,0.25)';
      c.fillRect(0, 0, 360, 240);
      // 다온 옆 작업대 쪽 작은 따뜻한 빛 (반지름 60, #FFC86E, 25%) — 등불과 떨어진 왼쪽 작업대 쪽
      const gx = 96, gy = 178;
      const g = c.createRadialGradient(gx, gy, 4, gx, gy, 60);
      g.addColorStop(0, 'rgba(255,200,110,0.28)');
      g.addColorStop(0.55, 'rgba(255,200,110,0.14)');
      g.addColorStop(1, 'rgba(255,200,110,0)');
      c.fillStyle = g;
      c.beginPath(); c.arc(gx, gy, 60, 0, Math.PI * 2); c.fill();
      c.restore();

      H.scene.drawFig(c, 'daon35_close_toolbox', 150, foot, 70);
      const bomiHold = k >= 0.5;
      H.scene.drawFig(c, bomiHold ? 'bomi35_hold_trousers' : 'bomi35_look_lantern', bomiHold ? 176 : 204, foot, 34);
    }

    drawWindEffects(c) {
      // 바람 화살표 (고리가 돌 때 왼쪽 큰 문으로 날아감, 0.4초)
      if (this.windAnim) {
        const p = clamp(this.windAnim.t / this.windAnim.dur);
        const a = Math.sin(Math.PI * p);
        c.save();
        c.strokeStyle = `rgba(235,244,255,${0.85 * a})`;
        c.lineWidth = 2.6;
        c.lineCap = 'round';
        for (let i = 0; i < 3; i++) {
          const y0 = 128 + i * 24;
          const xStart = mix(240, 86, p);
          const xEnd = xStart - 52;
          c.beginPath();
          c.moveTo(xStart, y0);
          c.quadraticCurveTo((xStart + xEnd) / 2, y0 - 8, xEnd, y0 + 2);
          c.stroke();
          // 화살촉
          c.beginPath();
          c.moveTo(xEnd, y0 + 2); c.lineTo(xEnd + 8, y0 - 3);
          c.moveTo(xEnd, y0 + 2); c.lineTo(xEnd + 8, y0 + 6);
          c.stroke();
        }
        c.restore();
      }
    }

    status(c) {
      if (this.S.typhoon) {
        const low = this.door <= 30;
        const pulse = low ? (0.55 + 0.45 * Math.sin(this.t * 14)) : 1;
        c.save();
        c.globalAlpha = pulse;
        panel(c, 214, 206, 140, 26, low ? '#ff5442' : '#ffaa5a');
        D.text(c, T.gaugeDoor, 223, 219, [11.5, 900], '#fff4d8', 'left');
        bar(c, 275, 215, 70, 8, this.door / this.S.typhoon.doorMax, low ? '#ff5442' : '#ffaa5a');
        c.restore();
      } else if (this.S.noise && this.S.noise.max > 0) {
        const pct = (this.noiseCount / this.S.noise.max) * 100;
        const col = this.noiseCount >= 14 ? '#ff6951' : '#5ee887';
        panel(c, 214, 206, 140, 26, col);
        D.text(c, `${T.gaugeNoise} ${this.noiseCount}/${this.S.noise.max}`, 223, 219, [11, 900], '#fff4d8', 'left');
        bar(c, 294, 215, 52, 8, pct / 100, col);
      }
    }

    drawRingBorder(c, b, dist, dir, active, color) {
      const cs = b.cs;
      const x = b.x + (3 - dist) * cs + 1.5;
      const y = b.y + (3 - dist) * cs + 1.5;
      const w = (dist * 2 + 1) * cs - 3;
      const h = w;
      c.save();
      c.globalAlpha = active ? 1 : 0.45;
      c.strokeStyle = color;
      c.lineWidth = active ? 4 : 2;
      D.rr(c, x, y, w, h, 8);
      c.stroke();

      // 다음에 돌 고리는 네 변 가운데에 도는 방향 화살표 켜기
      if (active) {
        c.fillStyle = color;
        const tri = (px, py, ang) => {
          c.save(); c.translate(px, py); c.rotate(ang);
          c.beginPath(); c.moveTo(7, 0); c.lineTo(-5, -5.5); c.lineTo(-5, 5.5); c.closePath();
          c.fill(); c.restore();
        };
        const cx = x + w / 2, cy = y + h / 2;
        if (dir === 1) {
          // 시계 방향: 위→, 오↓, 아←, 왼↑
          tri(cx, y, 0);
          tri(x + w, cy, Math.PI / 2);
          tri(cx, y + h, Math.PI);
          tri(x, cy, -Math.PI / 2);
        } else {
          // 반시계 방향: 위←, 왼↓, 아→, 오↑
          tri(cx, y, Math.PI);
          tri(x, cy, Math.PI / 2);
          tri(cx, y + h, 0);
          tri(x + w, cy, -Math.PI / 2);
        }
      }
      c.restore();
    }

    drawTop(c) {
      super.drawTop(c);
      if (this.boardOff) return;
      const b = this.boardBox(), cs = b.cs;

      // 1) 태풍의 눈 칸 + 고리 테두리 (126~128)
      if (this.S.typhoon) {
        const ty = this.S.typhoon;
        // 고리 테두리 (128판: 1=빨강 #FF7878, 3=보라 #BE96FF / 126·127판: 2=보라 #BE96FF)
        ty.rings.forEach((dist, idx) => {
          const isAct = !!(this.previewRing && this.previewRing.dist === dist);
          const col = (this.id === 128 && dist === 1) ? '#FF7878' : '#BE96FF';
          this.drawRingBorder(c, b, dist, ty.dirs[idx], isAct, col);
        });

        // 가운데 (3,3) 태풍의 눈 칸
        const ex = b.x + 3.5 * cs, ey = b.y + 3.5 * cs;
        const eyeKey = this.previewRing ? 'storm_eye_2' : 'storm_eye_1';
        const eim = H.img(eyeKey);
        c.save();
        c.translate(ex, ey);
        c.rotate(this.eyeAngle);
        if (eim) H.drawFit(c, eim, 0, 0, cs * 0.94, cs * 0.94);
        c.restore();

        // 폭풍눈 → 태풍의 눈 소용돌이 선 (0.4초)
        if (this.vortexAnim && this._stormPt) {
          const p = clamp(this.vortexAnim.t / this.vortexAnim.dur);
          c.save();
          c.globalAlpha = Math.sin(Math.PI * p) * 0.85;
          c.strokeStyle = '#c49bff';
          c.lineWidth = 2.6;
          c.setLineDash([6, 4]);
          c.beginPath();
          c.moveTo(this._stormPt.x, this._stormPt.y);
          c.quadraticCurveTo((this._stormPt.x + ex) / 2 + 28, (this._stormPt.y + ey) / 2, ex, ey);
          c.stroke();
          c.setLineDash([]);
          c.restore();
        }

        // 자재 → 문 날아가는 선 (0.3초)
        for (const db of this.doorBeams) {
          const p = clamp(db.t / db.dur);
          c.save();
          c.strokeStyle = `rgba(255,190,104,${1 - p})`;
          c.lineWidth = 2.2;
          c.beginPath();
          c.moveTo(mix(db.x0, db.x1, Math.max(0, p - 0.35)), mix(db.y0, db.y1, Math.max(0, p - 0.35)));
          c.lineTo(mix(db.x0, db.x1, p), mix(db.y0, db.y1, p));
          c.stroke();
          c.restore();
        }

        // 첫 예고 두 번만 목표 막대 옆 "다음에 돌아요" (0.8초)
        if (this.previewTextT > 0) {
          c.save();
          c.globalAlpha = clamp(this.previewTextT / 0.25);
          D.text(c, T.nextRotateText, 232, 258, [11, 800], '#fff4da', 'left');
          c.restore();
        }
      }

      // 2) 129판 잡음 칸 (static_1·2 + 다음 번질 칸 점선 예고)
      if (this.S.noise) {
        if (this.noisePreview) {
          const [pr, pc] = this.noisePreview;
          c.save();
          c.setLineDash([4, 3]);
          c.strokeStyle = '#7dffb2'; c.lineWidth = 2;
          D.rr(c, b.x + pc * cs + 2, b.y + pr * cs + 2, cs - 4, cs - 4, 5);
          c.stroke(); c.setLineDash([]);
          c.restore();
        }
        for (let r = 0; r < this.bd.R; r++) {
          for (let col = 0; col < this.bd.C; col++) {
            const st = this.bd.grid[r][col].static;
            if (!st) continue;
            const im = H.img(st === 2 ? 'static_2' : 'static_1');
            if (im) H.drawFit(c, im, b.x + (col + 0.5) * cs, b.y + (r + 0.5) * cs, cs * 0.96, cs * 0.96);
          }
        }
      }

      // 3) 판 위 텍스트 FX
      for (const fx of this.fxList) {
        const p = clamp(fx.t / fx.dur);
        c.save();
        c.globalAlpha = 1 - p;
        D.text(c, fx.text, fx.x, fx.y - p * 20, [11, 900], fx.color, 'center');
        c.restore();
      }

      // 4) 128판 50% 강마루 무전 (8-2)
      if (this.maru128Active) {
        c.save();
        c.fillStyle = 'rgba(6,8,22,0.62)';
        c.fillRect(0, 240, 360, 400);
        const [who, , text] = T.alert.maru128;
        radioP3C5(c, who, text, 14, 390, 332, 90, this.t);
        D.nextMark(c, 330, 466, this.t);
        c.restore();
      }
    }
  }

  H.modes.p3ch5 = Part3Ch5;
  H.p3ch5Art = { ringCells, drawShadowStormeye, drawRain, radioP3C5, drawRecoveryScreen };
})();
