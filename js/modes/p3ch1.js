// 3부 1장 · 방패가 올 때까지 (스테이지 90~100). [원작] 표시 외 화면 문구는 임시.
(function () {
  const H = window.HG, T = H.text.p3ch1, D = H.ui.draw, base = H.modes.p2.prototype;
  const clamp = (x) => Math.max(0, Math.min(1, x));
  const mix = (a, b, k) => a + (b - a) * clamp(k);
  const frame = (t, d = 0.2) => 1 + (Math.floor(t / d) % 2);
  const { pick } = H.util;

  // 잘라 낸 그림 + 타원 소프트 마스크 캐시 (원본 assets/ 파일은 건드리지 않음)
  const cropCache = {};
  function softCrop(name, rect, blurPx) {
    const im = H.img(name);
    if (!im) return null;
    const key = name + '_' + rect.join('_');
    if (cropCache[key] && cropCache[key].src === im) return cropCache[key].cv;
    const [sx, sy, sw, sh] = H.crop(name, rect);
    const w = Math.max(2, Math.round(sw)), h = Math.max(2, Math.round(sh));
    const cv = document.createElement('canvas');
    cv.width = w; cv.height = h;
    const g = cv.getContext('2d');
    g.drawImage(im, sx, sy, sw, sh, 0, 0, w, h);
    // 가장자리를 둥글고 흐리게 (타원 마스크, 흐림 효과)
    g.globalCompositeOperation = 'destination-in';
    g.save();
    g.translate(w / 2, h / 2);
    g.scale(w / 2, h / 2);
    const grad = g.createRadialGradient(0, 0, 0, 0, 0, 1);
    grad.addColorStop(0, 'rgba(0,0,0,1)');
    grad.addColorStop(0.58, 'rgba(0,0,0,0.94)');
    grad.addColorStop(0.84, 'rgba(0,0,0,0.35)');
    grad.addColorStop(1, 'rgba(0,0,0,0)');
    g.fillStyle = grad;
    g.beginPath(); g.arc(0, 0, 1, 0, Math.PI * 2); g.fill();
    g.restore();
    cropCache[key] = { src: im, cv };
    return cv;
  }

  function bar(c, x, y, w, h, k, col) {
    c.save();
    D.rr(c, x, y, w, h, h / 2); c.fillStyle = '#121529'; c.fill();
    c.save(); c.clip(); c.fillStyle = col; c.fillRect(x, y, w * clamp(k), h); c.restore();
    c.strokeStyle = '#fff6db'; c.lineWidth = 1; c.stroke();
    c.restore();
  }

  function panel(c, x, y, w, h, color = '#c9963a') {
    c.save();
    D.rr(c, x, y, w, h, 7); c.fillStyle = '#17172b'; c.fill();
    c.strokeStyle = color; c.lineWidth = 1.7; c.stroke();
    c.restore();
  }

  function meter(c, name, value, col) {
    panel(c, 214, 206, 140, 26);
    D.text(c, name, 223, 219, [12, 900], '#fff4d8', 'left');
    bar(c, 275, 215, 70, 8, value / 100, col);
  }

  // 3부 1장 공용 무전 창 (인물 얼굴, 기체 그림, 또는 폭풍눈 지직거림)
  function radioBox(c, opt, x, y, w, h, t) {
    const { who, img, crop, color, line, staticOnly } = opt;
    panel(c, x, y, w, h, color);
    const big = h > 60;
    const pad = 6;
    const iconBox = staticOnly ? 0 : h - 8;
    if (!staticOnly) {
      const ix = x + pad + iconBox / 2, iy = y + h / 2;
      if (crop) {
        const cv = softCrop(crop.name, crop.rect, 4);
        if (cv) H.drawFit(c, cv, ix, iy, iconBox, iconBox);
      } else if (img && H.has(img)) {
        H.drawFit(c, H.img(img), ix, iy, iconBox, iconBox);
      }
    } else {
      // 폭풍눈: 아이콘 없이 지직거리는 무전 창
      c.save();
      D.rr(c, x + 2, y + 2, w - 4, h - 4, 6); c.clip();
      for (let i = 0; i < 14; i++) {
        c.fillStyle = i % 2 ? 'rgba(180,145,255,0.18)' : 'rgba(255,255,255,0.10)';
        const sy = y + ((i * 19 + Math.floor((t || 0) * 28) * 7) % h);
        c.fillRect(x + 2, sy, w - 4, 1.5);
      }
      c.restore();
    }
    const tx = staticOnly ? x + 12 : x + pad + iconBox + 8;
    const tw = w - (tx - x) - 10;
    D.text(c, who, tx, y + (big ? 16 : 12), [big ? 13 : 10, 900], color, 'left');
    c.save();
    const fsz = big ? 13 : 11;
    c.font = '800 ' + fsz + 'px ' + H.ui.font;
    H.p2.wrap(c, line, tw).forEach((s, i) => {
      D.text(c, s, tx, y + (big ? 38 : 26) + i * (big ? 17 : 13), [fsz, 800], '#fff6d8', 'left');
    });
    c.restore();
  }

  // 그림자 요새 & 원본 방패별 그리기 (3-1, 4-4)
  function drawShadowFort(c, t, eyeGlow, shakeAmt) {
    const cv = softCrop('news_shadow_shield', [820, 0, 852, 400], 6);
    if (!cv) return { ex: 269, ey: 90 };
    const w = 165, h = w * cv.height / cv.width;
    const bob = 3 * Math.sin(t * 1.8);
    const sx = shakeAmt && window.HG.settings.get('shake') ? (Math.sin(t * 65) * 4 * shakeAmt) : 0;
    const x = 190 + sx, y = 46 + bob;
    c.save();
    c.drawImage(cv, x, y, w, h);
    const ex = x + w * 0.29, ey = y + h * 0.42;
    if (eyeGlow > 0) {
      c.globalAlpha = clamp(eyeGlow);
      const g = c.createRadialGradient(ex, ey, 2, ex, ey, 24);
      g.addColorStop(0, '#fff5f0');
      g.addColorStop(0.35, '#ff3528');
      g.addColorStop(1, 'rgba(255,40,30,0)');
      c.fillStyle = g;
      c.beginPath(); c.arc(ex, ey, 24, 0, Math.PI * 2); c.fill();
    }
    c.restore();
    return { ex, ey };
  }

  function drawOrigShield(c, t, beamT) {
    const cv = softCrop('news_shield_return', [150, 120, 630, 310], 6);
    if (!cv) return;
    const w = 150, h = w * cv.height / cv.width;
    const bob = 2.5 * Math.sin(t * 1.6 + 1);
    const x = 14, y = 50 + bob;
    c.save();
    if (beamT > 0) {
      const k = clamp(beamT / 0.3);
      const g = c.createLinearGradient(x + w / 2, y + h * 0.6, 180, 290);
      g.addColorStop(0, 'rgba(255,232,128,' + (0.65 * k) + ')');
      g.addColorStop(1, 'rgba(255,215,96,0)');
      c.fillStyle = g;
      c.beginPath();
      c.moveTo(x + w * 0.3, y + h * 0.65);
      c.lineTo(x + w * 0.7, y + h * 0.65);
      c.lineTo(320, 295);
      c.lineTo(40, 295);
      c.closePath();
      c.fill();
    }
    c.drawImage(cv, x, y, w, h);
    c.restore();
  }

  // 12-1: 작은 방패 아이콘 (파란 원 안에 흰 방패 모양, 지름 d)
  function drawShieldIcon(c, cx, cy, d) {
    const r = d / 2;
    c.save();
    c.translate(cx, cy);
    c.beginPath(); c.arc(0, 0, r, 0, Math.PI * 2);
    c.fillStyle = '#2579d6'; c.fill();
    c.lineWidth = 1.4; c.strokeStyle = '#d6f0ff'; c.stroke();
    // 흰 방패 모양
    const s = r * 0.62;
    c.beginPath();
    c.moveTo(0, -s);
    c.lineTo(s * 0.85, -s * 0.55);
    c.lineTo(s * 0.72, s * 0.25);
    c.quadraticCurveTo(0, s * 1.05, 0, s * 1.05);
    c.quadraticCurveTo(0, s * 1.05, -s * 0.72, s * 0.25);
    c.lineTo(-s * 0.85, -s * 0.55);
    c.closePath();
    c.fillStyle = '#ffffff'; c.fill();
    c.restore();
  }

  H.p3ch1Art = { softCrop, bar, panel, meter, radioBox, drawShadowFort, drawOrigShield, drawShieldIcon, frame, clamp, mix };

  const LAMP_XS = [49, 114, 180, 246, 311];
  const LAMP_Y = 86; // 정함: p3c1_tunnel_1 천장 등 5개 전구 중앙 좌표

  class P3Ch1 extends H.modes.PuzzleChapter {
    static boardAt() { return { x: 15, y: 284, cell: 46, rows: 7, cols: 7 }; }
    static prepare(st) {
      Object.assign(st.tools, { x: [247, 291, 335], y: 258, d: 32, teach: null });
      if (H.cutinCfg?.toolFace) H.cutinCfg.toolFace[st.id] = st.who + '2_face_1';
    }
    get scene() { return { x: 0, y: 0, w: 360, h: 240 }; }
    // 정함: 941×1672 배경의 도로/바닥을 장면 y=226에 맞추기 위한 올리기 값
    get lift() {
      if (this.id === 95) return 68;
      if (this.id === 96 || this.id === 97) return 56;
      return 84;
    }

    setupScene() {
      this.id = this.st.id;
      this.hero = { x: 180, foot: 226, h: 74, img: '', q: 0 };
      this.crowds = [];
      this.bubbleY = 104;
      this.wall = this.S.wall != null ? this.S.wall : null;
      this.critical = false;
      this.trips = [];
      this.delivered = 0;
      this.auxGot = { material: 0, parts: 0, medical: 0, energy: 0 };
      this.lampsLit = 0;
      this.lampGlow = [0, 0, 0, 0, 0];
      this.ceilingDust = 0;
      // 내려오는 방패 (100판)
      this.shieldRows = 0;
      this.shieldProg = 0;
      this.shieldBeamT = 0;
      // 포격 상태 (92~100판)
      this.shells = []; // 활성 조준 원 목록
      this.lastBooms = []; // 방금 터진 3×3 영역 (겹침 방지)
      this.nextShellAt = this.S.shellGap ? this.S.shellGap - 1 : Infinity;
      this.pauseShells = 0;
      this.shellFx = [];
      this.fortShake = 0;
      this.eyeBlink = 0;
      this.shellBusy = false;
      // 편대 지원 (98판)
      this.fleet = null;
      this.fleetDone = false;
      // 위험 순간 말풍선 1회 플래그
      this.warnedAim = false;
      this.warnedBoom = false;
      this.warnedWall = false;
      this.warnedTwo = false;
      this.warnedBarrier = false;
      this.barrierPauseT = 0;
      // 판 셀 커스텀 그리기 (돌무더기 hot/cold + 방벽 칸 파란 테두리)
      this.bd.cellLook = (ctx, k, x, y, cs, t) => this.drawP3Cell(ctx, k, x, y, cs, t);
      this.alarmOn = false;
      this.nuriCallT = 0;
      this.leverT = 0;
      this.solX = 42;
      this.heartT = 0;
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
      const barrierExtra = this.S.barrierCell ? {
        w: 36,
        draw: (ctx, rx, cy) => {
          drawShieldIcon(ctx, rx + 7, cy, 14);
          D.text(ctx, this.barrierCount() + '/3', rx + 17, cy + 0.5, [11, 900], '#8cd4ff', 'left');
        },
      } : null;

      if (this.S.survive) {
        d.goalIcon = (ctx, x, y, s) => gd.drawBlock(ctx, 'material', x, y, s);
        d.label = () => ['버티기', String(this.movesLeft())];
        d.drawGoalBand = (ctx, R) => {
          const left = this.movesLeft();
          const items = [{ text: '버티기 ' + left, color: left <= 5 ? '#ff9d8c' : '#fff4da' }];
          if (this.id === 98) {
            items.push({ icon: 'material', text: String(this.auxGot.material) });
            items.push({ icon: 'parts', text: String(this.auxGot.parts) });
          } else {
            const sum = this.auxGot.material + this.auxGot.parts + this.auxGot.medical + this.auxGot.energy;
            items.push({ icon: 'material', text: String(this.auxGot.material) });
            items.push({ icon: 'any', text: String(sum) });
          }
          gd.drawGoalItems(ctx, R, items, barrierExtra);
        };
        return d;
      }
      if (this.S.shield) {
        d.goalIcon = (ctx, x, y, s) => gd.drawAnyBlocks(ctx, x, y, s);
        d.label = () => ['방패', this.shieldRows + '/' + this.S.shield + '줄'];
        d.drawGoalBand = (ctx, R) => {
          gd.drawGoalItems(ctx, R, [{ icon: 'any', text: '방패 ' + this.shieldRows + '/' + this.S.shield + '줄', color: '#ffe89c' }]);
        };
        return d;
      }
      if (this.id === 96) {
        const res = this.goalBand(d);
        res.drawGoalBand = (ctx, R) => {
          const e = this.received.energy || 0, p = this.received.parts || 0;
          const items = [
            { text: T.lampLabel + ' ' + this.lampsLit + '/5', color: '#ffe89c' },
            { icon: 'energy', text: e + '/' + this.S.pair.energy, color: e >= this.S.pair.energy ? '#7fff94' : '#fff4da' },
            { icon: 'parts', text: p + '/' + this.S.pair.parts, color: p >= this.S.pair.parts ? '#7fff94' : '#fff4da' },
          ];
          gd.drawGoalItems(ctx, R, items);
        };
        return res;
      }
      d.label = () => [card.goal, (this.kind === 'rescue' ? this.got : this.done()) + '/' + this.S.need];
      const res = this.goalBand(d);
      if (barrierExtra) {
        res.drawGoalBand = (ctx, R) => {
          gd.drawGoalItems(ctx, R, [{ icon: this.st.block, text: this.done() + '/' + this.S.need }], barrierExtra);
        };
      }
      return res;
    }

    goalDone() {
      if (this.S.survive) return this.movesLeft() <= 0 && !this.critical && this.wall > 0 && !this.pendingFire();
      if (this.S.shield) return this.shieldRows >= this.S.shield;
      return super.goalDone();
    }

    progressK() {
      if (this.S.survive) return clamp(this.used / this.S.moves);
      if (this.S.shield) return clamp((this.shieldRows + this.shieldProg / this.S.perRow) / this.S.shield);
      if (this.kind === 'rescue') return clamp(this.got / this.S.need);
      return super.progressK();
    }

    pendingFire() {
      return this.shells.some((a) => !a.done && a.fire);
    }

    locked() {
      return !!(this.shellBusy || this.barrierPauseT > 0 || (this.fleet && this.fleet.t < 1.5) || this.trips.length || this.jobs.length || this.pend);
    }

    pointer(...args) {
      return this.locked() || super.pointer(...args);
    }

    judge() {
      if (this.bd.busy || this.shellBusy || this.pend || this.jobs.length || (this.fleet && this.fleet.t < 1.5)) return null;
      if (this.critical) return 'fail';
      if (this.S.survive) {
        if (this.wall <= 0) return 'fail';
        if (this.pendingFire()) return null; // 마지막 이동의 포격 폭발을 먼저 처리
        if (this.movesLeft() <= 0) return 'win';
        return null;
      }
      if (this.goalDone()) return 'win';
      if (this.movesLeft() <= 0 && !this.flies.length) return 'fail';
      return null;
    }

    // ---------- 힌트 우선순위 ----------
    hintPref(cells, colors) {
      const active = this.shells.filter((a) => !a.done);
      if (active.length) {
        const hitsAim = cells.some(([r, c]) => active.some((a) => this.inShell(a, r, c)));
        if (hitsAim) {
          if (this.S.barrierCell && this.barrierCount() < 3 && colors.includes('material')) return true;
          return true;
        }
      }
      if (this.S.shield) {
        if (cells.some(([r]) => r === this.shieldRows)) return true;
      }
      if (this.S.survive && colors.includes('material')) return true;
      if (colors.some((col) => this.accepts(col))) return true;
      return false;
    }

    // ---------- 포격 · 방벽 칸 · 방패 로직 ----------
    inShell(a, r, c) {
      return r >= a.r && r <= a.r + 2 && c >= a.c && c <= a.c + 2;
    }

    shellCells(a) {
      const out = [];
      for (let dr = 0; dr < 3; dr++) for (let dc = 0; dc < 3; dc++) out.push([a.r + dr, a.c + dc]);
      return out;
    }

    barrierCount() {
      let n = 0;
      for (const row of this.bd.grid) for (const k of row) if (k.barrier) n++;
      return n;
    }

    ageRubble() {
      for (const row of this.bd.grid) {
        for (const k of row) {
          if (k.debris > 0 && k.shellAge != null) {
            k.shellAge++;
            if (k.shellAge >= 2) k.look = 'shell_rubble_cold';
          }
        }
      }
    }

    pickShellSpot(occupied) {
      const minR = this.S.shield ? this.shieldRows : 0;
      if (7 - minR < 3) return null;
      const maxR = 4, maxC = 4;
      const overlaps = (r, c, list) => list.some((o) => Math.abs(o.r - r) <= 2 && Math.abs(o.c - c) <= 2);
      const strict = [], relaxed = [];
      for (let r = minR; r <= maxR; r++) {
        for (let c = 0; c <= maxC; c++) {
          if (overlaps(r, c, occupied)) continue;
          relaxed.push({ r, c });
          if (!overlaps(r, c, this.lastBooms)) strict.push({ r, c });
        }
      }
      const pool = strict.length ? strict : relaxed;
      return pool.length ? pick(pool) : null;
    }

    spawnShells() {
      if (!this.S.shellGap || this.goalDone()) return;
      if (this.S.shield && 7 - this.shieldRows < 3) return;
      if (this.pauseShells > 0) return;
      if (!this.S.survive && this.movesLeft() <= 0) return;
      const want = this.S.shells || 1;
      const occupied = this.shells.filter((a) => !a.done).map((a) => ({ r: a.r, c: a.c }));
      let spawned = 0;
      for (let i = 0; i < want; i++) {
        if (occupied.length >= want) break;
        const spot = this.pickShellSpot(occupied);
        if (!spot) break;
        occupied.push(spot);
        this.shells.push({
          r: spot.r, c: spot.c, n: 1, fade: 1, pop: 1, green: 0,
          done: false, fire: false, dodgedMove: -1, madeBarrier: false,
        });
        spawned++;
      }
      if (spawned > 0) {
        this.eyeBlink = 0.35;
        H.sfx.play('sirenShort');
        // 위험 순간 말풍선 (판마다 1회)
        if (this.id === 92 && !this.warnedAim) {
          this.warnedAim = true;
          this.say2(T.alert.aim92, 1.8, false);
        } else if (this.id === 94 && !this.warnedAim) {
          this.warnedAim = true;
          this.say2(T.alert.aim94, 2.0, false);
        } else if (this.id === 99 && spawned >= 2 && !this.warnedTwo) {
          this.warnedTwo = true;
          this.say2(T.alert.aimTwo99, 1.8, false);
        }
      }
    }

    onBoard(name, d) {
      if (this.frozen) return;
      if (name === 'swapOk') {
        this.ageRubble();
        // 포격 멈춤 카운트다운 (98판 편대 지원)
        if (this.pauseShells > 0) this.pauseShells--;
        // 활성 조준 원 숫자 -1 → 0이면 폭발 대기
        for (const a of this.shells) {
          if (!a.done && a.n > 0) {
            a.n--; a.pop = 1;
            H.sfx.play('beep');
            if (a.n <= 0) a.fire = true;
          }
        }
        if (this.movesLeft() - 1 <= 5) {
          this.heartT = 1;
          H.sfx.play('heart');
        }
      }
      if (name === 'clear') {
        // 1) 조준 원 피하기 & 방벽 칸 생성
        this.checkShellClear(d.r, d.c, d.color);
        // 2) 방벽 내구 회복 (98·99판, 이미 무너진 뒤에는 회복하지 않음)
        if (this.S.wall > 0 && !this.critical && d.color === 'material') {
          this.wall = Math.min(100, this.wall + (this.S.wallHeal ?? 1));
        }
        // 3) 보조 목표 집계 (98·99판)
        if (this.S.survive && d.color && this.auxGot[d.color] != null) {
          this.auxGot[d.color]++;
        }
        // 4) 100판 내려오는 방패
        if (this.S.shield && !this.goalDone()) {
          const add = d.r === this.shieldRows ? 2 : 1;
          this.shieldProg += add;
          while (this.shieldProg >= this.S.perRow && this.shieldRows < this.S.shield) {
            this.shieldProg -= this.S.perRow;
            this.shieldRows++;
            this.shieldBeamT = 0.3;
            H.sfx.play('chime');
            // 방패에 덮인 조준 원 제거
            this.shells = this.shells.filter((a) => !a.done && a.r >= this.shieldRows);
            if (this.shieldRows >= this.S.shield) {
              this.shells = []; // 7줄 덮는 순간 남은 조준 원 즉시 제거
              break;
            }
          }
          this.checkStage();
        }
        if (this.id === 92) this.nuriCallT = 0.6;
      }
      // 98·99판(버티기)은 수집 비행 없음, 100판(방패)은 방패 진행만
      if (this.S.survive || this.S.shield) {
        if (name === 'swapOk') {
          this.used++; this.movePop = 1; this.minus.push({ k: 0 });
        }
      } else {
        super.onBoard(name, d);
      }

      // 이동 완료 후 처리 (포격 폭발 → 다음 포격 예고 → 98판 편대 지원)
      if (name === 'moved') {
        // 98판 50% 편대 지원 (남은 이동 절반)
        if (this.S.fleetSupport && !this.fleetDone && this.used >= Math.floor(this.S.moves / 2)) {
          this.triggerFleet();
          return;
        }
        if (this.S.survive) this.checkStage();
        // 못 피한 조준 원 폭발 처리
        const firing = this.shells.filter((a) => !a.done && a.fire);
        if (firing.length) {
          // 판이 이미 이겼으면 포격 취소 (놓치기 쉬운 경우 1)
          if (!this.S.survive && (this.goalDone() || this.movesLeft() <= 0)) {
            this.shells = [];
          } else {
            this.queue(() => this.detonateShells(firing));
            return;
          }
        }
        // 다음 포격 예고 시점인지 확인
        this.maybeSpawnNext();
      }
    }

    maybeSpawnNext() {
      if (!this.S.shellGap || this.goalDone()) return;
      if (this.pauseShells > 0) return;
      if (!this.S.survive && this.movesLeft() <= 1) return; // 남은 이동 1 이하면 예고해도 다음 이동이 없음
      if (this.S.survive && this.movesLeft() <= 0) return;
      if (this.shells.some((a) => !a.done)) return;
      if (this.used >= this.nextShellAt) {
        this.spawnShells();
        this.nextShellAt = this.used + this.S.shellGap;
      }
    }

    checkShellClear(r, c, color) {
      const b = H.layout.board;
      for (const a of this.shells) {
        if (!this.inShell(a, r, c)) continue;
        if (!a.done) {
          a.done = true;
          a.dodgedMove = this.used;
          a.fire = false;
          this.tw.to(a, { green: 1 }, 0.06);
          this.tw.to(a, { fade: 0 }, 0.3).then(() => {
            const idx = this.shells.indexOf(a);
            if (idx >= 0) this.shells.splice(idx, 1);
          });
          this.shellFx.push({
            kind: 'dodge', text: T.dodgeText,
            x: b.x + (a.c + 1.5) * b.cell, y: b.y + (a.r + 1.5) * b.cell, t: 0, T: 0.8,
          });
          H.sfx.play('chime');
        }
        // 방벽 칸 설치 (4-2, 12-1): 조준 원 안에서 맞춘 매치에 자재 블록이 들어 있으면 1칸을 방벽 칸으로 (최대 3개)
        if (this.S.barrierCell && color === 'material' && a.dodgedMove === this.used && !a.madeBarrier && this.barrierCount() < 3) {
          const k = this.bd.cell(r, c);
          if (k && !k.barrier && !k.debris) {
            k.barrier = true;
            a.madeBarrier = true;
            H.sfx.play('unlock');
            if (!this.warnedBarrier) {
              this.warnedBarrier = true;
              this.barrierPauseT = 0.6;
              this.say2(T.alert.barrierFirst, 2.0, false);
            }
          }
        }
      }
    }

    async detonateShells(firing) {
      this.shellBusy = true;
      const bd = this.bd, b = H.layout.board;
      bd.busy = true; bd.setSel(null); bd.clearHint();
      this.lastBooms = [];
      let anyHit = false;

      for (const a of firing) {
        a.done = true;
        const idx = this.shells.indexOf(a);
        if (idx >= 0) this.shells.splice(idx, 1);
        if (this.S.shield && a.r < this.shieldRows) continue; // 방패로 덮였으면 무효

        const cx = b.x + (a.c + 1.5) * b.cell, cy = b.y + (a.r + 1.5) * b.cell;
        const cells = this.shellCells(a);

        // 방벽 칸 체크 (4-2, 12-1): 3×3 안에 방벽 칸이 있으면 폭발을 막음
        const barrierCell = cells.find(([r, c]) => bd.cell(r, c)?.barrier);
        if (barrierCell) {
          const [br, bc] = barrierCell;
          bd.grid[br][bc].barrier = false;
          const bx = b.x + bc * b.cell + 10, by = b.y + br * b.cell + 10;
          this.shellFx.push({ kind: 'block', text: T.blockedText, x: cx, y: cy, t: 0, T: 0.9 });
          this.shellFx.push({ kind: 'shieldFlash', x: cx, y: cy, t: 0, T: 0.35 });
          this.shellFx.push({ kind: 'shieldShatter', x: bx, y: by, t: 0, T: 0.3 });
          H.sfx.play('chime'); H.sfx.play('unlock');
          continue;
        }

        // 막지 못한 폭발
        anyHit = true;
        this.lastBooms.push({ r: a.r, c: a.c });
        this.shellFx.push({ kind: 'flash', x: cx, y: cy, t: 0, T: 0.2 });
        this.shellFx.push({ kind: 'bang', text: '쾅!', x: cx, y: cy - 16, t: 0, T: 0.65 });
        this.shake(4, 0.3); bd.kick(4, 0.3);
        H.sfx.play('slam'); H.sfx.play('boom'); H.haptic.play('debris');
        bd.addFx('rubble_dust_1', a.c + 1.5, a.r + 1.5, 2.8, 0.4, { s0: 0.7, s1: 1.2, fit: true });

        // 가운데 칸 + 무작위 2칸 = 돌무더기 3칸 (이미 돌무더기인 칸은 그대로)
        const center = [a.r + 1, a.c + 1];
        const others = cells.filter(([r, c]) => !(r === center[0] && c === center[1]));
        const rubbleTargets = [center];
        const avail = others.filter(([r, c]) => !bd.grid[r][c].debris && !bd.grid[r][c].barrier);
        for (let i = avail.length - 1; i > 0; i--) {
          const j = Math.floor(Math.random() * (i + 1));
          [avail[i], avail[j]] = [avail[j], avail[i]];
        }
        while (rubbleTargets.length < 3 && avail.length) rubbleTargets.push(avail.pop());
        const rubbleSet = new Set(rubbleTargets.map(([r, c]) => r * 10 + c));

        for (const [r, c] of cells) {
          const k = bd.grid[r][c];
          if (k.debris > 0) continue; // 이미 돌무더기면 그대로
          if (rubbleSet.has(r * 10 + c)) {
            k.b = null;
            k.debris = k.debrisMax = 1;
            k.shellAge = 0;
            k.look = 'shell_rubble_hot';
          } else {
            k.b = null; // 나머지 칸은 비우고 아래에서 gravity로 채움
          }
        }

        // 98·99판 방벽 내구 감소 (99판 두 개 동시 폭발 시 각각 적용)
        if (this.S.wall > 0) {
          this.wall = Math.max(0, this.wall - (this.S.wallDmg || 25));
          if (this.wall > 0 && this.wall < 30 && !this.warnedWall) {
            this.warnedWall = true;
            this.say2(T.alert.wallLow, 1.8, false);
          }
          if (this.wall <= 0) this.critical = true;
        }
        // 96판 천장 먼지
        if (this.id === 96) this.ceilingDust = 0.85;
        // 95·97판 첫 폭발 말풍선
        if ((this.id === 95 || this.id === 97) && !this.warnedBoom) {
          this.warnedBoom = true;
          this.say2(T.alert.boomSol, 1.5, false);
        }
      }

      if (anyHit) {
        await bd.gravity();
        await bd.cascade(0);
        await bd.afterMove();
      }
      bd.busy = false;
      this.shellBusy = false;

      // 다음 포격 예고 스케줄 갱신
      if (!this.critical) {
        this.nextShellAt = this.used + Math.max(1, this.S.shellGap - 1);
        if (this.S.shellGap <= 2) this.maybeSpawnNext();
      }
    }

    // 98판 50% 편대 지원 (4-5)
    triggerFleet() {
      this.fleetDone = true;
      this.fleet = { t: 0, hit: false };
      this.bd.enabled = false;
      this.shells = []; // 조준 원 즉시 제거
      this.pauseShells = 4; // 4이동 동안 포격 멈춤
      this.nextShellAt = this.used + 4;
      H.sfx.play('radio'); H.sfx.play('swish');
    }

    // 도착 처리 (96판 통로 등 켜기 포함)
    arrive(f) {
      super.arrive(f);
      if (this.id === 96) {
        const e = this.received.energy || 0;
        const lit = Math.min(5, Math.floor((e / this.S.pair.energy) * 5));
        while (this.lampsLit < lit) {
          this.lampGlow[this.lampsLit] = 0.01;
          this.lampsLit++;
          this.leverT = 0.45;
          H.sfx.play('chime');
        }
      }
    }

    rescueOne() {
      this.trips.push({ i: this.saved - 1, t: 0 });
      H.sfx.play('ding');
    }

    midSay() {
      if (this.id === 98) return; // 98판은 편대 지원이 대신함
      return super.midSay();
    }

    step(dt, active) {
      super.step(dt, active);
      this.eyeBlink = Math.max(0, this.eyeBlink - dt);
      this.fortShake = Math.max(0, this.fortShake - dt);
      this.barrierPauseT = Math.max(0, this.barrierPauseT - dt);
      this.ceilingDust = Math.max(0, this.ceilingDust - dt);
      this.shieldBeamT = Math.max(0, this.shieldBeamT - dt);
      this.nuriCallT = Math.max(0, this.nuriCallT - dt);
      this.leverT = Math.max(0, this.leverT - dt);
      this.heartT = Math.max(0, this.heartT - dt / 0.45);
      for (const a of this.shells) {
        if (a.pop > 0) a.pop = Math.max(0, a.pop - dt / 0.2);
      }
      for (const f of this.shellFx) f.t += dt;
      this.shellFx = this.shellFx.filter((f) => f.t < f.T);
      // 통로 등 켜짐 애니메이션 (0.3초)
      for (let i = 0; i < 5; i++) {
        if (this.lampGlow[i] > 0 && this.lampGlow[i] < 1) {
          this.lampGlow[i] = Math.min(1, this.lampGlow[i] + dt / 0.3);
        }
      }
      // 96판 솔 이동
      if (this.id === 96) {
        const targetX = 40 + 260 * this.progressK();
        this.solX += (targetX - this.solX) * Math.min(1, dt * 5);
      }
      // 98판 편대 지원 (1.5초)
      if (this.fleet && this.fleet.t < 1.5) {
        this.fleet.t += dt;
        if (!this.fleet.hit && this.fleet.t >= 0.45) {
          this.fleet.hit = true;
          this.fortShake = 0.5;
          H.sfx.play('crack');
        }
      }
      // 한 명씩 구조 이동
      if (this.trips.length && (this.trips[0].t += dt) >= 0.86) {
        this.trips.shift();
        this.delivered++;
      }
      if (active) this.bd.enabled = !this.locked() && !this.judge();
    }

    flyTarget() {
      const id = this.id;
      if (id === 90) return { x: 200, y: 206 };
      if (id === 91) return { x: 127, y: 128 };
      if (id === 92) return { x: 165, y: 196 };
      if (id === 93) return { x: 225 + 42 * Math.min(2, this.saved), y: 184 };
      if (id === 94) return { x: 262, y: 206 };
      if (id === 95) return { x: 88 + 24 * Math.min(2, this.saved), y: 186 };
      if (id === 96) return { x: LAMP_XS[Math.min(4, this.lampsLit)], y: LAMP_Y };
      if (id === 97) return { x: 70 + 36 * Math.min(3, this.saved), y: 182 };
      return { x: 200, y: 180 };
    }

    // ---------- 그리기 ----------
    drawScene(c) {
      base.drawScene.call(this, c);
      if (this.zoom.k > 0) return;
      c.fillStyle = '#c9963a'; c.fillRect(0, 240, 360, 3);
      if (!this.boardOff) this.status(c);
    }

    status(c) {
      // 98·99판 방벽 내구 게이지
      if (this.wall != null) {
        meter(c, T.gaugeWall, this.wall, this.wall < 30 ? '#ff5847' : this.wall < 60 ? '#ffae4e' : '#7ac8ff');
      }
      // 98판 포격 멈춤 표시
      if (this.pauseShells > 0) {
        panel(c, 8, 208, 108, 24, '#45d3c8');
        D.text(c, T.pauseShell + ' ' + this.pauseShells, 62, 220, [12, 900], '#9ef7ef', 'center');
      }
      // 한 명씩 구조 게이지 (30×5)
      if (this.kind === 'rescue' && !this.goalDone()) {
        const { x, y } = this.flyTarget();
        bar(c, x - 15, y - 6, 30, 5, (this.got - this.saved * this.S.per) / this.S.per, '#7be28d');
      }
    }

    drawActors(c) {
      const id = this.id, t = this.t, f = frame(t), trip = this.trips[0];
      const fig = (key, x, h, y = 226, flip = false) => H.scene.drawFig(c, key, x, y, h, flip, 1);

      // 92~100판 하늘의 그림자 요새 (실외 배경일 때)
      if (id >= 92 && id !== 95 && id !== 96 && id !== 97) {
        const hasAim = this.shells.some((a) => !a.done);
        const eyeGlow = this.eyeBlink > 0 ? this.eyeBlink / 0.35 : (hasAim ? 0.5 + 0.35 * Math.sin(t * 10) : 0);
        this.fortEye = drawShadowFort(c, t, eyeGlow, this.fortShake / 0.5);
      } else {
        this.fortEye = null;
      }
      // 100판 원본 방패별
      if (id === 100) drawOrigShield(c, t, this.shieldBeamT);

      // 90~94, 98~100 방공호 입구 사람들
      if (id !== 95 && id !== 96 && id !== 97) {
        fig('shelter_family', 26, 40, 226);
        fig('shelter_elders', 58, 40, 226);
      }

      // 91판 이후 확성기 (탑 꼭대기 x 127, 아래 132, 높이 46 — 정함)
      if (id >= 91 && id !== 95 && id !== 96 && id !== 97) {
        const spkLv = id === 91 ? (this.stageNo + 1) : 3;
        fig('speaker_' + spkLv, 127, 46, 132);
      }

      // 90판: 잔해 더미 + 다온
      if (id === 90) {
        fig('street_rubble_' + (this.stageNo + 1), 200, 52, 232);
        const dx = 120 + 68 * (0.5 + 0.5 * Math.sin(t * 1.4));
        fig('daon31_carry_rubble', dx, 74, 226, Math.cos(t * 1.4) < 0);
      }
      // 91판: 너울 (확성기 탑 아래)
      if (id === 91) {
        fig(this.stageNo >= 1 ? 'neoul31_speaker_wire' : 'neoul31_speaker_wrench', 114, 74, 226);
      }
      // 92판: 누리 천막 세우기
      if (id === 92) {
        fig(this.nuriCallT > 0 ? 'nuri31_call' : 'nuri31_tent_rope', 140, 70, 226);
      }
      // 93판: 부상자 셋 + 누리 부축
      if (id === 93) {
        const pts = ['street31_old', 'street31_delivery', 'street31_boy'];
        for (let i = 0; i < 3; i++) {
          if (i < this.delivered) fig(pts[i] + '_calm', 78 + i * 24, 40, 226);
          else if (i !== trip?.i) fig(pts[i] + '_pain', 225 + i * 42, 40, 226);
        }
        if (trip) {
          const x = mix(225 + trip.i * 42, 92 + trip.i * 18, trip.t / 0.86);
          fig('nuri31_help_walk_' + f, x, 74, 226, true);
        } else {
          fig('nuri31_call', 150, 70, 226);
        }
      }
      // 94판: 큰길 방벽 3단계 + 다온·누리
      if (id === 94) {
        fig('street_barrier_' + (this.stageNo + 1), 262, 46, 232);
        fig('nuri31_call', 96, 70, 226);
        fig('daon31_sandbag', 196, 74, 226);
      }
      // 95판: 어린이집 아이 셋 + 솔
      if (id === 95) {
        const kids = ['kinder_a', 'kinder_b', 'kinder_c'];
        for (let i = 0; i < 3; i++) {
          if (i < this.delivered) continue; // 통로로 들어감
          if (i !== trip?.i) fig(kids[i] + '_wait', 88 + i * 24, 32, 226);
        }
        if (trip) {
          const x = mix(96 + trip.i * 22, 275, trip.t / 0.86);
          fig('sol5_lead_kid', x, 66, 226 - 2 * Math.abs(Math.sin(t * 16)));
        } else {
          fig('sol5_lead_kid', this.delivered >= 3 ? 260 : 155, 66, 226);
        }
      }
      // 96판: 지하 통로 등 다섯 개 + 솔과 봄이 + 천장 먼지
      if (id === 96) {
        for (let i = 0; i < 5; i++) {
          const g = this.lampGlow[i];
          if (g <= 0) continue;
          const lx = LAMP_XS[i], ly = LAMP_Y, R = 34 * g;
          c.save();
          c.globalCompositeOperation = 'lighter';
          const grad = c.createRadialGradient(lx, ly, 0, lx, ly, R);
          grad.addColorStop(0, 'rgba(255,244,185,' + (0.62 * g) + ')');
          grad.addColorStop(0.32, 'rgba(255,220,120,' + (0.34 * g) + ')');
          grad.addColorStop(0.7, 'rgba(255,195,80,' + (0.12 * g) + ')');
          grad.addColorStop(1, 'rgba(255,180,60,0)');
          c.fillStyle = grad;
          c.beginPath(); c.arc(lx, ly, R, 0, Math.PI * 2); c.fill();
          c.restore();
        }
        fig(this.leverT > 0 ? 'sol31_lamp_lever' : 'sol31_bomi_walk_' + f, this.solX, 78, 226);
        if (this.ceilingDust > 0) {
          const k = 1 - this.ceilingDust / 0.85;
          for (let i = 0; i < 10; i++) {
            H.drawFit(c, H.img('rubble_dust_' + (i % 3 + 1)), 28 + (i * 34) % 310, 65 + k * k * 150, 32, 26, 0, this.ceilingDust);
          }
        }
      }
      // 97판: 지하 통로 친구들(예서 + 친구 셋) + 솔
      if (id === 97) {
        const who = ['yeseo', 'friend_1', 'friend_2', 'friend_3'];
        for (let i = 0; i < 4; i++) {
          const isY = i === 0;
          if (i < this.delivered) {
            fig(isY ? 'yeseo_relief' : who[i] + '_safe', 278 + i * 18, isY ? 46 : 44, 226);
          } else if (i === trip?.i) {
            const x = mix(70 + i * 36, 265, trip.t / 0.86);
            fig(isY ? 'yeseo_reach' : who[i] + '_run_' + f, x, 46, 226 - 2 * Math.abs(Math.sin(t * 16)));
          } else {
            fig(isY ? 'yeseo_reach' : who[i] + '_run_' + f, 70 + i * 36, isY ? 46 : 44, 226);
          }
        }
        fig('sol31_call_friends', 248, 74, 226, true);
      }
      // 98·99판: 방벽 + 다온·누리·너울·솔
      if (id === 98 || id === 99) {
        const bLv = this.wall >= 60 ? 3 : this.wall >= 30 ? 2 : 1;
        fig('street_barrier_' + bLv, 262, 46, 232);
        fig('nuri31_call', 96, 70, 226);
        fig('neoul31_speaker_wire', 142, 74, 226);
        fig('daon31_sandbag', 196, 74, 226);
        fig('sol2_brave', 320, 52, 226);
      }
      // 100판: 완성된 방벽 + 솔·다온
      if (id === 100) {
        fig('street_barrier_3', 262, 46, 232);
        fig('sol31_call_friends', 150, 74, 226);
        fig('daon31_sky', 230, 72, 226);
      }
    }

    // 돌무더기 칸 그리기 (shell_rubble_hot / shell_rubble_cold)
    drawP3Cell(ctx, k, x, y, cs) {
      if (k.debris > 0 && k.look) {
        ctx.fillStyle = '#382c29'; ctx.fillRect(x + 1, y + 1, cs - 2, cs - 2);
        ctx.lineWidth = 1.5; ctx.strokeStyle = k.look === 'shell_rubble_hot' ? '#ff6a33' : '#8a7a72';
        ctx.strokeRect(x + 1.5, y + 1.5, cs - 3, cs - 3);
        H.drawFit(ctx, H.img(k.look), x + cs / 2 + (k.dx || 0) * cs, y + cs / 2, cs * 0.9, cs * 0.9);
      }
    }

    drawOver(c) {
      const b = this.boardBox(), cs = b.cs;
      c.save();
      if (this.boardOff) c.translate(this.boardOff.x, this.boardOff.y);

      // 1) 방벽 칸: 굵은 파란 테두리(#5AB4FF, 두께 3) + 아주 옅은 칠(0.12) + 왼쪽 위 작은 방패 아이콘(지름 14) (12-1)
      if (this.S.barrierCell) {
        for (let r = 0; r < this.bd.R; r++) {
          for (let col = 0; col < this.bd.C; col++) {
            if (!this.bd.grid[r][col].barrier) continue;
            const x = b.x + col * cs, y = b.y + r * cs;
            c.save();
            c.fillStyle = 'rgba(90,180,255,0.12)';
            D.rr(c, x + 2, y + 2, cs - 4, cs - 4, 6); c.fill();
            c.lineWidth = 3; c.strokeStyle = '#5AB4FF';
            D.rr(c, x + 2, y + 2, cs - 4, cs - 4, 6); c.stroke();
            drawShieldIcon(c, x + 9, y + 9, 14);
            c.restore();
          }
        }
      }

      // 2) 100판 내려오는 금빛 방패 (4-4)
      if (this.S.shield && this.shieldRows > 0) {
        const shH = this.shieldRows * cs;
        c.save();
        c.fillStyle = 'rgba(255,224,118,0.26)';
        c.fillRect(b.x, b.y, b.w, shH);
        c.strokeStyle = '#ffe066'; c.lineWidth = 3.2;
        c.shadowColor = '#ffd24c'; c.shadowBlur = 8;
        c.beginPath(); c.moveTo(b.x, b.y + shH); c.lineTo(b.x + b.w, b.y + shH); c.stroke();
        c.restore();
      }

      // 3) 포격 조준 원 (3×3) + 요새 붉은 선 (4-1)
      for (const a of this.shells) {
        if (a.fade <= 0) continue;
        const x = b.x + a.c * cs, y = b.y + a.r * cs;
        const w = cs * 3, cx = x + w / 2, cy = y + w / 2;
        const col = a.green > 0 ? '#4fd06a' : '#e63228';
        const sc = 1 + 0.12 * Math.sin(Math.PI * (1 - a.pop)) * (a.pop > 0 ? 1 : 0);
        // 요새 붉은 눈 → 조준 원 중심 붉은 선
        if (this.fortEye && !a.green && !this.boardOff) {
          c.save();
          c.globalAlpha = 0.8 * a.fade;
          c.strokeStyle = '#ff5442'; c.lineWidth = 2;
          c.beginPath(); c.moveTo(this.fortEye.ex, this.fortEye.ey); c.lineTo(cx, cy - w * 0.42); c.stroke();
          c.restore();
        }
        c.save();
        c.globalAlpha = a.fade;
        c.fillStyle = a.green > 0 ? 'rgba(79,208,106,0.24)' : 'rgba(230,50,40,0.24)';
        c.fillRect(x, y, w, w);
        c.translate(cx, cy); c.scale(sc, sc);
        const R = w * 0.46;
        c.strokeStyle = col; c.lineWidth = 2.6;
        c.beginPath(); c.arc(0, 0, R, 0, Math.PI * 2); c.stroke();
        // 십자 눈금
        c.beginPath();
        for (const [ux, uy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
          c.moveTo(ux * (R - 8), uy * (R - 8));
          c.lineTo(ux * (R + 8), uy * (R + 8));
        }
        c.stroke();
        // 가운데 "!"
        if (!a.green) {
          D.text(c, '!', 0, 1, [26, 900], '#fff3d6', 'center');
          // 오른쪽 위 남은 차례 숫자 (빨간 동그라미)
          const bx = R * 0.72, by = -R * 0.72;
          c.beginPath(); c.arc(bx, by, 13, 0, Math.PI * 2);
          c.fillStyle = '#e63228'; c.fill();
          c.lineWidth = 2; c.strokeStyle = '#fff6db'; c.stroke();
          D.text(c, String(a.n), bx, by + 1, [15, 900], '#ffffff', 'center');
        }
        c.restore();
      }

      // 4) 포격 이펙트 ("피했다!", "막았다!", "쾅!", 섬광, 방패 깨짐 조각 4개)
      for (const f of this.shellFx) {
        const k = f.t / f.T;
        if (f.kind === 'shieldShatter') {
          c.save();
          c.globalAlpha = 1 - k;
          for (const [dx, dy, rot] of [[-1, -1, -0.8], [1, -1, 0.7], [-1, 1, 0.9], [1, 1, -0.6]]) {
            const px = f.x + dx * (6 + 18 * k), py = f.y + dy * (6 + 18 * k);
            c.save(); c.translate(px, py); c.rotate(rot * k * 4);
            c.fillStyle = '#5AB4FF'; c.strokeStyle = '#ffffff'; c.lineWidth = 1;
            c.fillRect(-3, -3, 6, 6); c.strokeRect(-3, -3, 6, 6);
            c.restore();
          }
          c.restore();
        } else if (f.kind === 'flash' || f.kind === 'shieldFlash') {
          const r = cs * (0.8 + 1.8 * k);
          const g = c.createRadialGradient(f.x, f.y, 0, f.x, f.y, r);
          const rgb = f.kind === 'shieldFlash' ? '124,212,255' : '255,220,160';
          g.addColorStop(0, 'rgba(' + rgb + ',' + (1 - k) + ')');
          g.addColorStop(1, 'rgba(' + rgb + ',0)');
          c.fillStyle = g; c.fillRect(f.x - r, f.y - r, r * 2, r * 2);
        } else {
          const y = f.y - (f.kind === 'bang' ? 0 : 24 * k);
          const sz = f.kind === 'bang' ? 32 : 18;
          const stroke = f.kind === 'block' ? '#175a8a' : f.kind === 'dodge' ? '#246b32' : '#8b1a12';
          c.save();
          c.globalAlpha = k > 0.7 ? (1 - k) / 0.3 : 1;
          c.font = '900 ' + sz + 'px ' + H.ui.font;
          c.textAlign = 'center'; c.textBaseline = 'middle'; c.lineJoin = 'round';
          c.lineWidth = 5; c.strokeStyle = stroke; c.strokeText(f.text, f.x, y);
          c.fillStyle = '#fff6db'; c.fillText(f.text, f.x, y);
          c.restore();
        }
      }
      c.restore();

      super.drawOver(c);

      // 5) 98판 편대 지원 연출 (4-5)
      if (this.fleet && this.fleet.t < 1.5) {
        const ft = this.fleet.t;
        const k1 = clamp(ft / 1.15), k2 = clamp((ft - 0.18) / 1.15);
        this.drawRot(c, 'plane_hawk_side', 420 - 500 * k1, 64 + 34 * k1, 44, -0.08, false, 1);
        this.drawRot(c, 'plane_twin_flight', 435 - 500 * k2, 98 + 26 * k2, 46, -0.06, true, 1); // 해와 달 그림은 오른쪽을 봄 → 뒤집음 (수정 51)
        if (ft > 0.35 && ft < 0.65) {
          c.save();
          c.strokeStyle = '#9ef7ef'; c.lineWidth = 2.4;
          c.beginPath(); c.moveTo(290, 82); c.lineTo(268, 86); c.stroke();
          c.strokeStyle = '#ffd86b';
          c.beginPath(); c.moveTo(310, 108); c.lineTo(268, 86); c.stroke();
          c.restore();
        }
        // 무전 창 두 줄 (8-6)
        radioBox(c, T.fleetRadio[0], 8, 128, 240, 48, this.t);
        if (ft >= 0.45) radioBox(c, T.fleetRadio[1], 112, 180, 240, 48, this.t);
      }
    }

    drawHud(ctx, t) {
      const left = this.movesLeft();
      D.hudMoves(ctx, left, t, left <= 5 && !this.frozen, 1 - this.movePop, this.minus, left <= 3 && !this.frozen);
      if (left <= 5 && !this.frozen) this.drawHeart(ctx);
    }
  }

  H.modes.p3ch1 = P3Ch1;
})();
