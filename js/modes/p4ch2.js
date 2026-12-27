// 4부 2장 · 붙잡힌 목소리 (스테이지 138~145). [원작]·[확정] 외 화면 문구는 임시.
(function () {
  const H = window.HG, T = H.text.p4ch2, D = H.ui.draw, base = H.modes.p2.prototype;
  const { panel, bar, clamp, mix } = H.p3ch1Art;

  // 장면 속 소리 나는 물건에서 아래로 흐르는 회색 빛 (코드, #C8CDD8, 35%, 일렁임)
  function drawGrayStream(c, ox, oy, t, alpha = 1) {
    if (alpha <= 0.01) return;
    c.save();
    c.globalAlpha *= alpha;
    const sway = Math.sin(t * 2.4) * 5;
    const grd = c.createLinearGradient(ox, oy, ox + sway, 240);
    grd.addColorStop(0, 'rgba(200,205,216,0.42)');
    grd.addColorStop(0.6, 'rgba(200,205,216,0.24)');
    grd.addColorStop(1, 'rgba(200,205,216,0.06)');
    c.fillStyle = grd;
    c.beginPath();
    c.moveTo(ox - 10, oy);
    c.lineTo(ox + 10, oy);
    c.lineTo(ox + 34 + sway, 240);
    c.lineTo(ox - 34 + sway, 240);
    c.closePath();
    c.fill();
    c.restore();
  }

  // 회색 빛 바닥 (144~145판 격납고 바닥 y 222~240)
  function drawFloorGray(c, t, alpha = 1) {
    if (alpha <= 0.01) return;
    c.save();
    c.globalAlpha *= alpha;
    const grd = c.createLinearGradient(0, 218, 0, 240);
    grd.addColorStop(0, 'rgba(200,205,216,0)');
    grd.addColorStop(0.45, `rgba(200,205,216,${0.26 + 0.08 * Math.sin(t * 2.5)})`);
    grd.addColorStop(1, 'rgba(170,178,195,0.48)');
    c.fillStyle = grd;
    c.fillRect(0, 218, 360, 22);
    c.restore();
  }

  class Part4Ch2 extends H.modes.PuzzleChapter {
    static boardAt() { return { x: 15, y: 284, cell: 46, rows: 7, cols: 7 }; }
    static prepare(st) {
      Object.assign(st.tools, { x: [247, 291, 335], y: 258, d: 32, teach: null, start: { wrench: 0, pump: 0, shuffle: 0 } });
      if (H.cutinCfg?.toolFace) H.cutinCfg.toolFace[st.id] = st.who + '2_face_1';
    }

    get scene() { return { x: 0, y: 0, w: 360, h: 240 }; }
    get lift() {
      return ({ 138: 112, 139: 112, 140: 57, 141: 57, 142: 52, 143: 52, 144: 62, 145: 62 })[this.id] ?? 62;
    }
    get footY() {
      return ({ 138: 228, 139: 228, 140: 232, 141: 232, 142: 232, 143: 232, 144: 230, 145: 230 })[this.id] ?? 230;
    }

    setupScene() {
      this.id = this.st.id;
      this.hero = { x: 180, foot: this.footY, h: 70, img: '', q: 0 };
      this.crowds = [];
      this.bubbleY = 104;
      this.critical = false;

      const rep = this.S.replica || {};
      this.wave = rep.start || 0;
      this.riseLeft = rep.rise || 0;
      this.releaseCharge = 0;
      this.startedMove = false;
      this.warnedWave = false;
      this.releaseFxT = 0;
      this.tuneT = 0;
      this.lookBackT = 0;
      this.submergedRespawns = [];
      this.respawnFlashes = []; // { r, c, t, dur }

      // 144판 등불 네 면
      this.lanternDone = new Set();
      this.lanternLit = this.id === 145 ? 4 : 0;
      this.lanternQueue = [];
      this.lanternTimer = 0;

      // 145판 25% 금빛 줄기 (0.8초)
      this.lightBeam145 = null;
      this.cleared145 = false;
    }

    isSubmerged(r) {
      return this.wave > 0 && r >= this.bd.R - this.wave;
    }

    hintPref(cells, colors) {
      // 마른 칸 우선
      if (this.wave > 0 && cells.every(([r]) => this.isSubmerged(r))) return false;
      const rep = this.S.replica;
      if (rep && rep.releaseBlock && this.wave >= 3 && colors.includes(rep.releaseBlock)) return true;
      if (this.S.pair) {
        return colors.some((col) => this.S.pair[col] && (this.received[col] || 0) < this.S.pair[col]);
      }
      return !this.S.any && colors.includes(this.st.block);
    }

    onBoard(name, d) {
      if (name === 'clear') {
        if (this.isSubmerged(d.r)) {
          // 잠긴 칸: 목표·놓아주기 세지 않고 같은 색으로 다시 생김 (이번 차례 연쇄 제외)
          this.submergedRespawns.push([d.r, d.c, d.color]);
          this.respawnFlashes.push({ r: d.r, c: d.c, t: 0, dur: 0.4 });
          return;
        }
        const rep = this.S.replica;
        if (rep && rep.releaseBlock && d.color === rep.releaseBlock) {
          this.releaseCharge++;
        }
        if (this.id === 140) this.tuneT = 0.8;
      }
      super.onBoard(name, d);
      if (name === 'moved') this.onMoveDone();
    }

    arrive(f) {
      super.arrive(f);
      // 144판: 한 색 목표 완료마다 등불 유리 한 칸 켜짐 + 물결 -1
      if (this.id === 144 && this.S.pair) {
        for (const col of Object.keys(this.S.pair)) {
          if ((this.received[col] || 0) >= this.S.pair[col] && !this.lanternDone.has(col)) {
            this.lanternDone.add(col);
            this.lanternQueue.push(col);
          }
        }
      }
      // 145판: 25%에서 금빛 줄기가 내려와 물결 모두 걷음
      if (this.id === 145 && !this.cleared145 && this.progressK() >= 0.25) {
        this.cleared145 = true;
        this.lightBeam145 = { t: 0, dur: 0.8 };
        this.wave = 0;
        H.sfx.play('chime');
      }
    }

    onMoveDone() {
      this.startedMove = true;

      // 잠긴 칸 같은 색 복원 (이번 차례 연쇄 종료 뒤)
      if (this.submergedRespawns.length) {
        for (const [r, c, col] of this.submergedRespawns) {
          if (this.isSubmerged(r)) {
            const cell = this.bd.cell(r, c);
            if (cell && cell.b) { cell.b.color = col; cell.b.sp = null; }
          }
        }
        this.submergedRespawns = [];
      }

      const rep = this.S.replica;
      if (!rep || !rep.rise || this.critical || this.goalDone()) return;

      // 1) 놓아 주기 내려감 먼저 (§11)
      if (rep.release) {
        while (this.releaseCharge >= rep.release) {
          this.releaseCharge -= rep.release;
          if (this.wave > 0) this.wave--;
          this.releaseFxT = 0.4;
          H.sfx.play('chime');
        }
      }

      // 2) 물결 차오름 나중
      this.riseLeft--;
      if (this.riseLeft <= 0) {
        this.wave++;
        this.riseLeft = rep.rise;
        H.sfx.play('rumble');
        if (this.wave === 4 && !this.warnedWave && T.warnWave[this.id]) {
          this.warnedWave = true;
          this.say2(T.warnWave[this.id], 1.8, false);
        }
        if (this.wave >= 5) {
          this.critical = true;
        }
      }
    }

    goalDone() {
      if (this.S.pair) {
        return Object.keys(this.S.pair).every((k) => (this.received[k] || 0) >= this.S.pair[k]);
      }
      return this.done() >= this.S.need;
    }

    checkResult() {
      if (this.critical) return 'fail';
      return super.checkResult();
    }

    missionDef() {
      const d = base.missionDef.call(this), card = T.cards[this.id];
      d.card = () => card;
      d.tip = () => card.failSub;
      d.near = () => card.fail;
      d.people = null;
      d.labelAt = { x: 8, y: 246, w: 218, h: 25 };
      const res = this.goalBand(d);
      // 144판 네 블록 목표 막대 (작게 나란히)
      if (this.id === 144 && this.S.pair) {
        const keys = ['material', 'parts', 'medical', 'energy'];
        res.drawGoalBand = (ctx, R) => {
          const items = keys.map((k) => {
            const cur = Math.min(this.received[k] || 0, this.S.pair[k]);
            const need = this.S.pair[k];
            return { icon: k, text: `${cur}/${need}`, color: cur >= need ? '#7fff94' : '#fff4da' };
          });
          H.goalDraw.drawGoalItems(ctx, R, items);
        };
      }
      return res;
    }

    flyTarget() {
      if (this.id === 138 || this.id === 139) return { x: 60, y: 200 };
      if (this.id === 140 || this.id === 141) return { x: 245, y: 120 };
      if (this.id === 142 || this.id === 143) return { x: 318, y: 196 };
      return { x: 180, y: 96 };
    }

    update(dt, active) {
      super.update(dt, active);
      if (this.releaseFxT > 0) this.releaseFxT = Math.max(0, this.releaseFxT - dt);
      if (this.tuneT > 0) this.tuneT = Math.max(0, this.tuneT - dt);
      if (this.lookBackT > 0) this.lookBackT = Math.max(0, this.lookBackT - dt);
      for (const fl of this.respawnFlashes) fl.t += dt;
      this.respawnFlashes = this.respawnFlashes.filter((fl) => fl.t < fl.dur);

      // 144판 동시 완료 시 0.3초 간격으로 등불 유리 켜기 (§11)
      if (this.lanternQueue.length) {
        this.lanternTimer -= dt;
        if (this.lanternTimer <= 0) {
          this.lanternQueue.shift();
          this.lanternLit = Math.min(4, this.lanternLit + 1);
          const drop = (this.S.replica && this.S.replica.lanternDrop) || 1;
          if (this.wave > 0) this.wave = Math.max(0, this.wave - drop);
          this.releaseFxT = 0.4;
          this.lookBackT = 1.0;
          this.lanternTimer = 0.3;
          H.sfx.play('chime');
        }
      }
      if (this.lightBeam145) {
        this.lightBeam145.t += dt;
        if (this.lightBeam145.t >= this.lightBeam145.dur) this.lightBeam145 = null;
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

      // 145판 금빛 줄기 (0.8초)
      if (this.lightBeam145) {
        const p = clamp(this.lightBeam145.t / this.lightBeam145.dur);
        const a = Math.sin(Math.PI * p) * 0.72;
        const grd = c.createLinearGradient(180, 0, 180, 240);
        grd.addColorStop(0, `rgba(255,235,150,${a})`);
        grd.addColorStop(1, `rgba(255,210,95,${a * 0.3})`);
        c.fillStyle = grd;
        c.beginPath();
        c.moveTo(145, 0); c.lineTo(215, 0); c.lineTo(310, 240); c.lineTo(50, 240); c.closePath();
        c.fill();
      }

      c.restore();

      if (this.zoom.k > 0) return;
      c.fillStyle = '#c9963a'; c.fillRect(0, 240, 360, 3);
      if (!this.boardOff) this.status(c);
    }

    drawPropsAndActors(c) {
      const foot = this.footY;
      const grayA = this.releaseFxT > 0 ? clamp(1 - this.releaseFxT / 0.4) : 1;

      if (this.id === 138 || this.id === 139) {
        H.scene.drawFig(c, 'father_radio', 60, 214, 26);
        drawGrayStream(c, 60, 198, this.t, grayA);
        H.scene.drawFig(c, 'sol42_listen_kneel', 104, foot, 58);
        return;
      }
      if (this.id === 140 || this.id === 141) {
        drawGrayStream(c, 262, 80, this.t, grayA);
        const img = (this.id === 141 || this.tuneT > 0) ? 'neoul42_tune_desk' : 'neoul42_hear_speaker';
        H.scene.drawFig(c, img, 210, foot, 66);
        return;
      }
      if (this.id === 142 || this.id === 143) {
        drawGrayStream(c, 320, 196, this.t, grayA);
        H.scene.drawFig(c, 'nuri42_sit_listen', 232, foot, 56);
        H.scene.drawFig(c, 'bomi42_hold_badge', 262, 214, 30);
        return;
      }
      if (this.id === 144 || this.id === 145) {
        const lanKey = 'return_lantern_' + (1 + clamp(this.lanternLit, 0, 4));
        H.scene.drawFig(c, lanKey, 180, 120, 58);
        if (this.id === 144 || this.wave > 0) drawFloorGray(c, this.t, grayA);
        H.scene.drawFig(c, 'neoul2_lookup', 40, foot, 78);
        H.scene.drawFig(c, 'sol42_lookup_hope', 88, foot, 64);
        if (this.id === 144) {
          const dImg = this.lookBackT > 0 ? 'daon42_ladder_look_back' : 'daon42_open_lantern';
          H.scene.drawFig(c, dImg, 208, foot, 96);
        } else {
          H.scene.drawFig(c, 'daon42_lantern_tears', 206, foot, 78);
        }
        H.scene.drawFig(c, 'nuri42_bomi_lookup', 300, foot, 72);
        // 정비반장 오른쪽에서 왼쪽을 봄
        const cim = H.img('chief_crossed');
        if (cim) {
          const ch = 76, cw = ch * cim.width / cim.height;
          c.save(); c.translate(340, foot); c.scale(-1, 1);
          c.drawImage(cim, -cw / 2, -ch, cw, ch); c.restore();
        }
      }
    }

    // 장면 게이지 (138~143: 놓아 주기 막대 / 144: 등불 4칸 막대)
    status(c) {
      const rep = this.S.replica;
      if (!rep) return;
      if (rep.lantern) {
        const x = 214, y = 206, w = 140, h = 26;
        panel(c, x, y, w, h, '#c9963a');
        D.text(c, T.gaugeLantern, x + 10, y + 13, [11.5, 900], '#fff4d8', 'left');
        const cols = [
          ['material', '#E65A46'],
          ['parts', '#96C8FF'],
          ['medical', '#78DC8C'],
          ['energy', '#FFD25A'],
        ];
        const bw = 18, bh = 11, gap = 4;
        const bx0 = x + w - 10 - (bw * 4 + gap * 3);
        const by = y + (h - bh) / 2;
        cols.forEach(([k, col], i) => {
          const pct = clamp((this.received[k] || 0) / (this.S.pair[k] || 1));
          const bx = bx0 + i * (bw + gap);
          D.rr(c, bx, by, bw, bh, 3);
          c.fillStyle = '#141a34'; c.fill();
          if (pct > 0) {
            D.rr(c, bx, by, Math.max(3, bw * pct), bh, 3);
            c.fillStyle = col; c.fill();
          }
          D.rr(c, bx, by, bw, bh, 3);
          c.strokeStyle = pct >= 1 ? '#fff6c8' : 'rgba(201,150,58,0.65)';
          c.lineWidth = 1.2; c.stroke();
        });
      } else if (rep.release) {
        const x = 214, y = 206, w = 140, h = 26;
        const col = rep.barColor || '#FFD25A';
        panel(c, x, y, w, h, col);
        D.text(c, T.gaugeRelease, x + 9, y + 13, [11, 900], '#fff4d8', 'left');
        bar(c, x + 64, y + 9, 66, 8, clamp(this.releaseCharge / rep.release), col);
      }
    }

    drawTop(c) {
      super.drawTop(c);
      c.save(); if (this.boardOff) c.translate(this.boardOff.x, this.boardOff.y); // 수정 52: 판이 밀려날 때 판 위 표시도 함께
      const b = H.layout.board, cs = b.cell, bw = cs * this.bd.C, bh = cs * this.bd.R;
      const rep = this.S.replica;

      // 1) 회색 복제 물결 (판 아래 wave줄)
      if (this.wave > 0) {
        const wh = this.wave * cs;
        const wy = b.y + bh - wh;
        c.save();
        c.beginPath(); c.rect(b.x, b.y, bw, bh); c.clip();
        c.fillStyle = 'rgba(120,128,145,0.65)';
        c.beginPath();
        c.moveTo(b.x, wy);
        for (let i = 0; i <= 14; i++) {
          const px = b.x + (bw * i) / 14;
          const py = wy + Math.sin(this.t * 3 + i * 0.9) * 2.5;
          c.lineTo(px, py);
        }
        c.lineTo(b.x + bw, b.y + bh);
        c.lineTo(b.x, b.y + bh);
        c.closePath();
        c.fill();

        // 밝은 회색 윗선 물결
        c.strokeStyle = 'rgba(225,232,245,0.88)';
        c.lineWidth = 2;
        c.beginPath();
        for (let i = 0; i <= 14; i++) {
          const px = b.x + (bw * i) / 14;
          const py = wy + Math.sin(this.t * 3 + i * 0.9) * 2.5;
          if (i === 0) c.moveTo(px, py); else c.lineTo(px, py);
        }
        c.stroke();

        // 안쪽 옅은 물결 무늬
        c.strokeStyle = 'rgba(225,232,245,0.22)';
        c.lineWidth = 1.2;
        for (let row = 1; row < this.wave; row++) {
          const ry = wy + row * cs * 0.85;
          c.beginPath();
          for (let i = 0; i <= 10; i++) {
            const px = b.x + (bw * i) / 10;
            const py = ry + Math.sin(this.t * 2.2 + i * 1.1 + row) * 2;
            if (i === 0) c.moveTo(px, py); else c.lineTo(px, py);
          }
          c.stroke();
        }
        c.restore();
      }

      // 잠긴 칸 다시 생김 잔물결 표시
      for (const fl of this.respawnFlashes) {
        const p = clamp(fl.t / fl.dur);
        const cx = b.x + (fl.c + 0.5) * cs, cy = b.y + (fl.r + 0.5) * cs;
        c.save();
        c.strokeStyle = `rgba(230,236,248,${1 - p})`;
        c.lineWidth = 2;
        c.beginPath(); c.arc(cx, cy, cs * (0.2 + 0.32 * p), 0, Math.PI * 2); c.stroke();
        c.restore();
      }

      // 놓아 주기 시 회색 걷힘 반짝임 (0.4초)
      if (this.releaseFxT > 0) {
        const p = clamp(this.releaseFxT / 0.4);
        c.save();
        c.fillStyle = `rgba(255,244,200,${0.22 * p})`;
        c.fillRect(b.x, b.y, bw, bh);
        c.restore();
      }

      // 2) 다음 차오름 예고 (첫 이동 뒤부터, 145판 물결 걷힌 뒤엔 안 보임)
      if (this.startedMove && rep && rep.rise && this.wave < 5) {
        const nextRowY = b.y + (this.bd.R - this.wave - 1) * cs;
        c.save();
        c.setLineDash([5, 4]);
        c.strokeStyle = this.riseLeft === 1 ? '#ffffff' : 'rgba(235,240,250,0.82)';
        c.lineWidth = 2;
        c.beginPath(); c.moveTo(b.x + 2, nextRowY); c.lineTo(b.x + bw - 2, nextRowY); c.stroke();
        c.setLineDash([]);

        const blink = this.riseLeft === 1 ? (0.65 + 0.35 * Math.sin(this.t * 14)) : 1;
        c.globalAlpha = blink;
        const bx = b.x + bw - 54, by = nextRowY - 19;
        D.rr(c, bx, by, 52, 17, 5);
        c.fillStyle = this.riseLeft === 1 ? '#e8eef8' : 'rgba(20,26,48,0.9)';
        c.fill();
        c.strokeStyle = '#ffffff'; c.lineWidth = 1.2; c.stroke();
        D.text(c, `▲ ${this.riseLeft}차례`, bx + 26, by + 8.5, [10, 900], this.riseLeft === 1 ? '#182038' : '#ffffff', 'center');
        c.restore();
      }
      c.restore();
    }
  }

  H.modes.p4ch2 = Part4Ch2;
  H.p4ch2Art = { drawGrayStream, drawFloorGray };
})();
