// 규칙 카드 UI (수정 지시서 27: 처음 자동 카드 ①, "?" / 규칙 보기 탭 창 ②, 목표 자동 줄 ③, 실패 팁 아이콘 ④)
(function () {
  const H = window.HG;
  const D = () => H.ui.draw;
  const K = () => H.ui.T.color;
  const STORE_KEY = 'hg_rules_seen';

  function loadSeen() {
    try {
      const raw = localStorage.getItem(STORE_KEY);
      return raw ? JSON.parse(raw) : {};
    } catch (_) {
      return {};
    }
  }
  function saveSeen(obj) {
    try { localStorage.setItem(STORE_KEY, JSON.stringify(obj)); } catch (_) {}
  }

  // 작은 아이콘 그리기 (실패 창 팁 · 목표 줄 · 카드 그림용)
  function drawIcon(c, key, cx, cy, s) {
    const im = (name) => (H.assets && H.assets.has(name) ? H.img(name) : null);
    if (['material', 'parts', 'medical', 'energy'].includes(key)) {
      const pic = im('block_' + key);
      if (pic) H.drawFit(c, pic, cx, cy, s, s);
      return;
    }
    if (key === 'any') {
      if (H.goalDraw) H.goalDraw.drawAnyBlocks(c, cx, cy, s);
      return;
    }
    if (key === 'special') {
      const pic = im('special_steam_h') || im('special_drone');
      if (pic) H.drawFit(c, pic, cx, cy, s, s);
      return;
    }
    if (key === 'target') {
      c.save(); c.strokeStyle = '#ffd070'; c.lineWidth = 2;
      c.beginPath(); c.arc(cx, cy, s * 0.36, 0, Math.PI * 2); c.stroke();
      c.fillStyle = '#ffd070'; c.beginPath(); c.arc(cx, cy, s * 0.14, 0, Math.PI * 2); c.fill();
      c.restore();
      return;
    }
    if (key === 'aim') {
      c.save(); c.strokeStyle = '#ff5442'; c.lineWidth = 2;
      c.beginPath(); c.arc(cx, cy, s * 0.38, 0, Math.PI * 2); c.stroke();
      D().text(c, '2', cx, cy + 0.5, [Math.round(s * 0.48), 900], '#ff7a6b', 'center');
      c.restore();
      return;
    }
    if (key === 'barrier') {
      c.save(); D().rr(c, cx - s * 0.4, cy - s * 0.4, s * 0.8, s * 0.8, 4);
      c.fillStyle = 'rgba(72,168,255,0.22)'; c.fill();
      c.strokeStyle = '#6ec8ff'; c.lineWidth = 2; c.stroke();
      c.restore();
      return;
    }
    if (key === 'shield') {
      if (H.p3ch1Art && H.p3ch1Art.drawShieldIcon) H.p3ch1Art.drawShieldIcon(c, cx, cy, s * 0.82);
      else { c.fillStyle = '#ffd070'; c.beginPath(); c.arc(cx, cy, s * 0.35, 0, Math.PI * 2); c.fill(); }
      return;
    }
    if (key === 'lure') {
      c.save(); D().rr(c, cx - s * 0.42, cy - s * 0.42, s * 0.84, s * 0.84, 4);
      c.fillStyle = 'rgba(138,64,218,0.45)'; c.fill();
      c.strokeStyle = '#c88aff'; c.lineWidth = 1.6; c.stroke();
      if (H.p3ch2Art && H.p3ch2Art.drawTranceEye) H.p3ch2Art.drawTranceEye(c, cx, cy, s * 0.28);
      c.restore();
      return;
    }
    if (key === 'rain') {
      const pic = im('rain_tile_1');
      if (pic) H.drawFit(c, pic, cx, cy, s, s);
      return;
    }
    if (key === 'egg') {
      const pic = im('egg_1');
      if (pic) H.drawFit(c, pic, cx, cy, s, s);
      return;
    }
    if (key === 'static') {
      const pic = im('static_1');
      if (pic) H.drawFit(c, pic, cx, cy, s, s);
      return;
    }
    if (key === 'contrail') {
      const pic = im('contrail_static_1');
      if (pic) H.drawFit(c, pic, cx, cy, s, s);
      return;
    }
    if (key === 'cable') {
      const pic = im('signal_straight_on');
      if (pic) H.drawFit(c, pic, cx, cy, s, s);
      return;
    }
    // ---- 수정 29: 프롤로그 · 2부 아이콘 27종 ----
    if (key === 'lock') {
      const pic = im('lock');
      if (pic) { H.drawFit(c, pic, cx, cy, s, s); return; }
      c.save(); D().rr(c, cx - s * 0.3, cy - s * 0.1, s * 0.6, s * 0.45, 3);
      c.fillStyle = '#d4a040'; c.fill(); c.strokeStyle = '#fff0c8'; c.lineWidth = 1.5; c.stroke();
      c.beginPath(); c.arc(cx, cy - s * 0.1, s * 0.18, Math.PI, 0); c.stroke(); c.restore();
      return;
    }
    if (key === 'arm') {
      c.save(); c.strokeStyle = '#9aa6bd'; c.lineWidth = Math.max(2.5, s * 0.14); c.lineCap = 'round';
      c.beginPath(); c.moveTo(cx - s * 0.34, cy - s * 0.3); c.lineTo(cx, cy); c.lineTo(cx + s * 0.24, cy + s * 0.24); c.stroke();
      c.fillStyle = '#ff6050'; c.beginPath(); c.arc(cx + s * 0.26, cy + s * 0.26, s * 0.14, 0, Math.PI * 2); c.fill(); c.restore();
      return;
    }
    if (key === 'tilt') {
      c.save(); c.translate(cx, cy); c.rotate(-0.26);
      D().rr(c, -s * 0.4, -s * 0.16, s * 0.8, s * 0.32, 6);
      c.fillStyle = '#c89b52'; c.fill(); c.strokeStyle = '#fff0c8'; c.lineWidth = 1.4; c.stroke(); c.restore();
      return;
    }
    if (key === 'life' || key === 'guard') {
      c.save(); D().rr(c, cx - s * 0.42, cy - s * 0.16, s * 0.84, s * 0.32, 4);
      c.fillStyle = '#141a32'; c.fill();
      D().rr(c, cx - s * 0.42, cy - s * 0.16, s * 0.62, s * 0.32, 4);
      c.fillStyle = '#76d584'; c.fill();
      D().rr(c, cx - s * 0.42, cy - s * 0.16, s * 0.84, s * 0.32, 4);
      c.strokeStyle = '#fff0c8'; c.lineWidth = 1.2; c.stroke(); c.restore();
      return;
    }
    if (key === 'drill') {
      c.save(); c.fillStyle = '#b8c4d8'; c.strokeStyle = '#fff0c8'; c.lineWidth = 1.2;
      c.beginPath(); c.moveTo(cx - s * 0.36, cy - s * 0.26); c.lineTo(cx + s * 0.38, cy); c.lineTo(cx - s * 0.36, cy + s * 0.26); c.closePath();
      c.fill(); c.stroke(); c.restore();
      return;
    }
    if (key === 'flash') {
      c.save(); c.fillStyle = '#ff4b3e'; c.beginPath(); c.arc(cx, cy, s * 0.36, 0, Math.PI * 2); c.fill();
      c.fillStyle = '#ffe59a'; c.beginPath(); c.arc(cx, cy, s * 0.16, 0, Math.PI * 2); c.fill(); c.restore();
      return;
    }
    if (key === 'debris') {
      const pic = im('rubble_indoor_1') || im('rubble_town_1');
      if (pic) { H.drawFit(c, pic, cx, cy, s, s); return; }
      c.save(); D().rr(c, cx - s * 0.38, cy - s * 0.32, s * 0.76, s * 0.64, 4);
      c.fillStyle = '#7c7066'; c.fill(); c.restore();
      return;
    }
    if (key === 'aimbox') {
      c.save(); D().rr(c, cx - s * 0.4, cy - s * 0.4, s * 0.8, s * 0.8, 4);
      c.fillStyle = 'rgba(255,60,50,0.22)'; c.fill();
      c.strokeStyle = '#ff5442'; c.lineWidth = 2; c.stroke();
      D().text(c, '2', cx, cy + 0.5, [Math.round(s * 0.46), 900], '#ff7a6b', 'center'); c.restore();
      return;
    }
    if (key === 'fire') {
      c.save();
      c.fillStyle = '#ff5c24';
      c.beginPath(); c.moveTo(cx, cy - s * 0.42); c.quadraticCurveTo(cx + s * 0.38, cy, cx + s * 0.22, cy + s * 0.38);
      c.quadraticCurveTo(cx, cy + s * 0.44, cx - s * 0.22, cy + s * 0.38);
      c.quadraticCurveTo(cx - s * 0.38, cy, cx, cy - s * 0.42); c.fill();
      c.fillStyle = '#ffd85a';
      c.beginPath(); c.arc(cx, cy + s * 0.14, s * 0.17, 0, Math.PI * 2); c.fill(); c.restore();
      return;
    }
    if (key === 'slide') {
      c.save(); c.fillStyle = '#ff963c';
      c.beginPath(); c.moveTo(cx - s * 0.34, cy - s * 0.22); c.lineTo(cx + s * 0.34, cy - s * 0.22); c.lineTo(cx, cy + s * 0.34); c.closePath();
      c.fill(); c.strokeStyle = '#fff0c8'; c.lineWidth = 1.2; c.stroke(); c.restore();
      return;
    }
    if (key === 'ceiling' || key === 'roof87') {
      c.save(); D().rr(c, cx - s * 0.42, cy - s * 0.18, s * 0.84, s * 0.36, 4);
      c.fillStyle = '#141a32'; c.fill();
      D().rr(c, cx - s * 0.42, cy - s * 0.18, s * 0.58, s * 0.36, 4);
      c.fillStyle = '#e63228'; c.fill();
      D().rr(c, cx - s * 0.42, cy - s * 0.18, s * 0.84, s * 0.36, 4);
      c.strokeStyle = '#fff0c8'; c.lineWidth = 1.2; c.stroke(); c.restore();
      return;
    }
    if (key === 'beds') {
      c.save();
      D().rr(c, cx - s * 0.42, cy - s * 0.36, s * 0.38, s * 0.72, 3);
      c.fillStyle = 'rgba(255,112,98,0.28)'; c.fill(); c.strokeStyle = '#ff7062'; c.lineWidth = 1.6; c.stroke();
      D().rr(c, cx + s * 0.04, cy - s * 0.36, s * 0.38, s * 0.72, 3);
      c.fillStyle = 'rgba(101,231,153,0.28)'; c.fill(); c.strokeStyle = '#65e799'; c.lineWidth = 1.6; c.stroke();
      c.restore();
      return;
    }
    if (key === 'dark') {
      c.save(); c.fillStyle = '#0a0e1e'; c.beginPath(); c.arc(cx, cy, s * 0.42, 0, Math.PI * 2); c.fill();
      const g = c.createRadialGradient(cx, cy, 1, cx, cy, s * 0.34);
      g.addColorStop(0, '#fff2b0'); g.addColorStop(1, 'rgba(255,213,122,0)');
      c.fillStyle = g; c.beginPath(); c.arc(cx, cy, s * 0.34, 0, Math.PI * 2); c.fill();
      c.strokeStyle = '#ffd57a'; c.lineWidth = 1.2; c.beginPath(); c.arc(cx, cy, s * 0.42, 0, Math.PI * 2); c.stroke(); c.restore();
      return;
    }
    if (key === 'oxygen') {
      c.save(); D().rr(c, cx - s * 0.42, cy - s * 0.16, s * 0.84, s * 0.32, 4);
      c.fillStyle = '#141a32'; c.fill();
      D().rr(c, cx - s * 0.42, cy - s * 0.16, s * 0.52, s * 0.32, 4);
      c.fillStyle = '#67ddff'; c.fill();
      D().rr(c, cx - s * 0.42, cy - s * 0.16, s * 0.84, s * 0.32, 4);
      c.strokeStyle = '#fff0c8'; c.lineWidth = 1.2; c.stroke(); c.restore();
      return;
    }
    if (key === 'signal') {
      c.save(); D().rr(c, cx - s * 0.4, cy - s * 0.4, s * 0.8, s * 0.8, 5);
      c.fillStyle = 'rgba(103,221,255,0.22)'; c.fill(); c.strokeStyle = '#67ddff'; c.lineWidth = 1.8; c.stroke();
      D().text(c, '?', cx, cy + 0.5, [Math.round(s * 0.52), 900], '#a8f0ff', 'center'); c.restore();
      return;
    }
    if (key === 'shutter' || key === 'door') {
      c.save(); D().rr(c, cx - s * 0.42, cy - s * 0.24, s * 0.84, s * 0.48, 4);
      c.fillStyle = '#141a32'; c.fill();
      D().rr(c, cx - s * 0.42, cy - s * 0.24, s * 0.58, s * 0.48, 4);
      c.fillStyle = key === 'shutter' ? '#ff7948' : '#ef9a3a'; c.fill();
      D().rr(c, cx - s * 0.42, cy - s * 0.24, s * 0.84, s * 0.48, 4);
      c.strokeStyle = '#fff0c8'; c.lineWidth = 1.2; c.stroke(); c.restore();
      return;
    }
    if (key === 'noise') {
      c.save(); c.strokeStyle = '#ffce6a'; c.lineWidth = 2;
      c.beginPath(); c.arc(cx - s * 0.06, cy, s * 0.22, -Math.PI * 0.6, Math.PI * 0.6); c.stroke();
      c.beginPath(); c.arc(cx - s * 0.06, cy, s * 0.36, -Math.PI * 0.45, Math.PI * 0.45); c.stroke();
      c.fillStyle = '#ffce6a'; c.beginPath(); c.arc(cx - s * 0.16, cy, s * 0.12, 0, Math.PI * 2); c.fill(); c.restore();
      return;
    }
    if (key === 'light') {
      c.save(); D().rr(c, cx - s * 0.22, cy - s * 0.42, s * 0.44, s * 0.84, 4);
      c.fillStyle = 'rgba(255,247,188,0.45)'; c.fill(); c.strokeStyle = '#fff7bc'; c.lineWidth = 1.6; c.stroke(); c.restore();
      return;
    }
    if (key === 'alert') {
      c.save(); c.strokeStyle = '#ffce6a'; c.lineWidth = 1.8;
      c.beginPath(); c.ellipse(cx, cy, s * 0.38, s * 0.22, 0, 0, Math.PI * 2); c.stroke();
      c.fillStyle = '#ff7264'; c.beginPath(); c.arc(cx, cy, s * 0.13, 0, Math.PI * 2); c.fill(); c.restore();
      return;
    }
    if (key === 'window') {
      c.save();
      const bw = s * 0.86, x0 = cx - bw / 2, cw = bw / 6;
      for (let i = 0; i < 6; i++) {
        c.fillStyle = i === 4 ? '#65e799' : '#263052';
        c.fillRect(x0 + i * cw + 0.5, cy - s * 0.16, cw - 1, s * 0.32);
      }
      c.strokeStyle = '#fff0c8'; c.lineWidth = 1.2; c.strokeRect(x0, cy - s * 0.16, bw, s * 0.32); c.restore();
      return;
    }
    if (key === 'water') {
      c.save(); D().rr(c, cx - s * 0.42, cy - s * 0.32, s * 0.84, s * 0.64, 4);
      c.fillStyle = 'rgba(71,155,255,0.55)'; c.fill(); c.strokeStyle = '#8ad0ff'; c.lineWidth = 1.5; c.stroke();
      c.beginPath(); c.moveTo(cx - s * 0.3, cy); c.quadraticCurveTo(cx - s * 0.15, cy - s * 0.14, cx, cy);
      c.quadraticCurveTo(cx + s * 0.15, cy + s * 0.14, cx + s * 0.3, cy); c.stroke(); c.restore();
      return;
    }
    if (key === 'bolt') {
      c.save(); D().rr(c, cx - s * 0.4, cy - s * 0.4, s * 0.8, s * 0.8, 4);
      c.fillStyle = 'rgba(255,210,70,0.2)'; c.fill(); c.strokeStyle = '#ffd54a'; c.lineWidth = 1.8; c.stroke();
      c.fillStyle = '#ffe566';
      c.beginPath(); c.moveTo(cx + s * 0.06, cy - s * 0.28); c.lineTo(cx - s * 0.14, cy + s * 0.02);
      c.lineTo(cx + s * 0.02, cy + s * 0.02); c.lineTo(cx - s * 0.06, cy + s * 0.28);
      c.lineTo(cx + s * 0.16, cy - s * 0.04); c.lineTo(cx, cy - s * 0.04); c.closePath(); c.fill(); c.restore();
      return;
    }
    if (key === 'wind') {
      c.save(); c.strokeStyle = '#7ec4ff'; c.lineWidth = 2; c.lineCap = 'round';
      c.beginPath(); c.moveTo(cx - s * 0.36, cy - s * 0.14); c.lineTo(cx + s * 0.32, cy - s * 0.14);
      c.moveTo(cx - s * 0.24, cy + s * 0.04); c.lineTo(cx + s * 0.38, cy + s * 0.04);
      c.moveTo(cx - s * 0.32, cy + s * 0.22); c.lineTo(cx + s * 0.18, cy + s * 0.22); c.stroke(); c.restore();
      return;
    }
    if (key === 'flying') {
      c.save(); c.fillStyle = '#ff6945'; c.beginPath(); c.arc(cx, cy, s * 0.36, 0, Math.PI * 2); c.fill();
      D().text(c, '!', cx, cy + 0.5, [Math.round(s * 0.54), 900], '#fff4da', 'center'); c.restore();
      return;
    }
    if (key === 'current') {
      c.save(); D().rr(c, cx - s * 0.42, cy - s * 0.26, s * 0.84, s * 0.52, 4);
      c.fillStyle = 'rgba(71,155,255,0.3)'; c.fill(); c.strokeStyle = '#7ec4ff'; c.lineWidth = 1.5; c.stroke();
      D().text(c, '→', cx, cy + 0.5, [Math.round(s * 0.52), 900], '#b8e4ff', 'center'); c.restore();
      return;
    }
    // ---- 3부 5장: 태풍 회전 · 문 버팀 ----
    if (key === 'typhoon') {
      const pic = im('storm_eye_2') || im('storm_eye_1');
      if (pic) { H.drawFit(c, pic, cx, cy, s, s); return; }
      c.save(); c.strokeStyle = '#be96ff'; c.lineWidth = 2;
      c.beginPath(); c.arc(cx, cy, s * 0.36, 0, Math.PI * 1.5); c.stroke();
      c.fillStyle = '#ff6a5a'; c.beginPath(); c.arc(cx, cy, s * 0.14, 0, Math.PI * 2); c.fill(); c.restore();
      return;
    }
    if (key === 'doorhold') {
      const pic = im('door_brace_3');
      if (pic) { H.drawFit(c, pic, cx, cy, s, s); return; }
      c.save(); D().rr(c, cx - s * 0.42, cy - s * 0.18, s * 0.84, s * 0.36, 4);
      c.fillStyle = '#141a32'; c.fill();
      D().rr(c, cx - s * 0.42, cy - s * 0.18, s * 0.58, s * 0.36, 4);
      c.fillStyle = '#ffaa5a'; c.fill();
      D().rr(c, cx - s * 0.42, cy - s * 0.18, s * 0.84, s * 0.36, 4);
      c.strokeStyle = '#fff0c8'; c.lineWidth = 1.2; c.stroke(); c.restore();
      return;
    }
    // ---- 4부 2·3장: 복제 물결 · 밀려오는 잔해 ----
    if (key === 'replica') {
      c.save(); D().rr(c, cx - s * 0.42, cy - s * 0.34, s * 0.84, s * 0.68, 4);
      c.fillStyle = 'rgba(120,128,145,0.72)'; c.fill();
      c.strokeStyle = '#d4dae6'; c.lineWidth = 1.5; c.stroke();
      c.beginPath(); c.moveTo(cx - s * 0.32, cy); c.quadraticCurveTo(cx - s * 0.16, cy - s * 0.14, cx, cy);
      c.quadraticCurveTo(cx + s * 0.16, cy + s * 0.14, cx + s * 0.32, cy); c.stroke(); c.restore();
      return;
    }
    if (key === 'wreck') {
      const pic = im('wreck_tile_1');
      if (pic) { H.drawFit(c, pic, cx, cy, s, s); return; }
      c.save(); D().rr(c, cx - s * 0.4, cy - s * 0.4, s * 0.8, s * 0.8, 4);
      c.fillStyle = '#5e564e'; c.fill(); c.strokeStyle = '#78c8ff'; c.lineWidth = 1.6; c.stroke(); c.restore();
      return;
    }
    if (key === 'octo') {
      const pic = im('tentacle51_tip');
      if (pic) { H.drawFit(c, pic, cx, cy, s, s); return; }
      c.save(); D().rr(c, cx - s * 0.42, cy - s * 0.26, s * 0.84, s * 0.52, 6);
      c.fillStyle = '#1d6b5e'; c.fill(); c.strokeStyle = '#8cffdc'; c.lineWidth = 1.6; c.stroke(); c.restore();
      return;
    }
    if (key === 'web') { // 5부 2장: 실에 묶인 블록
      drawIcon(c, 'energy', cx, cy, s * 0.92);
      const pic = im('web52_bound_a'); if (pic) H.drawFit(c, pic, cx, cy, s, s);
      return;
    }
    if (key === 'seed') { // 5부 3장: 씨앗이 앉은 블록 (판 위 씨앗 칸과 같은 그림)
      drawIcon(c, 'energy', cx, cy, s * 0.92);
      if (H.p5seedArt) H.p5seedArt.drawSeedCell(c, 'seed', cx, cy, s);
      return;
    }
    if (key === 'fake') { // 5부 4장: 가짜 에너지 블록 (판 위와 같은 표시)
      drawIcon(c, 'energy', cx, cy, s * 0.92);
      if (H.p5fakeArt) H.p5fakeArt.drawFake(c, cx, cy, s * 1.1, 0);
      return;
    }
    if (H.p5trumanArt && H.p5trumanArt.ICONS.includes(key)) { H.p5trumanArt.drawIcon(c, key, cx, cy, s); return; } // 5부 5장
    drawIcon(c, 'target', cx, cy, s);
  }

  // 화살표 (전 → 후 그림 줄용)
  function drawArrow(c, x1, x2, y) {
    c.save();
    c.strokeStyle = '#fff0c8'; c.fillStyle = '#fff0c8'; c.lineWidth = 2;
    c.beginPath(); c.moveTo(x1, y); c.lineTo(x2 - 5, y); c.stroke();
    c.beginPath(); c.moveTo(x2, y); c.lineTo(x2 - 6, y - 4); c.lineTo(x2 - 6, y + 4); c.closePath(); c.fill();
    c.restore();
  }

  // 수정 32 (1-1, 1-2): 판의 실제 목표 블록 아이콘 목록과 그리기
  const GOAL_BLOCK_SET = new Set(['material', 'parts', 'medical', 'energy', 'any']);
  function goalBlockIcons(stageOrPlay) {
    if (stageOrPlay == null) return null;
    const play = typeof stageOrPlay === 'number'
      ? (H.screen && H.screen.st && H.screen.st.id === +stageOrPlay ? { st: H.screen.st } : H.stages && H.stages[stageOrPlay] ? { st: H.stages[stageOrPlay] } : null)
      : stageOrPlay;
    if (!play || !play.st) return null;
    const lines = goalLines(play);
    const out = [];
    for (const g of lines) {
      if (g && GOAL_BLOCK_SET.has(g.icon) && !out.includes(g.icon)) out.push(g.icon);
    }
    return out.length ? out : null;
  }

  function drawGoalIcon(c, goalIcons, fallback, cx, cy, size) {
    const di = (H.ruleUI && H.ruleUI.drawIcon) || drawIcon;
    if (!goalIcons || !goalIcons.length) {
      di(c, fallback, cx, cy, size);
      return;
    }
    if (goalIcons.length === 1) {
      di(c, goalIcons[0], cx, cy, size);
      return;
    }
    // 정함: 목표 블록이 둘이면 size×0.7 크기로 좌우 ±size×0.36에 나란히 두고 가운데 작은 "+" 표시
    const sub = size * 0.7;
    const dx = size * 0.36;
    di(c, goalIcons[0], cx - dx, cy, sub);
    di(c, goalIcons[1], cx + dx, cy, sub);
    c.save();
    c.font = '900 11px ' + H.ui.font;
    c.fillStyle = '#fff4da';
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.fillText('+', cx, cy + 1);
    c.restore();
  }

  // 카드 상단 그림 줄 (전 → 후) — 미리보기 ①② 스타일 (수정 32: goalIcons 반영)
  const GOAL_MIDDLE_STRIPS = new Set(['oxygen', 'ceiling', 'window', 'wind', 'shutter']);
  function drawPicStrip(c, picKey, w, h, goalIcons = null) {
    const di = (H.ruleUI && H.ruleUI.drawIcon) || drawIcon;
    const cy = h * 0.44, f = H.ui.font;
    const cap = (txt, x, y, col = '#fff4da') => {
      c.save(); c.font = '700 10px ' + f; c.fillStyle = col; c.textAlign = 'center'; c.textBaseline = 'middle';
      String(txt).split('\n').forEach((ln, i) => c.fillText(ln, x, y + i * 12));
      c.restore();
    };
    if (picKey === 'lure') {
      di(c, 'any', 44, cy, 32); cap('보통 칸', 44, cy + 26);
      drawArrow(c, 68, 94, cy);
      di(c, 'lure', 124, cy, 38); cap('홀린 칸', 124, cy + 26);
      drawArrow(c, 152, 178, cy);
      cap('같은 블록\n3개로 맞추면\n"정신 차려!"', 230, cy - 8, '#ffe69a');
      return;
    }
    if (picKey === 'truelight') {
      di(c, 'energy', 36, cy, 30); cap('모으면', 72, cy);
      c.save(); D().rr(c, 98, cy - 6, 62, 12, 6); c.fillStyle = '#141830'; c.fill();
      D().rr(c, 98, cy - 6, 46, 12, 6); c.fillStyle = '#ffd25a'; c.fill();
      D().rr(c, 98, cy - 6, 62, 12, 6); c.strokeStyle = '#fff0c8'; c.lineWidth = 1.2; c.stroke(); c.restore();
      drawArrow(c, 168, 192, cy);
      c.save(); const g = c.createRadialGradient(228, cy, 2, 228, cy, 20);
      g.addColorStop(0, '#fff7c2'); g.addColorStop(1, 'rgba(255,210,80,0)');
      c.fillStyle = g; c.beginPath(); c.arc(228, cy, 20, 0, Math.PI * 2); c.fill(); c.restore();
      cap('빛이\n내려와요', 268, cy - 4, '#ffe69a');
      return;
    }
    if (picKey === 'egg') {
      di(c, 'egg', 46, cy, 34); cap('무인기 알', 46, cy + 26);
      drawArrow(c, 74, 102, cy);
      const e2 = H.assets.has('egg_2') ? H.img('egg_2') : null;
      if (e2) H.drawFit(c, e2, 130, cy, 34, 34);
      cap('옆 1번: 금감', 130, cy + 26);
      drawArrow(c, 158, 186, cy);
      const e3 = H.assets.has('egg_3') ? H.img('egg_3') : null;
      if (e3) H.drawFit(c, e3, 218, cy, 34, 34);
      cap('2번: "깼다!"', 218, cy + 26, '#ffe69a');
      return;
    }
    if (picKey === 'static' || picKey === 'contrail') {
      di(c, picKey, 52, cy, 36); cap(picKey === 'static' ? '잡음 칸' : '비행운 잡음', 52, cy + 26);
      drawArrow(c, 82, 114, cy);
      di(c, 'any', 142, cy, 30); cap('옆에서 맞춤', 142, cy + 26);
      drawArrow(c, 170, 202, cy);
      cap('"걷혔다!"\n블록이 드러남', 244, cy - 4, '#8effb6');
      return;
    }
    if (picKey === 'cable') {
      const sOff = H.assets.has('signal_straight_off') ? H.img('signal_straight_off') : null;
      const sOn = H.assets.has('signal_straight_on') ? H.img('signal_straight_on') : null;
      if (sOff) H.drawFit(c, sOff, 48, cy, 34, 34);
      di(c, 'energy', 48, cy, 20);
      cap('꺼진 전선', 48, cy + 26);
      drawArrow(c, 78, 110, cy);
      if (sOn) H.drawFit(c, sOn, 140, cy, 34, 34);
      cap('위에서 맞춤', 140, cy + 26);
      drawArrow(c, 170, 202, cy);
      cap('끝까지 켜면\n잡음 모두 걷힘', 246, cy - 4, '#ffe69a');
      return;
    }
    if (picKey === 'aim') {
      di(c, 'aim', 52, cy, 36);
      cap('붉은 조준 원', 52, cy + 26);
      drawArrow(c, 82, 114, cy);
      di(c, 'any', 144, cy, 32); cap('원 안에서 맞춤', 144, cy + 26);
      drawArrow(c, 174, 206, cy);
      cap('피함!\n자재면 막음', 248, cy - 4, '#ffe69a');
      return;
    }
    if (picKey === 'wall' || picKey === 'barrier') {
      di(c, picKey === 'barrier' ? 'barrier' : 'aim', 52, cy, 36);
      cap(picKey === 'barrier' ? '방벽 칸' : '붉은 조준 원', 52, cy + 26);
      drawArrow(c, 82, 114, cy);
      di(c, 'material', 144, cy, 32); cap('원 안에서 맞춤', 144, cy + 26);
      drawArrow(c, 174, 206, cy);
      cap(picKey === 'barrier' ? '포격 1번 막음' : '피함 / 막음!', 248, cy, '#ffe69a');
      return;
    }
    if (picKey === 'replica') {
      di(c, 'replica', 46, cy, 34); cap('회색 물결', 46, cy + 25);
      drawArrow(c, 74, 102, cy);
      drawGoalIcon(c, goalIcons, 'energy', 134, cy, 32); cap('막대 참', 134, cy + 25);
      drawArrow(c, 164, 192, cy);
      cap('한 줄 내려감', 240, cy, '#ffe69a');
      return;
    }
    if (picKey === 'wreck') {
      di(c, 'wreck', 46, cy, 34); cap('공장 조각', 46, cy + 25);
      drawArrow(c, 74, 102, cy);
      di(c, 'any', 134, cy, 32); cap('옆에서 맞춤', 134, cy + 25);
      drawArrow(c, 164, 192, cy);
      cap('부서짐!', 240, cy, '#ffe69a');
      return;
    }
    if (picKey === 'octo') {
      di(c, 'octo', 46, cy, 36); cap('문어 다리', 46, cy + 25);
      drawArrow(c, 74, 102, cy);
      di(c, 'material', 134, cy, 32); cap('위에서 맞춤', 134, cy + 25);
      drawArrow(c, 164, 192, cy);
      cap('다리 풀림!', 240, cy, '#8cffdc');
      return;
    }
    if (H.p5trumanArt && H.p5trumanArt.ICONS.includes(picKey)) { H.p5trumanArt.drawStrip(c, picKey, cy, { di, cap, drawArrow }); return; } // 5부 5장
    if (picKey === 'fake') { // 5부 4장
      di(c, 'fake', 46, cy, 36); cap('가짜 블록', 46, cy + 27);
      drawArrow(c, 74, 98, cy);
      for (let i = 0; i < 3; i++) di(c, 'energy', 114 + i * 23, cy, 22);
      cap('옆에서 맞춤', 137, cy + 25);
      drawArrow(c, 176, 200, cy);
      cap('들통!', 240, cy, '#7dffa0');
      return;
    }
    if (picKey === 'web' || picKey === 'seed') { // 5부 2·3장
      const web = picKey === 'web';
      di(c, picKey, 46, cy, 36); cap(web ? '거미줄' : '씨앗', 46, cy + 25);
      drawArrow(c, 74, 102, cy);
      di(c, web ? 'parts' : 'medical', 134, cy, 32); cap('옆에서 맞춤', 134, cy + 25);
      drawArrow(c, 164, 192, cy);
      cap(web ? '실이 풀림!' : '날아감!', 240, cy, '#ffe69a');
      return;
    }
    if (picKey === 'rain') {
      di(c, 'rain', 50, cy, 36); cap('빗물 칸', 50, cy + 26);
      drawArrow(c, 80, 112, cy);
      di(c, 'material', 142, cy, 32); cap('옆 맞춤 · 자재', 142, cy + 26);
      drawArrow(c, 172, 204, cy);
      cap('물 닦임 +\n새는 곳 막힘', 246, cy - 4, '#8effb6');
      return;
    }
    if (picKey === 'shield') {
      di(c, 'shield', 54, cy, 36); cap('금빛 방패', 54, cy + 26);
      drawArrow(c, 84, 116, cy);
      di(c, 'any', 146, cy, 32); cap('바로 아래 맞춤', 146, cy + 26);
      drawArrow(c, 176, 208, cy);
      cap('더 빨리 내려옴', 248, cy, '#ffe69a');
      return;
    }
    if (picKey === 'rescue' || picKey === 'lamp') {
      if (picKey === 'lamp') di(c, 'energy', 52, cy, 32);
      else drawGoalIcon(c, goalIcons, 'medical', 52, cy, 32);
      cap('목표 블록', 52, cy + 26);
      drawArrow(c, 82, 114, cy);
      c.save(); D().rr(c, 122, cy - 6, 56, 12, 6); c.fillStyle = '#141830'; c.fill();
      D().rr(c, 122, cy - 6, 44, 12, 6); c.fillStyle = '#ffd25a'; c.fill();
      D().rr(c, 122, cy - 6, 56, 12, 6); c.strokeStyle = '#fff0c8'; c.lineWidth = 1.2; c.stroke(); c.restore();
      cap(picKey === 'lamp' ? '등 켜짐' : '막대 참', 150, cy + 26);
      drawArrow(c, 186, 212, cy);
      cap(picKey === 'lamp' ? '5개 모두 켜기' : '안전하게 이동!', 252, cy, '#ffe69a');
      return;
    }
    // ---- 수정 29: 프롤로그 · 2부 그림 줄 27종 (모두 임시) ----
    const STRIP29 = {
      lock:    ['lock',    '잠금',            'any',      '옆에서 맞춤',     '하나 풀림'],
      arm:     ['arm',     '로봇 팔',         'any',      '맞추면 공격',     '힘이 줄어요'],
      tilt:    ['tilt',    '기울어짐',        'any',      '반대쪽 맞춤',     '똑바로!'],
      life:    ['life',    '생명',            'medical',  '맞추면',          '생명 회복'],
      drill:   ['drill',   '드릴',            'parts',    '톱니·번개 모음',  '구명정 출발'],
      flash:   ['flash',   '깜빡임',          'any',      '그때 맞춤',       '공격 막음'],
      debris:  ['debris',  '잔해 칸',         'any',      '옆에서 맞춤',     '부서짐!'],
      aimbox:  ['aimbox',  '조준 2',          'any',      '안에서 맞춤',     '피했다!'],
      fire:    ['fire',    '불',              'any',      '옆에서 맞춤',     '꺼짐!'],
      slide:   ['slide',   '곧 떨어짐',       'debris',   '옆에서 치움',     '길 확보'],
      ceiling: ['ceiling', '천장 ▼',          'material', '하나에 +1',       '천장을 받침'],
      beds:    ['beds',    '왼쪽3/오른쪽4',   'life',     '그쪽 막대 참',    '둘 다 가득!'],
      dark:    ['dark',    '손전등 빛',       'any',      '맞춘 곳으로',     '빛이 따라감'],
      oxygen:  ['oxygen',  '가만있으면 줄어', 'medical',  '계속 보내요',     '숨이 돌아와요'],
      signal:  ['signal',  '숨은 신호',       'oxygen',   '가까울수록 ↑',    '찾았다!'],
      shutter: ['shutter', '셔터',            'target',   '차례마다 −1',     '그 전에\n다 모아요'],
      noise:   ['noise',   '3개: 조용',       'special',  '5개: 삐걱!',      '작게 맞춰요'],
      light:   ['light',   '못 움직임',       'any',      '빛 밖에서',       '안 들킴'],
      alert:   ['alert',   '들킬 위험',       'light',    '빛 속 터짐 +8',   '가득 차면\n들킴'],
      window:  ['window',  '신호 창',         'energy',   '초록 칸 지금!',   '×3'],
      water:   ['water',   '물이 참',         'any',      '물 바로 위 맞춤', '물 한 줄 빠짐'],
      bolt:    ['bolt',    '벼락 2',          'any',      '안에서 맞춤',     '피했다!'],
      wind:    ['wind',    '바람',            'energy',   '하나에 +1',       '앞으로 달려요'],
      flying:  ['flying',  '잔해가 와요',     'any',      '옆에서 치움',     '길 확보'],
      current: ['current', '밀리는 줄',       'current',  '오른쪽 한 칸',    '미리 맞춰요'],
      guard:   ['guard',   '방벽',            'material', '하나에 +1',       '조준 맞으면\n−30'],
      door:    ['door',    '쾅! +15',         'any',      '하나에 −1',       '100 전에\n버텨요'],
      roof87:  ['roof87',  '못 맞추면 −{roofLoss}',   'energy',   '한 번에 5개',     '+5 올라감'],
      // 3부 5장
      typhoon: ['typhoon', '태풍의 눈',       'typhoon',  '다음에 돌아요',   '한 칸씩\n밀려요'],
      doorhold:['doorhold','바람 −10',        'material', '하나에 +1',       '0 전에\n막아요'],
    };
    if (STRIP29[picKey]) {
      const [lIcon, lCap, mIcon, mCap, rCap] = STRIP29[picKey];
      di(c, lIcon, 46, cy, 34); cap(formatHelpText(lCap, 87), 46, cy + 25); // {값}은 87판만 (수정 47)
      drawArrow(c, 74, 102, cy);
      if (GOAL_MIDDLE_STRIPS.has(picKey)) drawGoalIcon(c, goalIcons, mIcon, 134, cy, 32);
      else di(c, mIcon, 134, cy, 32);
      cap(mCap, 134, cy + 25);
      drawArrow(c, 164, 192, cy);
      cap(rCap, 240, rCap.includes('\n') ? cy - 5 : cy, '#ffe69a');
      return;
    }
    // 기본: match (목표가 단일 블록이면 그 블록 3개, 둘 이상이거나 any/null이면 에너지 3개)
    const matchIcon = (goalIcons && goalIcons.length === 1 && goalIcons[0] !== 'any') ? goalIcons[0] : 'energy';
    di(c, matchIcon, 42, cy, 28);
    di(c, matchIcon, 72, cy, 28);
    di(c, matchIcon, 102, cy, 28);
    cap('3개 이상 맞춤', 72, cy + 26);
    drawArrow(c, 128, 158, cy);
    di(c, 'special', 188, cy, 32);
    cap('4·5개: 특수 블록', 228, cy + 26, '#ffe69a');
  }

  // 작은 게이지 미리보기 (실패와 이어지는 장치용)
  function drawMiniGauge(c, gaugeKey, w, h) {
    const cy = h / 2, f = H.ui.font;
    c.save();
    c.font = '800 11px ' + f; c.fillStyle = '#fff4da'; c.textBaseline = 'middle';
    if (gaugeKey === 'march') {
      c.textAlign = 'right'; c.fillText('숲까지', w * 0.38, cy);
      for (let i = 0; i < 3; i++) {
        const x = w * 0.44 + i * 32;
        D().rr(c, x, cy - 6, 26, 12, 6);
        c.fillStyle = i === 0 ? '#c344f5' : '#1b1f38'; c.fill();
        c.strokeStyle = '#fff0c8'; c.lineWidth = 1.2; c.stroke();
      }
    } else if (gaugeKey === 'beds') {
      c.textAlign = 'right'; c.fillText('왼쪽', w * 0.2, cy);
      D().rr(c, w * 0.23, cy - 5, 58, 10, 5); c.fillStyle = '#121529'; c.fill();
      D().rr(c, w * 0.23, cy - 5, 38, 10, 5); c.fillStyle = '#ff7264'; c.fill();
      D().rr(c, w * 0.23, cy - 5, 58, 10, 5); c.strokeStyle = '#fff0c8'; c.lineWidth = 1.1; c.stroke();
      c.fillText('오른쪽', w * 0.68, cy);
      D().rr(c, w * 0.71, cy - 5, 58, 10, 5); c.fillStyle = '#121529'; c.fill();
      D().rr(c, w * 0.71, cy - 5, 44, 10, 5); c.fillStyle = '#71e39e'; c.fill();
      D().rr(c, w * 0.71, cy - 5, 58, 10, 5); c.strokeStyle = '#fff0c8'; c.lineWidth = 1.1; c.stroke();
    } else if (gaugeKey === 'octo') {
      const lim = (H.ruleConst && H.ruleConst.LEG_FAIL) || 5;
      c.textAlign = 'right'; c.fillText('문어 다리', w * 0.44, cy);
      for (let i = 0; i < lim; i++) {
        const x = w * 0.49 + i * 19;
        D().rr(c, x, cy - 6, 14, 12, 3);
        c.fillStyle = i < 2 ? '#3cc8a0' : '#1b1f38'; c.fill();
        c.strokeStyle = i < 2 ? '#b8fff0' : '#fff0c8'; c.lineWidth = 1.1; c.stroke();
      }
    } else {
      const cfg = {
        wall: ['방벽', '#76d584', 0.65],
        rain: ['물웅덩이 6/15', '#58b4ff', 0.4],
        roof: ['지붕', '#76d584', 0.75],
        static: ['잡음 8/20', '#5ee887', 0.4],
        contrail: ['잡음 8/20', '#b28cff', 0.4],
        ceiling: ['천장 ▼', '#e63228', 0.65],
        shutter: ['셔터', '#ff7948', 0.6],
        signal: ['신호 세기', '#67ddff', 0.7],
        noise: ['삐걱 소리', '#f0a840', 0.55],
        alert: ['들킬 위험', '#f0a840', 0.55],
        wind: ['바람 벽', '#5aa8ff', 0.65],
        guard: ['방벽', '#76d584', 0.7],
        door: ['문 휨', '#ef9a3a', 0.45],
        life: ['생명', '#76d584', 0.7],
        line: ['방어선', '#ffd070', 0.7],
        doorhold: ['문 버팀', '#ffaa5a', 0.65],
        replica: ['놓아 주기', '#ffd25a', 0.65],
      }[gaugeKey] || ['게이지', '#ffd070', 0.5];
      c.textAlign = 'right'; c.fillText(cfg[0], w * 0.46, cy);
      const bx = w * 0.50, bw = 96;
      D().rr(c, bx, cy - 5, bw, 10, 5); c.fillStyle = '#121529'; c.fill();
      D().rr(c, bx, cy - 5, bw * cfg[2], 10, 5); c.fillStyle = cfg[1]; c.fill();
      D().rr(c, bx, cy - 5, bw, 10, 5); c.strokeStyle = '#fff0c8'; c.lineWidth = 1.2; c.stroke();
    }
    c.restore();
  }

  function replicaIconsFor(stageId) {
    const st = stageId != null && H.stages && H.stages[stageId];
    const rep = st && st.S && st.S.replica;
    if (rep && rep.releaseBlock) return [rep.releaseBlock];
    if (rep && rep.lantern) return ['any'];
    return goalBlockIcons(stageId);
  }

  // 공통 규칙 카드 내용 그리기 (화면 ①, ② 공용)
  function renderCardBody(parent, ruleKey, x, y, w, goalIcons = null, stageId = null, maxY = 0) {
    // 수정 49: 큰 글씨부터 그려 보고, 버튼에 닿으면 한 단계씩 줄임
    if (maxY) {
      const box = H.ui.el('div', 'abs', { left: 0, top: 0, width: '360px', height: '640px', pointerEvents: 'none' }, parent);
      let end = 0;
      for (const size of [16, 15, 14, 13]) {
        box.innerHTML = '';
        end = renderCardBody.at(box, ruleKey, x, y, w, goalIcons, stageId, size);
        if (end <= maxY) break;
      }
      return end;
    }
    return renderCardBody.at(parent, ruleKey, x, y, w, goalIcons, stageId, 14);
  }
  renderCardBody.at = function (parent, ruleKey, x, y, w, goalIcons, stageId, size) {
    const ui = H.ui, RU = H.text.ruleUi, f = ui.font;
    const rule = H.text.rules[ruleKey] || H.text.rules.match;
    let curY = y;

    // 1) 상단 그림 줄
    const picK = 1.12, picH = 76; // 그림 줄과 그 아래 글씨도 1.12배
    const picGoals = rule.pic === 'replica' && stageId != null ? replicaIconsFor(stageId) : goalIcons;
    ui.partCanvas(parent, x, curY, w, picH, 14).paint((ctx) => { ctx.save(); ctx.scale(picK, picK); drawPicStrip(ctx, rule.pic, w / picK, picH / picK, picGoals); ctx.restore(); });
    curY += picH + 6;

    // 2) 세 줄 (하늘색 · 초록 · 주황 이름표 + 본문 11.5px 이상)
    const rows = [
      [RU.tagWhat, '#58b8ff', '#0c2138', formatHelpText(rule.what, stageId)],
      [RU.tagHow, '#5ee087', '#0e2a1a', formatHelpText(rule.how, stageId)],
      [RU.tagWhy, '#ff9c54', '#331a08', formatHelpText(rule.why, stageId)],
    ];
    const lh = Math.round(size * 1.4), tagW = 88, gap = 8, textW = w - tagW - gap;
    for (const [tag, bg, fg, body] of rows) {
      ui.el('div', 'abs', {
        left: x + 'px', top: curY + 1 + 'px', width: tagW + 'px', height: '24px',
        borderRadius: '12px', background: bg, color: fg,
        font: '900 13px ' + f, lineHeight: '24px', textAlign: 'center',
      }, parent, tag);
      const el = ui.el('div', 'abs', {
        left: (x + tagW + gap) + 'px', top: curY + 'px', width: textW + 'px',
        font: '700 ' + size + 'px ' + f, lineHeight: lh + 'px', color: K().cream, wordBreak: 'keep-all', textAlign: 'left',
      }, parent, body);
      const h = Math.max(26, (el && el.offsetHeight) || 34);
      curY += h + 10;
    }

    // 3) 게이지가 있는 장치면 작은 게이지 표시
    if (rule.gauge) {
      const gh = 22;
      ui.partCanvas(parent, x, curY, w, gh, 4).paint((ctx) => drawMiniGauge(ctx, rule.gauge, w, gh));
      curY += gh + 6;
    }
    return curY;
  };

  // 화면 ①: 처음 나올 때 자동 카드 (unseen 장치만 차례로 보여 줌)
  function showAuto(stageId) {
    const first = H.text.firstSeenDevices ? H.text.firstSeenDevices(stageId) : [];
    if (!first.length) return Promise.resolve();
    const seen = loadSeen();
    const queue = first.filter((k) => !seen[k]);
    if (!queue.length) return Promise.resolve();

    return new Promise((done) => {
      let idx = 0;
      const openOne = () => {
        if (idx >= queue.length) {
          saveSeen(seen);
          done();
          return;
        }
        const key = queue[idx], rule = H.text.rules[key] || H.text.rules.match;
        const RU = H.text.ruleUi;
        const x = 12, y = 92, w = 336, h = 468;
        const L = H.ui.win(46, {
          x, y, w, h,
          ribbon: RU.newPrefix + rule.name,
          buttons: [{
            label: RU.btnOk, kind: 'primary', y: y + h - 64, h: 48, w: 200,
            fn: () => {
              seen[key] = 1;
              saveSeen(seen);
              L.close();
              H.sfx.play('button');
              idx++;
              openOne();
            },
          }],
        });
        renderCardBody(L.box, key, x + 16, y + 26, w - 32, goalBlockIcons(stageId), stageId, y + h - (queue.length > 1 ? 84 : 68));
        // 여러 장이면 아래 점 표시
        if (queue.length > 1) {
          const dotsY = y + h - 80;
          const totalW = queue.length * 14;
          for (let i = 0; i < queue.length; i++) {
            H.ui.el('div', 'abs', {
              left: (180 - totalW / 2 + i * 14) + 'px', top: dotsY + 'px',
              width: '8px', height: '8px', borderRadius: '4px',
              background: i === idx ? '#ffd070' : 'rgba(255,240,200,0.3)',
            }, L.box);
          }
        }
      };
      openOne();
    });
  }

  // 화면 ②: "?" 버튼 / "규칙 보기" 창 (장치별 탭)
  function showModal(stageId, onClose) {
    const keys = H.text.stageDevices ? H.text.stageDevices(stageId) : ['match'];
    const RU = H.text.ruleUi, f = H.ui.font;
    let active = 0;
    const x = 12, y = 84, w = 336, h = 480;
    const L = H.ui.win(48, {
      x, y, w, h,
      ribbon: RU.modalTitle,
      buttons: [{
        label: RU.btnContinue, kind: 'primary', y: y + h - 64, h: 48, w: 200,
        fn: () => { L.close(); H.sfx.play('button'); if (onClose) onClose(); },
      }],
    });
    const bodyWrap = H.ui.el('div', 'abs', { left: 0, top: 0, width: '360px', height: '640px', pointerEvents: 'none' }, L.box);

    const drawTabsAndBody = () => {
      bodyWrap.innerHTML = '';
      let contentY = y + 28;
      if (keys.length > 1) {
        const gap = keys.length >= 4 ? 4 : 6;
        const tw = Math.floor((w - 32 - (keys.length - 1) * gap) / keys.length);
        const fs = keys.length >= 4 ? 11.5 : keys.length === 3 ? 13 : 14.5;
        keys.forEach((k, i) => {
          const r = H.text.rules[k] || H.text.rules.match;
          const on = i === active;
          const btn = H.ui.el('button', 'abs', {
            left: (x + 16 + i * (tw + gap)) + 'px', top: (y + 23) + 'px',
            width: tw + 'px', height: '38px', borderRadius: '14px',
            background: on ? '#e2a332' : '#1b2242',
            border: '1.5px solid ' + (on ? '#ffe59a' : '#7b6336'),
            color: on ? '#1d1406' : '#fff4da',
            font: '900 ' + fs + 'px ' + f, lineHeight: '1.15', padding: '0 2px',
            display: 'flex', alignItems: 'center', justifyContent: 'center', textAlign: 'center',
            wordBreak: 'keep-all', cursor: 'pointer', pointerEvents: 'auto',
          }, bodyWrap, r.name);
          btn.onclick = (e) => { e.stopPropagation(); active = i; H.sfx.play('tap'); drawTabsAndBody(); };
        });
        contentY = y + 70;
      }
      renderCardBody(bodyWrap, keys[active], x + 16, contentY, w - 32, goalBlockIcons(stageId), stageId, y + h - 68);
    };
    drawTabsAndBody();
    return L;
  }

  // 3-4. 판 목표 자동 줄 생성 (실제 stage.S / mode.total 숫자 사용, 수정 29: stageHelp.goal 지원)
  const BLOCK_NAME = { material: '자재', parts: '부품', medical: '의료', energy: '에너지' };
  const KNOWN_ICONS = new Set([
    'material', 'parts', 'medical', 'energy', 'any', 'special', 'target',
    'aim', 'barrier', 'shield', 'lure', 'rain', 'egg', 'static', 'contrail', 'cable',
    'lock', 'arm', 'tilt', 'life', 'drill', 'flash', 'debris', 'aimbox', 'fire', 'slide',
    'ceiling', 'beds', 'dark', 'oxygen', 'signal', 'shutter', 'noise', 'light', 'alert',
    'window', 'water', 'bolt', 'wind', 'flying', 'current', 'guard', 'door', 'roof87',
    'typhoon', 'doorhold', 'replica', 'wreck', 'octo', 'web', 'seed', 'fake',
    'truman_copy', 'truman_alt', 'truman_help', 'core_aim', 'lamp_aim',
  ]);
  const KNOWN_PICS = new Set([
    'match', 'aim', 'barrier', 'wall', 'shield', 'rescue', 'lamp', 'lure', 'truelight',
    'rain', 'egg', 'static', 'contrail', 'cable',
    'lock', 'arm', 'tilt', 'life', 'drill', 'flash', 'debris', 'aimbox', 'fire', 'slide',
    'ceiling', 'beds', 'dark', 'oxygen', 'signal', 'shutter', 'noise', 'light', 'alert',
    'window', 'water', 'bolt', 'wind', 'flying', 'current', 'guard', 'door', 'roof87',
    'typhoon', 'doorhold', 'replica', 'wreck', 'octo', 'web', 'seed', 'fake',
    'truman_copy', 'truman_alt', 'truman_help', 'core_aim', 'lamp_aim',
  ]);
  function goalLines(play) {
    const st = play.st, S = st.S || {};
    const help = H.text.stageHelp && H.text.stageHelp[st.id];
    const mode = play.mode;
    const totalN = (mode && typeof mode.total === 'number' && mode.total > 0) ? mode.total : (S.need || 0);
    if (help && help.goal) {
      const icon = (H.text.stageDevices && H.text.stageDevices(st.id)[0]) || st.block || 'target';
      return [{ icon, text: help.goal.replace(/\{n\}/g, String(totalN)) }];
    }
    const out = [];
    if (S.cable) out.push({ icon: 'cable', text: '전선 1개 끝까지 켜기' }); // 임시
    if (S.survive) {
      out.push({ icon: 'target', text: `이동 ${S.moves}번 버티기` }); // 임시
      return out;
    }
    if (S.shield) {
      out.push({ icon: 'shield', text: `방패 ${S.shield}줄 끝까지 내리기` }); // 임시
      return out;
    }
    if (S.matAny) {
      out.push({ icon: 'material', text: `자재 블록 ${S.matAny.material}개 모으기` });
      out.push({ icon: 'any', text: `아무 블록 ${S.matAny.any}개 맞추기` });
    } else if (S.partsAny) {
      out.push({ icon: 'parts', text: `부품 블록 ${S.partsAny.parts}개 모으기` });
      out.push({ icon: 'any', text: `아무 블록 ${S.partsAny.any}개 맞추기` });
    } else if (S.medAny) {
      out.push({ icon: 'medical', text: `의료 블록 ${S.medAny.medical}개 모으기` });
      out.push({ icon: 'any', text: `아무 블록 ${S.medAny.any}개 맞추기` });
    } else if (S.energyAny) {
      out.push({ icon: 'energy', text: `에너지 블록 ${S.energyAny.energy}개 모으기` });
      out.push({ icon: 'any', text: `아무 블록 ${S.energyAny.any}개 맞추기` });
    } else if (S.pair) {
      for (const k of Object.keys(S.pair)) {
        out.push({ icon: k, text: `${BLOCK_NAME[k] || k} 블록 ${S.pair[k]}개 모으기` });
      }
    } else if (S.any || st.kind === 'rest') {
      out.push({ icon: 'any', text: `아무 블록 ${totalN}개 맞추기` });
    } else {
      const blk = st.block || (mode && mode.block) || 'material';
      // 구하기 판의 mode.total은 사람 수라서, 모을 블록 수는 사람 수 × 한 사람당 개수 (수정 44)
      const blockN = st.kind === 'rescue' && S.per ? Math.round(totalN * S.per) : totalN;
      out.push({ icon: blk, text: `${BLOCK_NAME[blk] || blk} 블록 ${blockN}개 모으기` });
    }
    if (S.people && out.length) {
      out[0].text += ` (${S.people}명 데려오기)`; // 임시
    }
    return out;
  }

  // 수정 33 (1-2): 카드 글의 {drain}, {water}, {rise}, {push}, {n} 등을 stages.js 설정에서 읽어 치환
  function formatHelpText(str, stageId) {
    if (!str || str.indexOf('{') < 0) return str;
    const st = stageId != null && (H.screen && H.screen.st && H.screen.st.id === +stageId ? H.screen.st : H.stages && H.stages[stageId]); // 수정 47: 도움으로 바뀐 값도 카드에
    const S = (st && st.S) || {};
    const vals = {
      drain: S.drain,
      water: S.water,
      roofLoss: S.roofLoss,
      wind: S.wind,
      fall: S.fall,
      current: S.current,
      gap: S.typhoon && S.typhoon.gap,
      rise: S.replica && S.replica.rise,
      lanternDrop: (S.replica && S.replica.lanternDrop) || 1,
      push: S.wreck && S.wreck.push,
      n: S.wreck ? S.wreck.n : S.need,
      reduceAt: S.wreck && S.wreck.reduceAt,
      slowAt: S.wreck && S.wreck.slowAt,
      legEvery: S.leg && S.leg.every,
      webEvery: S.web && S.web.every,
      webLen: S.web && S.web.len,
      seedEvery: S.seed && S.seed.every,
      seedN: S.seed && S.seed.n,
      fakeEvery: S.fake && S.fake.every,
      fakeN: S.fake && S.fake.n,
      aimEvery: S.aim && S.aim.every,
      legFail: (H.ruleConst && H.ruleConst.LEG_FAIL) || 5,
    };
    return str.replace(/\{(\w+)\}/g, (m, k) => (vals[k] != null ? String(vals[k]) : m));
  }

  H.ruleUI = { drawIcon, drawGoalIcon, drawPicStrip, goalBlockIcons, replicaIconsFor, formatHelpText, showAuto, showModal, goalLines, loadSeen, saveSeen, KNOWN_ICONS, KNOWN_PICS };
})();
