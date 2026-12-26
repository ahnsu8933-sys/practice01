// 5부 5장 컷신·끝 장면 (8-1 ~ 8-7). 확정·임시 표시는 js/part5ch5-text.js. 화면 틀은 js/scene/part5ch2.js의 P5SiteScreen.
(function () {
  const H = window.HG, T = H.text.p5ch5.cut;
  const { clamp } = H.p3ch1Art;
  const { bgAt } = H.p5site;
  const { P5SiteScreen, drawWide, glow } = H.p5siteCut;
  const { man, LIFT } = H.p5trumanArt;
  const site = (key, people) => (c, s, k) => { bgAt(c, key, LIFT); if (people) people(c, s, k); };
  const wide = (key, extra) => (c, s, k) => drawWide(c, key, k, (g, at) => extra && extra(g, at, s, k));
  const last = (art) => (c, s) => art(c, s, 1);

  const start = site('p5c5_village_path', (c) => { man(c, 'sol55_wave', 210, 70); man(c, 'bomi55_wave', 256, 46); });
  const wave = wide('news_truman_wave');
  const realize = site('p5c5_village_day', (c) => { man(c, 'truman55_realize', 304, 148); man(c, 'nuri55_touch', 214, 74); });
  const flower = wide('news_truman_flower');
  const hug = site('p5c5_village_day', (c) => { man(c, 'truman55_kneel', 270, 148); man(c, 'bomi55_finger_hug', 206, 56); });
  // 8-5. 낮 → 어두움, 붉은 선이 천천히 밝아짐
  const people = (c) => { man(c, 'daon51_home', 178, 78); man(c, 'sol55_gently', 226, 66); };
  const darken = (c, s, k) => { bgAt(c, 'p5c5_village_day', LIFT); c.save(); c.globalAlpha *= k; bgAt(c, 'p5c5_village_dark', LIFT); c.restore(); people(c); };
  const aim = wide('news_core_aim', (c, at, s, k) => {
    const a = at(0.671, 0.33), b = at(0.139, 0.735);
    c.save(); c.globalCompositeOperation = 'lighter'; c.lineCap = 'round';
    for (const [w, q] of [[7, 0.35], [3, 0.7], [1.2, 1]]) { c.lineWidth = w; c.strokeStyle = `rgba(255,70,80,${q * k})`; c.beginPath(); c.moveTo(a.x, a.y); c.lineTo(b.x, b.y); c.stroke(); }
    c.restore(); glow(c, b.x, b.y, 14, '255,80,80', 0.7 * k);
  });
  // 8-6. 확대는 6초에 걸쳐 이어짐
  const shield = (c, s) => drawWide(c, 'news_truman_shield', clamp((s.totalT - 0.2) / 6), (g, at) => { const p = at(0.508, 0.446); glow(g, p.x, p.y, 34, '255,205,100', 0.25 + 0.15 * Math.sin(s.totalT * 3)); });
  const white = (c, s, k) => { shield(c, s); c.fillStyle = `rgba(255,255,255,${1 - k * 0.15})`; c.fillRect(0, 0, 360, 640); };
  const shieldIn = (c, s, k) => { shield(c, s); if (s.t < 0.35) { c.fillStyle = `rgba(255,255,255,${0.85 * (1 - s.t / 0.35)})`; c.fillRect(0, 0, 360, 640); } };
  // 8-7
  const lit = site('p5c5_village_lit', (c) => { man(c, 'daon51_home', 182, 78); man(c, 'sol55_lantern_hang', 238, 72); man(c, 'bomi55_wave', 280, 46); });
  const breakCore = wide('news_core_break');
  const fallen = wide('news_truman_fallen');
  const beat = (t) => { const p = (t % 1) / 1; return Math.exp(-Math.pow((p - 0.35) / 0.13, 2)); };
  // 가슴의 빛: 2초에 걸쳐 두 번 뛴 뒤 은은하게 남음
  const heart = (still) => wide('news_truman_heart', (c, at, s) => {
    const p = at(0.462, 0.441), t = still ? 2 : s.t, b = t < 2 ? beat(t) : 0;
    glow(c, p.x, p.y, 20 + 26 * b, '255,215,110', t < 2 ? 0.1 + 0.2 * t / 2 + 0.6 * b : 0.35 + 0.1 * Math.sin(s.totalT * 4));
  });

  const seq = {
    before178: () => [{ lines: T.before178, art: start }, { t: 0.3, fade: 1, art: start }],
    before180: () => [
      { t: 4, sfx: 'swish', art: wave }, { lines: T.before180, art: wave }, { lines: T.before180Tower, sfx: 'radio', art: wave },
      { lines: T.before180Truman, sfx: 'radio', art: wave }, { lines: T.before180Sol, art: wave }, { t: 0.3, fade: 1, art: last(wave) },
    ],
    181: () => [
      { t: 0.6, art: realize }, { lines: T.after181Truman, sfx: 'radio', art: realize }, { lines: T.after181, art: realize }, { t: 0.35, fade: 1, art: realize },
    ],
    182: () => [
      { t: 5, sfx: 'chime', art: flower }, { lines: T.after182, art: flower }, { lines: T.after182Truman, sfx: 'radio', art: flower },
      { t: 1.5, art: hug }, { t: 0.35, fade: 1, art: hug },
    ],
    before183: () => [
      { t: 0.8, sfx: 'rumble', art: darken }, { t: 4, sfx: 'rumble', art: aim }, { lines: T.before183Echo, sfx: 'radio', art: aim },
      { lines: T.before183, art: aim }, { t: 0.3, fade: 1, art: last(aim) },
    ],
    183: () => [
      { t: 0.2, art: white }, { t: 1.5, art: shieldIn }, { lines: T.after183, hush: 0.4, art: shield }, { t: 1, art: shield }, { t: 0.6, fade: 1, art: shield },
    ],
    184: () => [
      { t: 1, sfx: 'chime', art: lit }, { t: 4, sfx: 'swish', art: breakCore }, { lines: T.after184Maru, sfx: 'radio', art: breakCore },
      { t: 1, art: fallen }, { lines: T.after184Bomi, art: fallen },
      { t: 2, sfx: 'tok', art: heart(false) }, { lines: T.after184Neoul, art: heart(true) }, { lines: T.after184Tower, sfx: 'radio', art: heart(true) },
      { t: 0.6, fade: 1, art: heart(true) },
    ],
  };
  H.P5Ch5Screen = class extends P5SiteScreen {
    constructor(kind, done) { super(seq[kind](), done); this.kind = kind; this.lineOpt = { echo: '#CDA6FF' }; this.music = kind === 183 ? null : kind === 'before183' ? 'crisis' : 'village'; }
    sfx() { super.sfx(); const s = this.cur(); if (s && s.hush) H.sfx.hush(s.hush); }
  };
})();
