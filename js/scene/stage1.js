// 스테이지 1 시작·성공 컷신 (수정 지시서 2): 대사와 순서는 그대로, 배경과 움직임만 옆 단면에 맞춘다.
// 플레이 화면(PlayScreen)을 그대로 뒤에 그리고, 대사는 수정 지시서 1의 큰 상반신 방식으로 보여 준다.
// 실패 장면은 플레이 화면 안에서 바로 이어진다 (SideScene.failSequence).
(function () {
  const HG = (window.HG = window.HG || {});
  const { Tweener } = HG.util;

  class Stage1Director {
    constructor(play) {
      this.play = play; this.sc = play.scene;
      this.vn = true;
      this.skipTop = 44;      // 건너뛰기 버튼: 상단 정보 띠(0~36) 아래
      this.tw = new Tweener();
      this.resetPortraits();
    }
    onLine(line) { return this.portraitLine(line); }
    update(dt) { this.tw.update(dt); this.updatePortraits(dt); this.play.idle(dt); }
    draw(ctx) { this.play.drawWorld(ctx); this.drawPortraits(ctx); }
  }
  Object.assign(Stage1Director.prototype, HG.vnPortraits);

  // ---------- 시작 ----------
  // bg_s1_side_0, 승객 passengers_calm_chat, 하람은 문 앞. 퍼즐판은 아직 어둡게(불투명도 40%).
  class Stage1StartDirector extends Stage1Director {
    constructor(play) {
      super(play);
      const sc = this.sc;
      sc.armIn.v = 0;                                  // 팔은 아직 안 보임
      sc.crowdForce = 'passengers_calm_chat';
      sc.haramForce = { img: 'haram_idle', flip: false };
      sc.boardDim.a = 0.6;
    }
    async cue(name) {
      const sc = this.sc;
      if (name === 'wall_breach') {
        // 【로봇 팔이 객실 한쪽 벽을 뜯고 들어온다.】 → 벽 밖에 팔 머리가 처음 나타나 첫 두드리기(2배 세게).
        this.slideOutAll();
        await this.tw.wait(0.8);                       // 평온한 객실을 잠깐 보여 준 뒤
        await sc.tw.to(sc.armIn, { v: 1 }, 0.35, { ease: 'outCubic' });
        sc.crowdForce = null;                          // 소리에 돌아봄 (passengers_calm_window_full, 수정 지시서 3)
        sc.knock(2);                                   // 첫 타격 → 빨간 경보 시작
        sc.haramForce = null;                          // 문 쪽을 보고 안내
        await this.tw.wait(0.7);
      }
    }
    skip() { this.sc.armIn.v = 1; }
    // 끝: 승객·하람은 남은 시간표대로 (수정 지시서 3 — 90~85초는 돌아본 그림). 빨간 경보는 첫 타격부터 켜져 있음.
    // 퍼즐판 밝히기와 시간 시작은 PlayScreen이 한다
    finish() { const sc = this.sc; sc.armIn.v = 1; sc.crowdForce = null; sc.haramForce = null; sc.alarmOn = true; }
  }

  // ---------- 성공 ----------
  // 시간과 팔이 멈춘다. 문 위 램프 8개가 모두 초록으로 한 번 깜빡임.
  class Stage1ClearDirector extends Stage1Director {
    constructor(play) {
      super(play);
      this.sc.freeze();
      this.sc.allLampsFlash();
    }
    async cue(name) {
      const sc = this.sc, tw = sc.tw, K = HG.scene.SIDE.garam;
      if (name === 'door_burst') {
        // 【로봇 팔이 승객에게 닿기 직전, 문이 바깥에서 부서진다.】
        // 왼쪽 문이 한 번 크게 흔들리고(8px) 하얀 빛 0.15초 → 가람이 걸어 들어와(x 20→60, 0.6초) 경례
        this.slideOutAll();
        HG.sfx.play('boom');
        sc.flashWhite.a = 1; tw.to(sc.flashWhite, { a: 0 }, 0.15);
        for (const v of [8, -8, 5, -3, 0]) await tw.to(sc.doorDX, { v }, 0.06);
        this.garam = { img: 'garam_walk_1', frames: ['garam_walk_1', 'garam_walk_2'], frameT: K.frame, x: K.from, h: K.h, a: 1 };
        sc.extras.push(this.garam);
        await tw.to(this.garam, { x: K.to }, K.walk, { ease: 'linear' });
        this.salute();
        await this.tw.wait(0.5);
      }
    }
    salute() {
      const K = HG.scene.SIDE.garam;
      if (!this.garam) { this.garam = { x: K.to, h: K.h, a: 1 }; this.sc.extras.push(this.garam); }
      Object.assign(this.garam, { frames: null, img: 'garam_salute', x: K.to });
    }
    skip() { this.sc.doorDX.v = 0; this.sc.flashWhite.a = 0; this.salute(); }
  }

  HG.directors = Object.assign(HG.directors || {}, { Stage1StartDirector, Stage1ClearDirector });
})();
