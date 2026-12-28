// 수정 45. 부·장 바로 가기 화면 (스테이지 선택의 첫 화면)
(function () {
  const HG = (window.HG = window.HG || {});
  const L0 = { top: 60, gap: 8, x: 14, w: 332, head: 34, pad: 14, inX: 28, inW: 304, cellGap: 6 };
  // pages = 목록 쪽 번호(main.js PAGE_FIRST와 같은 순서), h = 칸 높이
  const PARTS = [
    { pages: [0], h: 82 }, { pages: [1, 2, 3, 4, 5], h: 110 }, { pages: [6, 7, 8, 9, 10], h: 110 },
    { pages: [11, 12, 13], h: 110 }, { pages: [14, 15, 16, 17, 18], h: 110 },
  ];
  // api = { range(page) → [첫 판, 끝 판], open(id), go(page), back(), story(이야기 다시 보기), next(이어서 할 판 | null), has(page) }
  class HubScreen {
    constructor(api) { this.api = api; this.music = true; this.note = 0; }
    enter() {
      const ui = HG.ui, X = HG.text.hub, A = HG.text.aria, api = this.api; ui.clear();
      const L = ui.layer(5), cleared = new Set(HG.save.cleared());
      const count = ([a, b]) => { let n = 0; for (let i = a; i <= b; i++) if (cleared.has(i)) n++; return n; };
      ui.roundButton(L, 'back', 30, 30, 40, () => api.back(), { aria: A.back });
      HG.settingsUI.gear(L, 330, 30, 36, { back: () => HG.go(new HubScreen(api)) });
      HG.story.button(L, 286, 30, () => api.story()); // 수정 55
      this.boxes = []; let y = L0.top;
      PARTS.forEach((P, i) => {
        const rs = P.pages.map(api.range), total = rs.reduce((s, r) => s + r[1] - r[0] + 1, 0), done = rs.reduce((s, r) => s + count(r), 0);
        this.boxes.push({ y, h: P.h, name: X.parts[i], done, total, on: rs.some((r) => api.open(r[0])) });
        const n = P.pages.length, w = (L0.inW - L0.cellGap * (n - 1)) / n, by = y + L0.head, h = P.h - L0.head - L0.pad;
        P.pages.forEach((page, k) => {
          const r = rs[k], ok = api.open(r[0]), full = count(r) === r[1] - r[0] + 1, now = api.next != null && api.next >= r[0] && api.next <= r[1];
          const name = n === 1 ? X.prologue : X.chapter(k + 1), sub = now ? X.now : full ? X.done : ok ? count(r) + '/' + (r[1] - r[0] + 1) : '';
          const b = ui.el('button', 'pbtn abs', { left: L0.inX + k * (w + L0.cellGap) + 'px', top: by + 'px', width: w + 'px', height: h + 'px' }, L);
          b.setAttribute('aria-label', X.parts[i] + ' ' + name + ' ' + (ok ? sub : A.locked)); if (!ok) b.setAttribute('aria-disabled', 'true');
          ui.partCanvas(b, 0, 0, w, h, 2).paint((c) => {
            const d = ui.draw, K = ui.T.color;
            d.rr(c, 1, 1, w - 2, h - 2, 9); c.fillStyle = now ? K.gold : ok ? '#2a3563' : '#151a33'; c.fill(); c.lineWidth = 2; c.strokeStyle = now ? K.brassLight : ok ? K.brass : '#3a4266'; c.stroke();
            if (!ok) return d.icon(c, 'lock', w / 2, h / 2, 18, '#8d96bd');
            if (n === 1) { d.text(c, name + '  ' + sub, w / 2, h / 2, [15, 800], now ? K.line : K.cream, 'center'); return; }
            d.text(c, name, w / 2, h / 2 - 9, [16, 800], now ? K.line : K.cream, 'center');
            d.text(c, sub, w / 2, h / 2 + 12, [12, 800], now ? K.line : full ? '#8fe6a2' : K.brassLight, 'center');
          });
          b.addEventListener('pointerdown', () => { HG.sfx.unlock(); HG.sfx.play(ok ? 'button' : 'nope'); });
          b.addEventListener('click', (e) => { e.stopPropagation(); if (!ok) return; if (!api.has(page)) { this.note = 1.5; return; } api.go(page); });
        });
        y += P.h + L0.gap;
      });
    }
    exit() { HG.ui.clear(); }
    onBack() { this.api.back(); } // 수정 53
    update(dt) { this.note = Math.max(0, this.note - dt); }
    draw(c) {
      const d = HG.ui.draw, K = HG.ui.T.color, X = HG.text.hub;
      c.fillStyle = '#0b0d1c'; c.fillRect(0, 0, 360, 640);
      if (HG.has('bg_title')) HG.scene.drawCover(c, HG.img('bg_title'));
      c.fillStyle = d.rgba(K.dim, 0.62); c.fillRect(0, 0, 360, 640);
      d.text(c, X.title, 62, 30, 'title', K.cream, 'left');
      for (const b of this.boxes) {
        d.panel(c, L0.x, b.y, L0.w, b.h);
        d.text(c, b.name, 30, b.y + 20, [15, 800], b.on ? K.brassLight : d.rgba(K.cream, 0.6), 'left');
        if (b.on) d.text(c, b.done + ' / ' + b.total, 330, b.y + 20, [13, 800], K.cream, 'right');
      }
      if (this.note > 0) {
        c.save(); c.globalAlpha = Math.min(1, this.note / 0.25); d.rr(c, 40, 602, 280, 34, 17); c.fillStyle = 'rgba(14,20,44,0.95)'; c.fill(); c.strokeStyle = K.brassLight; c.lineWidth = 1.8; c.stroke();
        d.text(c, X.notHere, 180, 619.5, [13.5, 800], K.cream, 'center'); c.restore();
      }
    }
  }
  HG.HubScreen = HubScreen;
})();
