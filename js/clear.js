// 수정 54. 판을 깬 뒤의 창 두 가지: 성공 창 (주인공 얼굴 + 숫자)과 장 끝 창
(function () {
  const HG = (window.HG = window.HG || {});
  const FACE = 108, POP = 0.35, POP_AT = 0.12, COUNT_AT = 0.35, COUNT_T = 0.6; // 얼굴 지름, 얼굴이 튀어나오는 시간, 숫자가 올라가는 시간
  // 프롤로그 주인공은 who가 없어서 그림 이름으로 정함 (3·6판은 성공 창이 없음)
  const OLD_FACE = { 1: 'garam_face_grin', 2: 'garam_face_grin', 4: 'nuri_face_relieved', 5: 'han_face_bittersweet' };

  function drawFace(c, id) {
    const st = HG.stages[id] || {};
    if (OLD_FACE[id]) HG.p2.drawFace(c, null, OLD_FACE[id], FACE / 2, FACE / 2, FACE, false);
    else HG.p2.drawFace(c, st.who || 'daon', 1, FACE / 2, FACE / 2, FACE, false);
  }
  // 보여 줄 숫자: [이름, 값]. 이동 수가 없는 프롤로그는 연속만, 버티는 판(98·99)은 남은 이동이 늘 0이라 버틴 이동
  function numbers(play) {
    const X = HG.text.clearWin, m = play.mode, S = m && m.S, out = [];
    if (m && m.movesLeft && S && S.moves) out.push(S.survive ? [X.held, S.moves] : [X.left, m.movesLeft()]);
    out.push([X.chain, Math.max(1, (play.tools ? play.tools.chainBest : play.chainBest) || 0)]);
    return out;
  }

  // 성공 창. o = { id, play, next(), list() }. 반환한 층의 step(dt)를 화면이 부름
  function result(o) {
    const ui = HG.ui, d = ui.draw, K = ui.T.color, y = 222;
    const L = ui.win(40, {
      x: 40, y, w: 280, h: 290, back: o.list,
      buttons: [
        { label: HG.text.nextStage, fn: o.next, kind: 'primary', y: y + 140 },
        { label: HG.text.pause.list, fn: o.list, kind: 'secondary', y: y + 212 },
      ],
    });
    const face = ui.partCanvas(L.box, 180 - FACE / 2, y - 32 - FACE / 2, FACE, FACE, 6);
    face.paint((c) => drawFace(c, o.id)); face.style.transform = 'scale(0)';
    ui.partCanvas(L.box, 70, y + 18, 220, 26, 6).paint((c) => d.ribbon(c, 110, 0, 24, HG.text.clearRibbon(o.id), { font: 'label' }));
    const list = numbers(o.play), n = list.length, W = n === 1 ? 160 : 118, gap = 8, x0 = 180 - (W * n + gap * (n - 1)) / 2;
    const cells = list.map(([label, value], i) => {
      const cv = ui.partCanvas(L.box, x0 + i * (W + gap), y + 56, W, 68, 3);
      const paint = (v) => cv.paint((c) => {
        d.rr(c, 0, 0, W, 68, 10); c.fillStyle = 'rgba(10,14,32,.6)'; c.fill(); c.lineWidth = 1.5; c.strokeStyle = K.brassDark; c.stroke();
        d.text(c, String(v), W / 2, 27, [30, 900], '#ffe69a', 'center'); d.text(c, label, W / 2, 53, [13, 700], K.cream, 'center');
      });
      cv.setAttribute('aria-label', label + ' ' + value); paint(0);
      return { value, shown: 0, paint };
    });
    let t = 0;
    L.step = (dt) => {
      if (t > 2) return; t += dt;
      const p = Math.max(0, Math.min(1, (t - POP_AT) / POP)), s = p - 1;
      face.style.transform = 'scale(' + (1 + 2.7 * s * s * s + 1.7 * s * s).toFixed(3) + ')'; // 조금 커졌다가 제 크기로
      const k = Math.max(0, Math.min(1, (t - COUNT_AT) / COUNT_T)); let up = false;
      for (const q of cells) { const v = Math.round(q.value * k); if (v !== q.shown) { q.shown = v; q.paint(v); up = true; } }
      if (up) HG.sfx.play('tap');
    };
    return L;
  }

  // 장 끝 창. o = { name('2부 2장'), title, image(), focus(그림에서 보일 높이 0~1), next | null, nextLabel, list() }
  function chapterEnd(o) {
    const ui = HG.ui, d = ui.draw, K = ui.T.color, X = HG.text.clearWin, y = 150, solo = !o.next;
    const buttons = [{ label: HG.text.pause.list, fn: o.list, kind: solo ? 'primary' : 'secondary', y: y + (solo ? 204 : 274) }];
    if (!solo) buttons.unshift({ label: o.nextLabel, fn: o.next, kind: 'primary', y: y + 204 });
    const L = ui.win(40, { x: 36, y, w: 288, h: solo ? 282 : 352, ribbon: X.chapterDone(o.name), back: o.list, buttons });
    const pic = ui.partCanvas(L.box, 56, y + 28, 248, 122, 4);
    const paint = () => pic.paint((c) => {
      const im = o.image();
      c.save(); d.rr(c, 0, 0, 248, 122, 8); c.clip(); c.fillStyle = '#0b0d1c'; c.fillRect(0, 0, 248, 122);
      if (im) { const h = im.height * 248 / im.width; c.drawImage(im, 0, -(h - 122) * o.focus, 248, h); }
      c.restore();
      d.rr(c, 0, 0, 248, 122, 8); c.lineWidth = 5; c.strokeStyle = K.line; c.stroke(); c.lineWidth = 2.5; c.strokeStyle = K.brass; c.stroke();
    });
    ui.partCanvas(L.box, 56, y + 158, 248, 34, 0).paint((c) => d.text(c, o.title, 124, 17, [20, 900], K.cream, 'center', 244));
    let had = !!o.image(); paint();
    L.step = () => { if (!had && o.image()) { had = true; paint(); } }; // 그림이 늦게 오면 그때 채움
    return L;
  }
  HG.clearUI = { result, chapterEnd };
})();
