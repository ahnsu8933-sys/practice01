// 5부 1장 컷신·끝 장면 (8-1 ~ 8-5). [원작]·[리마스터초안] 외 화면 문구는 임시.
(function () {
  const H = window.HG, T = H.text.p5ch1, D = H.ui.draw;
  const { clamp, mix, panel } = H.p3ch1Art;
  const { radioP3C5 } = H.p3ch5Art;
  const { drawTowerIcon, drawUnknownIcon, drawRadioBox } = H.p5ch1Art;

  const seq = {
    // 8-1. 149판 앞 — 5부 시작
    before149: [
      ['towerRadio', T.cut.before149Tower, 'radio'],
      ['daonWalk', 1.2],
      ['daonToolbox', T.cut.before149Daon],
      ['bomiJump', T.cut.before149Bomi],
      ['fade', 0.3],
    ],
    // 8-2. 151판 앞 — 첫 다리
    before151: [
      ['octoGather', 4.0, 'rumble'],
      ['daonBubble', T.cut.before151],
      ['yardReady', 0.7],
      ['fade', 0.3],
    ],
    // 8-3. 153판 끝 — 물러나는 문어와 알 수 없는 목소리
    153: [
      ['tentacleSink', 0.8],
      ['octoRetreat', 4.0],
      ['chiefRadio', T.cut.after153Chief, 'radio'],
      ['unknownRadio153', T.cut.after153Unknown, 'radio'],
      ['daonListen', T.cut.after153Daon],
      ['fade', 0.35],
    ],
    // 8-4. 154판 앞 — 꿰맨 문어
    before154: [
      ['octoStitched', 4.0, 'rumble'],
      ['daonStitched', T.cut.before154],
      ['solLead', 0.9],
      ['fade', 0.3],
    ],
    // 8-5. 155판 끝 — 첫 불
    155: [
      ['nameplateZoom', 1.5, 'chime'],
      ['nameplateHung', 0.7],
      ['eveningLight', 0.6, 'chime'],
      ['daonHome', T.cut.after155Daon],
      ['bomiWelcome', T.cut.after155Bomi],
      ['unknownRadio155', T.cut.after155Unknown, 'radio'],
      ['skyListen', 1.0],
      ['fade', 0.45],
    ],
  };

  function shade(c, a, color = '#060817') {
    c.save(); c.globalAlpha = clamp(a); c.fillStyle = color; c.fillRect(0, 0, 360, 640); c.restore();
  }

  function fig(c, key, x, foot, h, flip = false, a = 1) {
    const im = H.img(key); if (!im) return;
    const w = h * im.width / im.height;
    c.save(); c.translate(x, foot); c.globalAlpha *= a; if (flip) c.scale(-1, 1);
    c.drawImage(im, -w / 2, -h, w, h); c.restore();
  }

  function bgFit(c, key, lift = 20) {
    const im = H.img(key); if (!im) return;
    const scale = 360 / im.width;
    c.drawImage(im, 0, -lift, 360, im.height * scale);
    H.bgGround(c, im, lift, key); // 수정 42. 아래 빈칸에 땅을 이음
  }

  // 가로 컷신 (4초, 1.0 → 1.05 확대)
  function drawWideCut(c, key, k, extraFn) {
    c.fillStyle = '#070a18';
    c.fillRect(0, 0, 360, 640);
    const im = H.img(key);
    if (!im) return;
    const zoom = mix(1.0, 1.05, clamp(k));
    const bw = 360, bh = Math.round(bw * im.height / im.width);
    const cy = 286;
    c.save();
    c.beginPath(); c.rect(0, cy - bh / 2, bw, bh); c.clip();
    const dw = bw * zoom, dh = bh * zoom;
    c.drawImage(im, (bw - dw) / 2, cy - dh / 2, dw, dh);
    if (extraFn) extraFn(c, bw, bh, cy, zoom);
    c.restore();
    // 위·아래 금선
    c.fillStyle = '#c9963a';
    c.fillRect(0, cy - bh / 2 - 2, 360, 2);
    c.fillRect(0, cy + bh / 2, 360, 2);
  }

  // 알 수 없는 목소리(???) 타자 효과 (7-1: 0.05초씩 한 글자, 가끔 0.1초 멈춤)
  function typeUnknownText(text, elapsed) {
    let t = 0;
    let out = '';
    for (let i = 0; i < text.length; i++) {
      const ch = text[i];
      const step = (ch === '…' || ch === '.' || ch === ' ') ? 0.1 : 0.05;
      t += step;
      if (elapsed >= t) out += ch;
      else break;
    }
    return { shown: out, totalT: t };
  }

  // 알 수 없는 목소리 무전 창 (이름 "???", 글자색 #AFC3D8, 잡음 아이콘)
  function drawUnknownRadio(c, text, elapsed, t, y = 410, fadeOut = 0) {
    const x = 16, w = 328, h = 92;
    const { shown } = typeUnknownText(text, elapsed);
    c.save();
    if (fadeOut > 0) c.globalAlpha *= clamp(1 - fadeOut);
    panel(c, x, y, w, h, '#7e9ab8');
    drawUnknownIcon(c, x + 36, y + h / 2, 52, t);
    D.text(c, '???', x + 72, y + 20, [13, 900], '#afc3d8', 'left');
    // 줄바꿈
    c.font = '700 13.5px ' + H.ui.font;
    const lines = H.p2 && H.p2.wrap ? H.p2.wrap(c, shown, w - 86) : [shown];
    lines.slice(0, 3).forEach((ln, i) => {
      D.text(c, ln, x + 72, y + 42 + i * 19, [13.5, 700], '#afc3d8', 'left');
    });
    if (fadeOut > 0.05) {
      // 꺼질 때 잡음 줄
      c.fillStyle = `rgba(175,195,216,${0.45 * fadeOut})`;
      for (let i = 0; i < 6; i++) {
        c.fillRect(x + 6, y + 10 + ((i * 15 + Math.floor(t * 90)) % (h - 18)), w - 12, 2);
      }
    }
    c.restore();
  }

  // 문패 확대 + 이름 새김 글자 (8-5 & 10장: 둥근 표시 다섯 개 아래 빈 나무 면에 #4A3420)
  function drawNameplateZoom(c, cx, cy, w) {
    const im = H.img('nameplate51');
    if (!im) return;
    const h = w * im.height / im.width;
    const x0 = cx - w / 2, y0 = cy - h / 2;
    c.drawImage(im, x0, y0, w, h);

    // 둥근 표시 5개 아래 빈 나무 면 (이미지 비율 y 0.855 부근)
    const label = T.nameplateText;
    const maxW = w * 0.82;
    c.save();
    let sz = 12;
    c.font = `900 ${sz}px ${H.ui.font}`;
    while (sz > 10 && c.measureText(label).width > maxW) {
      sz -= 0.5;
      c.font = `900 ${sz}px ${H.ui.font}`;
    }
    const ty = y0 + h * 0.855;
    // 새긴 느낌(살짝 밝은 아래 테두리 + 진한 갈색 #4A3420)
    D.text(c, label, cx, ty + 0.8, [sz, 900], 'rgba(255,220,165,0.45)', 'center');
    D.text(c, label, cx, ty, [sz, 900], '#4a3420', 'center');
    c.restore();
  }

  class P5Ch1Screen {
    constructor(kind, done) {
      this.kind = kind;
      this.done = done;
      this.steps = seq[kind] || [['fade', 0.3]];
      this.i = 0;
      this.t = 0;
      this.line = 0;
      this.totalT = 0;
      this.music = true;
    }

    enter() {
      H.ui.clear();
      this.playSfx();
    }

    playSfx() {
      const s = this.steps[this.i];
      if (s && s[2] && H.sfx) H.sfx.play(s[2]);
    }

    cur() { return this.steps[this.i]; }

    isTalk() {
      const s = this.cur();
      return s && Array.isArray(s[1]);
    }

    advance() {
      if (this.isTalk()) {
        const lines = this.cur()[1];
        if (this.line + 1 < lines.length) {
          this.line++;
          this.t = 0;
          return;
        }
      }
      this.i++;
      this.t = 0;
      this.line = 0;
      if (this.i >= this.steps.length) {
        this.done && this.done();
        return;
      }
      this.playSfx();
    }

    pointer(type) {
      if (type !== 'down') return;
      if (this.t < 0.15) return;
      this.advance();
    }

    update(dt) {
      this.t += dt;
      this.totalT += dt;
      const s = this.cur();
      if (!s) return;
      if (!Array.isArray(s[1])) {
        if (this.t >= s[1]) this.advance();
      } else if (s[0] === 'unknownRadio155') {
        const txt = s[1][this.line][2];
        const { totalT } = typeUnknownText(txt, 999);
        if (this.t >= totalT + 1.8) this.advance();
      }
    }

    draw(c) {
      const s = this.cur();
      if (!s) return;
      const [id, arg] = s;
      const dur = Array.isArray(arg) ? 1 : arg;
      const k = clamp(this.t / (dur || 1));

      // ---- 8-1. 149판 앞 ----
      if (id === 'towerRadio') {
        bgFit(c, 'p5c1_hill_lot_morning', 20);
        shade(c, 0.45);
        const ln = arg[this.line];
        drawRadioBox(c, ln[0], ln[2], (ctx, cx, cy, d) => drawTowerIcon(ctx, cx, cy, d), 420);
        return;
      }
      if (id === 'daonWalk') {
        bgFit(c, 'p5c1_hill_lot_morning', 20);
        const f = Math.floor(this.t * 6) % 2 === 0 ? 'daon2_walk_1' : 'daon2_walk_2';
        fig(c, f, mix(-24, 120, k), 216, 76);
        return;
      }
      if (id === 'daonToolbox') {
        bgFit(c, 'p5c1_hill_lot_morning', 20);
        fig(c, 'daon51_toolbox_down', 120, 216, 70);
        this.drawDialogue(c, arg[this.line]);
        return;
      }
      if (id === 'bomiJump') {
        bgFit(c, 'p5c1_hill_lot_morning', 20);
        fig(c, 'daon51_toolbox_down', 120, 216, 70);
        const bx = mix(370, 230, clamp(this.t / 0.45));
        const hop = Math.sin(clamp(this.t / 0.45) * Math.PI) * 14;
        fig(c, 'bomi51_jump', bx, 216 - hop, 40);
        this.drawDialogue(c, arg[this.line]);
        return;
      }

      // ---- 8-2. 151판 앞 ----
      if (id === 'octoGather' || id === 'daonBubble') {
        drawWideCut(c, 'news_octo_gather', id === 'octoGather' ? k : 1, (ctx, bw, bh, cy) => {
          // 문어 둘레를 도는 잔해 조각에 작은 반짝임
          const pts = [[0.28, 0.42], [0.46, 0.34], [0.64, 0.48], [0.74, 0.38], [0.36, 0.62]];
          pts.forEach(([px, py], idx) => {
            const a = 0.35 + 0.65 * Math.abs(Math.sin(this.totalT * 3.5 + idx * 1.4));
            ctx.save();
            ctx.globalAlpha = a;
            ctx.fillStyle = '#d6fff4';
            ctx.beginPath();
            ctx.arc(bw * px, cy - bh / 2 + bh * py, 2.2, 0, Math.PI * 2);
            ctx.fill();
            ctx.restore();
          });
        });
        if (id === 'daonBubble') this.drawDialogue(c, arg[this.line]);
        return;
      }
      if (id === 'yardReady') {
        bgFit(c, 'p4c3_yard_morning', 70);
        fig(c, 'materials51_full', 196, 224, 26);
        fig(c, 'tentacle51_grab_lumber', 300, 214, 74);
        fig(c, 'daon51_rope_pull', 120, 228, 72);
        return;
      }

      // ---- 8-3. 153판 끝 ----
      if (id === 'tentacleSink') {
        bgFit(c, 'p4c3_yard_morning', 70);
        c.save();
        c.beginPath(); c.rect(0, 0, 360, 226); c.clip();
        fig(c, 'tentacle51_grab_lumber', 300, 214 + k * 82, 74, false, 1 - k * 0.6);
        c.restore();
        fig(c, 'daon51_sky_listen', 120, 228, 78);
        return;
      }
      if (id === 'octoRetreat' || id === 'chiefRadio' || id === 'unknownRadio153') {
        drawWideCut(c, 'news_octo_retreat', id === 'octoRetreat' ? k : 1, (ctx, bw, bh, cy) => {
          // 송신기 빨간 불 0.5초마다 깜빡임
          const on = Math.floor(this.totalT / 0.5) % 2 === 0;
          if (on) {
            ctx.save();
            const gx = bw * 0.52, gy = cy - bh / 2 + bh * 0.56;
            const grd = ctx.createRadialGradient(gx, gy, 1, gx, gy, 12);
            grd.addColorStop(0, 'rgba(255,70,60,0.95)');
            grd.addColorStop(1, 'rgba(255,70,60,0)');
            ctx.fillStyle = grd;
            ctx.beginPath(); ctx.arc(gx, gy, 12, 0, Math.PI * 2); ctx.fill();
            ctx.restore();
          }
        });
        if (id === 'chiefRadio') {
          const ln = arg[this.line];
          drawRadioBox(c, ln[0], ln[2], (ctx, cx, cy, d) => {
            const im = H.img('chief_face_' + (ln[1] || 2));
            if (im) H.drawFit(ctx, im, cx, cy, d, d);
          }, 420);
        } else if (id === 'unknownRadio153') {
          drawUnknownRadio(c, arg[this.line][2], this.t, this.totalT, 420, 0);
        }
        return;
      }
      if (id === 'daonListen') {
        bgFit(c, 'p4c3_yard_morning', 70);
        fig(c, 'daon51_sky_listen', 120, 228, 78);
        this.drawDialogue(c, arg[this.line]);
        return;
      }

      // ---- 8-4. 154판 앞 ----
      if (id === 'octoStitched' || id === 'daonStitched') {
        drawWideCut(c, 'news_octo_stitched', id === 'octoStitched' ? k : 1, (ctx, bw, bh, cy) => {
          // 다리 빛 실이 0.6초마다 밝아졌다 어두워짐
          const pulse = 0.14 + 0.16 * Math.sin((this.totalT / 0.6) * Math.PI * 2);
          ctx.save();
          ctx.globalCompositeOperation = 'lighter';
          ctx.fillStyle = `rgba(255,170,90,${pulse})`;
          ctx.fillRect(0, cy - bh / 2, bw, bh);
          ctx.restore();
        });
        if (id === 'daonStitched') this.drawDialogue(c, arg[this.line]);
        return;
      }
      if (id === 'solLead') {
        bgFit(c, 'p5c1_hill_lot_morning', 20);
        fig(c, 'house51_walls', 165, 214, 86);
        fig(c, 'site_5_stand', mix(150, 112, k), 216, 36, true);
        fig(c, 'kinder_walk_1', mix(126, 88, k), 216, 24, true);
        fig(c, 'sol51_lead_left', mix(174, 136, k), 216, 62);
        fig(c, 'daon51_protect', 252, 216, 70);
        fig(c, 'tentacle51_rise', 330, 206, 80);
        c.fillStyle = 'rgba(90,60,140,0.27)';
        c.fillRect(0, 0, 360, 640);
        return;
      }

      // ---- 8-5. 155판 끝 ----
      if (id === 'nameplateZoom') {
        bgFit(c, 'p5c1_hill_lot_evening', 20);
        fig(c, 'house51_finished', 178, 216, 96);
        fig(c, 'daon51_nameplate_hang', 104, 216, 66);
        fig(c, 'bomi51_lantern', 262, 216, 40);
        shade(c, 0.5);
        drawNameplateZoom(c, 180, 320, 200);
        return;
      }
      if (id === 'nameplateHung') {
        bgFit(c, 'p5c1_hill_lot_evening', 20);
        fig(c, 'house51_finished', 178, 216, 96);
        // 집 문 왼쪽 위 작은 문패 (폭 22)
        const np = H.img('nameplate51');
        if (np) {
          const nw = 22, nh = nw * np.height / np.width;
          c.drawImage(np, 145, 168, nw, nh);
        }
        fig(c, 'daon51_nameplate_hang', 104, 216, 66);
        fig(c, 'bomi51_lantern', 262, 216, 40);
        return;
      }
      if (id === 'eveningLight' || id === 'daonHome' || id === 'bomiWelcome' || id === 'unknownRadio155' || id === 'skyListen') {
        bgFit(c, 'p5c1_hill_lot_evening', 20);
        if (id === 'eveningLight') {
          if (k < 1) fig(c, 'house51_finished', 178, 216, 96, false, 1 - k);
          fig(c, 'house51_evening', 178, 216, 96, false, k);
        } else {
          fig(c, 'house51_evening', 178, 216, 96);
        }
        // 작은 문패 유지
        const np = H.img('nameplate51');
        if (np) {
          const nw = 22, nh = nw * np.height / np.width;
          c.drawImage(np, 145, 168, nw, nh);
        }
        // 굴뚝 연기 (부드럽게 올라가는 작은 원)
        for (let i = 0; i < 3; i++) {
          const p = (this.totalT * 0.45 + i * 0.33) % 1;
          c.save();
          c.globalAlpha = (1 - p) * 0.4;
          c.fillStyle = '#e8e4dc';
          c.beginPath();
          c.arc(204 + Math.sin(p * 4) * 4, 126 - p * 34, 4 + p * 6, 0, Math.PI * 2);
          c.fill();
          c.restore();
        }
        if (id === 'eveningLight') {
          fig(c, 'daon51_nameplate_hang', 104, 216, 66);
          fig(c, 'bomi51_lantern', 262, 216, 40);
        } else if (id === 'daonHome') {
          fig(c, 'daon51_home', 104, 216, 74);
          fig(c, 'bomi51_lantern', 262, 216, 40);
          this.drawDialogue(c, arg[this.line]);
        } else if (id === 'bomiWelcome') {
          fig(c, 'daon51_home', 104, 216, 74);
          fig(c, 'bomi51_welcome', 262, 216, 40);
          this.drawDialogue(c, arg[this.line]);
        } else if (id === 'unknownRadio155') {
          fig(c, 'daon51_home', 104, 216, 74);
          fig(c, 'bomi51_welcome', 262, 216, 40);
          const txt = arg[this.line][2];
          const { totalT } = typeUnknownText(txt, 999);
          const fadeOut = this.t > totalT + 1.5 ? clamp((this.t - (totalT + 1.5)) / 0.3) : 0;
          drawUnknownRadio(c, txt, this.t, this.totalT, 420, fadeOut);
        } else if (id === 'skyListen') {
          fig(c, 'daon51_sky_listen', 104, 216, 78);
          fig(c, 'bomi51_welcome', 262, 216, 40);
        }
        return;
      }

      if (id === 'fade') {
        shade(c, k);
      }
    }

    drawDialogue(c, line) {
      if (!line) return;
      const [who, expr, text] = line;
      const whoKey = { '다온': 'daon', '너울': 'neoul', '누리': 'nuri', '솔': 'sol', '봄이': 'bomi' }[who] || 'daon';
      const x = 16, y = 420, w = 328, h = 92;
      panel(c, x, y, w, h, '#c9963a');
      if (H.p2) H.p2.drawFace(c, whoKey, expr || 1, x + 38, y + h / 2, 54, false);
      D.text(c, who, x + 74, y + 20, [13, 900], '#ffd25a', 'left');
      c.font = '700 13.5px ' + H.ui.font;
      const lines = H.p2 && H.p2.wrap ? H.p2.wrap(c, text, w - 88) : [text];
      lines.slice(0, 3).forEach((ln, i) => {
        D.text(c, ln, x + 74, y + 42 + i * 19, [13.5, 700], '#fff7e4', 'left');
      });
    }
  }

  H.P5Ch1Screen = P5Ch1Screen;
  H.p5ch1CutArt = { drawNameplateZoom, drawUnknownRadio };
})();
