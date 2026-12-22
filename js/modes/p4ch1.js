// 4부 1장 · 제비호의 출격 (스테이지 133~137). [원작] 외 화면 문구는 임시.
(function () {
  const H = window.HG, T = H.text.p4ch1, D = H.ui.draw, base = H.modes.p2.prototype;
  const { panel, clamp, mix } = H.p3ch1Art;

  // 스파크 / 반짝임 그리기 (코드)
  function drawSpark(c, x, y, k, size = 14, color = '#ffe58a') {
    if (k <= 0 || k >= 1) return;
    const a = Math.sin(Math.PI * k);
    const r = size * (0.55 + 0.55 * k);
    c.save();
    c.translate(x, y);
    c.globalAlpha = a;
    c.fillStyle = color;
    c.beginPath();
    for (let i = 0; i < 8; i++) {
      const ang = (i * Math.PI) / 4;
      const rad = i % 2 === 0 ? r : r * 0.28;
      if (i === 0) c.moveTo(Math.cos(ang) * rad, Math.sin(ang) * rad);
      else c.lineTo(Math.cos(ang) * rad, Math.sin(ang) * rad);
    }
    c.closePath();
    c.fill();
    c.restore();
  }

  class Part4Ch1 extends H.modes.PuzzleChapter {
    static boardAt() { return { x: 15, y: 284, cell: 46, rows: 7, cols: 7 }; }
    static prepare(st) {
      Object.assign(st.tools, { x: [247, 291, 335], y: 258, d: 32, teach: null, start: { wrench: 0, pump: 0, shuffle: 0 } });
      if (H.cutinCfg?.toolFace) H.cutinCfg.toolFace[st.id] = st.who + '2_face_1';
    }

    get scene() { return { x: 0, y: 0, w: 360, h: 240 }; }
    get lift() {
      return this.id === 136 ? 64 : 55;
    }
    get footY() { return 228; }

    setupScene() {
      this.id = this.st.id;
      this.hero = { x: 180, foot: this.footY, h: 70, img: '', q: 0 };
      this.crowds = [];
      this.bubbleY = 104;

      // 136판 자재 + 아무 블록 동시 목표
      this.matGot = 0;
      this.anyGot = 0;
      this.matPending = 0;
      this.anyPending = 0;

      // 짓기 단계 막대 (133~136판, 0~3)
      this.buildStage = 0;
      this.slotPop = [0, 0, 0];
      this.sparks = []; // { x, y, t, dur, size }
      this.carryT = 0;  // 134판 다온 판자 들기 0.8초
      this.wonDone = false;

      // 135판 50% 정비 기록 장면 (8-2)
      this.mid135Done = false;
      this.mid135Active = false;
      this.mid135Log = null; // { t, phase: 'in'|'sweep'|'wait', sweepT }
    }

    hintPref(cells, colors) {
      if (this.S.matAny) {
        return this.matGot < this.S.matAny.material && colors.includes('material');
      }
      if (this.S.pair) {
        return colors.some((col) => this.S.pair[col] && (this.received[col] || 0) < this.S.pair[col]);
      }
      return !this.S.any && colors.includes(this.st.block);
    }

    onBoard(name, d) {
      if (name === 'clear' && this.S.matAny) {
        this.launchMatAny('block_' + d.color, d);
        return;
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
      } else {
        super.arrive(f);
      }

      // 133판 블록 도착 시 엔진 작은 불꽃 (0.3초)
      if (this.id === 133) {
        this.sparks.push({ x: 262 + (Math.random() - 0.5) * 14, y: 160 + (Math.random() - 0.5) * 10, t: 0, dur: 0.3, size: 10 });
      }

      this.checkBuildStep();

      // 135판 50% 정비 기록 장면 (8-2, 다시 하기에서는 건너뜀)
      if (this.id === 135 && !this.mid135Done && this.progressK() >= 0.5) {
        this.mid135Done = true;
        if (!this.play.opt.retry) this.runMid135();
      }
    }

    checkBuildStep() {
      if (!this.S.buildBar) return;
      const k = this.progressK();
      const target = k >= 1 ? 3 : k >= 2 / 3 ? 2 : k >= 1 / 3 ? 1 : 0;
      while (this.buildStage < target) {
        this.buildStage++;
        const idx = this.buildStage - 1;
        this.slotPop[idx] = 0.3;
        H.sfx.play('chime');
        if (this.id === 133 && this.buildStage < 3) {
          // 1/3, 2/3 엔진 불꽃 반짝임 (0.4초)
          this.sparks.push({ x: 262, y: 158, t: 0, dur: 0.4, size: 18 });
          this.sparks.push({ x: 250, y: 168, t: 0, dur: 0.4, size: 13 });
        } else if (this.id === 134 && this.buildStage < 3) {
          // 1/3, 2/3 다온 판자 들기 (0.8초)
          this.carryT = 0.8;
        } else if (this.id === 135 && this.buildStage < 3) {
          // 1/3, 2/3 날개 반짝임
          this.sparks.push({ x: 188, y: 176, t: 0, dur: 0.4, size: 18 });
          this.sparks.push({ x: 218, y: 184, t: 0, dur: 0.4, size: 13 });
        }
      }
    }

    async runMid135() {
      this.mid135Active = true;
      this.bd.enabled = false;
      await this.convo(T.cut.mid135, false);
      // 기록판 확대(폭 160, 0.3초 나타남) + 빛줄(좌→우 0.8초) + 다온 대사 없음 0.8초
      this.mid135Log = { t: 0, alpha: 0, sweepK: 0, silent: false };
      await this.tw.to(this.mid135Log, { alpha: 1 }, 0.3);
      await this.tw.to(this.mid135Log, { sweepK: 1 }, 0.8);
      this.mid135Log.silent = true;
      await this.tw.wait(0.8);
      await this.tw.to(this.mid135Log, { alpha: 0 }, 0.25);
      this.mid135Log = null;
      this.mid135Active = false;
      if (!this.ended) this.bd.enabled = true;
    }

    goalDone() {
      if (this.S.matAny) {
        return this.matGot >= this.S.matAny.material && this.anyGot >= this.S.matAny.any;
      }
      if (this.S.pair) {
        return Object.keys(this.S.pair).every((k) => (this.received[k] || 0) >= this.S.pair[k]);
      }
      return this.done() >= this.S.need;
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

    flyTarget(d) {
      if (this.id === 133) return { x: 262, y: 160 };
      if (this.id === 134) return { x: 300, y: 196 };
      if (this.id === 135) return d?.color === 'parts' ? { x: 204, y: 190 } : { x: 155, y: 175 };
      if (this.id === 136) return { x: 222, y: 196 };
      return { x: 332, y: 155 };
    }

    async onWin() {
      this.checkBuildStep();
      // 짓기 단계 칸이 차는 차례와 판 승리가 같으면, 칸이 다 찬 뒤(0.3초) 승리 연출로 감
      if (this.slotPop.some((v) => v > 0)) {
        await this.tw.wait(0.32);
      }
      this.wonDone = true;
      await super.onWin();
    }

    update(dt, active) {
      super.update(dt, active);
      for (let i = 0; i < 3; i++) {
        if (this.slotPop[i] > 0) this.slotPop[i] = Math.max(0, this.slotPop[i] - dt);
      }
      if (this.carryT > 0) this.carryT = Math.max(0, this.carryT - dt);
      for (const sp of this.sparks) sp.t += dt;
      this.sparks = this.sparks.filter((sp) => sp.t < sp.dur);
    }

    drawScene(c) {
      const s = this.scene;
      c.save();
      c.beginPath(); c.rect(s.x, s.y, s.w, s.h); c.clip();

      // 배경
      const bg = H.img(this.st.bg[0]);
      if (bg) {
        const scale = s.w / bg.width;
        c.drawImage(bg, 0, -this.lift, s.w, bg.height * scale);
      }

      this.drawPropsAndActors(c);

      // 137판 새벽빛 (4-2): 남색 덮개 40%→0% + 열린 문 따뜻한 빛 반지름 40→120, 불투명도 15%→45%
      if (this.S.dawnLight) {
        const k = this.progressK();
        const darkA = 0.4 * (1 - k);
        if (darkA > 0.005) {
          c.fillStyle = `rgba(10,15,40,${darkA})`;
          c.fillRect(0, 0, s.w, s.h);
        }
        const rad = mix(40, 120, k);
        const lightA = mix(0.15, 0.45, k);
        const grd = c.createRadialGradient(340, 150, 0, 340, 150, rad + 20);
        grd.addColorStop(0, `rgba(255,200,110,${lightA})`);
        grd.addColorStop(Math.max(0.01, rad / (rad + 20)), `rgba(255,200,110,${lightA * 0.55})`);
        grd.addColorStop(1, 'rgba(255,200,110,0)');
        c.fillStyle = grd;
        c.fillRect(0, 0, s.w, s.h);
      }

      // 반짝임 (133·135)
      for (const sp of this.sparks) {
        drawSpark(c, sp.x, sp.y, sp.t / sp.dur, sp.size);
      }

      c.restore();

      if (this.zoom.k > 0) return;
      c.fillStyle = '#c9963a'; c.fillRect(0, 240, 360, 3);
      if (!this.boardOff) this.status(c);
    }

    drawPropsAndActors(c) {
      const foot = this.footY;
      const stg = this.buildStage;

      // 133: 엔진 정비 (너울)
      if (this.id === 133) {
        const plane = stg >= 3 ? 'swallow_ready' : 'swallow_engine_open';
        H.scene.drawFig(c, plane, 160, 226, 80);
        if (this.wonDone) H.scene.drawFig(c, 'neoul41_wipe_hands', 238, foot, 72);
        else H.scene.drawFig(c, 'neoul41_engine_reach', 238, foot, 78);
        return;
      }

      // 134: 정비대 짓기 (다온)
      if (this.id === 134) {
        H.scene.drawFig(c, 'swallow_ready', 130, 226, 80);
        if (stg >= 1) {
          // 정함: 정비대 높이는 134·135·137판 모두 62로 통일
          H.scene.drawFig(c, 'platform_' + stg, 300, 228, 62);
        }
        if (this.carryT > 0) H.scene.drawFig(c, 'daon41_carry_planks', 232, foot, 76);
        else H.scene.drawFig(c, 'daon41_saw_plank', 232, foot, 56);
        return;
      }

      // 135: 날개 손보기 (다온 + 너울)
      if (this.id === 135) {
        const plane = stg >= 3 ? 'swallow_ready' : 'swallow_wing_check';
        H.scene.drawFig(c, plane, 165, 226, 80);
        H.scene.drawFig(c, 'platform_3', 310, 228, 62);
        if (this.mid135Active) {
          H.scene.drawFig(c, 'daon41_touch_page', 140, foot, 78);
          H.scene.drawFig(c, 'neoul41_show_log', 222, foot, 76);
        } else {
          H.scene.drawFig(c, 'daon41_support_wing', 140, foot, 80);
          // 정함: 135판 너울은 게이지(x 214~354)에 발이 가리지 않게 x 202로 배치
          H.scene.drawFig(c, 'neoul41_check_wing', 202, foot, 56);
        }
        return;
      }

      // 136: 설계도 싸기 (다온, 작업대)
      if (this.id === 136) {
        const tube = stg >= 3 ? 'leather_tube_closed' : 'leather_tube_open';
        H.scene.drawFig(c, tube, 222, 210, 22);
        if (stg >= 2) H.scene.drawFig(c, 'daon41_pack_blueprint', 150, foot, 80);
        else H.scene.drawFig(c, 'daon41_touch_page', 150, foot, 78);
        return;
      }

      // 137: 새벽 기다림 (다온, 정비대 위)
      if (this.id === 137) {
        H.scene.drawFig(c, 'swallow_ready', 150, 226, 80);
        H.scene.drawFig(c, 'platform_3', 290, 228, 62);
        H.scene.drawFig(c, 'leather_tube_closed', 262, 166, 9);
        H.scene.drawFig(c, 'daon41_wait_seated', 292, 172, 44);
      }
    }

    // 4-1. 짓기 단계 막대 (133~136판, x 214, y 206, 폭 140)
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
      // 135판 50% 정비 기록 확대 장면 (8-2)
      if (this.mid135Active) {
        c.save();
        c.fillStyle = 'rgba(6,8,22,0.58)';
        c.fillRect(0, 240, 360, 400);
        if (this.mid135Log && this.mid135Log.alpha > 0.01) {
          const lg = this.mid135Log;
          const im = H.img('maintenance_log');
          c.globalAlpha = lg.alpha;
          if (im) {
            const w = 160, h = w * im.height / im.width;
            const lx = 180 - w / 2, ly = 360 - h / 2;
            c.save();
            D.rr(c, lx - 6, ly - 6, w + 12, h + 12, 10);
            c.fillStyle = 'rgba(14,18,40,0.92)'; c.fill();
            c.strokeStyle = '#c9963a'; c.lineWidth = 2; c.stroke();
            c.drawImage(im, lx, ly, w, h);
            // 다온 손끝이 지나가는 듯한 옅은 빛줄 (좌→우 0.8초)
            if (lg.sweepK > 0 && lg.sweepK < 1) {
              const gx = lx + w * lg.sweepK;
              const grad = c.createLinearGradient(gx - 26, ly, gx + 26, ly);
              grad.addColorStop(0, 'rgba(255,235,175,0)');
              grad.addColorStop(0.5, 'rgba(255,235,175,0.55)');
              grad.addColorStop(1, 'rgba(255,235,175,0)');
              c.fillStyle = grad;
              c.fillRect(lx, ly + h * 0.32, w, h * 0.24);
            }
            c.restore();
          }
          // 다온(5) 대사 없음 0.8초 표정 표시
          if (lg.silent && H.p2) {
            const fx = 66, fy = 516;
            H.p2.drawFace(c, 'daon', 5, fx, fy, 52, false);
            D.text(c, '다온', fx + 38, fy + 4, [13, 900], '#f5d98a', 'left');
          }
        }
        c.restore();
      }
    }
  }

  H.modes.p4ch1 = Part4Ch1;
  H.p4ch1Art = { drawSpark };
})();
