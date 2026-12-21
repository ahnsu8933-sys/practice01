// 3부 2장 컷신 (8-1 ~ 8-6). [원작] 대사 외 임시.
(function () {
  const H = window.HG, T = H.text.p3ch2, D = H.ui.draw;
  const { clamp, mix } = H.p3ch1Art;
  const { drawBeacons, radioP3C2 } = H.p3ch2Art;

  const RADIO_WHOS = new Set(['길잡이', '먹구름']);

  const seq = {
    // 8-1. 101판 앞 — 격납고
    before101: [
      ['motoIn', 1.0, 'rumble'],
      ['chiefTalk', T.cut.before101Chief],
      ['neoulTalk', T.cut.before101Neoul],
      ['fade', 0.35],
    ],
    // 8-2. 103판 끝 — 등불
    103: [
      ['lantern', T.cut.after103Chief],
      ['flashback', 1.0, 'chime'],
      ['neoulFirm', 0.8],
      ['fade', 0.4],
    ],
    // 8-3. 104판 앞 — 두 불빛
    before104: [
      ['twoLights', 2.0, 'rumble'],
      ['beaconRadio', T.cut.before104Beacon, 'radio'],
      ['parkSol', T.cut.before104Sol],
      ['fade', 0.35],
    ],
    // 8-4. 106판 끝 — 언덕길
    106: [
      ['vanish', 0.8, 'chime'],
      ['warmRoad', 0.6],
      ['beaconClear', T.cut.after106Beacon, 'radio'],
      ['talk', T.cut.after106Talk],
      ['fade', 0.4],
    ],
    // 8-5. 107판 앞 — 비
    before107: [
      ['rainStart', 0.7, 'rumble'],
      ['cloudRadio', T.cut.before107Cloud, 'radio'],
      ['daonTalk', T.cut.before107Daon],
      ['fade', 0.35],
    ],
    // 8-6. 108판 끝 — 갬
    108: [
      ['sunlight', 0.6, 'chime'],
      ['cloudClear', T.cut.after108Cloud, 'radio'],
      ['hugTalk', T.cut.after108Talk],
      ['nuriSmile', 0.8],
      ['fade', 0.5],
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

  function view(c, key, z, center, top) {
    const im = H.img(key); if (!im) return;
    c.translate(180, 0); c.scale(z, z); c.translate(-center, -top);
    c.imageSmoothingQuality = 'high';
    c.drawImage(im, 0, 0, 360, 640);
  }

  function portrait(c, key, n, x = 180, y = 478, h = 230) {
    const name = key + (key === 'yeseo' || key === 'bawi' || key === 'chief' ? '_face_' : '2_face_') + n;
    fig(c, name, x, y, h);
  }

  function newsWide(c, key) {
    shade(c, 1);
    const im = H.img(key); if (!im) return;
    c.drawImage(im, 0, 219, 360, 202);
  }

  // 103판 끝 회상: 기장 모자를 쓴 너울 (세피아 빛 + 흐린 가장자리)
  function drawSepiaMemory(c, k) {
    const im = H.img('neoul_face_cap_tearful'); if (!im) return;
    const w = 220, h = w * im.height / im.width;
    const cx = 180, cy = 280;
    c.save();
    shade(c, 0.72, '#1a1109');
    c.globalAlpha = Math.sin(Math.min(1, k) * Math.PI) * 0.25 + 0.75;
    c.save();
    c.beginPath(); c.ellipse(cx, cy, w * 0.48, h * 0.48, 0, 0, Math.PI * 2); c.clip();
    c.drawImage(im, cx - w / 2, cy - h / 2, w, h);
    c.fillStyle = 'rgba(180,120,50,0.34)';
    c.fillRect(cx - w / 2, cy - h / 2, w, h);
    c.restore();
    // 가장자리 비네트
    const g = c.createRadialGradient(cx, cy, w * 0.25, cx, cy, w * 0.52);
    g.addColorStop(0, 'rgba(26,17,9,0)');
    g.addColorStop(1, 'rgba(26,17,9,0.92)');
    c.fillStyle = g;
    c.fillRect(cx - w * 0.6, cy - h * 0.6, w * 1.2, h * 1.2);
    c.restore();
  }

  class P3Ch2Screen extends H.NightScreen {
    constructor(id, done) {
      super(id, done);
      this.seq = seq[id];
    }

    revealLine() {
      if (this.line && RADIO_WHOS.has(this.line[0])) {
        this.time = 0; this.pause = 0;
        return;
      }
      super.revealLine();
    }

    pointer(type) {
      if (this.line && RADIO_WHOS.has(this.line[0])) {
        if (type === 'up' && this.time > 0.15) {
          if (++this.lineNo < this.duration.length) this.show();
          else this.next();
        }
        return;
      }
      return super.pointer(type);
    }

    draw(c) {
      const p = this.phase, k = this.line ? 1 : clamp(this.time / this.duration), t = this.clock;
      c.save();
      switch (this.id) {
        case 'before101': {
          view(c, 'p3c2_hangar', 1.65, 130, 62);
          if (p === 'motoIn') {
            fig(c, 'neoul3_moto', mix(10, 74, k), 278, 64);
            fig(c, 'chief_crossed', mix(220, 162, k), 278, 72, true);
          } else {
            fig(c, 'neoul32_greet', 74, 278, 70);
            fig(c, p === 'neoulTalk' ? 'chief_welcome' : 'chief_crossed', 162, 278, 72, true);
          }
          break;
        }
        case 103: {
          view(c, 'p3c2_whale_bay', 1.75, 180, 62);
          fig(c, 'whale_lantern_2', 180, 222, 36);
          fig(c, 'neoul32_remember', 140, 278, 70);
          fig(c, 'chief_remember', 230, 278, 72, true);
          break;
        }
        case 'before104': {
          if (p === 'twoLights' || p === 'beaconRadio') {
            newsWide(c, 'news_two_lights');
          } else {
            view(c, 'p3c2_park_night', 1.38, 180, 118);
            H.nightArt.person(c, 'sol32_tune', 88, 355, 64, false, 1);
            H.nightArt.person(c, 'lost32_family_entranced', 278, 355, 42, false, 1);
            c.restore();
            c.save();
            drawBeacons(c, t);
          }
          break;
        }
        case 106: {
          view(c, 'p3c2_hill_road', 1.4, 180, 86);
          H.nightArt.person(c, 'neoul3_moto_sol', 120, 322, 64, false, 1);
          H.nightArt.person(c, 'lost32_family_awake', 260, 322, 42, true, 1);
          c.restore();
          c.save();
          const badA = p === 'vanish' ? 1 - k : 0;
          const bcs = drawBeacons(c, t, { badAlpha: badA });
          H.nightArt.beam(c, bcs.gx, bcs.gy, 60, 330, 310, 330, '#FFCD5A', 0.34);
          if (p === 'warmRoad' || p === 'beaconClear' || p === 'talk') {
            const wk = p === 'warmRoad' ? k : 1;
            const g = c.createLinearGradient(0, 220, 0, 400);
            g.addColorStop(0, 'rgba(255,212,110,0)');
            g.addColorStop(1, 'rgba(255,212,110,' + (0.28 * wk) + ')');
            c.fillStyle = g; c.fillRect(0, 220, 360, 180);
          }
          break;
        }
        case 'before107': {
          view(c, 'p3c2_hall_rain', 1.4, 180, 60);
          fig(c, 'daon32_hammer_up', 135, 280, 96);
          fig(c, 'nuri32_blanket', 295, 280, 58);
          for (const lx of [135, 195, 265]) {
            const dk = (t * 1.5 + lx * 0.01) % 1;
            c.fillStyle = '#72c8ff';
            c.beginPath(); c.arc(lx, 130 + dk * dk * 145, 3, 0, Math.PI * 2); c.fill();
          }
          break;
        }
        case 108: {
          view(c, 'p3c2_hall_sun', 1.45, 180, 62);
          fig(c, 'shelter_family', 246, 280, 42);
          if (p === 'sunlight' || p === 'cloudClear') {
            fig(c, 'nuri32_coat', 114, 280, 66);
            fig(c, 'sol32_blanket', 172, 280, 42);
          } else {
            fig(c, 'nuri5_hug_sol', 150, 280, 70);
          }
          if (p === 'sunlight') {
            shade(c, (1 - k) * 0.35, '#fff6cc');
          }
          break;
        }
      }
      c.restore();

      if (p === 'flashback') drawSepiaMemory(c, k);
      if (p === 'neoulFirm') portrait(c, 'neoul', 5, 180, 500, 232);
      if (p === 'nuriSmile') portrait(c, 'nuri', 1, 180, 500, 232);
      if (p === 'fade') shade(c, k);

      if (!this.line) return;
      const [who, n, line] = this.line;
      if (RADIO_WHOS.has(who)) {
        radioP3C2(c, who, line, 12, 434, 336, 98);
        D.nextMark(c, 330, 516, t);
      } else {
        shade(c, 0.13);
        const key = H.p2.WHO_KEY[who];
        if (key) {
          const blink = this.dialog.blink > 0 && key !== 'bomi' && key !== 'chief';
          portrait(c, key, blink ? 6 : n, who === '솔' || who === '다온' || who === '정비반장' ? 248 : 112, 481, 210);
        }
        this.dialog.draw(c);
      }
    }
  }

  H.P3Ch2Screen = P3Ch2Screen;
})();
