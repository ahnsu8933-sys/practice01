// 2부 1장 — 스테이지 7~26 한 모드 (작업 지시서2). 짓기 · 판단(잔해 치우기) · 구하기 · 여유.
// 다온·누리 판 = 좌우 배치(4×12 판, 장면은 세로로 긴 칸), 너울·솔 판 = 상하 배치(프롤로그와 같은 7×7 판).
// 판 끝은 이동 수. 수치는 js/stages.js (HG.stages[7~26], HG.tuning.p2), 배치는 아래 L2.
(function () {
  const HG = (window.HG = window.HG || {});
  const { Tweener } = HG.util;
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const rnd = (a, b) => a + Math.random() * (b - a);

  // 그림 원본 높이 (px). 한 파일로 묶을 때 그림이 줄어도 인물 크기가 같게 원본 기준으로 잰다
  const SRC_H = {
    daon2_bomi_strap: 392, daon2_bomi_walk_1: 476, daon2_bomi_walk_2: 476, daon2_carry_bomi: 500, daon2_hammer_down: 340,
    daon2_hammer_up: 420, daon2_idle: 428, daon2_plank: 428, daon2_run: 404, daon2_shout: 416, daon2_walk_1: 428, daon2_walk_2: 428,
    bomi2_blanket: 400, bomi2_wave: 404, neoul2_call: 508, neoul2_idle: 524, neoul2_lever: 500, neoul2_lift: 440, neoul2_lookup: 520,
    neoul2_wrench_1: 368, neoul2_wrench_2: 368, nuri2_carry_box: 508, nuri2_guide: 500, nuri2_idle: 512, nuri2_phone_smile: 512,
    nuri2_phone_worried: 500, nuri2_pulse: 472, nuri2_push: 459, sol2_call: 496, sol2_carry_boards: 488, sol2_hammer: 372, sol2_hide: 372,
    sol2_idle: 488, sol2_phone: 496, sol2_radio_listen: 496, sol2_run_1: 468, sol2_run_2: 471, friends_carry: 528, friends_cheer: 522,
    friends_hide: 420, friends_talk: 492, hosp_huddle: 376, hosp_staff: 624, hosp_stretcher: 372, hosp_walking_injured: 604,
    shop_juniors_cheer: 693, shop_juniors_cower: 544, shop_juniors_work: 688, site_flee: 392, site_neighbors: 448, site_safe: 364,
    site_workers: 450, drone_l_bomb: 400, drone_l_fly: 336, drone_l_hit: 428, drone_s_dive: 220, drone_s_explode: 240, drone_s_fly_1: 164,
    drone_s_fly_2: 164, drone_s_hit: 244, teacher_carry_worried: 815, teacher_handover: 755, teacher_hold_hand: 811, teacher_idle: 810,
    teacher_welcome: 565,
  };
  // 수정 지시서 11 2단계: 구조 인원 그림 원본 높이
  Object.assign(SRC_H, { site_1_stand: 336, site_1_run_1: 336, site_1_run_2: 335, site_1_safe: 273, site_2_stand: 340, site_2_run_1: 339, site_2_run_2: 340, site_2_safe: 272, site_3_stand: 342, site_3_run_1: 339, site_3_run_2: 341, site_3_safe: 276, site_4_stand: 347, site_4_run_1: 346, site_4_run_2: 347, site_4_safe: 284, site_5_stand: 354, site_5_run_1: 351, site_5_run_2: 351, site_5_safe: 295, site_6_stand: 344, site_6_run_1: 331, site_6_run_2: 335, site_6_safe: 273, hosp_1_stand: 358, hosp_1_run_1: 349, hosp_1_run_2: 350, hosp_1_safe: 284, hosp_2_stand: 336, hosp_2_run_1: 334, hosp_2_run_2: 336, hosp_2_safe: 275, hosp_3_stand: 362, hosp_3_run_1: 355, hosp_3_run_2: 358, hosp_3_safe: 293, hosp_4_stand: 341, hosp_4_run_1: 340, hosp_4_run_2: 339, hosp_4_safe: 284, hosp_5_stand: 349, hosp_5_run_1: 346, hosp_5_run_2: 344, hosp_5_safe: 284, hosp_6_stand: 369, hosp_6_run_1: 362, hosp_6_run_2: 363, hosp_6_safe: 302, friend_1_stand: 380, friend_1_run_1: 373, friend_1_run_2: 376, friend_1_safe: 293, friend_2_stand: 331, friend_2_run_1: 331, friend_2_run_2: 330, friend_2_safe: 272, friend_3_stand: 350, friend_3_run_1: 347, friend_3_run_2: 352, friend_3_safe: 287, junior_1_stand: 380, junior_1_run_1: 379, junior_1_run_2: 381, junior_1_safe: 284, junior_2_stand: 330, junior_2_run_1: 329, junior_2_run_2: 326, junior_2_safe: 270, junior_3_stand: 357, junior_3_run_1: 351, junior_3_run_2: 353, junior_3_safe: 286 });
  const IMG_W = 941, IMG_H = 1672; // 배경 그림 원본 크기 (모두 같음)

  // ---------- 배치 값 (게임 논리 좌표 360×640) ----------
  // 지시서 값: 장면 칸·판 칸·목표 띠·도구 버튼·판, 상하 배치 올려 그리기, 인물 키·발·x, 누리 무리, 솔 친구들, 반짝임 영역.
  // '정함' 표시 = 지시서에 없어 그림을 보고 정한 값 (보고 대상)
  const L2 = {
    LR: {
      daon: { scene: { x: 8, y: 64, w: 162, h: 568 }, crop: 0.5, col: 176 },   // 다온: 장면 왼쪽, 판 칸 x 176~352
      nuri: { scene: { x: 190, y: 64, w: 162, h: 568 }, crop: 0.6, col: 8 },  // 누리: 장면 오른쪽, 판 칸 x 8~184 (깨진 창·들것이 칸에 들어오게 60%)
      colW: 176, band: { y: 64, h: 28 },                                        // 목표 띠: 판 칸 위 y 64~92
      tools: { dx: [36, 88, 140], y: 114, d: 40 },                              // 도구 버튼: 중심 y 114, x = 판 칸 왼쪽 + 36/88/140
      board: { pad: 8, y: 144, cell: 40 },                                      // 판 176×496 (위 y 136) 안쪽 = 4칸×12줄, 칸 40
      face: { dx: 26, dy: 32 },                                                 // 얼굴 동그라미 가운데 (장면 칸 왼쪽 위에서) — 정함
      frame: 3,                                                                 // 장면 칸 놋쇠 테두리 두께 — 정함 (미리보기 모양)
    },
    TB: {
      neoul: { lift: 12 }, sol: { lift: 70 },                                    // 그림 가로 360, 위로 올려 그림 (창고 12px, 놀이터 70px)
      scene: { x: 0, y: 0, w: 360, h: 292 },
      face: { x: 30, y: 94 },                                                   // 얼굴 동그라미 가운데 — 정함 (목표 이름표 y 46~66 아래)
    },
    talk: { d: 40, font: 13, lineH: 17, padX: 10, padY: 7, gap: 8, maxW: { LR: 98, TB: 240 } }, // 판 대사 (얼굴 지름 40은 지시서)
    // 주인공: h = 서 있는 그림(idle)의 키. 다른 동작 그림은 같은 배율(원본 픽셀 × 배율)로 — 발 아래 가운데를 맞춤
    hero: {
      daon: { idle: 'daon2_idle', h: 92, foot: 388, x: 112 },
      nuri: { idle: 'nuri2_idle', h: 90, foot: 338, x: 226 },
      neoul: { idle: 'neoul2_idle', h: 100, foot: 292, x: 120 },
      sol: { idle: 'sol2_idle', h: 90, foot: 290, x: 70 },
    },
    // 조연 무리: ref 그림의 키가 h, 같은 무리의 다른 그림은 같은 배율
    crowd: {
      hosp: { ref: 'hosp_walking_injured', h: 80, foot: 338, x: 300 },       // 지시서
      friends: { ref: 'friends_talk', h: 92, foot: 290, x: 262 },             // 지시서
      site: { ref: 'site_workers', h: 62, foot: 388, x: 58 },                // 정함 (다온 뒤 왼쪽)
      shop: { ref: 'shop_juniors_work', h: 86, foot: 292, x: 268 },          // 정함 (너울 오른쪽, 셔터 앞)
    },
    spot: { // 정함 — 그림 속 자리 (화면 좌표)
      siteSafe: { x: 89, foot: 514 },          // 다온 저장고 안 (그림 세로 79.5%)
      neighbors: { x: 30, foot: 388 },          // 11판 구경 온 이웃
      hospHuddle: { x: 272, foot: 447 },        // 누리 가운데 층 복도 (그림 세로 67.5%)
      stretcher: { x: 320, foot: 338 },         // 18판 들것 (무리 오른쪽 앞)
      friendsHide: { x: 52, foot: 290 },        // 솔 아지트 아래
    },
    // 새로 생긴 자리 반짝임 영역 [가로 시작, 끝, 세로 시작, 끝] (지시서 표, 그림 전체 = 1). 순서 = _1 ~ _4
    sparkle: {
      daon: [[0.18, 0.81, 0.53, 0.55], [0.20, 0.80, 0.35, 0.52], [0.24, 0.74, 0.39, 0.54], [0.20, 0.80, 0.28, 0.45]],
      neoul: [[0.00, 0.37, 0.25, 0.45], [0.45, 0.80, 0.30, 0.45], [0.42, 0.95, 0.15, 0.47], [0.40, 0.85, 0.13, 0.45]],
      nuri: [[0.18, 0.82, 0.38, 0.44], [0.06, 0.88, 0.29, 0.43], [0.26, 0.88, 0.29, 0.42], [0.23, 0.85, 0.21, 0.43]],
      sol: [[0.20, 0.55, 0.45, 0.55], [0.15, 0.56, 0.39, 0.55], [0.11, 0.48, 0.30, 0.53], [0.11, 0.25, 0.16, 0.43]],
    },
    engine: { fx: 0.625, fy: 0.29, r: 78 },     // 정전 때 둥글게 밝게 남기는 엔진 자리 = build_neoul_4 영역 가운데 (r 정함)
    sky: { fy: [0.05, 0.22] },                  // 작은 무인기가 나는 하늘 (그림 세로 비율) — 정함
    big: { h: 58, fy: 0.13 },                    // 큰 무인기 크기·멈추는 높이 — 정함
    small: { h: 15 },                            // 작은 무인기 크기 — 정함
    shadow: { every: 6, t: 2.4, h: 54, y: 26, a: 0.45 }, // 정전 판: 무인기 그림자가 지나감 (간격·시간·크기·높이·진하기) — 정함
    // 수정 지시서 11 1단계: 블록이 날아가는 장면 속 목적지
    // 짓기 = 다음에 생길 단계 그림의 반짝임 영역 가운데 (위 sparkle 표), 여유 = 아래 그림 비율 (지시서), 구하기 = 주인공 가슴 높이 (2단계 전),
    // 판단 = 주인공 앞 길 위 (주인공 발에서 장면 가운데 쪽으로 dx, 발보다 dy 위) — dx·dy·가슴 높이 정함
    // 26판 안테나 끝: 솔 _4 영역 위쪽(세로 0.16)은 위쪽 정보 띠에 가려서, 그림 속 안테나 기둥 끝 빨간 불(가로 0.17, 세로 0.265)로 — 정함
    flyTo: { 25: [0.5, 0.55], 26: [0.17, 0.265], front: { dx: 30, dy: 6 }, chest: 0.6 },
    // 수정 지시서 11 3단계: 깨면 판이 0.4초 동안 밀려나고 장면이 0.6초 동안 화면 전체로 (지시서 값)
    zoom: { slideT: 0.4, growT: 0.6 },
    // 판 처음·끝 상반신 대화: 프롤로그 상반신(OP.portrait)과 같은 값 — 아래 끝 y 478, 밀려 들어옴 40px 0.25초, 줄마다 8px 뛰어오름 0.15초,
    // 듣는 사람 밝기 55%, 장면 15% 어둡게. 표정 세트 그림이 가로로 넓어 키 280·가운데 x 130은 정함. 건너뛰기 버튼 자리 (대화창 위 오른쪽) 정함
    convo: { h: 280, cx: 130, bottom: 478, slide: 40, inT: 0.25, jump: 8, jumpT: 0.15, listenLit: 0.55, dim: 0.15, skip: { cx: 304, y: 414 } },
    // 목표 띠 앞 그림 (짓기: 사람마다, 판단 잔해, 구하기 사람, 여유 25 문·26 무전기) — 지시서
    badge: { build: { daon: 'house', neoul: 'gear', nuri: 'bed', sol: 'flag' }, judge: 'debris', rescue: 'person', 25: 'door', 26: 'radio' },
    // 수정 지시서 11 2단계: 구조 판 한 사람씩. set = 그림 이름 앞(set_번호_stand·run_1·run_2·safe), 번호 순서대로 구함
    // stand = 서 있는 자리 [x, 발 y], via = 거쳐 가는 곳 (null = 장면 밖에서 건너뜀: 계단이 안 보이는 층 옮김), safe = 웅크리는 자리 — 모두 정함 (그림을 보고)
    // 키: 어른 80, 아이 70 (지시서). kids = 아이 번호. 게이지 30×5, 머리 위 gap px (지시서 크기, gap 정함)
    rescue: {
      17: { set: 'site', kids: [5], stand: [[54, 394], [146, 394], [40, 389], [160, 389], [26, 394], [12, 389]], via: [[89, 392], [89, 522]], // 집 앞 땅 → 저장고 문(사다리)으로 내려감
        safe: [[38, 522], [60, 522], [118, 522], [140, 522], [20, 525], [158, 525]] },                                                     // 저장고 안 (사다리 양옆)
      20: { set: 'hosp', kids: [2, 4, 5], stand: [[252, 334], [270, 330], [288, 334], [306, 330], [324, 334], [342, 330]], via: [[180, 334], null, [180, 447]], // 위층 새 병동 → 왼쪽 밖 → 가운데 층
        safe: [[206, 447], [230, 449], [254, 447], [278, 449], [302, 447], [326, 449]] },                                                  // 가운데 층 복도
      // 22·24: 지시서 자리(모래밭·셔터 앞)는 상하 배치 도구 버튼(x 230~354, y 242~282)에 가려서, 버튼 왼쪽에 세움 (예전 시도: 22 x 262~318, 24 x 296~340)
      22: { set: 'friend', kids: [1, 2, 3], stand: [[160, 288], [184, 285], [208, 288]], via: [], safe: [[96, 290], [118, 290], [140, 290]] }, // 미끄럼틀 앞 → 큰 나무 아래 아지트
      24: { set: 'junior', kids: [], stand: [[184, 290], [204, 287], [224, 290]], via: [], safe: [[136, 292], [154, 292], [172, 292]] },        // 엔진 앞 → 엔진 왼쪽 (셔터 반대쪽 = 엔진 뒤)
      h: { adult: 80, kid: 70 }, runT: 0.8, frameT: 0.12, gauge: { w: 30, h: 5, gap: 7 },
    },
    // 수정 지시서 13: 11의 4단계 「불빛 줄기 → 판에 잔해」는 조준 → 폭격으로 바뀜 (예전 strike: { t: 0.4, skipTop: 2, skipBottom: 1, dive: 2, hover: 1, w: 3, tail: 0.3, shake: [2, 0.25] })
    // 위험 연출 배치 (지시서 값). '정함' 표시는 지시서에 없어 정한 값
    hz: {
      aim: { fill: '#e63228', fillA: 0.27, d: 68, w: 3, inner: 0.62, innerW: 1.5, tick: [6, 10], num: { d: 30, size: 20, border: 2 } }, // 안쪽 원 0.62배 · 눈금 길이 (정함)
      green: '#4fd06a', red: '#e63228',
      dodge: { size: 16, line: '#2e8b3e', lineW: 3 },                   // 외곽선 색·두께 (정함)
      bang: { size: 34, color: '#fff3d6', line: '#8b1a12', lineW: 3, dy: -0.55 }, // 조준 자리 위쪽 (정함)
      rubbleCell: { bg: '#3c322e', border: '#c8362c', borderW: 1.5, img: 0.9 },  // 테두리 색·두께 (정함)
      fire: { dark: 'rgba(60,8,4,0.6)', outer: '#ff5a14', mid: '#ffaa28', inner: '#fff096', border: '#ff9628', borderW: 2, arrow: '#ff9628' },
      // 수정 지시서 14: 조준하며 맴도는 무인기는 없앰 (예전 drone: { h: 24, fy: 0.16, in: 0.6, leave: 0.7, dive: 0.35 })
      warn: { y: [0.2, 0.3], shadow: { w: 130, h: 34, a: 0.8 }, far: { h: 40, a: 0.35 }, wing: { size: 11, color: '#ff9c8c', dy: -24 } }, // ① 하늘 그림자·먼 적기 (지시서). 「위이이잉…」은 그림자 위 24px (정함)
      pass: { h: 150, tilt: 14, from: [340, 130], to: [-80, 330], tb: { from: [340, 210], to: [-80, 480] }, // 위아래 배치(21~24)는 판이 y 300부터라 길을 내림 (정함)
              shadow: { w: 200, h: 70, a: 0.6, dy: 95 }, lines: [7, 9], lineLen: [40, 90], lineA: 0.75 }, // ② 큰 적기 (지시서). 그림자는 적기 아래 95px · 속도선 길이 (정함). 다온 판은 좌우를 뒤집은 길 (정함)
      bombDrone: { h: 100, from: [0.55, 0.06], to: [-0.25, -0.12] },  // ③ 폭탄 적기: 판 너비·높이 비율, 판 위쪽 → 왼쪽 위 밖 (정함)
      bomb: { w: 10, h: 16, line: '#ff8a1e', trail: 'rgba(255,175,95,0.55)', hitD: 60, bang2: { size: 26 } }, // 폭탄 캡슐 · 길 · 작은 섬광 · 「쾅! 쾅!」 (지시서. 길 색은 정함)
      drop: { h: 62, wob: 12, hang: 12, from: [-24, 40], arc: 50, smoke: { every: 0.045, r: [4, 13], a: 0.55, col: '#8c8a88' } }, // ④ 작은 드론 (지시서). 시작 = 장면 오른쪽 위에서 (−24, +40) · 곡선 높이 · 연기 크기 (정함)
      explode: { small: 40, big: 90, smallT: 0.3, bigT: 0.5 },          // 드론 터짐: 피함 작게 · 0이면 크게 (시간 정함)
      bubble: { font: 13, padX: 9, padY: 6, maxW: 130, gap: 10 },       // 장면 속 주인공 말풍선 (정함)
      sceneFire: { w: 20, h: 28, pop: 1.35, small: 0.55, popT: 0.25, settleT: 0.6, outT: 0.3 }, // 장면 불꽃 크기 · 실외는 크게 피었다가 작게 남음 (줄 때 0.3초는 지시서, 나머지 정함)
      fireSpots: { // 배경마다 장면 불 자리 3곳 (그림 비율 x, 불꽃 밑 y) — 정함 (그림을 보고). 앞에서부터 차례로 핌
        build_daon_4: [[0.36, 0.37], [0.66, 0.31], [0.55, 0.37]], build_daon_raid: [[0.36, 0.37], [0.66, 0.31], [0.55, 0.37]],     // 다온 공사장: 지붕 왼쪽 · 굴뚝 · 지붕 가운데
        build_nuri_4: [[0.79, 0.34], [0.70, 0.79], [0.43, 0.33]], build_nuri_raid: [[0.79, 0.34], [0.70, 0.79], [0.43, 0.33]],     // 누리 병원: 2층 병동 창 오른쪽 · 1층 문 창 · 2층 병동 창 왼쪽
        build_sol_4: [[0.25, 0.37], [0.73, 0.37], [0.53, 0.42]], build_sol_raid: [[0.25, 0.37], [0.73, 0.37], [0.53, 0.42]],       // 솔 놀이터: 아지트 천막 지붕 · 그네 틀 · 미끄럼틀 위
        build_neoul_4: [[0.89, 0.33], [0.30, 0.19], [0.66, 0.17]], build_neoul_raid: [[0.89, 0.33], [0.30, 0.19], [0.66, 0.17]], // 너울 창고: 오른쪽 창 · 천장 들보 왼쪽 · 오른쪽
      },
      lampOn: '#ff3b2e', lampOff: '#5a1410',
      cutin: { dim: 0.5, band: { l: [250, 430], r: [200, 380], fill: 'rgba(20,24,50,0.6)', line: 3 }, faceH: 190, faceR: 8, faceBottom: 404, name: { x: 24, y: 300, size: 14 }, shout: { x: 24, y: 336, size: 26, lineH: 36 } }, // 얼굴 오른쪽 여백·아래 자리, 글 자리 (정함)
      heart: { x: 100, y: 22, w: 64, h: 9 },                             // 이동 숫자 오른쪽 심장 박동 선 (자리 — 정함)
    },
    // 4단계 나: 판단 판 장면 속 잔해 더미 — 주인공과 목적지 사이 길 (x 가운데, 발 y), 다 치운 뒤 걸어가는 곳 walkTo — 모두 정함 (그림을 보고)
    // 조각: 가로 piece px, 줄마다 가장 많이 perRow개 · 옆 간격 dx · 위로 dy (위 줄일수록 적게, 위에서부터 사라짐)
    rubble: {
      15: { set: 'town', x: 84, foot: 398, walkTo: 86 },     // 다온: 저장고 문(땅 위 문) 위를 덮은 더미 → 문 앞으로
      16: { set: 'town', x: 84, foot: 398, walkTo: 86 },
      18: { set: 'indoor', x: 264, foot: 338, walkTo: 286 }, // 누리: 다친 사람들 쪽 길
      19: { set: 'indoor', x: 264, foot: 338, walkTo: 286 },
      21: { set: 'town', x: 132, foot: 292, walkTo: 150 },   // 솔: 아지트 계단 앞 길
      23: { set: 'indoor', x: 172, foot: 294, walkTo: 194 }, // 너울: 엔진으로 가는 길
      piece: 22, perRow: 5, dx: 11, dy: 8, walkT: 1.0, puffT: 0.45,
    },
  };
  const WALK = { daon: ['daon2_walk_1', 'daon2_walk_2'], sol: ['sol2_run_1', 'sol2_run_2'] }; // 다 치운 뒤 걷기 그림 (누리·너울은 걷기 그림이 없어 서 있는 그림으로 걸음 — 정함)
  const GUIDE = { daon: 'daon2_shout', nuri: 'nuri2_guide', sol: 'sol2_call', neoul: 'neoul2_call' }; // 사람이 뛰어갈 때 주인공 안내 자세 (지시서)
  const SEEN = {}; // 이번에 앱을 켠 뒤 처음 대화를 본 판 (다시 하면 건너뛰기 버튼)

  // 짓기·여유 판 인물 동작 (지시서 "판 위의 인물" 표)
  const WORK = {
    daon: { frames: ['daon2_hammer_up', 'daon2_hammer_down'], idle: 'daon2_idle' },
    neoul: { frames: ['neoul2_wrench_1', 'neoul2_wrench_2'], idle: 'neoul2_idle', stage: 'neoul2_lift' },
    nuri: { alt: [['nuri2_push'], ['nuri2_carry_box']], idle: 'nuri2_idle' },
    sol: { frames: ['sol2_hammer'], idle: 'sol2_idle', stage: 'sol2_carry_boards' },
  };
  const ARRIVE_SFX = { daon: 'tang', neoul: 'ratchet', nuri: 'ding', sol: 'tok' }; // 블록이 장면에 닿는 소리 (수정 지시서 11)
  const BUILD_CROWD = { daon: 'site_workers', neoul: 'shop_juniors_work', nuri: 'hosp_staff', sol: 'friends_carry' };
  // 공습·여유 판 인물 (지시서 "판마다 쓸 인물" 표). crowd → won: 구한 뒤 / 깬 뒤, safe: 구한 사람이 옮겨 가는 곳
  const RAID = {
    15: { hero: ['daon2_shout'], crowd: 'site_workers', won: 'site_flee' },
    16: { hero: ['daon2_walk_1', 'daon2_walk_2'], walkT: 0.3, shout: 'daon2_shout', crowd: 'site_flee' },
    17: { hero: ['daon2_shout'], crowd: 'site_flee', safe: 'site_safe' },
    18: { hero: ['nuri2_pulse'], crowd: 'hosp_walking_injured', extra: 'hosp_stretcher' },
    19: { hero: ['nuri2_guide'], crowd: 'hosp_walking_injured' },
    20: { hero: ['nuri2_guide'], crowd: 'hosp_walking_injured', safe: 'hosp_huddle' },
    21: { hero: ['sol2_call'], crowd: 'friends_talk' },
    22: { hero: ['sol2_call'], wonHero: 'sol2_hide', crowd: 'friends_talk', safe: 'friends_hide' }, // 지시서: 시작 무리 칸이 비어 있어 21판의 friends_talk를 이어 씀
    23: { hero: ['neoul2_lookup'], halfHero: 'neoul2_call', crowd: 'shop_juniors_cower' },
    24: { hero: ['neoul2_lever'], crowd: 'shop_juniors_cower', won: 'shop_juniors_cheer', guard: true },
    25: { hero: ['daon2_carry_bomi'], safeOnly: 'site_safe' },
    26: { hero: ['sol2_radio_listen'], crowd: 'friends_cheer' },
  };
  const CROWD_OF = (img) => img.indexOf('site_') === 0 ? 'site' : img.indexOf('shop_') === 0 ? 'shop' : img.indexOf('hosp_') === 0 ? 'hosp' : 'friends';
  const WHO_KEY = { '다온': 'daon', '너울': 'neoul', '누리': 'nuri', '솔': 'sol', '봄이': 'bomi', '정비반장': 'chief' };

  // 얼굴 그림 (표정 세트 n번). 6번 = 눈 감음. 봄이·정비반장은 깜빡임 없음. 솔 6번은 약 6px 아래에 그려져 있어 올려 그림
  function faceName(key, n) { return key + (key === 'yeseo' || key === 'bawi' || key === 'chief' ? '_face_' : '2_face_') + n; }
  function drawFace(ctx, key, n, cx, cy, d, blink) {
    const r = d / 2, K = HG.ui.T.color;
    const name = !key ? n : faceName(key, blink && key !== 'bomi' && key !== 'chief' ? 6 : n), im = HG.img(name);
    ctx.save();
    ctx.beginPath(); ctx.arc(cx, cy, r, 0, Math.PI * 2); ctx.fillStyle = '#463c50'; ctx.fill();
    if (im) {
      ctx.save(); ctx.clip();
      const w = d * 1.16, h = w * im.height / im.width; // 머리가 동그라미를 채우게 (정함)
      const up = blink && key === 'sol' ? 6 * h / 543 : 0;
      ctx.drawImage(HG.scene.small(im, w), cx - w / 2, cy - r - d * 0.04 - up, w, h);
      ctx.restore();
    }
    ctx.beginPath(); ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.lineWidth = 4; ctx.strokeStyle = K.line; ctx.stroke();
    ctx.lineWidth = 2.5; ctx.strokeStyle = K.brass; ctx.stroke();
    ctx.restore();
  }
  // 옆을 가리키는 말풍선 (튜토리얼 말풍선과 같은 모양: line → brass 3px → 크림). 꼬리 끝 (tx, ty)는 왼쪽
  function sideBubble(ctx, x, y, w, h, tx, ty) {
    const D = HG.ui.draw, K = HG.ui.T.color, by = clamp(ty, y + 9, y + h - 9);
    const tail = () => { ctx.beginPath(); ctx.moveTo(x + 1, by - 6); ctx.lineTo(tx, ty); ctx.lineTo(x + 1, by + 6); ctx.closePath(); };
    ctx.save(); ctx.lineJoin = 'round';
    tail(); ctx.lineWidth = 6; ctx.strokeStyle = K.line; ctx.stroke(); D.rr(ctx, x, y, w, h, 12); ctx.stroke();
    tail(); ctx.lineWidth = 3; ctx.strokeStyle = K.brass; ctx.stroke(); D.rr(ctx, x, y, w, h, 12); ctx.stroke();
    ctx.fillStyle = K.cream; tail(); ctx.fill(); D.rr(ctx, x, y, w, h, 12); ctx.fill();
    ctx.restore();
  }
  function wrap(ctx, str, maxW) {
    const out = []; let cur = '';
    for (const wd of str.split(' ')) { const t = cur ? cur + ' ' + wd : wd; if (ctx.measureText(t).width > maxW && cur) { out.push(cur); cur = wd; } else cur = t; }
    if (cur) out.push(cur);
    return out;
  }

  // 목표 띠 앞 작은 그림 (코드로 그림, 크림 + 진한 테두리). on: 사람 아이콘 채움 여부
  function drawBadge(ctx, kind, cx, cy, s, on) {
    const K = HG.ui.T.color;
    if (kind === 'debris') { HG.drawFit(ctx, HG.img('debris_1_whole'), cx, cy, s * 1.1, s * 1.1); return; }
    ctx.save(); ctx.translate(cx, cy); ctx.scale(s / 20, s / 20); // 20×20 칸에 그림
    ctx.lineJoin = 'round'; ctx.lineCap = 'round';
    const P = new Path2D();
    if (kind === 'house') { P.moveTo(-9, -1); P.lineTo(0, -9); P.lineTo(9, -1); P.lineTo(6.5, -1); P.lineTo(6.5, 8); P.lineTo(-6.5, 8); P.lineTo(-6.5, -1); P.closePath(); P.rect(-2, 2.5, 4, 5.5); }
    else if (kind === 'gear') { for (let i = 0; i < 16; i++) { const a = i * Math.PI / 8, r = i % 2 ? 6.2 : 8.6; P[i ? 'lineTo' : 'moveTo'](Math.cos(a - 0.1) * r, Math.sin(a - 0.1) * r); P.lineTo(Math.cos(a + 0.1) * r, Math.sin(a + 0.1) * r); } P.closePath(); P.moveTo(2.6, 0); P.arc(0, 0, 2.6, 0, Math.PI * 2, true); }
    else if (kind === 'bed') { P.rect(-9, -6, 2.6, 13); P.rect(-9, 1, 18, 3.6); P.rect(6.6, 1, 2.4, 6); P.rect(-6, -2.5, 5, 3.2); P.rect(-1, -1.6, 10, 2.6); }
    else if (kind === 'flag') { P.rect(-7, -9, 2.2, 18); P.moveTo(-4.8, -8.5); P.lineTo(8, -5); P.lineTo(-4.8, -1.5); P.closePath(); }
    else if (kind === 'door') { P.moveTo(-6, 9); P.lineTo(-6, -3); P.arc(0, -3, 6, Math.PI, 0); P.lineTo(6, 9); P.closePath(); P.moveTo(4, 2); P.arc(2.6, 2, 1.4, 0, Math.PI * 2, true); }
    else if (kind === 'radio') { P.rect(-8, -3, 16, 11); P.moveTo(3, -3); P.lineTo(6.5, -9.5); P.lineTo(7.8, -8.8); P.lineTo(4.8, -3); P.closePath(); P.moveTo(-1.5, 2.5); P.arc(-3.5, 2.5, 2.4, 0, Math.PI * 2, true); P.rect(1.5, 0, 4.5, 1.4); P.rect(1.5, 3.2, 4.5, 1.4); }
    else if (kind === 'person') { P.moveTo(3.4, -5.5); P.arc(0, -5.5, 3.4, 0, Math.PI * 2); P.moveTo(-6.5, 9); P.quadraticCurveTo(-6.5, -0.5, 0, -0.5); P.quadraticCurveTo(6.5, -0.5, 6.5, 9); P.closePath(); }
    if (kind === 'person' && !on) { ctx.lineWidth = 2.2; ctx.strokeStyle = HG.ui.draw.rgba(K.cream, 0.55); ctx.stroke(P); }
    else { ctx.lineWidth = 3; ctx.strokeStyle = K.line; ctx.stroke(P); ctx.fillStyle = K.cream; ctx.fill(P, 'evenodd'); }
    ctx.restore();
  }

  class P2Mode extends HG.BaseMode {
    // PlayScreen이 판을 만들기 전에 부름: 이 판의 판 자리 (HG.layout.board에 덮어씀)
    static boardAt(st) {
      if (st.lay !== 'LR') return { rows: st.rows, cols: st.cols };
      const G = L2.LR[st.who], B = L2.LR.board;
      return { x: G.col + B.pad, y: B.y, cell: B.cell, rows: st.rows, cols: st.cols };
    }
    // 도구 버튼 자리 (좌우 배치만 바뀜. 상하 배치는 프롤로그 값 그대로)
    static prepare(st) {
      if (st.lay === 'LR') { const G = L2.LR[st.who], T = L2.LR.tools; st.tools.x = T.dx.map((d) => G.col + d); st.tools.y = T.y; st.tools.d = T.d; }
      st.tools.teach = null;
      const C = HG.cutinCfg; if (C && C.toolFace) C.toolFace[st.id] = st.who + '2_face_1'; // 도구 컷인 얼굴
    }

    constructor(play) {
      super(play);
      const st = this.st, S = this.S;
      this.who = st.who; this.kind = st.kind; this.lr = st.lay === 'LR';
      this.P = HG.tuning.p2;
      this.used = 0; this.got = 0; this.movePop = 0; this.minus = [];                    // 둔 수 · 모은 블록(또는 부순 잔해)
      this.total = this.kind === 'judge' ? (st.debrisStart || []).length : this.kind === 'rescue' ? S.people : S.need;
      this.saved = 0;                                 // 구하기: 옮겨 간 사람(무리) 수
      this.flies = []; this.flyNext = 0; this.pend = 0; this.bursts = []; // 수정 지시서 11: 장면으로 날아가는 아이콘 · 아직 날아가는 중인 수 · 도착 빛 조각
      this.zoom = { k: 0 }; this.boardOff = null; this.cv = null; this.midDone = false;
      this.puffs = []; this.walk = null; // 4단계: 장면 먼지 · 다 치운 뒤 걷기 (예전 4단계 불빛 줄기 strikes는 수정 지시서 13 조준 → 폭격으로 바뀜) // 수정 지시서 11: 깬 뒤 장면 키우기 · 판 밀어내기 · 상반신 대화 · 50% 반응
      this.bgCur = st.bg[0]; this.bgNext = null; this.mix = { v: 0 }; this.stageNo = 0;
      this.sparks = []; this.ghosts = []; this.drones = []; this.booms = [];
      this.talkNow = null; this.blinkT = rnd(3, 5); this.blinkOn = 0;
      this.cover = { a: 1 }; this.tw.to(this.cover, { a: 0 }, 0.35); // 앞 화면에서 검게 넘어온 것을 밝힘
      this.raid = ['raid', 'drones', 'blackout'].indexOf(st.fx) >= 0;
      this.alarmOn = this.raid;
      this.dz = { lv: 0, big: null, dive: null, gone: false };
      this.shadowT = L2.shadow.every * 0.5;
      // 수정 지시서 13: 공습 판 위험 연출 — 조준 · 폭격 컷인 · 경보 · 번지는 불
      const RD = this.P.raid;
      this.hz = RD.ids.indexOf(st.id) >= 0 ? {
        moveNo: 0, aim: null, aimAt: Infinity, prev: [], bombs: 0, cut: null, hang: null, fx: [], heart: 0, ended: false, // 수정 지시서 14: 조준은 큰 공습 ④부터 (예전 13: aimAt 3번째 이동)
        fire: RD.fire.ids.indexOf(st.id) >= 0, fireAt: Infinity, fireNext: null, // 불은 폭탄 자리에서만 시작 (예전 13: fireAt 2번째 이동)
        bigN: 0, seq: null, rub: 0, sf: [0, 1, 2].map(() => ({ v: 0, on: false, age: 0 })), // 큰 공습 수 · 공습 진행 · 잔해 그림 번호 · 장면 불 3곳
      } : null;
      if (this.hz) this.bd.cellLook = (ctx, k, x, y, cs, t) => this.drawCellLook(ctx, k, x, y, cs, t);
      this.setupScene();
    }
    // ---------- 장면 좌표 ----------
    get lrLayout() { return L2.LR[this.who]; }
    get lift() { return L2.TB[this.who].lift; }
    get scene() { return this.lr ? this.lrLayout.scene : L2.TB.scene; }
    // 그림 비율 (fx, fy) → 화면
    toScreen(fx, fy) {
      if (this.lr) {
        const G = this.lrLayout, s = G.scene, k = s.h / IMG_H, wf = s.w / (IMG_W * k), x0 = G.crop - wf / 2;
        return { x: s.x + (fx - x0) / wf * s.w, y: s.y + fy * s.h, k: s.h / IMG_H };
      }
      const H = 360 * IMG_H / IMG_W;
      return { x: fx * 360, y: -this.lift + fy * H, k: 360 / IMG_W };
    }
    // 배경 그림 한 장 (좌우: 높이를 장면 칸에 맞추고 가운데 띠만, 상하: 가로 360에 맞추고 위로 올려)
    drawBgImg(ctx, name, a) {
      const im = HG.img(name); if (!im || a <= 0) return;
      ctx.save(); ctx.globalAlpha = a;
      if (this.lr) {
        // 그림 전체를 그리고 장면 칸으로 잘라 보임 (수정 지시서 11: 깬 뒤 화면 전체로 커질 때 옆이 보여야 해서. 예전: 가운데 띠만 잘라 그림 — 칸 안 모양은 같음)
        const G = this.lrLayout, s = G.scene, fullW = s.h * im.width / im.height, cv = HG.scene.small(im, fullW);
        const x0 = G.crop - s.w / fullW / 2;
        ctx.drawImage(cv, s.x - x0 * fullW, s.y, fullW, s.h);
      } else {
        const H = 360 * im.height / im.width;
        ctx.drawImage(HG.scene.small(im, 360), 0, -this.lift, 360, H);
      }
      ctx.restore();
    }
    // 인물 크기: 원본 픽셀 × 배율
    figH(name, scale) { return (SRC_H[name] || 400) * scale; }

    setupScene() {
      const id = this.st.id, who = this.who, H = L2.hero[who];
      this.heroScale = H.h / SRC_H[H.idle];
      const R = RAID[id];
      this.hero = { x: H.x, foot: H.foot, img: R ? R.hero[0] : WORK[who].idle, flip: false, anim: null, q: 0 };
      if (R && R.hero.length > 1) this.hero.loop = { frames: R.hero, t: R.walkT || 0.3, i: 0, c: 0 };
      if (R && R.hero[0] === 'daon2_shout' && who === 'daon') this.hero.flip = true; // 왼쪽 일꾼들을 보고 외침 (정함)
      this.crowds = [];
      const add = (img, o) => { if (!img) return null; const C = L2.crowd[CROWD_OF(img)], sc = C.h / SRC_H[C.ref]; const c = Object.assign({ img, x: C.x, foot: C.foot, scale: sc, a: 1, flip: false }, o); this.crowds.push(c); return c; };
      this.pile = null; // 4단계 나: 판단 판 잔해 더미 (조각 수 = 판의 잔해 수)
      const RB = L2.rubble[id];
      if (RB && this.kind === 'judge' && HG.has('rubble_' + RB.set + '_1')) { this.pile = []; for (let i = 0; i < this.total; i++) this.addPiece(); }
      const RS = L2.rescue[id];
      this.people = null;
      if (RS && HG.has(RS.set + '_1_stand')) { // 수정 지시서 11 2단계: 투명한 무리 대신 한 사람씩 (그림이 없으면 예전 방식)
        this.people = RS.stand.map(([x, foot], i) => {
          const base = RS.set + '_' + (i + 1), H = RS.kids.indexOf(i + 1) >= 0 ? L2.rescue.h.kid : L2.rescue.h.adult;
          return { base, x, foot, scale: H / SRC_H[base + '_stand'], img: base + '_stand', flip: false, st: 'stand', path: null, t: 0 };
        });
      } else if (R) {
        this.crowdMain = add(R.crowd);
        if (R.extra) add(R.extra, L2.spot.stretcher);
        if (R.safe) this.safe = add(R.safe, this.safeSpot(R.safe), { a: 0 });
        if (R.safe) this.safe.a = 0;
        if (R.safeOnly) add(R.safeOnly, this.safeSpot(R.safeOnly));
      } else {
        this.crowdMain = add(BUILD_CROWD[who]);
        if (id === 11) add('site_neighbors', L2.spot.neighbors); // 11판: 이웃들이 구경 온다
      }
    }
    safeSpot(img) {
      if (img === 'site_safe') return L2.spot.siteSafe;
      if (img === 'hosp_huddle') return L2.spot.hospHuddle;
      if (img === 'friends_hide') return L2.spot.friendsHide;
      return {};
    }

    // ---------- 목표 ----------
    done() { return this.kind === 'rescue' ? this.saved : Math.min(this.got, this.total); }
    goalDone() { return this.done() >= this.total; }
    movesLeft() { return Math.max(0, this.S.moves - this.used); }
    judge() {
      if (this.goalDone()) return 'win';
      if (this.movesLeft() <= 0 && !this.bd.busy && !this.jobs.length && !this.flies.length) return 'fail'; // 날아가는 블록이 닿을 때까지 기다림
      return null;
    }
    // 미션 안내(목표 이름표·강조·날아가는 아이콘)에 넘기는 것
    missionDef() {
      const T = HG.text.p2, self = this, st = this.st;
      const M = T.mission.kind[this.kind];
      // '{블록}을'은 블록 이름 받침에 맞춰 을/를 (사용자 결정 2026-12-11: 자재를·부품을·의료를·에너지를)
      const U = T.unit[st.block], c = U.charCodeAt(U.length - 1), obj = U + (c >= 0xac00 && c <= 0xd7a3 && (c - 0xac00) % 28 ? '을' : '를');
      const fill = (s) => s.split('{블록}을').join(obj).split('{블록}').join(U).split('{n}').join(self.total).split('{a}').join(self.done());
      return {
        icon: this.kind === 'judge' ? 'debris_1_whole' : 'block_' + st.block, // 카드 목표 줄 아이콘: 모을 블록(판단 판은 잔해) — 정함
        nums: () => [self.done(), self.total],
        progress: () => self.kind === 'rescue' ? self.got : self.done(),
        cells: (p) => {
          const bd = p.board, out = [];
          for (let r = 0; r < bd.R; r++) for (let c = 0; c < bd.C; c++) {
            const k = bd.grid[r][c];
            if (self.kind === 'judge' ? k.debris > 0 : (k.b && !k.b.sp && !k.debris && k.b.color === st.block)) out.push([r, c]);
          }
          return out;
        },
        flyOn: () => null, // 수정 지시서 11: 목표 띠가 아니라 장면 속으로 날아감 (이 모드가 직접 그림). 예전: 주인공 블록·잔해가 목표 띠로
        // 목표 띠: "목표  짓는 이름  이름표" (수정 30: stageHelp 이름 우선 사용, 예비로 T.name)
        label: () => [T.goal, (HG.text.stageHelp?.[st.id]?.name) || T.name[st.id], fill(M.label)],
        // 지시서3: 임무 카드 · 강조 말풍선(종류 첫 판만) · 실패 창 팁 · 얼마나 가까웠나
        card: () => ({ goal: T.mission.goal[st.id], goalSub: fill(M.goalSub), fail: fill(M.fail), failSub: fill(M.failSub) }),
        bubble: T.mission.bubbleAt.indexOf(st.id) >= 0 ? fill(M.bubble) : null,
        tip: () => fill(M.tip),
        near: () => fill(M.near),
        labelAt: this.lr ? { x: this.lrLayout.col, y: L2.LR.band.y, w: L2.LR.colW, h: L2.LR.band.h } : null,
        // 수정 지시서 11 + 3부 2장 13장: 2부 1장 목표 띠도 블록 그림 + 숫자로 표시 (판단 판은 잔해 그림)
        badge: (ctx, x, y, s) => this.kind === 'judge' ? drawBadge(ctx, 'debris', x, y, s, true) : HG.drawFit(ctx, HG.img('block_' + st.block), x, y, s, s),
        drawGoalBand: this.kind === 'judge' ? null : (ctx, R) => {
          if (!HG.goalDraw) return;
          const n = this.kind === 'rescue' ? Math.round(self.total * self.S.per) : self.total; // 구하기 판도 모은 블록 수로 (임무 카드와 같은 숫자, 수정 44)
          const txt = (this.kind === 'rescue' ? Math.min(self.got, n) : self.done()) + '/' + n;
          HG.goalDraw.drawGoalItems(ctx, R, [{ icon: st.block, text: txt }]);
        },
        people: this.kind === 'rescue' ? () => [self.saved, self.total] : null,
        person: (ctx, x, y, s, on) => drawBadge(ctx, 'person', x, y, s, on),
      };
    }
    badgeKind() { const B = L2.badge; return B[this.st.id] || (this.kind === 'build' ? B.build[this.who] : B[this.kind]);
    }

    // ---------- 판 신호 ----------
    onBoard(name, d) {
      if (this.frozen) return;
      const st = this.st;
      if (name === 'swapOk') { this.used++; this.movePop = 1; this.minus.push({ k: 0 }); if (this.hz) this.hzMove(); } // 수정 지시서 10: 숫자 커짐 + "−1" (이동 수가 실제로 줄 때만) · 13: 조준 숫자·심장 박동
      if (this.hz && name === 'clear') this.hzClear(d.r, d.c); // 수정 지시서 13: 조준 칸이 터지면 피함
      if (this.hz && name === 'fireOut') this.hzSteam(d.r, d.c);
      // 수정 지시서 11: 주인공 블록(판단 판은 잔해)은 장면으로 날아가고, 닿는 순간 숫자가 오른다. 예전: 'match'에 일하는 동작, 'clear'에 바로 collect
      if (name === 'clear' && this.kind !== 'judge' && d.color === st.block) this.launch('block_' + st.block, d);
      if (name === 'debrisBreak' && this.kind === 'judge') this.launch('debris_1_whole', d);
    }
    // 아직 모을 수 있는 양 (날아가는 중인 것까지 셈)
    needMore() { return this.got + this.pend < (this.kind === 'rescue' ? this.total * this.S.per : this.total); }
    launch(img, d) {
      if (!this.needMore()) return;
      const F = this.P.fly, b = HG.layout.board;
      this.pend++;
      const to = this.flyTarget(d);
      const live = this.flies.filter((f) => f.k < 1 && (!this.splitFlights || f.x1 === to.x));
      if (live.length >= F.max) { live[live.length - 1].n++; return; } // 한꺼번에 많이: 아이콘은 4개만, 숫자는 모은 만큼
      const delay = Math.max(0, this.flyNext - this.t); this.flyNext = this.t + delay + F.gap;
      this.flies.push({ img, x0: b.x + (d.c + 0.5) * b.cell, y0: b.y + (d.r + 0.5) * b.cell, x1: to.x, y1: to.y, k: 0, delay, n: 1 });
    }
    // 날아갈 곳 (화면 좌표)
    flyTarget() {
      const st = this.st, T = L2.flyTo, h = this.hero;
      if (this.kind === 'build') {
        const k = (this.got + this.pend) / this.total, m = /^build_(\w+)_(\d)$/.exec(st.bg[k <= 0.5 ? 1 : 2] || '');
        if (m) { const R = L2.sparkle[m[1]][+m[2] - 1]; return this.toScreen((R[0] + R[1]) / 2, (R[2] + R[3]) / 2); }
      }
      if (T[st.id]) return this.toScreen(T[st.id][0], T[st.id][1]);
      if (this.kind === 'judge' && this.pile && this.pile.length) { const p = this.pile[Math.max(0, this.pile.length - this.pend)]; return { x: p.x, y: p.foot - p.h / 2 }; } // 치울 조각 (위에서부터)
      if (this.kind === 'judge') { const s = this.scene, dir = h.x < s.x + s.w / 2 ? 1 : -1; return { x: h.x + dir * T.front.dx, y: h.foot - T.front.dy }; }
      if (this.people) { const p = this.people[Math.min(this.people.length - 1, Math.floor((this.got + this.pend) / this.S.per))]; return this.gaugeAt(p); } // 지금 구하는 사람 머리 위 게이지
      return { x: h.x, y: h.foot - this.figH(L2.hero[this.who].idle, this.heroScale) * T.chest };
    }
    // 아이콘이 장면에 닿음: 빛 조각 · 소리 · 주인공 동작 · 숫자
    arrive(f) {
      this.pend -= f.n;
      const B = this.P.fly.burst;
      for (let i = 0; i < B.n; i++) this.bursts.push({ x: f.x1, y: f.y1, a: (i / B.n + Math.random() * 0.1) * Math.PI * 2, t: 0 });
      HG.sfx.play(ARRIVE_SFX[this.who]);
      if (this.kind === 'judge') {
        this.got += f.n;
        for (let i = 0; i < f.n; i++) this.removePiece();
        const R = RAID[this.st.id];
        if (R && R.shout) this.heroFlash(R.shout, 0.8);
        this.checkStage();
        return;
      }
      this.work();
      for (let i = 0; i < f.n; i++) this.collect();
    }
    collect() {
      if (this.goalDone()) return;
      this.got++;
      if (this.kind === 'rescue') {
        const n = Math.min(this.total, Math.floor(this.got / this.S.per));
        while (this.saved < n) { this.saved++; this.rescueOne(); }
      }
      this.checkStage();
    }
    progressK() { return this.total ? this.done() / this.total : 0; }
    checkStage() {
      const k = this.progressK();
      if (k >= 0.5 && this.stageNo < 1) { this.toStage(1); if (this.kind !== 'rescue') this.midSay(); } // 수정 지시서 11: 50% 반응 (짓기 판은 그림이 바뀌는 순간)
      if (k >= 1 && this.stageNo < 2) this.toStage(2);
    }
    // 50%·100%: 배경을 다음 그림으로 0.6초 동안 서서히 (앞 그림 위에 투명도 0 → 1). 퍼즐 입력은 막지 않음
    toStage(i) {
      this.stageNo = i;
      const name = this.st.bg[i]; if (!name || name === this.bgCur) return;
      if (this.bgNext) { this.bgCur = this.bgNext; }
      this.bgNext = name; this.mix.v = 0;
      this.tw.to(this.mix, { v: 1 }, this.P.stageT).then(() => { if (this.bgNext === name) { this.bgCur = name; this.bgNext = null; this.mix.v = 0; } });
      const m = /^build_(\w+)_(\d)$/.exec(name);
      if (m) { // 짓기 단계: 새로 생긴 자리에 반짝임 + 인물 동작
        this.sparkle(L2.sparkle[m[1]][+m[2] - 1]);
        HG.sfx.play('make'); HG.sfx.play('chime');
        const W = WORK[this.who];
        if (W.stage) this.heroFlash(W.stage, 0.7);
      } else { // 공습 그림으로 (15·21·24판 100%)
        HG.sfx.play('rumble'); this.shake(3, 0.4);
        if (this.st.id === 24) { HG.sfx.play('drag'); this.tw.wait(0.5).then(() => HG.sfx.play('clank')); } // 셔터가 끝까지 내려옴
      }
    }
    // 50% 반응 한 줄: 말풍선 1.5초, 퍼즐은 멈추지 않음 (구하기 판은 첫 사람을 구했을 때). 다 채운 순간이면 끝 대화로 넘어가므로 띄우지 않음
    midSay() {
      const m = HG.text.p2.mid[this.st.id];
      if (!m || this.midDone || this.goalDone()) return;
      this.midDone = true; this.say2(m, this.P.talk.midT, false);
    }
    sparkle(R) {
      const P = this.P.spark, n = Math.round(rnd(P.n[0], P.n[1] + 0.99));
      const a = this.toScreen(R[0], R[2]), b = this.toScreen(R[1], R[3]);
      for (let i = 0; i < n; i++) this.sparks.push({ x: rnd(a.x, b.x), y: rnd(a.y, b.y), t: 0, T: P.t * rnd(0.75, 1.1), delay: rnd(0, 0.25), s: rnd(P.size[0], P.size[1]), rot: rnd(0, 1) });
    }
    // 블록이 터질 때 일하는 동작 한 번 (두 그림 0.25초씩). 하는 중이면 한 번 더 예약
    work() {
      if (RAID[this.st.id]) return;
      const h = this.hero, W = WORK[this.who];
      if (h.anim) { h.q = Math.min(1, h.q + 1); return; }
      let frames = W.frames;
      if (W.alt) { this.altI = ((this.altI || 0) + 1) % W.alt.length; frames = W.alt[this.altI]; }
      const T = this.P.workT;
      h.anim = { frames: frames.length > 1 ? frames : [frames[0], frames[0]], t: 0, T, i: 0 };
      h.img = h.anim.frames[0];
    }
    heroFlash(img, dur) { const h = this.hero; h.anim = { frames: [img], t: 0, T: dur, i: 0 }; h.img = img; h.q = 0; }
    heroBase() {
      const R = RAID[this.st.id];
      if (!R) return WORK[this.who].idle;
      if (R.halfHero && this.progressK() >= 0.5) return R.halfHero;
      return this.hero.loop ? this.hero.loop.frames[this.hero.loop.i] : R.hero[0];
    }
    // 구하기: 한 명(무리)이 무리 자리에서 안전한 곳으로 옮겨 감
    rescueOne() {
      const R = RAID[this.st.id]; if (!R) return;
      HG.sfx.play('unlock'); HG.haptic.play('unlock');
      if (this.saved === 1) this.midSay(); // 수정 지시서 11: 첫 사람을 구했을 때 반응
      if (this.people) { this.runPerson(this.people[this.saved - 1], this.saved - 1); return; }
      const k = this.saved / this.total;
      if (R.guard) { // 24판: 엔진이 셔터를 내려 후배들을 지킨다 — 무리 쪽 반짝임 + 셔터 덜컹
        const c = this.crowdMain; this.sparkleAt(c.x, c.foot - 40, 40, 30); this.shake(2, 0.2); HG.sfx.play('clank');
        return;
      }
      if (this.crowdMain && this.safe) {
        const c = this.crowdMain, s = this.safe;
        const g = { img: c.img, x: c.x, foot: c.foot, scale: c.scale * 0.8, a: 0.9, k: 0, x1: s.x, f1: s.foot };
        this.ghosts.push(g);
        this.tw.to(g, { k: 1 }, 0.7, { ease: 'inOutQuad' }).then(() => { this.ghosts.splice(this.ghosts.indexOf(g), 1); this.sparkleAt(s.x, s.foot - 20, 30, 16); });
        this.tw.to(c, { a: Math.max(0.15, 1 - k) }, 0.5);
        this.tw.to(s, { a: Math.min(1, k + 0.15) }, 0.7);
      }
    }
    // 한 사람이 뛰기 그림으로 0.8초 동안 안전한 곳까지 (거쳐 가는 곳 포함, 같은 빠르기), 닿으면 웅크린 그림으로 남음
    runPerson(p, i) {
      const RS = L2.rescue[this.st.id], pts = [[p.x, p.foot]];
      for (const v of RS.via) pts.push(v);
      pts.push(RS.safe[i]);
      const seg = []; let len = 0;
      for (let j = 1; j < pts.length; j++) { const a = pts[j - 1], b = pts[j]; if (!a || !b) continue; const d = Math.hypot(b[0] - a[0], b[1] - a[1]); seg.push({ a, b, d0: len, d }); len += d; }
      p.path = { seg, len }; p.t = 0; p.st = 'run';
      this.heroFlash(GUIDE[this.who], L2.rescue.runT);
    }
    gaugeAt(p) { return { x: p.x, y: p.foot - this.figH(p.base + '_stand', p.scale) - L2.rescue.gauge.gap }; }
    stepPeople(dt) {
      const RS = L2.rescue;
      for (const p of this.people) {
        if (p.st !== 'run') continue;
        p.t += dt;
        const k = Math.min(1, p.t / RS.runT), d = k * p.path.len;
        const s = p.path.seg.find((q) => d <= q.d0 + q.d) || p.path.seg[p.path.seg.length - 1];
        const e = s.d ? (d - s.d0) / s.d : 1;
        p.x = s.a[0] + (s.b[0] - s.a[0]) * e; p.foot = s.a[1] + (s.b[1] - s.a[1]) * e;
        if (s.b[0] !== s.a[0]) p.flip = s.b[0] < s.a[0]; // 그림은 오른쪽을 봄: 왼쪽으로 뛰면 뒤집음
        p.img = p.base + (Math.floor(p.t / RS.frameT) % 2 ? '_run_2' : '_run_1');
        if (k >= 1) { p.st = 'safe'; p.img = p.base + '_safe'; p.flip = false; this.sparkleAt(p.x, p.foot - 20, 18, 12); }
      }
    }
    drawPeople(ctx, which) {
      const list = this.people.filter((p) => (which === 'back' ? p.st === 'stand' : p.st !== 'stand')).sort((a, b) => a.foot - b.foot);
      for (const p of list) HG.scene.drawFig(ctx, p.img, p.x, p.foot, this.figH(p.img, p.scale), p.flip, 1);
      if (which !== 'back' || this.saved >= this.total) return;
      // 맨 앞 사람 머리 위 놋쇠 게이지 (30×5, 유리색 바탕) — 블록이 닿을 때마다 찬다
      const G = L2.rescue.gauge, K = HG.ui.T.color, D = HG.ui.draw, p = this.people[this.saved], c = this.gaugeAt(p);
      const f = clamp((this.got - this.saved * this.S.per) / this.S.per, 0, 1), x = c.x - G.w / 2, y = c.y - G.h / 2;
      ctx.save();
      D.rr(ctx, x - 1.5, y - 1.5, G.w + 3, G.h + 3, 3); ctx.fillStyle = K.line; ctx.fill();
      D.rr(ctx, x, y, G.w, G.h, 2); ctx.fillStyle = D.rgba(K.glass, 0.95); ctx.fill();
      if (f > 0) { D.rr(ctx, x, y, G.w * f, G.h, 2); ctx.fillStyle = K.brassLight; ctx.fill(); }
      D.rr(ctx, x - 0.5, y - 0.5, G.w + 1, G.h + 1, 2.5); ctx.lineWidth = 1.2; ctx.strokeStyle = K.brass; ctx.stroke();
      ctx.restore();
    }
    // ---------- 4단계 나: 장면 속 잔해 더미 ----------
    // 조각 자리: 아래 줄부터 perRow, perRow-1 … (최소 2)개씩 쌓음. 새 조각은 맨 위에
    pieceAt(i) {
      const RB = L2.rubble, R = RB[this.st.id];
      let row = 0, left = i, cnt = RB.perRow;
      while (left >= cnt) { left -= cnt; row++; cnt = Math.max(2, cnt - 1); }
      const x = R.x + (left - (cnt - 1) / 2) * RB.dx + (row % 2 ? RB.dx * 0.25 : 0);
      return { x, foot: R.foot - row * RB.dy };
    }
    addPiece() {
      const RB = L2.rubble, R = RB[this.st.id], i = this.pile.length, name = 'rubble_' + R.set + '_' + (((i * 5 + 2) % 6) + 1), im = HG.img(name);
      const w = RB.piece * (0.85 + ((i * 7) % 5) * 0.06), h = im ? w * im.height / im.width : w * 0.7, at = this.pieceAt(i);
      this.pile.push({ name, x: at.x, foot: at.foot, w, h, flip: i % 3 === 1, a: 0, k: 1 });
      this.tw.to(this.pile[i], { a: 1 }, 0.25);
    }
    removePiece() {
      if (!this.pile || !this.pile.length) return;
      const p = this.pile.pop(), RB = L2.rubble;
      this.puffs.push({ x: p.x, y: p.foot - p.h * 0.4, w: p.w * 1.8, t: 0, name: 'rubble_dust_' + ((this.pile.length % 3) + 1) });
      HG.sfx.play('crack');
    }
    drawPile(ctx) {
      for (const p of this.pile) { const im = HG.img(p.name); if (!im) continue; ctx.save(); ctx.globalAlpha = p.a; ctx.translate(p.x, p.foot - p.h / 2); if (p.flip) ctx.scale(-1, 1); ctx.drawImage(HG.scene.small(im, p.w), -p.w / 2, -p.h / 2, p.w, p.h); ctx.restore(); }
      const T = L2.rubble.puffT;
      for (const f of this.puffs) { const im = HG.img(f.name); if (!im) continue; const k = f.t / T, w = f.w * (0.6 + 0.6 * k), h = w * im.height / im.width; ctx.save(); ctx.globalAlpha = 0.9 * (1 - k); ctx.drawImage(HG.scene.small(im, w), f.x - w / 2, f.y - h / 2 - 6 * k, w, h); ctx.restore(); }
    }
    // 다 치우면 주인공이 길을 지나 목적지 쪽으로 1초 걸어감 (그 뒤 장면 크게)
    walkHero() {
      const R = L2.rubble[this.st.id], h = this.hero;
      h.loop = null; h.anim = null;
      this.walk = { x0: h.x, x1: R.walkTo, foot: h.foot, t: 0, T: L2.rubble.walkT, frames: WALK[this.who] || null, idle: L2.hero[this.who].idle };
      return this.tw.wait(L2.rubble.walkT).then(() => { const w = this.walk; this.walk = null; h.x = w.x1; h.foot = w.foot; this.wonHero = w.idle; h.img = w.idle; });
    }
    // ---------- 수정 지시서 13: 공습 판 위험 연출 (조준 → 폭격 · 컷인 · 경보 · 번지는 불) ----------
    hzCellOk(r, c) { const k = this.bd.cell(r, c); return !!(k && k.b && !k.debris && !k.fire && !k.lock); }
    aimCells(a) { return [[a.r, a.c], [a.r, a.c + 1], [a.r + 1, a.c], [a.r + 1, a.c + 1]]; }
    inAim(r, c) { const a = this.hz.aim; return !!a && !a.done && r >= a.r && r <= a.r + 1 && c >= a.c && c <= a.c + 1; }
    // 블록을 한 번 옮김: 조준 숫자 -1 (0이면 폭격 대기), 남은 5 이하면 심장 박동
    hzMove() {
      const H = this.hz, a = H.aim;
      H.moveNo++;
      if (a && !a.done && a.n > 0) {
        a.n--; a.pop = 1; HG.sfx.play('beep');
        if (a.n <= 0) a.fire = true;
      }
      if (this.movesLeft() <= this.P.raid.warn) { H.heart = 1; HG.Tension.heart(); }
    }
    // 판이 쉬는 때에: 폭격 · 공습(큰/작은) · 불 번지기
    // 수정 지시서 14: 조준·불·잔해는 공습으로만 생김 (예전 13: 3번째 이동 뒤 저절로 조준, 2번째 이동 뒤 저절로 불)
    hzStep(dt, active) {
      const H = this.hz, RD = this.P.raid;
      if (H.heart > 0) H.heart = Math.max(0, H.heart - dt / 0.45);
      if (H.aim && H.aim.pop > 0) H.aim.pop = Math.max(0, H.aim.pop - dt / RD.aim.popT);
      for (const f of H.fx) f.t += dt;
      H.fx = H.fx.filter((f) => f.t < f.T);
      this.sceneFireStep(dt);
      if (!active || H.seq || H.cut || H.ended || this.bd.busy || this.goalDone()) return;
      const a = H.aim;
      if (a && a.fire && !a.done) {
        if (this.movesLeft() <= 0) { a.done = true; this.hangGone(false, a); H.aim = null; return; } // 마지막 이동이면 폭격 없이 끝 (판 결과가 먼저)
        this.bomb(); return;
      }
      if (this.movesLeft() <= 0) return;
      if (this.bigDue()) { this.startRaid('big'); return; }
      // 작은 공습: 조준이 끝나고 4번 이동 뒤. 다음 2번 이동 안에 큰 공습이 오면 건너뜀. 남은 이동이 조준 숫자보다 적으면 하지 않음
      if (!a && H.moveNo >= H.aimAt && this.untilBig() > RD.small.skip && this.movesLeft() >= this.aimN()) { this.startRaid('small'); return; }
      if (H.fire && H.moveNo >= H.fireAt) this.fireTick();
    }
    aimN() { const A = this.P.raid.aim; return A.n[this.st.id] || A.n0; }
    // 큰 공습: 2번째 이동 뒤 · 남은 이동이 처음 이동 수의 절반(내림) 이하가 된 다음 이동 뒤
    halfLeft() { return Math.floor(this.S.moves / 2) - 1; }
    bigDue() { const H = this.hz; return H.bigN === 0 ? H.moveNo >= this.P.raid.big.first : H.bigN === 1 && this.movesLeft() <= this.halfLeft(); }
    untilBig() { const H = this.hz; return H.bigN === 0 ? this.P.raid.big.first - H.moveNo : H.bigN === 1 ? this.movesLeft() - this.halfLeft() : Infinity; }
    outdoor() { return this.P.raid.rubble[this.st.id] !== 'indoor'; }
    // 판이 장면 오른쪽에 있으면(다온) 적기 길을 좌우로 뒤집음 (정함)
    mirror() { return this.lr && this.lrLayout.col > this.lrLayout.scene.x; }
    boardBox() { const b = HG.layout.board; return { x: b.x, y: b.y, w: this.bd.C * b.cell, h: this.bd.R * b.cell, cs: b.cell }; }
    // 공습 시작: 판을 잠금 (블록이 움직이지 않고 이동 수도 줄지 않음)
    startRaid(kind) {
      const H = this.hz, bd = this.bd;
      bd.busy = true; bd.setSel(null); bd.clearHint();
      const first = kind === 'big' && H.bigN === 0;
      const drop = !H.aim && this.movesLeft() >= this.aimN(); // 이미 조준이 있거나 남은 이동이 모자라면 ④ 건너뜀
      if (kind === 'big') H.bigN++;
      const ph = kind === 'big' ? ['warn', 'pass'].concat(first ? ['cut'] : [], ['bomb'], drop ? ['drop'] : []) : ['drop'];
      H.seq = { kind, ph, i: -1, t: 0, T: 0, fast: 1, say: null, sayT: 0, hit: false, smokeT: 0 };
      if (kind === 'small') HG.sfx.play('sirenShort');
      this.seqNext();
    }
    seqNext() {
      const H = this.hz, S = H.seq, B = this.P.raid.big, Z = L2.hz, T = HG.text.p2raid, who = this.who;
      if (!S) return;
      S.i++; S.t = 0;
      const ph = S.ph[S.i];
      if (!ph) { this.seqEnd(); return; }
      if (ph === 'warn') { S.T = B.warnT; HG.sfx.play('sirenBig'); S.say = T.warn[who]; S.sayT = 0; }
      if (ph === 'pass') {
        S.T = B.passT; HG.sfx.play('rumble'); this.shake(B.passShake[0], B.passShake[1]); S.say = T.shout[who].join(' '); S.sayT = 0;
        const P = Z.pass, n = Math.round(rnd(P.lines[0], P.lines[1] + 0.99));
        S.lines = []; for (let i = 0; i < n; i++) S.lines.push({ off: rnd(-48, 48), back: rnd(20, 70), len: rnd(P.lineLen[0], P.lineLen[1]) });
      }
      if (ph === 'cut') { S.T = Infinity; this.raidCutin(B.cutT).then(() => { if (this.hz.seq === S) this.seqNext(); }); }
      if (ph === 'bomb') { S.T = B.bombT; S.targets = this.bombTargets(); S.hit = false; HG.sfx.play('swish'); }
      if (ph === 'drop') {
        S.T = B.dropT; S.say = null; S.spot = this.pickAim(); S.smokeT = 0;
        if (!S.spot) S.T = 0; else HG.sfx.play('drone');
      }
    }
    seqStep(dt) {
      const H = this.hz, S = H.seq, B = this.P.raid.big;
      if (!S || S.T === Infinity) return;
      S.t += dt * S.fast; S.sayT += dt;
      const ph = S.ph[S.i];
      if (ph === 'bomb' && !S.hit && S.t >= B.release + B.fallT) this.bombHit();
      if (ph === 'drop' && S.spot) { // 지나간 길에 회색 연기
        const D = L2.hz.drop.smoke; S.smokeT += dt * S.fast;
        while (S.smokeT >= D.every) { S.smokeT -= D.every; const p = this.dropPos(Math.min(1, S.t / S.T)); H.fx.push({ kind: 'smoke', x: p.x, y: p.y, t: 0, T: B.smokeT }); }
      }
      if (S.t >= S.T) { if (ph === 'drop') this.dropLand(); if (ph === 'bomb' && !S.hit) this.bombHit(); this.seqNext(); }
    }
    seqEnd() {
      const H = this.hz, bd = this.bd;
      H.seq = null;
      if (!H.aim && (H.aimAt === Infinity || H.moveNo >= H.aimAt)) H.aimAt = H.moveNo + this.P.raid.aim.gap; // 수정 60: 떨어질 2×2 자리가 없어 그냥 끝난 작은 공습은 바로 다시 시작하지 않고 몇 수 뒤로 (끝없이 되풀이되어 판이 멈추던 것)
      // ④ 없이 끝난 첫 공습: 그 뒤부터 작은 공습을 셈 (정함)
      bd.afterMove().then(() => { bd.busy = false; }); // 맞출 수가 없으면 섞기
    }
    // ③ 폭탄 목표 칸: 판 아래 8줄 안, 조준 칸·잔해·불·잠금·특수 블록은 피함. 칸끼리 붙지 않게 (정함)
    bombTargets() {
      const bd = this.bd, B = this.P.raid.big, n = B.cells[this.st.id] || 2, cand = [], out = [];
      for (let r = Math.max(0, bd.R - B.rows); r < bd.R; r++) for (let c = 0; c < bd.C; c++) {
        const k = bd.grid[r][c];
        if (k && k.b && !k.b.sp && !k.debris && !k.fire && !k.lock && !this.inAim(r, c)) cand.push([r, c]);
      }
      for (let i = cand.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [cand[i], cand[j]] = [cand[j], cand[i]]; }
      for (const p of cand) { if (out.length >= n) break; if (out.every((q) => Math.abs(q[0] - p[0]) + Math.abs(q[1] - p[1]) > 1)) out.push(p); }
      for (const p of cand) { if (out.length >= n) break; if (out.indexOf(p) < 0) out.push(p); }
      const indoor = !this.outdoor();
      return out.map(([r, c], i) => ({ r, c, type: indoor && i % 2 === 0 ? 'fire' : 'rubble' })); // 실내: 불 1 + 잔해 1, 실외: 잔해 2 (지시서 표)
    }
    // 폭탄이 닿음: 칸마다 작은 섬광 · 흔들림 · 「쾅! 쾅!」 → 불 또는 잔해. 장면에도 불
    bombHit() {
      const H = this.hz, S = H.seq, bd = this.bd, RD = this.P.raid, B = RD.big, Z = L2.hz, bb = this.boardBox();
      S.hit = true;
      const set = RD.rubble[this.st.id] || 'town', had = this.fireCells().length;
      let n = 0, lit = false, sx = 0, sy = 0;
      for (const t of S.targets) {
        const k = bd.grid[t.r][t.c], x = bb.x + (t.c + 0.5) * bb.cs, y = bb.y + (t.r + 0.5) * bb.cs; sx += x; sy += y;
        H.fx.push({ kind: 'flash', x, y, d: Z.bomb.hitD, t: 0, T: B.hitT });
        if (k.debris || k.lock) continue;
        if (t.type === 'fire') { if (k.b && !k.fire) { k.fire = 1; lit = true; } }
        else { this.toRubble(k, set); n++; }
      }
      if (S.targets.length) H.fx.push({ kind: 'bang2', x: sx / S.targets.length, y: sy / S.targets.length - bb.cs * 0.85, t: 0, T: RD.bomb.bangT });
      this.shake(B.hitShake[0], B.hitShake[1]);
      HG.sfx.play('slam'); HG.sfx.play('boom'); HG.haptic.play('debris');
      if (this.kind === 'judge' && !this.st.fixedGoal) { this.total += n; if (this.pile) for (let i = 0; i < n; i++) this.addPiece(); } // 13과 같음: 판단 판은 목표·장면 더미가 늘어남
      if (lit && !had) H.fireAt = H.moveNo + RD.fire.every; // 불은 폭탄 자리에서만 시작 → 2번 이동마다 번짐
      if (lit || H.fireNext) this.pickFireNext();
      if (this.outdoor()) this.lightOutFire();
      if (bd.sel) bd.setSel(null);
    }
    toRubble(k, set) {
      const bd = this.bd, H = this.hz, old = k.b;
      k.b = null; k.fire = 0; k.debris = k.debrisMax = 1;
      k.look = 'rubble_' + set + '_' + (((H.rub++) * 5 % 6) + 1);
      if (old) { bd.fx.push(old._ghost = { ghost: old }); bd.tw.to(old, { a: 0, s: 0.4 }, 0.2).then(() => { const j = bd.fx.indexOf(old._ghost); if (j >= 0) bd.fx.splice(j, 1); }); }
    }
    // ④ 조준 자리 고르기 (앞 조준 자리 · 불 · 번질 칸은 피함)
    pickAim() {
      const H = this.hz, bd = this.bd, prev = new Set(H.prev.map(([r, c]) => r * 100 + c)), out = [];
      const nf = H.fireNext ? H.fireNext.to[0] * 100 + H.fireNext.to[1] : -1;
      for (let r = 0; r < bd.R - 1; r++) for (let c = 0; c < bd.C - 1; c++) {
        if (this.aimCells({ r, c }).every(([rr, cc]) => this.hzCellOk(rr, cc) && !prev.has(rr * 100 + cc) && rr * 100 + cc !== nf)) out.push({ r, c });
      }
      return out.length ? out[Math.floor(Math.random() * out.length)] : null;
    }
    // ④ 작은 드론 길: 장면 칸 오른쪽 위 → 곡선으로 조준 2×2 가운데
    dropPos(k) {
      const S = this.hz.seq, D = L2.hz.drop, s = this.scene, bb = this.boardBox(), p = S.spot;
      const top = Math.max(s.y, HG.ui.cfg.hud.h + HG.ui.cfg.hud.line);
      const x0 = s.x + s.w + D.from[0], y0 = top + D.from[1], x2 = bb.x + (p.c + 1) * bb.cs, y2 = bb.y + (p.r + 1) * bb.cs;
      const x1 = (x0 + x2) / 2 + (x0 - x2) * 0.15, y1 = Math.min(y0, y2) - D.arc, e = k * k * (3 - 2 * k);
      return { x: (1 - e) * (1 - e) * x0 + 2 * (1 - e) * e * x1 + e * e * x2, y: (1 - e) * (1 - e) * y0 + 2 * (1 - e) * e * y1 + e * e * y2 };
    }
    dropLand() {
      const H = this.hz, S = H.seq, B = this.P.raid.big;
      let p = S.spot; if (!p || H.aim) return;
      if (!this.aimCells(p).every(([r, c]) => this.hzCellOk(r, c))) { p = this.pickAim(); if (!p) return; }
      H.aim = { r: p.r, c: p.c, n: this.aimN(), pop: 0, fire: false, done: false, green: 0, fade: 1 };
      H.hang = { t: 0 };
      this.shake(B.landShake[0], B.landShake[1]); HG.sfx.play('droneHit');
    }
    // 걸려 있던 드론이 터짐: 피했으면 작게 펑, 0이면 크게
    hangGone(big, a) {
      const H = this.hz, X = L2.hz.explode; if (!H.hang) return;
      H.hang = null;
      if (!a) return;
      const bb = this.boardBox();
      H.fx.push({ kind: 'boomImg', x: bb.x + (a.c + 1) * bb.cs, y: bb.y + (a.r + 1) * bb.cs, h: big ? X.big : X.small, t: 0, T: big ? X.bigT : X.smallT });
      HG.sfx.play(big ? 'boom' : 'crack');
    }
    // 블록이 터짐: 조준 칸이면 피함
    hzClear(r, c) {
      const H = this.hz;
      if (!this.inAim(r, c)) return; // 0이 된 뒤라도 폭격 전(같은 이동의 연쇄)에 터지면 피한 것으로 (13에서 정함)
      const a = H.aim, RD = this.P.raid, b = HG.layout.board;
      a.done = true; H.prev = this.aimCells(a); H.aimAt = H.moveNo + RD.aim.gap;
      this.hangGone(false, a); // 수정 지시서 14: 드론이 작게 펑 (예전 13: 맴돌던 무인기가 옆으로 빗나감)
      this.tw.to(a, { green: 1 }, 0.06); this.tw.to(a, { fade: 0 }, RD.aim.dodgeT).then(() => { if (H.aim === a) H.aim = null; });
      H.fx.push({ kind: 'dodge', x: b.x + (a.c + 1) * b.cell, y: b.y + (a.r + 1) * b.cell, t: 0, T: RD.aim.dodgeTextT });
      HG.sfx.play('chime');
    }
    // 0이 됨: 드론이 크게 터지고 → 섬광 · 흔들림 · 쾅 · 먼지 → 2×2 칸이 잔해 (수정 지시서 14: 컷인은 큰 공습 ②로 옮김)
    async bomb() {
      const H = this.hz, a = H.aim, bd = this.bd, RD = this.P.raid, b = HG.layout.board;
      a.done = true; bd.busy = true; bd.setSel(null); bd.clearHint();
      H.bombs++;
      this.hangGone(true, a);
      const cx = b.x + (a.c + 1) * b.cell, cy = b.y + (a.r + 1) * b.cell;
      H.fx.push({ kind: 'flash', x: cx, y: cy, t: 0, T: RD.bomb.flashT });
      H.fx.push({ kind: 'bang', x: cx, y: cy + L2.hz.bang.dy * b.cell * 2, t: 0, T: RD.bomb.bangT });
      this.shake(RD.bomb.shake[0], RD.bomb.shake[1]);
      HG.sfx.play('slam'); HG.haptic.play('debris');
      [1, 2, 3].forEach((i) => this.tw.wait((i - 1) * RD.bomb.dustT / 3).then(() => bd.addFx('rubble_dust_' + i, a.c + 1, a.r + 1, 2.3, RD.bomb.dustT / 3 + 0.12, { s0: 0.8, s1: 1.15, fit: true })));
      const set = RD.rubble[this.st.id] || 'town';
      let n = 0;
      this.aimCells(a).forEach(([r, c]) => { const k = bd.grid[r][c]; if (k.debris || k.lock) return; this.toRubble(k, set); n++; });
      if (this.kind === 'judge' && !this.st.fixedGoal) { this.total += n; if (this.pile) for (let i = 0; i < n; i++) this.addPiece(); } // 수정 지시서 11 4단계 규칙: 판단 판은 목표·장면 더미가 늘어남
      H.prev = this.aimCells(a); H.aimAt = H.moveNo + RD.aim.gap; H.aim = null;
      if (H.fireNext && this.bd.grid[H.fireNext.to[0]][H.fireNext.to[1]].debris) this.pickFireNext();
      await bd.afterMove(); // 맞출 수가 없으면 섞기
      bd.busy = false;
    }
    // 컷인 (누르면 넘어감). 수정 지시서 14: 판의 첫 큰 공습 ② 바로 뒤 0.6초 (예전 13: 첫 폭격 직전 0.8초)
    raidCutin(T) {
      return new Promise((done) => { this.hz.cut = { t: 0, T, done }; HG.sfx.play('alarm'); });
    }
    update(dt, active) {
      const H = this.hz;
      if (H && H.cut) { // 컷인 동안 장면은 느리게, 컷인 시간은 그대로
        const C = H.cut; C.t += dt;
        if (C.t >= C.T) { H.cut = null; C.done(); }
        dt *= this.P.raid.cutin.slow;
      } else if (H && H.seq) this.seqStep(dt);
      super.update(dt, active);
    }
    // ---------- 장면 불 (수정 지시서 14) ----------
    // 실내: 판의 불 칸 수만큼(최대 3) 핌, 줄면 0.3초 동안 작아지며 사라짐. 실외: 큰 공습 ③마다 한 곳 피웠다가 작게 남음
    lightOutFire() { const H = this.hz, f = H.sf.find((q) => !q.on); if (f) { f.on = true; f.age = 0; } }
    sceneFireStep(dt) {
      const H = this.hz, F = L2.hz.sceneFire;
      if (this.outdoor()) { for (const f of H.sf) if (f.on) { f.age += dt; const k = f.age; f.v = k < F.popT ? F.pop * k / F.popT : F.small + (F.pop - F.small) * Math.max(0, 1 - (k - F.popT) / F.settleT); } return; }
      const n = H.ended ? 0 : Math.min(H.sf.length, this.fireCells().length);
      H.sf.forEach((f, i) => { f.v = i < n ? Math.min(1, f.v + dt / F.popT) : Math.max(0, f.v - dt / F.outT); });
    }
    // ---------- 번지는 불 ----------
    fireCells() { const out = []; const g = this.bd.grid; for (let r = 0; r < this.bd.R; r++) for (let c = 0; c < this.bd.C; c++) if (g[r][c].fire) out.push([r, c]); return out; }
    fireOk(r, c) { const k = this.bd.cell(r, c); return !!(k && k.b && !k.b.sp && !k.debris && !k.fire && !k.lock) && !this.inAim(r, c); }
    pickFireNext() {
      const H = this.hz, out = [];
      if (this.fireCells().length >= (this.S.fireMax || this.P.raid.fire.max)) { H.fireNext = null; return; }
      for (const [r, c] of this.fireCells()) for (const [dr, dc] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) if (this.fireOk(r + dr, c + dc)) out.push({ from: [r, c], to: [r + dr, c + dc] });
      H.fireNext = out.length ? out[Math.floor(Math.random() * out.length)] : null;
    }
    // 2번 이동마다 미리 보여 준 칸으로 번짐 (수정 지시서 14: 첫 불은 큰 공습 폭탄 자리)
    fireTick() {
      const H = this.hz, F = this.P.raid.fire, bd = this.bd;
      H.fireAt = H.moveNo + F.every;
      let to = null;
      if (!this.fireCells().length) { H.fireNext = null; return; } // 수정 지시서 14: 저절로 붙지 않음 (예전 13: 다 꺼지면 아래 4줄에서 다시 붙음 — 정함이었음)
      {
        const N = H.fireNext;
        if (N && this.fireOk(N.to[0], N.to[1]) && bd.grid[N.from[0]][N.from[1]].fire) to = N.to;
        else { this.pickFireNext(); if (H.fireNext) to = H.fireNext.to; }
      }
      if (to && this.fireCells().length < (this.S.fireMax || F.max)) { const k = bd.grid[to[0]][to[1]]; k.fire = 1; if (bd.sel) bd.setSel(null); }
      this.pickFireNext();
      if (!bd.findMoves(1).length) { bd.busy = true; bd.afterMove().then(() => { bd.busy = false; }); }
    }
    hzSteam(r, c) { // 불이 꺼짐: 하얀 김
      const b = HG.layout.board, H = this.hz;
      H.fx.push({ kind: 'steam', x: b.x + (c + 0.5) * b.cell, y: b.y + (r + 0.5) * b.cell, t: 0, T: this.P.raid.fire.steamT });
      if (H.fireNext && H.fireNext.from[0] === r && H.fireNext.from[1] === c) this.pickFireNext();
    }
    hzEnd() { // 판을 깸: 불은 모두 꺼지고 조준은 거둠
      const H = this.hz; H.ended = true;
      for (const [r, c] of this.fireCells()) { this.bd.grid[r][c].fire = 0; this.hzSteam(r, c); }
      H.fireNext = null; if (H.aim) { H.aim.done = true; this.hangGone(false, H.aim); H.aim = null; } H.seq = null; // 수정 지시서 14: 걸린 드론은 작게 펑
    }
    // ---------- 그리기 ----------
    // 판 칸: 폭격 잔해 (어두운 회갈색 · 빨간 테두리 · 잔해 그림 90%) / 불 (검붉은 막 · 불꽃 세 겹 · 주황 테두리)
    drawCellLook(ctx, k, x, y, cs, t) {
      const Z = L2.hz;
      if (k.debris > 0 && k.look) {
        const R = Z.rubbleCell;
        ctx.fillStyle = R.bg; ctx.fillRect(x + 1, y + 1, cs - 2, cs - 2);
        ctx.lineWidth = R.borderW; ctx.strokeStyle = R.border; ctx.strokeRect(x + 1.5, y + 1.5, cs - 3, cs - 3);
        HG.drawFit(ctx, HG.img(k.look), x + cs / 2 + k.dx * cs, y + cs / 2, cs * R.img, cs * R.img);
        return;
      }
      const F = Z.fire, w = 1 + 0.07 * Math.sin((t || this.t) * Math.PI * 2 / this.P.raid.fire.wobble + x * 0.07);
      ctx.fillStyle = F.dark; ctx.fillRect(x + 1, y + 1, cs - 2, cs - 2);
      const cx = x + cs / 2, by = y + cs * 0.9;
      const flame = (fw, fh, col) => {
        ctx.beginPath(); ctx.moveTo(cx, by - fh * w);
        ctx.bezierCurveTo(cx + fw * 0.15, by - fh * 0.62 * w, cx + fw * 0.62, by - fh * 0.5, cx + fw * 0.5, by - fh * 0.2);
        ctx.quadraticCurveTo(cx + fw * 0.42, by, cx, by);
        ctx.quadraticCurveTo(cx - fw * 0.42, by, cx - fw * 0.5, by - fh * 0.2);
        ctx.bezierCurveTo(cx - fw * 0.62, by - fh * 0.5, cx - fw * 0.15, by - fh * 0.62 * w, cx, by - fh * w);
        ctx.fillStyle = col; ctx.fill();
      };
      flame(cs * 0.78, cs * 0.8, F.outer); flame(cs * 0.52, cs * 0.56, F.mid); flame(cs * 0.28, cs * 0.32, F.inner);
      ctx.lineWidth = F.borderW; ctx.strokeStyle = F.border; ctx.strokeRect(x + 1, y + 1, cs - 2, cs - 2);
    }
    // 판 위: 번질 곳 화살표 · 조준 · 섬광 · 쾅 · 피했다 · 김
    drawHazards(ctx) {
      const H = this.hz, Z = L2.hz, b = HG.layout.board, cs = b.cell, RD = this.P.raid;
      const N = H.fireNext;
      if (N && !H.ended) { // 다음에 번질 칸: 주황 화살표 (불 칸에서 그 칸 쪽으로, 경계 위)
        const x0 = b.x + (N.from[1] + 0.5) * cs, y0 = b.y + (N.from[0] + 0.5) * cs, dx = N.to[1] - N.from[1], dy = N.to[0] - N.from[0];
        const mx = x0 + dx * cs * 0.5, my = y0 + dy * cs * 0.5, L = cs * 0.22, p = 0.5 + 0.5 * Math.sin(this.t * 6);
        ctx.save(); ctx.globalAlpha = 0.7 + 0.3 * p; ctx.strokeStyle = Z.fire.arrow; ctx.fillStyle = Z.fire.arrow; ctx.lineWidth = 3; ctx.lineCap = 'round';
        ctx.beginPath(); ctx.moveTo(mx - dx * L, my - dy * L); ctx.lineTo(mx + dx * L * 0.6, my + dy * L * 0.6); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(mx + dx * L * 1.3, my + dy * L * 1.3); ctx.lineTo(mx + dx * L * 0.3 - dy * L * 0.7, my + dy * L * 0.3 - dx * L * 0.7); ctx.lineTo(mx + dx * L * 0.3 + dy * L * 0.7, my + dy * L * 0.3 + dx * L * 0.7); ctx.closePath(); ctx.fill();
        ctx.restore();
      }
      const a = H.aim;
      if (a && a.fade > 0) {
        const A = Z.aim, x = b.x + a.c * cs, y = b.y + a.r * cs, cx = x + cs, cy = y + cs;
        const col = a.green > 0 ? Z.green : A.fill, sc = 1 + (RD.aim.pop - 1) * Math.sin(Math.PI * (1 - a.pop)) * (a.pop > 0 ? 1 : 0);
        ctx.save(); ctx.globalAlpha = a.fade;
        ctx.fillStyle = HG.ui.draw.rgba(col, A.fillA); ctx.fillRect(x, y, cs * 2, cs * 2);
        ctx.translate(cx, cy); ctx.scale(sc, sc);
        const R = A.d / 2;
        ctx.strokeStyle = col; ctx.lineWidth = A.w; ctx.beginPath(); ctx.arc(0, 0, R, 0, Math.PI * 2); ctx.stroke();
        ctx.lineWidth = A.innerW; ctx.beginPath(); ctx.arc(0, 0, R * A.inner, 0, Math.PI * 2); ctx.stroke();
        ctx.lineWidth = A.w; ctx.beginPath();
        for (const [ux, uy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { ctx.moveTo(ux * (R - A.tick[0]), uy * (R - A.tick[0])); ctx.lineTo(ux * (R + A.tick[1]), uy * (R + A.tick[1])); }
        ctx.stroke();
        if (H.hang) this.drawRot(ctx, 'drone_s_hit', 0, 0, Z.drop.h, Z.drop.hang * Math.PI / 180, false, 1); // 수정 지시서 14: 조준 원 가운데 12° 기운 채 걸린 드론
        if (!a.green) {
          const Nn = A.num; ctx.translate(0, R); // 수정 지시서 14: 숫자는 드론에 가리지 않게 조준 원 아래쪽 가운데 (예전 13: 원 가운데)
          ctx.beginPath(); ctx.arc(0, 0, Nn.d / 2, 0, Math.PI * 2); ctx.fillStyle = Z.red; ctx.fill();
          ctx.lineWidth = Nn.border; ctx.strokeStyle = HG.ui.T.color.cream; ctx.stroke();
          HG.ui.draw.text(ctx, String(a.n), 0, 0, [Nn.size, 900], '#ffffff', 'center');
        }
        ctx.restore();
      }
      for (const f of H.fx) {
        const k = f.t / f.T;
        if (f.kind === 'smoke') { const D = Z.drop.smoke, r = D.r[0] + (D.r[1] - D.r[0]) * Math.sqrt(k); ctx.save(); ctx.globalAlpha = D.a * (1 - k); ctx.fillStyle = D.col; ctx.beginPath(); ctx.arc(f.x, f.y, r, 0, Math.PI * 2); ctx.fill(); ctx.restore(); continue; }
        if (f.kind === 'boomImg') { this.drawRot(ctx, 'drone_s_explode', f.x, f.y, f.h * (0.8 + 0.4 * k), 0, false, 1 - k * k); continue; }
        if (f.kind === 'flash') {
          const r = f.d ? f.d / 2 * (0.6 + 0.4 * k) : cs * (0.6 + 2.2 * k), g = ctx.createRadialGradient(f.x, f.y, 0, f.x, f.y, r);
          g.addColorStop(0, 'rgba(255,255,255,' + (1 - k) + ')'); g.addColorStop(1, 'rgba(255,255,255,0)');
          ctx.fillStyle = g; ctx.fillRect(f.x - r, f.y - r, r * 2, r * 2);
        } else if (f.kind === 'bang' || f.kind === 'bang2' || f.kind === 'dodge') {
          const B = f.kind === 'bang' ? Z.bang : f.kind === 'bang2' ? Object.assign({}, Z.bang, { size: Z.bomb.bang2.size }) : Z.dodge, str = HG.text.p2raid[f.kind];
          const sc = f.kind !== 'dodge' ? 1 + 0.3 * Math.max(0, 1 - k * 5) : 1, y = f.kind === 'dodge' ? f.y - RD.aim.dodgeRise * k : f.y;
          ctx.save(); ctx.globalAlpha = k > 0.7 ? (1 - k) / 0.3 : 1; ctx.translate(f.x, y); ctx.scale(sc, sc);
          ctx.font = '900 ' + B.size + 'px ' + HG.ui.font; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.lineJoin = 'round';
          ctx.lineWidth = B.lineW * 2; ctx.strokeStyle = B.line; ctx.strokeText(str, 0, 1);
          ctx.fillStyle = B.color || HG.ui.T.color.cream; ctx.fillText(str, 0, 1);
          ctx.restore();
        } else if (f.kind === 'steam') {
          ctx.save(); ctx.globalAlpha = 0.85 * (1 - k); ctx.fillStyle = '#ffffff';
          for (let i = 0; i < 4; i++) { const an = i * 1.7, rr = cs * (0.14 + 0.1 * k); ctx.beginPath(); ctx.arc(f.x + Math.cos(an) * cs * 0.18 * (1 + k), f.y - cs * 0.35 * k + Math.sin(an) * cs * 0.1, rr, 0, Math.PI * 2); ctx.fill(); }
          ctx.restore();
        }
      }
    }
    // 그림 한 장을 가운데 기준으로 돌리거나 뒤집어 그림
    drawRot(ctx, name, x, y, h, rot, flip, a) {
      const im = HG.img(name); if (!im || a <= 0) return;
      const w = h * im.width / im.height;
      ctx.save(); ctx.globalAlpha *= a; ctx.translate(x, y); ctx.rotate(rot || 0); if (flip) ctx.scale(-1, 1);
      ctx.drawImage(HG.scene.small(im, w), -w / 2, -h / 2, w, h); ctx.restore();
    }
    // 흐린 타원 그림자
    blurOval(ctx, x, y, w, h, a) {
      ctx.save(); ctx.translate(x, y); ctx.scale(w / 2, h / 2);
      const g = ctx.createRadialGradient(0, 0, 0, 0, 0, 1); g.addColorStop(0, 'rgba(10,6,8,' + a + ')'); g.addColorStop(0.55, 'rgba(10,6,8,' + a * 0.6 + ')'); g.addColorStop(1, 'rgba(10,6,8,0)');
      ctx.fillStyle = g; ctx.beginPath(); ctx.arc(0, 0, 1, 0, Math.PI * 2); ctx.fill(); ctx.restore();
    }
    // 장면 칸 안 (잘림): 장면 불꽃 · ① 하늘을 지나가는 그림자와 먼 적기 · 「위이이잉…」
    drawRaidScene(ctx) {
      const H = this.hz, Z = L2.hz, s = this.scene;
      const spots = Z.fireSpots[this.bgCur] || [];
      H.sf.forEach((f, i) => { if (f.v > 0.01 && spots[i]) { const p = this.toScreen(spots[i][0], spots[i][1]); this.drawFlame(ctx, p.x, p.y, Z.sceneFire.w * f.v, Z.sceneFire.h * f.v, i); } });
      const S = H.seq; if (!S || S.ph[S.i] !== 'warn') return;
      const W = Z.warn, k = Math.min(1, S.t / S.T), mir = this.mirror();
      const x0 = s.x + s.w + 70, x1 = s.x - 70, x = mir ? x1 + x0 - (x0 + (x1 - x0) * k) : x0 + (x1 - x0) * k;
      const y = s.y + s.h * (W.y[0] + (W.y[1] - W.y[0]) * k);
      const a = Math.min(1, k * 5, (1 - k) * 5);
      this.blurOval(ctx, x, y, W.shadow.w, W.shadow.h, W.shadow.a * a);
      this.drawRot(ctx, 'drone_l_fly', x, y - 4, W.far.h, 0, !mir, W.far.a * a);
      ctx.save(); ctx.globalAlpha = a;
      HG.ui.draw.text(ctx, HG.text.p2raid.wing, clamp(x, s.x + 34, s.x + s.w - 34), y + W.wing.dy, [W.wing.size, 800], W.wing.color, 'center');
      ctx.restore();
    }
    // 코드로 그리는 불꽃 (판 불 칸과 같은 세 겹 모양, 흔들림)
    drawFlame(ctx, cx, by, fw, fh, seed) {
      const F = L2.hz.fire, w = 1 + 0.08 * Math.sin(this.t * Math.PI * 2 / this.P.raid.fire.wobble + seed * 1.7);
      const flame = (ww, hh, col) => {
        ctx.beginPath(); ctx.moveTo(cx, by - hh * w);
        ctx.bezierCurveTo(cx + ww * 0.15, by - hh * 0.62 * w, cx + ww * 0.62, by - hh * 0.5, cx + ww * 0.5, by - hh * 0.2);
        ctx.quadraticCurveTo(cx + ww * 0.42, by, cx, by);
        ctx.quadraticCurveTo(cx - ww * 0.42, by, cx - ww * 0.5, by - hh * 0.2);
        ctx.bezierCurveTo(cx - ww * 0.62, by - hh * 0.5, cx - ww * 0.15, by - hh * 0.62 * w, cx, by - hh * w);
        ctx.fillStyle = col; ctx.fill();
      };
      ctx.save();
      const g = ctx.createRadialGradient(cx, by - fh * 0.4, 0, cx, by - fh * 0.4, fh * 1.1); g.addColorStop(0, 'rgba(255,150,40,0.45)'); g.addColorStop(1, 'rgba(255,150,40,0)');
      ctx.fillStyle = g; ctx.fillRect(cx - fh * 1.1, by - fh * 1.5, fh * 2.2, fh * 2.2);
      flame(fw, fh, F.outer); flame(fw * 0.66, fh * 0.7, F.mid); flame(fw * 0.36, fh * 0.4, F.inner);
      ctx.restore();
    }
    // 판과 장면 위: ② 큰 적기 통과 · ③ 폭탄 · ④ 드론 추락 · 주인공 말풍선
    drawRaidOver(ctx) {
      const H = this.hz, S = H.seq, Z = L2.hz, B = this.P.raid.big; if (!S) return;
      const ph = S.ph[S.i], mir = this.mirror(), mx = (x) => mir ? 360 - x : x, bb = this.boardBox();
      if (ph === 'pass') {
        const P = Z.pass, G = this.lr ? P : P.tb, k = Math.min(1, S.t / S.T), x0 = mx(G.from[0]), x1 = mx(G.to[0]), x = x0 + (x1 - x0) * k, y = G.from[1] + (G.to[1] - G.from[1]) * k;
        this.blurOval(ctx, x, y + P.shadow.dy, P.shadow.w, P.shadow.h, P.shadow.a);
        const vx = x1 - x0, vy = G.to[1] - G.from[1], L = Math.hypot(vx, vy), ux = vx / L, uy = vy / L; // 속도선: 적기 뒤쪽
        ctx.save(); ctx.strokeStyle = 'rgba(255,255,255,' + P.lineA + ')'; ctx.lineWidth = 1.6; ctx.lineCap = 'round';
        for (const l of S.lines) { const bx = x - ux * l.back - uy * l.off, by = y - uy * l.back + ux * l.off; ctx.beginPath(); ctx.moveTo(bx, by); ctx.lineTo(bx - ux * l.len, by - uy * l.len); ctx.stroke(); }
        ctx.restore();
        this.drawRot(ctx, 'drone_l_fly', x, y, P.h, (mir ? 1 : -1) * P.tilt * Math.PI / 180, !mir, 1);
      }
      if (ph === 'bomb') {
        const D = Z.bombDrone, k = Math.min(1, S.t / B.droneT), fx0 = mir ? 1 - D.from[0] : D.from[0], fx1 = mir ? 1 - D.to[0] : D.to[0];
        const dp = (kk) => ({ x: bb.x + bb.w * (fx0 + (fx1 - fx0) * kk), y: bb.y + (D.from[1] + (D.to[1] - D.from[1]) * kk) * bb.h });
        const p = dp(k);
        if (S.t < B.droneT) this.drawRot(ctx, 'drone_l_bomb', p.x, p.y, D.h, 0, !mir, Math.min(1, (1 - k) * 4));
        const r0 = dp(Math.min(1, B.release / B.droneT)), Bm = Z.bomb;
        if (S.t >= B.release) for (const t of S.targets) {
          const e = Math.min(1, (S.t - B.release) / B.fallT), q = e * e, tx = bb.x + (t.c + 0.5) * bb.cs, ty = bb.y + (t.r + 0.5) * bb.cs;
          const bx = r0.x + (tx - r0.x) * q, by = r0.y + 20 + (ty - r0.y - 20) * q;
          ctx.save(); ctx.strokeStyle = Bm.trail; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(r0.x, r0.y + 20); ctx.lineTo(bx, by); ctx.stroke();
          if (e < 1) { ctx.translate(bx, by); ctx.rotate(Math.atan2(ty - r0.y, tx - r0.x) - Math.PI / 2); HG.ui.draw.rr(ctx, -Bm.w / 2, -Bm.h / 2, Bm.w, Bm.h, Bm.w / 2); ctx.fillStyle = '#16120f'; ctx.fill(); ctx.lineWidth = 1.5; ctx.strokeStyle = Bm.line; ctx.stroke(); }
          ctx.restore();
        }
      }
      if (ph === 'drop' && S.spot) {
        const D = Z.drop, k = Math.min(1, S.t / S.T), p = this.dropPos(k);
        this.drawRot(ctx, 'drone_s_hit', p.x, p.y, D.h, Math.sin(S.t * 22) * D.wob * Math.PI / 180, false, 1);
      }
      if (S.say) this.drawRaidBubble(ctx, S.say, Math.min(1, S.sayT * 8));
    }
    // 장면 속 주인공 옆 말풍선 (머리 오른쪽 옆, 칸 안에 맞춤 — 정함. ① 하늘 그림자와 겹치지 않게 머리 높이)
    drawRaidBubble(ctx, str, a) {
      const Bu = L2.hz.bubble, h = this.hero, s = this.scene, lh = Bu.font + 4;
      ctx.save(); ctx.globalAlpha = a; ctx.font = '800 ' + Bu.font + 'px ' + HG.ui.font;
      const lines = wrap(ctx, str, Bu.maxW), w = Math.max(...lines.map((l) => ctx.measureText(l).width)) + Bu.padX * 2, hh = lines.length * lh + Bu.padY * 2;
      const tipX = h.x + 8, tipY = h.foot - this.figH(h.img, this.heroScale) * 0.86;
      const bx = clamp(tipX + Bu.gap, s.x + 4, s.x + s.w - 4 - w), by = clamp(tipY - hh / 2 + 10, Math.max(s.y, HG.ui.cfg.hud.h + HG.ui.cfg.hud.line) + 30, s.y + s.h - hh - 4);
      sideBubble(ctx, bx, by, w, hh, Math.min(tipX, bx + 4), tipY);
      ctx.fillStyle = HG.ui.T.color.line; ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
      lines.forEach((l, i) => ctx.fillText(l, bx + Bu.padX, by + Bu.padY + lh * (i + 0.5) + 1));
      ctx.restore();
    }
    // 장면 칸 위쪽 양 끝 경보등 (0.6초마다 켜졌다 꺼짐)
    drawLamps(ctx, s) {
      if (!this.alarmOn || this.frozen) return;
      const Lp = this.P.raid.lamp, S = this.hz.seq, every = S && S.ph[S.i] === 'warn' ? this.P.raid.big.lampEvery : Lp.every; // 수정 지시서 14: ① 예고 때 0.25초 간격
      const on = Math.floor(this.t / every) % 2 === 0, Z = L2.hz;
      for (const x of [s.x + Lp.inset, s.x + s.w - Lp.inset]) {
        const y = Math.max(s.y, HG.ui.cfg.hud.h + HG.ui.cfg.hud.line) + Lp.inset; // 위아래 배치는 장면이 정보 띠 밑(y 0)부터라 띠 아래에서 15px (정함)
        if (on) { const g = ctx.createRadialGradient(x, y, 0, x, y, Lp.d * 1.3); g.addColorStop(0, 'rgba(255,70,50,0.55)'); g.addColorStop(1, 'rgba(255,70,50,0)'); ctx.fillStyle = g; ctx.fillRect(x - Lp.d * 1.3, y - Lp.d * 1.3, Lp.d * 2.6, Lp.d * 2.6); }
        ctx.beginPath(); ctx.arc(x, y, Lp.d / 2, 0, Math.PI * 2); ctx.fillStyle = on ? Z.lampOn : Z.lampOff; ctx.fill();
        ctx.lineWidth = 1.5; ctx.strokeStyle = HG.ui.T.color.line; ctx.stroke();
        if (on) { ctx.beginPath(); ctx.arc(x - 2, y - 2, 2, 0, Math.PI * 2); ctx.fillStyle = 'rgba(255,255,255,0.8)'; ctx.fill(); }
      }
    }
    // 이동 숫자 오른쪽 심장 박동 선 · 위쪽 막대 아래 테두리 빨강
    drawHeart(ctx) {
      const Hh = L2.hz.heart, k = this.hz ? this.hz.heart : Math.max(0, 1 - this.t % 0.7 * 3), red = L2.hz.red, cfg = HG.ui.cfg.hud;
      ctx.save();
      ctx.fillStyle = red; ctx.fillRect(0, cfg.h, 360, cfg.line);
      ctx.strokeStyle = red; ctx.lineWidth = 2; ctx.lineJoin = 'round'; ctx.lineCap = 'round';
      const x = Hh.x, y = Hh.y, w = Hh.w, a = Hh.h * (0.45 + 0.55 * k);
      ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + w * 0.34, y); ctx.lineTo(x + w * 0.42, y - a); ctx.lineTo(x + w * 0.52, y + a * 0.8); ctx.lineTo(x + w * 0.6, y); ctx.lineTo(x + w, y); ctx.stroke();
      ctx.restore();
    }
    // 맨 위: 화면 가장자리 붉은 빛 (숨 쉬듯) · 폭격 직전 컷인
    drawRaidTop(ctx) {
      const H = this.hz, RD = this.P.raid, E = RD.edge;
      if (H.cut) { ctx.fillStyle = 'rgba(0,0,0,' + L2.hz.cutin.dim + ')'; ctx.fillRect(0, 0, 360, 640); }
      if (this.alarmOn && !this.frozen) {
        const a = H.cut ? E.cutin : E.lo + (E.hi - E.lo) * (0.5 + 0.5 * Math.sin(this.t * Math.PI * 2 / E.period));
        const red = (al) => 'rgba(230,50,40,' + al + ')';
        const band = (x0, y0, x1, y1, rx, ry, rw, rh) => { const g = ctx.createLinearGradient(x0, y0, x1, y1); g.addColorStop(0, red(a)); g.addColorStop(1, red(0)); ctx.fillStyle = g; ctx.fillRect(rx, ry, rw, rh); };
        band(0, 0, E.w, 0, 0, 0, E.w, 640); band(360, 0, 360 - E.w, 0, 360 - E.w, 0, E.w, 640);
        band(0, 0, 0, E.w, 0, 0, 360, E.w); band(0, 640, 0, 640 - E.w, 0, 640 - E.w, 360, E.w);
      }
      if (H.cut) this.drawCutin(ctx, H.cut);
    }
    drawCutin(ctx, C) {
      const Ci = L2.hz.cutin, Bd = Ci.band, K = HG.ui.T.color, T = HG.text.p2raid, who = this.who;
      const k = Math.min(1, C.t / this.P.raid.cutin.inT), e = 1 - Math.pow(1 - k, 3);
      const path = () => { ctx.beginPath(); ctx.moveTo(0, Bd.l[0]); ctx.lineTo(360, Bd.r[0]); ctx.lineTo(360, Bd.r[1]); ctx.lineTo(0, Bd.l[1]); ctx.closePath(); };
      ctx.save();
      path(); ctx.fillStyle = Bd.fill; ctx.fill();
      ctx.save(); path(); ctx.clip();
      const im = HG.img(who + '2_face_' + (C.face || (who === 'sol' ? 5 : 4)));
      if (im) { const h = Ci.faceH, w = h * im.width / im.height, x = 360 - Ci.faceR - w + (1 - e) * (w + 40); ctx.drawImage(HG.scene.small(im, w), x, Ci.faceBottom - h, w, h); }
      ctx.restore();
      ctx.strokeStyle = K.brass; ctx.lineWidth = Bd.line;
      ctx.beginPath(); ctx.moveTo(0, Bd.l[0]); ctx.lineTo(360, Bd.r[0]); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(0, Bd.l[1]); ctx.lineTo(360, Bd.r[1]); ctx.stroke();
      ctx.globalAlpha = e;
      HG.ui.draw.text(ctx, T.name[who], Ci.name.x, Ci.name.y, [Ci.name.size, 800], K.brassLight, 'left');
      (C.shout || T.shout[who]).forEach((ln, i) => HG.ui.draw.text(ctx, ln, Ci.shout.x, Ci.shout.y + i * Ci.shout.lineH, [Ci.shout.size, 900], K.cream, 'left'));
      ctx.restore();
    }
    sparkleAt(x, y, rx, ry) {
      const P = this.P.spark;
      for (let i = 0; i < 6; i++) this.sparks.push({ x: x + rnd(-rx, rx), y: y + rnd(-ry, ry), t: 0, T: P.t * rnd(0.7, 1), delay: rnd(0, 0.15), s: rnd(P.size[0], P.size[1]), rot: rnd(0, 1) });
    }

    // ---------- 시작·끝 ----------
    // 판 처음 상반신 대화: 임무 카드를 닫은 뒤, 퍼즐 시작 전 (수정 지시서 11). 한 번 본 판·다시 하기·깬 판은 건너뛰기 버튼
    async preStart() {
      const C = HG.text.p2.convo[this.st.id], id = this.st.id;
      if (!C || !C.start) return;
      const seen = SEEN[id] || this.play.opt.retry || HG.save.cleared().indexOf(id) >= 0;
      await this.convo(C.start, seen);
      SEEN[id] = true;
    }
    async onStart() {
      const T = HG.text.p2;
      if (this.st.id === 7 && !this.play.opt.retry) { // 2부 첫 판: 짓기 규칙 한 줄 (판 위 말풍선, 누르면 다음)
        const s = this.scene;
        await this.play.tip(T.rule7, { x: s.x + 4, y: s.y + s.h * 0.3, w: s.w - 8, h: s.h * 0.29 }); // 공사 터를 비춤 (정함)
        await this.play.tip(T.rule7moves, { x: 8, y: 8, w: 102, h: 44 }); // 수정 지시서 10: 바로 이어서 왼쪽 위 이동 수 아이콘과 숫자를 비춤 (x 8~110, y 8~52)
      }
      // 수정 지시서 11: 시작 말풍선 한 줄은 상반신 대화(preStart)로 바뀜. 예전: this.say2(T.talk[id].start, startT)
      if (this.raid) this.spawnSmallDrones();
      if (this.hz) for (const at of this.P.raid.siren) this.tw.wait(at).then(() => { if (!this.frozen) HG.sfx.play('siren'); }); // 수정 지시서 13: 판 시작 사이렌
    }
    // 판 대사: [화자, 얼굴 번호, 글]. wait = 누를 때까지(또는 dur초) 기다림
    say2(line, dur, wait) {
      const [who, f, text] = line;
      if (this.talkNow && this.talkNow.done) this.talkNow.done();
      HG.sfx.play('bubble');
      return new Promise((done) => { this.talkNow = { key: WHO_KEY[who], f, text, t: 0, dur, wait, done, lines: null }; });
    }
    pointer(type) {
      if (this.hz && this.hz.cut) { if (type === 'up') this.hz.cut.t = this.hz.cut.T; return true; } // 수정 지시서 13: 컷인은 누르면 바로 넘어감
      if (this.hz && this.hz.seq) { if (type === 'up') this.hz.seq.fast = this.P.raid.big.fast; return true; } // 수정 지시서 14: 공습 중 누르면 남은 연출을 빨리 (결과는 같음)
      const cv = this.cv;
      if (cv?.pause) {
        if (type==='up') { cv.pause=0; this.convoLine(cv.lines[cv.i]); }
        return true;
      }
      if (cv) { if (type === 'up' && !cv.ended && !cv.dlg.advance()) cv.next(); return true; } // 상반신 대화 중: 누르면 다음 줄
      const tn = this.talkNow;
      if (tn && tn.wait && type === 'up' && tn.t >= this.P.talk.minT) { tn.t = tn.dur; return true; }
      return false;
    }
    // 목표를 채운 뒤 결과 화면 전에: 무인기가 물러나고, 끝 대사 → (11~14) 징조
    // 수정 지시서 11: 판(목표 띠·도구 포함)이 밀려나고 장면이 화면 전체로 커진 뒤, 그 위에서 끝 상반신 대화 → (11~14) 징조 → 결과 창
    async winTalk() {
      const R = RAID[this.st.id], T = HG.text.p2.talk[this.st.id], C = HG.text.p2.convo[this.st.id], P = this.P.talk, Z = L2.zoom;
      if (R && R.won && this.crowdMain) { this.crowdMain.img = R.won; this.crowdMain.a = 1; }
      if (R && R.wonHero) { this.hero.loop = null; this.hero.anim = null; this.hero.img = R.wonHero; this.wonHero = R.wonHero; }
      if (R && R.safe && this.safe) this.tw.to(this.safe, { a: 1 }, 0.3);
      if (this.talkNow && this.talkNow.done) { const d = this.talkNow.done; this.talkNow = null; d(); } // 50% 반응이 떠 있으면 거둠
      if (this.hz) this.hzEnd(); // 수정 지시서 13: 판을 깨면 남은 불은 모두 꺼지고 조준은 거둠
      await this.tw.wait(0.3);
      if (this.pile) await this.walkHero(); // 4단계 나: 잔해를 다 치운 길을 지나감
      // 판 밀어내기: 좌우 배치는 장면 반대쪽 옆으로, 상하 배치는 아래로
      this.boardOff = { x: 0, y: 0 };
      HG.sfx.play('swing');
      await this.tw.to(this.boardOff, this.lr ? { x: this.lrLayout.col > 180 ? 380 : -380 } : { y: 660 }, Z.slideT, { ease: 'inCubic' });
      this.retreat(); // 무인기가 물러나는 모습이 큰 화면에서 보이게
      await this.tw.to(this.zoom, { k: 1 }, Z.growT, { ease: 'inOutQuad' });
      if (C && C.end) await this.convo(C.end, false); // 예전: this.say2(T.end, endT, true) — 끝 한 줄 말풍선
      if (T && T.omen) {
        if (this.st.omen === 'static') { HG.sfx.play('radio'); this.tw.wait(0.35).then(() => HG.sfx.play('radio')); this.tw.wait(0.8).then(() => HG.sfx.play('radio')); }
        if (this.st.omen === 'signal') HG.sfx.play('signal');
        await this.tw.wait(0.5);
        await this.say2(T.omen, P.omenT, true);
      }
      this.talkNow = null;
    }
    // ---------- 상반신 대화 (수정 지시서 11) ----------
    // 프롤로그 컷신과 같은 모양: 장면을 어둡게 덮고, 주인공 상반신(표정 세트)을 크게, 아래 대화창. 누르면 다음 줄.
    // 상반신이 없는 사람이 말할 때는 대화창에 이름만, 주인공은 어둡게 남아 듣는 모습. lines: [말하는 사람, 표정 번호|null, 글]
    convo(lines, skippable) {
      if (!lines || !lines.length) return Promise.resolve();
      const C = L2.convo, layer = HG.ui.layer(12);
      return new Promise((done) => {
        const dlg = new HG.Dialog(layer, true), cv = this.cv = { lines, i: -1, dlg, layer, por: null, ended: false };
        cv.finish = () => { if (cv.ended) return; cv.ended = true; dlg.hide(); layer.remove(); if (this.cv === cv) this.cv = null; done(); };
        cv.next = () => {
          cv.i++;
          if (cv.i >= lines.length) return cv.finish();
          const line=lines[cv.i];
          if (line[3]?.pause) { cv.pause=line[3].pause; dlg.hide(); }
          else this.convoLine(line);
        };
        if (skippable) HG.ui.button(layer, HG.text.skip, C.skip.cx, C.skip.y, () => { HG.sfx.play('button'); cv.finish(); }, 92, { kind: 'secondary', h: 40, font: 'label' });
        cv.next();
      });
    }
    convoLine(line) {
      const [who, f, text] = line, cv = this.cv, C = L2.convo, key = WHO_KEY[who];
      if (f && key) {
        if (!cv.por) { cv.por = { key, f, off: C.slide, a: 0, lit: 1, jump: 0 }; this.tw.to(cv.por, { off: 0, a: 1 }, C.inT, { ease: 'outQuad' }); }
        const p = cv.por; p.key = key; p.f = f;
        this.tw.to(p, { lit: 1 }, 0.15);
        this.tw.to(p, { jump: C.jump }, C.jumpT / 2, { ease: 'outQuad' }).then(() => this.tw.to(p, { jump: 0 }, C.jumpT / 2, { ease: 'inQuad' }));
      } else if (cv.por) this.tw.to(cv.por, { lit: C.listenLit }, 0.15);
      cv.dlg.show({ who, text }, 'L');
    }
    drawConvo(ctx) {
      if (this.hz) this.drawRaidTop(ctx); // 수정 지시서 13: 가장자리 붉은 빛 · 폭격 직전 컷인 (정보 띠보다 위)
      const cv = this.cv; if (!cv) return;
      const C = L2.convo, p = cv.por;
      ctx.fillStyle = 'rgba(0,0,0,' + C.dim + ')'; ctx.fillRect(0, 0, 360, 640);
      if (p) {
        const blink = this.blinkOn > 0 && p.key !== 'bomi', name = faceName(p.key, blink ? 6 : p.f), im = HG.img(name);
        if (im) {
          const h = cv.portraitH || C.h, w = h * im.width / im.height, x = C.cx - w / 2 - p.off, y = C.bottom - p.jump - h - (blink && p.key === 'sol' ? 6 * h / 543 : 0);
          ctx.save(); ctx.globalAlpha = p.a;
          ctx.drawImage(HG.scene.small(im, w), x, y, w, h);
          const k = (1 - p.lit) / (1 - C.listenLit);
          if (k > 0.01) { ctx.globalAlpha = p.a * Math.min(1, k); ctx.drawImage(HG.scene.darkened(name, 1 - C.listenLit), x, y, w, h); }
          ctx.restore();
        }
      }
      cv.dlg.draw(ctx);
    }
    freeze() { super.freeze(); this.alarmOn = false; }

    // ---------- 다가오는 위험 (공습 판) ----------
    spawnSmallDrones() {
      const P = this.P.smallDrones, n = Math.round(rnd(P.n[0], P.n[1] + 0.99)), s = this.scene;
      for (let i = 0; i < n; i++) {
        const dir = Math.random() < 0.5 ? 1 : -1;
        this.drones.push({ x: rnd(s.x, s.x + s.w), fy: rnd(L2.sky.fy[0], L2.sky.fy[1]), v: dir * rnd(P.speed[0], P.speed[1]), ph: rnd(0, 1), bob: rnd(0, 6) });
      }
    }
    updateDanger() {
      if (!this.raid || this.dz.gone || !this.play.rules.running) return;
      if (this.hz) return; // 수정 지시서 14: 급강하 무인기 · 멈춰 서는 큰 무인기 장면 꾸밈은 뺌 (큰 공습·드론 추락과 겹침). 하늘 멀리 작은 무인기 떼만 남김
      const P = this.P.danger, f = this.movesLeft() / this.S.moves, dz = this.dz, s = this.scene;
      if (f <= P.dive && dz.lv < 1) { // 무인기 한 대가 급강하다 멀리서 터진다
        dz.lv = 1;
        const a = { x: s.x + s.w * 0.85, y: s.y + 10 }, b = { x: s.x + s.w * 0.3, y: this.toScreen(0.5, 0.42).y };
        dz.dive = { x: a.x, y: a.y, k: 0, a, b };
        HG.sfx.play('swish');
        this.tw.to(dz.dive, { k: 1 }, P.diveT, { ease: 'inQuad' }).then(() => {
          this.booms.push({ x: dz.dive.x, y: dz.dive.y, t: 0 });
          HG.sfx.play('boom'); this.shake(P.boomShake, P.boomT);
          // 수정 지시서 13: 판에 잔해를 떨어뜨리지 않음 — 장면 꾸밈만 (11의 4단계 불빛 줄기는 조준 → 폭격으로 바뀜)
          dz.dive = null;
        });
      }
      if (f <= P.hover && dz.lv < 2) { // 큰 무인기가 장면 위쪽에 멈춰 선다
        dz.lv = 2;
        dz.big = { x: s.x + s.w / 2, y: s.y - 60, img: 'drone_l_fly', a: 1 };
        this.tw.to(dz.big, { y: this.toScreen(0.5, L2.big.fy).y }, 1.0, { ease: 'outCubic' }); // 수정 지시서 13: 장면 꾸밈만 (예전 11의 4단계: 멈춰 선 뒤 판으로 불빛 줄기)
        HG.sfx.play('drone');
      }
      if (f <= P.bomb && dz.lv < 3) { dz.lv = 3; if (dz.big) dz.big.img = 'drone_l_bomb'; HG.sfx.play('alarm'); } // 폭탄을 떨어뜨릴 자세
    }
    retreat() { // 목표를 채우면 무인기들이 화면 밖으로 물러난다
      const dz = this.dz, P = this.P.danger; dz.gone = true;
      if (dz.big) { dz.big.img = 'drone_l_fly'; this.tw.to(dz.big, { y: this.scene.y - 90 }, P.leaveT, { ease: 'inCubic' }); }
      for (const d of this.drones) d.leave = true;
    }

    // ---------- 매 프레임 ----------
    step(dt, active) {
      const MV = this.P.moveFx; // "−1" 떠오르기·숫자 커짐 (수정 지시서 10)
      if (this.movePop > 0) this.movePop = Math.max(0, this.movePop - dt / MV.popT);
      for (const m of this.minus) m.k += dt / MV.floatT;
      this.minus = this.minus.filter((m) => m.k < 1);
      const h = this.hero;
      if (h.anim) {
        const A = h.anim; A.t += dt;
        if (A.t >= A.T) {
          A.t = 0; A.i++;
          if (A.i >= A.frames.length) { if (h.q > 0) { h.q--; A.i = 0; } else h.anim = null; }
        }
        h.img = h.anim ? h.anim.frames[h.anim.i] : (this.wonHero || this.heroBase());
      } else if (h.loop && !this.frozen) {
        h.loop.c += dt; if (h.loop.c >= h.loop.t) { h.loop.c = 0; h.loop.i = (h.loop.i + 1) % h.loop.frames.length; }
        h.img = this.heroBase();
      } else if (!this.wonHero) h.img = this.heroBase();
      if (this.cv?.pause && (this.cv.pause-=dt)<=1e-6) {
        this.cv.pause=0; this.convoLine(this.cv.lines[this.cv.i]);
      }
      if (this.cv) this.cv.dlg.update(dt);
      if (this.people) this.stepPeople(dt);
      if (this.hz) this.hzStep(dt, active); // 수정 지시서 13: 조준 · 폭격 · 불
      for (const f of this.puffs) f.t += dt;
      this.puffs = this.puffs.filter((f) => f.t < L2.rubble.puffT);
      for (const f of this.flies) { // 수정 지시서 11: 날아가는 블록
        if (f.delay > 0) { f.delay -= dt; continue; }
        f.k += dt / this.P.fly.t;
        if (f.k >= 1 && !f.done) { f.done = true; this.arrive(f); }
      }
      this.flies = this.flies.filter((f) => !f.done);
      for (const b of this.bursts) b.t += dt;
      this.bursts = this.bursts.filter((b) => b.t < this.P.fly.burst.t);
      for (const s of this.sparks) s.t += dt;
      this.sparks = this.sparks.filter((s) => s.t < s.delay + s.T);
      for (const b of this.booms) b.t += dt;
      this.booms = this.booms.filter((b) => b.t < 0.5);
      const sc = this.scene;
      for (const d of this.drones) {
        d.ph += dt; d.x += d.v * dt * (d.leave ? 3 : 1);
        if (!d.leave) { if (d.x < sc.x - 20) d.x = sc.x + sc.w + 20; if (d.x > sc.x + sc.w + 20) d.x = sc.x - 20; }
      }
      if (this.drones.length && this.dz.gone) this.drones = this.drones.filter((d) => d.x > sc.x - 40 && d.x < sc.x + sc.w + 40);
      if (this.walk) { // 다 치운 뒤 걷기 (그림이 없는 사람은 서 있는 그림으로 살짝 들썩이며)
        const w = this.walk; w.t += dt; const k = Math.min(1, w.t / w.T);
        h.x = w.x0 + (w.x1 - w.x0) * k; h.flip = w.x1 < w.x0;
        h.img = w.frames ? w.frames[Math.floor(w.t / 0.25) % 2] : w.idle;
        h.foot = w.foot - (w.frames ? 0 : Math.abs(Math.sin(w.t * Math.PI * 3)) * 2);
      }
      // 판 대사·깜빡임
      const tn = this.talkNow;
      if (tn) { tn.t += dt; if (tn.t >= tn.dur) { this.talkNow = null; tn.done(); } }
      this.blinkT -= dt; if (this.blinkOn > 0) this.blinkOn -= dt;
      if (this.blinkT <= 0) { this.blinkOn = this.P.blink.t; this.blinkT = rnd(this.P.blink.every[0], this.P.blink.every[1]); }
      // 정전 판: 무인기 그림자
      if (this.st.fx === 'blackout') { this.shadowT -= dt; if (this.shadowT <= -L2.shadow.t) this.shadowT = L2.shadow.every; }
      if (active) this.updateDanger();
    }

    // ---------- 그리기 ----------
    // 깬 뒤 장면 키우기: 그림 좌표가 화면 전체(360×640)에 맞도록 키우고 옮김 (그림 비율이 화면과 같음). 좌우 배치 = 배율 + 옮김, 상하 배치 = 올려 그린 만큼 내림
    zoomXf() {
      if (!this.lr) return { a: 1, bx: 0, by: this.lift };
      const G = this.lrLayout, s = G.scene, k = s.h / IMG_H, a = 360 / (IMG_W * k), x0 = G.crop - s.w / (IMG_W * k) / 2;
      return { a, bx: x0 * 360 - a * s.x, by: -a * s.y };
    }
    drawScene(ctx) {
      const s0 = this.scene, K = HG.ui.T.color, z = this.zoom.k;
      const s = z > 0 ? { x: s0.x * (1 - z), y: s0.y * (1 - z), w: s0.w + (360 - s0.w) * z, h: s0.h + (640 - s0.h) * z } : s0; // 보이는 칸
      ctx.save();
      ctx.beginPath(); ctx.rect(s.x, s.y, s.w, s.h); ctx.clip();
      if (z > 0) { const X = this.zoomXf(), a = 1 + (X.a - 1) * z; ctx.translate(X.bx * z, X.by * z); ctx.scale(a, a); }
      this.drawBgImg(ctx, this.bgCur, 1);
      if (this.bgNext) this.drawBgImg(ctx, this.bgNext, this.mix.v);
      this.drawActors(ctx);
      this.drawFx(ctx);
      this.drawDrones(ctx);
      if (this.hz) this.drawRaidScene(ctx);
      this.drawSparks(ctx);
      ctx.restore();
      if (this.hz && z === 0) this.drawLamps(ctx, s0);
      if (this.lr && z < 1) { // 장면 칸 놋쇠 테두리 (미리보기). 커질 때는 사라짐
        const B = L2.LR.frame;
        ctx.save(); ctx.globalAlpha = 1 - z; HG.ui.draw.rr(ctx, s.x - 1, s.y - 1, s.w + 2, s.h + 2, 6);
        ctx.lineWidth = B + 2; ctx.strokeStyle = K.line; ctx.stroke(); ctx.lineWidth = B; ctx.strokeStyle = K.brass; ctx.stroke(); ctx.restore();
      }
    }
    drawActors(ctx) {
      for (const c of this.crowds) if (c.a > 0.01) HG.scene.drawFig(ctx, c.img, c.x, c.foot, this.figH(c.img, c.scale), c.flip, c.a);
      for (const g of this.ghosts) {
        const e = g.k, x = g.x + (g.x1 - g.x) * e, f = g.foot + (g.f1 - g.foot) * e - Math.sin(Math.PI * e) * 14;
        HG.scene.drawFig(ctx, g.img, x, f, this.figH(g.img, g.scale) * (1 - 0.3 * e), false, g.a * (1 - e * 0.6));
      }
      if (this.pile) this.drawPile(ctx); // 4단계: 잔해 더미 (주인공 뒤)
      if (this.people) this.drawPeople(ctx, 'back'); // 서 있는 사람 + 게이지 (주인공 뒤)
      const h = this.hero; HG.scene.drawFig(ctx, h.img, h.x, h.foot, this.figH(h.img, this.heroScale), h.flip, 1);
      if (this.people) this.drawPeople(ctx, 'front'); // 뛰는 사람 · 웅크린 사람
    }
    drawBack(ctx) {
      ctx.fillStyle = HG.ui.T.color.margin; ctx.fillRect(0, 0, 360, 640); // 장면 밖은 어두운 남색 (미리보기)
      super.drawBack(ctx);
    }
    // 장면 덮개: 공습(연기빛 35%) · 정전(검게 55%, 엔진 자리는 둥글게 밝게) · 저녁(남보라 30%)
    drawFx(ctx) {
      const fx = this.st.fx, A = this.P.fxA, big = this.zoom.k > 0, s = big ? { x: -600, y: -600, w: 1600, h: 1900 } : this.scene; // 커질 때는 덮개도 화면 전체
      if (fx === 'raid') { ctx.fillStyle = 'rgba(150,104,82,' + A.raid + ')'; ctx.fillRect(s.x, s.y, s.w, s.h); }
      if (fx === 'evening') { ctx.fillStyle = 'rgba(52,44,112,' + A.evening + ')'; ctx.fillRect(s.x, s.y, s.w, s.h); }
      if (fx === 'blackout') {
        const E = L2.engine, p = this.toScreen(E.fx, E.fy);
        if (!this.boCv) { // 한 번 만들어 다시 씀
          const c = this.boCv = document.createElement('canvas'); c.width = 360; c.height = 292;
          const g = c.getContext('2d'); g.fillStyle = 'rgba(0,0,0,' + A.blackout + ')'; g.fillRect(0, 0, 360, 292);
          g.globalCompositeOperation = 'destination-out';
          const rg = g.createRadialGradient(p.x, p.y, 0, p.x, p.y, E.r); rg.addColorStop(0, 'rgba(0,0,0,1)'); rg.addColorStop(0.55, 'rgba(0,0,0,0.85)'); rg.addColorStop(1, 'rgba(0,0,0,0)');
          g.fillStyle = rg; g.fillRect(0, 0, 360, 292);
        }
        ctx.drawImage(this.boCv, 0, 0);
        if (big) { ctx.fillStyle = 'rgba(0,0,0,' + A.blackout + ')'; ctx.fillRect(-600, 292, 1600, 1000); ctx.fillRect(-600, -600, 1600, 600); }
        if (this.shadowT < 0) { // 무인기 그림자가 지나감 (오른쪽 → 왼쪽)
          const Sd = L2.shadow, k = -this.shadowT / Sd.t, im = HG.scene.darkened('drone_l_fly', 0.95);
          if (im) { const w = Sd.h * im.width / im.height; ctx.save(); ctx.globalAlpha = Sd.a * Math.sin(Math.PI * k); ctx.drawImage(im, 380 - (400 + w) * k, Sd.y, w, Sd.h); ctx.restore(); }
        }
      }
    }
    drawDrones(ctx) {
      if (!this.raid) return;
      const P = this.P.smallDrones, Sh = L2.small.h;
      for (const d of this.drones) {
        const im = HG.img(Math.floor(d.ph / P.frame) % 2 ? 'drone_s_fly_2' : 'drone_s_fly_1'); if (!im) continue;
        const y = this.toScreen(0, d.fy).y + Math.sin(d.ph * 2 + d.bob) * 2, w = Sh * im.width / im.height;
        ctx.drawImage(HG.scene.small(im, w), d.x - w / 2, y - Sh / 2, w, Sh);
      }
      const dv = this.dz.dive;
      if (dv) {
        const im = HG.img('drone_s_dive'), x = dv.a.x + (dv.b.x - dv.a.x) * dv.k, y = dv.a.y + (dv.b.y - dv.a.y) * dv.k, hh = 20 * (1 - 0.4 * dv.k);
        if (im) ctx.drawImage(im, x - hh * im.width / im.height / 2, y - hh / 2, hh * im.width / im.height, hh);
        dv.x = x; dv.y = y;
      }
      for (const b of this.booms) {
        const im = HG.img('drone_s_explode'), k = b.t / 0.5, hh = 26 + 10 * k;
        if (im) { ctx.save(); ctx.globalAlpha = 1 - k * k; ctx.drawImage(im, b.x - hh * im.width / im.height / 2, b.y - hh / 2, hh * im.width / im.height, hh); ctx.restore(); }
      }
      const big = this.dz.big;
      if (big) {
        const im = HG.img(big.img); if (im) {
          const hh = L2.big.h * (SRC_H[big.img] || 336) / 336, w = hh * im.width / im.height, y = big.y + Math.sin(this.t * 2.2) * 3;
          ctx.drawImage(HG.scene.small(im, w), big.x - w / 2, y - hh / 2, w, hh);
        }
      }
    }
    drawSparks(ctx) {
      if (!this.sparks.length) return;
      const P = this.P.spark;
      ctx.save(); ctx.globalCompositeOperation = 'lighter';
      for (const s of this.sparks) {
        const t = s.t - s.delay; if (t < 0) continue;
        const k = t / s.T, y = s.y - P.rise * k, a = k < 0.2 ? k / 0.2 : 1 - (k - 0.2) / 0.8, r = s.s * (1 - 0.3 * k);
        ctx.globalAlpha = clamp(a, 0, 1);
        ctx.fillStyle = 'rgba(255,240,170,0.5)'; ctx.beginPath(); ctx.arc(s.x, y, r * 2.2, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#fff7d0'; ctx.beginPath(); // 네 갈래 반짝임
        const q = s.rot * Math.PI / 2;
        for (let i = 0; i < 8; i++) { const rr = i % 2 ? r * 0.35 : r * 1.6, an = q + i * Math.PI / 4; ctx[i ? 'lineTo' : 'moveTo'](s.x + Math.cos(an) * rr, y + Math.sin(an) * rr); }
        ctx.closePath(); ctx.fill();
      }
      ctx.restore();
    }
    drawAlarm() {} // 경보빛: 수정 지시서 13부터 화면 가장자리 붉은 빛 (drawRaidTop). 예전: 장면 칸 안 붉은 깜빡임
    // 판 대사: 장면 칸 위쪽 얼굴 동그라미 + 말풍선
    // 장면으로 날아가는 블록 + 도착 빛 조각 (판과 장면 위에 그림)
    drawFlies(ctx) {
      const F = this.P.fly, ease = (e) => e < 0.5 ? 2 * e * e : 1 - Math.pow(-2 * e + 2, 2) / 2;
      for (const f of this.flies) {
        if (f.delay > 0) continue;
        const e = ease(Math.min(1, f.k)), x = f.x0 + (f.x1 - f.x0) * e, y = f.y0 + (f.y1 - f.y0) * e - Math.sin(Math.PI * e) * F.lift;
        const s = F.size0 + (F.size1 - F.size0) * e;
        HG.drawFit(ctx, HG.img(f.img), x, y, s, s);
      }
      if (!this.bursts.length) return;
      const B = F.burst;
      ctx.save(); ctx.globalCompositeOperation = 'lighter';
      for (const b of this.bursts) {
        const k = b.t / B.t, r = B.r * (1 - Math.pow(1 - k, 2)), x = b.x + Math.cos(b.a) * r, y = b.y + Math.sin(b.a) * r, s = 3.2 * (1 - k * 0.6);
        ctx.globalAlpha = 1 - k;
        ctx.fillStyle = '#fff3c4'; ctx.beginPath();
        ctx.moveTo(x, y - s); ctx.lineTo(x + s * 0.45, y); ctx.lineTo(x, y + s); ctx.lineTo(x - s * 0.45, y); ctx.closePath(); ctx.fill();
      }
      ctx.restore();
    }
    drawOver(ctx) {
      if (this.hz) { this.drawHazards(ctx); this.drawRaidOver(ctx); } // 수정 지시서 13: 번질 곳 화살표 · 조준 · 섬광 · 쾅 · 피했다 · 김 / 14: 공습 연출
      this.drawFlies(ctx);
      const tn = this.talkNow;
      if (tn) {
        const big = this.zoom.k > 0.99, lr = this.lr && !big, Tk = L2.talk, s = big ? { x: 0, y: 0, w: 360, h: 640 } : this.scene; // 커진 장면: 상하 배치 자리
        const fx = lr ? s.x + L2.LR.face.dx : L2.TB.face.x, fy = this.bubbleY || (lr ? s.y + L2.LR.face.dy : L2.TB.face.y);
        const a = Math.min(1, tn.t * 6, tn.wait ? 1 : (tn.dur - tn.t) * 5);
        ctx.save(); ctx.globalAlpha = clamp(a, 0, 1);
        ctx.font = '800 ' + Tk.font + 'px ' + HG.ui.font;
        const maxW = lr ? s.x + s.w - (fx + Tk.d / 2 + Tk.gap) - 6 - Tk.padX * 2 : Tk.maxW.TB;
        if (!tn.lines) tn.lines = wrap(ctx, tn.text, maxW);
        const w = Math.max(...tn.lines.map((l) => ctx.measureText(l).width)) + Tk.padX * 2, h = tn.lines.length * Tk.lineH + Tk.padY * 2;
        const bx = fx + Tk.d / 2 + Tk.gap, by = Math.max(s.y + 6, fy - h / 2);
        sideBubble(ctx, bx, by, w, h, fx + Tk.d / 2 + 1, fy);
        ctx.fillStyle = HG.ui.T.color.line; ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
        tn.lines.forEach((l, i) => ctx.fillText(l, bx + Tk.padX, by + Tk.padY + Tk.lineH * (i + 0.5) + 1));
        drawFace(ctx, tn.key, tn.f, fx, fy, Tk.d, this.blinkOn > 0);
        if (tn.wait && tn.t >= this.P.talk.minT) HG.ui.draw.nextMark(ctx, bx + w - 10, by + h - 2, this.t);
        ctx.restore();
      }
    }
    drawFront(ctx, mid) {
      super.drawFront(ctx, mid);
      if (this.cover.a > 0) { ctx.fillStyle = 'rgba(0,0,0,' + this.cover.a + ')'; ctx.fillRect(0, 0, 360, 640); }
    }
    // 위쪽 정보 띠: 왼쪽 압력계 + 남은 이동 수
    drawHud(ctx, t) {
      const left = this.movesLeft();
      // 수정 지시서 10: 2부는 계기판 대신 엇갈린 두 화살표 + 남은 이동. 남은 3 이하 빨강 (예전: hudTime — 시간 기준이라 10 이하 빨강·30 이하 주황이었음)
      const red = this.hz ? left <= this.P.raid.warn : left <= this.P.moveFx.warn; // 수정 지시서 13: 공습 판은 남은 5 이하부터 빨강 (흔들림은 그대로 3 이하)
      HG.ui.draw.hudMoves(ctx, left, t, red && !this.frozen, 1 - this.movePop, this.minus, left <= this.P.moveFx.warn && !this.frozen);
      if (this.hz && red && !this.frozen) this.drawHeart(ctx);
    }
    devText() { return ['이동 ' + this.movesLeft() + '/' + this.S.moves, '목표 ' + this.done() + '/' + this.total, '블록 ' + this.got]; }
    devWin() { if (this.pile) while (this.pile.length) this.removePiece(); if (this.kind === 'rescue') { this.got = this.total * this.S.per; while (this.saved < this.total) { this.saved++; this.rescueOne(); } } else this.got = this.total; this.checkStage(); }
    devFail() { this.used = this.S.moves; }
  }

  HG.modes = HG.modes || {};
  HG.modes.p2 = P2Mode;
  HG.modes.LP2 = L2; // (HG.modes.L2는 스테이지 2 배치 이름이라 다른 이름)
  HG.p2 = { SRC_H, drawFace, sideBubble, wrap, WHO_KEY, IMG_W, IMG_H, drawBadge };
})();
