// 도구 창고 (수정 49): 7판부터 렌치·펌프·섞기 개수가 판이 바뀌어도 이어짐. 프롤로그(1~6판)는 예전 방식 그대로
// 저장 이름 hg_v2_bag. 「진행 기록 지우기」를 하면 함께 지워짐
(function () {
  const HG = (window.HG = window.HG || {});
  const KEY = 'hg_v2_bag', LIST = ['wrench', 'pump', 'shuffle'];
  const CFG = HG.bagCfg = {
    from: 7,            // 이 판부터 창고를 씀
    max: 9,             // 종류마다 모을 수 있는 개수
    perStage: 1,        // 한 판에 종류마다 쓸 수 있는 횟수
    leftRate: 0.5,      // 렌치: 이동을 이만큼 이상 남기고 이김
    chain: 8,           // 펌프: 한 번 움직여 이만큼 연속
    cheerFails: 3,      // 응원 선물: 같은 판에서 연속으로 진 횟수
    ends: [26, 50, 59, 78, 89, 100, 108, 117, 125, 132, 137, 145, 148, 155, 162, 169, 177, 185], // 장의 마지막 판 → 섞기
  };
  const int = (x) => Math.max(0, Math.min(CFG.max, Math.floor(+x) || 0));
  let mem = null; // 저장이 막힌 곳에서는 이번 실행 동안만
  function load() {
    if (mem) return mem;
    let o = null;
    try { o = JSON.parse(localStorage.getItem(KEY) || 'null'); } catch (e) { /* 깨진 값·막힌 곳 */ }
    o = o && typeof o === 'object' ? o : {};
    const n = o.n || {}, f = o.fail || {};
    return (mem = { n: { wrench: int(n.wrench), pump: int(n.pump), shuffle: int(n.shuffle) }, first: !!o.first, cheer: Array.isArray(o.cheer) ? o.cheer : [], fail: { id: +f.id || 0, n: +f.n || 0 } });
  }
  function store() { try { localStorage.setItem(KEY, JSON.stringify(mem)); } catch (e) { /* 저장 불가 환경 */ } }
  // 하나 넣기 → 보여 줄 줄. 가득 차 있으면 full
  function put(tool, why, who) { const n = load().n, full = n[tool] >= CFG.max; if (!full) n[tool]++; return { tool, why, who, full, now: n[tool] }; }

  HG.bag = {
    LIST,
    counts: () => Object.assign({}, load().n),
    take(tool) { const n = load().n; if (n[tool] <= 0) return false; n[tool]--; store(); return true; },
    add(tool) { const r = put(tool); store(); return !r.full; }, // 오늘의 임무 보상. 가득 차 있으면 false
    giveBack(tool) { const n = load().n; n[tool] = Math.min(CFG.max, n[tool] + 1); store(); },
    // 첫 선물 (평생 한 번)
    first() { const b = load(); if (b.first) return []; b.first = true; const out = LIST.map((t) => put(t, 'first')); store(); return out; },
    // 이김. fresh = 이 판을 처음 깸, left = 남은 이동 비율, chain = 이 판의 가장 긴 연속
    win(id, fresh, left, chain) {
      const b = load(); b.fail = { id: 0, n: 0 }; const out = [];
      if (fresh && id >= CFG.from) {
        if (left >= CFG.leftRate) out.push(put('wrench', 'left'));
        if (chain >= CFG.chain) out.push(put('pump', 'chain'));
        if (CFG.ends.includes(id)) out.push(put('shuffle', 'chapter', HG.stages[id] && HG.stages[id].who));
      }
      store(); return out;
    },
    // 짐. 같은 판에서 3번 연속이면 렌치 (아직 못 깬 판, 판마다 한 번)
    fail(id) {
      const b = load(); if (id < CFG.from) { b.fail = { id: 0, n: 0 }; store(); return []; } // 프롤로그에서 져도 다른 판에서 진 것
      b.fail = b.fail.id === id ? { id, n: b.fail.n + 1 } : { id, n: 1 };
      const out = [];
      if (b.fail.n >= CFG.cheerFails && !b.cheer.includes(id) && HG.save.cleared().indexOf(id) < 0) { b.cheer.push(id); out.push(put('wrench', 'cheer')); }
      store(); return out;
    },
  };

  // ---------- 창 (선물 · 얻는 법) ----------
  const ICON = { wrench: 'wrench', pump: 'steam', shuffle: 'shuffle' };
  // rows: [{ tool, who, title, text }]
  function show({ ribbon, rows, note, btn, glow }) {
    return new Promise((done) => {
      const ui = HG.ui, K = ui.T.color, f = ui.font, x = 16, w = 328, px = x + 20, tx = px + 58, tw = x + w - 18 - tx;
      const put1 = (box, left, top, width, font, lh, color, s, align) => { const e = ui.el('div', 'txt abs', { left: left + 'px', top: top + 'px', width: width + 'px', font: font + 'px ' + f, lineHeight: lh + 'px', color, textAlign: align || 'left', wordBreak: 'keep-all' }, box, s); return Math.max(lh, (e && e.offsetHeight) || lh); };
      const draw = (box, y0) => {
        let y = y0 + 32;
        for (const r of rows) {
          ui.partCanvas(box, px, y, 46, 46, 8).paint((c) => {
            if (r.who && HG.p2) { HG.p2.drawFace(c, r.who, 1, 23, 23, 44, false); ui.draw.roundButton(c, 38, 38, 22, { icon: ICON[r.tool] }); }
            else ui.draw.roundButton(c, 23, 23, 44, { icon: ICON[r.tool] });
          });
          let h = put1(box, tx, y, tw, '900 18', 23, '#ffe69a', r.title);
          h += 2 + put1(box, tx, y + h + 2, tw, '700 15', 21, K.cream, r.text);
          y += Math.max(50, h) + 14;
        }
        if (note) {
          ui.el('div', 'abs', { left: px + 'px', top: y - 2 + 'px', width: w - 40 + 'px', height: '1px', background: ui.draw.rgba(K.brassLight, 0.35) }, box);
          y += 8; y += put1(box, px, y, w - 40, '700 14', 20, K.brassLight, note, 'center') + 8;
        }
        return y - y0;
      };
      const probe = ui.el('div', 'abs', { left: 0, top: 0, width: '360px', visibility: 'hidden' }, document.getElementById('ui'));
      const h = draw(probe, 0) + 66, y = Math.round(320 - h / 2); probe.remove();
      let closed = false;
      const L = ui.win(60, { x, y, w, h, ribbon, buttons: [{ label: btn, kind: 'primary', icon: false, y: y + h - 62, h: 46, w: 200, fn: () => { if (closed) return; closed = true; HG.sfx.play('button'); L.close(); done(); } }] });
      draw(L.box, y);
      if (glow) { HG.sfx.play('chime'); HG.haptic.play('make'); }
    });
  }
  const X = () => HG.text.bag, NAME = (t) => HG.text.aria.tool[t];
  HG.bagUI = {
    // 받은 선물 (없으면 바로 넘어감)
    gift(list) {
      if (!list.length) return Promise.resolve();
      const first = list[0].why === 'first', allFull = list.every((g) => g.full); // 수정 52: 하나도 못 넣었으면 다른 제목·단추
      return show({
        ribbon: first ? X().firstTitle : allFull ? X().fullTitle : X().giftTitle, btn: allFull ? X().fullOk : X().take, glow: true, note: first ? X().firstNote : null,
        rows: list.map((g) => ({ tool: g.tool, who: g.who, title: first ? NAME(g.tool) + ' 1개' : g.full ? NAME(g.tool) : X().got(NAME(g.tool), g.now), text: (first ? X().use[g.tool] : X().why[g.why](g.who)) + (g.full ? ' ' + X().full(CFG.max) : '') })),
      });
    },
    // 얻는 법
    how: () => show({ ribbon: X().howTitle, btn: X().ok, note: X().howNote(CFG.cheerFails), rows: LIST.map((t) => ({ tool: t, title: NAME(t), text: X().how[t](CFG) })) }),
  };
})();
