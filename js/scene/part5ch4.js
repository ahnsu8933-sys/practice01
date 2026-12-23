// 5부 4장 컷신·끝 장면 (8-1 ~ 8-6). [리마스터초안]·임시 표시는 js/part5ch4-text.js. 화면 틀은 js/scene/part5ch2.js의 P5SiteScreen.
(function () {
  const H = window.HG, D = H.ui.draw, TX = H.text.p5ch4, T = TX.cut;
  const { clamp, mix, panel } = H.p3ch1Art;
  const { bgAt } = H.p5site;
  const { P5SiteScreen, drawWide, glow, movePiece } = H.p5siteCut;
  const { fig, drawSpeakers, drawLamp, drawRoute, curve, ROUTE, LAMP, MOON, DIM } = H.p5fakeArt;
  const LIFT = 82, ROOF = 162;
  const site = (key, people) => (c, s, k) => { bgAt(c, key, LIFT); if (people) people(c, s, k); };
  const wide = (key, extra) => (c, s, k) => drawWide(c, key, k, (g, at) => extra && extra(g, at, s, k));
  const dim = (c, col) => { c.fillStyle = col; c.fillRect(0, -160, 360, 960); }; // 장면이 내려가도 위까지 덮음 (수정 42)
  const last = (art) => (c, s) => art(c, s, 1);
  // 퍼지는 고리 한 겹
  function ring(c, p, k, r0, r1, color, w = 2) {
    c.save(); c.globalAlpha *= Math.sin(Math.min(1, k) * Math.PI); c.lineWidth = w; c.strokeStyle = color;
    c.beginPath(); c.arc(p.x, p.y, mix(r0, r1, k), 0, Math.PI * 2); c.stroke(); c.restore();
  }

  // 8-1
  const morning = site('p4c2_park_morning', (c) => { fig(c, 'sol42_lookup_hope', 236, 230, 62); fig(c, 'neoul51_measure', 300, 230, 58); });
  // 8-2. 보라 물결이 1.2초마다 한 겹씩
  const rise = wide('news_moon_rise', (c, at, s) => {
    const p = at(0.485, 0.262);
    for (let i = 0; i < 3; i++) { const q = s.totalT / 1.2 - i; if (q > 0) ring(c, p, (q % 3) / 3, 8, 125, '#C79BFF'); }
  });
  const hearWrong = site('p5c4_station_built', (c) => { fig(c, 'sol54_hear_wrong', 252, 226, 50); dim(c, DIM[172]); });
  const callHelp = (c, s) => {
    if (s.t >= 2.5) return;
    c.save(); c.globalAlpha *= clamp((2.5 - s.t) / 0.25);
    c.font = '700 11px ' + H.ui.font; const w = c.measureText(TX.callHelp).width + 22;
    D.rr(c, 180 - w / 2, 520, w, 24, 6); c.fillStyle = '#fff4da'; c.fill(); c.lineWidth = 1.4; c.strokeStyle = '#c9963a'; c.stroke();
    D.text(c, TX.callHelp, 180, 532.5, [11, 700], '#3a2416', 'center'); c.restore();
  };
  // 8-3
  const fallen = site('p5c4_station_built', (c) => {
    fig(c, 'moon54_satellite_fallen', 170, 232, 16); fig(c, 'sol54_wait_listen', 214, 227, 60, true); // 바닥의 위성 쪽(왼쪽)을 봄
    dim(c, DIM[174]);
  });
  // 8-4. 금빛 고리 하나가 탑에서 천천히
  const back = wide('news_moon_return', (c, at, s) => ring(c, at(0.195, 0.587), (s.totalT % 2.6) / 2.6, 5, 95, '#FFD25A', 2.6));
  // 8-5
  const LEFT = [[-14, 62], [40, 30], [96, 42], [150, 84]]; // 왼쪽 화면 밖 → 달무리
  const PLANES = [['plane_owl_side', 0], ['plane_ox_side', 0.24], ['plane_hawk_side', 0.48]];
  const attack = (c, s, k, draw, fly) => {
    bgAt(c, 'p5c4_station_built', LIFT);
    const M = MOON[176]; fig(c, M.key, M.x, M.foot, M.h);
    fig(c, 'chief_crossed', 196, 228, 66); fig(c, 'neoul42_tune_desk', 250, 227, 50); fig(c, 'sol54_call_point', 258, ROOF, 52);
    drawSpeakers(c, 2, false); dim(c, DIM[176]); drawLamp(c, true, s.totalT);
    drawRoute(c, ROUTE, 1, 12); drawRoute(c, LEFT, draw, 20);
    if (fly >= 0) for (const [key, late] of PLANES) {
      const q = (fly * 1.48 - late); if (q <= 0 || q >= 1) continue;
      const [x, y] = curve(LEFT, q), [x2, y2] = curve(LEFT, Math.min(1, q + 0.03));
      const im = H.img(key); if (!im) continue;
      c.save(); c.translate(x, y); c.rotate(Math.atan2(y2 - y, x2 - x)); c.scale(-1, 1); // 그림은 왼쪽을 봄
      const w = 16 * im.width / im.height; c.drawImage(H.scene.small(im, w), -w / 2, -8, w, 16); c.restore();
    }
  };
  const routeDone = (c, s, k) => attack(c, s, k, k, -1);
  const planes = (c, s, k) => attack(c, s, k, 1, k);
  const white = (c, s, k) => { attack(c, s, k, 1, -1); c.fillStyle = `rgba(255,255,255,${clamp(k * 1.6)})`; c.fillRect(0, -160, 360, 960); };
  const core = wide('news_moon_core', (c, at, s, k) => {
    movePiece(c, 'news_moon_core', at, [800, 40, 180, 230], 0, -10 * k);
    const p = at(0.533, 0.148); glow(c, p.x, p.y - 10 * k, 16, '150,205,255', 0.25 + 0.25 * Math.sin(s.totalT * 5));
  });
  // 8-6
  const roof = (sol, loud, nuri = true) => site('p5c4_station_sunset', (c, s) => {
    fig(c, sol, 212, ROOF, 52); if (nuri) fig(c, 'nuri43_walk_wave', 250, ROOF, 62);
    drawSpeakers(c, 2, loud); drawLamp(c, true, s.totalT);
  });
  const cheer = roof('sol54_town_cheer', true), quiet = roof('sol54_town_cheer', false), look = roof('sol42_lookup_hope', false);
  // 확성기에서 나오는 큰 글자 말풍선
  function megaBubble(c, line) {
    const x = 22, y = 6, w = 226, h = 74;
    c.save(); c.translate(0, LIFT); c.lineJoin = 'round'; // 장면과 함께 내려가 꼬리가 확성기를 가리킴 (수정 42)
    const shape = () => { D.rr(c, x, y, w, h, 14); };
    c.fillStyle = '#fff7e0'; c.strokeStyle = '#c9963a'; c.lineWidth = 3;
    shape(); c.fill(); c.stroke();
    c.beginPath(); c.moveTo(x + w - 2, 44); c.lineTo(274, 73); c.lineTo(x + w - 2, 62); c.closePath(); c.fill();
    c.beginPath(); c.moveTo(x + w, 44); c.lineTo(274, 73); c.lineTo(x + w, 62); c.stroke();
    D.text(c, line[0], x + 18, y + 14, [11, 900], '#a06a10', 'left');
    c.font = '900 19px ' + H.ui.font;
    H.p2.wrap(c, line[2], w - 36).forEach((ln, i) => D.text(c, ln, x + 18, y + 33 + i * 24, [19, 900], '#3a2416', 'left'));
    c.restore();
  }
  // 대답 다섯: 0.7초 간격으로 작은 무전 창
  const FACE = { '다온': 'daon', '너울': 'neoul', '정비반장': 'chief' }, BUST = { '윤새벽': 'pilot_saebyeok_bust', '강마루': 'pilot_maru_bust' };
  function answers(c, s) {
    cheer(c, s);
    T.after177Answers.forEach(([who, f, text], i) => {
      const q = clamp((s.t - i * 0.7) / 0.18); if (q <= 0) return;
      const x = 40, y = 248 + i * 53 + (1 - q) * 10, w = 280, h = 46;
      c.save(); c.globalAlpha *= q; panel(c, x, y, w, h, '#7cd8ff');
      if (FACE[who]) H.p2.drawFace(c, FACE[who], f, x + 27, y + h / 2, 36, false); else H.drawFit(c, H.img(BUST[who]), x + 27, y + h / 2, 38, 38);
      D.text(c, who, x + 54, y + 14, [11, 900], '#7cd8ff', 'left'); D.text(c, text, x + 54, y + 31, [13, 700], '#eef7ff', 'left');
      c.restore();
    });
  }

  const seq = {
    before170: () => [{ lines: T.before170, art: morning }, { t: 0.3, fade: 1, art: morning }],
    before172: () => [
      { t: 4, sfx: 'rumble', art: rise }, { lines: T.before172Echo, sfx: 'radio', art: rise },
      { lines: T.before172Crew, sfx: 'radio', art: rise, over: callHelp },
      { lines: T.before172Call, sfx: 'radio', art: hearWrong }, { lines: T.before172, art: hearWrong }, { t: 0.3, fade: 1, art: hearWrong },
    ],
    174: () => [{ t: 0.8, art: fallen }, { lines: T.after174, art: fallen }, { t: 0.35, fade: 1, art: fallen }],
    before176: () => [{ t: 4, sfx: 'rumble', art: back }, { lines: T.before176, art: back }, { t: 0.3, fade: 1, art: last(back) }],
    176: () => [
      { t: 0.6, sfx: 'chime', art: routeDone }, { t: 1.2, sfx: 'swish', art: planes }, { t: 0.2, sfx: 'boom', art: white },
      { t: 5, sfx: 'rumble', art: core }, { lines: T.after176Tower, sfx: 'radio', art: core },
      { lines: T.after176Echo, sfx: 'radio', art: core }, { lines: T.after176Unknown, sfx: 'radio', art: core },
      { t: 0.35, fade: 1, art: last(core) },
    ],
    177: () => [
      { t: 0.8, sfx: 'chime', art: cheer }, { lines: T.after177Call, sfx: 'radio', art: cheer, box: megaBubble },
      { t: 0.7 * T.after177Answers.length + 1.6, sfx: 'radio', art: answers, shown: T.after177Answers },
      { lines: T.after177Nuri, art: quiet }, { t: 1, art: quiet },
      { lines: T.after177Unknown, sfx: 'radio', art: quiet }, { t: 1.5, art: look }, { t: 0.8, fade: 1, art: look },
    ],
  };
  H.P5Ch4Screen = class extends P5SiteScreen {
    constructor(kind, done) { super(seq[kind](), done); this.kind = kind; this.lineOpt = { echo: '#CDA6FF' }; }
  };
})();
