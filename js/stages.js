// 스테이지 설정값. 게임 수치는 모두 여기 둔다. 행·열 번호는 0부터 센다(지시서의 1행 = row 0).
(function () {
  const HG = (window.HG = window.HG || {});

  // 모든 스테이지가 함께 쓰는 퍼즐 연출 수치 (지시서에 값이 없어 직접 정한 것 — 보고 대상)
  HG.tuning = {
    swapTime: 0.16,        // 블록 바꾸기 (초)
    fallSpeed: 21,         // 떨어지는 속도 (칸/초) — 2026-12-06 터치 개선: 14 → 18
    fallColDelay: 0.03,    // 열마다 늦게 떨어지는 간격 (초)
    bounceTime: 0.1,       // 바닥에 닿아 눌렸다 튕기는 시간 — 0.14 → 0.1
    clearFlash: 0.07,      // 지워지기 전 하얗게 번쩍임 — 0.10 → 0.07 (번쩍임+사라짐 0.28 → 0.2초)
    clearTime: 0.13,       // 지워지며 줄어드는 시간 — 0.18 → 0.13
    cascadeRate: [1.25, 1, 1.35, 1.6, 1.8], // 수정 47: 이어서 터질수록 빨라짐 (특수 블록이 터진 뒤 떨어질 때, 첫 번째, 둘째, 셋째, 넷째부터)
    activeTime: 0.1,      // 특수 블록이 터지기 직전 _active 그림
    droneFly: 0.34,        // 드론이 날아가는 시간
    hintDelay: 3,          // 힌트: 아무것도 안 하고 3초 (수정 지시서 6, 예전 4초 ← 6초)
    hintFirst: 2,          // 스테이지 첫 수는 2초
    // 빛나는 테두리 힌트 (수정 지시서 4)
    hint: {
      line: 3, color: '#fff6c8', glow: '#ffec8c', blur: 8, radius: 8,  // 테두리 선·색·번짐·모서리
      makeColor: '#f3d38a', makeBlur: 12,                             // 특수 블록을 만드는 수
      aLo: 0.35, aHi: 1, period: 1.0,                                 // 깜빡임 (불투명도, 주기 초)
      nudge: 5, nudgeEvery: 1.2, nudgeT: 0.25,                        // 움직일 블록: 5px 밀렸다 돌아옴
      tri: 8, fadeOut: 0.15,                                          // 방향 삼각형 한 변, 사라지는 시간
    },
    // 소총 발사 장면 (지시서 7 수정본, 초): 겨눔 0.4 → 3발 0.25 간격(쏘는 그림 0.1, 노란 선 0.06) → 0.05 뒤 크게 물러남 0.5. 흔들림 3px, 한 발 밀림 8px, 마지막 40px
    // 수정 지시서 7 (5부): 스테이지 6 엔딩 — 검은 화면 → 기계팔 실루엣이 가로지름 → 무전 → 3년 후 (초)
    // 수정본3 (12월 6일): 가로로 휙 지나가기 대신, 오른쪽 위에서 긴 팔이 대각선으로 천천히 내려와 멈추고 손을 쫙 편 뒤 녹듯이 사라짐
    //  그림 arm_ending_closed/open (941×1672, 화면 전체에 (0,0)으로 맞춘 자리가 멈춘 자리). 들어오기 전엔 (너비 70%, 높이 −70%)만큼 밀려 있음
    //  예전 값: darkT 0.3, humAt 0.3, armAt 0.6, armT 0.35, radioAt 1.5, armH 0.4, bright 0.25, len 520, shake 8/0.3, dustT 0.4 (가로지르는 실루엣)
    ending: {
      // 2026-12-06 사용자 요청: 팔이 훅 빠르게 내려오고 효과음(휘익) — armT 1.6 → 1.0 → 0.45초, 그 뒤 순서도 같이 앞당김
      //  (예전 openAt 2.5 → 1.9, fadeAt 3.5 → 2.9, outAt 4.3 → 3.7, radioAt 5.0 → 4.4)
      // 2026-12-06 사용자 요청: 팔이 멈춘 뒤 한 템포 쉬고 손을 폄 — 멈춤→펴기 0.2초 → 0.8초
      //  (직전 값 openAt 1.35, fadeAt 2.35, outAt 3.15, radioAt 3.85 — 모두 0.6초씩 뒤로)
      darkT: 0.4, humAt: 0.4, armAt: 0.7, armT: 0.45, from: { x: 0.7, y: -0.7 }, // 0.7초부터 0.45초 만에 훅 내려옴 (끝에서 살짝 느려짐)
      stopShake: 4, stopShakeT: 0.25,                     // 1.15초 멈춤: 흔들림 4px + 쿵 + 진동 80ms
      openAt: 1.95, openT: 0.15, pop: 0.05,               // 1.95초 손을 폄 (멈춘 뒤 0.8초 쉼): 0.15초에 바뀜 + 5% 커졌다 돌아옴 + 철컥·쉬익 + 진동 120ms
      palm: { x: 0.48, y: 0.589, r: 46, breathe: 1.2 },  // 편 손 손바닥 가운데 붉은 빛 (그림 비율), 숨 쉬는 주기 (초)
      fadeAt: 2.95, fadeT: 0.8, glowLate: 0.6, outAt: 3.75, outT: 0.5, // 2.95초 팔이 0.8초 녹듯 사라짐(붉은 빛은 늦게) → 3.75초 남은 빛 0.5초에 꺼짐
      radioAt: 4.45,                                       // 4.45초 무전 글 시작. 연출 중 누르면 바로 무전으로
      afterLast: 1.0, cross: 0.4, laterHold: 3.2, laterOut: 0.8,       // 마지막 글자 뒤 1초 → 0.4초 겹쳐 「3년 후」 (예전: 1.6초 + 정적 3초 + 1초)
    },
    rifle: { aimT: 0.4, shots: 3, gap: 0.25, fireT: 0.1, tracerT: 0.06, shake: 3, push: 8, recoilAt: 0.05, recoil: 40, recoilT: 0.5 },
    // 지시서 7 수정본2 (12월 6일): 소총 그림 두 벌. 총구 끝 = 그림 너비·높이의 비율 (그림만 바꿔도 값만 고치면 맞춤)
    //  up: 위로 겨눔 garam_rifle_aim/fire (407×700, 총구 81%·7%) — 예전 정면 그림 값 88%·16%
    //  front: 정면 garam_rifle_aim_front/fire_front (529×700, 총구 88%·16%) — 스테이지 6에서만
    //  고르기: 쏘기 시작할 때 팔 머리가 가람 어깨(발에서 키의 shoulder 지점)보다 upBy px 넘게 위면 up, 아니면 front. 3발 동안 안 바꿈
    rifleArt: {
      up: { aim: 'garam_rifle_aim', fire: 'garam_rifle_fire', muzzle: { x: 0.81, y: 0.07 } },
      front: { aim: 'garam_rifle_aim_front', fire: 'garam_rifle_fire_front', muzzle: { x: 0.88, y: 0.16 } },
      frontStages: [6], shoulder: 0.78, upBy: 60,
    },
    specialPulse: 1.5,     // 판의 특수 블록이 엷게 빛나는 주기 (초)
    // 기계팔 위협 동작 (2026-12-07 사용자 요청: 공격 사이에도 팔이 계속 앞뒤로 찌르며 위협. 그림만 — 피해·난이도는 그대로)
    //  period 한 번 찌르는 주기(초), lunge·hold·back = 주기 중 찌름·멈춤·물러남 비율 (나머지는 쉼)
    armJab: {
      period: 1.3, lunge: 0.14, hold: 0.06, back: 0.45,
      s1: 16,      // 스테이지 1 (벽을 뚫은 뒤, 찌르기 사이) 앞으로 나오는 픽셀
      s2: 18,      // 스테이지 2 (찌르기 사이)
      s5: 7,       // 스테이지 5 드릴 (밀어붙이듯)
      s6: 0.42,    // 스테이지 6 두 팔: 쉬는 자리 → 내리치는 자리의 42%까지 (두 팔이 번갈아)
    },
    // 특수 블록 타격감 (2026-12-07 사용자 요청: 증기 캡슐처럼 손맛 있게). shake = 판 흔들림(픽셀), T = 시간(초)
    //  예전: 판 흔들림 없음, 보일러 충격파 3.2칸, 드론 도착 작은 터짐만, 나침반 번쩍 3칸
    specialFx: {
      drone: { shake: 5, T: 0.2, ring: 1.8 },              // 도착해 꽂힐 때
      boiler: { shake: 8, T: 0.35, ring: 4.2, flash: 3.4 }, // 3×3 폭발
      compass: { shake: 6, T: 0.4, flash: 4.5, ring: 3, stagger: 0.025 }, // 같은 색이 차례로 번쩍 (칸마다 0.025초)
      merge: { shake: 10, T: 0.45 },                         // 특수+특수 (증기+증기 제외)
    },
    // 진동 (밀리초: 울림, 쉼, 울림…). 같은 진동이 gap초 안에 또 오면 한 번만
    haptic: {
      gap: 0.08,
      // 사용자 요청: 진동을 더 세게. 웹은 세기를 못 정해서 길이를 약 2배로 늘림 (짧은 진동은 폰에서 거의 안 느껴짐)
      swap: [20], nope: [35, 50, 35], combo: [40], make: [50], pop: [70], merge: [100, 40, 100],
      unlock: [55], debris: [60], thrust: [35], wallPhase: [70, 50, 70], tool: [55],
      win: [40, 50, 40, 50, 140], fail: [400],
      farewell: [40],        // 스테이지 5 작별 컷이 뜰 때 (수정 지시서 8)
      endStop: [80], endArm: [120], // 엔딩 팔이 멈출 때 80ms · 손을 펼 때 120ms (지시서 7 수정본3. 예전: 가로지를 때 120ms)
      shot: [30],            // 소총 한 발 (지시서 7 수정본: 30ms)
      // 2026-12-07 사용자 요청: 드론·보일러·나침반 타격감 (예전엔 셋 다 pop [70] 하나)
      droneGo: [30], droneHit: [110], boiler: [140, 40, 70], compass: [30, 40, 30, 40, 160], bigMerge: [160, 50, 120],
      /* 예전
      swap: [8], nope: [15, 40, 15], combo: [20], make: [25], pop: [40], merge: [60, 30, 60],
      unlock: [30], debris: [35], thrust: [15], wallPhase: [40, 40, 40], tool: [30],
      win: [20, 40, 20, 40, 80], fail: [250],
      */
    },
    blockScale: 0.86,      // 블록 크기 = 칸의 86% (지시서 값)
    swipeMin: 8,           // 밀기로 인정하는 최소 거리 (게임 픽셀) — 12 → 8
    swipeKeep: 0.3,        // 블록이 움직이는 동안 들어온 밀기: 마지막 한 번을 0.3초 동안 기억했다가 끝나는 순간 실행
    press: { scale: 1.08, follow: 0.3, grow: 40, back: 22 }, // 누른 블록 1.08배 · 손가락 쪽으로 최대 0.3칸 · 커지는/돌아오는 빠르기
    doubleTapMs: 320,      // 두 번 누르기 간격
  };

  HG.stages = {
    1: {
      id: 1,
      rows: 7, cols: 7,
      colors: ['water', 'energy', 'material', 'parts', 'medical'],
      timeLimit: 110,                      // 초 (수정 지시서 6, 예전 90)
      goal: 'locks',                       // 잠금 칸을 모두 풀기
      // 잠금 칸: 1·2행의 2~5열 (모두 1단계). 패널의 불 순서도 이 순서와 같다.
      locks: [[0, 1], [0, 2], [0, 3], [0, 4], [1, 1], [1, 2], [1, 3], [1, 4]],
      lockLevel: 1,
      debris: {
        interval: 25,        // 25초마다 (수정 지시서 6, 예전 15)
        rampTo: 19,          // 수정 지시서 7: 시간이 흐를수록 간격이 줄어 마지막에는 19초 (예전: 끝까지 25초)
        warn: 3,             // 3초 전에 예고
        col: 6,              // 맨 오른쪽 열(7열)
        rows: [2, 3, 4, 5, 6], // 3~7행
        level: 1,            // 1단계: 한 번 맞히면 부서짐
      },
      // 특수 블록이 더 자주 나오게 (수정 지시서 4)
      bonus: {
        start: ['steam', 'drone'],  // 시작 선물: 판이 처음 깔릴 때 (잠금 칸·잔해 줄·서로 붙은 칸 제외). steam = 가로·세로 무작위
        comboSteam: 2,              // 한 번 움직여 연쇄 2번 이상 → 보통 블록 1개를 증기 캡슐로 (수정 지시서 6, 예전 3)
        comboDrone: 5,              // 5번 이상 → 드론도 1개
        drop: 0.06,                 // 떨어지는 새 블록이 증기 캡슐·드론일 확률 (수정 지시서 6, 예전 0.04)
        dropMaxOnBoard: 3,          // 판에 특수 블록이 이만큼 있으면 떨어지는 선물 없음
        helpAfter: 7,               // 특수 블록이 이 초 동안 하나도 없으면 1개 만들어 줌 (수정 지시서 6, 예전 10)
      },
      // 도구 3종 (수정 지시서 4 — 이름·개수는 임시). 다시 하기에서 처음 개수로, 저장하지 않음
      tools: {
        list: ['wrench', 'pump', 'shuffle'],   // 렌치, 증기 펌프, 다시 섞기
        start: { wrench: 0, pump: 0, shuffle: 0 }, // 2026-12-05 사용자 요청: 모두 0개 (나중에 개인 창고에서 가져옴)
        max: { wrench: 5, pump: 5, shuffle: 5 },
        wrenchCombo: 5,             // 연쇄 5번 이상 또는 특수 블록끼리 합치면 렌치 +1
        pumpLocks: 4,               // 잠금을 처음으로 4개 풀면 증기 펌프 +1 (한 판에 한 번)
        x: [250, 292, 334], y: 262, d: 40, badge: 16,
        wrenchT: 0.3, flyT: 0.5,    // 렌치 내려찍기, 얻은 아이콘이 버튼까지 날아가는 시간
        teach: { at: 40, locksMin: 5, time: 3 }, // 40초 남고 잠금 5개 이상이면 렌치 버튼 3초 빛남 (앱 실행마다 한 번)
      },
      // 빈칸 채우기 방식: 'pass' = 위 블록·새 블록이 잠금·잔해 칸을 통과해 아래 빈칸으로 떨어짐 (2026-12-04 사용자 결정)
      fillMode: 'pass',
      // 위험의 진행 (수정 지시서 3이 지시서 2를 대신함). 남은 시간 t가 모두 정한다.
      // 벽 단계: 남은 시간이 above초 초과이면 그 배경, 팔은 벽 밖에서 knock초마다 두드림. 단계는 올라가기만 한다.
      danger: {
        phases: [
          // 2026-12-05 사용자 요청: 벽 단계는 처음 6초. 수정 지시서 6: 전체 110초 (예전 above 88/86/84)
          { above: 108, bg: 'bg_s1_side_0', knock: 1.0, crowd: 'passengers_calm_window_full' }, // 돌아봄 (장면 2와 같은 그림)
          { above: 106, bg: 'bg_s1_side_1', knock: 0.8, crowd: 'crowd_huddle' },
          { above: 104, bg: 'bg_s1_side_2', knock: 0.6, crowd: 'crowd_huddle' },
          { above: -1, bg: 'bg_s1_side_3', knock: 0, crowd: 'crowd_huddle' },                  // 104초: 벽을 뚫고 들어옴
        ],
        // 104초부터 기준선 baseX (수정 지시서 6, 예전 84초) (reachX = 커진 승객 그림의 오른쪽 끝):
        //  1) 뚫고 들어온 뒤 approach초 동안 enterX → reachX + hoverD 까지 빠르게 뻗음 (처음이 가장 빠름)
        //  2) 그 뒤 0초까지 reachX + hoverD → reachX 로 아주 천천히 (잡힐 듯 잡히지 않는 구간). 0초 전에는 닿지 않음
        breakAt: 104, enterX: 330, reachX: 190, approach: 6, hoverD: 24,
        rest: 40,                                  // 쉬는 자리 = baseX + 40
        thrust: { in: 0.3, hold: 0.2, out: 0.9 },  // 찌르기 한 번 (초)
        thrustEvery: [{ above: 20, t: 2.4 }, { above: 10, t: 1.8 }, { above: -1, t: 1.2 }],
        near: 100, close: 40,                      // 거리 d = baseX − reachX
        // 벽을 뚫은 뒤 경보 단계는 거리 대신 남은 시간으로 정함 (2026-12-05 사용자 요청: 경보를 약하게).
        // 팔이 78초 내내 승객 앞에 있어도 처음엔 2단계, 30초부터 3단계, 마지막 10초만 4단계
        alarmByTime: [{ above: 30, lv: 2 }, { above: 10, lv: 3 }, { above: -1, lv: 4 }],
        // 빨간 경보 단계: 가장자리 빛(낮음↔높음), 깜빡임 주기, 경보음 간격 (초)
        alarm: [
          { lo: 0.15, hi: 0.30, blink: 1.2, siren: 2.0 }, // 1: 벽 단계 앞쪽 (90–86)
          { lo: 0.20, hi: 0.40, blink: 1.0, siren: 1.5 }, // 2: 벽 단계 끝 (86–84), 뚫은 뒤 30초까지
          { lo: 0.30, hi: 0.50, blink: 0.8, siren: 1.0 }, // 3: 30–10초
          { lo: 0.40, hi: 0.60, blink: 0.5, siren: 0.5 }, // 4: 마지막 10초
        ],
        // 수정 지시서 7 (4부): 벽 25% 아래(벽 단계 wallPhase 이상 = 벽을 뚫고 들어온 뒤, 104초부터) 또는 마지막 10초 —
        // 경보음이 더 빨라지고 화면 전체 가장자리가 붉게 숨쉬듯 깜박임 (2026-12-06 사용자 결정. 예전: 마지막 10초만)
        redEdge: { at: 10, wallPhase: 3, siren: 0.35, period: 0.9, lo: 0.10, hi: 0.38 },
        wallBreakDust: 1.0,  // 벽 단계가 바뀔 때 천장·벽 위에서 돌가루가 떨어지는 시간 (초, 이전 없음)
      },
    },
  };

  // ---------- 스테이지 2~6 (작업 지시서 — 스테이지 2~6) ----------
  // 처음 값은 지시서 값. 해 보고 고친 값은 옆에 '조정'으로 적는다.
  // 도구·선물·힌트·진동·플레이 곡은 스테이지 1과 같다 (도구는 모두 0개로 시작, 판 안에서 얻기는 그대로)
  const S1 = HG.stages[1];
  const base = (id, extra) => Object.assign({
    id, rows: 7, cols: 7, colors: S1.colors.slice(), fillMode: 'pass', locks: [], lockLevel: 1,
    bonus: Object.assign({}, S1.bonus), tools: JSON.parse(JSON.stringify(S1.tools)),
  }, extra);

  // ---------- 실패하면 조금씩 쉬워지는 도움 (수정 지시서 6) ----------
  // 같은 스테이지를 실패한 횟수(최대 3)만큼 다음 판이 쉬워진다. 깨면 0으로, 앱을 끄면 초기화.
  // k = 쉬워지는 정도 (1번 10%, 2번 20%, 3번 이상 30%), tools = 그 판을 들고 시작하는 도구
  // 스테이지마다 무엇이 쉬워지는지는 각 스테이지의 assist: time(시간 +) · hp(팔 체력 −) · slamPow(내리치기 힘 −) ·
  // drain(줄어드는 속도 −) · goals(목표 개수 −) · attackEvery(공격 간격 +)
  HG.stages.failHelp = {
    max: 3,
    k: [0, 0.10, 0.20, 0.30],
    tools: [null, null, { wrench: 1, shuffle: 1 }, { wrench: 2, pump: 1 }],
  };
  HG.stages[1].assist = 'time';

  // 피해 계산 (스테이지 2·6 함께): 지운 보통 블록 1개당 1, 특수 블록 만들기 +5, 움켜쥔 칸·잔해 풀기 +3 — 여기에 무기 배율
  HG.stages.common = { damage: { block: 1, make: 5, free: 3 } };

  // 스테이지 2 — 대피 통로 (백가람): 보스 체력 + 무기 단계
  HG.stages[2] = base(2, {
    mode: 's2', timeLimit: 120,              // 수정 지시서 6, 예전 100
    assist: 'hp',
    S: {
      hp: 260,                          // 수정 지시서 6 (예전 400 ← 조정 420 ← 지시서 150)
      weaponAt: [0.75, 0.5, 0.25],      // 체력 비율이 이 아래로 내려가면 렌치 → 소방 도끼 → 소총 (예전 신호탄 발사기)
      attackLow: 6,                     // 수정 지시서 7: 팔 체력 50% 아래면 6수마다 (예전: 끝까지 7수)
      attackEvery: 7,                   // 내가 7번 움직일 때마다 공격 (수정 지시서 6, 예전 5) (움켜쥐기 ↔ 내리치기 번갈아)
      grabN: 2, slamN: 2,               // 움켜쥔 칸 2개 / 한 열의 아래 2칸 잔해
      pushMax: 20, pushPer: 1.5, pushBack: 0.6, // 맞으면 팔 끝이 피해 × 1.5px (최대 20) 물러났다 돌아옴
      thrust: { in: 0.3, hold: 0.2, out: 0.9, every: 2.4, depth: 30 }, // 찌르고 물러나기 (기준선보다 앞으로는 안 감)
      // 수정 지시서 7 (4부): 뒤에서 쫓아오는 팔의 그림자 — 8초마다 화면 오른쪽 끝에서 reach px 보였다 사라짐 (실제 거리와 상관없음)
      peek: { every: 8, first: 4, dur: 1.8, reach: 70, y: 150, thick: 34, a: 0.85 },
      // 남은 15초부터 발소리·숨소리 (간격은 15초 → 0초로 갈수록 slow → fast 초)
      run: { at: 15, step: { slow: 0.42, fast: 0.24 }, breath: { slow: 1.1, fast: 0.6 } },
    },
  });

  // 스테이지 3 — 조종실 + 복도 (오태산): 균형(수평계). 제한 시간 없음
  HG.stages[3] = base(3, {
    mode: 's3', timeLimit: 0, assist: 'slamPow',
    S: {
      drift: 1.0,                        // 기울어진 쪽으로 초당 더 기울어짐 (수정 지시서 6, 예전 1.5 ← 지시서 3)
      ramp: { walkAbove: 70, every: 10, powMul: 26 / 22 }, // 수정 지시서 7: 너울이 70% 넘게 걸으면 10초마다 ±26 (예전: 끝까지 12초 ±22). 도움(assist)으로 줄어든 힘에도 같은 비율
      slamEvery: 12, slamWarn: 2, slamPow: 22, firstSlam: 6, // 팔의 내리치기 (처음 6초는 없음). 수정 지시서 6, 예전 9초마다 ±30
      colPow: 5,                         // 판 왼쪽 3열 블록 1개 = 기울기 +5, 오른쪽 3열 = −5 (수정 지시서 6, 예전 4 ← 지시서 2)
      walk: [{ below: 30, v: 2.0 }, { below: 60, v: 1.2 }], // 기울기 크기별 너울 걸음 (%/초). 수정 지시서 6, 예전 1.6 / 0.8
      slide: 1,                          // 60 넘으면 초당 1%씩 뒤로
      slipAt: 100, slipBack: 60, slips: 4,    // 실패까지 미끄러짐 4번 (수정 지시서 6, 예전 3)
      maxDeg: 12,                        // 기울기 100 = 12도
      jokeEvery: 20, jokeT: 2.5,
    },
  });

  // 스테이지 4 — 첫 구명정 (서누리): 줄어드는 생명 + 응급 용품. 제한 시간 없음 (70~90초에 끝나도록)
  HG.stages[4] = base(4, {
    mode: 's4', timeLimit: 0, assist: 'drain',
    S: {
      life0: 85, drain: 0.7, drainUp: 0.1, drainEvery: 10, drainMax: 1.4, // 수정 지시서 6 (예전 70, 1.0, 최대 2.0)
      gain: { medical: 1.2, other: 0.12, make: 2 },  // 의료 1.2 (수정 지시서 6, 예전 0.9 ← 지시서 1.5). 그 밖 0.12·만들기 2는 예전 조정 값
      treat: { medical: 1.1, other: 0.55 },       // 치료 진행 (%/블록) — 수정 지시서 6 (예전 0.9 / 0.45 ← 지시서 1.2 / 0.6)
      // 응급 용품: at = 치료 진행 %. tourniquet: 줄어드는 속도 30% 느리게 / oxygen: 즉시 +15, 그 뒤 초당 +0.3 / defib: 즉시 +30, 5초 동안 줄지 않음
      supplies: [
        { at: 0, key: 'bandage', img: 'nuri_tool_bandage' },
        { at: 25, key: 'tourniquet', img: 'nuri_tool_tourniquet', slow: 0.3 },
        { at: 50, key: 'oxygen', img: 'nuri_tool_oxygen', now: 15, regen: 0.3 },
        { at: 75, key: 'defib', img: 'nuri_tool_defib', now: 30, hold: 5 },
      ],
    },
  });

  // 스테이지 5 — 격납고 (문하람 + 한 정비사): 복합 목표 + 예고 카운트다운
  HG.stages[5] = base(5, {
    mode: 's5', timeLimit: 95,               // 수정 지시서 6, 예전 80
    assist: 'goals',
    S: {
      goals: [{ color: 'parts', need: 22 }, { color: 'energy', need: 18 }], // 수정 지시서 6 (예전 32 / 26 ← 지시서 24 / 20)
      walls: [
        // 수정 지시서 6: 95초 (예전 above 66 / 52 / 40)
        { above: 80, bg: 'bg_s5_side_0' },  // 95–80 멀쩡
        { above: 64, bg: 'bg_s5_side_1' },  // 80–64 찌그러짐
        { above: 50, bg: 'bg_s5_side_2' },  // 64–50 금감
        { above: -1, bg: 'bg_s5_side_3' },  // 50초에 뚫림
      ],
      countdown: 5,                        // 다음 벽 단계 5초 전부터 5→1
      drillAt: 50,                         // (수정 지시서 6, 예전 40) 50초부터 드릴 끝이 벽에서 발사대까지 일정하게
      stall4: 0.5,                         // 4개 이상 맞춤: 드릴이 멈칫 (보여 주기만)
      doneHold: 0.3, doneHoldMax: 3,       // 다 채운 목표의 블록 1개 = 시간 0.3초 멈춤 (쌓여도 최대 3초)
      // 수정 지시서 7 (4부): 아기 울음 단계 = 벽 단계(0~3) + 마지막 20초(4). 단계가 오를 때마다 크게 울고 다온 말풍선
      cry: { every: 4.0, vol: [0.04, 0.07, 0.10, 0.14, 0.18], lastAt: 20, sayT: 1.8 },
      holdBabyAt: 3,                       // 울음 단계가 3 이상(드릴이 들어오는 50초부터)이면 다온이 아기를 꼭 안는 그림
      // 조명 깜박임: 울음 단계별 평균 간격 (초, 0 = 없음), 한 번 꺼지는 시간, 어두워지는 정도
      flicker: { every: [0, 9, 6, 3.5, 2], off: [0.06, 0.14], dark: 0.45 },
    },
  });

  // 스테이지 6 — 두 번째 구명정: 버티기 + 수리 게이지 (앞의 것 모두)
  HG.stages[6] = base(6, {
    mode: 's6', timeLimit: 120, assist: 'attackEvery', // 2026-12-07 사용자 요청으로 제한 시간 120초 (예전 0 = 없음). 시간이 다 되면 실패
    locks: [[6, 1], [6, 2], [6, 3], [6, 4]],  // 맨 아래 줄 2–5열 (엔진 부품)
    S: {
      repair: 1.5, slowPer: 0.15, slowMin: 0.3, // 수리 %/초 (수정 지시서 6: 1.5, 예전 1.2 ← 지시서 1.4), 판 위 장애물 1개당 15% 느려짐 (최소 30%)
      lockBonus: 5,                            // 엔진 부품 잠금 하나 = 수리 +5%
      ramp: { repairAbove: 60, mul: 8 / 9 },  // 수정 지시서 7: 수리 60% 넘으면 공격 간격 9 → 8초 (예전: 끝까지 9초)
      def0: 100, attackEvery: 9, warn: 4, block: 8, hitDef: 15, grabN: 2, slamN: 2, // 수정 지시서 6 (예전 공격 7초·예고 3초·막기 12·방어선 −20)
      weaponAt: [40, 90, 150],                 // 쌓인 피해로 렌치 → 소방 도끼 → 소총 (예전 신호탄 발사기)
      alarm: [{ above: 60, lv: 1 }, { above: 30, lv: 3 }, { above: -1, lv: 4 }],
      broadcastAt: 50, broadcastT: 3,
      // 수정 지시서 7 (4부): 공격 1.5초 전 붉은 빛줄기 (어디로 올지 보여 주기만, 피해는 같음)
      beam: { lead: 1.5, w: 3.5, glow: 12, over: 30 },  // 굵기, 번짐, 맞는 곳을 지나 더 그리는 길이 (px)
      // 마지막 20%: 음악 박자 84 → 96 BPM 비율(×96/84)로 빠르게 + 북소리. 플레이 곡이 120 BPM이라 비율로 적용 (120 → 약 137)
      finale: { repairAbove: 80, tempo: 96 / 84 },
    },
  });

  // ---------- 2부 1장 — 스테이지 7~26 (작업 지시서2) ----------
  // 판 끝은 제한 시간이 아니라 이동 수. 목표 수·이동 수는 지시서의 첫 값(임시)이고, 해 보고 고친 값은 옆에 '조정'으로 적는다.
  // who: 주인공 (블록: 다온 자재 material · 너울 부품 parts · 누리 의료 medical · 솔 에너지 energy)
  // kind: build 짓기 · judge 판단(잔해 치우기) · rescue 구하기(블록 per개마다 한 명) · rest 여유
  // bg: [시작, 50%, 100%] 그림 (null = 바꾸지 않음), fx: 장면 덮개 효과 (raid 공습 · drones 무인기만 · blackout 정전 · evening 저녁)
  HG.tuning.p2 = {
    // 수정 지시서 11 1단계: 주인공 블록이 장면 속 목적지로 날아감 (0.45초 곡선, 0.06초씩 늦게, 한 번에 4개, 위로 휘는 높이 lift px)
    // 아이콘 크기 size0 → size1, 도착 빛 조각 6개 (퍼지는 거리 r px, 시간 t초) — lift·size·빛 조각 값은 정함
    fly: { t: 0.45, gap: 0.06, max: 4, lift: 40, size0: 22, size1: 16, burst: { n: 6, r: 16, t: 0.35 } },
    moveFx: { popT: 0.15, floatT: 0.5, warn: 3 }, // 수정 지시서 10: 숫자 1.15배로 0.15초, "−1" 0.5초 동안 12px 떠오름, 남은 3 이하 빨강
    stageT: 0.6,                         // 50%·100%에서 다음 그림으로 서서히 바뀌는 시간 (초)
    spark: { n: [8, 12], t: 0.8, rise: 26, size: [2, 4] }, // 새로 생긴 자리의 빛 조각 (개수, 시간, 떠오르는 거리 px, 크기)
    workT: 0.25,                         // 블록이 터질 때 일하는 동작: 두 그림을 0.25초씩 번갈아 (한 번 = 두 장)
    talk: { startT: 3.2, endT: 2.4, omenT: 3.0, minT: 0.5, midT: 1.5 }, // 판 대사: 시작 줄 보이는 시간, 끝·징조 줄 (누르면 넘김, 최소 0.5초), 50% 반응 1.5초 (수정 지시서 11)
    blink: { t: 0.12, every: [3, 5] }, // 얼굴 깜빡임 (6번 얼굴)
    // 공습 판: 남은 이동 비율이 이 아래로 내려가면 (지시서 60% · 30% · 10%)
    danger: { dive: 0.6, hover: 0.3, bomb: 0.1, diveT: 0.7, boomShake: 3, boomT: 0.3, leaveT: 1.0 },
    // 수정 지시서 13: 공습 판(15~24) 위험 연출 — 지시서 시작 값. 해 보고 바꾼 것은 '정함'
    raid: {
      ids: [15, 16, 17, 18, 19, 20, 21, 22, 23, 24],
      aim: { gap: 4, n: { 15: 4, 16: 4, 17: 4 }, n0: 3, popT: 0.2, pop: 1.15, dodgeT: 0.3, dodgeTextT: 0.8, dodgeRise: 22 }, // 조준이 끝나고 4번 이동 뒤 작은 공습 (떠오르는 거리는 정함). 수정 지시서 14: 첫 조준은 큰 공습 ④ (예전 13: first: 3 = 3번째 이동 뒤 저절로)
      bomb: { flashT: 0.15, shake: [4, 0.3], bangT: 0.6, dustT: 0.5 },
      cutin: { inT: 0.15, slow: 0.35 },           // 컷인 동안 장면은 0.35배로 느려짐 (정함). 수정 지시서 14: 길이는 big.cutT (예전 13: t: 0.8, 첫 폭격 직전)
      edge: { w: 18, lo: 0.25, hi: 0.55, period: 1.2, cutin: 0.8 }, // 화면 가장자리 붉은 빛 (컷인 때 0.8 — 정함)
      lamp: { d: 14, inset: 15, every: 0.6 },     // 장면 위쪽 양 끝 경보등
      siren: [0, 1.0],                            // 판 시작 사이렌: 두 번 울림 = 약 2초 (정함)
      warn: 5,                                    // 남은 이동 5 이하: 빨강 · 심장 박동
      fire: { ids: [18, 19, 20, 23, 24], every: 2, max: 6, rows: 4, wobble: 0.4, steamT: 0.5 }, // 2번 이동마다 번짐. 수정 지시서 14: 첫 불은 큰 공습 폭탄 자리 (예전 13: first: 2 = 2번째 이동 뒤 저절로, rows: 저절로 붙는 아래 4줄 — 이제 안 씀)
      // 수정 지시서 14: 공습 — 큰 공습 ① 예고 0.5 → ② 적기 통과 0.8 (첫 공습만 컷인 0.6) → ③ 폭탄 0.5 → ④ 드론 추락 0.8 / 작은 공습 = ④만
      big: {
        first: 2, warnT: 0.5, passT: 0.8, cutT: 0.6, bombT: 0.5, dropT: 0.8, // 첫 큰 공습 = 2번째 이동 뒤, 두 번째 = 남은 이동이 처음의 절반(내림) 이하가 된 다음 이동 뒤 (지시서)
        droneT: 0.35, release: 0.2, fallT: 0.25, hitT: 0.15,                // ③ 폭탄 적기 0.2초 보인 뒤 폭탄 0.25초 낙하 · 섬광 0.15초 (지시서. 적기가 사라지는 0.35초는 정함)
        cells: { 15: 2, 16: 2, 17: 2, 18: 2, 19: 2, 20: 2, 21: 2, 22: 2, 23: 2, 24: 2 }, rows: 8, // 큰 공습 한 번에 폭탄 칸 수 (실외 잔해 2, 실내 불 1 + 잔해 1) · 판 아래 8줄 안
        passShake: [3, 0.3], hitShake: [2, 0.15], landShake: [2, 0.15],     // 흔들림 px·초 (②는 지시서, ③·④ 작은 흔들림은 정함)
        smokeT: 0.6, lampEvery: 0.25, fast: 4,                              // 연기 0.6초 · ① 경보등 0.25초 간격 (지시서) · 누르면 4배 빠르게 (정함)
      },
      small: { skip: 2 },                         // 작은 공습: 다음 2번 이동 안에 큰 공습이 오면 건너뜀
      rubble: { 15: 'town', 16: 'town', 17: 'town', 18: 'indoor', 19: 'indoor', 20: 'indoor', 21: 'town', 22: 'town', 23: 'indoor', 24: 'indoor' },
    },
    smallDrones: { n: [3, 5], frame: 0.1, speed: [22, 40] }, // 하늘을 좌우로 나는 작은 무인기 (0.1초씩 두 그림)
    alarmLv: 2,                          // 붉은 비상등 깜빡임 = 스테이지 1 경보 표 2단계 값 (경보음은 없음)
    fxA: { raid: 0.35, blackout: 0.55, evening: 0.30 }, // 덮개 진하기 (지시서 값)
    omenDot: { h: 16, speed: 30, n: 3 }, // 11판 징조: 아주 작게(16px) 멀리 지나가는 무인기
  };
  const P2_LR = ['material', 'parts', 'energy', 'medical'];   // 좌우 판 4색 (미리보기와 같이 물 블록 없음)
  const P2_BLOCK = { daon: 'material', neoul: 'parts', nuri: 'medical', sol: 'energy' };
  const p2 = (id, who, kind, o) => {
    const lr = who === 'daon' || who === 'nuri';
    return Object.assign({
      id, mode: 'p2', part: 2, who, kind, block: P2_BLOCK[who], lay: lr ? 'LR' : 'TB',
      rows: lr ? 12 : 7, cols: lr ? 4 : 7, colors: lr ? P2_LR.slice() : S1.colors.slice(),
      timeLimit: 0, fillMode: 'pass', locks: [], lockLevel: 1, assist: 'moves',
      bonus: Object.assign({}, S1.bonus), tools: JSON.parse(JSON.stringify(S1.tools)),
      fx: null,
    }, o);
  };
  // 짓기 (임시: 좌우 30개·이동 22, 상하 28개·이동 20)
  HG.stages[7] = p2(7, 'daon', 'build', { S: { need: 45, moves: 33 }, bg: ['bg2_daon_site_calm', 'build_daon_1', 'build_daon_2'] }); // 수정 지시서 9: 판 길이 늘림 (예전 need: 30, moves: 22)
  HG.stages[8] = p2(8, 'neoul', 'build', { S: { need: 42, moves: 30 }, bg: ['bg2_neoul_shop_calm', 'build_neoul_1', 'build_neoul_2'] }); // 수정 지시서 9: 판 길이 늘림 (예전 need: 28, moves: 20)
  HG.stages[9] = p2(9, 'nuri', 'build', { S: { need: 45, moves: 33 }, bg: ['bg2_nuri_ward_calm', 'build_nuri_1', 'build_nuri_2'] }); // 수정 지시서 9: 판 길이 늘림 (예전 need: 30, moves: 22)
  HG.stages[10] = p2(10, 'sol', 'build', { S: { need: 42, moves: 30 }, bg: ['bg2_sol_park_calm', 'build_sol_1', 'build_sol_2'] }); // 수정 지시서 9: 판 길이 늘림 (예전 need: 28, moves: 20)
  HG.stages[11] = p2(11, 'daon', 'build', { S: { need: 45, moves: 33 }, bg: ['build_daon_2', 'build_daon_3', 'build_daon_4'], omen: 'dots' }); // 수정 지시서 9: 판 길이 늘림 (예전 need: 30, moves: 22)
  HG.stages[12] = p2(12, 'neoul', 'build', { S: { need: 42, moves: 30 }, bg: ['build_neoul_2', 'build_neoul_3', 'build_neoul_4'], omen: 'static' }); // 수정 지시서 9: 판 길이 늘림 (예전 need: 28, moves: 20)
  HG.stages[13] = p2(13, 'nuri', 'build', { S: { need: 45, moves: 33 }, bg: ['build_nuri_2', 'build_nuri_3', 'build_nuri_4'], omen: 'quiet' }); // 수정 지시서 9: 판 길이 늘림 (예전 need: 30, moves: 22)
  HG.stages[14] = p2(14, 'sol', 'build', { S: { need: 42, moves: 30 }, bg: ['build_sol_2', 'build_sol_3', 'build_sol_4'], omen: 'signal' }); // 수정 지시서 9: 판 길이 늘림 (예전 need: 28, moves: 20)
  // 공습 (임시: 프롤로그 1~2판 정도. 각 인물의 마지막 공습 판 17·20·22·24가 가장 어려움)
  //  judge: debris = 처음 깔리는 잔해 수 (1단계, 한 번 맞히면 부서짐), hard = 그중 2단계 수
  //  rescue: people = 구할 사람(무리) 수, per = 한 명당 모을 인물 블록 수
  HG.stages[15] = p2(15, 'daon', 'judge', { S: { debris: 12, hard: 0, moves: 27 }, bg: ['build_daon_4', null, 'build_daon_raid'], fx: 'raid' }); // 수정 지시서 9: 판 길이 늘림 (예전 debris: 8, hard: 0, moves: 18)
  HG.stages[16] = p2(16, 'daon', 'judge', { S: { debris: 15, hard: 3, moves: 27 }, bg: ['build_daon_raid', null, null], fx: 'drones' }); // 수정 지시서 9: 판 길이 늘림 (예전 debris: 10, hard: 2, moves: 18)
  HG.stages[17] = p2(17, 'daon', 'rescue', { S: { people: 6, per: 7, moves: 28 }, bg: ['build_daon_raid', null, null], fx: 'drones' }); // 수정 지시서 9: 판 길이 늘림 (예전 people: 6, per: 5, moves: 20)
  HG.stages[18] = p2(18, 'nuri', 'judge', { S: { debris: 12, hard: 0, moves: 27 }, bg: ['build_nuri_4', null, null], fx: 'raid' }); // 수정 지시서 9: 판 길이 늘림 (예전 debris: 8, hard: 0, moves: 18)
  HG.stages[19] = p2(19, 'nuri', 'judge', { S: { debris: 15, hard: 3, moves: 27 }, bg: ['build_nuri_raid', null, null], fx: 'drones' }); // 수정 지시서 9: 판 길이 늘림 (예전 debris: 10, hard: 2, moves: 18)
  HG.stages[20] = p2(20, 'nuri', 'rescue', { S: { people: 6, per: 7, moves: 28 }, bg: ['build_nuri_raid', null, null], fx: 'drones' }); // 수정 지시서 9: 판 길이 늘림 (예전 people: 6, per: 5, moves: 20)
  HG.stages[21] = p2(21, 'sol', 'judge', { S: { debris: 12, hard: 2, moves: 26 }, bg: ['build_sol_4', null, 'build_sol_raid'], fx: 'raid' }); // 수정 지시서 9: 판 길이 늘림 (예전 debris: 8, hard: 1, moves: 17)
  HG.stages[22] = p2(22, 'sol', 'rescue', { S: { people: 3, per: 14, moves: 29 }, /* 수정 지시서 13: 폭격 잔해로 빠듯해져 이동 +2 (정함, 예전 27). 수정 지시서 11: 장면의 친구 3명에 맞춤, 모을 양 42 그대로 (예전 people: 6, per: 7) */ bg: ['build_sol_raid', null, null], fx: 'drones' }); // 수정 지시서 9: 판 길이 늘림 (예전 people: 6, per: 5, moves: 19)
  HG.stages[23] = p2(23, 'neoul', 'judge', { S: { debris: 14, hard: 2, moves: 26 }, bg: ['build_neoul_4', null, null], fx: 'blackout' }); // 수정 지시서 9: 판 길이 늘림 (예전 debris: 9, hard: 1, moves: 17)
  HG.stages[24] = p2(24, 'neoul', 'rescue', { S: { people: 3, per: 14, moves: 29 }, /* 수정 지시서 13: 폭격 잔해·불로 빠듯해져 이동 +2 (정함, 예전 27). 수정 지시서 11: 장면의 후배 3명에 맞춤, 모을 양 42 그대로 (예전 people: 6, per: 7) */ bg: ['build_neoul_4', null, 'build_neoul_raid'], fx: 'blackout' }); // 수정 지시서 9: 판 길이 늘림 (예전 people: 6, per: 5, moves: 19)
  // 여유 (짓기의 절반 정도, 위험 없음)
  HG.stages[25] = p2(25, 'daon', 'rest', { S: { need: 20, moves: 21 }, bg: ['build_daon_raid', null, null], fx: 'evening' }); // 수정 지시서 9: 판 길이 늘림 (예전 need: 15, moves: 16)
  HG.stages[26] = p2(26, 'sol', 'rest', { S: { need: 18, moves: 20 }, bg: ['build_sol_raid', null, null], fx: 'evening' }); // 수정 지시서 9: 판 길이 늘림 (예전 need: 14, moves: 15)
  // 2부 2장. 사건마다 판 크기와 블록을 지정 (1장의 인물별 기본값은 그대로).
  function chapter2(place, who, block, rows, cols) {
    return (id, kind, need, moves, bg, raid = null, extra = {}) => {
      const S = { need, moves, ...extra };
      if (kind === 'rescue') Object.assign(S, { people: 1, per: need });
      const image = n => 'ch2_' + place + '_' + n;
      const st = HG.stages[id] = p2(id, who, kind, {
        mode: 'p2ch2', place, block, rows, cols, fixedGoal: true, colors: P2_LR.slice(),
        lay: cols === 4 ? 'LR' : 'TB', S, raid, bg: [image(bg), null, S.next ? image(S.next) : null],
      });
      if (raid) {
        const R = HG.tuning.p2.raid;
        R.ids.push(id);
        const indoor = ['er', 'hangar', 'fire'].includes(place);
        if (indoor) R.fire.ids.push(id);
        R.rubble[id] = indoor ? 'indoor' : 'town';
      }
      if (S.slide) st.debrisStart = [0, 1, 2, 3].map(c => [0, c, 1]);
    };
  }
  // 수정 15 정함: 이동 수는 원안 유지, 기본 도움 자동 풀이로 판별 목표 조정. 45판은 기존 목표 유지.
  const site = chapter2('site', 'daon', 'material', 12, 4);
  site(27, 'build', 82, 33, 1);
  site(28, 'judge', 32, 28, 1, 'small', { slide: true, next: 2 });
  site(29, 'build', 73, 30, 2, 'small', { drain: 4 });
  site(30, 'rescue', 130, 30, 2, 'quake', { slide: true, drain: 2 });
  site(31, 'rest', 190, 21, 3);
  const er = chapter2('er', 'nuri', 'medical', 7, 7);
  er(32, 'build', 83, 33, 1);
  // 정함: 시작 40, +1.5로도 너무 빨리 끝나서 완치 기준 조정.
  er(33, 'build', 2, 30, 1, null, { bedGoal: 171 });
  er(34, 'build', 77, 30, 2, 'small', { support: true });
  er(35, 'rescue', 65, 32, 2, 'big', { next: 3, support: true, oxygen: 1 }); // 정함: 매 이동 산소 진행량 1 감소 (최저 0)
  er(36, 'rest', 204, 21, 3);
  const school = chapter2('school', 'sol', 'energy', 7, 7);
  school(37, 'build', 84, 33, 1);
  school(38, 'judge', 46, 28, 1, 'small', { debris: 14 });
  school(39, 'build', 3, 28, 1, 'big', { support: true, signalNeed: 320 }); // 정함: 원문 대사 3회 유지
  school(40, 'rescue', 78, 30, 1, 'big', { next: 2, drain: 4, support: true });
  school(41, 'rest', 210, 21, 2);
  const hangar = chapter2('hangar', 'neoul', 'parts', 6, 7);
  hangar(42, 'build', 78, 33, 1);
  hangar(43, 'build', 63, 30, 1, 'small', { shutter: 30 });
  hangar(44, 'build', 65, 30, 2, 'big', { shutter: 36, support: true }); // 정함: 공습 2회 × 3 손실을 미리 더해 30회 확보
  hangar(45, 'build', 48, 32, 2, 'big', { shutter: 24, support: true });
  hangar(46, 'rest', 218, 21, 3);
  const fire = chapter2('fire', 'neoul', 'material', 12, 4);
  fire(47, 'build', 78, 33, 1, 'small');
  fire(48, 'judge', 18, 30, 1, 'big', { fireMax: 12, support: true });
  fire(49, 'judge', 48, 30, 2, 'big', { fireMax: 10, debris: 14, drain: 4 });
  fire(50, 'rest', 246, 21, 3);
  // 2부 3장 · 정함: 기본 도움 풀이 기준으로 목표 조정, 이동 수는 원안 유지.
  function chapter3(id, block, need, moves, bg, beams, every) {
    const street=id<55;
    const st=HG.stages[id]=p2(id,street?'sol':'neoul','build',{
      mode:'p2ch3', block, rows:street?7:6, cols:7, colors:P2_LR.slice(), fixedGoal:true,
      S:{need,moves,beams,every}, bg:['ch3_'+bg,null,null]
    });

    if (id===59) st.tools=null; // 신호 창이 도구 자리를 쓴다.
    if (beams) HG.tuning.p2.raid.ids.push(id); // 조준과 잔해만 사용
  }
  chapter3(51,'energy',93,33,'home_night',0,0);
  chapter3(52,'energy',55,30,'street',1,2);
  chapter3(53,'energy',64,30,'street',2,1);
  chapter3(54,'energy',53,32,'alley',2,2);
  chapter3(55,'parts',41,30,'forest',1,2);
  chapter3(56,'material',48,33,'creek',2,2);
  chapter3(57,'parts',48,33,'hill_lit',1,2);
  chapter3(58,'energy',51,30,'hill_lit',2,1);
  chapter3(59,'energy',115,32,'hill_lit',1,2);
  // 4장 · 수위와 물살, 잔해는 이동 간격, 바람 벽은 한 이동의 거리 감소량.
  function chapter4(id,who,kind,block,need,moves,bg,extra={}){
    const lr=id<=64||(id>=74&&id<=77);
    const S={need,moves,...extra};
    if(kind==='rescue')S.per=need/S.people;
    HG.stages[id]=p2(id,who,kind,{
      mode:'p2ch4',block,rows:lr?12:7,cols:lr?4:7,lay:lr?'LR':'TB',
      colors:P2_LR.slice(),fixedGoal:true,S,bg:['ch4_'+bg,null,null]
    });
  }
  chapter4(60,'nuri','build','material',80,33,'hospital_1');
  chapter4(61,'nuri','rescue','medical',70,30,'hospital_1',{people:5,water:3});
  chapter4(62,'nuri','rescue','medical',126,30,'hospital_2',{people:3,water:3,bolt:true});
  chapter4(63,'nuri','rescue','medical',62,32,'hospital_2',{people:1,water:4,bolt:true,oxygen:1});
  chapter4(64,'nuri','rest','medical',230,21,'hospital_2');
  chapter4(65,'sol','build','energy',80,33,'road_1',{wind:2});
  chapter4(66,'sol','build','energy',72,30,'road_2',{wind:4,fall:4});
  chapter4(67,'sol','build','energy',203,36,'bridge',{wind:5,fall:3,bolt:true});
  chapter4(68,'sol','rest','energy',247,21,'hill_1');
  chapter4(69,'daon','build','material',86,33,'yard_1');
  chapter4(70,'daon','build','material',78,33,'yard_1',{water:4});
  chapter4(71,'neoul','build','parts',72,30,'yard_2',{water:3,bolt:true});
  chapter4(72,'neoul','build','parts',93,33,'yard_2',{water:3,bolt:true,current:2});
  chapter4(73,'sol','rest','energy',210,21,'yard_2');
  chapter4(74,'sol','judge','energy',12,11,'kinder',{water:4,current:3,debris:12});
  chapter4(75,'sol','rescue','energy',72,32,'kinder',{people:4,water:3});
  chapter4(76,'sol','build','energy',70,30,'school',{water:4,current:2,fall:4,bolt:true});
  chapter4(77,'sol','rescue','energy',69,32,'school',{people:3,water:2,bolt:true});
  chapter4(78,'sol','rest','energy',226,21,'yard_2');
  // 수정 22. 2~4장 여유 판은 모든 색을 모으고 두 종류의 합계는 구조·제작 게이지에 쓴다.
  for(let i=27;i<=78;i++) if(HG.stages[i].kind==='rest') HG.stages[i].S.any=true;
  for(const [id,color] of Object.entries({
    34:'energy',37:'parts',40:'material',44:'energy',52:'material',65:'material',75:'medical',77:'material'
  })) HG.stages[id].block=color;
  function pairGoal(id,pair) {
    const S=HG.stages[id].S;
    S.pair=pair;
    S.need=Object.values(pair).reduce((a,b)=>a+b);
    if(S.people) S.per=S.need/S.people;
  }
  pairGoal(30,{material:70,medical:60});
  pairGoal(51,{energy:50,material:43});
  pairGoal(59,{energy:63,parts:52});
  pairGoal(62,{material:57,medical:69});
  pairGoal(67,{energy:118,parts:85});
  // 5장. 판단 판도 색 블록을 모으므로 잔해 제거 모드 대신 수집 규칙을 쓴다.
  function chapter5(id,who,block,need,moves,bg,raid=null,extra={}) {
    const S={need,moves,...extra};
    if(S.people) S.per=need/S.people;
    const st=HG.stages[id]=p2(id,who,S.people?'rescue':S.any?'rest':'build',{
      mode:S.beams?'p2ch5Yard':S.roofLoss?'p2ch5Tunnel':'p2ch5',block,rows:7,cols:7,lay:'TB',colors:P2_LR.slice(),
      fixedGoal:true,S,raid,bg:['ch5_'+bg,null,null]
    });
    if(raid||S.beams||S.slide){
      const R=HG.tuning.p2.raid;
      R.ids.push(id);R.rubble[id]=S.beams?'town':'indoor';
    }
    if(S.slide) st.debrisStart=[0,1,2,3].map(c=>[0,c,1]);
  }
  chapter5(79,'sol','energy',78,30,'hall_1','small',{people:4});
  chapter5(80,'daon','material',86,33,'hall_1',null,{wall:0});
  chapter5(81,'neoul','parts',153,33,'hall_1','big',{raids:1});
  chapter5(82,'nuri','medical',40,24,'yard_night',null,{beams:1,every:2});
  chapter5(83,'daon','material',234,36,'hall_2','big',{wall:70,raids:2});
  chapter5(84,'daon','material',327,28,'hall_3','big',{wall:60,raids:2,any:true});
  chapter5(85,'daon','medical',80,30,'bunker_gate','big',{raids:1,people:4});
  chapter5(86,'daon','material',155,32,'bunker_door');
  chapter5(87,'sol','energy',97,34,'bunker_tunnel',null,{people:1,slide:true,roofLoss:14,roofLift:5});
  chapter5(88,'nuri','medical',2,30,'bunker_room',null,{bedGoal:184,heal:6});
  chapter5(89,'neoul','energy',228,21,'bunker_machine',null,{any:true});
  pairGoal(81,{parts:90,energy:63});
  pairGoal(83,{material:120,energy:114});
  pairGoal(86,{material:91,parts:64});
  // 3부 1장 · 방패가 올 때까지 (스테이지 90~100). 시작 값(자동 풀이로 목표 조정).
  function part3ch1(id, who, block, need, moves, bg, extra = {}) {
    const S = { need, moves, ...extra };
    if (S.people) S.per = need / S.people;
    const kind = S.people ? 'rescue' : (S.any || S.shield) ? 'rest' : 'build';
    HG.stages[id] = p2(id, who, kind, {
      mode: 'p3ch1', part: 3, block, rows: 7, cols: 7, lay: 'TB', colors: P2_LR.slice(),
      fixedGoal: true, S, bg: ['p3c1_' + bg, null, null],
    });
  }
  part3ch1(90, 'daon', 'material', 188, 24, 'street_1', { any: true, rubbleProp: true });
  part3ch1(91, 'neoul', 'parts', 67, 26, 'street_1', { speakerProp: true });
  part3ch1(92, 'nuri', 'medical', 109, 28, 'street_2', { shellGap: 6 });
  part3ch1(93, 'nuri', 'medical', 75, 28, 'street_2', { people: 3, shellGap: 5 });
  part3ch1(94, 'daon', 'material', 80, 30, 'street_2', { shellGap: 5, barrierCell: true, barrierProp: true });
  part3ch1(95, 'sol', 'energy', 69, 28, 'kinder', { people: 3, shellGap: 4 });
  part3ch1(96, 'sol', 'energy', 110, 30, 'tunnel_1', { shellGap: 4, lamps: 5 });
  part3ch1(97, 'sol', 'medical', 132, 30, 'tunnel_2', { people: 4, shellGap: 4 });
  part3ch1(98, 'daon', 'material', 24, 24, 'street_3', { survive: true, aux: ['material', 'parts'], shellGap: 2, barrierCell: true, wall: 70, wallDmg: 45, wallHeal: 0.5, fleetSupport: true });
  part3ch1(99, 'neoul', 'parts', 26, 26, 'street_3', { survive: true, aux: ['material', 'parts', 'medical', 'energy'], shellGap: 3, shells: 2, barrierCell: true, wall: 60, wallDmg: 20, wallHeal: 1 });
  part3ch1(100, 'sol', 'energy', 7, 30, 'street_3', { shield: 7, perRow: 38, shellGap: 3, any: true });
  pairGoal(92, { medical: 70, material: 39 });
  pairGoal(96, { energy: 68, parts: 42 });
  pairGoal(97, { medical: 72, energy: 60 });
  // 3부 2장 · 돌아오는 길 (스테이지 101~108). 시작 값(자동 풀이로 조정).
  function part3ch2(id, who, block, need, moves, bg, extra = {}) {
    const S = { need, moves, ...extra };
    if (S.people) S.per = need / S.people;
    const kind = S.people ? 'rescue' : S.any ? 'rest' : 'build';
    HG.stages[id] = p2(id, who, kind, {
      mode: 'p3ch2', part: 3, block, rows: 7, cols: 7, lay: 'TB', colors: P2_LR.slice(),
      fixedGoal: true, S, bg: [bg, null, null],
    });
  }
  part3ch2(101, 'neoul', 'parts', 100, 26, 'p3c2_hangar', { engineProp: true });
  part3ch2(102, 'neoul', 'parts', 70, 26, 'p3c2_hangar', { lensProp: true });
  part3ch2(103, 'neoul', 'parts', 196, 24, 'p3c2_whale_bay', { any: true, lanternProp: true });
  part3ch2(104, 'sol', 'energy', 77, 26, 'p3c2_park_night', { night: true, purpleCols: 1, growEvery: 2, lightNeed: 12 });
  part3ch2(105, 'sol', 'energy', 126, 28, 'ch3_forest', { night: true, people: 3, purpleCols: 2, growEvery: 2, lightNeed: 12 });
  part3ch2(106, 'sol', 'energy', 144, 28, 'p3c2_hill_road', { night: true, people: 1, purpleCols: 2, growEvery: 1, lightNeed: 10 });
  part3ch2(107, 'daon', 'medical', 134, 30, 'p3c2_hall_rain', { rain: true, leakCols: [2, 3, 5], leakGaps: [2, 2, 3], roofPer: 10, waterMax: 15 });
  part3ch2(108, 'nuri', 'medical', 196, 24, 'p3c2_hall_sun', { any: true });
  pairGoal(101, { parts: 60, material: 40 });
  pairGoal(105, { energy: 75, medical: 51 });
  pairGoal(106, { energy: 84, material: 60 });
  pairGoal(107, { medical: 74, material: 60 });
  // 3부 3장 · 귀환 대기소 (스테이지 109~117). 시작 값(자동 풀이로 조정).
  function part3ch3(id, who, block, need, moves, bg, extra = {}) {
    const S = { need, moves, ...extra };
    if (S.people) S.per = need / S.people;
    const kind = S.people ? 'rescue' : S.any ? 'rest' : 'build';
    HG.stages[id] = p2(id, who, kind, {
      mode: 'p3ch3', part: 3, block, rows: 7, cols: 7, lay: 'TB', colors: P2_LR.slice(),
      fixedGoal: true, S, bg: [bg, null, null],
    });
  }
  part3ch3(109, 'daon', 'material', 306, 26, 'p3c3_lot_1', {
    matAny: { material: 76, any: 230 }, canopyProp: true,
    eggs: { gap: 4, count: 1, cd: 5, max: 3, roofMax: 100, dmg: 25 },
  });
  part3ch3(110, 'sol', 'energy', 80, 28, 'p3c3_lot_1', {
    people: 2, canopyFixed: 3,
    eggs: { gap: 3, count: 1, cd: 5, max: 3, roofMax: 100, dmg: 25 },
  });
  part3ch3(111, 'daon', 'material', 154, 30, 'p3c3_lot_1', {
    canopyFixed: 3,
    eggs: { gap: 3, count: 2, cd: 4, max: 4, roofMax: 100, dmg: 25 },
  });
  part3ch3(112, 'neoul', 'parts', 47, 26, 'p3c3_archive', {
    memoryProp: true,
    noise: { start: 3, spreadGap: 0, thickenAfter: 6, max: 0 },
  });
  part3ch3(113, 'neoul', 'parts', 84, 28, 'p3c3_archive', {
    memoryFixed: 3, blueprintScreen: true,
    noise: { start: 3, spreadGap: 5, thickenAfter: 6, max: 20 },
  });
  part3ch3(114, 'neoul', 'parts', 268, 24, 'p3c3_archive', {
    any: true, memoryFixed: 3, archiveReady: true,
  });
  part3ch3(115, 'daon', 'material', 73, 26, 'p3c3_site', { roofStage: 1 });
  part3ch3(116, 'daon', 'material', 122, 28, 'p3c3_site', { roofStage: 2 });
  part3ch3(117, 'daon', 'material', 262, 24, 'p3c3_roof_sunset', { any: true, sunset: true });
  pairGoal(111, { material: 88, energy: 66 });
  pairGoal(113, { parts: 46, energy: 38 });
  pairGoal(116, { material: 68, parts: 54 });
  // 3부 4장 · 이어 붙인 목소리 (스테이지 118~125). 시작 값(자동 풀이로 목표 조정).
  function part3ch4(id, who, block, need, moves, bg, extra = {}) {
    const S = { need, moves, ...extra };
    const kind = S.any ? 'rest' : 'build';
    HG.stages[id] = p2(id, who, kind, {
      mode: 'p3ch4', part: 3, block, rows: 7, cols: 7, lay: 'TB', colors: P2_LR.slice(),
      fixedGoal: true, S, bg: [bg, null, null],
    });
  }
  part3ch4(118, 'sol', 'energy', 62, 24, 'ch3_home_night', {
    contrail: { lines: [[[4, 1], [4, 2], [4, 3], [4, 4], [4, 5]]], spreadGap: 0, newLineGap: 0, thickenAfter: 6, max: 0 },
  });
  part3ch4(119, 'sol', 'energy', 106, 26, 'ch3_alley', {
    contrail: { lines: [[[2, 1], [2, 2], [2, 3], [2, 4]], [[5, 2], [5, 3], [5, 4], [5, 5]]], spreadGap: 6, newLineGap: 0, thickenAfter: 6, max: 20 },
  });
  part3ch4(120, 'neoul', 'energy', 120, 26, 'p3c2_park_night', {
    radioSetProp: true, screenBase: 0,
    cable: [[0, 3], [1, 3], [2, 3], [3, 3], [4, 3], [5, 3], [6, 3]],
    contrail: { lines: [[[2, 2], [2, 3], [2, 4]], [[3, 2], [3, 3], [3, 4]]], spreadGap: 6, newLineGap: 0, thickenAfter: 6, max: 20 },
  });
  part3ch4(121, 'sol', 'parts', 65, 26, 'p3c2_park_night', {
    radioSetFixed: 3, screenBase: 1, skyChase: true,
    cable: [[0, 2], [1, 2], [2, 2], [3, 2], [3, 3], [3, 4], [4, 4], [5, 4], [6, 4]],
    contrail: { lines: [[[2, 2], [2, 3], [2, 4], [2, 5]], [[4, 1], [4, 2], [4, 3], [4, 4]]], spreadGap: 5, newLineGap: 10, thickenAfter: 6, max: 20 },
  });
  part3ch4(122, 'neoul', 'energy', 138, 28, 'p3c2_park_night', {
    radioSetFixed: 3, screenBase: 2, skyChase: true,
    cable: [[0, 1], [1, 1], [2, 1], [2, 2], [2, 3], [3, 3], [4, 3], [4, 4], [4, 5], [5, 5], [6, 5]],
    contrail: { lines: [[[1, 1], [1, 2], [1, 3], [1, 4]], [[3, 2], [3, 3], [3, 4], [3, 5]], [[5, 2], [5, 3], [5, 4], [5, 5]]], spreadGap: 4, newLineGap: 8, thickenAfter: 6, max: 20 },
  });
  part3ch4(123, 'nuri', 'medical', 64, 24, 'p3c4_ward_night', { ward: 123 });
  part3ch4(124, 'nuri', 'medical', 284, 24, 'p3c4_ward_night', { ward: 124, medAny: { medical: 70, any: 214 } });
  part3ch4(125, 'nuri', 'medical', 242, 22, 'p3c4_roof_dawn', { any: true, dawnRoof: true });
  pairGoal(119, { energy: 58, medical: 48 });
  pairGoal(120, { energy: 66, parts: 54 });
  pairGoal(122, { energy: 70, parts: 68 });
  // 3부 5장 · 공장을 멈추러 (스테이지 126~132). 시작 값(자동 풀이로 목표 조정).
  function part3ch5(id, who, block, need, moves, bg, extra = {}) {
    const S = { need, moves, ...extra };
    const kind = S.people ? 'rescue' : S.any ? 'rest' : 'build';
    HG.stages[id] = p2(id, who, kind, {
      mode: 'p3ch5', part: 3, block, rows: 7, cols: 7, lay: 'TB', colors: P2_LR.slice(),
      fixedGoal: true, S, bg: [bg, null, null],
    });
  }
  part3ch5(126, 'daon', 'material', 74, 24, 'p3c5_door_storm', {
    braceProp: true,
    typhoon: { rings: [2], dirs: [1], gap: 4, dmg: 21, doorMax: 100, doorStart: 62 },
  });
  part3ch5(127, 'neoul', 'parts', 156, 26, 'p3c5_hangar_storm', {
    braceFixed: 3, mechanicProp: true,
    typhoon: { rings: [2], dirs: [-1], gap: 3, dmg: 17, doorMax: 100, doorStart: 66 },
  });
  part3ch5(128, 'sol', 'material', 172, 28, 'p3c5_hangar_storm', {
    braceFixed: 3, people: 2,
    typhoon: { rings: [1, 3], dirs: [-1, 1], gap: 3, dmg: 19, doorMax: 100, doorStart: 61 },
  });
  part3ch5(129, 'neoul', 'parts', 116, 26, 'p3c3_archive', {
    memoryProp: true,
    noise: { start: 4, spreadGap: 6, thickenAfter: 6, max: 20 },
  });
  part3ch5(130, 'neoul', 'parts', 230, 22, 'p3c3_archive', {
    any: true, memoryFixed: 3, archiveFinal: true,
  });
  part3ch5(131, 'daon', 'material', 108, 24, 'p3c5_tool_corner', {
    toolboxProp: true,
  });
  part3ch5(132, 'daon', 'material', 230, 22, 'p3c5_whale_bay_night', {
    any: true, whaleNight: true,
  });
  pairGoal(127, { parts: 78, medical: 78 });
  pairGoal(128, { material: 86, energy: 86 });
  pairGoal(129, { parts: 58, energy: 58 });
  pairGoal(131, { material: 54, parts: 54 });
  // 4부 1장 · 제비호의 출격 (스테이지 133~137). 시작 값(자동 풀이로 목표 조정).
  function part4ch1(id, who, block, need, moves, bg, extra = {}) {
    const S = { need, moves, ...extra };
    const kind = S.any ? 'rest' : 'build';
    HG.stages[id] = p2(id, who, kind, {
      mode: 'p4ch1', part: 4, block, rows: 7, cols: 7, lay: 'TB', colors: P2_LR.slice(),
      fixedGoal: true, S, bg: [bg, null, null],
    });
  }
  part4ch1(133, 'neoul', 'parts', 60, 24, 'p4c1_swallow_bay_night', { buildBar: 'engine' });
  part4ch1(134, 'daon', 'material', 66, 24, 'p4c1_swallow_bay_night', { buildBar: 'platform' });
  part4ch1(135, 'daon', 'material', 144, 26, 'p4c1_swallow_bay_night', { buildBar: 'wing' });
  part4ch1(136, 'daon', 'material', 285, 24, 'p3c5_tool_corner', { buildBar: 'pack', matAny: { material: 70, any: 215 } });
  part4ch1(137, 'daon', 'material', 248, 22, 'p4c1_swallow_bay_dawn', { any: true, dawnLight: true });
  pairGoal(135, { material: 72, parts: 72 });
  // 4부 2장 · 붙잡힌 목소리 (스테이지 138~145). 시작 값(자동 풀이로 목표·장치 조정).
  function part4ch2(id, who, block, need, moves, bg, extra = {}) {
    const S = { need, moves, ...extra };
    const kind = S.any ? 'rest' : 'build';
    HG.stages[id] = p2(id, who, kind, {
      mode: 'p4ch2', part: 4, block, rows: 7, cols: 7, lay: 'TB', colors: P2_LR.slice(),
      fixedGoal: true, S, bg: [bg, null, null],
    });
  }
  part4ch2(138, 'sol', 'energy', 59, 24, 'p4c2_park_morning', {
    replica: { rise: 3, release: 10, start: 0, releaseBlock: 'energy', barColor: '#FFD25A' },
  });
  part4ch2(139, 'sol', 'energy', 120, 26, 'p4c2_park_morning', {
    replica: { rise: 3, release: 9, start: 1, releaseBlock: 'energy', barColor: '#FFD25A' },
  });
  part4ch2(140, 'neoul', 'parts', 64, 24, 'p4c2_broadcast_room', {
    replica: { rise: 3, release: 11, start: 0, releaseBlock: 'parts', barColor: '#96C8FF' },
  });
  part4ch2(141, 'neoul', 'parts', 120, 26, 'p4c2_broadcast_room', {
    replica: { rise: 3, release: 9, start: 1, releaseBlock: 'parts', barColor: '#96C8FF' },
  });
  part4ch2(142, 'nuri', 'medical', 60, 24, 'p4c2_ward_morning', {
    replica: { rise: 3, release: 11, start: 0, releaseBlock: 'medical', barColor: '#78DC8C' },
  });
  part4ch2(143, 'nuri', 'medical', 120, 26, 'p4c2_ward_morning', {
    replica: { rise: 3, release: 9, start: 1, releaseBlock: 'medical', barColor: '#78DC8C' },
  });
  part4ch2(144, 'daon', 'material', 234, 28, 'p3c2_whale_bay', {
    replica: { rise: 3, start: 0, lantern: true, lanternDrop: 3 },
  });
  part4ch2(145, 'sol', 'energy', 232, 22, 'p3c2_whale_bay', {
    any: true, replica: { start: 2, fixedClearAt: 0.25 },
  });
  pairGoal(139, { energy: 60, medical: 60 });
  pairGoal(141, { parts: 60, material: 60 });
  pairGoal(143, { medical: 60, energy: 60 });
  pairGoal(144, { material: 34, parts: 50, medical: 66, energy: 84 });

  // 4부 3장 · 가라앉는 잔해 (스테이지 146~148). 시작 값(자동 풀이로 목표·장치 조정).
  function part4ch3(id, who, block, need, moves, bg, extra = {}) {
    const S = { need, moves, ...extra };
    const kind = S.any ? 'rest' : 'build';
    HG.stages[id] = p2(id, who, kind, {
      mode: 'p4ch3', part: 4, block, rows: 7, cols: 7, lay: 'TB', colors: P2_LR.slice(),
      fixedGoal: true, S, bg: [bg, null, null],
    });
  }
  part4ch3(146, 'daon', 'material', 66, 24, 'p4c3_yard_morning', {
    buildBar: 'levee', wreck: { push: 4, n: 2, reduceAt: 2 },
  });
  part4ch3(147, 'daon', 'parts', 142, 26, 'p4c3_yard_morning', {
    buildBar: 'tow', wreck: { push: 2, n: 3, slowAt: 2 },
  });
  part4ch3(148, 'nuri', 'medical', 252, 22, 'p4c3_yard_morning', {
    any: true, dockRest: true,
  });
  pairGoal(147, { parts: 71, material: 71 });

  // 5부 1장 · 모으는 다리 (스테이지 149~155). 시작 값(자동 풀이로 목표·장치 조정).
  function part5ch1(id, who, block, need, moves, bg, extra = {}) {
    const S = { need, moves, ...extra };
    const kind = S.any ? 'rest' : 'build';
    HG.stages[id] = p2(id, who, kind, {
      mode: 'p5ch1', part: 5, block, rows: 7, cols: 7, lay: 'TB', colors: P2_LR.slice(),
      fixedGoal: true, S, bg: [bg, null, null],
    });
  }
  part5ch1(149, 'daon', 'material', 44, 22, 'p5c1_hill_lot_morning', { buildBar: 'house' });
  part5ch1(150, 'daon', 'material', 80, 24, 'p5c1_hill_lot_morning', { buildBar: 'house' });
  part5ch1(151, 'daon', 'material', 44, 24, 'p4c3_yard_morning', {
    leg: { every: 3, start: [{ row: 6, from: 2 }] },
  });
  part5ch1(152, 'daon', 'material', 78, 26, 'p4c3_yard_morning', {
    leg: { every: 3, start: [{ row: 6, from: 0 }] },
  });
  part5ch1(153, 'daon', 'material', 215, 24, 'p4c3_yard_morning', {
    matAny: { material: 42, any: 173 },
    leg: { every: 0, start: [{ row: 6, from: 3 }, { row: 5, from: 5 }] },
  });
  part5ch1(154, 'daon', 'material', 108, 28, 'p5c1_hill_lot_morning', {
    leg: { every: 3, start: [{ row: 6, from: 0 }, { row: 5, from: 5 }], stitched: true },
  });
  part5ch1(155, 'daon', 'material', 180, 22, 'p5c1_hill_lot_evening', { any: true });
  pairGoal(150, { material: 40, parts: 40 });
  pairGoal(152, { material: 37, energy: 41 });
  pairGoal(154, { material: 40, medical: 68 });

  // 5부 2장 · 집을 짓는 실 (스테이지 156~162). 시작 값(실제 게임 100회로 조정).
  function part5ch2(id, who, block, need, moves, bg, extra = {}) {
    const S = { need, moves, ...extra };
    const kind = S.any ? 'rest' : 'build';
    HG.stages[id] = p2(id, who, kind, {
      mode: 'p5ch2', part: 5, block, rows: 7, cols: 7, lay: 'TB', colors: P2_LR.slice(),
      fixedGoal: true, S, bg: [bg, null, null],
    });
  }
  part5ch2(156, 'neoul', 'parts', 51, 22, 'p5c2_hangar_site', { buildBar: 'frame' });
  part5ch2(157, 'neoul', 'parts', 96, 24, 'p5c2_hangar_frame', { buildBar: 'roof' });
  part5ch2(158, 'neoul', 'parts', 56, 24, 'p5c2_hangar_roof', {
    web: { every: 3, len: 3, max: 16, start: [] },
  });
  part5ch2(159, 'neoul', 'parts', 106, 26, 'p5c2_hangar_roof', {
    web: { every: 3, len: 4, max: 16, start: [[[3, 1], [3, 2], [3, 3], [3, 4]]] },
  });
  part5ch2(160, 'neoul', 'parts', 248, 24, 'p5c2_hangar_roof', {
    partsAny: { parts: 48, any: 200 },
    web: {
      every: 0, len: 4, max: 16,
      start: [
        [[1, 1], [2, 1], [3, 1], [4, 1]],
        [[3, 3], [3, 4], [3, 5], [3, 6]],
        [[5, 2], [5, 3], [5, 4], [5, 5]],
      ],
    },
  });
  part5ch2(161, 'neoul', 'parts', 117, 28, 'p5c2_hangar_done', {
    buildBar: 'door',
    web: {
      every: 2, len: 4, max: 20,
      start: [
        [[1, 0], [1, 1], [1, 2], [1, 3]],
        [[2, 5], [3, 5], [4, 5], [5, 5]],
      ],
    },
  });
  part5ch2(162, 'neoul', 'parts', 205, 22, 'p5c2_hangar_night', { any: true });
  pairGoal(157, { parts: 48, material: 48 });
  pairGoal(159, { parts: 53, medical: 53 });
  pairGoal(161, { parts: 55, energy: 62 });

  // 5부 3장 · 퍼지는 씨앗 (스테이지 163~169). 시작 값(실제 게임 100회로 조정).
  function part5ch3(id, who, block, need, moves, bg, extra = {}) {
    const S = { need, moves, ...extra };
    const kind = S.any ? 'rest' : 'build';
    HG.stages[id] = p2(id, who, kind, {
      mode: 'p5ch3', part: 5, block, rows: 7, cols: 7, lay: 'TB', colors: P2_LR.slice(),
      fixedGoal: true, S, bg: [bg, null, null],
    });
  }
  part5ch3(163, 'nuri', 'medical', 92, 22, 'p5c3_clinic_tent', { buildBar: 'floor' });
  part5ch3(164, 'nuri', 'material', 56, 24, 'p5c3_clinic_floor', { buildBar: 'clinic' });
  part5ch3(165, 'nuri', 'medical', 56, 24, 'p5c3_clinic_built', {
    seed: { every: 3, n: 1, max: 14, start: [] },
  });
  part5ch3(166, 'nuri', 'medical', 124, 26, 'p5c3_clinic_built', {
    seed: { every: 4, n: 2, max: 16, start: [[4, 2], [2, 4]] },
  });
  part5ch3(167, 'nuri', 'medical', 248, 24, 'p5c3_clinic_built', {
    medAny: { medical: 48, any: 200 },
    seed: { every: 0, n: 0, max: 16, start: [[1, 1], [2, 4], [4, 2], [4, 5], [5, 1], [6, 4]] },
  });
  part5ch3(168, 'nuri', 'medical', 130, 28, 'p5c3_clinic_built', {
    seed: { every: 3, n: 2, max: 18, start: [[5, 2], [4, 5], [2, 1], [1, 4]] },
  });
  part5ch3(169, 'nuri', 'medical', 205, 22, 'p5c3_clinic_evening', { any: true });
  pairGoal(163, { medical: 46, material: 46 });
  pairGoal(166, { medical: 62, energy: 62 });
  pairGoal(168, { medical: 64, parts: 66 });

  // 5부 4장 · 우리라고 부르는 목소리 (스테이지 170~177). 시작 값은 지시서 5장, 실제 게임 100회로 조정.
  // fake: every 차례마다 예고된 블록 n개가 가짜로 (0이면 새로 생기지 않음), max 판에 있을 수 있는 가짜 수, start 처음 가짜 수, dead 처음부터 굳은 돌 [줄, 열]
  function part5ch4(id, block, need, moves, bg, extra = {}) {
    HG.stages[id] = p2(id, 'sol', extra.any ? 'rest' : 'build', {
      mode: 'p5ch4', part: 5, block, rows: 7, cols: 7, lay: 'TB', colors: P2_LR.slice(),
      fixedGoal: true, S: { need, moves, ...extra }, bg: [bg, null, null],
    });
  }
  part5ch4(170, 'energy', 48, 22, 'p4c2_park_morning', { buildBar: 'tower' });
  part5ch4(171, 'energy', 96, 24, 'p5c4_station_tower', { buildBar: 'radio' });
  part5ch4(172, 'energy', 63, 24, 'p5c4_station_built', { fake: { every: 3, n: 4, max: 12, start: 0 } });
  part5ch4(173, 'energy', 148, 26, 'p5c4_station_built', { fake: { every: 3, n: 5, max: 14, start: 4 } });
  part5ch4(174, 'energy', 254, 24, 'p5c4_station_built', {
    energyAny: { energy: 54, any: 200 },
    fake: { every: 0, n: 0, max: 14, start: 14, dead: [[2, 2], [4, 4], [5, 1]] },
  });
  part5ch4(175, 'energy', 100, 24, 'p5c4_station_built', { buildBar: 'speaker' });
  part5ch4(176, 'energy', 168, 28, 'p5c4_station_built', { buildBar: 'route', fake: { every: 2, n: 8, max: 20, start: 8 } });
  part5ch4(177, 'energy', 205, 22, 'p5c4_station_sunset', { any: true });
  pairGoal(171, { energy: 48, parts: 48 });
  pairGoal(173, { energy: 74, medical: 74 });
  pairGoal(175, { energy: 50, material: 50 });
  pairGoal(176, { energy: 84, parts: 84 });

  // 5부 5장 · 내 목소리 (스테이지 178~185). 시작 값은 지시서 5장, 목표 수는 실제 게임 100~300회로 조정.
  // truman: at 처음 칸 [줄, 열], mode = stone(지나간 칸이 돌) | alt(돌·도움 번갈아) | help(네 칸 모아 줌) | shield(코어 빛을 막음)
  // aim: every 차례마다 빛, reach 트루먼에게서 떨어진 줄 수, stones 못 막으면 돌이 되는 블록 수. mix: 처음에만 있는 거미줄·새싹·가짜
  function part5ch5(id, who, block, need, moves, bg, extra = {}) {
    HG.stages[id] = p2(id, who, extra.any ? 'rest' : 'build', {
      mode: 'p5ch5', part: 5, block, rows: 7, cols: 7, lay: 'TB', colors: P2_LR.slice(),
      fixedGoal: true, S: { need, moves, ...extra }, bg: [bg, null, null],
    });
  }
  part5ch5(178, 'sol', 'energy', 96, 24, 'p5c5_village_path', { buildBar: 'path' });
  part5ch5(179, 'daon', 'material', 248, 24, 'p5c5_village_fence', { buildBar: 'homes', matAny: { material: 48, any: 200 } });
  part5ch5(180, 'sol', 'energy', 56, 24, 'p5c5_village_day', { truman: { at: [3, 3], mode: 'stone' } });
  part5ch5(181, 'neoul', 'parts', 144, 26, 'p5c5_village_day', { truman: { at: [3, 3], mode: 'alt' } });
  part5ch5(182, 'sol', 'energy', 374, 22, 'p5c5_village_day', {
    energyAny: { energy: 74, any: 300 }, truman: { at: [3, 3], mode: 'help' }, mix: { sprout: [[1, 1], [2, 5], [5, 1], [5, 5]] },
  });
  part5ch5(183, 'sol', 'energy', 256, 28, 'p5c5_village_dark', {
    truman: { at: [3, 3], mode: 'shield' }, aim: { every: 4, reach: 2, stones: 7 },
    mix: { web: [[1, 1], [1, 2], [1, 3], [1, 4]], sprout: [[5, 1], [5, 5]], fake: 4 },
  });
  part5ch5(184, 'sol', 'energy', 248, 20, 'p5c5_village_dark', { buildBar: 'lamps', energyAny: { energy: 48, any: 200 }, aim: { every: 3, reach: 9, stones: 5 } });
  part5ch5(185, 'bomi', 'medical', 205, 22, 'p5c5_village_evening', { any: true });
  pairGoal(178, { energy: 48, material: 48 });
  pairGoal(181, { parts: 72, medical: 72 });
  pairGoal(183, { material: 64, parts: 64, medical: 64, energy: 64 });
  HG.stages.last = 185;

  // ---------- 수정 47: 갑자기 어려워지던 판 풀기 (보통 사람 성공률 12~48% → 40~65%) ----------
  // 숫자 = 새 값 (주석 = 예전 값)
  const TUNE = {
    48: { moves: 33 },          // 30
    63: { moves: 38 },          // 32
    67: { moves: 40 },          // 36
    77: { water: 3 },           // 2 (물이 차는 차례)
    83: { moves: 39 },          // 36
    87: { roofLoss: 12 },       // 14
    98: { wallDmg: 38 },        // 45
    128: { moves: 32 },         // 28
    144: { moves: 34 },         // 28
    147: { moves: 28 },         // 26
    154: { 'leg.every': 4 },    // 3
    176: { moves: 31 },         // 28
    183: { moves: 31 },         // 28
  };
  const at = (S, path) => { const p = path.split('.'); while (p.length > 1) S = S[p.shift()]; return [S, p[0]]; };
  for (const id in TUNE) for (const k in TUNE[id]) { const [o, f] = at(HG.stages[id].S, k); o[f] = TUNE[id][k]; }

  // ---------- 수정 50: 난이도 고르게 ----------
  // 숫자 = 새 값 (주석 = 예전 값). 목표 수를 바꿈. 잔해만 치우는 여섯 판은 이동 수, 99판은 방벽 피해.
  const TUNE50 = {
    8: { need: 36 }, // 42
    9: { need: 60 }, // 45
    10: { need: 36 }, // 42
    11: { need: 62 }, // 45
    12: { need: 37 }, // 42
    13: { need: 65 }, // 45
    14: { need: 37 }, // 42
    15: { moves: 17 }, // 27
    16: { moves: 18 }, // 27
    17: { per: 10 }, // 7
    18: { moves: 17 }, // 27
    19: { moves: 18 }, // 27
    20: { per: 10 }, // 7
    21: { moves: 20 }, // 26
    22: { per: 12 }, // 14
    23: { moves: 20 }, // 26
    24: { per: 12 }, // 14
    25: { need: 32 }, // 20
    26: { need: 20 }, // 18
    27: { need: 83 }, // 82
    28: { need: 37 }, // 32
    29: { need: 80 }, // 73
    30: { 'pair.material': 82, 'pair.medical': 70, need: 152, per: 152 }, // 70 / 60 / 130 / 130
    31: { need: 195 }, // 190
    32: { need: 89 }, // 83
    34: { need: 85 }, // 77
    36: { need: 215 }, // 204
    37: { need: 88 }, // 84
    38: { need: 59 }, // 46
    40: { per: 87, need: 87 }, // 78 / 78
    42: { need: 75 }, // 78
    43: { need: 69 }, // 63
    44: { need: 68 }, // 65
    45: { need: 78 }, // 48
    46: { need: 195 }, // 218
    47: { need: 82 }, // 78
    48: { need: 16 }, // 18
    49: { need: 66 }, // 48
    50: { need: 205 }, // 246
    52: { need: 82 }, // 55
    53: { need: 81 }, // 64
    54: { need: 90 }, // 53
    55: { need: 69 }, // 41
    56: { need: 72 }, // 48
    57: { need: 72 }, // 48
    58: { need: 68 }, // 51
    59: { 'pair.energy': 101, 'pair.parts': 83, need: 184 }, // 63 / 52 / 115
    60: { need: 82 }, // 80
    61: { per: 13, need: 65 }, // 14 / 70
    62: { 'pair.material': 51, 'pair.medical': 63, need: 114, per: 38 }, // 57 / 69 / 126 / 42
    63: { per: 55, need: 55 }, // 62 / 62
    64: { need: 205 }, // 230
    65: { need: 85 }, // 80
    66: { need: 77 }, // 72
    67: { 'pair.energy': 113, 'pair.parts': 81, need: 194 }, // 118 / 85 / 203
    68: { need: 215 }, // 247
    71: { need: 69 }, // 72
    72: { need: 82 }, // 93
    76: { need: 77 }, // 70
    78: { need: 210 }, // 226
    79: { per: 21, need: 84 }, // 19.5 / 78
    80: { need: 88 }, // 86
    82: { need: 65 }, // 40
    83: { 'pair.material': 114, 'pair.energy': 108, need: 222 }, // 120 / 114 / 234
    84: { need: 300 }, // 327
    85: { per: 21, need: 84 }, // 20 / 80
    86: { 'pair.material': 86, 'pair.parts': 60, need: 146 }, // 91 / 64 / 155
    88: { bedGoal: 167 }, // 184
    89: { need: 210 }, // 228
    90: { need: 285 }, // 188
    91: { need: 68 }, // 67
    94: { need: 73 }, // 80
    95: { per: 24, need: 72 }, // 23 / 69
    96: { 'pair.energy': 73, 'pair.parts': 45, need: 118 }, // 68 / 42 / 110
    97: { 'pair.medical': 76, 'pair.energy': 64, need: 140, per: 35 }, // 72 / 60 / 132 / 33
    99: { wallDmg: 24 }, // 20
    101: { 'pair.parts': 69, 'pair.material': 46, need: 115 }, // 60 / 40 / 100
    103: { need: 255 }, // 196
    104: { need: 73 }, // 77
    105: { 'pair.energy': 81, 'pair.medical': 54, need: 135, per: 45 }, // 75 / 51 / 126 / 42
    106: { 'pair.energy': 80, 'pair.material': 57, need: 137, per: 137 }, // 84 / 60 / 144 / 144
    108: { need: 260 }, // 196
    110: { per: 39, need: 78 }, // 40 / 80
    111: { 'pair.material': 83, 'pair.energy': 62, need: 145 }, // 88 / 66 / 154
    112: { need: 53 }, // 47
    113: { 'pair.parts': 57, 'pair.energy': 47, need: 104 }, // 46 / 38 / 84
    114: { need: 245 }, // 268
    115: { need: 66 }, // 73
    117: { need: 245 }, // 262
    119: { 'pair.energy': 61, 'pair.medical': 51, need: 112 }, // 58 / 48 / 106
    120: { 'pair.energy': 60, 'pair.parts': 49, need: 109 }, // 66 / 54 / 120
    121: { need: 66 }, // 65
    122: { 'pair.energy': 66, 'pair.parts': 64, need: 130 }, // 70 / 68 / 138
    125: { need: 220 }, // 242
    126: { need: 67 }, // 74
    127: { 'pair.parts': 69, 'pair.medical': 69, need: 138 }, // 78 / 78 / 156
    129: { 'pair.parts': 63, 'pair.energy': 63, need: 126 }, // 58 / 58 / 116
    131: { 'pair.material': 56, 'pair.parts': 56, need: 112 }, // 54 / 54 / 108
    133: { need: 61 }, // 60
    134: { need: 63 }, // 66
    135: { 'pair.material': 62, 'pair.parts': 62, need: 124 }, // 72 / 72 / 144
    136: { 'matAny.material': 68, 'matAny.any': 210, need: 278 }, // 70 / 215 / 285
    137: { need: 230 }, // 248
    138: { need: 61 }, // 59
    139: { 'pair.energy': 58, 'pair.medical': 58, need: 116 }, // 60 / 60 / 120
    140: { need: 62 }, // 64
    141: { 'pair.parts': 57, 'pair.material': 57, need: 114 }, // 60 / 60 / 120
    142: { need: 59 }, // 60
    143: { 'pair.medical': 58, 'pair.energy': 58, need: 116 }, // 60 / 60 / 120
    144: { 'pair.material': 33, 'pair.parts': 49, 'pair.medical': 65, 'pair.energy': 83, need: 230 }, // 34 / 50 / 66 / 84 / 234
    146: { need: 64 }, // 66
    147: { 'pair.parts': 66, 'pair.material': 66, need: 132 }, // 71 / 71 / 142
    148: { need: 235 }, // 252
    149: { need: 58 }, // 44
    150: { 'pair.material': 59, 'pair.parts': 59, need: 118 }, // 40 / 40 / 80
    151: { need: 43 }, // 44
    153: { 'matAny.material': 65, 'matAny.any': 270, need: 335 }, // 42 / 173 / 215
    154: { 'pair.material': 39, 'pair.medical': 67, need: 106 }, // 40 / 68 / 108
    155: { need: 225 }, // 180
    156: { need: 57 }, // 51
    157: { 'pair.parts': 59, 'pair.material': 59, need: 118 }, // 48 / 48 / 96
    158: { need: 58 }, // 56
    159: { 'pair.parts': 55, 'pair.medical': 55, need: 110 }, // 53 / 53 / 106
    160: { 'partsAny.parts': 58, 'partsAny.any': 240, need: 298 }, // 48 / 200 / 248
    161: { 'pair.parts': 51, 'pair.energy': 57, need: 108 }, // 55 / 62 / 117
    162: { need: 225 }, // 205
    163: { 'pair.medical': 54, 'pair.material': 54, need: 108 }, // 46 / 46 / 92
    164: { need: 63 }, // 56
    165: { need: 63 }, // 56
    166: { 'pair.medical': 61, 'pair.energy': 61, need: 122 }, // 62 / 62 / 124
    167: { 'medAny.medical': 58, 'medAny.any': 245, need: 303 }, // 48 / 200 / 248
    168: { 'pair.medical': 61, 'pair.parts': 63, need: 124 }, // 64 / 66 / 130
    169: { need: 225 }, // 205
    170: { need: 58 }, // 48
    171: { 'pair.energy': 61, 'pair.parts': 61, need: 122 }, // 48 / 48 / 96
    172: { need: 68 }, // 63
    173: { 'pair.energy': 68, 'pair.medical': 68, need: 136 }, // 74 / 74 / 148
    174: { 'energyAny.energy': 67, 'energyAny.any': 250, need: 317 }, // 54 / 200 / 254
    175: { 'pair.energy': 61, 'pair.material': 61, need: 122 }, // 50 / 50 / 100
    176: { 'pair.energy': 82, 'pair.parts': 82, need: 164 }, // 84 / 84 / 168
    177: { need: 235 }, // 205
    178: { 'pair.energy': 60, 'pair.material': 60, need: 120 }, // 48 / 48 / 96
    179: { 'matAny.material': 68, 'matAny.any': 285, need: 353 }, // 48 / 200 / 248
    180: { need: 59 }, // 56
    182: { 'energyAny.energy': 77, 'energyAny.any': 315, need: 392 }, // 74 / 300 / 374
    184: { 'energyAny.energy': 53, 'energyAny.any': 220, need: 273 }, // 48 / 200 / 248
    185: { need: 225 }, // 205
  };
  for (const id in TUNE50) for (const k in TUNE50[id]) { const [o, f] = at(HG.stages[id].S, k); o[f] = TUNE50[id][k]; }

  // ---------- 수정 51: 이동 수 줄이기 (사용자 요청) ----------
  // 7~185판의 이동 수를 모두 CUT개 줄임. 쉽게·어렵게 바꾸고 싶으면 CUT 하나만 고치면 됨 (0 = 수정 50과 같음)
  // CUT_AT = 이만큼 줄이면 깰 수 없거나 거꾸로 쉬워지는 판의 따로 정한 값. 98·99판은 버티는 판이라 이동이 줄면 쉬워짐
  const CUT = 5, CUT_AT = { 38: 2, 49: 1, 74: 3, 98: 0, 99: 0, 182: 2 };
  HG.stages.moveCut = (id) => (id < 7 ? 0 : id in CUT_AT ? Math.min(CUT, CUT_AT[id]) : CUT);
  for (let id = 7; id <= 185; id++) HG.stages[id].S.moves -= HG.stages.moveCut(id);


  // ---------- 수정 59: 셔터 막대 (43~45판). 셔터가 이동 수보다 짧지 않게, 못 피한 조준 하나에 shutterHit만큼 줄어듦 ----------
  const SHUTTER59 = { 44: { shutter: 31, shutterHit: 3 }, 45: { shutter: 30, shutterHit: 3 } };
  for (const id in SHUTTER59) Object.assign(HG.stages[id].S, SHUTTER59[id]);

  // 이동 수를 늘려도 쉬워지지 않는 판의 실패 도움: 실패 1·2·3번 뒤 처음 값에 더하는 수 (assist 대신 씀)
  HG.stages.helpBy = {
    77: { moves: [2, 4, 6], water: [0, 1, 1] },
    87: { moves: [2, 4, 6], roofLoss: [-2, -5, -8] },                          // 천장이 덜 내려옴
    98: { moves: [-1, -2, -3], wallDmg: [-4, -8, -12] },     // 버티는 수를 줄임 (예전: 실패할수록 더 오래 버텨야 했음)
    99: { moves: [-2, -4, -6], wallDmg: [-2, -5, -8] },     // 수정 50: 방벽 피해도 줄임
    151: { 'leg.every': [1, 1, 2] },
    152: { 'leg.every': [1, 1, 2] },
    154: { 'leg.every': [0, 1, 1], moves: [2, 3, 5] },
  };

  // 2부 판단 판의 잔해 자리: 맨 위 두 줄은 비우고, 한 줄에 최대 (열 수 − 2)개, 서로 위아래로 붙지 않게. 그중 hard개는 2단계
  // 수정 지시서 9: 잔해가 15개로 늘면 무작위로 하나씩 고르다 가끔(약 1%) 자리가 막혀 덜 놓임 → 규칙은 그대로 두고 다 놓일 때까지 처음부터 다시 (최대 50번)
  function debrisCells(st) {
    let best = [];
    for (let tryN = 0; tryN < 50; tryN++) { const o = debrisOnce(st); if (o.length > best.length) best = o; if (best.length >= st.S.debris) break; }
    return best;
  }
  function debrisOnce(st) {
    const S = st.S, out = [], used = {}, perRow = {};
    for (let guard = 0; out.length < S.debris && guard < 500; guard++) {
      const r = 2 + Math.floor(Math.random() * (st.rows - 2)), c = Math.floor(Math.random() * st.cols);
      if (used[r + ',' + c] || used[(r - 1) + ',' + c] || used[(r + 1) + ',' + c] || (perRow[r] || 0) >= st.cols - 2) continue;
      used[r + ',' + c] = 1; perRow[r] = (perRow[r] || 0) + 1;
      out.push([r, c, out.length < (S.hard || 0) ? 2 : 1]);
    }
    return out;
  }

  // 도움 단계 lv(0~3)를 넣은 스테이지 설정 사본을 만든다 (원래 값은 건드리지 않음)
  HG.stages.make = function (id, lv) {
    const st = JSON.parse(JSON.stringify(HG.stages[id]));
    const F = HG.stages.failHelp; lv = Math.max(0, Math.min(F.max, lv || 0));
    st.helpLv = lv;
    if (st.kind === 'judge' && st.S.debris) st.debrisStart = debrisCells(st); // 2부 판단 판: 잔해 자리는 판마다 새로
    if (!lv) return st;
    const k = F.k[lv], S = st.S, by = HG.stages.helpBy[id];
    if (by) for (const f in by) { const [o, n] = at(S, f); o[n] += by[f][lv - 1]; } // 수정 47
    else switch (st.assist) {
      case 'time': { // 늘어난 시간만큼 벽 단계·뚫는 때도 뒤로 (벽 단계는 그대로 처음 6초)
        const extra = Math.round(st.timeLimit * k);
        st.timeLimit += extra;
        if (st.danger) { st.danger.phases.forEach((p) => { if (p.above >= 0) p.above += extra; }); st.danger.breakAt += extra; }
        break;
      }
      case 'hp': S.hp = Math.round(S.hp * (1 - k)); break;
      case 'slamPow': S.slamPow = S.slamPow * (1 - k); break;
      case 'drain': S.drain *= 1 - k; S.drainMax *= 1 - k; break;
      case 'goals': S.goals.forEach((g) => { g.need = Math.ceil(g.need * (1 - k)); }); break;
      case 'attackEvery': S.attackEvery *= 1 + k; break;
      case 'moves': { const m0 = S.moves; S.moves = Math.round(S.moves * (1 + k)); if (S.shutter) S.shutter += S.moves - m0; break; } // 2부: 이동 수 +. 수정 59: 셔터도 늘어난 이동만큼 함께
    }
    const tl = F.tools[lv];
    if (tl && st.tools && st.mode !== 'p2ch2' && st.mode !== 'p2ch3' && st.mode !== 'p2ch4' && !st.mode?.startsWith('p2ch5')) for (const t in tl) st.tools.start[t] = Math.max(st.tools.start[t] || 0, tl[t]);
    return st;
  };
})();
