// 4부 1장 컷신 (8-1, 8-3, 8-4). [원작] 대사 외 임시.
// 주의: 한나래 얼굴은 절대 노출하지 않음 (narae41_* 5장만 사용, pilot_narae_* 금지).
(function () {
  const H = window.HG, T = H.text.p4ch1, D = H.ui.draw;
  const { clamp, mix } = H.p3ch1Art;
  const { radioP3C5 } = H.p3ch5Art;
  const { drawSpark } = H.p4ch1Art;

  const RADIO_WHOS = new Set(['강마루']);

  const seq = {
    // 8-1. 4부 시작 (133판 앞: 부 제목 카드 → 장 제목 카드 뒤)
    before133: [
      ['bayAlone', 1.0],
      ['enterDuo', 0.8],
      ['talkDuo', T.cut.before133],
      ['openEngine', 0.8],
      ['fade', 0.3],
    ],
    // 8-3 & 8-4. 137판 끝 — 전달 + 출격 (다시 하기에서도 재생)
    137: [
      ['naraeEnter', 1.5],
      ['deliverTalk', T.cut.after137],
      ['handsZoom', 1.2],
      ['naraeClimb', 0.8],
      ['fadeMid', 0.4],
      ['takeoffRadio', [T.cut.after137Radio], 'radio'],
      ['takeoffDaon', 2.4],
      ['fadeEnd', 0.45],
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

  function bgFit(c, key, lift = 55) {
    const im = H.img(key); if (!im) return;
    const scale = 360 / im.width;
    c.drawImage(im, 0, -lift, 360, im.height * scale);
    H.bgGround(c, im, lift, key); // 수정 42. 아래 빈칸에 땅을 이음
  }

  // 나래 대화창 얼굴: narae41_masked_profile 단일 사용, 왼쪽을 보므로 좌우 반전해 대화창 안쪽을 보게 함 (정함)
  function drawNaraeMaskedPortrait(c, cx, cy, d) {
    const im = H.img('narae41_masked_profile');
    const r = d / 2;
    c.save();
    c.beginPath(); c.arc(cx, cy, r, 0, Math.PI * 2); c.clip();
    c.fillStyle = '#182238';
    c.fillRect(cx - r, cy - r, d, d);
    if (im) {
      const s = Math.max(d / im.width, d / im.height);
      const w = im.width * s, h = im.height * s;
      c.translate(cx, cy);
      c.scale(-1, 1); // 왼쪽을 보던 옆모습을 대화창 안쪽(오른쪽)으로 뒤집음
      c.drawImage(im, -w / 2, -h / 2, w, h);
    }
    c.restore();
    c.save();
    c.beginPath(); c.arc(cx, cy, r, 0, Math.PI * 2);
    c.strokeStyle = '#c9963a'; c.lineWidth = 2; c.stroke();
    c.restore();
  }

  class P4Ch1Screen extends H.NightScreen {
    constructor(id, done) {
      super(id, done);
      this.seq = seq[id];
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

      // ---- 8-1. 4부 시작 (133판 앞) ----
      if (kind === 'bayAlone' || kind === 'enterDuo' || kind === 'talkDuo' || kind === 'openEngine') {
        bgFit(c, 'p4c1_swallow_bay_night', 55);
        if (kind === 'bayAlone') {
          fig(c, 'swallow_ready', 150, 226, 80);
        } else if (kind === 'enterDuo') {
          fig(c, 'swallow_ready', 150, 226, 80);
          fig(c, 'neoul41_wipe_hands', mix(0, 60, k), 228, 72);
          fig(c, 'chief_crossed', mix(360, 300, k), 228, 76, true);
        } else if (kind === 'talkDuo') {
          fig(c, 'swallow_ready', 150, 226, 80);
          fig(c, 'neoul41_wipe_hands', 60, 228, 72);
          fig(c, 'chief_crossed', 300, 228, 76, true);
        } else {
          fig(c, 'swallow_engine_open', 160, 226, 80);
          fig(c, k < 0.7 ? 'neoul41_wipe_hands' : 'neoul41_engine_reach', mix(60, 238, k), 228, k < 0.7 ? 72 : 78);
          fig(c, 'chief_crossed', mix(300, 395, k), 228, 76, true);
        }
      }

      // ---- 8-3. 137판 끝 — 전달 ----
      else if (kind === 'naraeEnter' || kind === 'deliverTalk' || kind === 'handsZoom' || kind === 'naraeClimb') {
        bgFit(c, 'p4c1_swallow_bay_dawn', 55);
        fig(c, 'swallow_ready', 150, 226, 80);
        fig(c, 'platform_3', 290, 228, 62);

        if (kind === 'naraeEnter') {
          fig(c, 'neoul41_wipe_hands', 60, 228, 72);
          fig(c, 'daon41_offer_tube', 210, 228, 78);
          fig(c, 'narae41_walk_left', mix(380, 262, k), 228, 70, false);
        } else if (kind === 'deliverTalk') {
          fig(c, 'neoul41_wipe_hands', 60, 228, 72);
          fig(c, 'daon41_offer_tube', 210, 228, 78);
          fig(c, 'narae41_walk_left', 262, 228, 70, false);
        } else if (kind === 'handsZoom') {
          fig(c, 'neoul41_wipe_hands', 60, 228, 72);
          fig(c, 'daon41_offer_tube', 210, 228, 78);
          fig(c, 'narae41_walk_left', 262, 228, 70, false);
          shade(c, 0.62);
          const im = H.img('narae41_receive_tube_hands');
          if (im) {
            const w = 220, h = w * im.height / im.width;
            const hx = 180 - w / 2, hy = 310 - h / 2;
            c.save();
            D.rr(c, hx - 8, hy - 8, w + 16, h + 16, 12);
            c.fillStyle = 'rgba(14,18,40,0.92)'; c.fill();
            c.strokeStyle = '#c9963a'; c.lineWidth = 2.4; c.stroke();
            c.drawImage(im, hx, hy, w, h);
            c.restore();
          }
        } else if (kind === 'naraeClimb') {
          fig(c, 'neoul41_bow', 60, 228, 72);
          fig(c, 'daon2_idle', 210, 228, 78);
          // 0~0.75 구간에서 x 262 → 조종석 x 175까지 이동 완료, 0.75~0.88 조종석 자리 유지 후 사라짐
          const moveK = clamp(k / 0.75);
          const na = k < 0.88 ? 1 : clamp(1 - (k - 0.88) / 0.12);
          if (na > 0.01) {
            fig(c, 'narae41_climb_back', mix(262, 175, moveK), 228, 72, false, na);
          }
        }
      }

      // ---- 8-4. 4부 1장 끝 — 출격 (news_swallow_takeoff 1672×941) ----
      else if (kind === 'takeoffRadio' || kind === 'takeoffDaon') {
        const im = H.img('news_swallow_takeoff');
        if (im) {
          const baseW = 360, baseH = baseW * im.height / im.width; // ~202.6
          const baseY = 218;
          if (kind === 'takeoffRadio') {
            const z = mix(1.0, 1.05, clamp(t / 4.0));
            c.save();
            c.translate(180, baseY + baseH / 2);
            c.scale(z, z);
            c.translate(-180, -(baseY + baseH / 2));
            c.drawImage(im, 0, baseY, baseW, baseH);
            // 왼쪽 위 제비호 [100, 30, 340, 200] 반짝임 두 번 (0.3초씩, 날개 흔드는 인사)
            const sx = (220 / 1672) * baseW;
            const sy = baseY + (115 / 941) * baseH;
            const cyc = t % 2.0;
            if (cyc >= 0.3 && cyc <= 0.6) drawSpark(c, sx, sy, (cyc - 0.3) / 0.3, 18, '#fff4b8');
            if (cyc >= 0.8 && cyc <= 1.1) drawSpark(c, sx + 14, sy + 6, (cyc - 0.8) / 0.3, 15, '#fff4b8');
            c.restore();
          } else {
            // 무전 창 닫힌 뒤 왼쪽 아래 활주로 끝 다온 [170, 730, 210, 865] 쪽으로 카메라 이동 (1.2초) + 정적 1.2초
            // 가장자리에 검은 빈틈이 생기지 않게 화면 폭(360) 안에 클램프
            const panK = clamp(t / 1.2);
            const ease = panK * panK * (3 - 2 * panK);
            const z = mix(1.05, 1.95, ease);
            const fx = mix(0.5, 190 / 1672, ease);
            const fy = mix(0.5, 780 / 941, ease);
            const drawW = baseW * z, drawH = baseH * z;
            const minX = 360 - drawW, maxX = 0;
            const ox = Math.max(minX, Math.min(maxX, 180 - fx * drawW));
            const viewY = 170, viewH = 290;
            const minY = viewY + viewH - drawH, maxY = viewY;
            const oy = Math.max(minY, Math.min(maxY, viewY + viewH * 0.55 - fy * drawH));
            c.save();
            c.beginPath(); c.rect(0, viewY, 360, viewH); c.clip();
            c.drawImage(im, ox, oy, drawW, drawH);
            c.restore();
          }
        }
      } else if (kind === 'fade' || kind === 'fadeMid' || kind === 'fadeEnd') {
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
      const keyMap = { '다온': 'daon', '너울': 'neoul', '정비반장': 'chief' };
      const k = keyMap[who];
      let hasPortrait = false;
      if (who === '나래') {
        drawNaraeMaskedPortrait(c, box.x + 40, box.y + 46, 62);
        hasPortrait = true;
      } else if (k && face) {
        H.p2.drawFace(c, k, face, box.x + 40, box.y + 46, 62, false);
        hasPortrait = true;
      }
      const tx = hasPortrait ? box.x + 78 : box.x + 16;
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

  H.P4Ch1Screen = P4Ch1Screen;
})();
