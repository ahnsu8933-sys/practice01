// 수정 53. 휴대폰의 뒤로 가기 (PC에서는 Esc)
// 1) 창이 떠 있으면 맨 위 창의 back(). back을 정하지 않은 창은 단추가 하나일 때만 그 단추를 누른 것으로 봄 (HG.ui.topWin)
// 2) 창이 없으면 지금 화면의 onBack(). 없으면 아무 일도 하지 않음 (이야기 장면·불러오기)
// 3) 첫 화면이면 한 번 알려 주고, 이어서 누르면 게임을 나감
(function () {
  const HG = (window.HG = window.HG || {});
  const MAX = 3;           // 미리 쌓아 두는 기록 수. 브라우저는 손으로 누른 뒤에 쌓은 기록만 인정하므로 누를 때마다 하나씩 채움
  let at = 0, quiet = false;
  try { at = (history.state && history.state.hg) || 0; } catch (e) { /* 무시 */ }

  function toast() {
    const ui = HG.ui, w = 270, h = 40, L = ui.layer(90), K = ui.T.color;
    L.style.pointerEvents = 'none';
    ui.partCanvas(L, 180 - w / 2, 396, w, h, 4).paint((c) => {
      ui.draw.rr(c, 0, 0, w, h, h / 2); c.fillStyle = 'rgba(14,20,44,0.95)'; c.fill(); c.lineWidth = 1.8; c.strokeStyle = K.brassLight; c.stroke();
      ui.draw.text(c, HG.text.backExit, w / 2, h / 2 + 0.5, [14.5, 800], K.cream, 'center');
    });
    setTimeout(() => L.remove(), 2500);
  }
  // 반환: 'exit' = 이제 나가도 됨
  function act() {
    const W = HG.ui.topWin(), s = HG.screen;
    if (W) { if (W.back) W.back(); return; }
    if (s instanceof HG.TitleScreen) { toast(); return 'exit'; }
    if (s && s.onBack) s.onBack();
  }
  HG.back = act;

  const fill = () => { if (at < MAX) try { history.pushState({ hg: at + 1 }, ''); at++; } catch (e) { /* 막힌 곳에서는 예전처럼 */ } };
  window.addEventListener('pointerup', fill, { capture: true });
  window.addEventListener('popstate', (e) => {
    const n = (e.state && e.state.hg) || 0, back = n < at; at = n;
    if (quiet) { quiet = false; return; }
    if (!back) return;
    if (act() === 'exit') { if (n > 0) { quiet = true; history.go(-n); } } // 남은 기록을 비워 두면 다음 뒤로 가기는 브라우저가 나감
    else history.forward();                                              // 쓴 기록을 되돌려 놓음
  });
  window.addEventListener('keydown', (e) => { if (e.key === 'Escape' && !e.repeat) act(); });
})();
