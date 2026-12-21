// 스테이지 2~6 시작·성공 컷신: 스테이지 1과 같은 방식 (플레이 화면을 뒤에 그리고, 큰 상반신 대화).
// 연출(cue)은 그 스테이지의 모드가 한다: mode.cue(이름, 감독) / mode.introSetup / introFinish / clearSetup / cueSkip
(function () {
  const HG = (window.HG = window.HG || {});
  const { Tweener } = HG.util;

  class ModeDirector {
    constructor(play, kind) {
      this.play = play; this.mode = play.mode; this.kind = kind;
      this.vn = true;
      this.skipTop = 44;      // 건너뛰기 버튼: 상단 정보 띠 아래
      this.tw = new Tweener();
      this.resetPortraits();
      if (kind === 'start' && this.mode.introSetup) this.mode.introSetup(this);
      if (kind === 'clear' && this.mode.clearSetup) this.mode.clearSetup(this);
    }
    onLine(line) { if (this.mode.onCutLine) this.mode.onCutLine(line, this.kind); return this.portraitLine(line); } // 줄마다 장면 인물 바꾸기 (수정 지시서 8)
    tap() { if (this.mode.cueTap) this.mode.cueTap(this.kind); } // 연출 중 누름 (스테이지 5 작별 컷 건너뛰기)
    update(dt) { this.tw.update(dt); this.updatePortraits(dt); this.play.idle(dt); }
    draw(ctx) {
      this.play.drawWorld(ctx);
      this.drawPortraits(ctx);
      if (this.mode.drawCutTop) this.mode.drawCutTop(ctx, this);
    }
    // 연출: 상반신을 내보내고 모드가 움직임을 보여 준다
    async cue(name) {
      this.slideOutAll();
      await this.mode.cue(name, this);
    }
    skip() { if (this.mode.cueSkip) this.mode.cueSkip(this.kind, this); }
    finish() { if (this.mode.introFinish) this.mode.introFinish(this); }
  }
  Object.assign(ModeDirector.prototype, HG.vnPortraits);

  HG.directors = Object.assign(HG.directors || {}, { ModeDirector });
})();
