// 3부 4장 컷신 (8-1 ~ 8-7). [원작]·[원작 수정]·[확정] 외 임시.
(function () {
  const H = window.HG, T = H.text.p3ch4, D = H.ui.draw;
  const { clamp, mix, frame } = H.p3ch1Art;
  const { drawShadowDawnstar, drawSkyChase, radioP3C4 } = H.p3ch4Art;

  const RADIO_WHOS = new Set(['무전기', '새벽별(그림자)', '새벽별', '윤새벽', '강마루']);

  const seq = {
    // 8-1. 118판 앞 — 밤의 목소리
    before118: [
      ['roomRadio', T.cut.before118Radio, 'radio'],
      ['roomSol', T.cut.before118Sol],
      ['contrailPass', 0.8],
      ['fade', 0.35],
    ],
    // 8-2. 119판 끝 — 언니 기체의 그림자
    119: [
      ['alleyChase', 1.5, 'rumble'],
      ['alleyTalk', T.cut.after119Talk, 'radio'],
      ['solRunOut', 0.9],
      ['fade', 0.4],
    ],
    // 8-3. 120판 앞 — 너울이 오다
    before120: [
      ['motoArrive', 0.8, 'rumble'],
      ['neoulHelmet', T.cut.before120Neoul],
      ['fade', 0.35],
    ],
    // 8-5. 122판 끝 — 이어 붙인 목소리
    122: [
      ['fourLines', 3.4, 'chime'],
      ['parkTalk', T.cut.after122Scene],
      ['shadowVanish', 0.8, 'chime'],
      ['skyRadio', T.cut.after122Sky, 'radio'],
      ['helmetCall', T.cut.after122Helmet],
      ['fade', 0.45],
    ],
    // 8-6. 123판 앞 — 병원 복도
    before123: [
      ['wardEnter', 0.6],
      ['wardTalk', T.cut.before123Talk],
      ['fade', 0.35],
    ],
    // 8-7. 125판 끝 — 그날 이야기
    125: [
      ['roofStory', T.cut.after125Story],
      ['nuriCry', 1.0],
      ['hugHold', 1.0],
      ['hugRadio', T.cut.after125Radio, 'radio'],
      ['whiteFade', 1.5],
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

  // 8-5: radio_screen 확대 화면에 네 문장 + 날짜·장소
  function drawFourSentences(c, t) {
    // 놋쇠 판독기 본체(radio_screen)를 화면 비율에 맞춰 크게 배치하고 안쪽 초록 화면에 네 문장 표시
    const im = H.img('radio_screen');
    if (im) {
      c.drawImage(im, 14, 118, 332, 276);
    }
    const sx = 46, sy = 152, sw = 268, sh = 208;
    c.save();
    D.rr(c, sx, sy, sw, sh, 6);
    c.fillStyle = '#082217';
    c.fill();
    c.strokeStyle = '#52d68a';
    c.lineWidth = 1.4;
    c.stroke();
    c.clip();
    // 주사선
    c.fillStyle = 'rgba(90,255,155,0.05)';
    for (let gy = sy; gy < sy + sh; gy += 3) c.fillRect(sx, gy, sw, 1);

    // 줄별 등장 시점: 0.0, 0.8, 1.6, 2.2 (넷째 줄은 0.6초 늦고 천천히)
    const times = [0.0, 0.8, 1.6, 2.2];
    T.screenLines.forEach((item, idx) => {
      const dt = t - times[idx];
      if (dt < 0) return;
      const a = clamp(dt / (idx === 3 ? 0.85 : 0.35));
      const ly = sy + 24 + idx * 49;
      c.save();
      c.globalAlpha = a;
      D.text(c, item.text, sx + 10, ly, [13, 900], '#fff6d8', 'left');
      D.text(c, item.meta, sx + 10, ly + 17, [10, 700], '#7dffb2', 'left');
      c.restore();
    });
    c.restore();
  }

  class P3Ch4Screen extends H.NightScreen {
    constructor(id, done) {
      super(id, done);
      this.seq = seq[id];
    }

    revealLine() {
      // 캔버스(drawDialogBox / radioP3C4)로만 대사를 그려 HTML DOM(this.dialog)과 겹치지 않게 한다.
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

      // 8-1. 118판 앞
      if (kind === 'roomRadio' || kind === 'roomSol' || kind === 'contrailPass') {
        bgFit(c, 'ch3_home_night', 28);
        shade(c, 0.16, '#0c1026');
        fig(c, 'sol34_radio_ear', 110, 222, 54);
        if (kind === 'contrailPass') {
          c.save();
          c.strokeStyle = 'rgba(196,158,248,0.85)';
          c.lineWidth = 2.5; c.setLineDash([6, 4]);
          c.beginPath();
          c.moveTo(62, 112);
          c.lineTo(mix(62, 138, k), mix(112, 88, k));
          c.stroke();
          c.setLineDash([]);
          c.restore();
        }
      }

      // 8-2. 119판 끝
      else if (kind === 'alleyChase' || kind === 'alleyTalk' || kind === 'solRunOut') {
        bgFit(c, 'ch3_alley', 70);
        shade(c, 0.16, '#0c1026');
        if (kind === 'alleyChase') {
          drawShadowDawnstar(c, t, { x: mix(95, 205, k), y: 52, w: 96, noSway: true }); // 모두 오른쪽으로 (수정 51)
          fig(c, 'plane_hawk_side', mix(20, 130, k), 96, 18, true);
          fig(c, 'plane_owl_side', mix(-12, 98, k), 112, 16, true);
        } else {
          drawShadowDawnstar(c, t, { x: 205, y: 52, w: 96 });
          fig(c, 'plane_hawk_side', 130, 96, 18, true);
          fig(c, 'plane_owl_side', 98, 112, 16, true);
        }
        if (kind === 'solRunOut') {
          fig(c, 'sol2_run_' + frame(t, 0.14), mix(140, 385, k), 222, 58);
        } else {
          fig(c, 'sol34_radio_ear', 140, 222, 50);
        }
      }

      // 8-3. 120판 앞
      else if (kind === 'motoArrive' || kind === 'neoulHelmet') {
        bgFit(c, 'p3c2_park_night', 145);
        fig(c, 'sol34_radio_ear', 120, 210, 48);
        if (kind === 'motoArrive') {
          fig(c, 'neoul3_moto', mix(-40, 230, k), 214, 72);
        } else {
          fig(c, 'neoul34_helmet_off', 230, 210, 62, true);
        }
      }

      // 8-5. 122판 끝
      else if (kind === 'fourLines') {
        bgFit(c, 'p3c2_park_night', 145);
        shade(c, 0.65, '#071410');
        drawFourSentences(c, t);
      } else if (kind === 'parkTalk') {
        bgFit(c, 'p3c2_park_night', 145);
        drawSkyChase(c, t);
        fig(c, 'radio_set_3', 196, 210, 50);
        fig(c, 'sol34_radio_ear', 146, 210, 46);
        fig(c, 'neoul34_read_screen', 246, 210, 60);
      } else if (kind === 'shadowVanish' || kind === 'skyRadio') {
        bgFit(c, 'p3c2_park_night', 145);
        drawSkyChase(c, t, { shadowAlpha: kind === 'shadowVanish' ? 1 - k : 0 });
        fig(c, 'radio_set_3', 196, 210, 50);
        fig(c, 'sol34_radio_ear', 146, 210, 46);
        fig(c, 'neoul34_read_screen', 246, 210, 60);
      } else if (kind === 'helmetCall') {
        bgFit(c, 'p3c2_park_night', 145);
        fig(c, 'radio_set_3', 196, 210, 50);
        fig(c, 'sol2_run_' + frame(t, 0.14), mix(170, 355, clamp(t / 1.4)), 210, 52);
        fig(c, 'neoul34_helmet_call', 246, 210, 60);
      }

      // 8-6. 123판 앞
      else if (kind === 'wardEnter' || kind === 'wardTalk') {
        bgFit(c, 'p3c4_ward_night', 62);
        // 병동 환자 3명
        for (const [key, px, pw] of [['ward34_oldman_restless', 108, 56], ['ward34_woman_restless', 181, 56], ['ward34_boy_restless', 251, 40]]) {
          const im = H.img(key);
          if (im) { const h = pw * im.height / im.width; c.drawImage(im, px - pw / 2, 181 - h, pw, h); }
        }
        const sx = kind === 'wardEnter' ? mix(-10, 40, k) : 40;
        fig(c, 'sol34_pant', sx, 228, 52);
        fig(c, kind === 'wardEnter' ? 'nuri34_chart' : 'nuri34_surprised', 300, 228, 74, kind !== 'wardEnter');
      }

      // 8-7. 125판 끝
      else if (kind === 'roofStory' || kind === 'nuriCry' || kind === 'hugHold' || kind === 'hugRadio' || kind === 'whiteFade') {
        bgFit(c, 'p3c4_roof_dawn', 70);
        if (kind === 'roofStory') {
          fig(c, 'sol34_sit_dawn', 166, 196, 46);
          fig(c, 'nuri34_sit_dawn', 196, 196, 52);
        } else if (kind === 'nuriCry') {
          fig(c, 'sol34_sit_dawn', 166, 196, 46);
          fig(c, 'nuri34_sit_cry', 196, 196, 52);
        } else {
          fig(c, 'nuri34_hug_sol_sit', 181, 196, 54);
        }
        if (kind === 'whiteFade') {
          shade(c, k * 0.96, '#fff8eb');
        }
      }

      else if (kind === 'fade') {
        shade(c, k);
      }

      // 대사 창
      if (this.line) {
        const [who, face, text] = this.line;
        if (RADIO_WHOS.has(who)) {
          radioP3C4(c, who, text, 14, 488, 332, 92, t);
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

  H.P3Ch4Screen = P3Ch4Screen;
})();
