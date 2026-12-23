// 수정 45. 9:16보다 길거나 넓은 화면의 빈 띠를 지금 화면의 가장자리 색으로 흐리게 채움.
// 게임 화면을 아주 작은 그림(24칸)으로 옮겨 그린 뒤 CSS로 크게 늘리므로 저절로 흐려진다 (ctx.filter는 아이폰에서 안 되는 판이 있어 쓰지 않음).
(function () {
  const HG = (window.HG = window.HG || {});
  const N = 24, EVERY = 0.25, box = {}, cx = {};
  let clock = 0, on = {}, dim = false, fresh = true;
  for (const k of ['a', 'b']) {
    const cv = box[k] = document.createElement('canvas'); cv.width = cv.height = N;
    Object.assign(cv.style, { position: 'fixed', display: 'none', pointerEvents: 'none' }); cv.setAttribute('aria-hidden', 'true');
    document.body.insertBefore(cv, document.body.firstChild); cx[k] = cv.getContext('2d');
  }
  HG.backdrop = {
    // 화면 크기가 바뀔 때: 띠 두 개의 자리 (세로로 길면 위·아래, 넓으면 왼쪽·오른쪽)
    place(vw, vh, x, y, w, h) {
      const tall = y >= 1, wide = !tall && x >= 1; on = { tall, wide };
      const set = (k, l, t, ww, hh) => Object.assign(box[k].style, { display: tall || wide ? 'block' : 'none', left: l + 'px', top: t + 'px', width: ww + 'px', height: hh + 'px' });
      if (tall) { set('a', 0, 0, vw, y + 1); set('b', 0, y + h - 1, vw, vh - y - h + 1); } else { set('a', 0, 0, x + 1, vh); set('b', x + w - 1, 0, vw - x - w + 1, vh); }
      clock = 0;
    },
    cut() { clock = 0; fresh = true; }, // 화면이 바뀜: 앞 화면 색을 남기지 않음
    // 매 프레임 그린 뒤. band = { top: [y0, y1], bottom: 색 } (놀이 화면)
    tick(dt, game, band) {
      if (!on.tall && !on.wide) return;
      clock -= dt; if (clock > 0) return; clock = EVERY;
      const W = game.width, H = game.height, q = H / 640, B = HG.ui.T.color; dim = !!document.querySelector('#ui .hgDim'); band = band || {};
      const put = (k, sx, sy, sw, sh) => { const c = cx[k]; c.imageSmoothingQuality = 'high'; c.globalAlpha = fresh ? 1 : 0.7; c.drawImage(game, sx, sy, sw, sh, 0, 0, N, N); c.globalAlpha = dim ? 0.6 : 0.12; c.fillStyle = B.dim; c.fillRect(0, 0, N, N); };
      if (on.tall) {
        const [y0, y1] = band.top || [0, 8]; put('a', 0, y0 * q, W, (y1 - y0) * q);
        if (band.bottom) { cx.b.globalAlpha = 1; cx.b.fillStyle = band.bottom; cx.b.fillRect(0, 0, N, N); if (dim) { cx.b.globalAlpha = 0.6; cx.b.fillStyle = B.dim; cx.b.fillRect(0, 0, N, N); } } else put('b', 0, 632 * q, W, 8 * q);
        box.b.style.borderTop = band.bottom ? '2px solid ' + (dim ? B.brassDark : B.brass) : 'none';
      } else { put('a', 0, 0, W * 0.16, H); put('b', W * 0.84, 0, W * 0.16, H); box.b.style.borderTop = 'none'; }
      fresh = false;
    },
  };
})();
