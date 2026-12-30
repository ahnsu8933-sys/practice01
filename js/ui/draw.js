// 코드로 그리는 화면 장치. 장치마다 그리기 함수 하나 — 나중에 그림 파일로 바꿀 때 이 함수만 바꾼다.
// 수정 지시서 5: 모든 화면이 아래 일곱 부품(panel, button, roundButton, nameTag, ribbon, gauge, lamps)과 아이콘만으로 만들어진다.
// 색·크기는 HG.ui.T 토큰 이름으로만 쓴다.
(function () {
  const HG = (window.HG = window.HG || {});
  const C = HG.colors;

  function rr(ctx, x, y, w, h, r) {
    r = Math.min(r, w / 2, h / 2);
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
  }

  // ---------- 미리 그려 둔 부품 그림 (수정 지시서 6 성능) ----------
  // 게임 캔버스에 매 프레임 그리는 부품(판·버튼·이름표·램프 등)은 같은 모양이면 한 번만 그려 두고 붙인다.
  // 그래서 번짐(shadowBlur)·흑백(filter)도 처음 한 번만 계산된다. 화면 밀도가 바뀌면 다시 그린다.
  const SPR = { map: new Map(), pr: 0, max: 300 };
  const onGame = (ctx) => !!(ctx.canvas && ctx.canvas.id === 'game');
  const q = (v, s) => Math.round((v || 0) / s) * s; // 움직이는 값은 조금씩 묶어서 그림 수를 줄인다
  // key: 모양 이름, (x, y, w, h): 그릴 자리, m: 둘레 여유(번짐), fn(c): (0, 0)에서 w×h로 그리기
  function sprite(ctx, key, x, y, w, h, m, fn) {
    const pr = HG.ui.pxRatio || 1;
    if (SPR.pr !== pr) { SPR.map.clear(); SPR.pr = pr; }
    let cv = SPR.map.get(key);
    if (cv) { SPR.map.delete(key); SPR.map.set(key, cv); }
    else {
      cv = document.createElement('canvas');
      cv.width = Math.max(1, Math.ceil((w + m * 2) * pr)); cv.height = Math.max(1, Math.ceil((h + m * 2) * pr));
      const c = cv.getContext('2d'); c.scale(pr, pr); c.translate(m, m);
      c.imageSmoothingEnabled = true; c.imageSmoothingQuality = 'high';
      fn(c);
      SPR.map.set(key, cv);
      if (SPR.map.size > SPR.max) SPR.map.delete(SPR.map.keys().next().value);
    }
    ctx.drawImage(cv, x - m, y - m, w + m * 2, h + m * 2);
  }

  // 놋쇠 틀: 바깥 테두리선 → 놋쇠 면 → 위쪽 밝은 줄 → (안쪽 판)
  function brassFrame(ctx, x, y, w, h, r, border, inner) {
    border = border == null ? 4 : border;
    rr(ctx, x, y, w, h, r);
    ctx.fillStyle = C.brass; ctx.fill();
    ctx.lineWidth = 2; ctx.strokeStyle = C.line; ctx.stroke();
    // 밝은 줄 (위쪽)
    ctx.save(); rr(ctx, x, y, w, h, r); ctx.clip();
    ctx.fillStyle = C.brassLight; ctx.fillRect(x, y + 1, w, Math.max(2, border * 0.45));
    // 어두운 면 (아래쪽)
    ctx.fillStyle = C.brassDark; ctx.fillRect(x, y + h - Math.max(2, border * 0.5) - 1, w, Math.max(2, border * 0.5) + 1);
    ctx.restore();
    if (inner) {
      rr(ctx, x + border, y + border, w - border * 2, h - border * 2, Math.max(1, r - border));
      ctx.fillStyle = inner; ctx.fill();
      ctx.lineWidth = 1.5; ctx.strokeStyle = C.line; ctx.stroke();
    }
  }

  // 모래시계 (코드 도형)
  function hourglass(ctx, cx, cy, s) {
    ctx.save();
    ctx.translate(cx, cy);
    ctx.lineJoin = 'round';
    ctx.beginPath();
    ctx.moveTo(-s * 0.42, -s * 0.5); ctx.lineTo(s * 0.42, -s * 0.5); ctx.lineTo(0, 0);
    ctx.lineTo(s * 0.42, s * 0.5); ctx.lineTo(-s * 0.42, s * 0.5); ctx.lineTo(0, 0); ctx.closePath();
    ctx.fillStyle = C.text; ctx.fill();
    ctx.lineWidth = 2; ctx.strokeStyle = C.line; ctx.stroke();
    ctx.beginPath(); ctx.moveTo(-s * 0.2, s * 0.5); ctx.lineTo(0, s * 0.18); ctx.lineTo(s * 0.2, s * 0.5); ctx.closePath();
    ctx.fillStyle = C.amber; ctx.fill();
    ctx.fillStyle = C.brass; ctx.strokeStyle = C.line; ctx.lineWidth = 1.5;
    rr(ctx, -s * 0.55, -s * 0.62, s * 1.1, s * 0.16, 2); ctx.fill(); ctx.stroke();
    rr(ctx, -s * 0.55, s * 0.46, s * 1.1, s * 0.16, 2); ctx.fill(); ctx.stroke();
    ctx.restore();
  }

  // 테두리 있는 글자 (어두운 바탕 위 크림 글자 규칙). align: 'left'|'right'|'center'
  function outlinedText(ctx, str, x, y, size, color, align) {
    ctx.save();
    ctx.font = '800 ' + size + 'px ' + HG.ui.font;
    ctx.textAlign = align || 'left'; ctx.textBaseline = 'middle';
    ctx.lineJoin = 'round'; ctx.lineWidth = 3.5; ctx.strokeStyle = C.line;
    ctx.strokeText(str, x, y + 1);
    ctx.fillStyle = color || C.text; ctx.fillText(str, x, y + 1);
    const w = ctx.measureText(str).width;
    ctx.restore();
    return w;
  }

  // 잔해 예고: 칸 테두리 빨강 점선 깜빡임. left = 남은 예고 시간(초)
  function debrisWarn(ctx, x, y, s, left, t) {
    const speed = left <= 1 ? 14 : 6;
    if (Math.sin(t * speed) < -0.2) return;
    ctx.save();
    ctx.setLineDash([6, 4]); ctx.lineDashOffset = -t * 20;
    ctx.lineWidth = 3; ctx.strokeStyle = C.red;
    rr(ctx, x + 2, y + 2, s - 4, s - 4, 6); ctx.stroke();
    ctx.restore();
  }

  // 손가락 (둥근 도형): (x,y) = 손끝
  function finger(ctx, x, y) {
    ctx.save(); ctx.translate(x, y);
    ctx.fillStyle = C.text; ctx.strokeStyle = C.line; ctx.lineWidth = 2;
    rr(ctx, -5, 0, 10, 22, 5); ctx.fill(); ctx.stroke();
    rr(ctx, -9, 14, 22, 20, 8); ctx.fill(); ctx.stroke();
    ctx.restore();
  }

  // 로딩 화면: 놋쇠 틀의 가로 진행 막대만
  function loadingBar(ctx, p) {
    const W = 220, H = 22, x = (360 - W) / 2, y = 309;
    brassFrame(ctx, x, y, W, H, H / 2, 3, C.panel);
    const w = (W - 10) * Math.max(0, Math.min(1, p));
    if (w > 2) { rr(ctx, x + 5, y + 5, w, H - 10, (H - 10) / 2); ctx.fillStyle = C.amber; ctx.fill(); }
  }

  // =====================================================================
  // 부품 (수정 지시서 5) — 모든 화면이 이 함수들만 쓴다
  // =====================================================================
  const TK = () => HG.ui.T, K = () => HG.ui.T.color;
  const clamp01 = (v) => Math.max(0, Math.min(1, v));
  function rgba(hex, a) {
    const n = parseInt(hex.slice(1), 16);
    return 'rgba(' + (n >> 16) + ',' + ((n >> 8) & 255) + ',' + (n & 255) + ',' + a + ')';
  }
  // 글자 (외곽선 없음). font = 토큰 이름('title'·'body'·'label'·'small'·'number') 또는 [크기, 굵기]
  function text(ctx, str, x, y, font, color, align, maxW) {
    const f = Array.isArray(font) ? font : TK().font[font];
    ctx.save();
    ctx.font = f[1] + ' ' + f[0] + 'px ' + HG.ui.font;
    ctx.textAlign = align || 'left'; ctx.textBaseline = 'middle';
    ctx.fillStyle = color || K().cream;
    if (maxW) ctx.fillText(str, x, y + 1, maxW); else ctx.fillText(str, x, y + 1);
    const w = ctx.measureText(str).width;
    ctx.restore();
    return w;
  }
  function measure(ctx, str, font) {
    const f = Array.isArray(font) ? font : TK().font[font];
    ctx.save(); ctx.font = f[1] + ' ' + f[0] + 'px ' + HG.ui.font;
    const w = ctx.measureText(str).width; ctx.restore(); return w;
  }

  // 리벳: 지름 5, brassLight + line 1px
  function rivet(ctx, x, y, d) {
    d = d || TK().rivet.d;
    ctx.beginPath(); ctx.arc(x, y, d / 2, 0, Math.PI * 2);
    ctx.fillStyle = K().brassLight; ctx.fill();
    ctx.lineWidth = 1; ctx.strokeStyle = K().line; ctx.stroke();
    ctx.beginPath(); ctx.arc(x - d * 0.14, y - d * 0.14, d * 0.16, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(255,255,255,0.8)'; ctx.fill();
  }

  // 놋쇠 두 줄 테두리: 바깥 line 2px → brass 3px → 7px 안쪽 brassDark 1px
  function brassBorder(ctx, x, y, w, h, r) {
    const B = TK().border, c = K();
    rr(ctx, x + B.line + B.brass / 2, y + B.line + B.brass / 2, w - B.line * 2 - B.brass, h - B.line * 2 - B.brass, Math.max(1, r - B.line - B.brass / 2));
    ctx.lineWidth = B.brass; ctx.strokeStyle = c.brass; ctx.stroke();
    rr(ctx, x + B.line / 2, y + B.line / 2, w - B.line, h - B.line, Math.max(1, r - B.line / 2));
    ctx.lineWidth = B.line; ctx.strokeStyle = c.line; ctx.stroke();
    // brass 안쪽 가장자리에도 가는 line (유리와 놋쇠를 또렷하게)
    const ii = B.line + B.brass;
    rr(ctx, x + ii, y + ii, w - ii * 2, h - ii * 2, Math.max(1, r - ii));
    ctx.lineWidth = 1; ctx.strokeStyle = rgba(c.line, 0.7); ctx.stroke();
    rr(ctx, x + B.inner + 0.5, y + B.inner + 0.5, w - B.inner * 2 - 1, h - B.inner * 2 - 1, Math.max(1, r - B.inner));
    ctx.lineWidth = B.innerW; ctx.strokeStyle = c.brassDark; ctx.stroke();
  }

  // panel 판(창): glass 바탕 + 테두리 + 네 귀퉁이 리벳 + 그림자. o.glow = {color, a, blur} (실패 빨간 번짐 등)
  function panel(ctx, x, y, w, h, o) {
    o = o || {};
    if (onGame(ctx)) return sprite(ctx, 'panel|' + q(w, 1) + '|' + q(h, 1) + '|' + JSON.stringify(o), x, y, w, h, 30, (c) => panel(c, 0, 0, w, h, o));
    const t = TK(), c = t.color, r = o.r || t.radius.panel, S = t.shadow;
    ctx.save();
    if (o.glow && o.glow.a > 0) {
      ctx.save(); ctx.shadowColor = rgba(o.glow.color, o.glow.a); ctx.shadowBlur = o.glow.blur || 18;
      rr(ctx, x, y, w, h, r); ctx.fillStyle = rgba(o.glow.color, o.glow.a); ctx.fill(); ctx.restore();
    }
    ctx.save();
    ctx.shadowColor = 'rgba(0,0,0,' + S.a + ')'; ctx.shadowBlur = S.blur; ctx.shadowOffsetY = S.y;
    rr(ctx, x, y, w, h, r); ctx.fillStyle = rgba(c.glass, o.alpha == null ? t.glassA : o.alpha); ctx.fill();
    ctx.restore();
    brassBorder(ctx, x, y, w, h, r);
    if (o.rivets !== false) {
      const i = t.rivet.inset;
      for (const [rx, ry] of [[x + i, y + i], [x + w - i, y + i], [x + i, y + h - i], [x + w - i, y + h - i]]) rivet(ctx, rx, ry);
    }
    ctx.restore();
  }

  // button 주/보조 버튼. (x, y) = 왼쪽 위, h = 받침까지 포함한 높이.
  // o: { kind: 'primary'|'secondary', label, icon: '▶', press 0~1, glow 0~1, disabled }
  function button(ctx, x, y, w, h, o) {
    o = o || {};
    if (onGame(ctx)) {
      const k = Object.assign({}, o, { press: q(o.press, 0.1), glow: q(o.glow, 0.05) });
      return sprite(ctx, 'button|' + q(w, 1) + '|' + q(h, 1) + '|' + JSON.stringify(k), x, y, w, h, 24, (c) => button(c, 0, 0, w, h, k));
    }
    const t = TK(), c = t.color, B = t.button, prim = o.kind !== 'secondary';
    const fh = h - B.base, r = Math.max(4, h / 2 - 4), p = (o.press || 0) * B.press;
    ctx.save();
    if (o.disabled) ctx.filter = 'grayscale(1) brightness(' + (1 - B.disabledDark) + ')';
    // 숨쉬기 빛 (주 버튼만)
    if (prim && o.glow > 0 && !o.disabled) {
      ctx.save(); ctx.shadowColor = rgba(c.glow, o.glow); ctx.shadowBlur = B.glowBlur;
      rr(ctx, x, y, w, h, r); ctx.fillStyle = rgba(c.glow, o.glow); ctx.fill(); ctx.restore();
    }
    // 받침 (brassDark)
    rr(ctx, x, y + B.base, w, fh, r); ctx.fillStyle = c.brassDark; ctx.fill();
    ctx.lineWidth = 2; ctx.strokeStyle = c.line; ctx.stroke();
    // 얼굴
    const fy = y + p;
    rr(ctx, x, fy, w, fh, r); ctx.fillStyle = prim ? c.gold : rgba(c.glass, 0.94); ctx.fill();
    ctx.lineWidth = 2; ctx.strokeStyle = c.line; ctx.stroke();
    rr(ctx, x + 2.5, fy + 2.5, w - 5, fh - 5, Math.max(2, r - 2.5));
    ctx.lineWidth = 2; ctx.strokeStyle = prim ? c.brassLight : c.brass; ctx.stroke();
    // 위쪽 가는 하이라이트 (흰색 35%) — 누르면 사라짐
    const hk = 1 - (o.press || 0);
    if (hk > 0.05) {
      ctx.beginPath(); ctx.moveTo(x + r, fy + 6); ctx.lineTo(x + w - r, fy + 6);
      ctx.lineWidth = 2; ctx.lineCap = 'round'; ctx.strokeStyle = 'rgba(255,255,255,' + (B.highlightA * hk).toFixed(3) + ')'; ctx.stroke();
    }
    // 양끝 리벳
    rivet(ctx, x + Math.min(13, r), fy + fh / 2); rivet(ctx, x + w - Math.min(13, r), fy + fh / 2);
    // 글자 (+ 앞 아이콘 ▶)
    if (o.label) {
      const col = prim ? c.line : c.cream, f = Array.isArray(o.font) ? o.font : t.font[o.font || 'title'];
      const lw = measure(ctx, o.label, f), iw = o.icon ? 14 : 0, tx = x + w / 2 - (lw + iw) / 2, ty = fy + fh / 2;
      if (o.icon) {
        ctx.beginPath(); ctx.moveTo(tx, ty - 6); ctx.lineTo(tx + 9, ty); ctx.lineTo(tx, ty + 6); ctx.closePath();
        ctx.fillStyle = col; ctx.fill();
      }
      text(ctx, o.label, tx + iw, ty, f, col, 'left');
    }
    ctx.restore();
  }

  // 아이콘: 모두 코드로 그린 한 색 (기본 brassLight), 선 굵기 2~4. s = 아이콘 상자 크기
  function icon(ctx, name, cx, cy, s, color) {
    const col = color || K().brassLight, lw = Math.max(2, Math.min(4, s / 9));
    ctx.save(); ctx.translate(cx, cy);
    const u = s / 24; ctx.scale(u, u); // 24×24 기준 좌표
    ctx.lineWidth = lw / u; ctx.strokeStyle = col; ctx.fillStyle = col; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    const P = () => ctx.beginPath();
    if (name === 'sound') {
      P(); ctx.moveTo(-9, -3.5); ctx.lineTo(-5, -3.5); ctx.lineTo(0, -8); ctx.lineTo(0, 8); ctx.lineTo(-5, 3.5); ctx.lineTo(-9, 3.5); ctx.closePath(); ctx.fill();
      P(); ctx.arc(1, 0, 5, -0.8, 0.8); ctx.stroke();
      P(); ctx.arc(1, 0, 9, -0.8, 0.8); ctx.stroke();
    } else if (name === 'gear') { // 톱니바퀴 (수정 45)
      P(); for (let i = 0; i < 8; i++) for (const [da, r] of [[-0.26, 7.7], [-0.17, 10.7], [0.17, 10.7], [0.26, 7.7]]) { const a = i * Math.PI / 4 + da; ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r); }
      ctx.closePath(); ctx.moveTo(3.5, 0); ctx.arc(0, 0, 3.5, 0, Math.PI * 2, true); ctx.fill('evenodd');
    } else if (name === 'pause') {
      rr(ctx, -7, -8, 5, 16, 1.5); ctx.fill(); rr(ctx, 2, -8, 5, 16, 1.5); ctx.fill();
    } else if (name === 'wrench') {
      ctx.rotate(-Math.PI / 4);
      rr(ctx, -2.2, -1, 4.4, 12, 2); ctx.fill();
      P(); ctx.arc(0, -5, 5.6, 0, Math.PI * 2); ctx.fill();
      ctx.globalCompositeOperation = 'destination-out';
      ctx.fillRect(-2, -12, 4, 6.5);
      ctx.globalCompositeOperation = 'source-over';
    } else if (name === 'steam') { // 통 + 구름 세 개
      rr(ctx, -9, -1, 18, 9, 3); ctx.stroke();
      P(); ctx.moveTo(-5, 1); ctx.lineTo(-5, 6); ctx.moveTo(0, 1); ctx.lineTo(0, 6); ctx.moveTo(5, 1); ctx.lineTo(5, 6); ctx.lineWidth = 1.2 / u * 1.5; ctx.stroke();
      for (const [x, y, r] of [[-6, -6, 3], [0, -8, 3.6], [6, -6, 3]]) { P(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill(); }
    } else if (name === 'shuffle' || name === 'retry') {
      const arcs = name === 'shuffle' ? [[Math.PI * 1.1, Math.PI * 1.85], [Math.PI * 0.1, Math.PI * 0.85]] : [[Math.PI * 0.35, Math.PI * 1.85]];
      for (const [a0, a1] of arcs) {
        P(); ctx.arc(0, 0, 8, a0, a1); ctx.stroke();
        const tx = Math.cos(a1) * 8, ty = Math.sin(a1) * 8, d = a1 + Math.PI / 2;
        P(); ctx.moveTo(tx + Math.cos(d) * 4.5, ty + Math.sin(d) * 4.5);
        ctx.lineTo(tx + Math.cos(a1) * 4, ty + Math.sin(a1) * 4); ctx.lineTo(tx - Math.cos(a1) * 4, ty - Math.sin(a1) * 4); ctx.closePath(); ctx.fill();
      }
    } else if (name === 'vibe') { // 휴대폰 + 양옆 줄
      rr(ctx, -4.5, -9, 9, 18, 2); ctx.stroke();
      P(); ctx.moveTo(-8.5, -4); ctx.lineTo(-8.5, 4); ctx.moveTo(-11.5, -2); ctx.lineTo(-11.5, 2);
      ctx.moveTo(8.5, -4); ctx.lineTo(8.5, 4); ctx.moveTo(11.5, -2); ctx.lineTo(11.5, 2); ctx.stroke();
    } else if (name === 'back') {
      P(); ctx.moveTo(5, -8); ctx.lineTo(-6, 0); ctx.lineTo(5, 8); ctx.closePath(); ctx.fill();
    } else if (name === 'lock') {
      P(); ctx.arc(0, -3, 5, Math.PI, 0); ctx.stroke();
      rr(ctx, -8, -3, 16, 12, 2.5); ctx.fill();
    } else if (name === 'play') {
      P(); ctx.moveTo(-5, -8); ctx.lineTo(7, 0); ctx.lineTo(-5, 8); ctx.closePath(); ctx.fill();
    } else if (name === 'claw') { // 로봇 집게 (스테이지 2 팔 체력)
      P(); ctx.moveTo(-3, -10); ctx.lineTo(3, -10); ctx.lineTo(3, -4); ctx.lineTo(-3, -4); ctx.closePath(); ctx.fill();
      P(); ctx.moveTo(-2, -4); ctx.quadraticCurveTo(-10, 0, -5, 9); ctx.moveTo(2, -4); ctx.quadraticCurveTo(10, 0, 5, 9); ctx.lineWidth = 3.4; ctx.stroke();
    } else if (name === 'heart') {
      P(); ctx.moveTo(0, 9); ctx.bezierCurveTo(-13, 0, -9, -11, 0, -4); ctx.bezierCurveTo(9, -11, 13, 0, 0, 9); ctx.fill();
    } else if (name === 'shield') {
      P(); ctx.moveTo(0, -10); ctx.lineTo(9, -6); ctx.quadraticCurveTo(9, 6, 0, 11); ctx.quadraticCurveTo(-9, 6, -9, -6); ctx.closePath(); ctx.fill();
    } else if (name === 'fist') {
      rr(ctx, -8, -6, 16, 12, 4); ctx.fill();
      P(); ctx.moveTo(-4, -6); ctx.lineTo(-4, 1); ctx.moveTo(0, -6); ctx.lineTo(0, 1); ctx.moveTo(4, -6); ctx.lineTo(4, 1);
      ctx.strokeStyle = K().glass; ctx.lineWidth = 1.4; ctx.stroke(); rr(ctx, -5, 6, 10, 5, 2); ctx.fill();
    } else if (name === 'axe') {
      ctx.rotate(Math.PI / 5);
      rr(ctx, -1.6, -11, 3.2, 22, 1.5); ctx.fill();
      P(); ctx.moveTo(1, -10); ctx.quadraticCurveTo(11, -8, 10, 1); ctx.lineTo(1, -2); ctx.closePath(); ctx.fill();
    } else if (name === 'rifle') { // 소총 (지시서 7 수정본): 몸통 · 개머리판 · 탄창 · 조준경 · 총열
      ctx.rotate(-Math.PI / 12);
      rr(ctx, -6, -3, 13, 5.5, 1.5); ctx.fill();                 // 몸통
      P(); ctx.moveTo(-6, -2); ctx.lineTo(-12, -1); ctx.lineTo(-12, 5); ctx.lineTo(-6, 2.5); ctx.closePath(); ctx.fill(); // 개머리판
      rr(ctx, 6, -2, 6, 2.6, 1); ctx.fill();                      // 총열
      rr(ctx, -1, 2, 3.4, 7, 1); ctx.fill();                      // 탄창
      rr(ctx, -3, -6.5, 6, 2.6, 1); ctx.fill();                   // 조준경
    } else if (name === 'flare') { // 신호탄 발사기 (지시서 7 수정본부터 안 씀)
      rr(ctx, -10, -4, 15, 7, 2); ctx.fill(); rr(ctx, -6, 2, 5, 8, 1.5); ctx.fill();
      P(); ctx.arc(9, -1, 3.2, 0, Math.PI * 2); ctx.fillStyle = K().red; ctx.fill();
    } else if (name === 'radio') {
      rr(ctx, -7, -5, 14, 15, 2.5); ctx.fill();
      P(); ctx.moveTo(4, -5); ctx.lineTo(7, -12); ctx.stroke();
      P(); ctx.arc(0, 3, 3, 0, Math.PI * 2); ctx.fillStyle = K().glass; ctx.fill();
    } else if (name === 'person') {
      P(); ctx.arc(0, -6, 4.5, 0, Math.PI * 2); ctx.fill();
      P(); ctx.moveTo(-7, 10); ctx.quadraticCurveTo(-7, -1, 0, -1); ctx.quadraticCurveTo(7, -1, 7, 10); ctx.closePath(); ctx.fill();
    }
    ctx.restore();
  }
  // 꺼짐 표시: red 빗금
  function offSlash(ctx, cx, cy, s) {
    ctx.save(); ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(cx - s / 2, cy - s / 2); ctx.lineTo(cx + s / 2, cy + s / 2);
    ctx.lineWidth = 4.5; ctx.strokeStyle = K().line; ctx.stroke();
    ctx.lineWidth = 2.5; ctx.strokeStyle = K().red; ctx.stroke();
    ctx.restore();
  }
  // 배지: 오른쪽 위 red 지름 16, 흰 숫자 11 굵게. pop 0~1 (개수가 바뀔 때 130%)
  function badge(ctx, x, y, n, pop) {
    const B = TK().badge, s = 1 + (B.pop - 1) * (pop || 0), r = B.d / 2;
    ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
    ctx.beginPath(); ctx.arc(0, 0, r, 0, Math.PI * 2);
    ctx.fillStyle = K().red; ctx.fill(); ctx.lineWidth = 1.5; ctx.strokeStyle = K().line; ctx.stroke();
    text(ctx, String(n), 0, -0.5, 'small', '#ffffff', 'center');
    ctx.restore();
  }

  // roundButton 동그라미: brassDark 테 안에 glass 얼굴, brass 테두리, brassLight 아이콘.
  // o: { icon, off, press, disabled, badge, badgePop, sel(고름: 110% + 노란 빛), lamp: true|false (켜짐 불), label(아이콘 대신 글자), dim, lock, done }
  function roundButton(ctx, cx, cy, d, o) {
    o = o || {};
    if (onGame(ctx)) {
      const k = Object.assign({}, o, { press: q(o.press, 0.1), badgePop: q(o.badgePop, 0.1), dim: q(o.dim, 0.02) });
      return sprite(ctx, 'round|' + d + '|' + JSON.stringify(k), cx - d / 2, cy - d / 2, d, d, d * 0.35 + 16, (c) => roundButton(c, d / 2, d / 2, d, k));
    }
    const t = TK(), c = t.color, R = d / 2, p = (o.press || 0) * 2;
    ctx.save(); ctx.translate(cx, cy);
    if (o.sel) {
      ctx.scale(1.1, 1.1);
      ctx.save(); ctx.shadowColor = c.glow; ctx.shadowBlur = 12;
      ctx.beginPath(); ctx.arc(0, 0, R + 2, 0, Math.PI * 2); ctx.lineWidth = 3; ctx.strokeStyle = rgba(c.glow, 0.95); ctx.stroke(); ctx.restore();
    }
    ctx.save();
    if (o.disabled) ctx.filter = 'grayscale(1) brightness(' + (1 - t.button.disabledDark) + ')';
    else if (o.dim) ctx.filter = 'brightness(' + (1 - o.dim) + ')'; // 아직 열리지 않음: 버튼 전체를 어둡게
    // 테 (받침)
    ctx.beginPath(); ctx.arc(0, 1.5, R, 0, Math.PI * 2); ctx.fillStyle = c.brassDark; ctx.fill(); ctx.lineWidth = 1.5; ctx.strokeStyle = c.line; ctx.stroke();
    ctx.beginPath(); ctx.arc(0, p * 0.5, R - 1, 0, Math.PI * 2); ctx.fillStyle = c.brassDark; ctx.fill(); ctx.lineWidth = 1.5; ctx.strokeStyle = c.line; ctx.stroke();
    // 얼굴
    const fr = R - Math.max(3, d * 0.09);
    ctx.beginPath(); ctx.arc(0, p * 0.5, fr, 0, Math.PI * 2); ctx.fillStyle = rgba(c.glass, 0.95); ctx.fill();
    ctx.lineWidth = 2; ctx.strokeStyle = c.brass; ctx.stroke();
    // 위쪽 하이라이트
    if (!o.press) { ctx.beginPath(); ctx.arc(0, p * 0.5, fr - 3, Math.PI * 1.2, Math.PI * 1.8); ctx.lineWidth = 1.5; ctx.strokeStyle = 'rgba(255,255,255,0.22)'; ctx.stroke(); }
    if (o.label != null) text(ctx, String(o.label), 0, p * 0.5, o.labelFont || 'number', c.cream, 'center');
    else if (o.icon) {
      ctx.save(); if (o.off) ctx.globalAlpha = 0.5;
      icon(ctx, o.icon, 0, p * 0.5, d * 0.5);
      ctx.restore();
      if (o.off) offSlash(ctx, 0, p * 0.5, d * 0.46);
    }
    ctx.restore();
    if (o.lamp != null) { // 오른쪽 아래 작은 불 (지름 10): 켜짐 green / 꺼짐 red
      const lx = R * 0.72, ly = R * 0.72;
      ctx.save(); ctx.shadowColor = o.lamp ? c.green : c.red; ctx.shadowBlur = 6;
      ctx.beginPath(); ctx.arc(lx, ly, 5, 0, Math.PI * 2); ctx.fillStyle = o.lamp ? c.green : c.red; ctx.fill(); ctx.restore();
      ctx.beginPath(); ctx.arc(lx, ly, 5, 0, Math.PI * 2); ctx.lineWidth = 1.5; ctx.strokeStyle = c.line; ctx.stroke();
    }
    if (o.badge != null) badge(ctx, R * 0.72, -R * 0.72, o.badge, o.badgePop);
    if (o.lock) { // 자물쇠 (오른쪽 위)
      ctx.beginPath(); ctx.arc(R * 0.7, -R * 0.7, 10, 0, Math.PI * 2); ctx.fillStyle = c.brassDark; ctx.fill(); ctx.lineWidth = 1.5; ctx.strokeStyle = c.line; ctx.stroke();
      icon(ctx, 'lock', R * 0.7, -R * 0.7, 14, c.brassLight);
    }
    if (o.done) lamps(ctx, -9, R - 6, 18, 12, 1, 1, null); // 깬 스테이지: 버튼 아래 초록 램프
    ctx.restore();
  }

  // nameTag 이름표: brass 바탕 + line 테두리, 모서리 7. 이름 label + 역할 small (둘 다 line색).
  // (x, y) = 왼쪽 위 (align 'right'면 x는 오른쪽 끝). 반환: 폭
  function nameTag(ctx, x, y, h, name, role, o) {
    o = o || {};
    const t = TK(), c = t.color, pad = 10, gap = 4;
    const nw = measure(ctx, name, 'label'), rw = role ? measure(ctx, '(' + role + ')', 'small') + gap : 0;
    const w = Math.min(o.maxW || 220, nw + rw + pad * 2);
    const lx = o.align === 'right' ? x - w : x;
    if (onGame(ctx)) { sprite(ctx, 'tag|' + h + '|' + name + '|' + role + '|' + JSON.stringify(o), lx, y, w, h, 8, (c) => nameTag(c, 0, 0, h, name, role, Object.assign({}, o, { align: 'left' }))); return w; }
    ctx.save();
    ctx.shadowColor = 'rgba(0,0,0,0.35)'; ctx.shadowBlur = 3; ctx.shadowOffsetY = 2;
    rr(ctx, lx, y, w, h, t.radius.tag); ctx.fillStyle = c.brass; ctx.fill();
    ctx.shadowColor = 'transparent';
    ctx.lineWidth = 2; ctx.strokeStyle = c.line; ctx.stroke();
    ctx.beginPath(); ctx.moveTo(lx + 6, y + 3.5); ctx.lineTo(lx + w - 6, y + 3.5); ctx.lineWidth = 1.2; ctx.strokeStyle = rgba(c.brassLight, 0.8); ctx.stroke();
    rr(ctx, lx, y, w, h, t.radius.tag); ctx.clip();
    text(ctx, name, lx + pad, y + h / 2, 'label', c.line, 'left');
    if (role) text(ctx, '(' + role + ')', lx + pad + nw + gap, y + h / 2 + 1, 'small', c.line, 'left');
    ctx.restore();
    return w;
  }
  // ribbon 리본: 이름표와 같은 모양, 가운데 정렬. k = 펼쳐짐(0~1). 반환: 폭
  function ribbon(ctx, cx, y, h, str, o) {
    o = o || {};
    const t = TK(), c = t.color, k = o.k == null ? 1 : o.k, font = o.font || 'label';
    const full = measure(ctx, str, font) + 28, w = Math.max(h, full * k);
    if (k <= 0) return full;
    if (onGame(ctx)) {
      const kk = q(k, 0.02), ww = Math.max(h, full * kk);
      sprite(ctx, 'ribbon|' + h + '|' + str + '|' + JSON.stringify(Object.assign({}, o, { k: kk })), cx - ww / 2, y, ww, h, 8, (c) => ribbon(c, ww / 2, 0, h, str, Object.assign({}, o, { k: kk })));
      return full;
    }
    ctx.save();
    ctx.shadowColor = 'rgba(0,0,0,0.35)'; ctx.shadowBlur = 3; ctx.shadowOffsetY = 2;
    rr(ctx, cx - w / 2, y, w, h, t.radius.tag); ctx.fillStyle = c.brass; ctx.fill();
    ctx.shadowColor = 'transparent';
    ctx.lineWidth = 2; ctx.strokeStyle = c.line; ctx.stroke();
    ctx.beginPath(); ctx.moveTo(cx - w / 2 + 6, y + 3.5); ctx.lineTo(cx + w / 2 - 6, y + 3.5); ctx.lineWidth = 1.2; ctx.strokeStyle = rgba(c.brassLight, 0.8); ctx.stroke();
    if (k > 0.6) { ctx.globalAlpha = (k - 0.6) / 0.4; text(ctx, str, cx, y + h / 2, font, c.line, 'center'); }
    ctx.restore();
    return full;
  }

  // gauge 압력계: dial 얼굴 + brassDark 테두리 + 270도 눈금 호(green → amber → red) + line 바늘.
  // frac 0(시작, 초록 끝) ~ 1(빨강 끝). t = 시간(떨림용)
  function gauge(ctx, cx, cy, d, frac, t) {
    const G = TK().gauge, c = K(), R = d / 2;
    const a0 = Math.PI * 0.75, sweep = G.sweep * Math.PI / 180;
    ctx.save();
    ctx.beginPath(); ctx.arc(cx, cy, R, 0, Math.PI * 2); ctx.fillStyle = c.brassDark; ctx.fill(); ctx.lineWidth = 1.5; ctx.strokeStyle = c.line; ctx.stroke();
    ctx.beginPath(); ctx.arc(cx, cy, R - 3, 0, Math.PI * 2); ctx.fillStyle = c.dial; ctx.fill(); ctx.lineWidth = 1; ctx.strokeStyle = c.line; ctx.stroke();
    // 눈금 호
    const zr = R - 6.5, cols = [c.green, c.amber, c.red];
    let f = 0;
    G.zones.forEach((z, i) => {
      ctx.beginPath(); ctx.arc(cx, cy, zr, a0 + sweep * f, a0 + sweep * (f + z)); ctx.lineWidth = 3; ctx.lineCap = 'butt'; ctx.strokeStyle = cols[i]; ctx.stroke();
      f += z;
    });
    // 작은 눈금
    ctx.strokeStyle = c.line; ctx.lineWidth = 1;
    for (let i = 0; i <= 6; i++) {
      const a = a0 + sweep * i / 6;
      ctx.beginPath(); ctx.moveTo(cx + Math.cos(a) * (zr - 4), cy + Math.sin(a) * (zr - 4)); ctx.lineTo(cx + Math.cos(a) * (zr - 1.5), cy + Math.sin(a) * (zr - 1.5)); ctx.stroke();
    }
    // 바늘: 1초마다 아주 살짝 떨림 (빨강 구역에서는 크게)
    const fr = clamp01(frac), red = fr >= G.zones[0] + G.zones[1];
    const ph = (t || 0) % 1, amp = (red ? G.jitterRed : G.jitter) * Math.PI / 180;
    const jit = ph < 0.25 ? Math.sin(ph / 0.25 * Math.PI * 3) * amp * (1 - ph / 0.25) : 0;
    const a = a0 + sweep * fr + jit;
    ctx.beginPath(); ctx.moveTo(cx - Math.cos(a) * 3, cy - Math.sin(a) * 3); ctx.lineTo(cx + Math.cos(a) * (R - 6), cy + Math.sin(a) * (R - 6));
    ctx.lineWidth = 2; ctx.lineCap = 'round'; ctx.strokeStyle = c.line; ctx.stroke();
    ctx.beginPath(); ctx.arc(cx, cy, 2.8, 0, Math.PI * 2); ctx.fillStyle = c.brassDark; ctx.fill(); ctx.lineWidth = 1; ctx.strokeStyle = c.line; ctx.stroke();
    ctx.restore();
  }

  // lamps 램프 줄: 어두운 판 위 작은 램프 n개. 왼쪽부터 on개가 초록(끝남), 나머지 빨강(남음).
  // flash[i] = 0~1 (하나 켜질 때 0.2초 하얀 번쩍)
  function lamps(ctx, x, y, w, h, n, on, flash) {
    if (onGame(ctx)) { const f = flash ? Array.from(flash, (v) => q(v, 0.05)) : null; return sprite(ctx, 'lamps|' + [w, h, n, on, f && f.join(',')].join('|'), x, y, w, h, 10, (c) => lamps(c, 0, 0, w, h, n, on, f)); }
    const L = TK().lamp, c = K();
    ctx.save();
    rr(ctx, x, y, w, h, h / 2); ctx.fillStyle = c.lampPlate; ctx.fill();
    ctx.lineWidth = 1.5; ctx.strokeStyle = c.brassDark; ctx.stroke();
    rr(ctx, x - 1, y - 1, w + 2, h + 2, h / 2 + 1); ctx.lineWidth = 1; ctx.strokeStyle = c.line; ctx.stroke();
    const gap = Math.min(L.gap, (w - h) / Math.max(1, n - 1)), x0 = x + w / 2 - gap * (n - 1) / 2, cy = y + h / 2;
    for (let i = 0; i < n; i++) {
      const lit = i < on, lx = x0 + i * gap, r = L.d / 2 * (lit ? 1.15 : 1);
      ctx.save();
      if (lit) { ctx.shadowColor = c.green; ctx.shadowBlur = 7; }
      ctx.beginPath(); ctx.arc(lx, cy, r, 0, Math.PI * 2); ctx.fillStyle = lit ? c.green : rgba(c.red, 0.85); ctx.fill();
      ctx.restore();
      ctx.beginPath(); ctx.arc(lx, cy, r, 0, Math.PI * 2); ctx.lineWidth = 1; ctx.strokeStyle = c.line; ctx.stroke();
      ctx.beginPath(); ctx.arc(lx - r * 0.3, cy - r * 0.3, r * 0.3, 0, Math.PI * 2); ctx.fillStyle = 'rgba(255,255,255,0.45)'; ctx.fill();
      const fl = flash && flash[i];
      if (fl > 0) { ctx.beginPath(); ctx.arc(lx, cy, r + 3 * fl, 0, Math.PI * 2); ctx.fillStyle = 'rgba(255,255,255,' + (0.9 * fl).toFixed(2) + ')'; ctx.fill(); }
    }
    ctx.restore();
  }

  // ---------- 위쪽 정보 띠 (지시서 5): 띠 + 놋쇠 줄 + 압력계·남은 시간 + 램프 줄 ----------
  // left: 남은 시간, total: 전체 시간, lampN: 램프 수, lampOn: 켜진 수, flash: 램프 번쩍, t: 시간
  function hudBand(ctx, left, total, lampN, lampOn, flash, t) {
    const cfg = HG.ui.cfg, H = cfg.hud, c = K();
    ctx.save();
    ctx.fillStyle = c.glass; ctx.fillRect(0, 0, 360, H.h);
    ctx.fillStyle = c.brass; ctx.fillRect(0, H.h, 360, H.line);
    ctx.fillStyle = rgba(c.brassLight, 0.7); ctx.fillRect(0, H.h + 0.5, 360, 1);
    ctx.fillStyle = c.line; ctx.fillRect(0, H.h - 0.75, 360, 1.5); ctx.fillRect(0, H.h + H.line - 0.75, 360, 1.5);
    rivet(ctx, 8, H.h + H.line / 2, 4); rivet(ctx, 352, H.h + H.line / 2, 4);
    ctx.restore();
    // 압력계 + 숫자 (31초 이상 cream, 30초 이하 amber, 10초 이하 red + 두근거림)
    const G = cfg.gauge, TM = cfg.time;
    gauge(ctx, G.cx, G.cy, TK().gauge.d, 1 - left / Math.max(1, total), t);
    const col = left <= 10 ? c.red : left <= 30 ? c.amber : c.cream;
    const beat = left <= 10 && left > 0 ? 1 + 0.25 * Math.pow(left - Math.floor(left), 6) : 1; // 지시서 7: 째깍 소리와 같은 순간(초가 바뀔 때) 커졌다 줄어듦. 예전: sin(t) 박자
    ctx.save(); ctx.translate(TM.x, TM.cy); ctx.scale(beat, beat);
    text(ctx, String(Math.ceil(left)), 0, 0, 'number', col, 'left');
    ctx.restore();
    const Lm = cfg.lamps;
    lamps(ctx, Lm.x, Lm.y, Lm.w, Lm.h, lampN, lampOn, flash);
  }

  // ---------- 스테이지 2~6 상단 띠 부품 ----------
  // 띠만 (압력계·램프 없이)
  function hudBase(ctx) {
    const cfg = HG.ui.cfg, H = cfg.hud, c = K();
    ctx.save();
    ctx.fillStyle = c.glass; ctx.fillRect(0, 0, 360, H.h);
    ctx.fillStyle = c.brass; ctx.fillRect(0, H.h, 360, H.line);
    ctx.fillStyle = rgba(c.brassLight, 0.7); ctx.fillRect(0, H.h + 0.5, 360, 1);
    ctx.fillStyle = c.line; ctx.fillRect(0, H.h - 0.75, 360, 1.5); ctx.fillRect(0, H.h + H.line - 0.75, 360, 1.5);
    rivet(ctx, 8, H.h + H.line / 2, 4); rivet(ctx, 352, H.h + H.line / 2, 4);
    ctx.restore();
  }
  // 남은 시간 압력계 + 숫자 (스테이지 1과 같은 모양). shake: 바늘을 크게 떨게 (스테이지 5 카운트다운)
  function hudTime(ctx, left, total, t, shake) {
    const cfg = HG.ui.cfg, c = K(), G = cfg.gauge, TM = cfg.time;
    ctx.save();
    if (shake) ctx.translate(Math.sin(t * 60) * 1.2, 0);
    gauge(ctx, G.cx, G.cy, TK().gauge.d, 1 - left / Math.max(1, total), shake ? t * 7.3 : t);
    ctx.restore();
    const col = left <= 10 ? c.red : left <= 30 ? c.amber : c.cream;
    const beat = left <= 10 && left > 0 ? 1 + 0.25 * Math.pow(left - Math.floor(left), 6) : 1; // 지시서 7: 째깍 소리와 같은 순간(초가 바뀔 때) 커졌다 줄어듦. 예전: sin(t) 박자
    ctx.save(); ctx.translate(TM.x, TM.cy); ctx.scale(beat, beat);
    text(ctx, String(Math.ceil(left)), 0, 0, 'number', col, 'left');
    ctx.restore();
  }
  // 2부 이동 수 (수정 지시서 10): 계기판 자리에 엇갈린 두 화살표(위 →, 아래 ←) + 남은 이동 숫자.
  // 놋쇠 테두리·유리색 바탕·크림 화살표(진한 놋쇠 가장자리). warn(남은 3 이하)이면 화살표·숫자·"−1" 모두 빨강.
  // pop 0~1: 숫자가 커졌다 돌아오는 정도, minus: [{k 0~1}] 떠오르는 "−1"
  function moveArrows(ctx, cx, cy, d, col) {
    const c = K(), R = d / 2;
    ctx.save();
    ctx.beginPath(); ctx.arc(cx, cy, R, 0, Math.PI * 2); ctx.fillStyle = c.brass; ctx.fill(); ctx.lineWidth = 1.5; ctx.strokeStyle = c.line; ctx.stroke();
    ctx.beginPath(); ctx.arc(cx, cy, R - 3, 0, Math.PI * 2); ctx.fillStyle = c.glass; ctx.fill(); ctx.lineWidth = 1; ctx.strokeStyle = c.line; ctx.stroke();
    const w = R * 1.05, th = R * 0.17, hw = R * 0.3, hl = R * 0.36, dy = R * 0.3; // 화살표 길이 반·굵기 반·머리 반폭·머리 길이·위아래 간격 (정함)
    const arrow = (y, dir) => { // dir 1 = 오른쪽
      const x0 = cx - dir * w / 2 * 1.0, x1 = cx + dir * w / 2 * 1.0, xb = x1 - dir * hl;
      ctx.beginPath();
      ctx.moveTo(x0, y - th); ctx.lineTo(xb, y - th); ctx.lineTo(xb, y - hw); ctx.lineTo(x1, y); ctx.lineTo(xb, y + hw); ctx.lineTo(xb, y + th); ctx.lineTo(x0, y + th); ctx.closePath();
      ctx.lineJoin = 'round'; ctx.lineWidth = 2; ctx.strokeStyle = c.brassDark; ctx.stroke(); ctx.fillStyle = col; ctx.fill();
    };
    arrow(cy - dy, 1); arrow(cy + dy, -1);
    ctx.restore();
  }
  function hudMoves(ctx, left, t, warn, pop, minus, shake) {
    const cfg = HG.ui.cfg, c = K(), G = cfg.gauge, TM = cfg.time, col = warn ? c.red : c.cream;
    ctx.save();
    if (shake == null ? warn : shake) ctx.translate(Math.sin(t * 60) * 1.2, 0); // 남은 3 이하: 시간 계기판과 같은 흔들림 (수정 지시서 13: 빨강은 5부터, 흔들림은 3부터)
    moveArrows(ctx, G.cx, G.cy, TK().gauge.d, col);
    ctx.restore();
    const NF = TK().font.number, s = 1 + 0.15 * Math.sin(Math.PI * Math.max(0, Math.min(1, pop || 0))), str = String(left);
    ctx.save(); ctx.translate(TM.x, TM.cy); ctx.scale(s, s);
    text(ctx, str, 0, 0, 'number', col, 'left');
    ctx.restore();
    if (minus && minus.length) {
      ctx.save(); ctx.font = NF[1] + ' ' + NF[0] + 'px ' + HG.ui.font;
      const nw = ctx.measureText(str).width; ctx.restore();
      for (const m of minus) {
        ctx.save(); ctx.globalAlpha = 1 - m.k;
        text(ctx, '−1', TM.x + nw + 3, TM.cy - NF[0] * 0.45 - 12 * m.k, [Math.round(NF[0] * 0.6), NF[1]], col, 'left');
        ctx.restore();
      }
    }
  }
  // 가로 막대 (어두운 램프 판 안에 색 막대). frac 0~1, col 채움 색, ic 왼쪽 아이콘 이름
  function bar(ctx, x, y, w, h, frac, col, ic, o) {
    o = o || {};
    const c = K();
    ctx.save();
    rr(ctx, x, y, w, h, h / 2); ctx.fillStyle = c.lampPlate; ctx.fill();
    ctx.lineWidth = 1.5; ctx.strokeStyle = c.brassDark; ctx.stroke();
    rr(ctx, x - 1, y - 1, w + 2, h + 2, h / 2 + 1); ctx.lineWidth = 1; ctx.strokeStyle = c.line; ctx.stroke();
    const ix = ic ? h * 0.95 : 0, bx = x + 3 + ix, bw = w - 6 - ix, bh = h - 8, by = y + 4;
    if (ic) icon(ctx, ic, x + h * 0.55, y + h / 2, h * 0.62, o.iconColor || col);
    rr(ctx, bx, by, bw, bh, bh / 2); ctx.fillStyle = 'rgba(0,0,0,0.35)'; ctx.fill();
    const f = clamp01(frac);
    if (f > 0) {
      ctx.save(); rr(ctx, bx, by, bw, bh, bh / 2); ctx.clip();
      ctx.fillStyle = col; ctx.fillRect(bx, by, bw * f, bh);
      ctx.fillStyle = 'rgba(255,255,255,0.28)'; ctx.fillRect(bx, by, bw * f, bh * 0.4);
      if (o.flash > 0) { ctx.fillStyle = 'rgba(255,255,255,' + (0.8 * o.flash).toFixed(2) + ')'; ctx.fillRect(bx, by, bw, bh); }
      ctx.restore();
    }
    if (o.marks) { ctx.fillStyle = c.line; for (const m of o.marks) ctx.fillRect(bx + bw * m - 0.75, by, 1.5, bh); }
    ctx.restore();
  }
  // 동그란 작은 계기 (아이콘 칸): 놋쇠 테 + 유리 + 아이콘
  function iconDial(ctx, cx, cy, d, ic, col, o) {
    o = o || {};
    const c = K(), R = d / 2;
    ctx.save();
    ctx.beginPath(); ctx.arc(cx, cy, R, 0, Math.PI * 2); ctx.fillStyle = c.brassDark; ctx.fill(); ctx.lineWidth = 1.5; ctx.strokeStyle = c.line; ctx.stroke();
    ctx.beginPath(); ctx.arc(cx, cy, R - 3, 0, Math.PI * 2); ctx.fillStyle = o.lit ? rgba(c.green, 0.35) : c.dial; ctx.fill();
    if (o.img) { const im = HG.img(o.img); if (im) { const s = (R - 3) * 1.6, k = s / Math.max(im.width, im.height); ctx.drawImage(im, cx - im.width * k / 2, cy - im.height * k / 2, im.width * k, im.height * k); } }
    else icon(ctx, ic, cx, cy, d * 0.55, col || c.brassLight);
    if (o.pop > 0) { ctx.beginPath(); ctx.arc(cx, cy, R + 3 * o.pop, 0, Math.PI * 2); ctx.lineWidth = 2; ctx.strokeStyle = rgba(c.glow, o.pop); ctx.stroke(); }
    ctx.restore();
  }
  // 수평계: 가로 유리관 속 기포. v = −1(왼쪽이 내려감)~+1
  function levelTube(ctx, cx, cy, w, h, v, t) {
    const c = K();
    ctx.save();
    rr(ctx, cx - w / 2 - 3, cy - h / 2 - 3, w + 6, h + 6, h / 2 + 3); ctx.fillStyle = c.brassDark; ctx.fill(); ctx.lineWidth = 1.5; ctx.strokeStyle = c.line; ctx.stroke();
    rr(ctx, cx - w / 2, cy - h / 2, w, h, h / 2);
    const g = ctx.createLinearGradient(0, cy - h / 2, 0, cy + h / 2); g.addColorStop(0, '#d6f0c8'); g.addColorStop(1, '#88b878');
    ctx.fillStyle = g; ctx.fill(); ctx.lineWidth = 1; ctx.strokeStyle = c.line; ctx.stroke();
    // 위험 구역 표시 (30·60)
    const span = w / 2 - h / 2 - 2;
    ctx.fillStyle = c.line;
    for (const m of [-0.6, -0.3, 0.3, 0.6]) ctx.fillRect(cx + span * m - 0.5, cy - h / 2 + 2, 1, h - 4);
    ctx.fillStyle = rgba(c.red, 0.45);
    ctx.fillRect(cx - w / 2 + 2, cy - h / 2 + 2, span * 0.4 - 2 + h / 2 - 2, h - 4); ctx.fillRect(cx + span * 0.6, cy - h / 2 + 2, w / 2 - span * 0.6 - 2, h - 4);
    // 기포: 기울어진 반대쪽(높은 쪽)으로
    const bxp = cx - Math.max(-1, Math.min(1, v)) * span, br = h / 2 - 2.5;
    ctx.beginPath(); ctx.ellipse(bxp, cy, br * 1.4, br, 0, 0, Math.PI * 2);
    ctx.fillStyle = Math.abs(v) > 0.6 ? 'rgba(255,215,200,0.95)' : 'rgba(255,255,240,0.95)'; ctx.fill(); ctx.lineWidth = 1; ctx.strokeStyle = c.line; ctx.stroke();
    ctx.restore();
  }
  // 움켜쥔 칸의 작은 집게 (판 위, 잠금 그림 위). cx,cy = 집게 가운데
  function claw(ctx, cx, cy, s) {
    const c = K();
    ctx.save(); ctx.translate(cx, cy);
    const u = s / 24; ctx.scale(u, u);
    ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    ctx.beginPath(); ctx.moveTo(0, -24); ctx.lineTo(0, -8); ctx.lineWidth = 4; ctx.strokeStyle = c.line; ctx.stroke(); ctx.lineWidth = 2; ctx.strokeStyle = '#8a8f98'; ctx.stroke();
    rr(ctx, -6, -10, 12, 7, 2); ctx.fillStyle = '#6b7079'; ctx.fill(); ctx.lineWidth = 1.5; ctx.strokeStyle = c.line; ctx.stroke();
    ctx.beginPath(); ctx.moveTo(-4, -3); ctx.quadraticCurveTo(-13, 3, -6, 12); ctx.moveTo(4, -3); ctx.quadraticCurveTo(13, 3, 6, 12);
    ctx.lineWidth = 5; ctx.strokeStyle = c.line; ctx.stroke(); ctx.lineWidth = 3; ctx.strokeStyle = '#a9aeb8'; ctx.stroke();
    ctx.beginPath(); ctx.arc(0, -6.5, 1.6, 0, Math.PI * 2); ctx.fillStyle = c.red; ctx.fill();
    ctx.restore();
  }
  // 판 가장자리 빨간 깜빡임. side: 'L' | 'R' | 'all'
  function edgeWarn(ctx, x, y, w, h, side, t) {
    const c = K(), a = q(0.35 + 0.45 * (0.5 + 0.5 * Math.sin(t * 14)), 0.05);
    if (onGame(ctx)) return sprite(ctx, 'edge|' + [w, h, side, a].join('|'), x, y, w, h, 20, (cc) => edgeWarnRaw(cc, 0, 0, w, h, side, a));
    edgeWarnRaw(ctx, x, y, w, h, side, a);
  }
  function edgeWarnRaw(ctx, x, y, w, h, side, a) {
    const c = K();
    ctx.save();
    ctx.lineWidth = 5; ctx.strokeStyle = rgba(c.red, a); ctx.shadowColor = c.red; ctx.shadowBlur = 10;
    ctx.beginPath();
    if (side === 'L' || side === 'all') { ctx.moveTo(x - 4, y - 4); ctx.lineTo(x - 4, y + h + 4); }
    if (side === 'R' || side === 'all') { ctx.moveTo(x + w + 4, y - 4); ctx.lineTo(x + w + 4, y + h + 4); }
    if (side === 'all') { ctx.moveTo(x - 4, y - 4); ctx.lineTo(x + w + 4, y - 4); ctx.moveTo(x - 4, y + h + 4); ctx.lineTo(x + w + 4, y + h + 4); }
    ctx.stroke();
    ctx.restore();
  }
  // 화면 가운데 큰 숫자 (카운트다운): 빨강 + 굵은 테두리. k = 0~1 나타남
  function bigNumber(ctx, str, cx, cy, size, k, col) {
    const c = K();
    ctx.save(); ctx.translate(cx, cy); const s = 0.6 + 0.4 * HG.util.ease.outBack(Math.min(1, k * 2)); ctx.scale(s, s);
    ctx.globalAlpha = Math.min(1, k * 3);
    ctx.font = '900 ' + size + 'px ' + HG.ui.font; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.lineJoin = 'round'; ctx.lineWidth = size / 8; ctx.strokeStyle = c.line; ctx.strokeText(str, 0, 2);
    ctx.fillStyle = col || c.red; ctx.fillText(str, 0, 2);
    ctx.restore();
  }

  // 대화창 판 (대사 글자는 HTML). rise = 아래에서 올라오는 남은 거리(px), a = 불투명도
  function dialogBox(ctx, rise, a) {
    const d = HG.ui.cfg.dialog;
    ctx.save(); ctx.globalAlpha = a == null ? 1 : a;
    panel(ctx, d.x, d.y + (rise || 0), d.w, d.h);
    ctx.restore();
  }
  // 다음 표시: 오른쪽 아래 작은 삼각형, 0.8초 주기로 위아래 2px
  function nextMark(ctx, x, y, t) {
    const A = TK().anim, dy = Math.sin(t * Math.PI * 2 / A.nextT) * A.nextBob;
    ctx.save(); ctx.beginPath(); ctx.moveTo(x - 6, y - 4 + dy); ctx.lineTo(x + 6, y - 4 + dy); ctx.lineTo(x, y + 4 + dy); ctx.closePath();
    ctx.fillStyle = K().brassLight; ctx.fill(); ctx.lineWidth = 1; ctx.strokeStyle = K().line; ctx.stroke(); ctx.restore();
  }

  // 튜토리얼 말풍선: 크림 바탕 + brass 3px 테두리 + 양 끝 리벳 (지시서 5). 꼬리 끝 (tx, ty)
  function bubble(ctx, x, y, w, h, tx, ty) {
    const c = K();
    ctx.save();
    const bx = Math.max(x + 18, Math.min(x + w - 18, tx));
    const up = ty < y;
    const shape = () => {
      ctx.beginPath();
      if (up) { ctx.moveTo(bx - 10, y + 1); ctx.lineTo(tx, ty); ctx.lineTo(bx + 10, y + 1); }
      else { ctx.moveTo(bx - 10, y + h - 1); ctx.lineTo(tx, ty); ctx.lineTo(bx + 10, y + h - 1); }
      ctx.closePath();
    };
    // 바깥 line → brass 3px → 크림 면
    ctx.lineJoin = 'round';
    shape(); ctx.lineWidth = 7; ctx.strokeStyle = c.line; ctx.stroke();
    rr(ctx, x, y, w, h, 14); ctx.stroke();
    shape(); ctx.lineWidth = 3.5; ctx.strokeStyle = c.brass; ctx.stroke();
    rr(ctx, x, y, w, h, 14); ctx.stroke();
    ctx.fillStyle = c.cream;
    shape(); ctx.fill(); rr(ctx, x, y, w, h, 14); ctx.fill();
    rivet(ctx, x + 1, y + h / 2); rivet(ctx, x + w - 1, y + h / 2);
    ctx.restore();
  }

  HG.ui.draw = { forget: () => SPR.map.clear(),
    sprite, onGame,
    rr, rgba, brassFrame, hourglass, outlinedText, text, measure, debrisWarn, finger, loadingBar,
    rivet, brassBorder, panel, button, icon, offSlash, badge, roundButton, nameTag, ribbon, gauge, lamps,
    hudBand, dialogBox, nextMark, bubble,
    hudBase, hudTime, hudMoves, moveArrows, bar, iconDial, levelTube, claw, edgeWarn, bigNumber,
  };
})();
