// 오늘의 임무 (작업 지시서 — 오늘의 임무). 하루에 한 판. 본편 판을 바탕으로 목표 수만 바꾸고, 블록 처음 자리는 날짜로 정함
// 저장 이름 hg_v2_daily. 본편 기록(hg_v2_cleared)·실패 도움·도구 얻기 규칙에는 손대지 않음
(function () {
  const HG = (window.HG = window.HG || {});
  const KEY = 'hg_v2_daily';
  const CFG = HG.dailyCfg = {
    from: 26,        // 이 판을 깨면 열림
    needCh: 2,       // 도전을 이만큼 이루면 도구 1개
    lampDays: 20,    // 한 달에 도장 이만큼이면 달력 등불
    tools: ['wrench', 'pump', 'shuffle'], // 날마다 돌아가며
  };
  // 요일마다 쓸 바탕 판 (0 = 월 … 6 = 일). first = 2부 1장만 깬 사람용
  const POOL = [
    { first: [7, 11], ids: [27, 80, 94, 115, 126, 134, 146, 149, 151] },                        // 짓는 날: 다온 · 자재
    { first: [8, 12], ids: [42, 43, 57, 71, 72, 91, 102, 112, 133, 140, 156, 158] },             // 고치는 날: 너울 · 부품
    { first: [9, 13], ids: [32, 61, 93, 123, 142, 165, 85] },                                     // 돌보는 날: 누리 · 의료
    { first: [10, 14], ids: [39, 53, 66, 79, 95, 104, 118, 138, 170, 172, 180] },                 // 불 켜는 날: 솔 · 에너지
    { first: [17, 24], ids: [51, 81, 92, 101, 109, 113, 116, 129, 131, 150, 157, 163, 171, 175, 178] }, // 함께하는 날: 두 블록
    { first: [20, 22], ids: [62, 67, 83, 86, 106, 111, 119, 127, 139, 143, 147, 152, 159, 166, 173, 181] }, // 버티는 날: 센 위협
    { first: [25, 26], ids: [31, 36, 41, 64, 73, 89, 103, 114, 117, 130, 137, 145, 155, 162, 169] },  // 쉬는 날: 아무 블록
  ];
  // 바탕 판마다 목표 수 (실제 게임으로 재서 정함). 없는 판은 본편 값
  const GOAL = {
    7: {'need': 72},
    8: {'need': 38},
    9: {'need': 83},
    10: {'need': 36},
    11: {'need': 80},
    12: {'need': 38},
    13: {'need': 84},
    14: {'need': 37},
    17: {'per': 12},
    20: {'per': 13},
    22: {'per': 14},
    24: {'per': 13},
    25: {'need': 39},
    26: {'need': 20},
    27: {'need': 84},
    31: {'need': 200},
    32: {'need': 89},
    36: {'need': 210},
    39: {'need': 3},
    41: {'need': 205},
    42: {'need': 74},
    43: {'need': 67},
    51: {'pair.energy': 51, 'pair.material': 44, 'need': 95},
    53: {'need': 76},
    57: {'need': 73},
    61: {'per': 13, 'need': 65},
    62: {'pair.material': 53, 'pair.medical': 64, 'need': 117, 'per': 39},
    64: {'need': 200},
    66: {'need': 75},
    67: {'pair.energy': 113, 'pair.parts': 81, 'need': 194},
    71: {'need': 65},
    72: {'need': 76},
    73: {'need': 210},
    79: {'per': 20, 'need': 80},
    80: {'need': 87},
    81: {'pair.parts': 93, 'pair.energy': 65, 'need': 158},
    83: {'pair.material': 114, 'pair.energy': 108, 'need': 222},
    85: {'per': 20, 'need': 80},
    86: {'pair.material': 93, 'pair.parts': 65, 'need': 158},
    89: {'need': 200},
    91: {'need': 69},
    92: {'pair.medical': 69, 'pair.material': 38, 'need': 107},
    93: {'per': 24, 'need': 72},
    94: {'need': 71},
    95: {'per': 23, 'need': 69},
    101: {'pair.parts': 69, 'pair.material': 46, 'need': 115},
    102: {'need': 69},
    103: {'need': 245},
    104: {'need': 68},
    106: {'pair.energy': 80, 'pair.material': 57, 'need': 137, 'per': 137},
    109: {'matAny.material': 76, 'matAny.any': 230, 'need': 306},
    111: {'pair.material': 84, 'pair.energy': 63, 'need': 147},
    112: {'need': 52},
    113: {'pair.parts': 58, 'pair.energy': 48, 'need': 106},
    114: {'need': 235},
    115: {'need': 65},
    116: {'pair.material': 72, 'pair.parts': 58, 'need': 130},
    117: {'need': 230},
    118: {'need': 57},
    119: {'pair.energy': 65, 'pair.medical': 54, 'need': 119},
    123: {'need': 63},
    126: {'need': 65},
    127: {'pair.parts': 71, 'pair.medical': 71, 'need': 142},
    129: {'pair.parts': 63, 'pair.energy': 63, 'need': 126},
    130: {'need': 215},
    131: {'pair.material': 59, 'pair.parts': 59, 'need': 118},
    133: {'need': 62},
    134: {'need': 62},
    137: {'need': 220},
    138: {'need': 55},
    139: {'pair.energy': 59, 'pair.medical': 59, 'need': 118},
    140: {'need': 55},
    142: {'need': 58},
    143: {'pair.medical': 57, 'pair.energy': 57, 'need': 114},
    145: {'need': 215},
    146: {'need': 61},
    147: {'pair.parts': 66, 'pair.material': 66, 'need': 132},
    149: {'need': 57},
    150: {'pair.material': 60, 'pair.parts': 60, 'need': 120},
    151: {'need': 38},
    152: {'pair.material': 38, 'pair.energy': 42, 'need': 80},
    155: {'need': 220},
    156: {'need': 56},
    157: {'pair.parts': 62, 'pair.material': 62, 'need': 124},
    158: {'need': 53},
    159: {'pair.parts': 57, 'pair.medical': 57, 'need': 114},
    162: {'need': 220},
    163: {'pair.medical': 56, 'pair.material': 56, 'need': 112},
    165: {'need': 58},
    166: {'pair.medical': 61, 'pair.energy': 61, 'need': 122},
    169: {'need': 215},
    170: {'need': 56},
    171: {'pair.energy': 62, 'pair.parts': 62, 'need': 124},
    172: {'need': 62},
    173: {'pair.energy': 69, 'pair.medical': 69, 'need': 138},
    175: {'pair.energy': 62, 'pair.material': 62, 'need': 124},
    178: {'pair.energy': 61, 'pair.material': 61, 'need': 122},
    180: {'need': 54},
    181: {'pair.parts': 74, 'pair.medical': 74, 'need': 148},
  };
  // 바탕 판마다 도전 숫자 [쉬움, 보통, 어려움] (이긴 판을 재서 정함). make 특수 블록 만들기 · chain 연속 · merge 특수 블록 둘 맞붙이기 · big 한 번 움직여 지운 수 · left 이동 남기기
  const CH = {
    7: {'make': [13, 15, 19], 'chain': [4, 5, 6], 'merge': [1, 2, 3], 'big': [30, 40, 50], 'left': [6, 9, 12]},
    8: {'make': [7, 8, 10], 'chain': [3, 4, 5], 'merge': [1, 2, 3], 'big': [20, 25, 30], 'left': [3, 6, 8]},
    9: {'make': [15, 18, 20], 'chain': [4, 5, 6], 'merge': [1, 2, 3], 'big': [35, 45, 50], 'left': [3, 6, 9]},
    10: {'make': [6, 8, 10], 'chain': [3, 4, 5], 'merge': [1, 2, 3], 'big': [20, 25, 30], 'left': [4, 6, 11]},
    11: {'make': [15, 17, 19], 'chain': [4, 5, 6], 'merge': [1, 2, 3], 'big': [35, 45, 50], 'left': [3, 6, 10]},
    12: {'make': [6, 8, 10], 'chain': [3, 4, 5], 'merge': [1, 2, 3], 'big': [20, 25, 30], 'left': [3, 6, 9]},
    13: {'make': [15, 17, 20], 'chain': [4, 5, 6], 'merge': [1, 2, 3], 'big': [35, 40, 50], 'left': [3, 6, 9]},
    14: {'make': [7, 8, 10], 'chain': [3, 4, 5], 'merge': [1, 2, 3], 'big': [20, 25, 30], 'left': [3, 6, 9]},
    17: {'make': [13, 16, 18], 'chain': [4, 5, 6], 'merge': [1, 2, 3], 'big': [35, 45, 50], 'left': [3, 5, 9]},
    20: {'make': [14, 17, 19], 'chain': [4, 5, 6], 'merge': [1, 2, 4], 'big': [35, 40, 50], 'left': [2, 4, 6]},
    22: {'make': [7, 9, 11], 'chain': [3, 4, 5], 'merge': [1, 2, 3], 'big': [20, 25, 30], 'left': [2, 4, 7]},
    24: {'make': [6, 8, 10], 'chain': [3, 4, 5], 'merge': [1, 2, 3], 'big': [20, 25, 30], 'left': [3, 6, 9]},
    25: {'make': [7, 9, 11], 'chain': [3, 4, 5], 'merge': [1, 2, 3], 'big': [25, 35, 40], 'left': [4, 7, 10]},
    26: {'make': [3, 4, 5], 'chain': [3, 4, 5], 'merge': [1, 2, 3], 'big': [15, 20, 25], 'left': [5, 7, 9]},
    27: {'make': [19, 23, 26], 'chain': [4, 5, 6], 'merge': [2, 3, 4], 'big': [40, 45, 50], 'left': [1, 2, 3]},
    31: {'make': [11, 13, 15], 'chain': [4, 5, 6], 'merge': [1, 2, 3], 'big': [30, 35, 45], 'left': [1, 2, 3]},
    32: {'make': [21, 24, 28], 'chain': [5, 6, 7], 'merge': [2, 3, 4], 'big': [40, 45, 55], 'left': [1, 2, 3]},
    36: {'make': [12, 14, 17], 'chain': [4, 5, 6], 'merge': [1, 2, 3], 'big': [35, 40, 50], 'left': [1, 2, 3]},
    39: {'make': [15, 19, 23], 'chain': [4, 5, 6], 'merge': [1, 2, 3], 'big': [35, 45, 55], 'left': [1, 2, 3]},
    41: {'make': [12, 14, 18], 'chain': [4, 5, 6], 'merge': [1, 2, 3], 'big': [35, 40, 50], 'left': [1, 2, 3]},
    42: {'make': [17, 20, 22], 'chain': [4, 5, 6], 'merge': [2, 3, 4], 'big': [30, 35, 45], 'left': [1, 2, 3]},
    43: {'make': [15, 18, 21], 'chain': [4, 5, 6], 'merge': [1, 3, 4], 'big': [30, 35, 45], 'left': [1, 2, 3]},
    51: {'make': [11, 13, 15], 'chain': [4, 5, 6], 'merge': [1, 2, 3], 'big': [35, 40, 50], 'left': [1, 3, 7]},
    53: {'make': [16, 21, 24], 'chain': [5, 6, 7], 'merge': [2, 3, 4], 'big': [40, 50, 60], 'left': [4, 9, 14]},
    57: {'make': [15, 17, 19], 'chain': [4, 5, 6], 'merge': [2, 3, 4], 'big': [30, 35, 45], 'left': [3, 5, 9]},
    61: {'make': [12, 14, 17], 'chain': [4, 5, 6], 'merge': [2, 3, 4], 'big': [30, 35, 45], 'left': [3, 6, 9]},
    62: {'make': [12, 14, 17], 'chain': [4, 5, 6], 'merge': [1, 2, 3], 'big': [30, 35, 40], 'left': [3, 6, 10]},
    64: {'make': [8, 10, 12], 'chain': [4, 5, 6], 'merge': [1, 2, 3], 'big': [30, 35, 40], 'left': [3, 5, 7]},
    66: {'make': [15, 17, 21], 'chain': [4, 5, 6], 'merge': [1, 2, 3], 'big': [40, 45, 50], 'left': [3, 5, 10]},
    67: {'make': [24, 27, 30], 'chain': [5, 6, 7], 'merge': [3, 4, 5], 'big': [45, 55, 60], 'left': [4, 6, 10]},
    71: {'make': [12, 15, 17], 'chain': [4, 5, 6], 'merge': [1, 2, 3], 'big': [30, 35, 45], 'left': [3, 6, 9]},
    72: {'make': [15, 17, 19], 'chain': [4, 5, 6], 'merge': [1, 2, 3], 'big': [30, 40, 50], 'left': [4, 7, 11]},
    73: {'make': [10, 11, 13], 'chain': [4, 5, 6], 'merge': [1, 2, 3], 'big': [30, 35, 40], 'left': [3, 5, 8]},
    79: {'make': [19, 22, 25], 'chain': [5, 6, 7], 'merge': [2, 3, 4], 'big': [40, 45, 50], 'left': [1, 2, 3]},
    80: {'make': [21, 25, 29], 'chain': [5, 6, 7], 'merge': [2, 3, 4], 'big': [40, 45, 55], 'left': [1, 2, 3]},
    81: {'make': [22, 26, 29], 'chain': [5, 6, 7], 'merge': [2, 4, 5], 'big': [40, 50, 55], 'left': [1, 2, 3]},
    83: {'make': [27, 30, 35], 'chain': [5, 6, 7], 'merge': [3, 5, 6], 'big': [45, 55, 60], 'left': [1, 2, 3]},
    85: {'make': [19, 22, 26], 'chain': [5, 6, 7], 'merge': [2, 3, 4], 'big': [35, 45, 55], 'left': [1, 2, 3]},
    86: {'make': [22, 25, 28], 'chain': [5, 6, 7], 'merge': [2, 3, 5], 'big': [40, 50, 55], 'left': [1, 2, 3]},
    89: {'make': [11, 13, 16], 'chain': [4, 5, 6], 'merge': [1, 2, 3], 'big': [30, 40, 45], 'left': [1, 2, 3]},
    91: {'make': [15, 18, 22], 'chain': [4, 5, 6], 'merge': [2, 3, 4], 'big': [40, 45, 50], 'left': [1, 2, 3]},
    92: {'make': [15, 17, 22], 'chain': [4, 5, 6], 'merge': [2, 3, 4], 'big': [35, 40, 45], 'left': [1, 2, 3]},
    93: {'make': [14, 17, 20], 'chain': [4, 5, 6], 'merge': [2, 3, 4], 'big': [35, 40, 50], 'left': [1, 3, 7]},
    94: {'make': [16, 18, 22], 'chain': [4, 5, 6], 'merge': [2, 3, 4], 'big': [30, 35, 45], 'left': [1, 2, 5]},
    95: {'make': [14, 15, 18], 'chain': [4, 5, 6], 'merge': [2, 3, 4], 'big': [35, 40, 50], 'left': [1, 3, 7]},
    101: {'make': [15, 19, 22], 'chain': [5, 6, 7], 'merge': [3, 4, 5], 'big': [40, 45, 55], 'left': [1, 2, 3]},
    102: {'make': [15, 17, 20], 'chain': [5, 6, 7], 'merge': [2, 3, 4], 'big': [35, 45, 55], 'left': [1, 2, 3]},
    103: {'make': [16, 19, 22], 'chain': [4, 5, 6], 'merge': [2, 3, 4], 'big': [35, 45, 55], 'left': [1, 2, 3]},
    104: {'make': [15, 17, 21], 'chain': [5, 6, 7], 'merge': [2, 3, 4], 'big': [35, 45, 50], 'left': [1, 2, 3]},
    106: {'make': [17, 19, 22], 'chain': [5, 6, 7], 'merge': [3, 4, 5], 'big': [45, 50, 60], 'left': [1, 2, 3]},
    109: {'make': [13, 16, 17], 'chain': [5, 6, 7], 'merge': [2, 3, 4], 'big': [40, 45, 55], 'left': [3, 5, 8]},
    111: {'make': [16, 19, 21], 'chain': [5, 6, 7], 'merge': [3, 4, 5], 'big': [45, 55, 60], 'left': [3, 5, 7]},
    112: {'make': [9, 11, 14], 'chain': [4, 5, 6], 'merge': [1, 2, 3], 'big': [25, 35, 40], 'left': [3, 5, 8]},
    113: {'make': [11, 13, 14], 'chain': [4, 5, 6], 'merge': [2, 3, 4], 'big': [30, 35, 40], 'left': [3, 4, 7]},
    114: {'make': [10, 12, 14], 'chain': [4, 5, 6], 'merge': [1, 2, 3], 'big': [30, 40, 50], 'left': [5, 7, 9]},
    115: {'make': [11, 13, 16], 'chain': [4, 5, 7], 'merge': [1, 2, 3], 'big': [35, 45, 55], 'left': [3, 5, 7]},
    116: {'make': [13, 16, 18], 'chain': [5, 6, 7], 'merge': [2, 3, 4], 'big': [35, 40, 50], 'left': [2, 5, 8]},
    117: {'make': [10, 12, 14], 'chain': [4, 5, 6], 'merge': [1, 2, 3], 'big': [30, 35, 45], 'left': [3, 6, 9]},
    118: {'make': [10, 12, 14], 'chain': [4, 5, 6], 'merge': [1, 2, 3], 'big': [35, 40, 50], 'left': [3, 6, 8]},
    119: {'make': [11, 14, 17], 'chain': [4, 5, 6], 'merge': [2, 3, 4], 'big': [40, 45, 55], 'left': [3, 5, 7]},
    123: {'make': [11, 14, 16], 'chain': [4, 5, 6], 'merge': [1, 2, 3], 'big': [35, 40, 50], 'left': [3, 4, 8]},
    126: {'make': [12, 13, 16], 'chain': [4, 5, 6], 'merge': [1, 2, 3], 'big': [35, 40, 45], 'left': [2, 4, 6]},
    127: {'make': [15, 17, 19], 'chain': [5, 6, 7], 'merge': [3, 4, 5], 'big': [40, 45, 55], 'left': [2, 4, 6]},
    129: {'make': [13, 15, 17], 'chain': [4, 5, 6], 'merge': [2, 3, 4], 'big': [40, 45, 50], 'left': [2, 4, 6]},
    130: {'make': [10, 11, 13], 'chain': [4, 5, 6], 'merge': [1, 2, 3], 'big': [30, 40, 45], 'left': [3, 6, 8]},
    131: {'make': [13, 15, 17], 'chain': [5, 6, 7], 'merge': [2, 3, 4], 'big': [35, 45, 55], 'left': [1, 3, 6]},
    133: {'make': [11, 13, 16], 'chain': [4, 5, 6], 'merge': [1, 2, 3], 'big': [35, 40, 50], 'left': [2, 4, 7]},
    134: {'make': [11, 14, 15], 'chain': [4, 5, 6], 'merge': [1, 2, 3], 'big': [35, 40, 50], 'left': [2, 4, 6]},
    137: {'make': [10, 12, 14], 'chain': [4, 5, 6], 'merge': [1, 2, 3], 'big': [30, 35, 45], 'left': [3, 5, 8]},
    138: {'make': [10, 13, 16], 'chain': [4, 5, 7], 'merge': [1, 2, 3], 'big': [35, 40, 50], 'left': [3, 6, 9]},
    139: {'make': [15, 17, 20], 'chain': [5, 6, 7], 'merge': [2, 3, 4], 'big': [35, 45, 55], 'left': [2, 5, 8]},
    140: {'make': [11, 13, 17], 'chain': [4, 5, 6], 'merge': [1, 2, 3], 'big': [30, 40, 45], 'left': [2, 5, 8]},
    142: {'make': [12, 14, 17], 'chain': [4, 5, 6], 'merge': [1, 2, 3], 'big': [35, 40, 50], 'left': [3, 6, 8]},
    143: {'make': [14, 18, 20], 'chain': [5, 6, 7], 'merge': [2, 3, 4], 'big': [40, 45, 55], 'left': [2, 5, 9]},
    145: {'make': [11, 13, 14], 'chain': [4, 5, 6], 'merge': [1, 2, 3], 'big': [30, 40, 45], 'left': [3, 5, 8]},
    146: {'make': [11, 13, 16], 'chain': [4, 5, 6], 'merge': [1, 2, 3], 'big': [30, 40, 50], 'left': [2, 4, 7]},
    147: {'make': [13, 16, 18], 'chain': [5, 6, 7], 'merge': [3, 4, 5], 'big': [40, 45, 55], 'left': [2, 4, 7]},
    149: {'make': [11, 13, 16], 'chain': [4, 5, 6], 'merge': [1, 2, 3], 'big': [30, 40, 50], 'left': [2, 4, 7]},
    150: {'make': [14, 16, 18], 'chain': [4, 5, 6], 'merge': [1, 2, 3], 'big': [35, 40, 55], 'left': [2, 3, 7]},
    151: {'make': [8, 10, 12], 'chain': [4, 5, 6], 'merge': [1, 2, 3], 'big': [20, 30, 35], 'left': [6, 9, 12]},
    152: {'make': [10, 12, 14], 'chain': [4, 5, 6], 'merge': [1, 2, 3], 'big': [25, 30, 35], 'left': [5, 8, 11]},
    155: {'make': [10, 12, 14], 'chain': [4, 5, 6], 'merge': [1, 2, 3], 'big': [30, 40, 45], 'left': [3, 6, 8]},
    156: {'make': [11, 13, 15], 'chain': [4, 5, 6], 'merge': [1, 2, 3], 'big': [35, 40, 50], 'left': [2, 4, 7]},
    157: {'make': [13, 16, 19], 'chain': [4, 5, 6], 'merge': [1, 2, 3], 'big': [40, 45, 50], 'left': [2, 3, 6]},
    158: {'make': [10, 12, 14], 'chain': [4, 5, 6], 'merge': [1, 2, 3], 'big': [30, 35, 45], 'left': [3, 6, 9]},
    159: {'make': [12, 15, 17], 'chain': [4, 5, 6], 'merge': [1, 2, 3], 'big': [30, 35, 45], 'left': [1, 4, 7]},
    162: {'make': [10, 12, 13], 'chain': [4, 5, 6], 'merge': [1, 2, 3], 'big': [30, 40, 45], 'left': [3, 5, 8]},
    163: {'make': [12, 15, 16], 'chain': [4, 5, 6], 'merge': [1, 2, 3], 'big': [35, 40, 50], 'left': [2, 3, 6]},
    165: {'make': [12, 13, 16], 'chain': [4, 5, 6], 'merge': [1, 2, 3], 'big': [35, 40, 45], 'left': [3, 5, 8]},
    166: {'make': [13, 15, 17], 'chain': [4, 5, 6], 'merge': [1, 2, 3], 'big': [35, 40, 50], 'left': [1, 4, 7]},
    169: {'make': [10, 12, 13], 'chain': [4, 5, 6], 'merge': [1, 2, 3], 'big': [30, 35, 45], 'left': [3, 5, 8]},
    170: {'make': [12, 13, 15], 'chain': [4, 5, 6], 'merge': [1, 2, 3], 'big': [35, 40, 45], 'left': [2, 3, 7]},
    171: {'make': [14, 16, 19], 'chain': [4, 5, 6], 'merge': [1, 2, 3], 'big': [40, 45, 55], 'left': [2, 4, 6]},
    172: {'make': [12, 15, 17], 'chain': [4, 5, 6], 'merge': [1, 2, 3], 'big': [35, 40, 50], 'left': [2, 4, 7]},
    173: {'make': [16, 18, 20], 'chain': [4, 5, 6], 'merge': [1, 2, 3], 'big': [40, 45, 55], 'left': [2, 4, 7]},
    175: {'make': [14, 15, 18], 'chain': [4, 5, 6], 'merge': [1, 2, 3], 'big': [35, 45, 55], 'left': [2, 4, 6]},
    178: {'make': [13, 15, 18], 'chain': [4, 5, 6], 'merge': [1, 2, 3], 'big': [35, 45, 50], 'left': [2, 5, 7]},
    180: {'make': [11, 13, 15], 'chain': [4, 5, 6], 'merge': [1, 2, 3], 'big': [30, 40, 45], 'left': [2, 5, 8]},
    181: {'make': [15, 17, 19], 'chain': [4, 5, 6], 'merge': [2, 3, 4], 'big': [35, 45, 50], 'left': [1, 3, 5]},
  };
  const KINDS = ['make', 'chain', 'merge', 'big', 'left'];

  // ---------- 날짜 ----------
  const pad = (n) => (n < 10 ? '0' : '') + n;
  const keyOf = (d) => d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate());
  function now() { // ?dev&day=2026-12-31 이면 그날로 (시험용)
    const m = HG.dev && /[?&]day=(\d{4})-(\d\d)-(\d\d)/.exec(location.search);
    return m ? new Date(+m[1], +m[2] - 1, +m[3], 12) : new Date();
  }
  const dayNo = (key) => { const [y, m, d] = key.split('-').map(Number); return Math.round(Date.UTC(y, m - 1, d) / 864e5); }; // 1970-01-01(목)부터 며칠째
  const weekday = (key) => (dayNo(key) + 3) % 7;              // 0 = 월
  const weekNo = (key) => Math.floor((dayNo(key) + 3) / 7);
  function rng(seed) { let a = seed >>> 0; return () => { a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
  const seedOf = (s) => { let h = 2166136261; for (const c of s) h = Math.imul(h ^ c.charCodeAt(0), 16777619); return h >>> 0; };

  // ---------- 저장 ----------
  // { today: { day, id, ch: [[kind, n] ×3], got: [bool ×3], clear, fails }, stamps: ['2026-12-25', …], paid: [같은 꼴] }
  let mem = null;
  function load() {
    if (mem) return mem;
    let o = null; try { o = JSON.parse(localStorage.getItem(KEY) || 'null'); } catch (e) { /* 깨진 값·막힌 곳 */ }
    o = o && typeof o === 'object' ? o : {};
    const days = (a) => (Array.isArray(a) ? a.filter((x) => /^\d{4}-\d\d-\d\d$/.test(x)) : []);
    return (mem = { today: o.today && typeof o.today === 'object' ? o.today : null, stamps: days(o.stamps), paid: days(o.paid) });
  }
  function store() { try { localStorage.setItem(KEY, JSON.stringify(mem)); } catch (e) { /* 저장 불가 환경 */ } }

  // ---------- 그날의 임무 정하기 ----------
  function pickStage(key, cleared) {
    const P = POOL[weekday(key)], did = new Set(cleared), open = P.ids.filter((id) => did.has(id) && HG.flow.hasStage(id)); // 부 한 파일에는 그림이 든 판만
    const list = open.length >= 3 ? open : P.first.concat(open); // 새 판이 셋이 될 때까지는 첫 장 판도 섞음
    return list[weekNo(key) % list.length];                       // 같은 요일에 한 바퀴 돌 때까지 되풀이되지 않음
  }
  function pickCh(key, id) {
    const r = rng(seedOf('ch' + key)), kinds = KINDS.slice(), T = CH[id] || {};
    for (let i = kinds.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [kinds[i], kinds[j]] = [kinds[j], kinds[i]]; }
    const out = [];
    for (const k of kinds) if (out.length < 3 && T[k] && T[k][out.length] > 0) out.push([k, T[k][out.length]]);
    for (const [k, n] of [['make', 3], ['chain', 4], ['big', 20]]) if (out.length < 3 && !out.some((c) => c[0] === k)) out.push([k, n]);
    return out;
  }
  const valid = (t, key) => t && t.day === key && HG.stages[t.id] && Array.isArray(t.ch) && t.ch.length === 3 && Array.isArray(t.got);
  function today() { // 처음 본 때의 판을 그날 내내 씀 (그 사이 본편을 더 깨도 안 바뀜)
    const b = load(), key = keyOf(now());
    if (!valid(b.today, key)) { const id = pickStage(key, HG.save.cleared()); b.today = { day: key, id, ch: pickCh(key, id), got: [false, false, false], clear: false, fails: 0 }; store(); }
    return b.today;
  }
  const isOpen = () => HG.config.unlockAll || HG.save.cleared().indexOf(CFG.from) >= 0;

  // ---------- 판 ----------
  const at = (o, path) => { const p = path.split('.'); while (p.length > 1) o = o[p.shift()]; return [o, p[0]]; };
  function makeStage(id, lv) {
    const G = GOAL[id] || {};
    const keep = HG.stages[id]; HG.stages[id] = JSON.parse(JSON.stringify(keep)); // 실패 도움까지 새 목표에 맞춰 계산되게 잠깐 바꿔 끼움
    HG.stages[id].S.moves += HG.stages.moveCut(id); // 수정 51: 오늘의 임무는 요일마다 난이도를 따로 맞췄으므로 이동 수를 줄이지 않음
    try { for (const k in G) { const [o, f] = at(HG.stages[id].S, k); o[f] = G[k]; } return HG.stages.make(id, lv); } finally { HG.stages[id] = keep; }
  }
  class DailyPlay extends HG.PlayScreen {
    constructor(t) {
      const real = Math.random, r = rng(seedOf('board' + t.day)); 
      Math.random = r; // 처음 놓이는 자리만 날짜로 정함 (만드는 동안만)
      try {
        super({ stageId: t.id, retry: true, helpLv: Math.min(HG.stages.failHelp.max, t.fails || 0), noTools: true, make: makeStage,
          failRibbon: HG.text.daily.failRibbon, listLabel: HG.text.daily.quit,
          onRetry: () => start(true), onList: () => HG.go(HG.screens.Title()) });

      } finally { Math.random = real; }
      this.day = t; this.n = { make: 0, chain: 0, merge: 0, big: 0, left: 0 }; this.one = 0; this.hit = [false, false, false]; this.note = null;
      const m = this.mode; // 본편 이야기는 나오지 않음: 대화·50% 말·끝 장면
      m.convo = () => Promise.resolve(); m.winTalk = async () => { m.talkNow = null; if (m.hz) m.hzEnd(); };
      if (t.id === 39) m.say2 = () => Promise.resolve(); // 신호를 찾을 때 예서와 솔이 주고받는 말도 본편 이야기
      for (const k of ['midDone', 'mid116Done', 'mid121Done', 'mid135Done', 'halfRadioDone', 'halfDone']) if (k in m) m[k] = true;
    }
    enter() {
      const M = this.mission.card, T = this;
      this.mission.card = () => { this.mission.card = M; return T.again ? Promise.resolve() : dailyCard(T); };
      super.enter();
    }
    onBoard(name, d) {
      super.onBoard(name, d);
      if (!this.n) return;
      if (name === 'make') this.n.make++;
      if (name === 'merge') this.n.merge++;
      if (name === 'swapOk') this.one = 0; // 새로 움직임
      if (name === 'clear') this.n.big = Math.max(this.n.big, ++this.one);
      if (name === 'match') this.n.chain = Math.max(this.n.chain, d.combo);
      this.check(false);
    }
    check(end) { // 도전을 이룬 순간 알려 줌. 이동 남기기는 이겼을 때
      if (end) this.n.left = this.mode.movesLeft ? this.mode.movesLeft() : 0;
      this.day.ch.forEach(([k, n], i) => {
        if (this.hit[i] || (k === 'left' && !end) || this.n[k] < n) return;
        this.hit[i] = true;
        if (!end && !this.day.got[i]) { this.note = { s: HG.text.daily.hit(HG.text.daily.ch[k](n)), t: 0 }; HG.sfx.play('chime'); }
      });
    }
    async win() {
      if (!this.beginClearMusic()) return;
      this.check(true); this.scene.freeze(); HG.haptic.play('win');
      await this.scene.tw.wait(0.5);
      if (!this.clearStillActive()) return;
      await this.mode.winTalk();
      if (!this.clearStillActive()) return;
      this.clearHandedOff = true;
      summary(finish(this), this);
    }
    async fail() {
      HG.sfx.play('fail'); HG.haptic.play('fail');
      this.day.fails = (this.day.fails || 0) + 1; store();
      await this.scene.failSequence(); this.showFail();
    }
    update(dt) { super.update(dt); if (this.note && (this.note.t += dt) > 1.8) this.note = null; }
    draw(c) {
      super.draw(c); if (!this.note) return;
      const d = HG.ui.draw, B = HG.layout.board, a = Math.min(1, this.note.t / 0.15, (1.8 - this.note.t) / 0.3), w = Math.min(340, d.measure(c, this.note.s, 'label') + 20);
      c.save(); c.globalAlpha = Math.max(0, a); d.nameTag(c, Math.max(10, Math.min(350 - w, B.x + B.cell * B.cols / 2 - w / 2)), B.y + 8, 28, this.note.s, null, { maxW: 340 }); c.restore();
    }
  }
  // 이김 → 저장 → 결과 창에 보여 줄 것
  function finish(play) {
    const b = load(), t = play.day, out = { t, tool: null, full: false };
    t.clear = true; t.fails = 0; play.hit.forEach((h, i) => { if (h) t.got[i] = true; }); // 도전은 여러 번에 나누어 이루어도 됨
    if (!b.stamps.includes(t.day)) b.stamps.push(t.day);
    if (t.got.filter(Boolean).length >= CFG.needCh && !b.paid.includes(t.day)) {
      b.paid.push(t.day); const i0 = CFG.tools.indexOf(toolOf(t.day)), L = [0, 1, 2].map((i) => CFG.tools[(i0 + i) % 3]); // 가득 찬 도구면 다음 도구로
      const gave = L.find((x) => HG.bag.add(x)); out.tool = gave || L[0]; out.full = !gave;
    }
    b.stamps = b.stamps.slice(-400); b.paid = b.paid.slice(-400); store();
    return out;
  }
  const toolOf = (key) => CFG.tools[dayNo(key) % CFG.tools.length];
  // 말하는 이웃의 얼굴: 정비반장은 3부 2장 묶음부터 들어 있어서, 앞 판이나 첫 화면에서 열면 따로 받아야 함. 길어도 4초까지만 기다리고, 그동안 다른 화면으로 갔으면 그만둠
  HG.assets.GROUPS.daily = ['daon2_face_1', 'neoul2_face_1', 'nuri2_face_1', 'sol2_face_1', 'bomi2_face_1', 'chief_face_1'];
  const withFaces = (fn) => { if (HG.assets.GROUPS.daily.every(HG.assets.real)) return fn(); const at = HG.screen; return Promise.race([HG.assets.preload('daily'), new Promise((r) => setTimeout(r, 4000))]).then(() => { if (HG.screen === at) fn(); }); };
  let seenCard = ''; // 임무 카드를 본 날. 밤 12시를 넘겨 「다시 하기」를 누르면 새 임무라서 카드를 보여 줌
  function start(again) { const t = today(); return HG.flow.withAssets(t.id, () => withFaces(() => { const p = new DailyPlay(t); p.again = !!again && seenCard === t.day; HG.go(p); })); }

  // ---------- 창 ----------
  const WHO = { material: 'daon', parts: 'neoul', medical: 'nuri', energy: 'sol' };
  function talkOf(t) { // [누구, 시작할 때, 누구, 끝났을 때]
    const wd = weekday(t.day), st = HG.stages[t.id], T = HG.text.daily.talk, n = weekNo(t.day);
    const own = { daon: 0, neoul: 1, nuri: 2, sol: 3 }, solo = (who) => { const L = T[own[who]]; return L[(n + 2) % L.length]; }; // +2 = 같은 주 평일과 다른 말
    if (wd === 4) {
      const two = Object.keys(st.S.pair || {}).concat(st.S.matAny ? ['material'] : []).map((k) => WHO[k]).filter(Boolean);
      const met = HG.save.cleared().indexOf(89) >= 0; // 다섯이 다 모인 뒤에만 함께 말함
      if (!met || two.length < 2) { const L = solo(st.who); return [st.who, L[0], st.who, L[1]]; }
      const L = T[4][n % T[4].length]; return [two[0], L[0], two[1], L[1]];
    }
    const L = T[wd][n % T[wd].length], who = [st.who, st.who, 'nuri', st.who, '', 'chief', 'bomi'][wd];
    return [who, L[0], who, L[1]];
  }
  const dateText = (key) => { const [, m, d] = key.split('-').map(Number); return HG.text.daily.date(m, d, HG.text.daily.week[weekday(key)]); };
  // 창 안에 위에서 아래로 쌓기
  function stack(box, y0) {
    const ui = HG.ui, K = ui.T.color, S = { y: y0, box };
    S.txt = (s, size, weight, color, o) => {
      o = o || {}; const x = 32 + (o.dx || 0), w = 296 - (o.dx || 0), lh = Math.round(size * 1.4);
      const e = ui.el('div', 'txt abs', { left: x + 'px', top: S.y + 'px', width: w + 'px', font: weight + ' ' + size + 'px ' + ui.font, lineHeight: lh + 'px', color, textAlign: o.align || 'left', wordBreak: 'keep-all' }, box, s);
      const h = Math.max(lh, e.offsetHeight); if (!o.stay) S.y += h; return h;
    };
    S.line = () => { S.y += 8; ui.el('div', 'abs', { left: '32px', top: S.y + 'px', width: '296px', height: '1px', background: ui.draw.rgba(K.brassLight, 0.35) }, box); S.y += 10; };
    S.say = (who, s) => { // 얼굴 + 한 줄
      ui.partCanvas(box, 32, S.y, 46, 46, 3).paint((c) => HG.p2.drawFace(c, who, 1, 23, 23, 44, false));
      const y = S.y; S.y += 1; S.txt(HG.text.daily.who[who], 13, 800, K.brassLight, { dx: 58 }); S.txt(s, 16, 700, K.cream, { dx: 58 }); S.y = Math.max(S.y, y + 50);
    };
    S.check = (s, on, isNew) => {
      const d = 22; ui.partCanvas(box, 32, S.y, d, d, 2).paint((c) => {
        ui.draw.rr(c, 1, 1, d - 2, d - 2, 5); c.fillStyle = on ? K.gold : 'rgba(12,16,36,0.72)'; c.fill(); c.lineWidth = 1.5; c.strokeStyle = K.brassLight; c.stroke();
        if (on) { c.beginPath(); c.moveTo(6, 11); c.lineTo(10, 15.5); c.lineTo(16.5, 6.5); c.lineWidth = 3; c.lineCap = 'round'; c.lineJoin = 'round'; c.strokeStyle = K.line; c.stroke(); }
      });
      const y = S.y; S.txt(s, 16, 700, on ? '#ffe69a' : K.cream, { dx: 34 }); S.y = Math.max(S.y, y + 24) + 5;
    };
    return S;
  }
  // 높이를 재고 가운데에 창 띄우기. fill(S) → 내용, btns(y) → 버튼
  function openWin(ribbon, fill, btns) {
    const ui = HG.ui, probe = ui.el('div', 'abs', { left: 0, top: 0, width: '360px', visibility: 'hidden' }, document.getElementById('ui'));
    const S0 = stack(probe, 0); fill(S0); const need = S0.y; probe.remove();
    const h = Math.min(620, 30 + need + 74), y = Math.round(322 - h / 2);
    const L = ui.win(42, { x: 12, y, w: 336, h, ribbon, back: () => HG.go(HG.screens.Title()), buttons: [] });
    fill(stack(L.box, y + 30)); btns(L, y + h - 62); return L;
  }
  const chText = ([k, n]) => HG.text.daily.ch[k](n);
  function dailyCard(play) {
    const T = HG.text.daily, K = HG.ui.T.color, t = play.day, say = talkOf(t);
    return new Promise((done) => {
      let closed = false;
      openWin(T.title, (S) => {
        S.txt(dateText(t.day), 14, 700, K.brassLight, { align: 'center' });
        S.txt(T.names[weekday(t.day)], 24, 900, K.cream, { align: 'center' }); S.y += 8;
        S.say(say[0], say[1]); S.line();
        for (const g of HG.ruleUI.goalLines(play)) {
          HG.ui.partCanvas(S.box, 32, S.y, 28, 28, 3).paint((c) => HG.ruleUI.drawIcon(c, g.icon, 14, 14, 26));
          const y = S.y; S.y += 3; S.txt(g.text, 16, 800, '#ffe69a', { dx: 38 }); S.y = Math.max(S.y, y + 32);
        }
        S.txt(T.moves(play.st.S.moves), 15, 700, K.cream, { dx: 38 }); S.line();
        S.txt(T.chHead(CFG.needCh), 15, 800, K.brassLight); S.y += 6;
        t.ch.forEach((c, i) => S.check(chText(c), t.got[i]));
      }, (L, y) => {
        HG.ui.button(L.box, T.back, 101, y, () => HG.go(HG.screens.Title()), 142, { kind: 'secondary', h: 46 });
        HG.ui.button(L.box, T.start, 259, y, () => { if (closed) return; closed = true; seenCard = t.day; L.close(); done(); }, 142, { kind: 'primary', h: 46, icon: false });
      });
    });
  }
  // 이번 달 달력: 도장 = 금빛 동그라미, 오늘 = 흰 테두리
  function calendar(S, box, key) {
    const [y, m, d0] = key.split('-').map(Number), n = new Date(y, m, 0).getDate(), first = weekday(y + '-' + pad(m) + '-01');
    const got = new Set(load().stamps.filter((s) => s.slice(0, 7) === key.slice(0, 7)).map((s) => +s.slice(8))), rows = Math.ceil((first + n) / 7), K = HG.ui.T.color, T = HG.text.daily;
    S.txt(T.month(m, got.size) + (got.size >= CFG.lampDays ? '  ' + T.lamp : ''), 15, 800, got.size >= CFG.lampDays ? K.glow : K.brassLight); S.y += 4;
    const cw = 42, rh = 25;
    HG.ui.partCanvas(box, 33, S.y, 294, rows * rh + 18, 0).paint((c) => {
      const d = HG.ui.draw; T.week.forEach((w, i) => d.text(c, w, i * cw + cw / 2, 8, [11, 700], d.rgba(K.cream, 0.65), 'center'));
      for (let i = 1; i <= n; i++) {
        const p = first + i - 1, x = (p % 7) * cw + cw / 2, yy = 30 + Math.floor(p / 7) * rh, on = got.has(i);
        c.beginPath(); c.arc(x, yy, 11, 0, Math.PI * 2); c.fillStyle = on ? K.gold : 'rgba(12,16,36,0.6)'; c.fill();
        if (i === d0) { c.lineWidth = 2; c.strokeStyle = K.cream; c.stroke(); }
        d.text(c, String(i), x, yy + 0.5, [11, 800], on ? K.line : d.rgba(K.cream, 0.6), 'center');
      }
    });
    S.y += rows * rh + 20;
  }
  // 결과 창 (이긴 뒤, 또는 오늘 임무를 이미 마치고 다시 열었을 때)
  function summary(r, play) {
    const T = HG.text.daily, K = HG.ui.T.color, t = r.t, say = talkOf(t), n = t.got.filter(Boolean).length;
    if (!play) HG.ui.clear();
    openWin(T.done, (S) => {
      S.say(say[2], say[3]); S.line();
      t.ch.forEach((c, i) => S.check(chText(c), t.got[i]));
      S.y += 2;
      if (r.tool) S.txt(r.full ? T.full(HG.text.aria.tool[r.tool]) : T.got(HG.text.aria.tool[r.tool]), 16, 900, K.glow, { align: 'center' });
      else S.txt(load().paid.includes(t.day) ? T.paid : T.more(CFG.needCh - n), 14, 700, K.cream, { align: 'center' });
      S.line(); calendar(S, S.box, t.day);
    }, (L, y) => {
      HG.ui.button(L.box, T.again, 101, y, () => start(true), 142, { kind: 'secondary', h: 46 });
      HG.ui.button(L.box, T.close, 259, y, () => HG.go(HG.screens.Title()), 142, { kind: 'primary', h: 46, icon: false });
    });
    if (r.tool) { HG.sfx.play('chime'); HG.haptic.play('make'); }
  }
  // 첫 화면 버튼: 아직이면 판으로, 마쳤으면 달력 창
  function open() { const t = today(); if (!t.clear) return start(false); return withFaces(() => summary({ t, tool: null }, null)); }

  HG.daily = {
    open, isOpen, today, start, DailyPlay, finish, pickStage, pickCh, makeStage, load, POOL, GOAL, CH,
    fresh: () => { const t = load().today; return isOpen() && !(t && t.day === keyOf(now()) && t.clear); }, // 첫 화면 빨간 점 (보기만 하고 저장하지 않음. 그날 판은 임무를 열 때 정해짐)
    make: (id, day, ch) => new DailyPlay({ day: day || keyOf(now()), id, ch: ch || [['make', 99], ['chain', 99], ['big', 999]], got: [false, false, false], fails: 0 }), // 난이도 재기용
  };
})();
