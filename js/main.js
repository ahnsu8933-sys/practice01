// 시작, 화면 맞추기, 매 프레임 돌리기, 화면 전환
(function () {
  const HG = (window.HG = window.HG || {});
  const W = 360, H = 640;
  const stageEl = document.getElementById('stage');
  const canvas = document.getElementById('game');
  const uiEl = document.getElementById('ui');
  const ctx = canvas.getContext('2d');
  let scale = 1, scaleX = 1, scaleY = 1, dpr = 1;
  const FILL = 1.12; // 수정 46: 화면 비율이 9:16과 12%까지 다르면 그만큼 늘려 빈 띠 없이 꽉 채움 (카카오톡 안 브라우저 = 약 8%)
  // 화면 밀도 상한 (수정 지시서 6: 3 → 2). 느린 휴대폰이면 자동으로 1.5 → 1.25까지 내린다 (올리지는 않음)
  const PERF = { dprMax: 2, steps: [1.5, 1.25], lowFps: 40, window: 2, maxDt: 0.1 }; // 예전: dpr 3, 한 프레임 최대 0.05초
  let dprCap = PERF.dprMax;

  // 기기 화면에 맞춰 비율 지키며 키우고, 남는 여백은 어두운 남색(HG.layout.margin). 픽셀 밀도만큼 해상도를 올린다.
  function resize() {
    const vw = window.innerWidth, vh = window.innerHeight;
    scale = Math.min(vw / W, vh / H);
    dpr = Math.min(window.devicePixelRatio || 1, dprCap);
    const sx = vw / W, sy = vh / H, fill = Math.max(sx, sy) / scale <= FILL;
    scaleX = fill ? sx : scale; scaleY = fill ? sy : scale;
    const cw = Math.round(W * scaleX), ch = Math.round(H * scaleY);
    Object.assign(stageEl.style, { width: cw + 'px', height: ch + 'px', left: Math.floor((vw - cw) / 2) + 'px', top: Math.floor((vh - ch) / 2) + 'px' });
    canvas.style.width = cw + 'px'; canvas.style.height = ch + 'px';
    canvas.width = Math.round(cw * dpr); canvas.height = Math.round(ch * dpr);
    uiEl.style.transform = 'scale(' + scaleX + ',' + scaleY + ')';
    HG.ui.pxRatio = Math.max(scaleX, scaleY) * dpr; // HTML 부품 그림 해상도
    HG.backdrop.place(vw, vh, Math.floor((vw - cw) / 2), Math.floor((vh - ch) / 2), cw, ch); // 수정 45
  }
  window.addEventListener('resize', resize);
  window.addEventListener('orientationchange', () => setTimeout(resize, 200));
  window.addEventListener('load', resize);
  resize();
  setTimeout(resize, 300); // 일부 휴대폰은 처음 화면 크기를 늦게 알려 준다

  HG.ui.applyTokens();
  document.body.style.background = HG.layout.margin;

  // ---------- 화면 전환 ----------
  let screen = null;
  function go(next) {
    if (screen && screen.exit) screen.exit();
    screen = HG.screen = next; HG.backdrop.cut();
    // 음악: 'keep' → 현재 곡 유지(불러오기 등 잠깐 거쳐 가는 화면, 수정 39), true → 타이틀 곡, 'play' → 플레이 곡, 없음 → 끔
    if (next.music !== 'keep') {
      HG.sfx.music.want(next.music === true ? 'title' : (next.music || null));
    }
    if (screen.enter) screen.enter();
  }
  HG.go = go;

  // ---------- 입력 (캔버스) ----------
  function toLogical(e) {
    const r = canvas.getBoundingClientRect();
    return [(e.clientX - r.left) / r.width * W, (e.clientY - r.top) / r.height * H];
  }
  let activeId = null;
  canvas.addEventListener('pointerdown', (e) => {
    HG.sfx.unlock();
    if (activeId !== null) return;
    activeId = e.pointerId;
    try { canvas.setPointerCapture(e.pointerId); } catch (err) { /* 무시 */ }
    const [x, y] = toLogical(e);
    screen && screen.pointer && screen.pointer('down', x, y);
  });
  canvas.addEventListener('pointermove', (e) => {
    if (e.pointerId !== activeId) return;
    const [x, y] = toLogical(e);
    screen && screen.pointer && screen.pointer('move', x, y);
  });
  const up = (e) => {
    if (e.pointerId !== activeId) return;
    activeId = null;
    const [x, y] = toLogical(e);
    screen && screen.pointer && screen.pointer('up', x, y);
  };
  canvas.addEventListener('pointerup', up);
  canvas.addEventListener('pointercancel', up);
  // 첫 터치에서 소리를 켜고 타이틀 음악을 시작한다 (버튼을 누른 터치여도 버튼은 그대로 동작)
  window.addEventListener('pointerdown', () => { HG.sfx.unlock(); HG.sfx.music.touch(); }, { capture: true });

  // 앱을 벗어나면 소리를 멈추고, 판을 하던 중이면 잠시 멈춤 창을 띄움 (수정 45)
  document.addEventListener('visibilitychange', () => {
    HG.sfx.sleep(document.hidden);
    if (document.hidden && screen instanceof HG.PlayScreen && screen.rules.running && !screen.holdTime) screen.pause();
  });

  // ---------- 매 프레임 ----------
  let last = performance.now();
  HG.fps = 60;
  // 개발용: 주소 끝에 ?fps (또는 #fps) → 화면 왼쪽 위에 프레임 수. 휴대폰에서 잘 보이게 HTML 상자로 맨 위에 (예전: 캔버스 왼쪽 아래 10px 글자)
  const showFps = /[?&#]fps/.test(location.search + location.hash);
  let fpsBox = null, fpsT = 0;
  if (showFps) {
    fpsBox = document.createElement('div');
    fpsBox.style.cssText = 'position:fixed;left:4px;top:calc(env(safe-area-inset-top, 0px) + 4px);z-index:99999;padding:3px 7px;border-radius:4px;background:rgba(0,0,0,0.7);color:#7dff7d;font:bold 14px monospace;pointer-events:none';
    document.body.appendChild(fpsBox);
  }
  // 자동 조절: 판(PlayScreen) 안에서 2초 평균 프레임이 40 아래면 밀도를 한 단계 내린다. 한 판에 한 번만.
  const auto = { t: 0, n: 0, skip: 1, screen: null, stepped: null };
  function autoDensity(raw) {
    const s = screen;
    if (!s || !(s instanceof HG.PlayScreen)) { auto.t = auto.n = 0; return; }
    if (auto.screen !== s) { auto.screen = s; auto.t = auto.n = 0; auto.skip = 1; } // 판이 바뀌면 처음 1초는 재지 않음 (불러오기 흔들림)
    if (auto.skip > 0) { auto.skip -= raw; return; }
    auto.t += raw; auto.n++;
    if (auto.t < PERF.window) return;
    const avg = auto.n / auto.t; auto.t = auto.n = 0;
    if (avg >= PERF.lowFps || auto.stepped === s) return;
    const next = PERF.steps.find((v) => v < dprCap);
    if (next === undefined || (window.devicePixelRatio || 1) <= next) return;
    dprCap = next; auto.stepped = s; resize();
  }
  HG.perf = { get dprCap() { return dprCap; }, get dpr() { return dpr; } };
  function frame(now) {
    const raw = Math.max(0, (now - last) / 1000);
    const dt = Math.min(PERF.maxDt, raw); // 느린 프레임도 실제 시간만큼 진행 (슬로 모션 없음)
    last = now;
    if (raw > 0) HG.fps = HG.fps * 0.95 + Math.min(120, 1 / raw) * 0.05;
    autoDensity(raw);
    ctx.setTransform(scaleX * dpr, 0, 0, scaleY * dpr, 0, 0);
    ctx.imageSmoothingEnabled = true; ctx.imageSmoothingQuality = 'high';
    ctx.fillStyle = HG.layout.margin; ctx.fillRect(0, 0, W, H);
    HG.ui.tick(dt); // HTML 부품 (버튼 누르기·빛)
    if (screen) {
      screen.update && screen.update(dt);
      screen.draw && screen.draw(ctx);
    }
    HG.backdrop.tick(raw, canvas, screen && screen.band); // 수정 45: 긴 화면의 빈 띠
    if (fpsBox) { fpsT -= raw; if (fpsT <= 0) { fpsT = 0.5; fpsBox.textContent = Math.round(HG.fps) + ' fps · ×' + dpr; } }
    requestAnimationFrame(frame);
  }

  // ---------- 화면들 ----------
  const Loading = {
    music: 'keep', // 수정 39: 그림 불러오는 동안 지금 나오는 음악을 끊지 않음
    p: 0,
    enter() { HG.ui.clear(); },
    draw(c) { HG.ui.draw.loadingBar(c, this.p); },
  };

  // 타이틀 (수정 지시서 3): js/scene/title.js
  function Title() {
    const id = nextStage();
    const t = new HG.TitleScreen(() => HG.flow.start(), () => go(Hub()), id > 1 ? { id, at: HG.text.title.resumeAt(chapterName(id), id), go: () => HG.flow.stageIntro(id) } : null);
    t.music = true;
    return t;
  }

  // 스테이지 선택 (지시서 5): 배경 bg_title, 동그라미(지름 56) 안에 번호, 아래 장소 이름표.
  // 깬 스테이지는 버튼 아래 초록 램프, 아직 열리지 않은 스테이지는 50% 어둡게 + 자물쇠. 6개를 구름고래 항로처럼 점선으로 잇는다.
  const SEL = {
    pts: [[104, 142], [256, 214], [104, 290], [256, 366], [104, 442], [256, 518]], // 버튼 가운데 (항로 모양 배치)
    d: 56, tagY: 36, tagH: 26, dash: [5, 6], dashA: 0.6, back: { cx: 30, cy: 30, d: 40 },
  };
  // 2부 1장 쪽 (스테이지 7~26): 20개를 4개씩 5줄, 줄마다 방향을 바꿔 항로처럼 잇는다 (글 없이 번호만) — 배치 정함
  // 지시서4 추가 결정: 장 제목을 뒤로 버튼 오른쪽에 두고 판 묶음을 그 아래로 내림 (예전 ys [128, 222, 316, 410, 504])
  // bg: 장별 그림. 화면을 빈틈없이 덮고, 그림 가로 fx 지점을 화면 가운데에 둠 — 정함
  // 수정 지시서 11: 예전 { h: 640, x0: 560 }은 원본 픽셀 값이라, 한 파일로 묶을 때 그림이 줄어 휴대폰에서 오른쪽에 검은 띠가 생겼음
  // face: 판 버튼 왼쪽 위 주인공 얼굴 동그라미 (지름 22, 버튼 가운데에서 dx, dy) — 정함
  const SEL2 = { xs: [62, 140, 218, 296], ys: [150, 250, 350, 450, 550], d: 52, next: { cx: 318, cy: 600, d: 44 },
    title: { x: 62, y: 30 }, bg: { fx: 0.45, dim: 0.45 }, face: { d: 22, dx: -19, dy: -19 },
    people: { x: 290, y: 17, w: 58, h: 26, size: 13 } }; // 수정 지시서 12: 「인물」 버튼 — 장 제목 오른쪽, 같은 높이 (정함)
  const pts2 = (ys) => { const out = []; ys.forEach((y, r) => { const xs = r % 2 ? SEL2.xs.slice().reverse() : SEL2.xs; xs.forEach((x) => out.push([x, y])); }); return out; };
  // 수정 38: 쪽별 첫 판 번호·배경 그림·묶음 이름 (0=프롤로그, 1~5=2부, 6~10=3부, 11~13=4부, 14~18=5부)
  const PAGE_FIRST = [1, 7, 27, 51, 60, 79, 90, 101, 109, 118, 126, 133, 138, 146, 149, 156, 163, 170, 178];
  const PAGE_BG = [
    'bg_title', 'news_daon', 'news_formation', 'news_sol', 'news_cloud', 'news_shield',
    'news_shadow_shield', 'news_two_lights', 'news_shadow_nest', 'news_shadow_dawnstar', 'news_shadow_stormeye',
    'news_swallow_takeoff', 'news_factory_depths', 'news_formation_return', 'p5c1_hill_lot_morning', 'p5c2_hangar_site', 'p5c3_clinic_tent', 'p5c4_station_tower', 'p5c5_village_day',
  ];
  const PAGE_GROUP = [
    'stage1', 'part2', 'part2', 'part2', 'part2', 'part2',
    'part3ch1', 'part3ch2', 'part3ch3', 'part3ch4', 'part3ch5',
    'part4ch1', 'part4ch2', 'part4ch3', 'part5ch1', 'part5ch2', 'part5ch3', 'part5ch4', 'part5ch5',
  ];
  const PART_FIRST_PAGE = { 2: 1, 3: 6, 4: 11, 5: 14 };
  const firstOfPage = (p) => PAGE_FIRST[Math.max(0, Math.min(PAGE_FIRST.length - 1, p | 0))];
  const pageOfStage = (id) => {
    for (let p = PAGE_FIRST.length - 1; p >= 0; p--) if (id >= PAGE_FIRST[p]) return p;
    return 0;
  };
  // 수정 38 (§2-5): 부 한 파일 상단 시험판 표시 ("5부 시험판" 등, 임시)
  function drawPartBadge(c, rightX, cy) {
    const partOnly = window.HG_PART_BUNDLE;
    if (!partOnly) return;
    const d = HG.ui.draw, K = HG.ui.T.color;
    const label = `${partOnly}부 시험판`; // 임시
    const bw = 66, bh = 18, bx = rightX - bw, by = cy - bh / 2;
    c.save();
    d.rr(c, bx, by, bw, bh, 9);
    c.fillStyle = 'rgba(18, 26, 52, 0.88)'; c.fill();
    c.strokeStyle = K.brassLight; c.lineWidth = 1.2; c.stroke();
    d.text(c, label, bx + bw / 2, cy + 0.5, [10, 800], K.brassLight, 'center');
    c.restore();
  }
  // ---------- 수정 45: 이어하기 · 부·장 바로 가기 ----------
  const LAST_ID = 185;
  const rangeOfPage = (p) => [PAGE_FIRST[p], (PAGE_FIRST[p + 1] || LAST_ID + 1) - 1];
  // 이어서 할 판 (수정 46): 가장 최근에 새로 깬 판의 다음. 그 판도 깼거나 없으면 아직 못 깬 첫 판. 1이면 처음, 0이면 다 깸
  function nextStage() {
    const list = HG.save.cleared(), did = new Set(list), first = () => { for (let i = 1; i <= LAST_ID; i++) if (!did.has(i)) return i; return LAST_ID + 1; };
    const after = list.length ? list[list.length - 1] + 1 : 1, n = after <= LAST_ID && !did.has(after) ? after : first();
    return n > LAST_ID || !hasPage(pageOfStage(n)) ? 0 : n;
  }
  const chapterName = (id) => { // '프롤로그' · '3부 1장'
    const p = pageOfStage(id); if (!p) return HG.text.hub.parts[0].split(' · ')[0];
    const part = p >= 14 ? 5 : p >= 11 ? 4 : p >= 6 ? 3 : 2; return part + '부 ' + (p - PART_FIRST_PAGE[part] + 1) + '장';
  };
  const hasPage = (p) => p <= (window.HG_LAST_PAGE ?? PAGE_FIRST.length - 1) && (!window.HG_PART_BUNDLE || p >= PART_FIRST_PAGE[window.HG_PART_BUNDLE]);
  const isOpen = (id) => HG.config.unlockAll || id === 1 || HG.save.cleared().indexOf(id - 1) >= 0;
  function Hub() {
    return new HG.HubScreen({ range: rangeOfPage, open: isOpen, has: hasPage, next: nextStage() || null, back: () => go(Title()), go: (p) => withAssets(firstOfPage(p), () => go(StageList(p))) });
  }
  // 목록의 공통 버튼: 왼쪽 위 ← = 부·장 화면, 오른쪽 위 = 설정, 아래 ◀ ▶ = 앞뒤 장
  function listButtons(L, page) {
    const ui = HG.ui, A = HG.text.aria, move = (p) => () => withAssets(firstOfPage(p), () => go(StageList(p)));
    ui.roundButton(L, 'back', SEL.back.cx, SEL.back.cy, SEL.back.d, () => go(Hub()), { aria: A.back });
    HG.settingsUI.gear(L, 330, 30, 36, { back: () => go(StageList(page)) });
    if (page > 0 && hasPage(page - 1)) ui.roundButton(L, 'back', 34, 612, 42, move(page - 1), { aria: A.stage(firstOfPage(page - 1)) });
    if (page < PAGE_FIRST.length - 1 && hasPage(page + 1)) ui.roundButton(L, 'play', 326, 612, 42, move(page + 1), { aria: A.stage(firstOfPage(page + 1)) });
  }
  // page 0 = 프롤로그 (1~6), page 1 = 2부 1장 (7~26). 프롤로그 쪽 오른쪽 아래 ▶ 로 넘기고, 1장 쪽 ← 는 프롤로그 쪽으로
  function StageList(page) {
    page = page || 0;
    const cleared = HG.save.cleared();
    const open = (id) => HG.config.unlockAll || id === 1 || cleared.indexOf(id - 1) >= 0; // N을 깨면 N+1이 열린다
    if (page > 0) return StageList2(cleared, open, page);
    return {
      music: true,
      enter() {
        const ui = HG.ui, A = HG.text.aria; ui.clear();
        const L = ui.layer(5);
        listButtons(L, 0); // 수정 45
        SEL.pts.forEach(([cx, cy], i) => {
          const id = i + 1, ok = open(id);
          ui.roundButton(L, null, cx, cy, SEL.d, () => { if (ok) HG.flow.stageIntro(id); }, {
            label: String(id), dim: ok ? 0 : 0.5, lock: !ok, done: cleared.indexOf(id) >= 0,
            aria: A.stage(id) + (ok ? '' : ' ' + A.locked),
          });
        });
        this.L = L;
      },
      update() {},
      draw(c) {
        const d = HG.ui.draw, TK = HG.ui.T, K = TK.color;
        c.fillStyle = '#0b0d1c'; c.fillRect(0, 0, W, H);
        if (HG.has('bg_title')) {
          HG.scene.drawCover(c, HG.img('bg_title'));
        } else if (!this._bgLoading) {
          this._bgLoading = true;
          HG.assets.preload('stage1');
        }
        c.fillStyle = d.rgba(K.dim, 0.35); c.fillRect(0, 0, W, H);
        d.text(c, HG.text.p2.listTitle0, SEL2.title.x, SEL2.title.y, 'title', K.cream, 'left', 244); // 수정 지시서 11: 프롤로그 목록 제목 (2부와 같은 자리·글자)
        drawPartBadge(c, 306, SEL2.title.y);
        // 항로 점선
        c.save(); c.setLineDash(SEL.dash); c.lineWidth = 2.5; c.strokeStyle = d.rgba(K.brassLight, SEL.dashA);
        c.beginPath(); SEL.pts.forEach(([x, y], i) => { if (i) { const [px, py] = SEL.pts[i - 1]; c.bezierCurveTo(px, (py + y) / 2, x, (py + y) / 2, x, y); } else c.moveTo(x, y); });
        c.stroke(); c.restore();
        SEL.pts.forEach(([cx, cy], i) => {
          const id = i + 1, place = HG.text.places6[i];
          const tw = d.measure(c, place, 'label') + 20;
          d.nameTag(c, cx - tw / 2, cy + SEL.tagY, SEL.tagH, place, null);
        });
      },
    };
  }

  function StageList2(cleared, open, page) {
    const ch2 = page === 2, ch3 = page === 3, ch4 = page === 4, ch5 = page === 5, p3c1 = page === 6, p3c2 = page === 7, p3c3 = page === 8, p3c4 = page === 9, p3c5 = page === 10, p4c1 = page === 11, p4c2 = page === 12, p4c3 = page === 13, p5 = page >= 14;
    const first = firstOfPage(page);
    // 정함: 4부 1장 5판(3-2), 4부 2장 8판(3-3-2), 4부 3장 3판(1줄 3개), 5부 1~3장 7판씩(3-3-1), 5부 4·5장 8판씩(3-3-2).
    const P = p5 && page < 17
      ? [[76, 170], [180, 170], [284, 170], [284, 320], [180, 320], [76, 320], [180, 470]]
      : p4c3
      ? [[76, 260], [180, 260], [284, 260]]
      : p4c2 || page >= 17
      ? [[76, 170], [180, 170], [284, 170], [284, 320], [180, 320], [76, 320], [128, 470], [232, 470]]
      : p4c1
      ? [[76, 190], [180, 190], [284, 190], [232, 360], [128, 360]]
      : p3c5
      ? [[76, 170], [180, 170], [284, 170], [284, 320], [180, 320], [76, 320], [180, 470]]
      : (p3c2 || p3c4)
      ? [[76, 170], [180, 170], [284, 170], [284, 320], [180, 320], [76, 320], [128, 470], [232, 470]]
      : (ch5 || p3c1) ? [130,264,398,532].flatMap((y,i)=>(y===532?[232,128]:i%2?[284,180,76]:[76,180,284]).map(x=>[x,y])) : ch4 ? pts2([117,225,333,441,549]).slice(0,19) : (ch3 || p3c3) ? [[76,180],[180,180],[284,180],[284,320],[180,320],[76,320],[76,460],[180,460],[284,460]] : pts2(ch2 ? [102, 192, 282, 372, 462, 552] : SEL2.ys); // 정함: 4열 6줄
    return {
      music: true,
      page,
      partNotice: '',
      partNoticeT: 0,
      enter() {
        const ui = HG.ui, A = HG.text.aria; ui.clear();
        const L = ui.layer(5);
        listButtons(L, page); // 수정 45
        if (page === 18 && HG.ending.seen()) ui.button(L, HG.text.ending.replay, 180, 560, () => withEnding(() => go(new HG.FinalEndingScreen({ replay: true, done: () => go(StageList(18)) }))), 150, { kind: 'secondary', h: 46 }); // 엔딩을 본 사람만
        P.forEach(([cx, cy], i) => {
          const id = i + first, ok = open(id);
          ui.roundButton(L, null, cx, cy, SEL2.d, () => { if (ok) HG.flow.stageIntro(id); }, {
            label: String(id), dim: ok ? 0 : 0.5, lock: !ok, done: cleared.indexOf(id) >= 0,
            aria: A.stage(id) + (ok ? '' : ' ' + A.locked),
          });
          // 수정 지시서 11: 그 판 주인공 얼굴 (잠긴 판도 보임). 버튼 위에 올라오게 따로 그림
          const F = SEL2.face, who = HG.stages[id] && HG.stages[id].who;
          if (who && HG.p2) ui.partCanvas(L, cx + F.dx - F.d / 2, cy + F.dy - F.d / 2, F.d, F.d, 2).paint((g) => HG.p2.drawFace(g, who, who === 'bomi' ? 2 : 1, F.d / 2, F.d / 2, F.d, false));
        });
      },
      update(dt) {
        if (this.partNoticeT > 0) this.partNoticeT = Math.max(0, this.partNoticeT - dt);
      },
      draw(c) {
        const d = HG.ui.draw, K = HG.ui.T.color;
        // 장별 목록 배경. 아직 없으면 bg_title을 대신 깔고 그 장 묶음을 불러옴 (수정 38 §2-3)
        const bgKey = PAGE_BG[page] || 'bg_title', G = SEL2.bg;
        const hasReal = HG.has(bgKey);
        const im = hasReal ? HG.img(bgKey) : (HG.has('bg_title') ? HG.img('bg_title') : null);
        if (!hasReal && !this._bgLoading) {
          this._bgLoading = true;
          HG.assets.preload(PAGE_GROUP[page] || 'list');
        }
        c.fillStyle = '#0b0d1c'; c.fillRect(0, 0, W, H);
        if (p5 && hasReal && im) {
          // 5부 목록 배경: 장별 첫 배경의 위쪽 장면
          const srcH = Math.round(im.height * 0.56);
          const sc = Math.max(W / im.width, H / srcH);
          const dw = im.width * sc, dh = srcH * sc;
          c.drawImage(im, 0, 0, im.width, srcH, (W - dw) / 2, 0, dw, dh);
        } else if (page===1 && hasReal && im) {
          // 다온과 봄이의 눈이 첫 두 줄의 번호 버튼 사이로 보이게 한다.
          const scale = 1.16;
          c.save(); c.beginPath(); c.rect(0,0,W,H); c.clip();
          c.translate(-34,-68); c.scale(scale,scale);
          HG.scene.drawCoverAt(c, im, G.fx); c.restore();
        } else if (im) {
          HG.scene.drawCoverAt(c, im, G.fx);
        }
        c.fillStyle = d.rgba(K.dim, G.dim); c.fillRect(0, 0, W, H);
        if (p5) {
          // 5부 묶음 표시 + 장 제목
          d.text(c, HG.text.p5ch1.partTitle, SEL2.title.x, 20, [12, 800], K.brassLight, 'left');
          d.text(c, HG.text['p5ch' + (page - 13)].title, SEL2.title.x, 40, 'title', K.cream, 'left', 244);
          drawPartBadge(c, 306, 20);
        } else if (p4c1 || p4c2 || p4c3) {
          // 4부 묶음 표시 + 장 제목
          d.text(c, HG.text.p4ch1.partTitle, SEL2.title.x, 20, [12, 800], K.brassLight, 'left');
          d.text(c, p4c3 ? HG.text.p4ch3.title : p4c2 ? HG.text.p4ch2.title : HG.text.p4ch1.title, SEL2.title.x, 40, 'title', K.cream, 'left', 244);
          drawPartBadge(c, 306, 20);
        } else if (p3c1 || p3c2 || p3c3 || p3c4 || p3c5) {
          // 3부 묶음 표시 + 장 제목
          d.text(c, HG.text.p3ch1.partTitle, SEL2.title.x, 20, [12, 800], K.brassLight, 'left');
          d.text(c, p3c5 ? HG.text.p3ch5.title : p3c4 ? HG.text.p3ch4.title : p3c3 ? HG.text.p3ch3.title : p3c2 ? HG.text.p3ch2.title : HG.text.p3ch1.title, SEL2.title.x, 40, 'title', K.cream, 'left', 244);
          drawPartBadge(c, 306, 20);
        } else {
          d.text(c, ch5 ? HG.text.ch5.title : ch4 ? HG.text.ch4.title : ch3 ? HG.text.ch3.title : ch2 ? HG.text.ch2.title : HG.text.p2.listTitle, SEL2.title.x, SEL2.title.y, 'title', K.cream, 'left', 244); // 장 제목 (크림색)
          drawPartBadge(c, 306, SEL2.title.y);
        }
        c.save(); c.setLineDash(SEL.dash); c.lineWidth = 2.5; c.strokeStyle = d.rgba(K.brassLight, SEL.dashA);
        c.beginPath(); P.forEach(([x, y], i) => { if (i) { const [px, py] = P[i - 1]; if (py === y) c.lineTo(x, y); else c.bezierCurveTo(px + (px > 180 ? 40 : -40), (py + y) / 2, x + (x > 180 ? 40 : -40), (py + y) / 2, x, y); } else c.moveTo(x, y); });
        c.stroke(); c.restore();
        if (this.partNoticeT > 0 && this.partNotice) {
          const bw = 264, bh = 38, bx = (W - bw) / 2, by = 560;
          const a = Math.min(1, this.partNoticeT / 0.25);
          c.save(); c.globalAlpha = a;
          d.rr(c, bx, by, bw, bh, 19);
          c.fillStyle = 'rgba(14, 20, 44, 0.92)'; c.fill();
          c.strokeStyle = K.brassLight; c.lineWidth = 1.8; c.stroke();
          d.text(c, this.partNotice, W / 2, by + bh / 2 + 0.5, [13.5, 800], K.cream, 'center');
          c.restore();
        }
      },
    };
  }

  // ---------- 흐름 ----------
  // 타이틀 → 오프닝 → 스테이지 N 시작 컷신 → 튜토리얼(처음만) → 플레이 → 성공 컷신 → 성공 결과 창 / 실패 결과 창
  // 스테이지 3 성공 컷신 뒤에는 결과 창 없이 스테이지 4 시작 컷신으로 바로. 스테이지 6 성공 뒤에는 프롤로그 끝 장면.
  // 실패 도움 (수정 지시서 6): 스테이지마다 실패 횟수. 깨면 0, 앱을 끄면 초기화 (저장하지 않음)
  const fails = {};
  const tutorialShown = {}; // 그 스테이지를 아직 못 깼으면 앱을 열 때마다 한 번 (다시 하기에서는 안 나옴)
  const TUTORIAL = { 1: true, 3: true, 4: true };
  const cut = (name, director, then) => { const s = new HG.CutsceneScreen(HG.cutscenes[name], director, then); s.music = true; go(s); };
  // 스테이지 2~6 그림 (타이틀 뒤에 뒤에서 미리 불러 둠). 아직이면 불러오기 화면을 잠깐
  let more = null, ready26 = false;
  const need26 = () => (more = more || HG.assets.preload('stages26').then(() => { ready26 = true; }));
  // 2부 1장 그림 (스테이지 2~6 그림을 다 불러온 뒤 뒤에서 이어서). 7판 이후는 이 묶음이 있어야 함
  let more2 = null, ready2 = false;
  const need2 = (onP) => (more2 = more2 || HG.assets.preload('part2', onP).then(() => { ready2 = true; }));
  let chapter2Assets, chapter2Ready = false;
  let chapter3Assets, chapter3Ready=false;
  let chapter4Assets, chapter4Ready=false;
  let chapter5Assets, chapter5Ready=false;
  let part3ch1Assets, part3ch1Ready=false;
  let part3ch2Assets, part3ch2Ready=false;
  let part3ch3Assets, part3ch3Ready=false;
  let part3ch4Assets, part3ch4Ready=false;
  let part3ch5Assets, part3ch5Ready=false;
  let part4ch1Assets, part4ch1Ready=false;
  let part4ch2Assets, part4ch2Ready=false;
  let part4ch3Assets, part4ch3Ready=false;
  let part5ch1Assets, part5ch1Ready=false;
  let part5ch2Assets, part5ch2Ready=false;
  let part5ch3Assets, part5ch3Ready=false;
  let part5ch4Assets, part5ch4Ready=false;
  let part5ch5Assets, part5ch5Ready=false;
  // 엔딩 그림: 185판을 시작할 때 뒤에서 미리 받음. 덜 받았으면 짧은 불러오기 화면 (오래 걸리면 받은 만큼만으로 시작)
  let endingAssets, endingReady=false;
  const needEnding = () => (endingAssets ??= HG.assets.preload('ending', p => { if (screen === Loading) Loading.p = p; }).then(() => { endingReady = true; }));
  function withEnding(fn) { // fn(기다렸는지)
    if (endingReady) return fn(false);
    Loading.p = 0; go(Loading);
    return Promise.race([needEnding(), new Promise(r => setTimeout(r, 15000))]).then(() => fn(true));
  }
  const p3PreCutSeen = {}; // 판 앞 컷신은 처음 한 번만
  function withAssets(id, fn) {
    if(id>=178){
      if(part5ch5Ready){if(id===185)needEnding();return fn();}
      return withAssets(170,()=>{
        Loading.p=0;go(Loading);
        part5ch5Assets??=HG.assets.preload('part5ch5',p=>{Loading.p=p}).then(()=>{part5ch5Ready=true});
        return part5ch5Assets.then(()=>{if(id===185)needEnding();return fn();});
      });
    }
    if(id>=170){
      if(part5ch4Ready)return fn();
      return withAssets(163,()=>{
        Loading.p=0;go(Loading);
        part5ch4Assets??=HG.assets.preload('part5ch4',p=>{Loading.p=p}).then(()=>{part5ch4Ready=true});
        return part5ch4Assets.then(fn);
      });
    }
    if(id>=163){
      if(part5ch3Ready)return fn();
      return withAssets(156,()=>{
        Loading.p=0;go(Loading);
        part5ch3Assets??=HG.assets.preload('part5ch3',p=>{Loading.p=p}).then(()=>{part5ch3Ready=true});
        return part5ch3Assets.then(fn);
      });
    }
    if(id>=156){
      if(part5ch2Ready)return fn();
      return withAssets(149,()=>{
        Loading.p=0;go(Loading);
        part5ch2Assets??=HG.assets.preload('part5ch2',p=>{Loading.p=p}).then(()=>{part5ch2Ready=true});
        return part5ch2Assets.then(fn);
      });
    }
    if(id>=149){
      if(part5ch1Ready)return fn();
      return withAssets(146,()=>{
        Loading.p=0;go(Loading);
        part5ch1Assets??=HG.assets.preload('part5ch1',p=>{Loading.p=p}).then(()=>{part5ch1Ready=true});
        return part5ch1Assets.then(fn);
      });
    }
    if(id>=146){
      if(part4ch3Ready)return fn();
      return withAssets(138,()=>{
        Loading.p=0;go(Loading);
        part4ch3Assets??=HG.assets.preload('part4ch3',p=>{Loading.p=p}).then(()=>{part4ch3Ready=true});
        return part4ch3Assets.then(fn);
      });
    }
    if(id>=138){
      if(part4ch2Ready)return fn();
      return withAssets(133,()=>{
        Loading.p=0;go(Loading);
        part4ch2Assets??=HG.assets.preload('part4ch2',p=>{Loading.p=p}).then(()=>{part4ch2Ready=true});
        return part4ch2Assets.then(fn);
      });
    }
    if(id>=133){
      if(part4ch1Ready)return fn();
      return withAssets(126,()=>{
        Loading.p=0;go(Loading);
        part4ch1Assets??=HG.assets.preload('part4ch1',p=>{Loading.p=p}).then(()=>{part4ch1Ready=true});
        return part4ch1Assets.then(fn);
      });
    }
    if(id>=126){
      if(part3ch5Ready)return fn();
      return withAssets(118,()=>{
        Loading.p=0;go(Loading);
        part3ch5Assets??=HG.assets.preload('part3ch5',p=>{Loading.p=p}).then(()=>{part3ch5Ready=true});
        return part3ch5Assets.then(fn);
      });
    }
    if(id>=118){
      if(part3ch4Ready)return fn();
      return withAssets(109,()=>{
        Loading.p=0;go(Loading);
        part3ch4Assets??=HG.assets.preload('part3ch4',p=>{Loading.p=p}).then(()=>{part3ch4Ready=true});
        return part3ch4Assets.then(fn);
      });
    }
    if(id>=109){
      if(part3ch3Ready)return fn();
      return withAssets(101,()=>{
        Loading.p=0;go(Loading);
        part3ch3Assets??=HG.assets.preload('part3ch3',p=>{Loading.p=p}).then(()=>{part3ch3Ready=true});
        return part3ch3Assets.then(fn);
      });
    }
    if(id>=101){
      if(part3ch2Ready)return fn();
      return withAssets(90,()=>{
        Loading.p=0;go(Loading);
        part3ch2Assets??=HG.assets.preload('part3ch2',p=>{Loading.p=p}).then(()=>{part3ch2Ready=true});
        return part3ch2Assets.then(fn);
      });
    }
    if(id>=90){
      if(part3ch1Ready)return fn();
      return withAssets(79,()=>{
        Loading.p=0;go(Loading);
        part3ch1Assets??=HG.assets.preload('part3ch1',p=>{Loading.p=p}).then(()=>{part3ch1Ready=true});
        return part3ch1Assets.then(fn);
      });
    }
    if(id>=79){
      if(chapter5Ready)return fn();
      return withAssets(60,()=>{
        Loading.p=0;go(Loading);
        chapter5Assets??=HG.assets.preload('chapter5',p=>{Loading.p=p}).then(()=>{chapter5Ready=true});
        return chapter5Assets.then(fn);
      });
    }
    if(id>=60){
      if(chapter4Ready)return fn();
      return withAssets(51,()=>{
        Loading.p=0;go(Loading);
        if(!chapter4Assets)chapter4Assets=HG.assets.preload('chapter4',p=>{Loading.p=p})
          .then(()=>{chapter4Ready=true});
        return chapter4Assets.then(fn);
      });
    }
    if (id>=51) {
      if (chapter3Ready) return fn();
      return withAssets(27,()=>{
        Loading.p=0; go(Loading);
        if (!chapter3Assets) chapter3Assets=HG.assets.preload('chapter3',p=>{Loading.p=p})
          .then(()=>{chapter3Ready=true});
        return chapter3Assets.then(fn);
      });
    }
    if (id >= 27) {
      if (chapter2Ready) return fn();
      Loading.p = 0; go(Loading);
      if (!chapter2Assets) chapter2Assets = need26().then(() => need2())
        .then(() => HG.assets.preload('chapter2', p => { Loading.p = p; }))
        .then(() => { chapter2Ready = true; });
      return chapter2Assets.then(fn);
    }
    if (id >= 7) {
      if (ready2) return fn();
      Loading.p = 0; go(Loading);
      return need2((p) => (Loading.p = p)).then(fn);
    }
    if (id === 1 || ready26) return fn();
    Loading.p = 0; go(Loading);
    need26().then(fn);
  }
  // 2부 판 앞뒤 컷신 (작업 지시서2): 7~10판 앞, 11·17·20·24판 뒤. 26판 뒤는 뉴스
  const P2_BEFORE = { 7: 'p2_7', 8: 'p2_8', 9: 'p2_9', 10: 'p2_10' };
  const P2_AFTER = { 11: 'p2_11after', 17: 'p2_17after', 20: 'p2_20after', 24: 'p2_24after' };
  const cut2 = (name, then) => {
    const dir = new HG.directors.P2CutDirector(name);
    const s = new HG.CutsceneScreen(HG.cutscenes[name], dir, () => { dir.finish(); then(); });
    s.music = true; go(s);
  };
  HG.flow = {
    start() { cut('opening', new HG.directors.OpeningDirector(), () => HG.flow.stageIntro(1)); },
    // 스테이지 시작 컷신 → 플레이 (컷신은 플레이 화면을 뒤에 그린 채로 진행하고, 끝나면 그 화면으로 바로)
    stageIntro(id) {
      if (id >= 7) return withAssets(id, () => { // 2부: 앞 컷신(있으면) → 플레이. 튜토리얼 없음 (7판 규칙 한 줄은 모드가)
        const run = () => {
          const play = HG.flow.makePlay(id, false);
          // 5부 2~5장: 판 앞 컷신은 처음 한 번만
          if ([156,158,161,163,165,168,170,172,176,178,180,183].includes(id) && !p3PreCutSeen[id]) {
            p3PreCutSeen[id] = true;
            return go(new (id>=178 ? HG.P5Ch5Screen : id>=170 ? HG.P5Ch4Screen : id>=163 ? HG.P5Ch3Screen : HG.P5Ch2Screen)('before'+id,()=>go(play)));
          }
          if (id===149) return go(new HG.P5Ch1Screen('before149',()=>go(play)));
          if (id===151 && !p3PreCutSeen[151]) {
            p3PreCutSeen[151] = true;
            return go(new HG.P5Ch1Screen('before151',()=>go(play)));
          }
          if (id===154 && !p3PreCutSeen[154]) {
            p3PreCutSeen[154] = true;
            return go(new HG.P5Ch1Screen('before154',()=>go(play)));
          }
          if (id===146) return go(new HG.P4Ch3Screen('before146',()=>go(play)));
          if (id===138) return go(new HG.P4Ch2Screen('before138',()=>go(play)));
          if (id===140 && !p3PreCutSeen[140]) {
            p3PreCutSeen[140] = true;
            return go(new HG.P4Ch2Screen('before140',()=>go(play)));
          }
          if (id===144 && !p3PreCutSeen[144]) {
            p3PreCutSeen[144] = true;
            return go(new HG.P4Ch2Screen('before144',()=>go(play)));
          }
          if (id===133) return go(new HG.P4Ch1Screen('before133',()=>go(play)));
          if (id===126) return go(new HG.P3Ch5Screen('before126',()=>go(play)));
          if (id===118) return go(new HG.P3Ch4Screen('before118',()=>go(play)));
          if (id===120 && !p3PreCutSeen[120]) {
            p3PreCutSeen[120] = true;
            return go(new HG.P3Ch4Screen('before120',()=>go(play)));
          }
          if (id===123 && !p3PreCutSeen[123]) {
            p3PreCutSeen[123] = true;
            return go(new HG.P3Ch4Screen('before123',()=>go(play)));
          }
          if (id===109) return go(new HG.P3Ch3Screen('before109',()=>go(play)));
          if (id===112 && !p3PreCutSeen[112]) {
            p3PreCutSeen[112] = true;
            return go(new HG.P3Ch3Screen('before112',()=>go(play)));
          }
          if (id===101) return go(new HG.P3Ch2Screen('before101',()=>go(play)));
          if (id===104 && !p3PreCutSeen[104]) {
            p3PreCutSeen[104] = true;
            return go(new HG.P3Ch2Screen('before104',()=>go(play)));
          }
          if (id===107 && !p3PreCutSeen[107]) {
            p3PreCutSeen[107] = true;
            play.opt.skipStartConvo = true; // 8-5 마지막 줄이 107판 처음 대사를 대신함
            return go(new HG.P3Ch2Screen('before107',()=>go(play)));
          }
          if (id===90) return go(new HG.P3Ch1Screen('start',()=>go(play)));
          if (id===92 && !p3PreCutSeen[92]) {
            p3PreCutSeen[92] = true;
            play.opt.skipStartConvo = true; // 8-3 마지막 줄이 92판 처음 대사를 대신함
            return go(new HG.P3Ch1Screen('before92',()=>go(play)));
          }
          if (id===100 && !p3PreCutSeen[100]) {
            p3PreCutSeen[100] = true;
            return go(new HG.P3Ch1Screen('before100',()=>go(play)));
          }
          if (id===79) return go(new HG.ShelterScreen('start',()=>go(play)));
          if ([60,65,69].includes(id)) return go(new HG.StormScreen(id,()=>go(play)));
          if (id===51 || id===55) return go(new HG.NightScreen(id,()=>go(play)));
          if (P2_BEFORE[id]) cut2(P2_BEFORE[id], () => go(play)); else go(play);
        };
        // 수정 지시서 12: 2부에 처음 들어갈 때 한 번 — 장 제목 → 인물 소개 카드 4장 → (7판 앞 컷신 → 임무 카드). 목차에서 2부 판을 처음 눌렀을 때도 (정함)
        if (id === 178) return go(new HG.ChapterEndScreen(run, HG.text.p5ch5.title, 2));
        if (id === 170) return go(new HG.ChapterEndScreen(run, HG.text.p5ch4.title, 2));
        if (id === 163) return go(new HG.ChapterEndScreen(run, HG.text.p5ch3.title, 2));
        if (id === 156) return go(new HG.ChapterEndScreen(run, HG.text.p5ch2.title, 2));
        if (id >= 149) {
          if (id === 149) {
            return go(new HG.ChapterEndScreen(
              () => go(new HG.ChapterEndScreen(run, HG.text.p5ch1.title)),
              HG.text.p5ch1.partCard
            ));
          }
          return run();
        }
        if (id >= 146) {
          if (id === 146) return go(new HG.ChapterEndScreen(run, HG.text.p4ch3.title));
          return run();
        }
        if (id >= 138) {
          if (id === 138) return go(new HG.ChapterEndScreen(run, HG.text.p4ch2.title));
          return run();
        }
        if (id >= 133) {
          if (id === 133) {
            return go(new HG.ChapterEndScreen(
              () => go(new HG.ChapterEndScreen(run, HG.text.p4ch1.title)),
              HG.text.p4ch1.partCard
            ));
          }
          return run();
        }
        if (id >= 126) {
          if (id === 126) return go(new HG.ChapterEndScreen(run, HG.text.p3ch5.title));
          return run();
        }
        if (id >= 118) {
          if (id === 118) return go(new HG.ChapterEndScreen(run, HG.text.p3ch4.title));
          return run();
        }
        if (id >= 109) {
          if (id === 109) return go(new HG.ChapterEndScreen(run, HG.text.p3ch3.title));
          return run();
        }
        if (id >= 101) {
          if (id === 101) return go(new HG.ChapterEndScreen(run, HG.text.p3ch2.title));
          return run();
        }
        if (id >= 90) {
          if (id === 90) {
            return go(new HG.ChapterEndScreen(
              () => go(new HG.ChapterEndScreen(run, HG.text.p3ch1.title)),
              HG.text.p3ch1.partTitle
            ));
          }
          return run();
        }
        if (id >= 27) {
          // 2부 처음에 2장으로 직접 들어와도 인물 소개를 한 번 보여 준다.
          const enter = () => HG.p2intro.seen.get() ? run() : HG.flow.peopleIntro(run);
          if (id === 79) return go(new HG.ChapterEndScreen(enter, HG.text.ch5.title));
          if (id === 60) return go(new HG.ChapterEndScreen(enter, HG.text.ch4.title));
          if (id === 51) return go(new HG.ChapterEndScreen(enter, HG.text.ch3.title));
          if (id === 27) return go(new HG.ChapterEndScreen(enter, HG.text.ch2.title));
          return enter();
        }
        if (!HG.p2intro.seen.get()) return go(new HG.ChapterEndScreen(() => HG.flow.peopleIntro(run), HG.text.p2.listTitle));
        run();
      });
      withAssets(id, () => {
        const tutorial = !!TUTORIAL[id] && !tutorialShown[id] && HG.save.cleared().indexOf(id) < 0;
        if (TUTORIAL[id]) tutorialShown[id] = true;
        const play = HG.flow.makePlay(id, tutorial);
        if (id === 1) {
          const dir = new HG.directors.Stage1StartDirector(play);
          cut('stage1Start', dir, () => { dir.finish(); go(play); });
        } else {
          const dir = new HG.directors.ModeDirector(play, 'start');
          cut('s' + id + 'Start', dir, () => { dir.finish(); go(play); });
        }
      });
    },
    // 수정 지시서 12: 인물 소개 카드 (2부 목차 「인물」 버튼으로 다시 보기도)
    peopleIntro(then) { withAssets(7, () => go(new HG.PeopleIntroScreen(HG.text.p2intro.cards, then))); },
    // 다시 하기: 컷신·튜토리얼 없이 바로 플레이
    playStage(id) { withAssets(id, () => go(HG.flow.makePlay(id, false, true))); },
    // 실패하면 횟수 +1. 반환: 다음 판이 더 쉬워지면 true (최대 3번까지)
    failed(id) { const before = fails[id] || 0; fails[id] = before + 1; return before < HG.stages.failHelp.max; },
    makePlay(id, tutorial, retry) {
      const play = new HG.PlayScreen({
        stageId: id, tutorial, retry: !!retry, helpLv: Math.min(HG.stages.failHelp.max, fails[id] || 0),
        onWin: () => HG.flow.cleared(id, play),
        onRetry: () => HG.flow.playStage(id),
        onList: () => withAssets(id, () => go(StageList(pageOfStage(id)))),
        onTitle: () => go(Title()),
      });
      return play;
    },
    // 성공 컷신 → 다음
    cleared(id, play) {
      fails[id] = 0; // 깨면 도움은 처음으로
      if (id >= 7) { // 2부·3부·4부·5부: 뒤 컷신(있으면) → 결과 창.
        // 5부 2~5장 끝 장면: 162 → 3장(163판 앞), 169 → 4장(170판 앞), 177 → 5장(178판 앞), 185 → 엔딩 → 타이틀, 나머지 → 결과 창
        if (id === 185) return withEnding((waited) => go(new HG.FinalEndingScreen({ from: waited ? null : play, done: () => go(Title()) })));
        if ([181, 182, 183, 184].includes(id)) return go(new HG.P5Ch5Screen(id, () => HG.flow.result(id, play)));
        if (id === 177) return go(new HG.P5Ch4Screen(177, () => HG.flow.stageIntro(178)));
        if ([174, 176].includes(id)) return go(new HG.P5Ch4Screen(id, () => HG.flow.result(id, play)));
        if (id === 169) return go(new HG.P5Ch3Screen(169, () => HG.flow.stageIntro(170)));
        if ([167, 168].includes(id)) return go(new HG.P5Ch3Screen(id, () => HG.flow.result(id, play)));
        if (id === 162) return go(new HG.P5Ch2Screen(162, () => HG.flow.stageIntro(163)));
        if ([160, 161].includes(id)) return go(new HG.P5Ch2Screen(id, () => HG.flow.result(id, play)));
        if (id === 155) return go(new HG.P5Ch1Screen(155, () => go(StageList(14))));
        if (id === 153) return go(new HG.P5Ch1Screen(153, () => HG.flow.result(153, play)));
        if (id === 148) return go(new HG.P4Ch3Screen(148, () => go(StageList(13))));
        if ([139, 141, 143, 145].includes(id)) return go(new HG.P4Ch2Screen(id, () => id === 145 ? HG.flow.stageIntro(146) : HG.flow.result(id, play)));
        if (id === 137) return go(new HG.P4Ch1Screen(137, () => go(StageList(11))));
        if ([128,130,132].includes(id)) return go(new HG.P3Ch5Screen(id,()=>id===132?go(StageList(10)):HG.flow.result(id,play)));
        if ([119,122,125].includes(id)) return go(new HG.P3Ch4Screen(id,()=>id===125?go(StageList(9)):HG.flow.result(id,play)));
        if ([111,114,117].includes(id)) return go(new HG.P3Ch3Screen(id,()=>id===117?go(StageList(8)):HG.flow.result(id,play)));
        if ([103,106,108].includes(id)) return go(new HG.P3Ch2Screen(id,()=>id===108?go(StageList(7)):HG.flow.result(id,play)));
        if ([91,94,96,97,99,100].includes(id)) return go(new HG.P3Ch1Screen(id,()=>id===100?go(StageList(6)):HG.flow.result(id,play)));
        if ([79,81,82,84,85,87,89].includes(id)) return go(new HG.ShelterScreen(id,()=>id===89?go(StageList(5)):HG.flow.result(id,play)));
        if ([64,68,73,78].includes(id)) return go(new HG.StormScreen(id,()=>id===78?go(StageList(4)):HG.flow.result(id,play)));
        if (id===54 || id===59) return go(new HG.NightScreen(id,()=>id===59?go(StageList(3)):HG.flow.result(id,play),play));
        if (id === 50) return go(new HG.WhaleScreen(() => go(StageList(2))));
        if (id === 26) return go(new HG.NewsScreen(() => go(new HG.ChapterEndScreen(() => go(StageList(1))))));
        if (P2_AFTER[id]) return cut2(P2_AFTER[id], () => HG.flow.result(id, play));
        return HG.flow.result(id, play);
      }
      if (id === 1) return cut('stage1Clear', new HG.directors.Stage1ClearDirector(play), () => HG.flow.result(1, play));
      const dir = new HG.directors.ModeDirector(play, 'clear');
      if (id === 3) return cut('s3Clear', dir, () => HG.flow.stageIntro(4));     // 결과 창 없이 바로 스테이지 4
      if (id === 6) return cut('s6Clear', dir, () => go(new HG.EndingScreen(() => HG.flow.stageIntro(7)))); // 프롤로그 끝 → 「3년 후」 → 2부 1장 7판 앞 컷신 (작업 지시서2. 예전: 스테이지 목록)
      cut('s' + id + 'Clear', dir, () => HG.flow.result(id, play));
    },
    // 성공 결과 창 (지시서 5 결과 창 + 리본 '스테이지 N 성공', 램프가 모두 초록). 주 = 다음 스테이지, 보조 = 스테이지 목록
    result(id, play) {
      go({
        music: true,
        enter() {
          HG.ui.clear();
          HG.ui.win(40, {
            x: 40, y: 190, w: 280, h: 230, ribbon: HG.text.clearRibbon(id), lamps: 8, lampsY: 222,
            buttons: [
              { label: HG.text.nextStage, fn: () => {
                const next = () => HG.flow.stageIntro(id + 1), place = HG.text.ch2.places[id + 1];
                if (place) go(new HG.PlaceScreen(place, play, next)); else next();
              }, kind: 'primary', y: 262 },
              { label: HG.text.pause.list, fn: () => withAssets(id, () => go(StageList(pageOfStage(id)))), kind: 'secondary', y: 334 },
            ],
          });
        },
        update(dt) { if (play) play.idle(dt); },
        draw(c) { if (play) play.drawWorld(c); else HG.scene.drawCover(c, HG.img('bg_s1_side_3')); },
      });
    },
  };
  HG.screens = { Title, StageList, Hub };

  // ---------- 시작 ----------
  go(Loading);
  requestAnimationFrame(frame);
  // 타이틀 그림은 하나만 받음: 185판을 모두 깨고 엔딩을 본 사람은 새 그림 (수정 46), 아니면 옛 그림 (새 그림이 없는 묶음에서는 옛 그림)
  if (HG.ending.done() && (!window.HG_EMBED || window.HG_EMBED.title_after_ending)) {
    const S = HG.assets.GROUPS.stage1; S[S.indexOf('bg_title_keyart')] = 'title_after_ending';
  }
  Promise.all([
    HG.assets.preload('stage1', (p) => (Loading.p = p * 0.85)),
    HG.assets.preload('list', (p) => (Loading.p = Math.max(Loading.p, 0.85 + p * 0.15))),
  ]).then(() => { go(Title()); need26().then(() => need2()); });
})();
