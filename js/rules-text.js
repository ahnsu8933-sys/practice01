// 3부 규칙 카드 자료 및 판별 할 일·실패 안내 (수정 지시서 27). 모든 글자는 임시.
(function () {
  const H = window.HG;
  const T = (H.text = H.text || {});
  const C = (H.ruleConst = Object.assign({
    FIRE_SPREAD: (H.P2 && H.P2.raid && H.P2.raid.fire && H.P2.raid.fire.every) || 2,
    DOOR_EVERY: 4,
    DOOR_BEND: 15,
    SHUTTER_DRAIN: 1,
    LEG_FAIL: 5,
  }, H.ruleConst || {}));

  // 3-1. 장치별 규칙 카드 14종 (모두 임시)
  T.rules = {
    match: {
      name: '블록 맞추기', // 임시
      what: '같은 블록 3개 이상을 한 줄로 맞추면 터져요.', // 임시
      how: '블록 두 개를 밀어 자리를 바꿔요. 4개·5개를 맞추면 특수 블록이 생겨요.', // 임시
      why: '터진 블록이 목표로 모여요. 이동이 끝나기 전에 목표를 채우면 이겨요.', // 임시
      pic: 'match',
    },
    aim: {
      name: '붉은 조준 원', // 임시
      what: '포격이 떨어질 자리예요. 숫자는 남은 차례예요.', // 임시
      how: '원 안의 블록을 맞추면 피해요. 원 안에서 자재 블록을 맞추면 막아요.', // 임시
      why: '피하지 못하면 칸이 부서지고 방벽이 깎여요.', // 임시
      pic: 'aim',
    },
    barrier: {
      name: '방벽 칸', // 임시
      what: '파란 테두리 칸은 방벽이에요.', // 임시
      how: '그대로 두면 돼요. 포격을 한 번 대신 맞아 줘요.', // 임시
      why: '방벽 칸이 있으면 그 자리의 블록이 안 부서져요.', // 임시
      pic: 'barrier',
    },
    wall: {
      name: '방벽 버티기', // 임시
      what: '판 위 방벽 막대예요.', // 임시
      how: '원 안에서 자재 블록을 맞춰 포격을 막고, 자재로 방벽을 다시 쌓아요.', // 임시
      why: '이동이 다 끝날 때까지 방벽이 0이 되지 않으면 이겨요.', // 임시
      pic: 'wall',
      gauge: 'wall',
    },
    shield: {
      name: '내려오는 방패', // 임시
      what: '위에서부터 금빛 방패가 한 줄씩 내려와요.', // 임시
      how: '방패 바로 아래 줄에서 블록을 맞추면 더 빨리 내려와요.', // 임시
      why: '방패가 판을 다 덮으면 이겨요. 덮인 칸은 포격을 안 받아요.', // 임시
      pic: 'shield',
    },
    rescue: {
      name: '한 명씩 구하기', // 임시
      what: '장면에 구할 사람이 서 있어요.', // 임시
      how: '목표 블록을 모으면 사람 머리 위 막대가 차고, 다 차면 한 명씩 안전한 곳으로 와요.', // 임시
      why: '모두 데려오면 이겨요.', // 임시
      pic: 'rescue',
    },
    lamp: {
      name: '통로 불', // 임시
      what: '어두운 통로의 등 다섯 개예요.', // 임시
      how: '에너지 블록을 모으면 등이 하나씩 켜져요.', // 임시
      why: '등을 다 켜야 아이들이 통로를 지나갈 수 있어요.', // 임시
      pic: 'lamp',
    },
    lure: {
      name: '홀린 칸', // 임시
      what: '보라 빛에 홀린 칸이에요. 사람들이 가짜 빛을 따라 숲으로 가고 있어요.', // 임시
      how: '홀린 칸이 들어가게 블록을 맞추면 풀려요. 에너지 블록을 모으면 진짜 빛이 켜져 한 줄을 한꺼번에 풀어요.', // 임시
      why: '한 줄이 모두 홀리면 사람들이 숲으로 한 걸음 가요. 세 걸음이면 실패예요.', // 임시
      pic: 'lure',
      gauge: 'march',
    },
    truelight: {
      name: '진짜 빛', // 임시
      what: '왼쪽 위 길잡이의 금빛이에요. 사람들에게 진짜 길을 알려 줘요.', // 임시
      how: '에너지 블록을 맞추면 목표 막대 오른쪽의 금빛 막대가 차요. 다 차면 빛이 내려와요.', // 임시
      why: '홀린 칸이 가장 많은 줄을 한 번에 풀어 줘요. 그다음 3차례 동안 보라 빛이 멈춰요.', // 임시
      pic: 'truelight',
    },
    rain: {
      name: '빗물 칸', // 임시
      what: '천장에서 샌 물이 판 아래부터 차올라요. 줄 위 숫자는 물이 떨어질 때까지 남은 차례예요.', // 임시
      how: '빗물 칸 옆에서 블록을 맞추면 닦여요. 자재 블록 10개마다 새는 곳이 하나씩 막혀요.', // 임시
      why: '빗물 칸이 15칸이 되면 강당이 물바다가 되어 실패예요.', // 임시
      pic: 'rain',
      gauge: 'rain',
    },
    egg: {
      name: '무인기 알', // 임시
      what: '하늘에서 떨어진 알이에요. 숫자는 깨어나기까지 남은 차례예요.', // 임시
      how: '알 바로 옆에서 블록을 두 번 맞추면 깨져요.', // 임시
      why: '알이 깨어나면 지붕이 크게 깎여요. 지붕이 0이면 실패예요.', // 임시
      pic: 'egg',
      gauge: 'roof',
    },
    static: {
      name: '잡음 칸', // 임시
      what: '화면이 지직거려 그 칸의 블록이 안 보여요.', // 임시
      how: '잡음 칸 바로 옆에서 블록을 맞추면 걷혀요. 오래 두면 짙어져서 두 번 맞춰야 해요.', // 임시
      why: '잡음이 번져서 20칸이 되면 실패예요.', // 임시
      pic: 'static',
      gauge: 'static',
    },
    contrail: {
      name: '비행운 잡음', // 임시
      what: '무전을 가리는 잡음 줄이에요. 그 칸의 블록은 움직일 수 없어요.', // 임시
      how: '잡음 칸 바로 옆에서 블록을 맞추면 걷혀요.', // 임시
      why: '잡음이 20칸이 되면 무전이 끊겨 실패예요.', // 임시
      pic: 'contrail',
      gauge: 'contrail',
    },
    cable: {
      name: '신호 줄(전선)', // 임시
      what: '왼쪽 끝에서 오른쪽 끝까지 깔린 전선이에요.', // 임시
      how: '전선 위의 블록을 맞추면 그 칸에 불이 들어와요. 끝까지 다 켜세요.', // 임시
      why: '끝까지 켜지면 잡음이 모두 걷히고 무전 한 줄이 들려요. 전선을 다 켜야 이겨요.', // 임시
      pic: 'cable',
    },
    // ---- 수정 29: 프롤로그 (지금 확정 임무 글을 옮김, 모두 임시) ----
    lock: { name: '잠금 칸', what: '문을 잠근 자물쇠 칸이에요.', how: '잠금 칸 바로 옆에서 블록을 맞추면 하나씩 풀려요.', why: '모두 풀면 문이 열려요. 늦으면 로봇 팔이 승객에게 닿아요.', pic: 'lock' }, // 임시
    arm: { name: '로봇 팔', what: '객실로 내려오는 로봇 팔이에요.', how: '블록을 맞출 때마다 가람이 팔을 공격해요. 많이 맞출수록 세게 때려요.', why: '팔의 힘을 0으로 만들면 이겨요. 시간이 지나면 팔이 승객 쪽으로 내려와요.', pic: 'arm' }, // 임시
    tilt: { name: '기운 배', what: '배가 한쪽으로 기울어요.', how: '배가 기운 반대쪽에서 블록을 맞추면 배가 다시 똑바로 서요.', why: '많이 기울면 승객이 미끄러져요. 4번 미끄러지면 실패예요.', pic: 'tilt' }, // 임시
    life: { name: '생명 막대', what: '환자의 생명이에요.', how: '블록을 맞추면 치료가 돼요. 초록 십자 블록을 맞추면 더 많이 돌아와요.', why: '가만히 있으면 생명이 계속 줄어요. 0이 되면 실패예요.', pic: 'life', gauge: 'life' }, // 임시
    drill: { name: '드릴', what: '벽을 뚫고 다가오는 드릴이에요.', how: '톱니와 번개 블록을 모아 구명정을 띄워요.', why: '드릴이 발사대에 닿기 전에 구명정이 떠나야 해요.', pic: 'drill' }, // 임시
    flash: { name: '빨간빛 공격', what: '빨간빛이 깜빡이면 곧 공격이 와요.', how: '깜빡이는 동안 블록을 맞춰 공격을 막아요.', why: '막지 못할 때마다 방어선이 약해져요. 방어선이 무너지면 실패예요.', pic: 'flash', gauge: 'line' }, // 임시
    // ---- 수정 29: 2부 1·2장 (모두 임시) ----
    debris: { name: '잔해 칸', what: '무너진 돌덩이예요. 블록이 아니라서 움직이지 않아요.', how: '잔해 바로 옆에서 블록을 맞추면 부서져요. 금 간 단단한 잔해는 두 번 맞춰야 해요.', why: '잔해를 치워야 길이 열려요. 잔해가 많으면 맞출 블록이 줄어요.', pic: 'debris' }, // 임시
    aimbox: { name: '붉은 조준 네모', what: '무인기가 노리는 네 칸이에요. 숫자는 남은 차례예요.', how: '숫자가 0이 되기 전에 네모 안의 블록을 맞추면 피해요.', why: '못 피하면 그 네 칸에 잔해가 떨어져요.', pic: 'aimbox' }, // 임시
    fire: { name: '번지는 불', what: `불붙은 칸이에요. ${C.FIRE_SPREAD}차례마다 옆 칸으로 번져요.`, how: '불 바로 옆에서 블록을 맞추면 꺼져요.', why: '두면 불이 퍼져서 맞출 블록이 줄어요. 번지기 전에 꺼요.', pic: 'fire' }, // 임시
    slide: { name: '떨어지는 잔해', what: '판 위쪽에 쌓인 잔해예요. 주황 ▼은 다음 차례에 잔해가 떨어질 칸이에요.', how: '▼을 보고 미리 대비하고, 떨어진 잔해는 옆에서 맞춰 치워요.', why: '잔해가 계속 쏟아져서 두면 판이 막혀요.', pic: 'slide' }, // 임시
    ceiling: { name: '내려오는 천장', what: '장면 위 빨간 "천장" 막대예요. 차례마다 내려와요.', how: '목표 블록을 하나 맞출 때마다 천장이 1씩 다시 올라가요.', why: '막대가 0이 되면 천장이 무너져 실패예요.', pic: 'ceiling', gauge: 'ceiling' }, // 임시
    beds: { name: '두 환자', what: '두 침대 위 막대 두 개예요. 차례마다 둘 다 줄어요.', how: '판 왼쪽 3줄(빨간 테두리)에서 맞추면 왼쪽 막대, 오른쪽 4줄(초록 테두리)에서 맞추면 오른쪽 막대가 차요.', why: '둘 다 가득 채우면 이겨요. 하나라도 0이 되면 실패예요.', pic: 'beds', gauge: 'beds' }, // 임시
    dark: { name: '정전', what: '불이 나가서 손전등 빛 안만 보여요.', how: '빛 안에서 블록을 맞춰요. 블록을 맞춘 자리로 빛이 따라가요.', why: '어두운 칸도 맞출 수는 있어요. 빛을 옮겨 가며 목표 블록을 찾아요.', pic: 'dark' }, // 임시
    oxygen: { name: '약해지는 숨', what: '아이(환자) 머리 위 막대예요. 가만히 있으면 차례마다 조금씩 줄어요.', how: '목표 블록을 쉬지 말고 보내요. 보낸 만큼 막대가 차요.', why: '줄어든 만큼 다시 모아야 해서, 늦으면 이동이 모자라요.', pic: 'oxygen' }, // 임시
    signal: { name: '신호 찾기', what: '판 어딘가에 예서의 무전 신호가 숨어 있어요.', how: '블록을 맞추며 "신호 세기" 막대를 봐요. 숨은 칸 가까이에서 맞출수록 많이 올라요.', why: '막대가 가득 차면 신호 칸이 보이고 솔이 예서에게 다가가요. 3번 찾으면 이겨요.', pic: 'signal', gauge: 'signal' }, // 임시
    shutter: { name: '셔터 막대', what: `창고 문(셔터)이 버티는 힘이에요. 차례마다 ${C.SHUTTER_DRAIN}씩 줄어요.`, how: '셔터는 다시 채울 수 없어요. 막대가 남아 있을 때 목표 블록을 다 모아요.', why: '0이 되면 기계팔이 셔터를 뚫고 들어와 실패예요.', pic: 'shutter', gauge: 'shutter' }, // 임시
    // ---- 수정 29: 2부 3장 (모두 임시) ----
    noise: { name: '삐걱 소리', what: '귀 모양 막대예요. 크게 맞추면 소리가 나요.', how: '3개씩 작게 맞춰요. 4개·5개를 맞추거나 특수 블록을 터뜨리면 막대가 올라요. 가만두면 조금씩 내려가요.', why: '가득 차면 엄마가 뒤척여서 솔이 멈춰요. 이동이 2번 줄어요.', pic: 'noise', gauge: 'noise' }, // 임시
    light: { name: '빛 줄', what: '드론(등대선) 불빛이 비추는 한 줄이에요. 그 줄 블록은 움직일 수 없어요. 점선은 빛이 다음에 갈 줄이에요.', how: '빛 밖에서 맞춰요. 점선을 보고 빛이 올 줄을 미리 피해요.', why: '빛 속 블록이 터지면 "들킬 위험"이 올라요.', pic: 'light' }, // 임시
    alert: { name: '들킬 위험', what: '눈 모양 막대예요. 빛 속 칸이 터질 때마다 올라요.', how: '빛 속 칸이 안 터지게 맞추면 조금씩 내려가요.', why: '가득 차면 들켜요. 조준 네모가 생기고 막대가 반으로 내려가요.', pic: 'alert', gauge: 'alert' }, // 임시
    window: { name: '발사 신호 창', what: '칸 6개짜리 막대예요. 흰 표시가 이동마다 한 칸씩 가요.', how: '표시가 초록 칸(지금!)에 왔을 때 목표 블록을 맞춰요.', why: '초록 칸에서 맞춘 목표 블록은 3배로 들어가요. 셋·둘·하나 소리를 듣고 준비해요.', pic: 'window' }, // 임시
    // ---- 수정 29: 2부 4장 (모두 임시) ----
    water: { name: '차오르는 물', what: '판 아래부터 물이 한 줄씩 차요. 물에 잠긴 칸은 움직일 수 없어요.', how: '물 바로 위 줄에서 블록을 맞추면 물이 한 줄 빠져요.', why: '물이 판 위 경고선까지 차면 실패예요. "물 ▲" 숫자는 물이 다시 오를 때까지 남은 차례예요.', pic: 'water' }, // 임시
    bolt: { name: '벼락 표시', what: '벼락이 떨어질 네 칸이에요. 숫자는 남은 차례예요.', how: '숫자가 0이 되기 전에 표시 안의 블록을 맞추면 피해요.', why: '못 피하면 그 네 칸이 잔해로 막혀요.', pic: 'bolt' }, // 임시
    wind: { name: '바람 벽', what: '오토바이를 쫓는 바람과의 거리 막대예요. 차례마다 줄어요.', how: '목표 블록을 하나 맞출 때마다 오토바이가 1만큼 앞으로 달려요.', why: '거리가 0이 되면 바람에 휩쓸려 실패예요.', pic: 'wind', gauge: 'wind' }, // 임시
    flying: { name: '날아오는 잔해', what: '몇 차례마다 판으로 잔해가 날아와요.', how: '날아온 잔해는 바로 옆에서 맞춰 치워요.', why: '두면 맞출 블록이 줄어요.', pic: 'flying' }, // 임시
    current: { name: '물살', what: '화살표가 붙은 줄은 정해진 차례마다 오른쪽으로 한 칸 밀려요.', how: '줄이 밀린 뒤 모양을 생각하고 미리 맞춰요.', why: '밀리면 맞춰 둔 줄이 흩어져요. 밀림을 이용해 맞출 수도 있어요.', pic: 'current' }, // 임시
    // ---- 수정 29: 2부 5장 (모두 임시) ----
    guard: { name: '방벽 막대', what: '강당 창문을 막은 방벽의 힘이에요.', how: '자재 블록을 하나 맞출 때마다 방벽이 1씩 다시 쌓여요. 조준 네모는 안의 블록을 맞춰 피해요.', why: '조준을 못 피하면 30이 깎여요. 0이 되면 실패예요.', pic: 'guard', gauge: 'guard' }, // 임시
    door: { name: '문 휨', what: `방공호 문이 휘는 정도예요. ${C.DOOR_EVERY}차례마다 쾅! ${C.DOOR_BEND}씩 올라요.`, how: '목표 블록을 하나 맞출 때마다 1씩 내려가요.', why: '100이 되면 문이 뚫려 실패예요.', pic: 'door', gauge: 'door' }, // 임시
    roof87: { name: '무너지는 통로', what: '통로 천장 막대예요. 에너지를 못 맞춘 차례마다 14씩 내려와요.', how: '한 차례에 에너지 블록을 하나라도 맞추면 천장이 멈춰요. 한 번에 5개 이상 맞추면 5 올라가요.', why: '막대가 0이 되면 통로가 무너져 실패예요.', pic: 'roof87', gauge: 'ceiling' }, // 임시
    // ---- 3부 5장 (모두 임시) ----
    typhoon: { name: '태풍 회전', what: '판 가운데 칸이 태풍의 눈이에요. 그 둘레 고리의 블록이 정해진 차례마다 한 칸씩 돌아요.', how: '화살표가 켜진 고리는 다음 차례에 돌아요. 돌기 전에 그 고리에서 맞추거나, 돈 뒤의 모양을 생각해 두세요.', why: '돌면 맞춰 둔 블록이 흩어져요. 돌아서 맞춰지면 그대로 터지니, 이용할 수도 있어요.', pic: 'typhoon' }, // 임시
    doorhold: { name: '문 버팀', what: '격납고 큰 문이 버티는 힘이에요. 고리가 돌 때마다 바람이 문을 때려 줄어요.', how: '자재 블록을 하나 맞출 때마다 1씩 다시 올라가요.', why: '0이 되면 문이 열려 바람이 들이쳐 실패예요.', pic: 'doorhold', gauge: 'doorhold' }, // 임시
    // ---- 4부 2·3장 (모두 임시) ----
    replica: { name: '복제 물결', what: '판 아래에서 회색 물결이 한 줄씩 차올라요. 물결에 잠긴 칸은 맞춰도 세지 않아요.', how: '위쪽 마른 칸에서 맞춰요. 그 판 사람의 블록을 모으면 "놓아 주기" 막대가 차고, 다 차면 물결이 한 줄 내려가요.', why: '물결이 다섯 줄까지 차면 실패예요.', pic: 'replica', gauge: 'replica' }, // 임시
    wreck: { name: '밀려오는 잔해', what: '오른쪽 물에서 공장 조각이 밀려와 판 오른쪽 줄로 들어와요. 파란 테두리는 다음에 들어올 칸이에요.', how: '조각 바로 옆에서 블록을 맞추면 부서져요.', why: '조각이 쌓이면 맞출 곳이 줄어 이동이 모자라요.', pic: 'wreck' }, // 임시
    // ---- 5부 1장 (모두 임시) ----
    octo: { name: '문어 다리', what: '문어 다리가 판 아래 줄부터 한 줄씩 덮어요. 다리가 덮은 칸은 쓸 수 없어요. 점선은 다음에 덮을 줄이에요.', how: '다리 바로 위나 옆에서 블록을 맞추면, 맞춘 블록 수만큼 다리가 풀려요. 자재 블록이면 두 배로 풀려요. 저절로 이어서 터진 블록은 세지 않아요.', why: '다리 {legFail}개가 판을 덮으면 실패예요.', pic: 'octo', gauge: 'octo' }, // 임시
  };

  // 이동 소진 공통 문구 (임시)
  const MOVE_REASON = '목표를 다 채우기 전에 이동이 끝났어요.'; // 임시
  const MOVE_TIPS = [
    ['special', '4개·5개를 맞춰 특수 블록 만들기'], // 임시
    ['target', '목표 블록부터 먼저 맞추기'], // 임시
  ];
  T.ruleUi = {
    newPrefix: '새 장치 · ', // 임시
    modalTitle: '이 판의 규칙', // 임시
    btnOk: '알겠어요', // 임시
    btnContinue: '계속하기', // 임시
    btnRules: '규칙 보기', // 임시
    btnStart: '시작!', // 임시
    todoHead: '이번 판에서 할 일', // 임시
    tipsHead: '다음엔 이렇게 해 봐요', // 임시
    tagWhat: '이게 뭐예요?', // 임시
    tagHow: '어떻게 해요?', // 임시
    tagWhy: '왜 해요?', // 임시
    moveReason: MOVE_REASON,
    moveTips: MOVE_TIPS,
  };

  // 수정 29: 2부(7~89판) 임무 이름·할 일·실패 글 공통 상수 (모두 임시)
  const MOVE_FAIL = '시간이 모자랐어요'; // 임시
  const BUILD1 = ['① 목표 블록을 모을수록 짓는 것이 한 단계씩 올라가요.']; // 임시
  const JUDGE1 = ['① 잔해 바로 옆에서 블록을 맞추면 잔해가 부서져요.', '② 붉은 조준 네모가 뜨면 숫자가 0이 되기 전에 안의 블록을 맞춰 피해요.']; // 임시
  const HARD1 = '③ 금 간 단단한 잔해는 두 번 맞춰야 부서져요.'; // 임시
  const RESCUE1 = ['① 목표 블록을 모을 때마다 한 명씩 안전한 곳으로 옮겨요.', '② 붉은 조준 네모는 안의 블록을 맞춰 피해요.']; // 임시
  const T_DEBRIS = [['debris', '잔해 바로 옆에서 맞추기'], ['aimbox', '조준 네모 안 맞춰 피하기']]; // 임시
  const T_RESCUE = [['aimbox', '조준 네모 안 맞춰 피하기'], ['target', '목표 블록부터 먼저 맞추기']]; // 임시
  const REST_HELP = { name: '숨 돌리기', todo: ['① 아무 블록이나 천천히 맞춰요. 위험은 없어요.'], fail: MOVE_FAIL, reason: MOVE_REASON, tips: MOVE_TIPS }; // 임시
  const WATER_FAIL = '물이 너무 차올랐어요', WATER_REASON = '물이 {limit}줄까지 찼어요.'; // 임시

  // 3-5. 2·3부 판별 임무 이름·할 일·실패 글 (프롤로그 1~6판은 확정 카드 유지, 모두 임시)
  T.stageHelp = {
    // ---- 2부 1장 (7~26판, 모두 임시) ----
    7:  { name: '기둥 세우기', todo: BUILD1, fail: MOVE_FAIL, reason: MOVE_REASON, tips: MOVE_TIPS },
    8:  { name: '엔진 몸통 조립', todo: BUILD1, fail: MOVE_FAIL, reason: MOVE_REASON, tips: MOVE_TIPS },
    9:  { name: '병동 채우기', todo: BUILD1, fail: MOVE_FAIL, reason: MOVE_REASON, tips: MOVE_TIPS },
    10: { name: '아지트 짓기', todo: BUILD1, fail: MOVE_FAIL, reason: MOVE_REASON, tips: MOVE_TIPS },
    11: { name: '지붕 올리기', todo: BUILD1, fail: MOVE_FAIL, reason: MOVE_REASON, tips: MOVE_TIPS },
    12: { name: '엔진 시동 걸기', todo: BUILD1, fail: MOVE_FAIL, reason: MOVE_REASON, tips: MOVE_TIPS },
    13: { name: '병동 열기', todo: BUILD1, fail: MOVE_FAIL, reason: MOVE_REASON, tips: MOVE_TIPS },
    14: { name: '안테나 달기', todo: BUILD1, fail: MOVE_FAIL, reason: MOVE_REASON, tips: MOVE_TIPS },
    15: { name: '대피 길 내기', goal: '잔해 {n}개 치우기', todo: JUDGE1, fail: MOVE_FAIL, reason: MOVE_REASON, tips: T_DEBRIS },
    16: { name: '대피 길 내기', goal: '잔해 {n}개 치우기', todo: [...JUDGE1, HARD1], fail: MOVE_FAIL, reason: MOVE_REASON, tips: T_DEBRIS },
    17: { name: '저장고로 대피', todo: RESCUE1, fail: MOVE_FAIL, reason: MOVE_REASON, tips: T_RESCUE },
    18: { name: '환자에게 가기', goal: '잔해 {n}개 치우기', todo: [JUDGE1[0], JUDGE1[1], `③ 불은 옆에서 맞춰 꺼요. ${C.FIRE_SPREAD}차례마다 번져요.`], fail: MOVE_FAIL, reason: MOVE_REASON, tips: T_DEBRIS },
    19: { name: '환자에게 가기', goal: '잔해 {n}개 치우기', todo: [...JUDGE1, HARD1], fail: MOVE_FAIL, reason: MOVE_REASON, tips: T_DEBRIS },
    20: { name: '복도 안쪽으로', todo: [...RESCUE1, '③ 불은 옆에서 맞춰 꺼요.'], fail: MOVE_FAIL, reason: MOVE_REASON, tips: T_RESCUE },
    21: { name: '아지트 길 내기', goal: '잔해 {n}개 치우기', todo: [...JUDGE1, HARD1], fail: MOVE_FAIL, reason: MOVE_REASON, tips: T_DEBRIS },
    22: { name: '친구들 숨기기', todo: RESCUE1, fail: MOVE_FAIL, reason: MOVE_REASON, tips: T_RESCUE },
    23: { name: '엔진까지 가기', goal: '잔해 {n}개 치우기', todo: [...JUDGE1, HARD1], fail: MOVE_FAIL, reason: MOVE_REASON, tips: T_DEBRIS },
    24: { name: '셔터 내리기', todo: [...RESCUE1, '③ 불은 옆에서 맞춰 꺼요.'], fail: MOVE_FAIL, reason: MOVE_REASON, tips: T_RESCUE },
    25: { name: '저장고 문 열기', todo: ['① 목표 블록을 천천히 모아요. 위험은 없어요.'], fail: MOVE_FAIL, reason: MOVE_REASON, tips: MOVE_TIPS },
    26: { name: '무전 잡기', todo: ['① 목표 블록을 천천히 모아요. 위험은 없어요.'], fail: MOVE_FAIL, reason: MOVE_REASON, tips: MOVE_TIPS },
    // ---- 2부 2장 (27~50판, 모두 임시) ----
    27: { name: '버팀목 만들기', todo: ['① 목표 블록을 모으면 버팀목이 한 단계씩 올라가요.'], fail: MOVE_FAIL, reason: MOVE_REASON, tips: MOVE_TIPS },
    28: { name: '지하 입구 찾기', goal: '잔해 {n}개 치우기', todo: ['① 잔해 바로 옆에서 블록을 맞추면 잔해가 부서져요.', '② 주황 ▼ 칸으로 다음 차례에 잔해가 떨어져요.'], fail: MOVE_FAIL, reason: MOVE_REASON, tips: [['debris', '잔해 바로 옆에서 맞추기'], ['slide', '▼ 칸 미리 보기']] },
    29: { name: '천장 받치기', todo: ['① 목표 블록을 모아요.', '② 천장은 차례마다 {drain}씩 내려와요. 목표 블록 하나마다 1씩 다시 올라가요.'], fail: '천장이 무너졌어요', reason: '천장 막대가 0이 됐어요.', tips: [['ceiling', '목표 블록부터 맞춰 천장 받치기'], ['special', '4개·5개로 한 번에 많이']] },
    30: { name: '아이 구하기', todo: ['① 두 가지 목표 블록을 모으면 아이 막대가 차요.', '② 버팀목 덕에 천장이 천천히(차례마다 {drain}) 내려와요.', '③ ▼ 칸에 잔해가 떨어져요. 옆에서 치워요.'], fail: '천장이 무너졌어요', reason: '천장 막대가 0이 됐어요.', tips: [['ceiling', '목표 블록으로 천장 받치기'], ['debris', '잔해 옆에서 맞춰 치우기']] },
    31: REST_HELP,
    32: { name: '응급 카트 채우기', todo: ['① 목표 블록을 모으면 카트가 채워져요.'], fail: MOVE_FAIL, reason: MOVE_REASON, tips: MOVE_TIPS },
    33: { name: '두 환자 지키기', goal: '두 분 막대 가득 채우기', todo: ['① 판 왼쪽 3줄(빨간 테두리)에서 맞추면 왼쪽 막대, 오른쪽 4줄(초록 테두리)에서 맞추면 오른쪽 막대가 차요. 아무 블록이나 돼요.', '② 막대는 차례마다 둘 다 줄어요. 둘 다 가득 채워요.'], fail: '환자가 위험해요', reason: '한 분의 막대가 0이 됐어요.', tips: [['beds', '막대가 낮은 쪽 줄부터 맞추기'], ['beds', '가득 찬 쪽은 더 안 줄어요']] },
    34: { name: '어둠 속 치료', todo: ['① 목표 블록을 모아요.', '② 손전등 빛 안만 보여요. 블록을 맞춘 자리로 빛이 따라가요.', '③ 붉은 조준 네모는 안의 블록을 맞춰 피해요.'], fail: MOVE_FAIL, reason: MOVE_REASON, tips: [['dark', '빛을 옮겨 가며 목표 블록 찾기'], ['aimbox', '조준 네모 안 맞춰 피하기']] },
    35: { name: '아이 살리기', todo: ['① 목표 블록을 모으면 아이 막대가 차요.', '② 가만히 있으면 막대가 차례마다 조금씩 줄어요. 쉬지 말고 보내요.', '③ 붉은 조준 네모는 피해요.'], fail: MOVE_FAIL, reason: MOVE_REASON, tips: [['oxygen', '목표 블록을 쉬지 말고 보내기'], ['aimbox', '조준 네모 안 맞춰 피하기']] },
    36: REST_HELP,
    37: { name: '중계 안테나 세우기', todo: ['① 목표 블록을 모으면 안테나가 올라가요.'], fail: MOVE_FAIL, reason: MOVE_REASON, tips: MOVE_TIPS },
    38: { name: '복도 기어가기', goal: '잔해 {n}개 치우기', todo: ['① 잔해 옆에서 맞춰 치우면 솔이 앞으로 기어가요.', '② 붉은 조준 네모는 피해요.'], fail: MOVE_FAIL, reason: MOVE_REASON, tips: [['debris', '잔해 바로 옆에서 맞추기'], ['aimbox', '조준 네모 안 맞춰 피하기']] },
    39: { name: '예서 신호 찾기', goal: '신호 {n}번 찾기', todo: ['① 블록을 맞추며 "신호 세기" 막대를 봐요. 숨은 신호 칸 가까이에서 맞출수록 많이 올라요.', '② 막대가 차면 신호 칸이 보여요.', '③ 붉은 조준 네모는 피해요.'], fail: MOVE_FAIL, reason: MOVE_REASON, tips: [['signal', '막대가 많이 오른 자리 둘레 맞추기'], ['signal', '판을 골고루 맞춰 보기']] },
    40: { name: '예서 꺼내기', todo: ['① 목표 블록을 모으면 예서 막대가 차요.', '② 천장은 차례마다 {drain}씩 내려와요. 목표 블록 하나마다 1씩 올라가요.', '③ 붉은 조준 네모는 피해요.'], fail: '천장이 무너졌어요', reason: '천장 막대가 0이 됐어요.', tips: [['ceiling', '목표 블록부터 맞춰 천장 받치기'], ['aimbox', '조준 네모 안 맞춰 피하기']] },
    41: REST_HELP,
    42: { name: '고장 찾기', todo: ['① 목표 블록을 모으면 황소호 엔진을 살펴봐요.'], fail: MOVE_FAIL, reason: MOVE_REASON, tips: MOVE_TIPS },
    43: { name: '부품 바꾸기', todo: ['① 목표 블록을 모아요.', `② 셔터 막대는 차례마다 ${C.SHUTTER_DRAIN}씩 줄고 다시 채울 수 없어요.`], fail: '셔터가 뚫렸어요', reason: '셔터 막대가 0이 됐어요.', tips: [['target', '목표 블록부터 먼저 맞추기'], ['special', '4개·5개로 한 번에 많이']] },
    44: { name: '배관 잇기', todo: ['① 목표 블록을 모아요.', '② 셔터 막대가 줄어요. 조준을 못 피하면 3이 더 줄어요.', '③ 셔터 쪽(오른쪽 줄)으로 잔해가 튀어 들어와요. 옆에서 치워요.'], fail: '셔터가 뚫렸어요', reason: '셔터 막대가 0이 됐어요.', tips: [['target', '목표 블록부터 먼저 맞추기'], ['debris', '오른쪽 잔해 치우기']] },
    45: { name: '마지막 조임', todo: ['① 목표 블록을 모아요.', '② 이번엔 셔터가 가장 짧아요. 조준을 못 피하면 3이 더 줄어요.'], fail: '셔터가 뚫렸어요', reason: '셔터 막대가 0이 됐어요.', tips: [['aimbox', '조준 네모 안 맞춰 피하기'], ['target', '목표 블록부터 먼저 맞추기']] },
    46: REST_HELP,
    47: { name: '방화문 세우기', todo: ['① 목표 블록을 모으면 방화문이 올라가요.', '② 불은 옆에서 맞춰 꺼요.'], fail: MOVE_FAIL, reason: MOVE_REASON, tips: MOVE_TIPS },
    48: { name: '불 끄기', goal: '불 {n}개 끄기', todo: ['① 불 바로 옆에서 블록을 맞추면 불이 꺼져요.', `② 불은 ${C.FIRE_SPREAD}차례마다 옆으로 번져요.`], fail: MOVE_FAIL, reason: MOVE_REASON, tips: [['fire', '번지기 전에 불 옆 맞추기'], ['fire', '불이 몰린 곳부터']] },
    49: { name: '뚜껑까지 길 내기', goal: '잔해 {n}개 치우기', todo: ['① 잔해 옆에서 맞춰 뚜껑 위를 치워요.', '② 지붕은 차례마다 {drain}씩 내려와요. 목표 블록 하나마다 1씩 올라가요.', '③ 불은 옆에서 맞춰 꺼요.'], fail: '지붕이 무너졌어요', reason: '지붕 막대가 0이 됐어요.', tips: [['ceiling', '목표 블록으로 지붕 받치기'], ['debris', '잔해 바로 옆에서 맞추기']] },
    50: REST_HELP,
    // ---- 2부 3장 (51~59판, 모두 임시) ----
    51: { name: '몰래 짐 챙기기', todo: ['① 두 가지 목표 블록을 모으면 가방이 채워져요.', '② 3개씩 작게 맞춰요. 4개·5개나 특수 블록은 삐걱 소리가 커요.', '③ 삐걱 막대가 가득 차면 엄마가 뒤척여 이동이 2번 줄어요.'], fail: MOVE_FAIL, reason: MOVE_REASON, tips: [['noise', '3개씩 조용히 맞추기'], ['target', '목표 블록부터 먼저 맞추기']] },
    52: { name: '골목까지 달리기', todo: ['① 목표 블록을 모아요.', '② 빛 줄 블록은 못 움직여요. 빛 밖에서 맞춰요.', '③ 빛 속 블록이 터지면 들킬 위험이 올라요.'], fail: MOVE_FAIL, reason: MOVE_REASON, tips: [['light', '빛 밖에서 맞추기'], ['light', '점선(빛이 갈 줄) 보기']] },
    53: { name: '드론 두 대 피하기', todo: ['① 목표 블록을 모아요.', '② 빛 줄이 두 개예요. 매 차례 움직여요. 점선이 다음 자리예요.'], fail: MOVE_FAIL, reason: MOVE_REASON, tips: [['light', '점선을 보고 빛 피하기'], ['light', '빛 밖에서 맞추기']] },
    54: { name: '손전등 신호 보내기', todo: ['① 목표 블록을 모으면 솔의 손전등이 하늘로 빛을 쏴요.', '② 빛 밖에서 맞춰요. 들키면 조준 네모가 생겨요.'], fail: MOVE_FAIL, reason: MOVE_REASON, tips: [['light', '빛 밖에서 맞추기'], ['aimbox', '들키면 조준 네모 피하기']] },
    55: { name: '숲 지나가기', todo: ['① 목표 블록을 모아요.', '② 등대선 빛 줄도 드론 빛처럼 못 움직여요.'], fail: MOVE_FAIL, reason: MOVE_REASON, tips: [['light', '빛 밖에서 맞추기'], ['light', '점선 보기']] },
    56: { name: '징검다리 놓기', todo: ['① 목표 블록을 모으면 돌이 하나씩 놓여요.', '② 빛 줄 밖에서 맞춰요.'], fail: MOVE_FAIL, reason: MOVE_REASON, tips: [['light', '빛 밖에서 맞추기'], ['target', '목표 블록부터 먼저 맞추기']] },
    57: { name: 'EMP 장치 조립', todo: ['① 목표 블록을 모으면 EMP 장치가 조립돼요.', '② 빛 줄 밖에서 맞춰요.'], fail: MOVE_FAIL, reason: MOVE_REASON, tips: [['light', '빛 밖에서 맞추기'], ['target', '목표 블록부터 먼저 맞추기']] },
    58: { name: 'EMP 충전', todo: ['① 목표 블록을 모으면 EMP 장치가 충전돼요.', '② 빛 줄이 두 개, 매 차례 움직여요.'], fail: MOVE_FAIL, reason: MOVE_REASON, tips: [['light', '점선을 보고 빛 피하기'], ['target', '목표 블록부터 먼저 맞추기']] },
    59: { name: 'EMP 발사', todo: ['① 두 가지 목표 블록을 모아요.', '② 신호 창의 흰 표시가 초록 칸(지금!)에 오면 맞춰요. 그때 맞춘 목표 블록은 3배로 들어가요.'], fail: MOVE_FAIL, reason: MOVE_REASON, tips: [['window', '초록 칸에서 맞추기'], ['window', '셋·둘·하나 듣고 준비하기']] },
    // ---- 2부 4장 (60~78판, 모두 임시) ----
    60: { name: '모래주머니 쌓기', todo: ['① 목표 블록을 모으면 창문 앞에 모래주머니가 쌓여요.'], fail: MOVE_FAIL, reason: MOVE_REASON, tips: MOVE_TIPS },
    61: { name: '환자 위층으로', todo: ['① 목표 블록을 모으면 한 분씩 계단으로 올라가요.', '② 물이 아래부터 {water}차례마다 한 줄씩 차요. 물 바로 위 줄에서 맞추면 한 줄 빠져요.'], fail: WATER_FAIL, reason: WATER_REASON, tips: [['water', '물 바로 위 줄 맞추기'], ['target', '목표 블록부터 먼저 맞추기']] },
    62: { name: '들것으로 옮기기', todo: ['① 두 가지 목표 블록을 모으면 한 분씩 옮겨요.', '② 벼락 표시는 숫자가 0이 되기 전에 안의 블록을 맞춰 피해요.', '③ 물 바로 위 줄을 맞춰 물을 빼요.'], fail: WATER_FAIL, reason: WATER_REASON, tips: [['bolt', '벼락 표시 안 맞춰 피하기'], ['water', '물 바로 위 줄 맞추기']] },
    63: { name: '산소통 환자 지키기', todo: ['① 목표 블록을 모으면 환자 막대가 차요. 가만히 있으면 조금씩 줄어요.', '② 모래주머니 덕에 물이 {water}차례마다 차요.', '③ 벼락 표시도 피해요.'], fail: WATER_FAIL, reason: WATER_REASON, tips: [['water', '물부터 빼기'], ['oxygen', '목표 블록을 쉬지 말고 보내기']] },
    64: REST_HELP,
    65: { name: '밧줄 묶기', todo: ['① 목표 블록을 하나 맞출 때마다 오토바이가 앞으로 달려요.', '② 바람 벽이 차례마다 {wind}씩 다가와요.'], fail: '바람에 휩쓸렸어요', reason: '바람과의 거리가 0이 됐어요.', tips: [['wind', '목표 블록부터 맞추기'], ['special', '4개·5개로 한 번에 많이']] },
    66: { name: '바람 피해 달리기', todo: ['① 목표 블록으로 앞으로 달려요.', '② 바람이 차례마다 {wind}씩 다가와요.', '③ {fall}차례마다 잔해가 날아와요. 옆에서 치워요.'], fail: '바람에 휩쓸렸어요', reason: '바람과의 거리가 0이 됐어요.', tips: [['wind', '목표 블록부터 맞추기'], ['flying', '날아온 잔해 치우기']] },
    67: { name: '다리 돌아가기', todo: ['① 두 가지 목표 블록으로 달려요.', '② 바람이 가장 빨라요(차례마다 {wind}).', '③ 벼락 표시도 피해요.'], fail: '바람에 휩쓸렸어요', reason: '바람과의 거리가 0이 됐어요.', tips: [['bolt', '벼락 표시 안 맞춰 피하기'], ['wind', '목표 블록부터 맞추기']] },
    68: REST_HELP,
    69: { name: '뗏목 바닥 엮기', todo: ['① 목표 블록을 모으면 판자가 엮여요.'], fail: MOVE_FAIL, reason: MOVE_REASON, tips: MOVE_TIPS },
    70: { name: '뗏목에 통 달기', todo: ['① 목표 블록을 모아요.', '② 물이 {water}차례마다 차요. 물 바로 위 줄에서 맞추면 빠져요.'], fail: WATER_FAIL, reason: WATER_REASON, tips: [['water', '물 바로 위 줄 맞추기'], ['target', '목표 블록부터 먼저 맞추기']] },
    71: { name: '모터 부품 찾기', todo: ['① 목표 블록을 모아요.', '② 물을 빼고, 벼락 표시를 피해요.'], fail: WATER_FAIL, reason: WATER_REASON, tips: [['water', '물부터 빼기'], ['bolt', '벼락 표시 피하기']] },
    72: { name: '모터 시동 걸기', todo: ['① 목표 블록을 모아요.', '② 화살표 줄은 {current}차례마다 오른쪽으로 한 칸 밀려요.', '③ 물을 빼고 벼락을 피해요.'], fail: WATER_FAIL, reason: WATER_REASON, tips: [['current', '화살표 줄 미리 보기'], ['water', '물부터 빼기']] },
    73: REST_HELP,
    74: { name: '어린이집 입구 치우기', goal: '잔해 {n}개 치우기', todo: ['① 떠내려온 잔해를 옆에서 맞춰 치워요.', '② 물살에 줄이 밀려요. 물도 빼요.'], fail: WATER_FAIL, reason: WATER_REASON, tips: [['debris', '잔해 바로 옆에서 맞추기'], ['water', '물부터 빼기']] },
    75: { name: '아이들 태우기', todo: ['① 목표 블록을 모으면 한 명씩 뗏목으로 내려와요. 봄이가 마지막이에요.', '② 물 바로 위 줄을 맞춰 물을 빼요.'], fail: WATER_FAIL, reason: WATER_REASON, tips: [['water', '물부터 빼기'], ['target', '목표 블록부터 먼저 맞추기']] },
    76: { name: '학교로 가기', todo: ['① 목표 블록을 모아요.', '② 물살·날아오는 잔해·벼락을 조심해요.'], fail: WATER_FAIL, reason: WATER_REASON, tips: [['current', '화살표 줄 미리 보기'], ['bolt', '벼락 표시 피하기']] },
    77: { name: '친구들 꺼내기', todo: ['① 목표 블록을 모으면 한 명씩 뗏목에 타요.', '② 이번엔 물이 {water}차례마다 차요. 물부터 빼요.'], fail: WATER_FAIL, reason: WATER_REASON, tips: [['water', '물 바로 위 줄 맞추기'], ['bolt', '벼락 표시 피하기']] },
    78: REST_HELP,
    // ---- 2부 5장 (79~89판, 모두 임시) ----
    79: { name: '아이들 모으기', todo: ['① 목표 블록을 모으면 한 명씩 강당 안쪽으로 와요.', '② 붉은 조준 네모는 피해요.'], fail: MOVE_FAIL, reason: MOVE_REASON, tips: [['aimbox', '조준 네모 안 맞춰 피하기'], ['target', '목표 블록부터 먼저 맞추기']] },
    80: { name: '창문 막기', todo: ['① 목표 블록을 모으면 창문 방벽이 쌓여요.'], fail: MOVE_FAIL, reason: MOVE_REASON, tips: MOVE_TIPS },
    81: { name: '발전기 고치기', todo: ['① 두 가지 목표 블록을 모아요.', '② 붉은 조준 네모는 피해요.'], fail: MOVE_FAIL, reason: MOVE_REASON, tips: [['aimbox', '조준 네모 안 맞춰 피하기'], ['target', '목표 블록부터 먼저 맞추기']] },
    82: { name: '운동장 건너기', todo: ['① 목표 블록을 모아요.', '② 빛 줄 밖에서 맞춰요. 빛 속 블록이 터지면 들킬 위험이 올라요.'], fail: MOVE_FAIL, reason: MOVE_REASON, tips: [['light', '빛 밖에서 맞추기'], ['light', '점선 보기']] },
    83: { name: '밤새 지키기', todo: ['① 두 가지 목표 블록을 모아요.', '② 조준을 못 피하면 방벽이 30 깎여요. 자재 블록 하나마다 1씩 다시 쌓여요.'], fail: '방벽이 무너졌어요', reason: '방벽 막대가 0이 됐어요.', tips: [['aimbox', '조준 네모 안 맞춰 피하기'], ['material', '자재로 방벽 다시 쌓기']] },
    84: { name: '아침까지 버티기', todo: ['① 아무 블록이나 맞춰요. 반을 넘기면 공습이 멈춰요.', '② 조준을 못 피하면 방벽이 깎여요. 자재 블록으로 다시 쌓아요.'], fail: '방벽이 무너졌어요', reason: '방벽 막대가 0이 됐어요.', tips: [['aimbox', '조준 네모 안 맞춰 피하기'], ['special', '4개·5개로 한 번에 많이']] },
    85: { name: '방공호로', todo: ['① 목표 블록을 모으면 한 무리씩 문 안으로 들어가요.', '② 붉은 조준 네모는 피해요.'], fail: MOVE_FAIL, reason: MOVE_REASON, tips: [['aimbox', '조준 네모 안 맞춰 피하기'], ['target', '목표 블록부터 먼저 맞추기']] },
    86: { name: '문 버티기', todo: ['① 두 가지 목표 블록을 모아요.', `② ${C.DOOR_EVERY}차례마다 쾅! 문 휨이 ${C.DOOR_BEND} 올라요. 목표 블록 하나마다 1씩 내려가요.`], fail: '문이 뚫렸어요', reason: '문 휨이 100이 됐어요.', tips: [['door', '쾅 하기 전에 목표 블록 모으기'], ['special', '4개·5개로 한 번에 많이']] },
    87: { name: '봄이 찾기', todo: ['① 목표 블록을 모으면 봄이에게 가까워져요.', '② 한 차례에 에너지를 하나도 못 맞추면 천장이 14 내려와요. 하나라도 맞추면 멈추고, 한 번에 5개 이상이면 5 올라가요.', '③ ▼ 칸에 잔해가 떨어져요.'], fail: '천장이 무너졌어요', reason: '천장 막대가 0이 됐어요.', tips: [['roof87', '매 차례 에너지 맞추기'], ['roof87', '한 번에 5개 맞춰 천장 올리기']] },
    88: { name: '다친 분들 돌보기', goal: '두 분 막대 가득 채우기', todo: ['① 판 왼쪽 3줄에서 목표 블록을 맞추면 왼쪽 분, 오른쪽 4줄에서 맞추면 오른쪽 분 막대가 차요.', '② 막대는 차례마다 둘 다 줄어요. 둘 다 가득 채워요.'], fail: '치료가 늦었어요', reason: '한 분의 막대가 0이 됐어요.', tips: [['beds', '막대가 낮은 쪽 줄부터 맞추기'], ['beds', '가득 찬 쪽은 더 안 줄어요']] },
    89: REST_HELP,
    // ---- 3부 (90~125판, 수정 27 그대로 유지) ----
    90: { name: '길 내기', todo: ['① 아무 블록이나 맞추면 길 위 잔해가 줄어요.'], fail: '시간이 모자랐어요', reason: MOVE_REASON, tips: MOVE_TIPS },
    91: { name: '확성기 고치기', todo: ['① 부품 블록을 모으면 확성기가 고쳐져요.'], fail: '시간이 모자랐어요', reason: MOVE_REASON, tips: MOVE_TIPS },
    92: { name: '천막 세우기', todo: ['① 의료·자재 블록을 모아요.', '② 붉은 원이 뜨면 포격이 와요. 원 안의 블록을 맞춰 피해요.'], fail: '시간이 모자랐어요', reason: MOVE_REASON, tips: [['aim', '원 안의 블록 맞춰 피하기'], ['target', '목표 블록부터 먼저 맞추기']] },
    93: { name: '다친 사람 옮기기', todo: ['① 의료 블록을 모으면 한 분씩 천막으로 와요.', '② 붉은 원은 원 안의 블록을 맞춰 피해요.'], fail: '시간이 모자랐어요', reason: MOVE_REASON, tips: [['aim', '원 안의 블록 맞춰 피하기'], ['medical', '의료 블록부터 모으기']] },
    94: { name: '천막 앞 방벽 쌓기', todo: ['① 자재 블록을 모아 방벽을 쌓아요.', '② 원 안에서 자재 블록을 맞추면 포격을 막아요.', '③ 파란 테두리 칸(방벽 칸)이 포격을 한 번 막아 줘요.'], fail: '시간이 모자랐어요', reason: MOVE_REASON, tips: [['aim', '원 안에서 자재 맞춰 막기'], ['material', '자재 블록부터 모으기']] },
    95: { name: '아이들을 지하로', todo: ['① 에너지 블록을 모으면 한 명씩 통로로 와요.', '② 붉은 원은 원 안의 블록을 맞춰 피해요.'], fail: '시간이 모자랐어요', reason: MOVE_REASON, tips: [['aim', '원 안의 블록 맞춰 피하기'], ['energy', '에너지 블록부터 모으기']] },
    96: { name: '통로 불 켜기', todo: ['① 에너지 블록을 모으면 통로 등이 하나씩 켜져요(5개).', '② 부품 블록도 함께 모아요.'], fail: '시간이 모자랐어요', reason: MOVE_REASON, tips: [['energy', '에너지 블록부터 모으기'], ['aim', '원 안의 블록 맞춰 피하기']] },
    97: { name: '친구들 데려오기', todo: ['① 의료·에너지 블록을 모으면 한 명씩 통로로 와요.', '② 붉은 원은 원 안의 블록을 맞춰 피해요.'], fail: '시간이 모자랐어요', reason: MOVE_REASON, tips: [['aim', '원 안의 블록 맞춰 피하기'], ['target', '목표 블록부터 먼저 맞추기']] },
    98: { name: '방벽 지키기', todo: ['① 이동이 다 끝날 때까지 버티면 이겨요.', '② 원 안에서 자재 블록을 맞추면 포격을 막아요.', '③ 자재 블록으로 방벽을 다시 쌓아요.'], fail: '방벽이 무너졌어요', reason: '방벽 막대가 0이 됐어요.', tips: [['aim', '원 안에서 자재 맞춰 막기'], ['material', '자재로 방벽 다시 쌓기']] },
    99: { name: '끝까지 버티기', todo: ['① 이동이 다 끝날 때까지 버티면 이겨요.', '② 이번엔 원이 두 개씩 떠요. 원 안에서 자재 블록을 맞춰 막아요.'], fail: '방벽이 무너졌어요', reason: '방벽 막대가 0이 됐어요.', tips: [['aim', '원 안에서 자재 맞춰 막기'], ['aim', '원 두 개 중 가까운 것부터']] },
    100: { name: '방패 내리기', todo: ['① 방패 바로 아래 줄에서 블록을 맞추면 방패가 빨리 내려와요.', '② 방패가 판을 다 덮으면 이겨요.'], fail: '시간이 모자랐어요', reason: MOVE_REASON, tips: [['shield', '방패 바로 아래 줄 맞추기'], ['special', '4개·5개를 맞춰 특수 블록 만들기']] },
    101: { name: '황소호 엔진 고치기', todo: ['① 부품·자재 블록을 모으면 엔진이 고쳐져요.'], fail: '시간이 모자랐어요', reason: MOVE_REASON, tips: MOVE_TIPS },
    102: { name: '길잡이 렌즈 바꾸기', todo: ['① 부품 블록을 모으면 렌즈가 바뀌어요.'], fail: '시간이 모자랐어요', reason: MOVE_REASON, tips: MOVE_TIPS },
    103: { name: '등불 닦기', todo: ['① 아무 블록이나 맞추면 등불의 먼지가 닦여요.'], fail: '시간이 모자랐어요', reason: MOVE_REASON, tips: MOVE_TIPS },
    104: { name: '사람들 붙잡기', todo: ['① 홀린 칸(보라)이 들어가게 블록을 맞춰 풀어요.', '② 에너지를 모으면 진짜 빛이 한 줄을 풀어요.', '③ 한 줄이 모두 홀리면 사람들이 숲으로 가요.'], fail: '사람들이 숲으로 들어갔어요', reason: '한 줄이 모두 홀려서 세 걸음을 갔어요.', tips: [['lure', '홀린 칸이 들어가게 맞춰 풀기'], ['energy', '에너지를 모아 진짜 빛 켜기']] },
    105: { name: '길 잃은 사람 데려오기', todo: ['① 에너지·의료 블록을 모으면 한 명씩 돌아와요.', '② 홀린 칸을 맞춰 풀고, 에너지로 진짜 빛을 켜요.'], fail: '사람들이 숲으로 들어갔어요', reason: '한 줄이 모두 홀려서 세 걸음을 갔어요.', tips: [['lure', '홀린 칸이 들어가게 맞춰 풀기'], ['energy', '에너지를 모아 진짜 빛 켜기']] },
    106: { name: '마지막 무리 따라잡기', todo: ['① 에너지·자재 블록을 모아요.', '② 이번엔 보라 빛이 매 차례 자라요. 홀린 칸부터 풀어요.'], fail: '사람들이 숲으로 들어갔어요', reason: '한 줄이 모두 홀려서 세 걸음을 갔어요.', tips: [['lure', '홀린 칸부터 맞춰 풀기'], ['energy', '에너지를 모아 진짜 빛 켜기']] },
    107: { name: '새는 지붕 막기', todo: ['① 자재 블록 10개마다 새는 곳이 하나씩 막혀요(3곳).', '② 빗물 칸은 옆에서 맞추면 닦여요.', '③ 의료 블록도 함께 모아요.'], fail: '강당이 물바다가 됐어요', reason: '빗물 칸이 15칸이 됐어요.', tips: [['material', '자재를 모아 새는 곳 막기'], ['rain', '빗물 칸 옆에서 맞춰 닦기']] },
    108: { name: '젖은 옷 말리기', todo: ['① 아무 블록이나 맞춰요.'], fail: '시간이 모자랐어요', reason: MOVE_REASON, tips: MOVE_TIPS },
    109: { name: '임시 지붕 세우기', todo: ['① 자재와 아무 블록을 모아 지붕을 세워요.', '② 알이 떨어지면 알 바로 옆에서 두 번 맞춰 깨요.'], fail: '임시 지붕이 무너졌어요', reason: '알이 깨어나 지붕이 0이 됐어요.', tips: [['egg', '알 옆에서 두 번 맞춰 깨기'], ['egg', '숫자가 작은 알부터']] },
    110: { name: '아이들 데려오기', todo: ['① 에너지 블록을 모으면 한 명씩 지붕 밑으로 와요.', '② 알은 옆에서 두 번 맞춰 깨요.'], fail: '임시 지붕이 무너졌어요', reason: '알이 깨어나 지붕이 0이 됐어요.', tips: [['egg', '알 옆에서 두 번 맞춰 깨기'], ['egg', '숫자가 작은 알부터']] },
    111: { name: '지붕 지키기', todo: ['① 자재·에너지 블록을 모아요.', '② 이번엔 알이 두 개씩 떨어져요. 숫자가 작은 알부터 깨요.'], fail: '임시 지붕이 무너졌어요', reason: '알이 깨어나 지붕이 0이 됐어요.', tips: [['egg', '숫자가 작은 알부터 깨기'], ['egg', '알 옆에서 두 번 맞추기']] },
    112: { name: '기억 장치 고치기', todo: ['① 부품 블록을 모으면 기억 장치가 고쳐져요.', '② 지직거리는 칸(잡음 칸)은 옆에서 맞추면 걷혀요.'], fail: '시간이 모자랐어요', reason: MOVE_REASON, tips: [['static', '잡음 칸 옆에서 맞춰 걷기'], ['parts', '부품 블록부터 모으기']] },
    113: { name: '설계도 잇기', todo: ['① 부품·에너지 블록을 모으면 설계도 조각이 하나씩 이어져요(12개).', '② 잡음이 번져요. 잡음 칸 옆에서 맞춰 걷어요.'], fail: '화면이 잡음으로 덮였어요', reason: '잡음 칸이 20칸이 됐어요.', tips: [['static', '잡음 칸 옆에서 맞춰 걷기'], ['static', '번지려는 칸(점선)부터']] },
    114: { name: '기록 틀기', todo: ['① 아무 블록이나 맞추면 기록이 재생돼요.'], fail: '시간이 모자랐어요', reason: MOVE_REASON, tips: MOVE_TIPS },
    115: { name: '지붕 뼈대 올리기', todo: ['① 자재 블록을 모으면 지붕 뼈대가 올라가요.'], fail: '시간이 모자랐어요', reason: MOVE_REASON, tips: MOVE_TIPS },
    116: { name: '지붕 덮기', todo: ['① 자재·부품 블록을 모으면 지붕이 덮여요.'], fail: '시간이 모자랐어요', reason: MOVE_REASON, tips: MOVE_TIPS },
    117: { name: '지붕 마무리', todo: ['① 아무 블록이나 맞춰요.'], fail: '시간이 모자랐어요', reason: MOVE_REASON, tips: MOVE_TIPS },
    118: { name: '주파수 맞추기', todo: ['① 에너지 블록을 모으면 주파수가 맞아 소리가 또렷해져요.', '② 잡음 칸은 옆에서 맞추면 걷혀요.'], fail: '시간이 모자랐어요', reason: MOVE_REASON, tips: [['energy', '에너지 블록부터 모으기'], ['contrail', '잡음 칸 옆에서 맞춰 걷기']] },
    119: { name: '소리 나는 쪽으로', todo: ['① 에너지·의료 블록을 모으면 솔이 소리 나는 쪽으로 걸어가요.', '② 잡음이 번져요. 잡음 칸 옆에서 맞춰 걷어요.'], fail: '무전이 잡음에 묻혔어요', reason: '잡음 칸이 20칸이 됐어요.', tips: [['contrail', '잡음 칸 옆에서 맞춰 걷기'], ['contrail', '번지려는 칸(점선)부터']] },
    120: { name: '전선 잇기', todo: ['① 전선 위의 블록을 맞추면 불이 켜져요. 왼쪽 끝부터 오른쪽 끝까지 다 켜요.', '② 에너지·부품 블록도 모아요.', '③ 전선이 다 켜지면 잡음이 모두 걷혀요.'], fail: '무전이 잡음에 묻혔어요', reason: '잡음 칸이 20칸이 됐어요.', tips: [['cable', '전선 위 블록부터 맞추기'], ['contrail', '잡음 칸 옆에서 맞춰 걷기']] },
    121: { name: '두 번째 전선 잇기', todo: ['① 꺾인 전선도 끝까지 켜요.', '② 부품 블록도 모아요.', '③ 잡음 줄이 새로 내려와요. 전선을 빨리 이으면 잡음이 다 걷혀요.'], fail: '무전이 잡음에 묻혔어요', reason: '잡음 칸이 20칸이 됐어요.', tips: [['cable', '전선 위 블록부터 맞추기'], ['contrail', '잡음 칸 옆에서 맞춰 걷기']] },
    122: { name: '마지막 전선 잇기', todo: ['① 두 번 꺾인 전선을 끝까지 켜요.', '② 에너지·부품 블록도 모아요.', '③ 잡음이 가장 빨리 번져요.'], fail: '무전이 잡음에 묻혔어요', reason: '잡음 칸이 20칸이 됐어요.', tips: [['cable', '전선 위 블록부터 맞추기'], ['contrail', '잡음 칸 옆에서 맞춰 걷기']] },
    123: { name: '밤 근무', todo: ['① 의료 블록을 모으면 환자가 한 분씩 편히 잠들어요.'], fail: '시간이 모자랐어요', reason: MOVE_REASON, tips: MOVE_TIPS },
    124: { name: '마지막 환자', todo: ['① 의료 블록과 아무 블록을 모아 남은 환자를 돌봐요.'], fail: '시간이 모자랐어요', reason: MOVE_REASON, tips: MOVE_TIPS },
    125: { name: '해 뜨는 옥상', todo: ['① 아무 블록이나 맞춰요. 맞출수록 하늘이 밝아져요.'], fail: '시간이 모자랐어요', reason: MOVE_REASON, tips: MOVE_TIPS },
    // ---- 3부 5장 (126~132판, 모두 임시) ----
    126: { name: '큰 문 보강하기', todo: ['① 자재 블록을 모으면 문에 버팀목이 한 단계씩 붙어요.', '② 화살표가 켜진 고리는 다음 차례에 한 칸씩 돌아요.', '③ 고리가 돌 때마다 문 버팀이 줄어요. 자재 하나에 1씩 올라가요.'], fail: '문이 열렸어요', reason: '문 버팀이 0이 됐어요.', tips: [['doorhold', '자재부터 맞춰 문 받치기'], ['typhoon', '화살표 고리 미리 보기']] },
    127: { name: '기체 묶고 다친 사람 돌보기', todo: ['① 부품 블록으로 너울이 기체를 묶고, 의료 블록으로 누리가 다친 정비사를 돌봐요.', '② 고리가 {gap}차례마다 돌아요.', '③ 자재를 맞추면 문 버팀이 올라가요.'], fail: '문이 열렸어요', reason: '문 버팀이 0이 됐어요.', tips: [['typhoon', '화살표 고리 미리 보기'], ['doorhold', '틈틈이 자재 맞추기']] },
    128: { name: '문 지키며 아이들 옮기기', todo: ['① 자재와 에너지 블록을 모으면 봄이와 아이가 한 명씩 안쪽으로 가요.', '② 고리 두 개가 번갈아 돌아요. 빨간 화살표가 켜진 고리가 다음이에요.', '③ 자재를 맞추면 문 버팀이 올라가요.'], fail: '문이 열렸어요', reason: '문 버팀이 0이 됐어요.', tips: [['typhoon', '빨간 고리 먼저 보기'], ['doorhold', '문 버팀이 낮으면 자재부터']] },
    129: { name: '마지막 기록 살리기', todo: ['① 부품과 에너지 블록을 모으면 기억 장치가 살아나요.', '② 잡음 칸은 바로 옆에서 맞추면 걷혀요.'], fail: '화면이 잡음으로 덮였어요', reason: '잡음 칸이 20칸이 됐어요.', tips: [['static', '잡음 칸 옆에서 맞춰 걷기'], ['static', '번지려는 칸(점선)부터']] },
    130: { name: '최종 로그 열기', todo: ['① 아무 블록이나 천천히 맞춰요. 위험은 없어요.'], fail: '시간이 모자랐어요', reason: MOVE_REASON, tips: MOVE_TIPS },
    131: { name: '공구함 정리하기', todo: ['① 자재와 부품 블록을 모을수록 공구함이 정리돼요. 위험은 없어요.'], fail: '시간이 모자랐어요', reason: MOVE_REASON, tips: MOVE_TIPS },
    132: { name: '등불 아래에서', todo: ['① 아무 블록이나 천천히 맞춰요. 위험은 없어요.'], fail: '시간이 모자랐어요', reason: MOVE_REASON, tips: MOVE_TIPS },
    // ---- 4부 1장 (133~137판, 모두 임시) ----
    133: { name: '제비호 엔진 손보기', todo: ['① 부품 블록을 모을수록 엔진 정비 칸이 하나씩 차요.', '② 세 칸이 다 차면 엔진 덮개가 닫혀요. 위험은 없어요.'], fail: MOVE_FAIL, reason: MOVE_REASON, tips: MOVE_TIPS },
    134: { name: '정비대 짓기', todo: ['① 자재 블록을 모을수록 제비호 옆에 나무 정비대가 한 단계씩 지어져요.', '② 세 칸이 다 차면 사다리 달린 발판이 돼요. 위험은 없어요.'], fail: MOVE_FAIL, reason: MOVE_REASON, tips: MOVE_TIPS },
    135: { name: '날개 손보기', todo: ['① 자재와 부품 블록을 모아요.', '② 다온은 날개를 받치고, 너울은 날개 밑을 살펴요. 위험은 없어요.'], fail: MOVE_FAIL, reason: MOVE_REASON, tips: MOVE_TIPS },
    136: { name: '설계도 싸기', todo: ['① 자재 블록과 아무 블록을 모아요.', '② 설계도를 펴고, 저장 장치와 함께 가죽 통에 넣어요. 위험은 없어요.'], fail: MOVE_FAIL, reason: MOVE_REASON, tips: MOVE_TIPS },
    137: { name: '새벽을 기다리며', todo: ['① 아무 블록이나 천천히 맞춰요. 모을수록 문밖이 밝아져요. 위험은 없어요.'], fail: MOVE_FAIL, reason: MOVE_REASON, tips: MOVE_TIPS },
    // ---- 4부 2장 (138~145판, 모두 임시) ----
    138: { name: '아빠 목소리 듣기', todo: ['① 에너지 블록을 모아요.', '② 회색 물결이 아래부터 차요. 에너지 블록으로 놓아 주기 막대를 채우면 한 줄 내려가요.'], fail: '목소리에 잠겼어요', reason: '회색 물결이 다섯 줄까지 찼어요.', tips: [['replica', '마른 칸에서 맞추기'], ['replica', '놓아 주기 블록 먼저 모으기']] },
    139: { name: '아빠 목소리 놓아 주기', todo: ['① 에너지와 의료 블록을 모아요.', '② 물결이 조금 더 빨라요. 에너지로 놓아 주기 막대를 채워요.'], fail: '목소리에 잠겼어요', reason: '회색 물결이 다섯 줄까지 찼어요.', tips: [['replica', '마른 칸에서 맞추기'], ['replica', '놓아 주기 블록 먼저 모으기']] },
    140: { name: '방송 장비 살리기', todo: ['① 부품 블록을 모아요.', '② 부품 블록으로 놓아 주기 막대를 채우면 물결이 내려가요.'], fail: '목소리에 잠겼어요', reason: '회색 물결이 다섯 줄까지 찼어요.', tips: [['replica', '마른 칸에서 맞추기'], ['replica', '놓아 주기 블록 먼저 모으기']] },
    141: { name: '할아버지 방송 덮기', todo: ['① 부품과 자재 블록을 모아요.', '② 부품으로 놓아 주기 막대를 채워요.'], fail: '목소리에 잠겼어요', reason: '회색 물결이 다섯 줄까지 찼어요.', tips: [['replica', '마른 칸에서 맞추기'], ['replica', '놓아 주기 블록 먼저 모으기']] },
    142: { name: '봄이 지키기', todo: ['① 의료 블록을 모아요.', '② 의료 블록으로 놓아 주기 막대를 채우면 물결이 내려가요.'], fail: '목소리에 잠겼어요', reason: '회색 물결이 다섯 줄까지 찼어요.', tips: [['replica', '마른 칸에서 맞추기'], ['replica', '놓아 주기 블록 먼저 모으기']] },
    143: { name: '하람 목소리 듣기', todo: ['① 의료와 에너지 블록을 모아요.', '② 의료로 놓아 주기 막대를 채워요.'], fail: '목소리에 잠겼어요', reason: '회색 물결이 다섯 줄까지 찼어요.', tips: [['replica', '마른 칸에서 맞추기'], ['replica', '놓아 주기 블록 먼저 모으기']] },
    144: { name: '등불 켜기', todo: ['① 네 가지 블록을 모두 모아요. 한 가지를 다 모을 때마다 등의 유리 한 칸이 켜지고 물결이 {lanternDrop}줄 내려가요.', '② 물결이 {rise}차례마다 차요.'], fail: '목소리에 잠겼어요', reason: '회색 물결이 다섯 줄까지 찼어요.', tips: [['replica', '마른 칸에서 맞추기'], ['replica', '놓아 주기 블록 먼저 모으기']] },
    145: { name: '빛이 내려와요', todo: ['① 아무 블록이나 맞춰요. 곧 빛이 내려와 물결을 걷어 줘요. 위험은 없어요.'], fail: MOVE_FAIL, reason: MOVE_REASON, tips: MOVE_TIPS },
    // ---- 4부 3장 (146~148판, 모두 임시) ----
    146: { name: '둑 쌓기', todo: ['① 자재 블록을 모으면 물가에 둑이 쌓여요.', '② 공장 조각이 {push}차례마다 {n}칸씩 오른쪽 줄로 밀려와요. 옆에서 맞춰 부숴요.', '③ 둑이 {reduceAt}단 이상 쌓이면 조각이 하나씩만 와요.'], fail: MOVE_FAIL, reason: MOVE_REASON, tips: MOVE_TIPS },
    147: { name: '큰 조각 끌어내기', todo: ['① 부품 블록으로 너울이 큰 조각을 끌어내요. 자재 블록으로 다온이 길을 열어요.', '② 조각이 {push}차례마다 {n}칸씩 밀려와요. {slowAt}단 이상 끌어내면 덜 자주 와요.'], fail: MOVE_FAIL, reason: MOVE_REASON, tips: MOVE_TIPS },
    148: { name: '물가에서 쉬기', todo: ['① 아무 블록이나 천천히 맞춰요. 위험은 없어요.'], fail: MOVE_FAIL, reason: MOVE_REASON, tips: MOVE_TIPS },
    // ---- 5부 1장 (149~155판, 모두 임시) ----
    149: { name: '주춧돌 놓기', todo: ['① 자재 블록을 모으면 집 바닥이 깔려요. 위험은 없어요.'], fail: MOVE_FAIL, reason: MOVE_REASON, tips: MOVE_TIPS },
    150: { name: '벽 세우기', todo: ['① 자재와 부품 블록을 모으면 벽과 창이 생겨요. 위험은 없어요.'], fail: MOVE_FAIL, reason: MOVE_REASON, tips: MOVE_TIPS },
    151: { name: '끌려가는 자재', todo: ['① 자재 블록을 모아요.', '② 문어 다리가 {legEvery}차례마다 아래 줄부터 한 줄씩 덮어요. 다리 바로 위에서 맞추면 맞춘 수만큼 풀려요.'], fail: '문어 다리에 판이 잡혔어요', reason: '문어 다리 {legFail}개가 판을 덮었어요.', tips: [['octo', '다리 바로 위에서 맞추기'], ['octo', '자재 블록은 두 배로 풀려요']] },
    152: { name: '다리가 둘', todo: ['① 자재와 에너지 블록을 모아요.', '② 다리가 {legEvery}차례마다 와요. 자재 블록으로 풀면 두 배로 풀려요.'], fail: '문어 다리에 판이 잡혔어요', reason: '문어 다리 {legFail}개가 판을 덮었어요.', tips: [['octo', '다리 바로 위에서 맞추기'], ['octo', '자재 블록은 두 배로 풀려요']] },
    153: { name: '남은 다리 풀기', todo: ['① 자재 블록과 아무 블록을 모아요.', '② 새 다리는 오지 않아요. 남은 다리를 풀어요.'], fail: MOVE_FAIL, reason: MOVE_REASON, tips: MOVE_TIPS },
    154: { name: '지붕 올리기', todo: ['① 자재 블록으로 지붕을 올리고, 의료 블록으로 이웃을 피하게 해요.', '② 꿰맨 다리가 {legEvery}차례마다 와요. 다리 {legFail}개면 실패예요.'], fail: '문어 다리에 판이 잡혔어요', reason: '문어 다리 {legFail}개가 판을 덮었어요.', tips: [['octo', '다리 바로 위에서 맞추기'], ['octo', '자재 블록은 두 배로 풀려요']] },
    155: { name: '첫 불 켜기', todo: ['① 아무 블록이나 천천히 맞춰요. 위험은 없어요.'], fail: MOVE_FAIL, reason: MOVE_REASON, tips: MOVE_TIPS },
  };

  // 판별 등장 장치 목록 (첫 번째가 가장 중요한 장치)
  const STAGE_DEVICES = {
    // 수정 29: 프롤로그 · 2부 (코드 raid.ids / fire.ids / S.*에 맞춰 일치시킴)
    1: ['lock', 'arm'], 2: ['arm'], 3: ['tilt'], 4: ['life'], 5: ['drill'], 6: ['flash'],
    15: ['debris', 'aimbox'], 16: ['debris', 'aimbox'], 17: ['rescue', 'aimbox'],
    18: ['debris', 'aimbox', 'fire'], 19: ['debris', 'aimbox', 'fire'], 20: ['rescue', 'aimbox', 'fire'],
    21: ['debris', 'aimbox'], 22: ['rescue', 'aimbox'], 23: ['debris', 'aimbox', 'fire'], 24: ['rescue', 'aimbox', 'fire'],
    28: ['slide', 'debris', 'aimbox'], 29: ['ceiling', 'aimbox'], 30: ['ceiling', 'slide', 'rescue', 'aimbox'],
    33: ['beds'], 34: ['dark', 'aimbox', 'fire'], 35: ['oxygen', 'aimbox', 'fire'],
    38: ['debris', 'aimbox'], 39: ['signal', 'aimbox'], 40: ['ceiling', 'rescue', 'aimbox'],
    43: ['shutter', 'aimbox', 'fire'], 44: ['shutter', 'debris', 'aimbox', 'fire'], 45: ['shutter', 'aimbox', 'fire'],
    47: ['fire', 'aimbox'], 48: ['fire', 'aimbox'], 49: ['ceiling', 'debris', 'fire', 'aimbox'],
    51: ['noise'], 52: ['light', 'alert', 'aimbox'], 53: ['light', 'alert', 'aimbox'], 54: ['light', 'alert', 'aimbox'],
    55: ['light', 'alert', 'aimbox'], 56: ['light', 'alert', 'aimbox'], 57: ['light', 'alert', 'aimbox'],
    58: ['light', 'alert', 'aimbox'], 59: ['window', 'light', 'alert', 'aimbox'],
    61: ['water', 'rescue'], 62: ['water', 'bolt', 'rescue'], 63: ['water', 'oxygen', 'bolt'],
    65: ['wind'], 66: ['wind', 'flying'], 67: ['wind', 'flying', 'bolt'],
    70: ['water'], 71: ['water', 'bolt'], 72: ['current', 'water', 'bolt'],
    74: ['debris', 'water', 'current'], 75: ['rescue', 'water'], 76: ['current', 'water', 'flying', 'bolt'], 77: ['water', 'rescue', 'bolt'],
    79: ['rescue', 'aimbox'], 81: ['aimbox'], 82: ['light', 'alert', 'aimbox'], 83: ['guard', 'aimbox'], 84: ['guard', 'aimbox'],
    85: ['rescue', 'aimbox'], 86: ['door'], 87: ['roof87', 'slide', 'rescue', 'aimbox'], 88: ['beds'],
    // 3부 (수정 27 그대로 유지)
    92: ['aim'],
    93: ['rescue', 'aim'],
    94: ['barrier', 'aim'],
    95: ['rescue', 'aim'],
    96: ['lamp', 'aim'],
    97: ['rescue', 'aim'],
    98: ['wall', 'aim', 'barrier'],
    99: ['wall', 'aim', 'barrier'],
    100: ['shield', 'aim'],
    104: ['lure', 'truelight'],
    105: ['lure', 'truelight', 'rescue'],
    106: ['lure', 'truelight', 'rescue'],
    107: ['rain'],
    109: ['egg'],
    110: ['egg', 'rescue'],
    111: ['egg'],
    112: ['static'],
    113: ['static'],
    118: ['contrail'],
    119: ['contrail'],
    120: ['cable', 'contrail'],
    121: ['cable', 'contrail'],
    122: ['cable', 'contrail'],
    // 3부 5장
    126: ['typhoon', 'doorhold'],
    127: ['typhoon', 'doorhold'],
    128: ['typhoon', 'doorhold', 'rescue'],
    129: ['static'],
    130: ['match'],
    131: ['match'],
    132: ['match'],
    // 4부 1장
    133: ['match'],
    134: ['match'],
    135: ['match'],
    136: ['match'],
    137: ['match'],
    // 4부 2·3장
    138: ['replica'], 139: ['replica'], 140: ['replica'], 141: ['replica'],
    142: ['replica'], 143: ['replica'], 144: ['replica'], 145: ['match'],
    146: ['wreck'], 147: ['wreck'], 148: ['match'],
    // 5부 1장
    149: ['match'], 150: ['match'], 151: ['octo'], 152: ['octo'],
    153: ['octo'], 154: ['octo'], 155: ['match'],
  };

  // 장치가 처음 등장하는 판 (자동 카드 대상)
  const FIRST_DEVICES = {
    // 수정 29: 프롤로그 · 2부
    1: ['lock'], 2: ['arm'], 3: ['tilt'], 4: ['life'], 5: ['drill'], 6: ['flash'],
    15: ['debris', 'aimbox'], 17: ['rescue'], 18: ['fire'],
    28: ['slide'], 29: ['ceiling'], 33: ['beds'], 34: ['dark'], 35: ['oxygen'], 39: ['signal'], 43: ['shutter'],
    51: ['noise'], 52: ['light', 'alert'], 59: ['window'],
    61: ['water'], 62: ['bolt'], 65: ['wind'], 66: ['flying'], 72: ['current'],
    83: ['guard'], 86: ['door'], 87: ['roof87'],
    // 3부 (수정 27 그대로 유지)
    92: ['aim'],
    93: ['rescue'],
    94: ['barrier'],
    96: ['lamp'],
    98: ['wall'],
    100: ['shield'],
    104: ['lure', 'truelight'],
    107: ['rain'],
    109: ['egg'],
    112: ['static'],
    118: ['contrail'],
    120: ['cable'],
    // 3부 5장
    126: ['typhoon', 'doorhold'],
    // 4부 2·3장
    138: ['replica'],
    146: ['wreck'],
    // 5부 1장
    151: ['octo'],
  };

  T.stageDevices = (id) => (STAGE_DEVICES[id] ? STAGE_DEVICES[id].slice() : ['match']);
  T.firstSeenDevices = (id) => (FIRST_DEVICES[id] ? FIRST_DEVICES[id].slice() : []);
})();
