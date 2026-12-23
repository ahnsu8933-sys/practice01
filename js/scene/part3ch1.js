// 3부 1장 컷신 (8-1 ~ 8-9). [원작] 대사 외 임시.
(function () {
  const H = window.HG, T = H.text.p3ch1, D = H.ui.draw;
  const { radioBox, drawShadowFort, frame, clamp, mix } = H.p3ch1Art;

  const RADIO_WHOS = new Set(['폭풍눈', '윤새벽', '도바위', '방패별']);
  const RADIO_STYLE = {
    '폭풍눈': { who: '폭풍눈', color: '#9a6aff', staticOnly: true },
    '윤새벽': { who: '윤새벽 · 올빼미', img: 'pilot_saebyeok_bust', color: '#c9b6ff' },
    '도바위': { who: '도바위 · 황소', img: 'pilot_bawi_bust', color: '#ecd7b7' },
    '방패별': { who: '방패별', crop: { name: 'news_shield_return', rect: [150, 120, 630, 310] }, color: '#ffd86b' },
  };

  const seq = {
    // 8-1. 3부 시작 (90판 앞)
    start: [['morning', 1.2, 'unlock'], ['talk', T.cut.start], ['fade', 0.4]],
    // 8-2. 91판 끝 — 확성기
    91: [
      ['zoom', 0.6, 'radio'],
      ['storm', T.cut.radio91Storm, 'radio'],
      ['saebyeok', T.cut.radio91Saebyeok, 'radio'],
      ['solSilent', 0.8],
      ['neoulAsk', T.cut.after91Neoul],
      ['fade', 0.35],
    ],
    // 8-3. 92판 앞 — 그림자 요새
    before92: [
      ['fortNews', 2.0, 'rumble'],
      ['broadcast', 2.2, 'siren'],
      ['nuriTalk', T.cut.before92Nuri],
      ['fade', 0.35],
    ],
    // 8-4. 94판 끝 — 학교 쪽
    94: [
      ['smoke', 0.8, 'boom'],
      ['talk', T.cut.after94],
      ['solRun', 0.9, 'swish'],
      ['fade', 0.35],
    ],
    // 8-5. 96판 끝 — 통로의 불
    96: [
      ['cross', 0.6, 'chime'],
      ['wiggle', 0.4],
      ['bomiFace', 0.8],
      ['talk', T.cut.after96],
      ['fade', 0.35],
    ],
    // 8-5-1. 97판 끝 — 친구들
    97: [
      ['talk', T.cut.after97],
      ['toStreet', 0.6],
      ['fade', 0.35],
    ],
    // 8-7. 99판 끝 — 도바위의 무전
    99: [
      ['glare', 0.8, 'rumble'],
      ['bawi', T.cut.after99Bawi, 'radio'],
      ['fade', 0.35],
    ],
    // 8-8. 100판 앞 — 원본 방패별
    before100: [
      ['returnNews', 2.0, 'signal'],
      ['shieldRadio', T.cut.before100Shield, 'radio'],
      ['fade', 0.35],
    ],
    // 8-9. 100판 끝 — 금빛 방패와 봄이의 첫 말
    100: [
      ['domeNews', 2.0, 'chime'],
      ['endRadio', T.cut.after100Radio, 'radio'],
      ['goldSky', 0.6, 'chime'],
      ['neoulCheer', T.cut.after100Neoul],
      ['daonSmile', 0.6],
      ['bomiRun', 1.0],
      ['bomiWord', 1.8, 'ding'],
      ['daonLift', 1.2],
      ['fade', 0.55],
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

  function portrait(c, key, n, x = 180, y = 478, h = 235) {
    const name = key + (key === 'yeseo' || key === 'bawi' ? '_face_' : '2_face_') + n;
    fig(c, name, x, y, h);
  }

  function newsWide(c, key) {
    shade(c, 1);
    const im = H.img(key); if (!im) return;
    c.drawImage(im, 0, 219, 360, 202);
  }

  class P3Ch1Screen extends H.NightScreen {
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
      const p = this.phase, k = this.line ? 1 : clamp(this.time / this.duration), t = this.clock, f = frame(t);
      c.save();
      switch (this.id) {
        case 'start': {
          view(c, 'p3c1_street_1', 1.45, 165, 95);
          const u = p === 'morning' ? k : 1;
          fig(c, 'shelter_family', mix(36, 70, u), 310, 44);
          fig(c, 'shelter_elders', mix(20, 46, u), 310, 44);
          fig(c, 'daon2_idle', mix(65, 165, u), 310, 74);
          fig(c, 'sol5_carry_bomi_1', mix(52, 128, u), 310, 68);
          fig(c, 'neoul2_idle', mix(80, 210, u), 310, 74);
          if (p === 'morning' && this.time < 0.6) {
            shade(c, (1 - this.time / 0.6) * 0.65, '#fff3cf');
          }
          break;
        }
        case 91: {
          const z = p === 'zoom' ? mix(1.35, 2.05, k) : 2.05;
          view(c, 'p3c1_street_1', z, 127, mix(80, 118, (z - 1.35) / 0.7));
          fig(c, 'speaker_3', 127, 214, 46);
          fig(c, 'neoul31_speaker_wire', 114, 310, 74);
          break;
        }
        case 'before92': {
          if (p === 'fortNews' || p === 'broadcast') {
            newsWide(c, 'news_shadow_shield');
            for (const [x, dx] of [[0, 32], [360, -32]]) {
              const g = c.createLinearGradient(x, 0, x + dx, 0);
              g.addColorStop(0, 'rgba(255,32,20,' + (0.45 + 0.25 * Math.sin(8 * t)) + ')');
              g.addColorStop(1, 'rgba(255,32,20,0)');
              c.fillStyle = g; c.fillRect(x, 0, dx, 640);
            }
            if (p === 'broadcast') {
              c.fillStyle = 'rgba(22,12,22,0.92)';
              c.fillRect(0, 440, 360, 66);
              c.fillStyle = '#c82822'; c.fillRect(0, 440, 360, 3); c.fillRect(0, 503, 360, 3);
              D.text(c, '비상 방송', 180, 456, [12, 900], '#ff9b8a', 'center');
              c.save(); c.font = '800 13px ' + H.ui.font;
              H.p2.wrap(c, T.emergencyBroadcast, 324).forEach((s, i) => {
                D.text(c, s, 180, 476 + i * 16, [13, 800], '#fff4da', 'center');
              });
              c.restore();
            }
          } else {
            view(c, 'p3c1_street_2', 1.45, 175, 95);
            fig(c, 'nuri31_tent_rope', 140, 310, 72);
          }
          break;
        }
        case 94: {
          view(c, 'p3c1_street_3', 1.5, 210, 95);
          fig(c, 'street_barrier_3', 262, 316, 46);
          fig(c, 'nuri31_call', 96, 310, 70);
          fig(c, 'daon31_sandbag', 196, 310, 74);
          if (p === 'smoke') {
            for (let i = 0; i < 6; i++) {
              H.drawFit(c, H.img('rubble_dust_' + (i % 3 + 1)), 310 + (i - 2) * 8, 250 - k * 42 - i * 6, 34, 28, 0, 0.85 * (1 - k * 0.4));
            }
          }
          if (p === 'solRun') {
            fig(c, 'sol2_run_' + frame(t, 0.15), mix(210, 385, k), 310, 66);
          } else {
            fig(c, 'sol2_brave', 238, 310, 56);
          }
          break;
        }
        case 96: {
          c.save();
          view(c, 'p3c1_tunnel_1', 1.4, 180, 70);
          if (p === 'cross') {
            c.globalAlpha = k;
            c.drawImage(H.img('p3c1_tunnel_2'), 0, 0, 360, 640);
          } else {
            c.drawImage(H.img('p3c1_tunnel_2'), 0, 0, 360, 640);
          }
          c.restore();
          c.save();
          view(c, 'p3c1_tunnel_2', 1.4, 180, 70);
          const wx = p === 'wiggle' ? Math.sin(t * 32) * 2 : 0;
          fig(c, 'sol31_bomi_walk_1', 180 + wx, 286, 78);
          c.restore();
          break;
        }
        case 97: {
          if (p === 'toStreet') {
            c.save(); view(c, 'p3c1_tunnel_2', 1.4, 180, 70); c.restore();
            c.save(); c.globalAlpha = k; view(c, 'p3c1_street_3', 1.45, 180, 95); c.restore();
          } else {
            view(c, 'p3c1_tunnel_2', 1.4, 180, 70);
            fig(c, 'sol31_call_friends', 236, 286, 74, true);
            fig(c, 'yeseo_relief', 165, 286, 48);
            fig(c, 'friend_1_safe', 122, 286, 44);
            fig(c, 'friend_2_safe', 90, 286, 44);
            fig(c, 'friend_3_safe', 60, 286, 44);
          }
          break;
        }
        case 99: {
          const sx = p === 'glare' && window.HG.settings.get('shake') ? Math.sin(t * 50) * 3 : 0;
          c.translate(sx, 0);
          view(c, 'p3c1_street_3', 1.42, 185, 86);
          fig(c, 'street_barrier_2', 262, 316, 46);
          fig(c, 'daon31_sandbag', 196, 310, 74);
          fig(c, 'neoul31_speaker_wire', 142, 310, 74);
          c.restore();
          c.save();
          drawShadowFort(c, t, p === 'glare' ? 1 : 0.65, 0);
          break;
        }
        case 'before100': {
          newsWide(c, 'news_shield_return');
          if (p === 'returnNews') {
            const g = c.createRadialGradient(110, 285, 10, 110, 285, 180);
            g.addColorStop(0, 'rgba(255,232,140,' + (0.35 * Math.sin(Math.PI * k)) + ')');
            g.addColorStop(1, 'rgba(255,232,140,0)');
            c.fillStyle = g; c.fillRect(0, 219, 360, 202);
          }
          break;
        }
        case 100: {
          if (p === 'domeNews' || p === 'endRadio') {
            newsWide(c, 'news_shield_dome');
          } else {
            view(c, 'p3c1_street_3', 1.42, 180, 92);
            fig(c, 'street_barrier_3', 262, 316, 46);
            fig(c, 'neoul31_sky', 110, 310, 72);
            fig(c, 'sol31_call_friends', 152, 310, 72);
            if (p === 'daonLift' || p === 'fade') {
              fig(c, 'daon31_lift_bomi', 230, 310, 80);
            } else {
              fig(c, 'daon31_sky', 230, 310, 72);
              if (p === 'bomiRun') {
                fig(c, 'bomi31_run_' + frame(t, 0.16), mix(40, 204, k), 310, 36);
              } else if (p === 'bomiWord') {
                fig(c, 'bomi5_reach', 204, 310, 36);
              }
            }
            if (p === 'goldSky') {
              const g = c.createLinearGradient(0, 0, 0, 260);
              g.addColorStop(0, 'rgba(255,226,120,' + (0.55 * k) + ')');
              g.addColorStop(1, 'rgba(255,226,120,0)');
              c.fillStyle = g; c.fillRect(0, 0, 360, 260);
            }
          }
          break;
        }
      }
      c.restore();

      // 상반신 침묵 컷 & 봄이의 첫 말 말풍선
      if (p === 'solSilent') portrait(c, 'sol', 3, 180, 500, 232);
      if (p === 'bomiFace') portrait(c, 'bomi', 4, 180, 500, 210);
      if (p === 'daonSmile') portrait(c, 'daon', 1, 180, 500, 232);
      if (p === 'daonLift') portrait(c, 'daon', 5, 180, 500, 232);
      if (p === 'bomiWord' && this.time >= 0.6) {
        // 봄이의 첫 말: 크게, 0.6초 늦게 뜸
        c.save();
        const s = clamp((this.time - 0.6) / 0.18);
        c.translate(180, 390); c.scale(0.85 + 0.15 * s, 0.85 + 0.15 * s);
        D.bubble(c, -96, -34, 192, 68, 22, 46);
        D.text(c, T.cut.bomiFirstWord, 0, 2, [28, 900], '#342323', 'center');
        c.restore();
      }
      if (p === 'fade') shade(c, k);

      if (!this.line) return;
      const [who, n, line] = this.line;
      if (RADIO_WHOS.has(who)) {
        const st = Object.assign({ line }, RADIO_STYLE[who]);
        radioBox(c, st, 12, 434, 336, 98, t);
        D.nextMark(c, 330, 516, t);
      } else {
        shade(c, 0.13);
        const key = H.p2.WHO_KEY[who];
        if (key) {
          portrait(c, key, this.dialog.blink > 0 && key !== 'bomi' ? 6 : n, who === '솔' || who === '다온' ? 250 : 110, 481, 210);
        }
        this.dialog.draw(c);
      }
    }
  }

  H.P3Ch1Screen = P3Ch1Screen;
})();
