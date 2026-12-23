// 4부 3장 컷신 (8-9, 8-10). 모든 대사와 화면 문구는 임시.
(function () {
  const H = window.HG, T = H.text.p4ch3, D = H.ui.draw;
  const { clamp, mix, panel } = H.p3ch1Art;
  const { drawSpark } = H.p4ch1Art;
  const { drawSeated } = H.p4ch3Art;

  const seq = {
    // 8-9. 146판 앞 — 물가 공사장
    before146: [
      ['yardTalk', T.cut.before146],
      ['neoulExit', 0.8],
      ['fade', 0.3],
    ],
    // 8-10. 148판 끝 — 4부 끝 (다시 하기에서도 재생)
    148: [
      ['radioNews', T.cut.after148Radio, 'radio'],
      ['solHappy', T.cut.after148Sol],
      ['daonSmile', 1.0],
      ['formationPan', 5.0, 'chime'],
      ['partEnd', 2.0],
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

  function bgFit(c, key, lift = 70) {
    const im = H.img(key); if (!im) return;
    const scale = 360 / im.width;
    c.drawImage(im, 0, -lift, 360, im.height * scale);
    H.bgGround(c, im, lift, key); // 수정 42. 아래 빈칸에 땅을 이음
  }

  class P4Ch3Screen extends H.NightScreen {
    constructor(id, done) {
      super(id, done);
      this.seq = seq[id];
    }

    revealLine() {
      this.pause = 0; this.time = 0;
      if (this.line && this.line[0] === '라디오') H.sfx.play('radio');
    }

    shownLen() { return Math.floor(this.time * 26); }
    shown() { return this.line ? (this.line[2] || '').slice(0, this.shownLen()) : ''; }

    pointer(type) {
      if (type !== 'up') return;
      if (!this.line) return;
      if (this.pause) { this.revealLine(); return; }
      const text = this.line[2] || '';
      if (this.line[0] !== '라디오' && this.shownLen() < text.length) {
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

      // ---- 8-9. 146판 앞 — 물가 공사장 ----
      if (kind === 'yardTalk' || kind === 'neoulExit') {
        bgFit(c, 'p4c3_yard_morning', 70);
        fig(c, 'small_wreck_plate', 228, 184, 7);
        fig(c, 'small_wreck_pipe', 262, 176, 12);
        fig(c, 'factory_chunk_free', 320, 182, 32);
        fig(c, 'raft_3', 300, 204, 20);
        fig(c, 'daon43_watch_debris', 110, 226, 72);
        if (kind === 'yardTalk') {
          const nx = this.lineNo === 0 ? mix(20, 62, clamp(t / 0.8)) : 62;
          const nw = Math.floor(t * 5) % 2 === 0 ? 'neoul_walk_1' : 'neoul_walk_2';
          fig(c, this.lineNo === 0 && t < 0.8 ? nw : 'neoul_walk_1', nx, 226, 74);
        } else {
          const nw = Math.floor(t * 6) % 2 === 0 ? 'neoul_walk_1' : 'neoul_walk_2';
          fig(c, nw, mix(62, 390, k), 226, 74);
        }
      }

      // ---- 8-10. 148판 끝 — 4부 끝 ----
      else if (kind === 'radioNews' || kind === 'solHappy' || kind === 'daonSmile') {
        bgFit(c, 'p4c3_yard_morning', 70);
        fig(c, 'sandbag_3', 172, 226, 30);
        fig(c, 'radio_set_1', 178, 190, 14);
        drawSeated(c, 'daon43_sit_sky', 202, 206, 50);
        drawSeated(c, 'neoul43_sit_sky', 228, 206, 48);
        drawSeated(c, 'sol43_bomi_lap', 254, 206, 48);
        drawSeated(c, 'nuri43_sit_sky', 282, 206, 50);
      } else if (kind === 'formationPan') {
        const im = H.img('news_formation_return');
        if (im) {
          // 5초, 오른쪽 → 왼쪽으로 아주 천천히 흐름 + 기체 비행운 반짝임
          const drawH = 236, drawW = drawH * im.width / im.height; // ~419px
          const maxShift = Math.max(0, drawW - 360);
          const ox = -mix(maxShift, 0, k);
          const oy = 202;
          c.save();
          c.beginPath(); c.rect(0, oy, 360, drawH); c.clip();
          c.drawImage(im, ox, oy, drawW, drawH);
          // 비행운 반짝임
          const pts = [[0.25, 0.34], [0.46, 0.40], [0.68, 0.32], [0.82, 0.44]];
          pts.forEach(([fx, fy], i) => {
            const cyc = (t + i * 0.65) % 1.6;
            if (cyc < 0.45) drawSpark(c, ox + fx * drawW, oy + fy * drawH, cyc / 0.45, 12, '#fff7d0');
          });
          c.restore();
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

      if (this.line) {
        const [who, face, text] = this.line;
        if (who === '라디오') this.drawRadioBox(c, who, text);
        else this.drawDialogBox(c, who, face, text);
      }
    }

    drawRadioBox(c, who, text) {
      const box = { x: 14, y: 488, w: 332, h: 92 };
      panel(c, box.x, box.y, box.w, box.h, '#FFCD5A');
      const im = H.img('radio_set_1');
      if (im) H.drawFit(c, im, box.x + 42, box.y + 46, 54, 54);
      const tx = box.x + 80;
      D.text(c, who, tx, box.y + 18, [13, 900], '#FFCD5A', 'left');
      c.save();
      c.font = '800 12.5px ' + H.ui.font;
      H.p2.wrap(c, text, box.w - (tx - box.x) - 12).forEach((s, i) => {
        D.text(c, s, tx, box.y + 40 + i * 17, [12.5, 800], '#fff6d8', 'left');
      });
      c.restore();
    }

    drawDialogBox(c, who, face, text) {
      const box = { x: 14, y: 488, w: 332, h: 92 };
      panel(c, box.x, box.y, box.w, box.h, '#c9963a');
      const keyMap = { '다온': 'daon', '너울': 'neoul', '누리': 'nuri', '솔': 'sol' };
      const k = keyMap[who];
      if (k && face) H.p2.drawFace(c, k, face, box.x + 40, box.y + 46, 62, false);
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

  H.P4Ch3Screen = P4Ch3Screen;
})();
