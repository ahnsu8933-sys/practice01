// 3부 3장 컷신 (8-1 ~ 8-6). [원작] 대사 외 임시.
(function () {
  const H = window.HG, T = H.text.p3ch3, D = H.ui.draw;
  const { clamp, mix } = H.p3ch1Art;
  const { drawShadowNest, drawArchiveScreen, radioP3C3 } = H.p3ch3Art;

  const RADIO_WHOS = new Set(['그림자 둥지', '까마귀 둥지', '기록', '기록 · 설계 책임자 한보람']);

  const seq = {
    // 8-1. 109판 앞 — 그림자 둥지
    before109: [
      ['shadowNews', 2.0, 'rumble'],
      ['shadowRadio', T.cut.before109Nest, 'radio'],
      ['lotDaon', T.cut.before109Daon],
      ['fade', 0.35],
    ],
    // 8-2. 111판 끝 — 생산 중지
    111: [
      ['returnNews', 2.0, 'chime'],
      ['returnRadio', T.cut.after111Nest, 'radio'],
      ['nestFade', 0.8],
      ['daonLook', 0.8],
      ['fade', 0.4],
    ],
    // 8-3. 112판 앞 — 기억 장치 상자
    before112: [
      ['crateEnter', 0.7],
      ['crateTalk', T.cut.before112Talk],
      ['neoulPocket', 0.6],
      ['fade', 0.35],
    ],
    // 8-4. 114판 끝 — 기록과 이름
    114: [
      ['nameReveal', 1.2, 'chime'],
      ['recordPlay', T.cut.after114Record, 'radio'],
      ['chiefTalk', T.cut.after114Scene],
      ['neoulLeave', 0.9],
      ['fade', 0.45],
    ],
    // 8-6. 117판 끝 — 공구함의 주인
    117: [
      ['offer', 0.6],
      ['sunsetTalk', T.cut.after117Talk],
      ['sunsetFade', 1.5],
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

  function newsWide(c, key) {
    shade(c, 1);
    const im = H.img(key); if (!im) return;
    c.drawImage(im, 0, 219, 360, 202);
  }

  class P3Ch3Screen extends H.NightScreen {
    constructor(id, done) {
      super(id, done);
      this.seq = seq[id];
    }

    revealLine() {
      // 캔버스(drawDialogBox / radioP3C3)로만 대사를 그려 HTML DOM(this.dialog)과 겹치지 않게 한다.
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
      if (type !== 'up' || !this.line) return;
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

      // 8-1. 109판 앞
      if (kind === 'shadowNews' || kind === 'shadowRadio') {
        newsWide(c, 'news_shadow_nest');
        // 낮은 진동/잡음선 느낌
        if (kind === 'shadowNews') {
          c.save();
          c.fillStyle = 'rgba(255,80,70,0.12)';
          const ly = 219 + ((t * 110) % 202);
          c.fillRect(0, ly, 360, 3);
          c.restore();
        }
      } else if (kind === 'lotDaon') {
        bgFit(c, 'p3c3_lot_1', 103);
        drawShadowNest(c, t, { x: 196, y: 74, w: 150 });
        // 정함: 공터(lift 103) 흙길 바닥선 y=228 (다온 h=78, 솔 h=74)
        fig(c, 'daon33_post', 116, 228, 78);
        fig(c, 'sol31_call_friends', 232, 228, 74, true);
      }

      // 8-2. 111판 끝
      else if (kind === 'returnNews' || kind === 'returnRadio') {
        newsWide(c, 'news_nest_return');
      } else if (kind === 'nestFade') {
        bgFit(c, 'p3c3_lot_2', 103);
        drawShadowNest(c, t, { x: 196, y: 74, w: 150, alpha: 1 - k });
        // 구름 사이 햇빛
        c.save();
        const g = c.createRadialGradient(180, 90, 10, 180, 160, 220);
        g.addColorStop(0, `rgba(255,236,178,${0.45 * k})`);
        g.addColorStop(1, 'rgba(255,236,178,0)');
        c.fillStyle = g; c.fillRect(0, 0, 360, 420);
        c.restore();
        fig(c, 'daon33_protect', 180, 228, 78);
      } else if (kind === 'daonLook') {
        bgFit(c, 'p3c3_lot_2', 103);
        shade(c, 0.35);
        fig(c, 'daon2_face_3', 180, 470, 228);
      }

      // 8-3. 112판 앞
      else if (kind === 'crateEnter' || kind === 'crateTalk') {
        bgFit(c, 'p3c3_archive', 36);
        drawArchiveScreen(c, { mode: 'off', t });
        // 정함: 자료실(lift 36) 바닥선 y=226 (너울 h=74, 정비반장 h=78)
        const nx = kind === 'crateEnter' ? mix(55, 120, k) : 120;
        fig(c, 'neoul2_idle', nx, 226, 74);
        fig(c, 'chief_set_crate', 242, 226, 78, true);
      } else if (kind === 'neoulPocket') {
        bgFit(c, 'p3c3_archive', 36);
        shade(c, 0.38);
        fig(c, 'neoul2_face_3', 180, 470, 224);
      }

      // 8-4. 114판 끝
      else if (kind === 'nameReveal' || kind === 'recordPlay') {
        bgFit(c, 'p3c3_archive', 36);
        shade(c, 0.62, '#071410');
        // 화면 확대 (한보람 1글자씩 0.3초, 16px 이상 크림색)
        const chars = kind === 'nameReveal' ? Math.min(3, Math.floor(t / 0.3) + 1) : 3;
        drawArchiveScreen(c, {
          x: 22, y: 120, w: 316, h: 210,
          mode: 'reveal', revealChars: chars, t, border: 2.2,
        });
      } else if (kind === 'chiefTalk' || kind === 'neoulLeave') {
        bgFit(c, 'p3c3_archive', 36);
        drawArchiveScreen(c, { mode: 'ready', t });
        // 정함: 자료실(lift 36) 바닥선 y=226 (너울 h=74, 정비반장 h=76)
        if (kind === 'chiefTalk') {
          fig(c, 'neoul33_screen_shock', 136, 226, 74);
          fig(c, 'chief_remember', 260, 226, 76, true);
        } else {
          fig(c, 'chief_crossed', 260, 226, 76, true);
          fig(c, 'neoul33_walk_blueprint', mix(136, 375, k), 226, 74);
        }
      }

      // 8-6. 117판 끝
      else if (kind === 'offer' || kind === 'sunsetTalk' || kind === 'sunsetFade') {
        bgFit(c, 'p3c3_roof_sunset', 0);
        const daonImg = kind === 'offer' && k < 0.5 ? 'daon33_sit_sunset' : 'daon33_sit_blueprint';
        // 정함: 기와 지붕 마루 위 (y=190, 다온 h=72 / 너울 h=70)
        fig(c, daonImg, 122, 190, 72);
        fig(c, 'neoul33_sit_offer_blueprint', 196, 190, 70);
        if (kind === 'sunsetFade') {
          shade(c, k * 0.96, '#0d0914');
        }
      }

      else if (kind === 'fade') {
        shade(c, k);
      }

      // 대사 창 (무전 창 vs 일반 대화 창)
      if (this.line) {
        const [who, face, text] = this.line;
        if (RADIO_WHOS.has(who)) {
          radioP3C3(c, who, text, 14, 488, 332, 92, t);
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

  H.P3Ch3Screen = P3Ch3Screen;
})();
