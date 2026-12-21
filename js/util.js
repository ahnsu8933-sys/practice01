// 공용 도구: 움직임(트윈), 기다리기, 무작위, 저장
(function () {
  const HG = (window.HG = window.HG || {});

  const ease = {
    linear: (t) => t,
    outQuad: (t) => 1 - (1 - t) * (1 - t),
    inQuad: (t) => t * t,
    inOutQuad: (t) => (t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2),
    outBack: (t) => { const c = 1.70158; return 1 + (c + 1) * Math.pow(t - 1, 3) + c * Math.pow(t - 1, 2); },
    outCubic: (t) => 1 - Math.pow(1 - t, 3),
    inCubic: (t) => t * t * t,                                              // 2부 (무인기 물러남)
    inOutCubic: (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2), // 2부 (뉴스 다온 칸 커짐)
  };

  // 시간을 따로 흘려보내는 트윈 묶음. 일시정지하면 update를 부르지 않으면 된다.
  class Tweener {
    constructor() { this.list = []; this.time = 0; }
    to(obj, props, dur, opt) {
      opt = opt || {};
      return new Promise((resolve) => {
        const from = {};
        for (const k in props) from[k] = obj[k];
        this.list.push({ obj, props, from, dur: Math.max(dur, 0.0001), t: -(opt.delay || 0), ease: ease[opt.ease || 'outQuad'], resolve, started: false });
      });
    }
    wait(sec) {
      return new Promise((resolve) => this.list.push({ dur: Math.max(sec, 0.0001), t: 0, resolve, wait: true }));
    }
    update(dt) {
      this.time += dt;
      const keep = [];
      for (const a of this.list) {
        a.t += dt;
        if (a.t < 0) { keep.push(a); continue; }
        if (!a.wait) {
          if (!a.started) { a.started = true; for (const k in a.props) a.from[k] = a.obj[k]; }
          const p = Math.min(1, a.t / a.dur), e = a.ease(p);
          for (const k in a.props) a.obj[k] = a.from[k] + (a.props[k] - a.from[k]) * e;
        }
        if (a.t >= a.dur) a.resolve(); else keep.push(a);
      }
      this.list = keep; // resolve 뒤의 then은 나중(마이크로태스크)에 돌므로 여기서 새 항목이 끼어들지 않는다
    }
    clear() { this.list = []; }
  }
  const rand = (n) => Math.floor(Math.random() * n);
  const pick = (arr) => arr[rand(arr.length)];
  function shuffle(arr) { for (let i = arr.length - 1; i > 0; i--) { const j = rand(i + 1); [arr[i], arr[j]] = [arr[j], arr[i]]; } return arr; }

  // 저장: 깬 스테이지만. 저장이 안 되는 환경에서도 게임은 돈다.
  const KEY = 'hg_v2_cleared';
  const save = {
    cleared() { try { return JSON.parse(localStorage.getItem(KEY) || '[]'); } catch (e) { return []; } },
    markCleared(id) {
      const list = save.cleared();
      if (list.indexOf(id) < 0) list.push(id);
      try { localStorage.setItem(KEY, JSON.stringify(list)); } catch (e) { /* 저장 불가 환경 */ }
    },
  };

  // 기계팔이 쉬지 않고 앞뒤로 찌르는 모양 (2026-12-07 사용자 요청: 계속 비상인 것을 그림으로)
  // 0 = 제자리, 1 = 가장 앞. 한 주기 = 빠르게 찌름 → 잠깐 멈춤 → 천천히 물러남 → 쉼
  function jab(t, J, phase) {
    const p = (((t / J.period + (phase || 0)) % 1) + 1) % 1;
    if (p < J.lunge) return ease.outCubic(p / J.lunge);
    if (p < J.lunge + J.hold) return 1;
    if (p < J.lunge + J.hold + J.back) return 1 - ease.inOutQuad((p - J.lunge - J.hold) / J.back);
    return 0;
  }
  HG.util = { ease, Tweener, rand, pick, shuffle, jab };
  HG.save = save;
  HG.dev = /[?&]dev\b/.test(location.search);
})();
