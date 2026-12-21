// 3부 2장 · 돌아오는 길 (스테이지 101~108). [원작] 표시 외 화면 문구는 임시.
(function () {
  const H = window.HG, T = H.text.p3ch2, D = H.ui.draw, base = H.modes.p2.prototype;
  const { softCrop, bar, panel, meter, frame, clamp, mix } = H.p3ch1Art;
  const { pick } = H.util;

  // 하늘의 두 길잡이 (3-1, news_two_lights에서 잘라 씀)
  function drawBeacons(c, t, opts = {}) {
    const bob1 = 3 * Math.sin(t * 1.7);
    const bob2 = 3 * Math.sin(t * 1.9 + 1.2);
    const good = softCrop('news_two_lights', [280, 20, 400, 375], 4);
    const bad = softCrop('news_two_lights', [1010, 185, 595, 270], 4);
    let gx = 42, gy = 86, bx = 292, by = 80;
    if (good && opts.goodAlpha !== 0) {
      const w = 60, h = w * good.height / good.width;
      const x = 12, y = 58 + bob1;
      c.save();
      if (opts.goodAlpha != null) c.globalAlpha *= opts.goodAlpha;
      c.drawImage(good, x, y, w, h);
      c.restore();
      gx = x + w * 0.5; gy = y + h * 0.72;
    }
    if (bad && opts.badAlpha !== 0) {
      const w = 104, h = w * bad.height / bad.width;
      const x = 240, y = 56 + bob2;
      c.save();
      if (opts.badAlpha != null) c.globalAlpha *= opts.badAlpha;
      c.drawImage(bad, x, y, w, h);
      c.restore();
      bx = x + w * 0.5; by = y + h * 0.64;
    }
    return { gx, gy, bx, by };
  }

  // 홀린 칸 멍한 눈 표시 (코드 그림)
  function drawTranceEye(c, cx, cy, r) {
    c.save();
    c.translate(cx, cy);
    c.fillStyle = 'rgba(245,235,255,0.88)';
    c.beginPath(); c.ellipse(0, 0, r * 1.05, r * 0.62, 0, 0, Math.PI * 2); c.fill();
    c.lineWidth = 1.6; c.strokeStyle = '#6c24b8'; c.stroke();
    c.fillStyle = '#9945ff';
    c.beginPath(); c.arc(0, 0, r * 0.42, 0, Math.PI * 2); c.fill();
    c.fillStyle = '#1e0b36';
    c.beginPath(); c.arc(0, 0, r * 0.2, 0, Math.PI * 2); c.fill();
    c.restore();
  }

  // 3부 2장 공용 무전 창 (길잡이 금빛 / 먹구름 청회색)
  function radioP3C2(c, who, line, x, y, w, h) {
    const isBeacon = who === '길잡이';
    const col = isBeacon ? '#FFCD5A' : '#8ec4eb';
    panel(c, x, y, w, h, col);
    const big = h > 60;
    const iconBox = h - 10;
    const ix = x + 6 + iconBox / 2, iy = y + h / 2;
    if (isBeacon) {
      const cv = softCrop('news_two_lights', [280, 20, 400, 375], 3);
      if (cv) H.drawFit(c, cv, ix, iy, iconBox, iconBox);
    } else {
      // 먹구름 기체 아이콘 (2부 4장 스타일 구름 심볼)
      c.save(); c.translate(ix, iy);
      c.fillStyle = '#4a6b8c';
      c.beginPath(); c.arc(-6, 2, 10, 0, Math.PI * 2); c.arc(6, 2, 9, 0, Math.PI * 2); c.arc(0, -5, 11, 0, Math.PI * 2); c.fill();
      c.strokeStyle = '#b4dcf5'; c.lineWidth = 1.6; c.stroke();
      c.restore();
    }
    const tx = x + 6 + iconBox + 8;
    const tw = w - (tx - x) - 10;
    D.text(c, who, tx, y + (big ? 16 : 12), [big ? 13 : 10, 900], col, 'left');
    c.save();
    const fsz = big ? 13 : 11;
    c.font = '800 ' + fsz + 'px ' + H.ui.font;
    H.p2.wrap(c, line, tw).forEach((s, i) => {
      D.text(c, s, tx, y + (big ? 38 : 26) + i * (big ? 17 : 13), [fsz, 800], '#fff6d8', 'left');
    });
    c.restore();
  }

  H.p3ch2Art = { drawBeacons, drawTranceEye, radioP3C2 };

  const LEAK_XS = [135, 195, 265];
  const LEAK_Y = 73;

  class P3Ch2 extends H.modes.PuzzleChapter {
    static boardAt() { return { x: 15, y: 284, cell: 46, rows: 7, cols: 7 }; }
    static prepare(st) {
      Object.assign(st.tools, { x: [247, 291, 335], y: 258, d: 32, teach: null });
      if (H.cutinCfg?.toolFace) H.cutinCfg.toolFace[st.id] = st.who + '2_face_1';
    }
    get scene() { return { x: 0, y: 0, w: 360, h: 240 }; }
    get lift() {
      return ({ 101: 56, 102: 56, 103: 56, 104: 145, 105: 62, 106: 94, 107: 60, 108: 60 })[this.id] || 60;
    }
    get footY() {
      return ({ 101: 222, 102: 222, 103: 222, 104: 210, 105: 226, 106: 228, 107: 220, 108: 220 })[this.id] || 222;
    }

    setupScene() {
      this.id = this.st.id;
      this.hero = { x: 180, foot: this.footY, h: 70, img: '', q: 0 };
      this.crowds = [];
      this.bubbleY = 104;
      this.critical = false;
      this.trips = [];
      this.delivered = 0;
      this.fxList = [];
      this.heartT = 0;
      this.neoulX = 120; // 102판 걷기
      // 104~106판: 가짜 불빛(보라) + 진짜 빛(금색)
      this.pBeams = [];
      this.march = 0; // 0~3 (3이면 실패)
      this.lightCharge = 0;
      this.trueLight = null; // { t, col }
      this.pausePurple = 0;
      this.growCount = 0;
      this.warnedMarch = false;
      this.warnedLight = false;
      if (this.S.purpleCols) {
        const chosen = [];
        for (let i = 0; i < this.S.purpleCols; i++) {
          const avail = [0, 1, 2, 3, 4, 5, 6].filter((c) => !chosen.includes(c));
          const col = pick(avail);
          chosen.push(col);
          this.pBeams.push({ col, age: 0, nextCol: -1 });
        }
      }
      // 107판: 빗물 칸 + 지붕 막기
      this.leaks = [];
      this.roofSealed = 0;
      this.matCleared = 0;
      this.daonX = LEAK_XS[0];
      this.daonMove = null;
      this.warnedWater = false;
      if (this.S.rain) {
        this.leaks = this.S.leakCols.map((col, i) => ({
          col, x: LEAK_XS[i], gap: this.S.leakGaps[i], left: this.S.leakGaps[i], sealed: false,
        }));
      }
      // 커스텀 셀 그리기 (빗물 칸 rain_tile_1/2)
      this.bd.cellLook = (ctx, k, x, y, cs) => this.drawP32Cell(ctx, k, x, y, cs);
    }

    convo(lines, skip) {
      if (this.play.opt.retry) return;
      if (this.play.opt.skipStartConvo && lines === H.text.p2.convo[this.id]?.start) {
        this.play.opt.skipStartConvo = false;
        return;
      }
      return super.convo(lines, skip);
    }

    missionDef() {
      const d = base.missionDef.call(this), card = T.cards[this.id];
      d.card = () => card;
      d.tip = () => card.failSub;
      d.near = () => card.fail;
      d.people = null;
      d.labelAt = { x: 8, y: 246, w: 218, h: 25 };
      const gd = H.goalDraw;
      const res = this.goalBand(d);

      // 104~106판: 목표 막대 오른쪽에 작은 금빛 "진짜 빛" 게이지
      if (this.S.purpleCols) {
        const pair = this.S.pair && Object.keys(this.S.pair);
        const lightExtra = {
          w: 44,
          draw: (ctx, rx, cy, w) => {
            bar(ctx, rx, cy - 4, w, 8, this.lightCharge / this.S.lightNeed, '#FFCD5A');
          },
        };
        res.drawGoalBand = (ctx, R) => {
          const items = pair
            ? pair.map((k) => {
                const done = (this.received[k] || 0) >= this.S.pair[k];
                return { icon: k, text: (this.received[k] || 0) + '/' + this.S.pair[k] + (done ? '✓' : ''), color: done ? '#7fff94' : '#fff4da' };
              })
            : [{ icon: this.st.block, text: this.done() + '/' + this.S.need }];
          gd.drawGoalItems(ctx, R, items, lightExtra);
        };
      }

      // 107판: [의료] N/M [자재] N/M 지붕 N/3
      if (this.S.rain) {
        res.drawGoalBand = (ctx, R) => {
          const med = this.received.medical || 0, mat = this.received.material || 0;
          const items = [
            { icon: 'medical', text: med + '/' + this.S.pair.medical, color: med >= this.S.pair.medical ? '#7fff94' : '#fff4da' },
            { icon: 'material', text: mat + '/' + this.S.pair.material, color: mat >= this.S.pair.material ? '#7fff94' : '#fff4da' },
            { text: T.roofLabel + ' ' + this.roofSealed + '/3', color: this.roofSealed >= 3 ? '#7fff94' : '#ffe89c' },
          ];
          gd.drawGoalItems(ctx, R, items);
        };
      }
      return res;
    }

    progressK() {
      if (this.kind === 'rescue') return clamp(this.got / this.S.need);
      return super.progressK();
    }

    rainCount() {
      let n = 0;
      for (const row of this.bd.grid) for (const k of row) if (k.rain > 0) n++;
      return n;
    }

    entrancedInCol(col) {
      let n = 0;
      for (let r = 0; r < 7; r++) if (this.bd.grid[r][col].entranced) n++;
      return n;
    }

    locked() {
      return !!((this.trueLight && this.trueLight.t < 0.8) || this.trips.length || this.jobs.length || this.pend);
    }

    pointer(...args) {
      return this.locked() || super.pointer(...args);
    }

    judge() {
      if (this.bd.busy || this.pend || this.jobs.length || (this.trueLight && this.trueLight.t < 0.8)) return null;
      if (this.goalDone()) return 'win'; // 10장: 이기는 차례에 걸음·빗물이 겹치면 이긴 것이 먼저
      if (this.critical) return 'fail';
      if (this.S.purpleCols && this.march >= 3) return 'fail';
      if (this.S.rain && this.rainCount() >= this.S.waterMax) return 'fail';
      if (this.movesLeft() <= 0 && !this.flies.length) return 'fail';
      return null;
    }

    hintPref(cells, colors) {
      if (this.S.purpleCols) {
        if (cells.some(([r, c]) => this.bd.grid[r][c].entranced)) return true;
        if (colors.includes('energy')) return true;
      }
      if (this.S.rain) {
        if (this.rainCount() >= 8) {
          const hitsRain = cells.some(([r, c]) =>
            [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([dr, dc]) => this.bd.cell(r + dr, c + dc)?.rain > 0)
          );
          if (hitsRain || colors.includes('material')) return true;
        }
      }
      return colors.some((col) => this.accepts(col));
    }

    pickNextPurpleCol(excludeCols) {
      const avail = [0, 1, 2, 3, 4, 5, 6].filter((c) => !excludeCols.includes(c));
      return avail.length ? pick(avail) : 0;
    }

    onBoard(name, d) {
      if (this.frozen) return;
      if (name === 'swapOk') {
        if (this.movesLeft() - 1 <= 5) { this.heartT = 1; H.sfx.play('heart'); }
        // 107판: 빗물 칸 나이 증가 (4차례 두면 깊은 빗물 칸으로) & 새는 곳 카운트다운
        if (this.S.rain) {
          for (const row of this.bd.grid) {
            for (const k of row) {
              if (k.rain > 0 && k.debris > 0) {
                k.rainAge = (k.rainAge || 0) + 1;
                if (k.rain === 1 && k.rainAge >= 4) {
                  k.rain = 2; k.debris = 2; k.look = 'rain_tile_2';
                }
              }
            }
          }
          for (const lk of this.leaks) {
            if (!lk.sealed && lk.left > 0) lk.left--;
          }
        }
      }
      if (name === 'clear') {
        // 104~106판: 홀린 칸 풀기 + 에너지로 진짜 빛 충전
        if (this.S.purpleCols) {
          const k = this.bd.cell(d.r, d.c);
          if (k && k.entranced) {
            k.entranced = false;
            const b = H.layout.board;
            this.fxList.push({
              kind: 'wake', text: T.wakeText,
              x: b.x + (d.c + 0.5) * b.cell, y: b.y + (d.r + 0.5) * b.cell, t: 0, T: 0.6,
            });
            H.sfx.play('chime');
          }
          if (d.color === 'energy') {
            this.lightCharge++;
          }
        }
        // 107판: 자재 10개마다 지붕 막기
        if (this.S.rain && d.color === 'material') {
          this.matCleared++;
          const wantSeal = Math.min(3, Math.floor(this.matCleared / this.S.roofPer));
          while (this.roofSealed < wantSeal) {
            this.leaks[this.roofSealed].sealed = true;
            this.roofSealed++;
            H.sfx.play('make'); H.sfx.play('chime');
            const nextIdx = Math.min(2, this.roofSealed);
            this.daonMove = { from: this.daonX, to: LEAK_XS[nextIdx], t: 0 };
          }
        }
      }
      // 107판: 빗물 칸 치우기 동기화
      if (this.S.rain && (name === 'debrisHit' || name === 'debrisBreak')) {
        const k = this.bd.cell(d.r, d.c);
        if (k && k.rain > 0) {
          if (k.debris <= 0) { k.rain = 0; k.look = null; k.rainAge = 0; }
          else if (k.debris === 1) { k.rain = 1; k.look = 'rain_tile_1'; k.rainAge = 0; }
        }
      }

      super.onBoard(name, d);

      // 이동 완료 후 처리 (승리 확정이면 위험 발동 안 함 — 10장)
      if (name === 'moved') {
        // 빗물 동기화 안전망
        if (this.S.rain) {
          for (const row of this.bd.grid) for (const k of row) {
            if (k.rain > 0 && k.debris <= 0) { k.rain = 0; k.look = null; k.rainAge = 0; }
            else if (k.rain === 2 && k.debris === 1) { k.rain = 1; k.look = 'rain_tile_1'; }
          }
        }
        if (this.goalDone()) return;

        // 104~106판: 진짜 빛(먼저!) → 보라 빛 자람/이동/행렬 걸음
        if (this.S.purpleCols) {
          this.stepPurpleTurn();
        }
        // 107판: 빗물 칸 쌓임
        if (this.S.rain) {
          this.stepRainTurn();
        }
      }
    }

    stepPurpleTurn() {
      // 1) 진짜 빛이 충전되었으면 먼저 발동 (10장: 걸음보다 먼저!)
      if (this.lightCharge >= this.S.lightNeed) {
        this.lightCharge -= this.S.lightNeed;
        // 홀린 칸이 가장 많은 보라 줄 선택
        let bestBeam = this.pBeams[0], bestN = -1;
        for (const b of this.pBeams) {
          const n = this.entrancedInCol(b.col);
          if (n > bestN) { bestN = n; bestBeam = b; }
        }
        const col = bestBeam.col;
        for (let r = 0; r < 7; r++) this.bd.grid[r][col].entranced = false;
        this.trueLight = { t: 0, col };
        this.pausePurple = 3; // 모든 보라 줄이 3차례 멈춤
        this.bd.enabled = false;
        const bdBox = H.layout.board;
        this.fxList.push({
          kind: 'trueLight', text: T.trueLightText,
          x: bdBox.x + (col + 0.5) * bdBox.cell, y: bdBox.y + 3.2 * bdBox.cell, t: 0, T: 0.8,
        });
        H.sfx.play('chime'); H.sfx.play('unlock');
        if (this.id === 104 && !this.warnedLight) {
          this.warnedLight = true;
          this.say2(T.alert.trueLight104, 2.0, false);
        }
        return;
      }

      // 2) 보라 빛 멈춤 중이면 자람과 8차례 이동 모두 멈춤 (10장)
      if (this.pausePurple > 0) {
        this.pausePurple--;
        return;
      }

      // 3) 보라 빛 이동 (예고된 줄이 있으면 이동) + 8차례 카운트
      const usedCols = () => this.pBeams.map((b) => b.col).concat(this.pBeams.map((b) => b.nextCol).filter((c) => c >= 0));
      for (const b of this.pBeams) {
        b.age++;
        if (b.age >= 8 && b.nextCol >= 0) {
          b.col = b.nextCol; b.age = 0; b.nextCol = -1;
        } else if (b.age === 7 && b.nextCol < 0) {
          b.nextCol = this.pickNextPurpleCol(usedCols());
        }
      }

      // 4) 정해진 차례마다 가장 위쪽 비-홀린 칸을 홀린 칸으로
      this.growCount++;
      if (this.growCount % this.S.growEvery === 0) {
        for (const b of this.pBeams) {
          for (let r = 0; r < 7; r++) {
            const k = this.bd.grid[r][b.col];
            if (!k.entranced) {
              k.entranced = true;
              break;
            }
          }
          // 5) 한 줄 7칸이 모두 홀린 칸이면 행렬 한 걸음!
          if (this.entrancedInCol(b.col) >= 7) {
            this.march++;
            for (let r = 0; r < 7; r++) this.bd.grid[r][b.col].entranced = false;
            b.age = 7;
            b.nextCol = this.pickNextPurpleCol(usedCols());
            this.shake(3, 0.25); H.sfx.play('slam');
            if (this.march === 2 && !this.warnedMarch) {
              this.warnedMarch = true;
              this.say2(T.alert.march2, 1.8, false);
            }
            if (this.march >= 3) this.critical = true;
          }
        }
      }
    }

    stepRainTurn() {
      let spawned = false;
      for (const lk of this.leaks) {
        if (lk.sealed || lk.left > 0) continue;
        lk.left = lk.gap;
        // 그 줄에서 빗물 칸이 아닌 가장 아래 칸을 빗물 칸으로
        for (let r = 6; r >= 0; r--) {
          const k = this.bd.grid[r][lk.col];
          if (k.rain > 0) continue;
          k.b = null;
          k.rain = 1; k.debris = 1; k.debrisMax = 2; k.rainAge = 0;
          k.look = 'rain_tile_1';
          spawned = true;
          H.sfx.play('thud');
          break;
        }
      }
      if (spawned) {
        const cnt = this.rainCount();
        if (cnt >= 11 && cnt < this.S.waterMax && !this.warnedWater) {
          this.warnedWater = true;
          this.say2(T.alert.water11, 1.8, false);
        }
        if (cnt >= this.S.waterMax) this.critical = true;
        if (!this.bd.findMoves(1).length) this.queue(() => this.bd.shuffle());
      }
    }

    rescueOne() {
      this.trips.push({ i: this.saved - 1, t: 0 });
      H.sfx.play('ding');
    }

    step(dt, active) {
      super.step(dt, active);
      this.heartT = Math.max(0, this.heartT - dt / 0.45);
      for (const f of this.fxList) f.t += dt;
      this.fxList = this.fxList.filter((f) => f.t < f.T);
      if (this.trueLight && this.trueLight.t < 0.8) {
        this.trueLight.t += dt;
      }
      if (this.id === 102) {
        const target = mix(120, 290, clamp(this.progressK() * 2.5));
        this.neoulX += (target - this.neoulX) * Math.min(1, dt * 4);
      }
      if (this.daonMove) {
        this.daonMove.t += dt;
        const k = clamp(this.daonMove.t / 0.6);
        this.daonX = mix(this.daonMove.from, this.daonMove.to, k);
        if (k >= 1) this.daonMove = null;
      }
      if (this.trips.length && (this.trips[0].t += dt) >= 0.86) {
        this.trips.shift();
        this.delivered++;
      }
      if (active) this.bd.enabled = !this.locked() && !this.judge();
    }

    flyTarget() {
      const id = this.id;
      if (id === 101) return { x: 236, y: 196 };
      if (id === 102) return { x: 316, y: 200 };
      if (id === 103) return { x: 180, y: 148 };
      if (id === 104) return { x: 84, y: 175 };
      if (id === 105) return { x: 270 - 30 * Math.min(2, this.saved), y: 186 };
      if (id === 106) return { x: 300, y: 186 };
      if (id === 107) return { x: this.daonX, y: 165 };
      return { x: 150, y: 185 };
    }

    // ---------- 그리기 ----------
    drawScene(c) {
      base.drawScene.call(this, c);
      if (this.zoom.k > 0) return;
      c.fillStyle = '#c9963a'; c.fillRect(0, 240, 360, 3);
      if (!this.boardOff) this.status(c);
    }

    status(c) {
      // 104~106판: 행렬 3칸 게이지 + 보라 빛 멈춤 표시
      if (this.S.purpleCols) {
        panel(c, 214, 206, 140, 26);
        D.text(c, T.gaugeMarch, 223, 219, [12, 900], '#fff4d8', 'left');
        for (let i = 0; i < 3; i++) {
          const x = 268 + i * 26, on = i < this.march;
          c.save();
          D.rr(c, x, 214, 22, 10, 4);
          c.fillStyle = on ? (this.march >= 2 ? '#ff5847' : '#b76cff') : '#121529';
          c.fill();
          c.strokeStyle = '#fff6db'; c.lineWidth = 1; c.stroke();
          c.restore();
        }
        if (this.pausePurple > 0) {
          panel(c, 8, 208, 114, 24, '#FFCD5A');
          D.text(c, T.pausePurple + ' ' + this.pausePurple, 65, 220, [11, 900], '#ffe89c', 'center');
        }
      }
      // 107판: 물웅덩이 게이지 (빗물 칸 수 / 15)
      if (this.S.rain) {
        const cnt = this.rainCount();
        meter(c, T.gaugeWater, (cnt / this.S.waterMax) * 100, cnt >= 11 ? '#ff5847' : '#58b4ff');
      }
      // 105·106판 한 명/무리 구조 게이지
      if (this.kind === 'rescue' && !this.goalDone()) {
        const { x, y } = this.flyTarget();
        bar(c, x - 15, y - 6, 30, 5, (this.got - this.saved * this.S.per) / this.S.per, '#7be28d');
      }
    }

    drawActors(c) {
      const id = this.id, t = this.t, f = frame(t), fy = this.footY, trip = this.trips[0];
      const fig = (key, x, h, y = fy, flip = false) => H.scene.drawFig(c, key, x, y, h, flip, 1);
      const nFig = (key, x, h, y = fy, flip = false) => H.nightArt.person(c, key, x, y, h, flip, 1);

      if (id === 101) {
        fig('ox_repair', 130, 84, fy);
        fig('ox_engine_' + (this.stageNo + 1), 236, 52, fy);
        fig('neoul2_wrench_' + f, 272, 70, fy, true);
      }
      if (id === 102) {
        fig('act2_beacon', 220, 64, fy);
        fig('beacon_lens_' + (this.stageNo + 1), 316, 42, fy);
        const arrived = Math.abs(this.neoulX - 290) < 6;
        fig(arrived ? 'neoul2_wrench_' + f : 'neoul32_lens', this.neoulX, 70, fy);
      }
      if (id === 103) {
        const lan = this.progressK() >= 0.6 ? 'whale_lantern_2' : 'whale_lantern_1';
        fig(lan, 180, 34, 166);
        fig('chief_welcome', 235, 72, fy, true);
        fig('neoul32_clean', 150, 70, fy);
      }
      // 104~106판 (밤: 사람 그림만 어둡고 푸르게, 길잡이와 빛은 그대로)
      if (id === 104 || id === 105 || id === 106) {
        this.beacons = drawBeacons(c, t);
        if (id === 104) {
          const lit = this.trueLight && this.trueLight.t < 0.8;
          nFig(lit ? 'sol32_radio_high' : 'sol32_tune', 84, 62, fy);
          nFig('lost32_family_entranced', Math.min(336, 280 + this.march * 20), 40, fy);
        }
        if (id === 105) {
          nFig('sol32_flashlight', 80, 64, fy);
          const ppl = [
            { k: 'lost32_woman', h: 54 },
            { k: 'lost32_man', h: 54 },
            { k: 'lost32_girl', h: 34 },
          ];
          for (let i = 0; i < 3; i++) {
            if (i < this.delivered) {
              nFig(ppl[i].k + '_awake', 132 + i * 24, ppl[i].h, fy, true);
            } else if (i === trip?.i) {
              const x = mix(250 + i * 24, 132 + i * 24, trip.t / 0.86);
              nFig(ppl[i].k + '_awake', x, ppl[i].h, fy, true);
            } else {
              nFig(ppl[i].k + '_entranced', 250 + i * 24, ppl[i].h, fy);
            }
          }
        }
        if (id === 106) {
          nFig('neoul3_moto_sol', 120, 64, fy + Math.sin(t * 22) * 2);
          const awake = this.delivered >= 1 || !!trip;
          const fx = awake ? mix(300, 210, trip ? trip.t / 0.86 : 1) : Math.min(336, 300 + this.march * 14);
          nFig(awake ? 'lost32_family_awake' : 'lost32_family_entranced', fx, 40, fy, awake);
        }
      }
      // 107판: 강당 비 + 천장 새는 곳 3곳 + 다온 사다리 + 누리·젖은 사람들
      if (id === 107) {
        for (const lk of this.leaks) {
          if (lk.sealed) {
            // 막힌 자리 나무 판자 덧댐 + 초록 체크
            c.save();
            c.fillStyle = '#9c6638'; c.strokeStyle = '#3b2414'; c.lineWidth = 1.5;
            c.fillRect(lk.x - 16, LEAK_Y - 5, 32, 10); c.strokeRect(lk.x - 16, LEAK_Y - 5, 32, 10);
            D.text(c, '✓', lk.x, LEAK_Y - 12, [13, 900], '#7fff94', 'center');
            c.restore();
          } else {
            // 물방울 떨어짐
            const k = (t * 1.4 + lk.col * 0.37) % 1;
            const dy = LEAK_Y + k * k * (fy - LEAK_Y - 6);
            c.save();
            c.fillStyle = '#72c8ff';
            c.beginPath(); c.arc(lk.x, dy, 3, 0, Math.PI * 2); c.fill();
            c.restore();
          }
        }
        fig('shelter_family', 238, 40, fy);
        fig('kinder_a_sit', 258, 28, fy);
        fig('kinder_b_sit', 274, 28, fy);
        fig('daon32_hammer_' + (f === 1 ? 'up' : 'down'), this.daonX, 96, fy);
        fig('nuri32_blanket', 306, 58, fy);
      }
      // 108판: 강당 맑음
      if (id === 108) {
        fig('shelter_family', 242, 40, fy);
        fig('kinder_a_sit', 268, 28, fy);
        fig('kinder_b_sit', 286, 28, fy);
        fig('nuri32_coat', 110, 66, fy);
        fig('sol32_blanket', 170, 40, fy);
      }
    }

    // 빗물 칸 그리기 (rain_tile_1 / rain_tile_2)
    drawP32Cell(ctx, k, x, y, cs) {
      if (k.rain > 0 && k.look) {
        ctx.fillStyle = k.rain === 2 ? '#1b4770' : '#265c8a';
        ctx.fillRect(x + 1, y + 1, cs - 2, cs - 2);
        H.drawFit(ctx, H.img(k.look), x + cs / 2, y + cs / 2, cs * 0.92, cs * 0.92);
        ctx.lineWidth = 1.6; ctx.strokeStyle = k.rain === 2 ? '#4ca3ff' : '#8fd4ff';
        ctx.strokeRect(x + 1.5, y + 1.5, cs - 3, cs - 3);
      }
    }

    drawOver(c) {
      const b = this.boardBox(), cs = b.cs;
      c.save();
      if (this.boardOff) c.translate(this.boardOff.x, this.boardOff.y);

      // 1) 104~106판: 보라 빛줄기 + 보라 줄 + 예고 점선 + 홀린 칸 + 진짜 빛 금빛 줄기
      if (this.S.purpleCols) {
        const bcs = this.beacons || { gx: 42, gy: 86, bx: 292, by: 80 };
        for (const beam of this.pBeams) {
          const x = b.x + beam.col * cs;
          // 장면 → 판 세로줄 보라 빛줄기
          if (!this.boardOff) {
            H.nightArt.beam(c, bcs.bx, bcs.by, x, b.y, x + cs, b.y, '#AA5AFF', this.pausePurple > 0 ? 0.14 : 0.36);
          }
          // 줄 전체 옅은 보라 칠 + 테두리
          c.save();
          c.fillStyle = this.pausePurple > 0 ? 'rgba(170,90,255,0.06)' : 'rgba(170,90,255,0.14)';
          c.fillRect(x, b.y, cs, b.h);
          c.lineWidth = 2; c.strokeStyle = this.pausePurple > 0 ? 'rgba(170,90,255,0.4)' : '#AA5AFF';
          c.strokeRect(x + 1, b.y + 1, cs - 2, b.h - 2);
          c.restore();
          // 예고 (다음 줄 보라 점선 + 위쪽 숫자 1)
          if (beam.nextCol >= 0) {
            const nx = b.x + beam.nextCol * cs;
            c.save();
            c.setLineDash([6, 5]); c.lineWidth = 2.2; c.strokeStyle = '#c77dff';
            c.strokeRect(nx + 2, b.y + 2, cs - 4, b.h - 4);
            c.setLineDash([]);
            c.beginPath(); c.arc(nx + cs / 2, b.y, 11, 0, Math.PI * 2);
            c.fillStyle = '#8b35e8'; c.fill();
            c.lineWidth = 1.6; c.strokeStyle = '#fff6db'; c.stroke();
            D.text(c, '1', nx + cs / 2, b.y + 0.5, [12, 900], '#ffffff', 'center');
            c.restore();
          }
        }
        // 홀린 칸 (블록 위 보라 반투명 + 밝은 보라 테두리 + 멍한 눈)
        for (let r = 0; r < 7; r++) {
          for (let col = 0; col < 7; col++) {
            if (!this.bd.grid[r][col].entranced) continue;
            const x = b.x + col * cs, y = b.y + r * cs;
            c.save();
            c.fillStyle = 'rgba(154,72,240,0.32)';
            D.rr(c, x + 2, y + 2, cs - 4, cs - 4, 6); c.fill();
            c.lineWidth = 2; c.strokeStyle = '#d39bff';
            D.rr(c, x + 2, y + 2, cs - 4, cs - 4, 6); c.stroke();
            drawTranceEye(c, x + cs / 2, y + cs / 2, 10);
            c.restore();
          }
        }
        // 진짜 빛 발동 (0.8초 금빛 빛줄기)
        if (this.trueLight && this.trueLight.t < 0.8) {
          const k = 1 - this.trueLight.t / 0.8;
          const tx = b.x + this.trueLight.col * cs;
          if (!this.boardOff) {
            H.nightArt.beam(c, bcs.gx, bcs.gy, tx, b.y, tx + cs, b.y, '#FFCD5A', 0.65 * k);
          }
          c.save();
          c.fillStyle = 'rgba(255,215,100,' + (0.38 * k) + ')';
          c.fillRect(tx, b.y, cs, b.h);
          c.lineWidth = 3; c.strokeStyle = '#FFCD5A';
          c.strokeRect(tx + 1.5, b.y + 1.5, cs - 3, b.h - 3);
          c.restore();
        }
      }

      // 2) 107판: 판 위쪽 끝 각 새는 줄 위 물방울 표시 + 남은 차례 숫자 (막히면 초록 체크)
      if (this.S.rain) {
        for (const lk of this.leaks) {
          const cx = b.x + (lk.col + 0.5) * cs, cy = b.y - 2;
          c.save();
          if (lk.sealed) {
            c.beginPath(); c.arc(cx, cy, 10, 0, Math.PI * 2);
            c.fillStyle = '#257d42'; c.fill();
            c.lineWidth = 1.6; c.strokeStyle = '#fff6db'; c.stroke();
            D.text(c, '✓', cx, cy + 0.5, [12, 900], '#ffffff', 'center');
          } else {
            // 물방울 모양
            c.fillStyle = '#3da3ff'; c.strokeStyle = '#e6f6ff'; c.lineWidth = 1.6;
            c.beginPath();
            c.moveTo(cx, cy - 13);
            c.quadraticCurveTo(cx + 11, cy - 1, cx + 10, cy + 4);
            c.arc(cx, cy + 4, 10, 0, Math.PI, false);
            c.quadraticCurveTo(cx - 11, cy - 1, cx, cy - 13);
            c.fill(); c.stroke();
            D.text(c, String(lk.left), cx, cy + 4, [12, 900], '#ffffff', 'center');
          }
          c.restore();
        }
      }

      // 3) 텍스트 이펙트 ("정신 차려!", "진짜 빛!")
      for (const f of this.fxList) {
        const k = f.t / f.T;
        const isTrue = f.kind === 'trueLight';
        c.save();
        c.globalAlpha = k > 0.7 ? (1 - k) / 0.3 : 1;
        c.font = '900 ' + (isTrue ? 24 : 13) + 'px ' + H.ui.font;
        c.textAlign = 'center'; c.textBaseline = 'middle'; c.lineJoin = 'round';
        c.lineWidth = isTrue ? 5 : 3.5;
        c.strokeStyle = isTrue ? '#7a4b00' : '#43187a';
        c.strokeText(f.text, f.x, f.y - 22 * k);
        c.fillStyle = isTrue ? '#fff4b8' : '#f2d9ff';
        c.fillText(f.text, f.x, f.y - 22 * k);
        c.restore();
      }
      c.restore();

      super.drawOver(c);
    }

    drawHud(ctx, t) {
      const left = this.movesLeft();
      D.hudMoves(ctx, left, t, left <= 5 && !this.frozen, 1 - this.movePop, this.minus, left <= 3 && !this.frozen);
      if (left <= 5 && !this.frozen) this.drawHeart(ctx);
    }
  }

  H.modes.p3ch2 = P3Ch2;
})();
