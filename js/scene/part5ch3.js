// 5부 3장 컷신·끝 장면 (9-7 ~ 9-12). [리마스터초안]·임시 표시는 js/part5ch3-text.js. 화면 틀은 js/scene/part5ch2.js의 P5SiteScreen.
(function () {
  const H = window.HG, T = H.text.p5ch3.cut;
  const { clamp } = H.p3ch1Art;
  const { fig, bgAt } = H.p5site;
  const { P5SiteScreen, drawWide, glow, movePiece } = H.p5siteCut;
  const { drift, street } = H.p5seedArt;
  const F = 232, LIFT = 68;
  const site = (key, people) => (c, s, k) => { bgAt(c, key, LIFT); if (people) people(c, s, k); };
  const wide = (key, extra) => (c, s, k) => drawWide(c, key, k, (g, at) => extra && extra(g, at, s, k));

  const tent = site('p5c3_clinic_tent', (c) => { fig(c, 'nuri31_tent_rope', 230, F, 74); fig(c, 'daon51_home', 290, F, 82); });
  const bloom = wide('news_dandelion_bloom', (c, at, s) => drift(c, s.totalT * 2, 7, [10, 190, 350, 330], 15));
  const watch = site('p5c3_clinic_built', (c, s) => { drift(c, s.totalT, 6, [60, 60, 330, 200], 14); fig(c, 'nuri53_watch_seed', 182, F, 78); });
  const retreat = wide('news_dandelion_retreat');
  const lookUp = site('p5c3_clinic_built', (c) => fig(c, 'sol53_look_up', 250, F, 64));
  // 손 위의 새싹이 0.7초마다 살짝 흔들림
  const truman = wide('news_truman_sprout', (c, at, s) => {
    const p = (s.totalT % 0.7) / 0.7, w = p < 0.6 ? Math.sin(p / 0.6 * Math.PI * 2) : 0;
    movePiece(c, 'news_truman_sprout', at, [810, 150, 124, 112], w * 0.8, 0, w * 0.07);
  });
  // 새싹들이 1초마다 함께 밝아짐
  const lit = wide('news_dandelion_return', (c, at, s) => {
    const a = 0.5 - 0.5 * Math.cos(s.totalT * Math.PI * 2);
    for (const [fx, fy, r] of [[0.815, 0.65, 26], [0.462, 0.855, 22], [0.35, 0.83, 13], [0.745, 0.88, 13], [0.85, 0.88, 12], [0.12, 0.89, 11], [0.225, 0.89, 11], [0.03, 0.89, 10], [0.5, 0.77, 10], [0.93, 0.44, 11]]) {
      const p = at(fx, fy); glow(c, p.x, p.y, r, '255,205,90', 0.75 * a);
    }
  });
  const gather = wide('news_seeds_gather');
  const three = site('p5c3_clinic_built', (c) => {
    fig(c, 'baker53_safe', 218, 221, 42); fig(c, 'postman53_safe', 258, 221, 42); fig(c, 'elder53_safe', 294, 221, 42);
    for (const x of [24, 142, 210, 350]) street(c, 'sprout53_street', x, 236);
    fig(c, 'sol53_guard', 150, F, 60); fig(c, 'nuri53_radio', 182, F, 78);
    c.fillStyle = 'rgba(60,45,110,0.33)'; c.fillRect(0, -160, 360, 960); // 장면이 내려가도 위까지 덮음 (수정 42)
  });

  // 9-12. 간판: 걸리고 두 번 흔들리다 멈춤 → 간판 위 등이 켜짐
  function sign(c, t = 9) {
    const im = H.img('clinic53_sign'); if (!im) return;
    const h = 46, w = h * im.width / im.height, top = 190 - h, sw = t < 1.4 ? Math.sin(t / 0.7 * Math.PI * 2) * 0.13 * (1 - t / 1.4) : 0;
    c.save(); c.translate(160, top); c.rotate(sw); c.drawImage(im, -w / 2, 0, w, h); c.restore();
    const on = clamp((t - 1.4) / 0.3);
    if (on > 0) { glow(c, 160, top + 2, 44, '255,205,120', 0.6 * on); glow(c, 160, top + 1, 9, '255,240,200', 0.9 * on); }
  }
  const evening = (people, beds) => site('p5c3_clinic_evening', (c, s) => {
    if (beds) { fig(c, 'baker53_safe', 250, 221, 42); fig(c, 'elder53_safe', 285, 221, 44); }
    sign(c); people(c);
  });
  const HUNG = 0.7; // 손에 든 간판이 이때 처마로 옮겨 감. 그 뒤 누리는 빈손(nuri2_idle)
  const hang = site('p5c3_clinic_evening', (c, s) => {
    if (s.t >= HUNG) { sign(c, s.t - HUNG); fig(c, 'nuri2_idle', 196, F, 78); } else fig(c, 'nuri53_hang_sign', 196, F, 90);
    fig(c, 'sol2_idle', 236, F, 62);
  });
  const open = evening((c) => { fig(c, 'nuri2_idle', 196, F, 78); fig(c, 'sol2_idle', 236, F, 62); }, true);
  const pat = evening((c) => fig(c, 'nuri53_pat_sol', 196, F, 78), true);
  const radio = evening((c) => { fig(c, 'nuri53_radio', 196, F, 78); fig(c, 'sol2_idle', 236, F, 62); }, true);
  const last = (art) => (c, s) => art(c, s, 1);

  const seq = {
    before163: () => [{ lines: T.before163, art: tent }, { t: 0.3, fade: 1, art: tent }],
    before165: () => [
      { t: 4, art: bloom }, { lines: T.before165Echo, sfx: 'radio', art: bloom },
      { t: 0.6, art: watch }, { lines: T.before165, art: watch }, { t: 0.3, fade: 1, art: watch },
    ],
    167: () => [
      { t: 4, art: retreat }, { lines: T.after167Radio, sfx: 'radio', art: retreat },
      { t: 1, art: lookUp }, { t: 5, art: truman }, { lines: T.after167Unknown, sfx: 'radio', art: truman },
      { lines: T.after167, art: lookUp }, { t: 0.35, fade: 1, art: lookUp },
    ],
    before168: () => [{ t: 4, sfx: 'rumble', art: lit }, { lines: T.before168, art: lit }, { t: 0.3, fade: 1, art: last(lit) }],
    168: () => [
      { t: 0.8, art: three }, { lines: T.after168, art: three }, { t: 4, art: gather },
      { lines: T.after168Tower, sfx: 'radio', art: gather }, { t: 0.35, fade: 1, art: last(gather) },
    ],
    169: () => [
      { t: 2.8, sfx: 'tok', art: hang }, { t: 0.8, sfx: 'chime', art: open },
      { lines: T.after169Nuri, art: open }, { lines: T.after169Sol, art: open },
      { t: 1.2, art: pat }, { lines: T.after169Unknown, sfx: 'radio', art: pat },
      { lines: T.after169Last, art: radio }, { t: 0.6, fade: 1, art: radio },
    ],
  };
  H.P5Ch3Screen = class extends P5SiteScreen { constructor(kind, done) { super(seq[kind](), done); this.kind = kind; } };
})();
