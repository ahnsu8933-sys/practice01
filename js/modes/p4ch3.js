// 4부 3장 · 가라앉는 잔해 (스테이지 146~148). 모든 화면 문구는 임시.
(function () {
  const H = window.HG, T = H.text.p4ch3, D = H.ui.draw, base = H.modes.p2.prototype;
  const { panel, clamp, mix } = H.p3ch1Art;

  // 4부 3장 선창 앉은 자세 기준점 (캐릭터 시트/인물/배경13/4부3장_개별PNG_목록.json seat 비율)
  const SEAT_AY = {
    daon43_sit_sky: 381 / 583,
    neoul43_sit_sky: 362 / 563,
    sol43_bomi_lap: 466 / 683,
    nuri43_sit_sky: 463 / 676,
  };

  function drawSeated(c, key, cx, seatY, h) {
    const im = H.img(key);
    if (!im) return;
    const w = h * im.width / im.height;
    const ay = SEAT_AY[key] || 0.66;
    c.drawImage(im, cx - w / 2, seatY - h * ay, w, h);
  }

  class Part4Ch3 extends H.modes.PuzzleChapter {
    static boardAt() { return { x: 15, y: 284, cell: 46, rows: 7, cols: 7 }; }
    static prepare(st) {
      Object.assign(st.tools, { x: [247, 291, 335], y: 258, d: 32, teach: null, start: { wrench: 0, pump: 0, shuffle: 0 } });
      if (H.cutinCfg?.toolFace) H.cutinCfg.toolFace[st.id] = st.who + '2_face_1';
    }

    get scene() { return { x: 0, y: 0, w: 360, h: 240 }; }
    get lift() { return 70; }
    get footY() { return 226; }

    setupScene() {
      this.id = this.st.id;
      this.hero = { x: 180, foot: this.footY, h: 70, img: '', q: 0 };
      this.crowds = [];
      this.bubbleY = 104;

      // 짓기 단계 막대 (146: 둑, 147: 끌어내기)
      this.buildStage = 0;
      this.slotPop = [0, 0, 0];
      this.towShift = 0;       // 147판 뗏목·큰 조각 오른쪽 이동 px (0 → 30 → 60 → 90)
      this.towTargetShift = 0;
      this.sandbagT = 0;       // 146판 다온 모래주머니 0.8초
      this.barWobbleT = 0;     // 147판 다온 지렛대 흔들림 0.6초

      // 밀려오는 잔해 (146·147판)
      const wrk = this.S.wreck;
      this.startedMove = false;
      this.pushLeft = wrk ? wrk.push : 0;
      this.pendingWreck = []; // [{ r, c }]
      this.wreckCycle = 0;
      this.slideChunkAnim = null; // { t, dur }

      // 148판 선창 입장 걷기 (1.5초, 다시 하기에서는 즉시 앉음)
      this.walk148T = (this.id === 148 && !this.play.opt.retry) ? 0 : 1.5;
    }

    hintPref(cells, colors) {
      if (this.S.wreck) {
        const adj = cells.some(([r, c]) =>
          [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([dr, dc]) => (this.bd.cell(r + dr, c + dc)?.debris || 0) > 0)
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
        if (this.id === 146 && d.color === 'material') this.sandbagT = 0.8;
        if (this.id === 147 && d.color === 'material') this.barWobbleT = 0.6;
      }
      super.onBoard(name, d);
      if (name === 'moved') this.onMoveDone();
    }

    arrive(f) {
      super.arrive(f);
      this.checkBuildStep();
    }

    buildProgressK() {
      if (this.id === 146) return clamp(this.done() / this.S.need);
      if (this.id === 147 && this.S.pair) return clamp((this.received.parts || 0) / this.S.pair.parts);
      return 0;
    }

    checkBuildStep() {
      if (!this.S.buildBar) return;
      const k = this.buildProgressK();
      const target = k >= 1 ? 3 : k >= 2 / 3 ? 2 : k >= 1 / 3 ? 1 : 0;
      while (this.buildStage < target) {
        this.buildStage++;
        this.slotPop[this.buildStage - 1] = 0.3;
        H.sfx.play('chime');
        if (this.id === 147) {
          this.towTargetShift = this.buildStage * 30;
        }
      }
    }

    pickWreckTargets(count) {
      const C = this.bd.C, R = this.bd.R;
      const cands = [];
      for (let r = 0; r < R; r++) {
        if (!this.bd.grid[r][C - 1].debris) cands.push({ r, c: C - 1 });
        else if (!this.bd.grid[r][C - 2].debris) cands.push({ r, c: C - 2 });
      }
      const out = [];
      for (let i = 0; i < count && cands.length; i++) {
        out.push(cands.splice(Math.floor(Math.random() * cands.length), 1)[0]);
      }
      return out;
    }

    onMoveDone() {
      const wrk = this.S.wreck;
      if (!wrk || this.goalDone()) return;
      if (!this.startedMove) {
        this.startedMove = true;
        this.pushLeft = wrk.push - 1;
        const cnt = (wrk.reduceAt && this.buildStage >= wrk.reduceAt) ? Math.max(1, wrk.n - 1) : wrk.n;
        this.pendingWreck = this.pickWreckTargets(cnt);
        return;
      }

      this.pushLeft--;
      if (this.pushLeft <= 0) {
        this.slideChunkAnim = { t: 0, dur: 0.4 };
        const C = this.bd.C;
        for (const t of this.pendingWreck) {
          let cell = this.bd.cell(t.r, t.c);
          if (cell && cell.debris > 0 && t.c === C - 1) {
            cell = this.bd.cell(t.r, C - 2);
          }
          if (cell && !cell.debris) {
            // 특수 블록이 있으면 터지지 않고 조각 칸 아래로 사라짐 (§11, 정함)
            cell.b = null;
            cell.debris = 1;
            cell.look = 'wreck_tile_' + (1 + (this.wreckCycle++ % 3));
          }
        }
        H.sfx.play('rumble');
        const nextGap = (wrk.slowAt && this.buildStage >= wrk.slowAt) ? wrk.push + 1 : wrk.push;
        this.pushLeft = nextGap;
        const nextCnt = (wrk.reduceAt && this.buildStage >= wrk.reduceAt) ? Math.max(1, wrk.n - 1) : wrk.n;
        this.pendingWreck = this.pickWreckTargets(nextCnt);
      }
    }

    goalDone() {
      if (this.S.pair) {
        return Object.keys(this.S.pair).every((k) => (this.received[k] || 0) >= this.S.pair[k]);
      }
      return this.done() >= this.S.need;
    }

    missionDef() {
      const d = base.missionDef.call(this), card = T.cards[this.id];
      d.card = () => card;
      d.tip = () => card.failSub;
      d.near = () => card.fail;
      d.people = null;
      d.labelAt = { x: 8, y: 246, w: 218, h: 25 };
      return this.goalBand(d);
    }

    flyTarget(d) {
      if (this.id === 146) return { x: 172, y: 206 };
      if (this.id === 147) return d?.color === 'parts' ? { x: 288, y: 186 } : { x: 120, y: 196 };
      return { x: 240, y: 185 };
    }

    async onWin() {
      this.checkBuildStep();
      if (this.slotPop.some((v) => v > 0)) await this.tw.wait(0.32);
      await super.onWin();
    }

    update(dt, active) {
      super.update(dt, active);
      for (let i = 0; i < 3; i++) {
        if (this.slotPop[i] > 0) this.slotPop[i] = Math.max(0, this.slotPop[i] - dt);
      }
      if (this.sandbagT > 0) this.sandbagT = Math.max(0, this.sandbagT - dt);
      if (this.barWobbleT > 0) this.barWobbleT = Math.max(0, this.barWobbleT - dt);
      if (this.towShift < this.towTargetShift) {
        this.towShift = Math.min(this.towTargetShift, this.towShift + (30 / 0.6) * dt);
      }
      if (this.slideChunkAnim) {
        this.slideChunkAnim.t += dt;
        if (this.slideChunkAnim.t >= this.slideChunkAnim.dur) this.slideChunkAnim = null;
      }
      if (this.id === 148 && this.walk148T < 1.5) {
        this.walk148T = Math.min(1.5, this.walk148T + dt);
      }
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
      const foot = this.footY;
      const bob1 = Math.sin(this.t * 2.2) * 1.5;
      const bob2 = Math.sin(this.t * 2.6 + 1.2) * 1.2;

      if (this.id === 146) {
        H.scene.drawFig(c, 'small_wreck_plate', 228, 184 + bob2, 7);
        H.scene.drawFig(c, 'small_wreck_pipe', 262, 176 + bob1, 12);
        H.scene.drawFig(c, 'factory_chunk_free', 318, 182 + bob1, 32);
        if (this.slideChunkAnim) {
          const p = clamp(this.slideChunkAnim.t / this.slideChunkAnim.dur);
          c.save(); c.globalAlpha = 1 - p;
          H.scene.drawFig(c, 'small_wreck_pipe', mix(262, 340, p), mix(176, 238, p), 12);
          c.restore();
        }
        if (this.buildStage >= 1) {
          H.scene.drawFig(c, 'sandbag_' + this.buildStage, 172, 226, 30);
        }
        const dImg = this.sandbagT > 0 ? 'daon31_sandbag' : 'daon43_watch_debris';
        H.scene.drawFig(c, dImg, 110, foot, 72);
        return;
      }

      if (this.id === 147) {
        H.scene.drawFig(c, 'small_wreck_plate', 228, 184 + bob2, 7);
        H.scene.drawFig(c, 'small_wreck_pipe', 262, 176 + bob1, 12);
        H.scene.drawFig(c, 'sandbag_3', 172, 226, 30);

        // 뗏목 + 너울 + 큰 조각 (3칸 완료 시 화면 밖으로 사라짐)
        if (this.buildStage < 3 || this.towShift < 89) {
          const sx = this.towShift;
          H.scene.drawFig(c, 'factory_chunk_towed', 336 + sx, 182 + bob1, 32);
          H.scene.drawFig(c, 'raft_3', 290 + sx, 204 + bob2, 20);
          H.scene.drawFig(c, 'neoul43_tow_rope', 284 + sx, 192 + bob2, 62);
        }
        const wob = this.barWobbleT > 0 ? Math.sin(this.t * 32) * 2 : 0;
        H.scene.drawFig(c, 'daon5_bar', 112 + wob, foot, 72);
        return;
      }

      if (this.id === 148) {
        H.scene.drawFig(c, 'sandbag_3', 172, 226, 30);
        H.scene.drawFig(c, 'radio_set_1', 178, 190, 14);
        if (this.walk148T < 1.5) {
          const k = clamp(this.walk148T / 1.5);
          drawSeated(c, 'daon43_sit_sky', 202, 206, 50);
          drawSeated(c, 'neoul43_sit_sky', 228, 206, 48);
          H.scene.drawFig(c, 'nuri43_walk_wave', mix(20, 145, k), foot, 74);
          const sw = Math.floor(this.t * 5) % 2 === 0 ? 'sol31_bomi_walk_1' : 'sol31_bomi_walk_2';
          H.scene.drawFig(c, sw, mix(-20, 96, k), foot, 64);
        } else {
          drawSeated(c, 'daon43_sit_sky', 202, 206, 50);
          drawSeated(c, 'neoul43_sit_sky', 228, 206, 48);
          drawSeated(c, 'sol43_bomi_lap', 254, 206, 48);
          drawSeated(c, 'nuri43_sit_sky', 282, 206, 50);
        }
      }
    }

    // 짓기 단계 막대 (146: 둑, 147: 끌어내기)
    status(c) {
      if (!this.S.buildBar) return;
      const name = T.buildBar[this.id] || '';
      const x = 214, y = 206, w = 140, h = 26;
      panel(c, x, y, w, h, '#c9963a');
      D.text(c, name, x + 10, y + 13, [11.5, 900], '#fff4d8', 'left');
      const sw = 18, sh = 12, gap = 5;
      const sx0 = x + w - 10 - (sw * 3 + gap * 2);
      const sy = y + (h - sh) / 2;
      for (let i = 0; i < 3; i++) {
        const filled = i < this.buildStage;
        const popK = this.slotPop[i] > 0 ? Math.sin((this.slotPop[i] / 0.3) * Math.PI) : 0;
        const sc = 1 + popK * 0.26;
        const cx = sx0 + i * (sw + gap) + sw / 2;
        const cy = sy + sh / 2;
        c.save();
        c.translate(cx, cy);
        c.scale(sc, sc);
        D.rr(c, -sw / 2, -sh / 2, sw, sh, 3);
        c.fillStyle = filled ? '#FFC85A' : '#141a34';
        c.fill();
        c.strokeStyle = filled ? '#fff3c4' : 'rgba(201,150,58,0.65)';
        c.lineWidth = 1.4;
        c.stroke();
        c.restore();
      }
    }

    drawTop(c) {
      super.drawTop(c);
      c.save(); if (this.boardOff) c.translate(this.boardOff.x, this.boardOff.y); // 수정 52: 판이 밀려날 때 판 위 표시도 함께
      const b = H.layout.board, cs = b.cell;
      // 공장 조각 칸(wreck_tile_1~3) 직접 그림
      for (let r = 0; r < this.bd.R; r++) {
        for (let col = 0; col < this.bd.C; col++) {
          const k = this.bd.grid[r][col];
          if (k.debris > 0 && k.look) {
            const im = H.img(k.look);
            if (im) H.drawFit(c, im, b.x + (col + 0.5) * cs, b.y + (r + 0.5) * cs, cs * 0.94, cs * 0.94);
          }
        }
      }
      // 밀려오는 잔해 예고 (파란 테두리 + ‹‹‹ + 왼쪽 위 남은 차례 숫자, #78C8FF)
      if (this.startedMove && this.pendingWreck.length) {
        const pulse = 0.72 + 0.28 * Math.sin(this.t * 8);
        c.save();
        for (const t of this.pendingWreck) {
          const x = b.x + t.c * cs, y = b.y + t.r * cs;
          c.save();
          c.globalAlpha = pulse;
          D.rr(c, x + 2, y + 2, cs - 4, cs - 4, 6);
          c.fillStyle = 'rgba(120,200,255,0.18)'; c.fill();
          c.strokeStyle = '#78C8FF'; c.lineWidth = 2.4; c.stroke();
          D.text(c, '‹‹‹', x + cs * 0.54, y + cs * 0.58, [13, 900], '#78C8FF', 'center');
          c.restore();
          // 왼쪽 위 남은 차례 숫자 배지
          D.rr(c, x + 2, y + 2, 16, 15, 4);
          c.fillStyle = '#142038'; c.fill();
          c.strokeStyle = '#78C8FF'; c.lineWidth = 1.2; c.stroke();
          D.text(c, String(this.pushLeft), x + 10, y + 9.5, [10, 900], '#d8f0ff', 'center');
        }
        c.restore();
      }
      c.restore();
    }
  }

  H.modes.p4ch3 = Part4Ch3;
  H.p4ch3Art = { drawSeated };
})();
