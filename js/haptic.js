// 진동 (수정 지시서 4): HG.haptic.play(이름) 하나로 모은다. 길이는 HG.tuning.haptic.
// 진동을 지원하지 않는 기기(아이폰 사파리, 컴퓨터)에서는 아무 일도 하지 않는다. 화면을 한 번 누른 뒤에만 울린다(브라우저 규칙).
(function () {
  const HG = (window.HG = window.HG || {});
  const supported = typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function';
  let on = true;            // 처음에는 켜짐. 저장하지 않음
  const last = {};          // 이름 → 마지막으로 울린 시각
  const log = [];           // 점검용 기록 (?dev)

  HG.haptic = {
    supported,
    get on() { return on; },
    toggle() { on = !on; return on; },
    log,
    play(name) {
      const T = HG.tuning.haptic, pat = T && T[name];
      if (!pat) return;
      const now = performance.now() / 1000;
      if (last[name] != null && now - last[name] < T.gap) return; // 연쇄 때 지나치게 떨지 않게
      last[name] = now;
      if (HG.dev) { log.push({ name, pat, t: +now.toFixed(2) }); if (log.length > 300) log.shift(); }
      if (!supported || !on) return;
      const ua = navigator.userActivation;
      if (ua && !ua.hasBeenActive) return;
      try { navigator.vibrate(pat.length === 1 ? pat[0] : pat); } catch (e) { /* 무시 */ }
    },
  };
})();
