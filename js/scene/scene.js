// 장면 그리기 도우미 (배경 꽉 채우기, 발 위치로 인물 그리기, 어둡게 만든 사본). 스테이지 1 장면은 js/scene/side.js
(function () {
  const HG = (window.HG = window.HG || {});

  // 배경을 화면 전체에 비율 지켜 꽉 채우고 넘치는 부분은 가운데 기준으로 잘라 낸다
  // ---------- 줄여 둔 그림 (수정 지시서 6 성능) ----------
  // 큰 원본 그림(배경·인물·블록)을 매 프레임 크게 줄여 그리면 느리다. 화면에 그려질 크기로 한 번 줄여 둔 사본을 쓴다.
  // 크기는 24점 단위로 묶고, 그림 하나에 사본은 최대 3개. 화면 밀도가 바뀌면 다시 만든다.
  const SMALL = { map: new WeakMap(), pr: 0, step: 24, per: 3 };
  function small(im, w) {
    if (!im || !im.width || !(w > 0)) return im;
    const pr = HG.ui.pxRatio || 1;
    if (SMALL.pr !== pr) { SMALL.map = new WeakMap(); SMALL.pr = pr; }
    const tw = Math.ceil(w * pr / SMALL.step) * SMALL.step;
    if (im.width <= tw * 1.25) return im; // 원본이 충분히 작으면 그대로
    let m = SMALL.map.get(im); if (!m) SMALL.map.set(im, (m = new Map()));
    let cv = m.get(tw);
    if (cv) return cv;
    // 반씩 줄여 가며 만들기 (곱게)
    let src = im, sw = im.width, sh = im.height;
    const th = Math.max(1, Math.round(tw * im.height / im.width));
    while (sw / 2 >= tw) {
      const t = document.createElement('canvas'); t.width = Math.round(sw / 2); t.height = Math.round(sh / 2);
      const c = t.getContext('2d'); c.imageSmoothingQuality = 'high'; c.drawImage(src, 0, 0, t.width, t.height);
      src = t; sw = t.width; sh = t.height;
    }
    cv = document.createElement('canvas'); cv.width = tw; cv.height = th;
    const c = cv.getContext('2d'); c.imageSmoothingQuality = 'high'; c.drawImage(src, 0, 0, tw, th);
    m.set(tw, cv);
    if (m.size > SMALL.per) m.delete(m.keys().next().value);
    return cv;
  }

  // 화면(360×640)을 빈틈없이 덮되, 그림의 fx(0~1) 지점을 화면 가운데에 두고 자른다 (가로 그림용, 수정 지시서 11).
  // 비율로 적으므로 한 파일로 묶을 때 그림이 줄어도 같은 곳이 보인다
  function drawCoverAt(ctx, im, fx, alpha) {
    if (!im) return;
    const W = 360, H = 640, k = Math.max(W / im.width, H / im.height);
    const w = im.width * k, h = im.height * k, x = Math.min(0, Math.max(W - w, W / 2 - fx * w));
    ctx.save(); if (alpha != null) ctx.globalAlpha = alpha;
    ctx.drawImage(small(im, w), x, (H - h) / 2, w, h);
    ctx.restore();
  }
  function drawCover(ctx, im, alpha) {
    if (!im) return;
    const W = 360, H = 640, k = Math.max(W / im.width, H / im.height);
    const w = im.width * k, h = im.height * k;
    ctx.save(); if (alpha != null) ctx.globalAlpha = alpha;
    ctx.drawImage(small(im, w), (W - w) / 2, (H - h) / 2, w, h);
    ctx.restore();
  }
  // 발 위치(fx: 가운데 x, fy: 발 y)와 키(h)로 인물 그리기. flip = 왼쪽 보기
  function drawFigure(ctx, im, fx, fy, h, flip, alpha) {
    if (!im) return;
    const w = h * im.width / im.height;
    ctx.save(); if (alpha != null) ctx.globalAlpha = alpha;
    ctx.translate(fx, fy); if (flip) ctx.scale(-1, 1);
    ctx.drawImage(small(im, w), -w / 2, -h, w, h);
    ctx.restore();
  }
  // 어둡게 만든 그림 사본 (한 번만 만든다)
  const darkCache = {};
  function darkened(name, amount) {
    const key = name + amount;
    if (darkCache[key]) return darkCache[key];
    const im = HG.img(name); if (!im) return null;
    const cv = document.createElement('canvas'); cv.width = im.width; cv.height = im.height;
    const c = cv.getContext('2d'); c.drawImage(im, 0, 0);
    c.globalCompositeOperation = 'source-atop'; c.fillStyle = 'rgba(10,12,30,' + amount + ')'; c.fillRect(0, 0, cv.width, cv.height);
    return (darkCache[key] = cv);
  }

  // 그림 둘레의 투명 여백 (비율). 여백이 큰 그림만 적는다 — 키·발·오른쪽 끝을 '보이는 몸'에 맞추려고
  const TRIM = {
    passengers_calm_window_full: { l: 0.071, r: 0.083, t: 0.024, b: 0.041 },
  };
  // 그림 이름으로 인물 그리기: x = 보이는 몸의 가운데, footY = 발끝, h = 보이는 몸의 키. sy = 세로 눌림(1 = 그대로)
  function figSize(name, h) {
    const im = HG.img(name); if (!im) return null;
    const T = TRIM[name] || { l: 0, r: 0, t: 0, b: 0 };
    const H = h / (1 - T.t - T.b), W = H * im.width / im.height;
    return { im, T, H, W, visW: W * (1 - T.l - T.r) };
  }
  function drawFig(ctx, name, x, footY, h, flip, alpha, sy) {
    const f = figSize(name, h); if (!f) return;
    const { im, T, H, W } = f;
    ctx.save(); if (alpha != null) ctx.globalAlpha = alpha;
    ctx.translate(x, footY); if (sy && sy !== 1) ctx.scale(1, sy); if (flip) ctx.scale(-1, 1);
    const cx = -W * (T.l - T.r) / 2; // 보이는 몸 가운데가 x에 오게
    ctx.drawImage(small(im, W), cx - W / 2, -H * (1 - T.b), W, H);
    ctx.restore();
  }

  // 수정 42. 컷신에서 위로 올려 그린 배경(lift)의 아래 빈칸에 맨 아래 땅을 뒤집어 이어 그림 (3부 3장 ~ 5부 1장의 bgFit)
  // 수정 43. 맨 아래에 물길과 쇠창살이 있는 배경은 뒤집지 않고, 흙 가운데(y 400~440)부터 올리지 않은 원래 자리 그림으로 바꿔 이음
  const WATER = /^(p4c3_yard_|p5c1_hill_|ch3_alley$)/;
  const waterCv = new WeakMap(); // 그림마다 한 번만 만들어 둠. WeakMap: 비운 그림을 붙잡지 않음 (수정 56)
  function waterGround(im, h) {
    let cv = waterCv.get(im); if (cv) return cv;
    cv = document.createElement('canvas'); cv.width = 720; cv.height = 480;
    const g = cv.getContext('2d'); g.drawImage(im, 0, -800, 720, h * 2); g.globalCompositeOperation = 'destination-in';
    const q = g.createLinearGradient(0, 0, 0, 80); q.addColorStop(0, 'rgba(0,0,0,0)'); q.addColorStop(1, '#000');
    g.fillStyle = q; g.fillRect(0, 0, 720, 480); waterCv.set(im, cv); return cv;
  }
  HG.bgGround = function (c, im, lift, key) {
    const h = im.height * 360 / im.width, end = h - lift; if (end >= 640) return;
    if (lift > 0 && WATER.test(key)) { c.drawImage(waterGround(im, h), 0, 400, 360, 240); return; }
    c.save(); c.beginPath(); c.rect(0, end - 1, 360, 641 - end); c.clip();
    c.translate(0, 2 * end - 1); c.scale(1, -1); c.drawImage(im, 0, -lift, 360, h); c.restore();
  };
  HG.scene = { small, drawCover, drawCoverAt, drawFigure, drawFig, figSize, darkened, TRIM };
})();
