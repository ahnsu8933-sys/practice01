// 코드로 그리는 화면 장치의 크기·위치·색. 화면을 보며 여기 값만 고친다. (360×640 기준)
// 수정 지시서 5: 놋쇠 항해 계기판 스타일 — 색·글자·모양은 아래 토큰(HG.ui.T) 이름으로만 쓴다.
(function () {
  const HG = (window.HG = window.HG || {});

  // 수정 15 정함: 검수 중에만 모든 판을 연다. false로 바꾸면 저장된 진행도에 따라 잠긴다.
  HG.config = HG.config || {};
  HG.config.unlockAll = true;
  HG.config.version = '1.0.0'; HG.config.build = window.HG_BUILD || ''; // build = 올린 날짜·시각 (build_web.py가 index.html에 넣음, 수정 47)
  // 수정 45: 설정 → 게임 정보에 보임

  HG.layout = {
    W: 360, H: 640,
    margin: '#0e1230',             // 360×640 바깥 양옆 (지시서 5)
    hud: { y: 0, h: 36 },          // 옆 단면 장면이 시작되는 높이 (정보 띠 그림은 0–44, ui.cfg.hud)
    scene: { y: 36, h: 264 },      // 옆 단면 장면 (배경 그림 한 장이 화면 전체를 덮고, 퍼즐판 칸은 그림 속에 나뉘어 있다)
    board: { x: 19, y: 300, cell: 46, rows: 7, cols: 7 },
  };

  HG.ui = HG.ui || {};
  // ---------- 디자인 토큰 (수정 지시서 5) ----------
  const T = HG.ui.T = {
    color: {
      line: '#2a1a10',        // 모든 부품 가장 바깥 선, 밝은 바탕 위 글자
      brass: '#c9963a',       // 테두리 바깥 줄, 이름표·리본 바탕
      brassLight: '#f3d38a',  // 리벳, 아이콘, 하이라이트
      brassDark: '#8a5f22',   // 버튼 받침, 안쪽 가는 줄
      glass: '#1e2747',       // 판·보조 버튼 바탕
      cream: '#fff6e0',       // 어두운 바탕 위 글자
      gold: '#f2b31f',        // 주 버튼 바탕 (한 화면에 하나)
      glow: '#ffd25a',        // 주 버튼 숨쉬기 빛
      green: '#4fd06a',       // 켜짐, 풀린 잠금, 압력계 안전 구역
      amber: '#f2b31f',       // 경고, 압력계 주의 구역
      red: '#e8453a',         // 위험, 배지, 압력계 위험 구역
      dial: '#faf0d7',        // 압력계 얼굴
      lampPlate: '#121628',   // 램프 줄 어두운 판
      dim: '#080a18',         // 창 뒤 덮개
      margin: '#0e1230',      // 화면 바깥 양옆
    },
    glassA: 0.92,             // 판 바탕 불투명도 (0.88~0.94)
    dimA: 0.6,                // 창 뒤 덮개 불투명도
    font: { // [크기, 굵기]
      logo: [36, 900], title: [18, 800], body: [16, 600], label: [14, 800], small: [11, 700], number: [20, 900],
    },
    bodyLineH: 28,
    logoStroke: 3,            // 제목 로고 테두리 (line)
    radius: { panel: 14, tag: 7 },               // 버튼은 (높이 ÷ 2 − 4)
    border: { line: 2, brass: 3, inner: 7, innerW: 1 }, // 바깥 line 2px → brass 3px → 7px 안쪽 brassDark 1px
    rivet: { d: 5, inset: 9 },
    shadow: { y: 4, blur: 4, a: 0.45 },
    gap: 8,
    touch: 40,
    button: {
      primary: { h: 54, w: 200 }, secondary: { h: 50, w: 200 },
      base: 4,                 // 받침이 얼굴 아래로 보이는 두께
      press: 3, pressT: 0.08, releaseT: 0.1, bounce: 1.03,
      glowLo: 0.2, glowHi: 0.55, glowT: 2, glowBlur: 18,
      highlightA: 0.35, disabledDark: 0.6,
    },
    badge: { d: 16, pop: 1.3, popT: 0.2 },
    gauge: { d: 34, sweep: 270, zones: [0.55, 0.30, 0.15], jitter: 1, jitterRed: 3 },
    lamp: { d: 8, gap: 12.5, flashT: 0.2 },
    anim: { panelIn: 0.35, panelDrop: 24, panelOut: 0.2, panelRise: 16, dimIn: 0.2, dialogIn: 0.3, dialogRise: 20, tagDelay: 0.1, nextT: 0.8, nextBob: 2 },
  };
  T.fontCss = (name) => T.font[name][1] + ' ' + T.font[name][0] + 'px ' + HG.ui.font;

  // 예전 이름 (다른 파일들이 쓰는 이름) → 같은 토큰 값
  const c = T.color;
  HG.colors = {
    line: c.line, brass: c.brass, brassLight: c.brassLight, brassDark: c.brassDark,
    panel: c.glass, text: c.cream, green: c.green, amber: c.amber, red: c.red,
  };

  HG.ui.font = "'Apple SD Gothic Neo', 'Noto Sans KR', 'Malgun Gothic', sans-serif"; // 캔버스 글자 (css와 같은 글꼴)
  HG.ui.cfg = {
    // 위쪽 정보 띠 (지시서 5): 띠 0–40 + 놋쇠 줄 40–44, 왼쪽 압력계와 남은 시간, 가운데 램프 줄, 오른쪽 소리·일시정지
    hud: { h: 40, line: 4 },
    gauge: { cx: 26, cy: 22 },
    time: { x: 48, cy: 22 },
    lamps: { x: 150, y: 9, w: 112, h: 26 },
    helpBtn: { cx: 296, cy: 22, d: 32 }, // 수정 45: 소리 버튼 자리에 ? (소리는 설정 창)
    pauseBtn: { cx: 336, cy: 22, d: 32 },
    dialog: { x: 12, y: 470, w: 336, h: 156, faceH: 120 },
    dialogTag: { x: 24, y: 456, h: 26, maxW: 220 },
    dialogText: { x: 30, firstY: 500, right: 30, lines: 3 },
    bubble: { maxW: 300, pad: 12, font: 16, lineH: 22, more: 13 }, // 튜토리얼 말풍선 (수정 지시서 2)
  };
})();
