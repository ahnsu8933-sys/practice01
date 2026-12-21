// 스테이지 규칙 부품: 시간 제한, 잠금 목표, 주기적 잔해. 값은 모두 stages.js에서 온다.
(function () {
  const HG = (window.HG = window.HG || {});
  const { pick } = HG.util;

  class Rules {
    constructor(stage, board, ev) {
      this.st = stage; this.bd = board; this.ev = ev || (() => {});
      this.time = stage.timeLimit || 0;  // 남은 시간 (제한 시간이 없는 스테이지는 0)
      this.elapsed = 0;          // 흐른 시간
      this.judge = null;         // 스테이지 2~6: () => 'win' | 'fail' | null (모드가 정함)
      this.running = false;
      this.ending = null;       // 'win' | 'fail' — 판이 멈추길 기다리는 중
      this.debrisClock = 0;
      this.pending = null;      // 예고 중인 잔해 칸
    }
    start() { this.running = true; this.bd.enabled = true; }

    // 시간·잔해 (판 시간 — 일시정지·대화 중에는 부르지 않는다)
    update(dt) {
      if (this.ending) {
        if (!this.bd.busy) { const e = this.ending; this.ending = 'done'; if (e !== 'done') this.ev(e); }
        return;
      }
      if (!this.running) return;
      this.elapsed += dt;
      if (this.judge) {
        if (this.st.timeLimit) this.time = Math.max(0, this.time - dt);
        const j = this.judge();
        if (j) this.finish(j);
        return;
      }
      this.time = Math.max(0, this.time - dt);
      if (this.st.debris) this.updateDebris(dt);
      if (this.bd.locksLeft() === 0) return this.finish('win');
      if (this.time <= 0) return this.finish(this.bd.locksLeft() === 0 ? 'win' : 'fail');
    }

    finish(kind) {
      this.running = false;
      this.bd.enabled = false;
      this.bd.setSel(null); this.bd.clearHint();
      this.bd.warn = [];
      this.ending = kind;
      this.ev(kind === 'win' ? 'allUnlocked' : 'timeUp');
    }

    pickDebrisCell() {
      const d = this.st.debris, list = [];
      for (const r of d.rows) {
        const k = this.bd.cell(r, d.col);
        if (k && k.b && !k.b.sp && !k.lock && !k.debris) list.push([r, d.col]);
      }
      return list.length ? pick(list) : null;
    }

    // 수정 지시서 7: 지나간 시간 비율만큼 잔해 간격이 interval → interval × rampTo/25 로 줄어듦
    debrisGap() {
      const d = this.st.debris, T = this.st.timeLimit;
      if (!d.rampTo || !T) return d.interval;
      const k = Math.min(1, Math.max(0, 1 - this.time / T));
      return d.interval * (1 - k * (1 - d.rampTo / 25));
    }
    updateDebris(dt) {
      const d = Object.assign({}, this.st.debris, { interval: this.debrisGap() }), bd = this.bd;
      this.debrisClock += dt;
      if (!this.pending && this.debrisClock >= d.interval - d.warn) {
        const rc = this.pickDebrisCell();
        if (rc) {
          this.pending = { r: rc[0], c: rc[1], left: d.warn };
          bd.warn.push(this.pending);
          this.ev('debrisWarn', this.pending);
        } else this.debrisClock -= d.interval; // 들어갈 칸이 없으면 이번은 건너뜀
      }
      if (this.pending) {
        this.pending.left = Math.max(0, this.pending.left - dt);
        if (this.pending.left <= 0 && !bd.busy) {
          let { r, c } = this.pending;
          const k = bd.cell(r, c);
          if (!(k.b && !k.b.sp && !k.lock && !k.debris)) { const rc = this.pickDebrisCell(); if (rc) [r, c] = rc; else r = -1; }
          bd.warn = bd.warn.filter((w) => w !== this.pending);
          this.pending = null;
          this.debrisClock -= d.interval;
          if (r >= 0) {
            bd.busy = true; bd.setSel(null); bd.clearHint();
            this.ev('debrisIn', { r, c });
            bd.spawnDebris(r, c, d.level).then(async () => { await bd.afterMove(); bd.busy = false; });
          }
        }
      }
    }
  }

  HG.Rules = Rules;
})();
