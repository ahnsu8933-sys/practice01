// 수정 55. 이야기 다시 보기: 장 고르기 → 장면 고르기 → 장면 (또는 이어 보기)
// 실제로 깬 판의 장면만 열림 (시험용 unlockAll과 상관없음). 판 처음·끝의 짧은 말은 넣지 않음
(function () {
  const HG = (window.HG = window.HG || {});
  const PARTS = [{ pages: [0], h: 82 }, { pages: [1, 2, 3, 4, 5], h: 110 }, { pages: [6, 7, 8, 9, 10], h: 110 }, { pages: [11, 12, 13], h: 110 }, { pages: [14, 15, 16, 17, 18], h: 110 }]; // hub.js와 같음

  // ---------- 장면 목록 ----------
  // 한 장면 = { id(판), at('before'|'after'), make(done) → 화면, label?, face? }
  const cut = (name, dir, done) => { const s = new HG.CutsceneScreen(HG.cutscenes[name], dir, () => { if (dir.finish) dir.finish(); done(); }); s.music = true; return s; };
  const fresh = (id) => { const p = HG.flow.makePlay(id, false, true); p.story = true; return p; }; // 장면 뒤에 깔리는 판 (숫자·도구는 안 그림)
  const unlocked = () => { const p = fresh(1); for (const row of p.board.grid) for (const k of row) k.lock = 0; return p; }; // 1판 뒤: 자물쇠가 다 풀린 모습
  const cut2 = (name) => (done) => cut(name, new HG.directors.P2CutDirector(name), done);
  const LIST = [];
  const add = (id, at, make, more) => LIST.push(Object.assign({ id, at, make }, more));
  const before = (C, ids) => ids.forEach((id) => add(id, 'before', (done) => new HG[C]('before' + id, done)));
  const after = (C, ids) => ids.forEach((id) => add(id, 'after', (done) => new HG[C](id, done)));
  const start = (C, id, kind) => add(id, 'before', (done) => new HG[C](kind, done));
  // 프롤로그
  const F = { 1: 'garam_face_grin', 2: 'garam_face_grin', 3: 'taesan_face_gentle', 4: 'nuri_face_calm', 5: 'han_face_bittersweet', 6: 'haram_face_smile' };
  add(1, 'before', (done) => cut('opening', new HG.directors.OpeningDirector(), done), { label: () => HG.text.story.opening, face: 'taesan_face_wink' });
  for (let n = 1; n <= 6; n++) {
    add(n, 'before', (done) => cut(n === 1 ? 'stage1Start' : 's' + n + 'Start', n === 1 ? new HG.directors.Stage1StartDirector(fresh(1)) : new HG.directors.ModeDirector(fresh(n), 'start'), done), { face: F[n] });
    add(n, 'after', (done) => cut(n === 1 ? 'stage1Clear' : 's' + n + 'Clear', n === 1 ? new HG.directors.Stage1ClearDirector(unlocked()) : new HG.directors.ModeDirector(fresh(n), 'clear'), done), { face: F[n] });
  }
  add(6, 'after', (done) => new HG.EndingScreen(done), { label: () => HG.text.story.later, face: 'haram_face_tearful' });
  // 2부
  for (const n of [7, 8, 9, 10]) add(n, 'before', cut2('p2_' + n));
  for (const n of [11, 17, 20, 24]) add(n, 'after', cut2('p2_' + n + 'after'));
  add(26, 'after', (done) => new HG.NewsScreen(done));
  add(50, 'after', (done) => new HG.WhaleScreen(done));
  for (const n of [51, 55]) start('NightScreen', n, n);
  for (const n of [54, 59]) add(n, 'after', (done) => new HG.NightScreen(n, done, fresh(n)));
  for (const n of [60, 65, 69]) start('StormScreen', n, n);
  after('StormScreen', [64, 68, 73, 78]);
  start('ShelterScreen', 79, 'start'); after('ShelterScreen', [79, 81, 82, 84, 85, 87, 89]);
  // 3부
  start('P3Ch1Screen', 90, 'start'); before('P3Ch1Screen', [92, 100]); after('P3Ch1Screen', [91, 94, 96, 97, 99, 100]);
  before('P3Ch2Screen', [101, 104, 107]); after('P3Ch2Screen', [103, 106, 108]);
  before('P3Ch3Screen', [109, 112]); after('P3Ch3Screen', [111, 114, 117]);
  before('P3Ch4Screen', [118, 120, 123]); after('P3Ch4Screen', [119, 122, 125]);
  before('P3Ch5Screen', [126]); after('P3Ch5Screen', [128, 130, 132]);
  // 4부
  before('P4Ch1Screen', [133]); after('P4Ch1Screen', [137]);
  before('P4Ch2Screen', [138, 140, 144]); after('P4Ch2Screen', [139, 141, 143, 145]);
  before('P4Ch3Screen', [146]); after('P4Ch3Screen', [148]);
  // 5부
  before('P5Ch1Screen', [149, 151, 154]); after('P5Ch1Screen', [153, 155]);
  before('P5Ch2Screen', [156, 158, 161]); after('P5Ch2Screen', [160, 161, 162]);
  before('P5Ch3Screen', [163, 165, 168]); after('P5Ch3Screen', [167, 168, 169]);
  before('P5Ch4Screen', [170, 172, 176]); after('P5Ch4Screen', [174, 176, 177]);
  before('P5Ch5Screen', [178, 180, 183]); after('P5Ch5Screen', [181, 182, 183, 184]);
  add(185, 'after', (done) => new HG.FinalEndingScreen({ replay: true, done }), { label: () => HG.text.story.ending, ending: true });
  // 나오는 순서대로 (같은 판이면 앞 → 뒤, 그 안에서는 적은 순서)
  LIST.forEach((s, i) => { s.key = s.id * 1000 + (s.at === 'after' ? 500 : 0) + i / 1000; });
  LIST.sort((a, b) => a.key - b.key);

  function seen(s) {
    if (s.ending) return HG.ending.seen();
    const c = HG.save.cleared();
    return c.includes(s.id) || (s.at === 'before' && s.id > 1 && c.includes(s.id - 1)); // 앞 장면: 바로 앞 판을 깼으면
  }
  const label = (s) => (s.label ? s.label() : HG.text.story[s.at](s.id));

  // ---------- 그림 ----------
  function book(c, x, y, s, col) {
    c.save(); c.translate(x, y); c.lineWidth = s * 0.1; c.strokeStyle = col; c.lineJoin = 'round';
    for (const m of [-1, 1]) { c.beginPath(); c.moveTo(0, -s * 0.26); c.quadraticCurveTo(m * s * 0.22, -s * 0.42, m * s * 0.46, -s * 0.3); c.lineTo(m * s * 0.46, s * 0.28); c.quadraticCurveTo(m * s * 0.22, s * 0.16, 0, s * 0.34); c.closePath(); c.stroke(); }
    c.restore();
  }
  // 단추 안에 그림을 덧그림 (눌러도 함께 움직임)
  function iconButton(L, x, y, dia, paint, fn, aria) {
    const b = HG.ui.roundButton(L, null, x, y, dia, fn, { aria }), box = Math.max(HG.ui.T.touch, dia);
    HG.ui.partCanvas(b, 0, 0, box, box, 0).paint((c) => paint(c, box / 2, box / 2));
    return b;
  }
  function tile(L, x, y, w, h, aria, ok, fn, paint) {
    const ui = HG.ui, b = ui.el('button', 'pbtn abs', { left: x + 'px', top: y + 'px', width: w + 'px', height: h + 'px' }, L);
    b.setAttribute('aria-label', aria); if (!ok) b.setAttribute('aria-disabled', 'true');
    ui.partCanvas(b, 0, 0, w, h, 2).paint(paint);
    b.addEventListener('pointerdown', () => { HG.sfx.unlock(); HG.sfx.play(ok ? 'button' : 'nope'); });
    b.addEventListener('click', (e) => { e.stopPropagation(); if (ok) fn(); });
    return b;
  }

  // ---------- 장 고르기 ----------
  // 프롤로그는 「3년 후」 칸의 얼굴이 2~6판 묶음에 있어서 6판까지의 그림을 받고 엶
  // api = { pageOf(판), has(쪽), title(쪽), draw(c, 쪽, 어둡기), first(쪽), hub() }
  class StoryScreen {
    constructor(api) { this.api = api; this.music = true; this.note = 0; }
    enter() {
      const ui = HG.ui, X = HG.text.story, A = HG.text.aria, api = this.api; ui.clear();
      const L = ui.layer(5); ui.roundButton(L, 'back', 30, 30, 40, () => api.hub(), { aria: A.back });
      this.boxes = []; let y = 60;
      PARTS.forEach((P, i) => {
        const info = P.pages.map((p) => { const all = LIST.filter((s) => api.pageOf(s.id) === p); return { p, all: all.length, n: all.filter(seen).length }; });
        const n = info.length, w = (304 - 6 * (n - 1)) / n, h = P.h - 48, name = HG.text.hub.parts[i];
        this.boxes.push({ y, h: P.h, name, on: info.some((q) => q.n) });
        info.forEach((q, k) => {
          const ok = q.n > 0, count = q.n + ' / ' + q.all;
          tile(L, 28 + k * (w + 6), y + 34, w, h, name + ' ' + (n === 1 ? '' : HG.text.hub.chapter(k + 1) + ' ') + (ok ? count : A.locked), ok,
            () => { if (!api.has(q.p)) { this.note = 1.5; return; } HG.flow.withAssets(q.p ? api.first(q.p) : 6, () => HG.go(new SceneListScreen(api, q.p))); }, (c) => {
              const d = ui.draw, K = ui.T.color;
              d.rr(c, 1, 1, w - 2, h - 2, 9); c.fillStyle = ok ? '#2a3563' : '#151a33'; c.fill(); c.lineWidth = 2; c.strokeStyle = ok ? K.brass : '#3a4266'; c.stroke();
              if (!ok) return d.icon(c, 'lock', w / 2, h / 2, 18, '#8d96bd');
              const col = q.n === q.all ? '#8fe6a2' : K.brassLight;
              if (n === 1) { d.text(c, X.scenes(count), w / 2, h / 2, [15, 800], q.n === q.all ? K.cream : K.brassLight, 'center'); return; }
              d.text(c, HG.text.hub.chapter(k + 1), w / 2, h / 2 - 9, [16, 800], K.cream, 'center'); d.text(c, count, w / 2, h / 2 + 12, [12, 800], col, 'center');
            });
        });
        y += P.h + 8;
      });
    }
    exit() { HG.ui.clear(); }
    onBack() { this.api.hub(); }
    update(dt) { this.note = Math.max(0, this.note - dt); }
    draw(c) {
      const d = HG.ui.draw, K = HG.ui.T.color;
      c.fillStyle = '#0b0d1c'; c.fillRect(0, 0, 360, 640);
      if (HG.has('bg_title')) HG.scene.drawCover(c, HG.img('bg_title'));
      c.fillStyle = d.rgba(K.dim, 0.62); c.fillRect(0, 0, 360, 640);
      d.text(c, HG.text.story.title, 62, 30, 'title', K.cream, 'left');
      for (const b of this.boxes) { d.panel(c, 14, b.y, 332, b.h); d.text(c, b.name, 30, b.y + 20, [15, 800], b.on ? K.brassLight : d.rgba(K.cream, 0.6), 'left'); }
      if (this.note > 0) {
        c.save(); c.globalAlpha = Math.min(1, this.note / 0.25); d.rr(c, 40, 602, 280, 34, 17); c.fillStyle = 'rgba(14,20,44,0.95)'; c.fill(); c.strokeStyle = K.brassLight; c.lineWidth = 1.8; c.stroke();
        d.text(c, HG.text.hub.notHere, 180, 619.5, [13.5, 800], K.cream, 'center'); c.restore();
      }
    }
  }

  // ---------- 장면 고르기 ----------
  class SceneListScreen {
    constructor(api, page) { this.api = api; this.page = page; this.music = true; }
    enter() {
      const ui = HG.ui, X = HG.text.story, A = HG.text.aria, d = ui.draw, K = ui.T.color; ui.clear();
      const L = ui.layer(5), list = LIST.filter((s) => this.api.pageOf(s.id) === this.page), open = list.filter(seen);
      ui.roundButton(L, 'back', 30, 30, 40, () => this.onBack(), { aria: A.back });
      ui.button(L, X.all, 180, 78, () => this.play(open), 280, { kind: 'primary', h: 54 });
      const tight = list.length > 12, H = tight ? 86 : 112, row = tight ? 95 : 124, dia = tight ? 46 : 58; // 프롤로그만 다섯 줄
      list.forEach((s, i) => {
        const ok = seen(s), name = label(s), who = (HG.stages[s.id] || {}).who || 'daon';
        tile(L, 22 + (i % 3) * 108, (tight ? 150 : 156) + Math.floor(i / 3) * row, 100, H, name + (ok ? '' : ' ' + A.locked), ok, () => this.play([s]), (c) => {
          d.rr(c, 0, 0, 100, H, 11); c.fillStyle = ok ? 'rgba(30,40,80,.94)' : 'rgba(16,20,40,.92)'; c.fill(); c.lineWidth = 2; c.strokeStyle = ok ? K.brass : '#3a4266'; c.stroke();
          const fy = tight ? 32 : 44;
          if (!ok) d.icon(c, 'lock', 50, fy, 26, '#8d96bd'); else if (s.face) HG.p2.drawFace(c, null, s.face, 50, fy, dia, false); else HG.p2.drawFace(c, who, 1, 50, fy, dia, false);
          d.text(c, ok ? name : X.locked, 50, H - (tight ? 15 : 20), [tight ? 14 : 15, 800], ok ? K.cream : '#8d96bd', 'center');
        });
      });
    }
    // 고른 장면을 차례로 보여 주고 이 화면으로 돌아옴. 도중에 × 또는 뒤로 가기로 그만 볼 수 있음
    play(list) {
      const home = () => { HG.sfx.engineOff(0.3); HG.sfx.humOff(0.3); HG.sfx.music.want('title'); HG.go(new SceneListScreen(this.api, this.page)); };
      const run = (i) => {
        const s = list[i]; if (!s) return home();
        const show = () => {
          let over = false; const end = (fn) => () => { if (!over) { over = true; fn(); } };
          const scr = s.make(end(() => run(i + 1))), quit = end(() => { if ('ended' in scr) scr.ended = true; home(); });
          scr.onBack = quit; HG.go(scr); addQuit(quit);
        };
        HG.flow.withAssets(s.id, () => (s.ending ? HG.flow.withEnding(show) : show()));
      };
      run(0);
    }
    onBack() { HG.go(new StoryScreen(this.api)); }
    exit() { HG.ui.clear(); }
    update() {}
    draw(c) {
      const d = HG.ui.draw, K = HG.ui.T.color, t = this.api.title(this.page), i = PARTS.findIndex((P) => P.pages.includes(this.page));
      this.api.draw(c, this.page, 0.5);
      if (i > 0) d.text(c, HG.text.hub.parts[i], 62, 20, [12, 800], K.brassLight, 'left');
      d.text(c, t, 62, i > 0 ? 40 : 30, 'title', K.cream, 'left', 280);
    }
  }
  // 장면 위 왼쪽 위의 작은 × (장면 화면의 층과 따로)
  function addQuit(fn) {
    const L = HG.ui.layer(45), K = HG.ui.T.color, b = iconButton(L, 24, 24, 32, (c, x, y) => {
      c.lineWidth = 3; c.lineCap = 'round'; c.strokeStyle = K.cream;
      for (const m of [-1, 1]) { c.beginPath(); c.moveTo(x - 5.5, y - 5.5 * m); c.lineTo(x + 5.5, y + 5.5 * m); c.stroke(); }
    }, fn, HG.text.story.quit);
    b.style.opacity = 0.85;
  }

  HG.story = {
    LIST, seen,
    open: (api) => HG.go(new StoryScreen(api)),
    // 부·장 화면의 책 단추
    button: (L, x, y, fn) => iconButton(L, x, y, 36, (c, cx, cy) => book(c, cx, cy, 19, HG.ui.T.color.cream), fn, HG.text.story.title),
  };
})();
