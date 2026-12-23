// 4부 2장 컷신 (8-1 ~ 8-7). [원작]·[확정] 대사 외 임시.
(function () {
  const H = window.HG, T = H.text.p4ch2, D = H.ui.draw;
  const { clamp, mix, panel, softCrop } = H.p3ch1Art;
  const { radioP3C5 } = H.p3ch5Art;
  const { drawSpark } = H.p4ch1Art;
  const { drawGrayStream, drawFloorGray } = H.p4ch2Art;

  const RADIO_WHOS = new Set(['복제 공장', '관제탑', '무전기', '구름고래 방송', '하람', '한보람']);
  const VOICE_IMG = {
    garam: 'garam_face_wistful',
    taesan: 'taesan_face_gentle',
    haram: 'haram_face_smile',
    han: 'han_face_radio',
  };

  const seq = {
    // 8-1. 138판 앞 — 공장
    before138: [
      ['factoryNews', 4.0, 'rumble'],
      ['factoryRadio', T.cut.before138Factory, 'radio'],
      ['cityStatic', 0.6, 'radio'],
      ['towerRadio', T.cut.before138Tower, 'radio'],
      ['parkEnter', 0.8],
      ['fade', 0.3],
    ],
    // 8-2. 139판 끝 — 솔과 가람
    139: [
      ['solTalk', T.cut.after139],
      ['garamRelease', 1.6, 'chime'],
      ['fade', 0.35],
    ],
    // 8-3. 140판 앞 — 방송실
    before140: [
      ['broadcastIntro', T.cut.before140, 'radio'],
      ['fade', 0.3],
    ],
    // 8-4. 141판 끝 — 너울과 태산
    141: [
      ['neoulBroadcast', T.cut.after141Broadcast],
      ['taesanRelease', 0.8, 'chime'],
      ['memoZoom', 1.5],
      ['memoTalk', T.cut.after141Memo],
      ['fade', 0.35],
    ],
    // 8-5. 143판 끝 — 봄이와 하람
    143: [
      ['haramRadio', T.cut.after143Haram, 'radio'],
      ['bomiListen', 1.2],
      ['badgeZoom', 1.8, 'chime'],
      ['nuriTalk', T.cut.after143Nuri],
      ['fade', 0.35],
    ],
    // 8-6. 144판 앞 — 구름고래 칸
    before144: [
      ['gatherTalk', T.cut.before144],
      ['climbLadder', 0.8],
      ['fade', 0.3],
    ],
    // 8-7. 145판 끝 — 놓아 주기 (다시 하기에서도 재생)
    145: [
      ['lanternGlow', 0.6, 'chime'],
      ['boramTalk', T.cut.after145Boram],
      ['boramRelease', 1.0, 'chime'],
      ['factoryBye', T.cut.after145Factory, 'radio'],
      ['lightsNews', 4.0, 'chime'],
      ['fade', 0.45],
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

  function bgFit(c, key, lift = 62) {
    const im = H.img(key); if (!im) return;
    const scale = 360 / im.width;
    c.drawImage(im, 0, -lift, 360, im.height * scale);
    H.bgGround(c, im, lift, key); // 수정 42. 아래 빈칸에 땅을 이음
  }

  // 붙잡힌 목소리 얼굴 (회색 + 잡음 줄 2~3개 / 놓아 줄 때 원래 색으로 복원)
  function drawVoicePortrait(c, imgKey, cx, cy, d, colorized, t, alpha = 1) {
    const im = H.img(imgKey);
    const r = d / 2;
    c.save();
    c.globalAlpha *= clamp(alpha);
    c.beginPath(); c.arc(cx, cy, r, 0, Math.PI * 2); c.clip();
    c.fillStyle = '#181e2c';
    c.fillRect(cx - r, cy - r, d, d);
    if (im) {
      if (!colorized) c.filter = 'grayscale(100%) brightness(80%)';
      const s = Math.max(d / im.width, d / im.height);
      const w = im.width * s, h = im.height * s;
      c.drawImage(im, cx - w / 2, cy - h / 2, w, h);
      c.filter = 'none';
    }
    if (!colorized) {
      c.fillStyle = 'rgba(210,218,230,0.36)';
      for (let i = 0; i < 3; i++) {
        const ly = cy - r + ((t * 42 + i * 21) % d);
        c.fillRect(cx - r, ly, d, 1.5);
      }
    }
    c.restore();
    c.save();
    c.globalAlpha *= clamp(alpha);
    c.beginPath(); c.arc(cx, cy, r, 0, Math.PI * 2);
    c.strokeStyle = colorized ? '#ffd25a' : '#a8b0c0';
    c.lineWidth = 2; c.stroke();
    c.restore();
  }

  // 스피커 아이콘 (구름고래 방송)
  function drawSpeakerIcon(c, cx, cy, d) {
    c.save();
    c.translate(cx, cy);
    c.fillStyle = '#252c44'; c.strokeStyle = '#c8d0e0'; c.lineWidth = 1.8;
    c.beginPath(); c.arc(0, 0, d / 2 - 2, 0, Math.PI * 2); c.fill(); c.stroke();
    c.fillStyle = '#d8e0f0';
    c.beginPath();
    c.moveTo(-12, -5); c.lineTo(-4, -5); c.lineTo(8, -13); c.lineTo(8, 13); c.lineTo(-4, 5); c.lineTo(-12, 5);
    c.closePath(); c.fill();
    c.strokeStyle = '#ffd25a'; c.lineWidth = 1.6;
    c.beginPath(); c.arc(10, 0, 6, -0.7, 0.7); c.stroke();
    c.beginPath(); c.arc(10, 0, 11, -0.7, 0.7); c.stroke();
    c.restore();
  }

  // 복제 공장 붉은 눈 아이콘 (news_factory_depths에서 동그랗게 오려 씀, 정함)
  function drawFactoryEyeIcon(c, cx, cy, d) {
    const r = d / 2;
    const cv = softCrop('news_factory_depths', [670, 260, 340, 340], 4);
    c.save();
    c.beginPath(); c.arc(cx, cy, r, 0, Math.PI * 2); c.clip();
    c.fillStyle = '#14101c'; c.fillRect(cx - r, cy - r, d, d);
    if (cv) H.drawFit(c, cv, cx, cy, d * 1.1, d * 1.1);
    c.restore();
    c.save();
    c.beginPath(); c.arc(cx, cy, r, 0, Math.PI * 2);
    c.strokeStyle = '#ff6a5c'; c.lineWidth = 2; c.stroke();
    c.restore();
  }

  class P4Ch2Screen extends H.NightScreen {
    constructor(id, done) {
      super(id, done);
      this.seq = seq[id];
    }

    revealLine() {
      this.pause = 0; this.time = 0;
      if (this.line && RADIO_WHOS.has(this.line[0])) H.sfx.play('radio');
    }

    shownLen() { return Math.floor(this.time * 26); }
    shown() { return this.line ? (this.line[2] || '').slice(0, this.shownLen()) : ''; }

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

      // ---- 8-1. 138판 앞 — 공장 ----
      if (kind === 'factoryNews' || kind === 'factoryRadio' || kind === 'cityStatic' || kind === 'towerRadio') {
        const im = H.img('news_factory_depths');
        if (im) {
          const z = kind === 'factoryNews' ? mix(1.0, 1.05, k) : 1.05;
          const bw = 360, bh = bw * im.height / im.width, by = 218;
          c.save();
          c.translate(180, by + bh / 2); c.scale(z, z); c.translate(-180, -(by + bh / 2));
          c.drawImage(im, 0, by, bw, bh);
          // 굴뚝 불빛 4번 반짝임 (0.3초씩)
          if (kind === 'factoryNews') {
            const pts = [[92, by + 62], [148, by + 54], [218, by + 56], [274, by + 64]];
            pts.forEach(([px, py], i) => {
              const dt = t - (0.4 + i * 0.7);
              if (dt >= 0 && dt <= 0.3) drawSpark(c, px, py, dt / 0.3, 16, '#ff8e72');
            });
          }
          c.restore();
        }
        // 도시 잡음 물결 무늬 (0.6초)
        if (kind === 'cityStatic') {
          c.save();
          c.fillStyle = 'rgba(180,190,210,0.22)';
          for (let i = 0; i < 16; i++) {
            const sy = 140 + ((i * 29 + t * 240) % 340);
            c.fillRect(0, sy, 360, 2.2);
          }
          c.restore();
        }
      } else if (kind === 'parkEnter') {
        bgFit(c, 'p4c2_park_morning', 112);
        fig(c, 'father_radio', 60, 214, 26);
        drawGrayStream(c, 60, 198, t, k);
        fig(c, 'sol42_listen_kneel', mix(150, 104, k), 228, 58);
      }

      // ---- 8-2. 139판 끝 — 솔과 가람 ----
      else if (kind === 'solTalk' || kind === 'garamRelease') {
        bgFit(c, 'p4c2_park_morning', 112);
        fig(c, 'father_radio', 60, 214, 26);
        if (kind === 'solTalk') {
          drawGrayStream(c, 60, 198, t, 1);
          const sImg = this.lineNo >= 2 ? 'sol42_radio_soft_talk' : 'sol42_listen_kneel';
          fig(c, sImg, 104, 228, this.lineNo >= 2 ? 64 : 58);
        } else {
          const lightA = clamp(1 - t / 0.5);
          drawGrayStream(c, 60, 198, t, lightA);
          fig(c, t < 0.6 ? 'sol42_radio_soft_talk' : 'sol42_put_on_strap', 104, 228, 64);
          if (t < 0.7) {
            // 가람 얼굴이 원래 색으로 0.6초 돌아왔다 사라짐
            const pa = t < 0.45 ? 1 : clamp(1 - (t - 0.45) / 0.25);
            drawVoicePortrait(c, VOICE_IMG.garam, 180, 360, 96, true, t, pa);
          }
        }
      }

      // ---- 8-3. 140판 앞 — 방송실 ----
      else if (kind === 'broadcastIntro') {
        bgFit(c, 'p4c2_broadcast_room', 57);
        drawGrayStream(c, 262, 80, t, 1);
        fig(c, 'neoul42_hear_speaker', 210, 232, 66);
      }

      // ---- 8-4. 141판 끝 — 너울과 태산 ----
      else if (kind === 'neoulBroadcast' || kind === 'taesanRelease' || kind === 'memoZoom' || kind === 'memoTalk') {
        bgFit(c, 'p4c2_broadcast_room', 57);
        if (kind === 'neoulBroadcast') {
          drawGrayStream(c, 262, 80, t, 0.7);
          fig(c, 'neoul42_broadcast', 205, 232, 76);
        } else if (kind === 'taesanRelease') {
          drawGrayStream(c, 262, 80, t, clamp(1 - t / 0.5));
          fig(c, 'neoul42_broadcast', 205, 232, 76);
          const pa = t < 0.5 ? 1 : clamp(1 - (t - 0.5) / 0.3);
          drawVoicePortrait(c, VOICE_IMG.taesan, 180, 360, 96, true, t, pa);
        } else {
          fig(c, 'neoul42_read_memo', 150, 232, 78);
          if (kind === 'memoZoom') {
            shade(c, 0.58);
            const im = H.img('memo_paper');
            const w = 200, h = im ? w * im.height / im.width : 140;
            const mx = 180 - w / 2, my = 320 - h / 2;
            if (im) c.drawImage(im, mx, my, w, h);
            // 메모 글 (확정) — 진한 갈색 #4A3420, 기울인 손글씨 느낌, 종이 안 줄바꿈
            c.save();
            c.font = 'italic 700 13px ' + H.ui.font;
            c.fillStyle = '#4A3420';
            c.textAlign = 'center'; c.textBaseline = 'middle';
            const lines = H.p2.wrap(c, T.memoText, w - 42);
            const lh = 20, sy = my + h * 0.5 - ((lines.length - 1) * lh) / 2;
            lines.forEach((ln, i) => c.fillText(ln, 180, sy + i * lh));
            c.restore();
          }
        }
      }

      // ---- 8-5. 143판 끝 — 봄이와 하람 ----
      else if (kind === 'haramRadio' || kind === 'bomiListen' || kind === 'badgeZoom' || kind === 'nuriTalk') {
        bgFit(c, 'p4c2_ward_morning', 52);
        if (kind === 'haramRadio' || kind === 'bomiListen') {
          drawGrayStream(c, 320, 196, t, 1);
          fig(c, 'nuri42_sit_listen', 232, 232, 56);
          fig(c, kind === 'bomiListen' ? 'bomi42_listen_radio' : 'bomi42_hold_badge', kind === 'bomiListen' ? 300 : 262, kind === 'bomiListen' ? 232 : 214, kind === 'bomiListen' ? 38 : 30);
        } else if (kind === 'badgeZoom') {
          fig(c, 'nuri42_read_badge', 232, 232, 74);
          fig(c, 'bomi42_listen_radio', 300, 232, 38);
          shade(c, 0.58);
          const im = H.img('crew_badge');
          const w = 200, h = im ? w * im.height / im.width : 120;
          const bx = 180 - w / 2, by = 290 - h / 2;
          if (im) c.drawImage(im, bx, by, w, h);
          // 배지 이름판 글자 '문하람' (확정, 진한 갈색 새긴 느낌 — 황동 명판 정중앙)
          c.save();
          c.font = '900 15px ' + H.ui.font;
          c.textAlign = 'center'; c.textBaseline = 'middle';
          c.fillStyle = 'rgba(255,240,210,0.45)';
          c.fillText(T.badgeName, 180, by + h * 0.73 + 1);
          c.fillStyle = '#4A3420';
          c.fillText(T.badgeName, 180, by + h * 0.73);
          c.restore();
          // 하람 얼굴 원래 색 0.6초 복원 후 사라짐
          if (t >= 0.8 && t <= 1.55) {
            const pa = t < 1.3 ? 1 : clamp(1 - (t - 1.3) / 0.25);
            drawVoicePortrait(c, VOICE_IMG.haram, 180, 460, 88, true, t, pa);
          }
        } else {
          fig(c, 'nuri42_hold_bomi', 236, 232, 74);
        }
      }

      // ---- 8-6. 144판 앞 — 구름고래 칸 ----
      else if (kind === 'gatherTalk' || kind === 'climbLadder') {
        bgFit(c, 'p3c2_whale_bay', 62);
        fig(c, 'return_lantern_1', 180, 120, 58);
        drawFloorGray(c, t, 1);
        fig(c, 'neoul2_lookup', 40, 230, 78);
        fig(c, 'sol42_lookup_hope', 88, 230, 64);
        if (kind === 'gatherTalk') fig(c, 'daon42_call_group', 206, 230, 78);
        else fig(c, 'daon42_open_lantern', 208, 230, 96);
        fig(c, 'nuri42_bomi_lookup', 300, 230, 72);
        fig(c, 'chief_crossed', 340, 230, 76, true);
      }

      // ---- 8-7. 145판 끝 — 놓아 주기 ----
      else if (kind === 'lanternGlow' || kind === 'boramTalk' || kind === 'boramRelease' || kind === 'factoryBye') {
        bgFit(c, 'p3c2_whale_bay', 62);
        // 등 _5 후광
        const haloR = kind === 'lanternGlow' ? mix(26, 72, Math.sin(Math.PI * k)) : 46;
        const g = c.createRadialGradient(180, 92, 4, 180, 92, haloR);
        g.addColorStop(0, 'rgba(255,232,145,0.68)');
        g.addColorStop(1, 'rgba(255,210,90,0)');
        c.fillStyle = g; c.beginPath(); c.arc(180, 92, haloR, 0, Math.PI * 2); c.fill();

        fig(c, 'return_lantern_5', 180, 120, 58);
        fig(c, 'neoul2_lookup', 40, 230, 78);
        fig(c, 'sol42_lookup_hope', 88, 230, 64);
        fig(c, 'daon42_lantern_tears', 206, 230, 78);
        fig(c, 'nuri42_bomi_lookup', 300, 230, 72);
        fig(c, 'chief_crossed', 340, 230, 76, true);

        if (kind === 'boramRelease') {
          const pa = t < 0.7 ? 1 : clamp(1 - (t - 0.7) / 0.3);
          drawVoicePortrait(c, VOICE_IMG.han, 180, 360, 98, true, t, pa);
        }
      } else if (kind === 'lightsNews') {
        const im = H.img('news_lights_release');
        if (im) {
          const bw = 360, bh = bw * im.height / im.width;
          const by = mix(228, 206, k); // 제비호 쪽으로 카메라 살짝 위로
          const z = mix(1.0, 1.06, k);
          c.save();
          c.translate(180, by + bh / 2); c.scale(z, z); c.translate(-180, -(by + bh / 2));
          c.drawImage(im, 0, by, bw, bh);
          c.restore();
          // 위로 천천히 떠오르는 빛 알갱이 반짝임
          c.save();
          for (let i = 0; i < 24; i++) {
            const px = 22 + ((i * 53) % 316);
            const py = by + bh - (((t * 36 + i * 27) % (bh + 30)));
            const a = 0.35 + 0.55 * Math.abs(Math.sin(t * 3 + i));
            c.fillStyle = `rgba(255,240,175,${a})`;
            c.beginPath(); c.arc(px, py, 1.8 + (i % 3) * 0.7, 0, Math.PI * 2); c.fill();
          }
          c.restore();
        }
      } else if (kind === 'fade') {
        shade(c, k);
      }

      // 대사 창
      if (this.line) {
        const [who, face, text] = this.line;
        if (who === '관제탑') {
          radioP3C5(c, who, text, 14, 488, 332, 92, t);
        } else if (RADIO_WHOS.has(who)) {
          this.drawVoiceRadioBox(c, who, face, text, t);
        } else {
          this.drawDialogBox(c, who, face, text);
        }
      }
    }

    drawVoiceRadioBox(c, who, faceKey, text, t) {
      const box = { x: 14, y: 488, w: 332, h: 92 };
      const col = who === '복제 공장' ? '#ff7a6b' : '#b8c4d8';
      panel(c, box.x, box.y, box.w, box.h, col);
      const cx = box.x + 42, cy = box.y + 46;
      if (who === '복제 공장') drawFactoryEyeIcon(c, cx, cy, 60);
      else if (faceKey === 'speaker') drawSpeakerIcon(c, cx, cy, 60);
      else if (VOICE_IMG[faceKey]) drawVoicePortrait(c, VOICE_IMG[faceKey], cx, cy, 60, false, t);
      const tx = box.x + 80;
      D.text(c, who, tx, box.y + 18, [13, 900], col, 'left');
      c.save();
      c.font = '800 12.5px ' + H.ui.font;
      H.p2.wrap(c, text, box.w - (tx - box.x) - 12).forEach((s, i) => {
        D.text(c, s, tx, box.y + 40 + i * 17, [12.5, 800], '#eef2fa', 'left');
      });
      c.restore();
    }

    drawDialogBox(c, who, face, text) {
      const box = { x: 14, y: 488, w: 332, h: 92 };
      panel(c, box.x, box.y, box.w, box.h, '#c9963a');
      const keyMap = { '다온': 'daon', '너울': 'neoul', '누리': 'nuri', '솔': 'sol', '정비반장': 'chief' };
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

  H.P4Ch2Screen = P4Ch2Screen;
})();
