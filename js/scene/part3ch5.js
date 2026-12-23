// 3부 5장 컷신 (8-1, 8-3, 8-4, 8-5, 8-6). [원작]·[원작 수정] 대사 외 임시.
(function () {
  const H = window.HG, T = H.text.p3ch5, D = H.ui.draw;
  const { clamp, mix } = H.p3ch1Art;
  const { drawArchiveScreen } = H.p3ch3Art;
  const { drawShadowStormeye, drawRain, radioP3C5, drawRecoveryScreen } = H.p3ch5Art;

  const RADIO_WHOS = new Set(['폭풍눈', '강마루', '관제탑']);

  const seq = {
    // 8-1. 126판 앞 — 마지막 그림자
    before126: [
      ['stormNews', 2.5, 'rumble'],
      ['stormRadio', T.cut.before126Storm, 'radio'],
      ['hangarTalk', T.cut.before126Hangar],
      ['doorEnter', 0.8],
      ['fade', 0.35],
    ],
    // 8-3. 128판 끝 — 태풍이 걷힘
    128: [
      ['stormClear', 1.0, 'chime'],
      ['stormClearRadio', T.cut.after128Storm, 'radio'],
      ['daonRelief', T.cut.after128Daon],
      ['fade', 0.4],
    ],
    // 8-4. 130판 끝 — 최종 로그
    130: [
      ['finalLog', 5.2, 'radio'],
      ['chiefTalk', T.cut.after130Talk],
      ['fade', 0.45],
    ],
    // 8-5 & 8-6. 132판 끝 — 다온의 결심 → 새벽 활주로 → "3부 끝"
    132: [
      ['bayTalk', T.cut.after132Talk],
      ['bomiLantern', 1.0],
      ['runwayPan', 3.0, 'chime'],
      ['partEnd', 1.8],
    ],
  };

  function shade(c, a, color = '#060817') {
    c.save(); c.globalAlpha = clamp(a); c.fillStyle = color; c.fillRect(0, 0, 360, 640); c.restore();
  }

  function fig(c, key, x, y, h, flip = false, a = 1) {
    const im = H.img(key); if (!im) return;
    const w = h * im.width / im.height;
    c.save(); c.translate(x, y); c.globalAlpha *= a; if (flip) c.scale(-1, 1);
    c.drawImage(im, -w / 2, -h, w, h); c.restore();
  }

  function bgFit(c, key, lift = 0) {
    const im = H.img(key); if (!im) return;
    const scale = 360 / im.width;
    c.drawImage(im, 0, -lift, 360, im.height * scale);
    H.bgGround(c, im, lift, key); // 수정 42. 아래 빈칸에 땅을 이음
  }

  // 8-4. 기록실 큰 초록 화면 — 최종 로그 5줄 (0.9초 간격, 넘치면 위로 밀어 올림)
  function drawFinalLogScreen(c, shownCount, t) {
    const x = 18, y = 92, w = 324, h = 278;
    c.save();
    D.rr(c, x, y, w, h, 7);
    c.fillStyle = '#071f15';
    c.fill();
    c.lineWidth = 2.4; c.strokeStyle = '#6cf0a8'; c.stroke();

    // 주사선
    c.save();
    D.rr(c, x + 2, y + 2, w - 4, h - 4, 5);
    c.clip();
    c.fillStyle = 'rgba(90,255,155,0.06)';
    for (let sy = y; sy < y + h; sy += 3) c.fillRect(x, sy, w, 1);

    // 상단 작은 이름표
    D.text(c, T.logHeader, x + 14, y + 18, [10.5, 800], '#7dffb2', 'left');
    c.strokeStyle = 'rgba(108,240,168,0.32)';
    c.lineWidth = 1;
    c.beginPath(); c.moveTo(x + 12, y + 30); c.lineTo(x + w - 12, y + 30); c.stroke();

    // 줄바꿈 계산 후 표시 영역 높이를 넘으면 위로 밀어 올림
    c.font = '800 13px ' + H.ui.font;
    const maxW = w - 28;
    const blocks = [];
    let totalH = 0;
    const count = Math.min(T.finalLogLines.length, shownCount);
    for (let i = 0; i < count; i++) {
      const wrapped = H.p2.wrap(c, T.finalLogLines[i], maxW);
      const bh = wrapped.length * 18 + 10;
      blocks.push({ lines: wrapped, h: bh });
      totalH += bh;
    }
    const availH = h - 46;
    const scrollY = Math.max(0, totalH - availH);
    let cy = y + 42 - scrollY;
    for (const blk of blocks) {
      for (let j = 0; j < blk.lines.length; j++) {
        D.text(c, blk.lines[j], x + 14, cy + j * 18, [13, 800], '#fff6d8', 'left');
      }
      cy += blk.h;
    }
    c.restore();
    c.restore();
  }

  class P3Ch5Screen extends H.NightScreen {
    constructor(id, done) {
      super(id, done);
      this.seq = seq[id];
      this.logBoost = 0; // 130판 최종 로그: 탭하면 한 줄씩 빨리 넘김 (§10)
    }

    revealLine() {
      this.pause = 0; this.time = 0;
      if (this.line && RADIO_WHOS.has(this.line[0])) H.sfx.play('radio');
    }

    shownLen() {
      return Math.floor(this.time * 26);
    }

    shown() {
      if (!this.line) return '';
      return (this.line[2] || '').slice(0, this.shownLen());
    }

    pointer(type) {
      if (type !== 'up') return;
      // 130판 최종 로그 화면에서 탭하면 다음 줄로 빠르게 넘김
      if (this.phase === 'finalLog') {
        const curLines = Math.min(T.finalLogLines.length, Math.floor(this.time / 0.9) + 1 + this.logBoost);
        if (curLines < T.finalLogLines.length) {
          this.logBoost++;
          H.sfx.play('tap');
        } else {
          this.next();
        }
        return;
      }
      if (!this.line) return;
      if (this.pause) { this.revealLine(); return; }
      const text = this.line[2] || '';
      if (!RADIO_WHOS.has(this.line[0]) && this.shownLen() < text.length) {
        this.time = text.length / 26 + 0.1;
        return;
      }
      if (++this.lineNo < this.duration.length) this.show();
      else this.next();
    }

    draw(c) {
      const kind = this.phase || 'fade', arg = this.duration;
      const t = this.time || 0, k = typeof arg === 'number' ? clamp(t / arg) : 1;
      shade(c, 1);

      // 8-1. 126판 앞
      if (kind === 'stormNews' || kind === 'stormRadio') {
        const im = H.img('news_shadow_stormeye');
        if (im) {
          const z = kind === 'stormNews' ? mix(1.0, 1.06, k) : 1.06;
          c.save();
          c.translate(180, 320); c.scale(z, z); c.translate(-180, -320);
          c.drawImage(im, 0, 219, 360, 202);
          // 그림자 폭풍눈 붉은 눈 자리 빛 번짐 (0.4초)
          if (kind === 'stormNews' && t >= 0.8 && t <= 1.2) {
            const fp = Math.sin(Math.PI * clamp((t - 0.8) / 0.4));
            const ex = 250, ey = 296;
            const g = c.createRadialGradient(ex, ey, 2, ex, ey, 34);
            g.addColorStop(0, `rgba(255,90,72,${0.85 * fp})`);
            g.addColorStop(1, 'rgba(255,60,50,0)');
            c.fillStyle = g;
            c.beginPath(); c.arc(ex, ey, 34, 0, Math.PI * 2); c.fill();
          }
          c.restore();
        }
      } else if (kind === 'hangarTalk') {
        bgFit(c, 'p3c5_hangar_storm', 64);
        drawRain(c, t, { outdoor: false, alpha: 0.35 });
        fig(c, 'door_brace_3', 22, 226, 88);
        fig(c, 'neoul2_idle', 132, 228, 70);
        fig(c, 'chief_crossed', 246, 228, 74, true);
      } else if (kind === 'doorEnter') {
        bgFit(c, 'p3c5_door_storm', 64);
        drawShadowStormeye(c, t, { x: 206, y: 40, w: 150 });
        drawRain(c, t, { outdoor: true, alpha: 0.48 });
        const dx = mix(36, 118, k);
        fig(c, k < 0.7 ? 'daon2_idle' : 'daon35_place_beam', dx, 228, 70);
      }

      // 8-3. 128판 끝
      else if (kind === 'stormClear' || kind === 'stormClearRadio' || kind === 'daonRelief') {
        bgFit(c, 'p3c5_hangar_storm', 64);
        const fadeOut = kind === 'stormClear' ? (1 - k) : 0;
        if (fadeOut > 0.02) {
          drawShadowStormeye(c, t, { x: 150, y: 6, w: 110, alpha: 0.9 * fadeOut, clipH: 86 });
          drawRain(c, t, { outdoor: false, alpha: 0.4 * fadeOut });
          shade(c, 0.22 * fadeOut, '#0a0c1e');
        }
        fig(c, 'door_brace_3', 22, 226, 88);
        fig(c, 'plane_sun_side', 292, 224, 52);
        fig(c, 'daon35_relief', 50, 228, 66);
        fig(c, 'nuri35_compress', 154, 228, 58);
        fig(c, 'sol31_bomi_walk_1', 240, 228, 62);
      }

      // 8-4. 130판 끝
      else if (kind === 'finalLog') {
        bgFit(c, 'p3c3_archive', 36);
        shade(c, 0.68, '#061410');
        const shownCount = Math.min(T.finalLogLines.length, Math.floor(t / 0.9) + 1 + this.logBoost);
        drawFinalLogScreen(c, shownCount, t);
      } else if (kind === 'chiefTalk') {
        bgFit(c, 'p3c3_archive', 36);
        drawRecoveryScreen(c, { mode: 'done', t });
        fig(c, 'memory_3', 212, 168, 42);
        fig(c, 'neoul34_read_screen', 130, 226, 72);
        fig(c, 'chief_remember', 296, 226, 76, true);
      }

      // 8-5 & 8-6. 132판 끝
      else if (kind === 'bayTalk' || kind === 'bomiLantern') {
        bgFit(c, 'p3c5_whale_bay_night', 64);
        fig(c, 'whale_lantern_1', 180, 122, 34); // 꺼진 등불
        c.save();
        c.fillStyle = 'rgba(10,16,42,0.25)';
        c.fillRect(0, 0, 360, 240);
        const g = c.createRadialGradient(96, 178, 4, 96, 178, 60);
        g.addColorStop(0, 'rgba(255,200,110,0.28)');
        g.addColorStop(1, 'rgba(255,200,110,0)');
        c.fillStyle = g;
        c.beginPath(); c.arc(96, 178, 60, 0, Math.PI * 2); c.fill();
        c.restore();

        fig(c, 'daon35_close_toolbox', 150, 228, 70);
        if (kind === 'bayTalk') {
          fig(c, 'bomi35_hold_trousers', 176, 228, 34);
          fig(c, 'chief_crossed', 300, 228, 72, true);
        } else {
          fig(c, 'bomi35_look_lantern', 204, 228, 34);
          fig(c, 'chief_crossed', 300, 228, 72, true);
        }
      } else if (kind === 'runwayPan') {
        const im = H.img('news_runway_dawn');
        if (im) {
          // 가로 1672×941을 화면 높이 220 정도로 맞춰 천천히 오른쪽으로 흐름
          const drawH = 220, drawW = drawH * im.width / im.height; // ~391px
          const maxShift = Math.max(0, drawW - 360);
          const ox = -mix(0, maxShift, k);
          const oy = 210;
          c.drawImage(im, ox, oy, drawW, drawH);
          // 오른쪽 격납고 안 등불 자리(원본 약 1553, 286) 따뜻한 빛 흔들림 (반지름 30, 1.5초 주기)
          const lx = ox + (1553 / 1672) * drawW;
          const ly = oy + (286 / 941) * drawH;
          const pulse = 0.65 + 0.35 * Math.sin(t * Math.PI * 2 / 1.5);
          const g = c.createRadialGradient(lx, ly, 2, lx, ly, 30);
          g.addColorStop(0, `rgba(255,220,130,${0.48 * pulse})`);
          g.addColorStop(1, 'rgba(255,200,100,0)');
          c.fillStyle = g;
          c.beginPath(); c.arc(lx, ly, 30, 0, Math.PI * 2); c.fill();
        }
      } else if (kind === 'partEnd') {
        shade(c, 1, '#080b18');
        const a = clamp(t / 0.45);
        c.save();
        c.globalAlpha = a;
        D.text(c, T.partEndText, 180, 320, [22, 900], '#fff6d8', 'center');
        c.restore();
      } else if (kind === 'fade') {
        shade(c, k);
      }

      // 대사 창 (무전 창 vs 일반 대화 창)
      if (this.line) {
        const [who, face, text] = this.line;
        if (RADIO_WHOS.has(who)) {
          radioP3C5(c, who, text, 14, 488, 332, 92, t);
        } else {
          this.drawDialogBox(c, who, face, text);
        }
      }
    }

    drawDialogBox(c, who, face, text) {
      const box = { x: 14, y: 488, w: 332, h: 92 };
      H.p3ch1Art.panel(c, box.x, box.y, box.w, box.h, '#c9963a');
      const keyMap = { '다온': 'daon', '너울': 'neoul', '솔': 'sol', '누리': 'nuri', '정비반장': 'chief' };
      const k = keyMap[who];
      if (k && face) {
        H.p2.drawFace(c, k, face, box.x + 40, box.y + 46, 62, false);
      }
      const tx = k && face ? box.x + 78 : box.x + 16;
      D.text(c, who, tx, box.y + 18, [13, 900], '#FFCD5A', 'left');
      c.save();
      c.font = '800 13px ' + H.ui.font;
      const shown = this.shown ? this.shown() : text;
      H.p2.wrap(c, shown, box.w - (tx - box.x) - 12).forEach((s, i) => {
        D.text(c, s, tx, box.y + 42 + i * 18, [13, 800], '#fff6d8', 'left');
      });
      c.restore();
    }
  }

  H.P3Ch5Screen = P3Ch5Screen;
})();
