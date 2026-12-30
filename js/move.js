// 수정 57. 기록 옮기기: 진행 기록을 코드(글자)로 내보내고, 다른 휴대폰·앱에서 넣어 합침
// 합치는 법: 깬 판·도장은 모두 더하고, 도구는 많은 쪽. 어느 쪽 기록도 줄지 않음. 설정(소리 크기 등)은 옮기지 않음
(function () {
  const HG = (window.HG = window.HG || {});
  const K = { cleared: 'hg_v2_cleared', bag: 'hg_v2_bag', daily: 'hg_v2_daily', ending: 'hg_v2_endingSeen', people: 'hg_v2_p2IntroSeen', fails: 'hg_v2_fails', rules: 'hg_rules_seen' };
  const HEAD = 'HG1', LAST = 185, TOOLS = ['wrench', 'pump', 'shuffle'];
  const read = (k, d) => { try { const o = JSON.parse(localStorage.getItem(k) || 'null'); return o && typeof o === 'object' ? o : d; } catch (e) { return d; } };
  const flag = (k) => { try { return localStorage.getItem(k) === '1'; } catch (e) { return false; } };
  const ids = (a) => [...new Set(Array.isArray(a) ? a : [])].filter((n) => Number.isInteger(n) && n >= 1 && n <= LAST).sort((a, b) => a - b);
  const days = (a) => [...new Set(Array.isArray(a) ? a : [])].filter((x) => /^\d{4}-\d\d-\d\d$/.test(x)).sort();
  // 날짜들 ↔ 첫날부터의 날 수 간격 (도장이 많아도 코드가 짧게)
  const D0 = Date.UTC(2026, 0, 1), DAY = 864e5;
  const pack = (a) => { let p = 0; return days(a).map((x) => { const n = Math.round((Date.parse(x) - D0) / DAY), d = n - p; p = n; return d; }).join(' '); };
  const unpack = (s) => { let p = 0; return String(s || '').split(' ').filter(Boolean).slice(0, 5000).map((d) => { p += +d || 0; return new Date(D0 + p * DAY).toISOString().slice(0, 10); }); };
  // 보상을 받은 날은 거의 도장 찍은 날 안에 있으므로, 도장 가운데 몇 번째인지만 적음 (도장 300개도 2,000자 안으로)
  const paidOf = (d) => { const s = days(d.stamps), p = days(d.paid); if (!p.every((x) => s.includes(x))) return { p: pack(p) }; const b = new Uint8Array(Math.ceil(s.length / 8)); s.forEach((x, i) => { if (p.includes(x)) b[i >> 3] |= 1 << (i & 7); }); return { q: btoa(String.fromCharCode(...b)) }; };
  const unpaid = (o, s) => { if (o.q == null) return days(unpack(o.p)); const b = atob(o.q); return s.filter((_, i) => (b.charCodeAt(i >> 3) >> (i & 7)) & 1); };
  const num = (x, max) => Math.max(0, Math.min(max, Math.floor(+x) || 0));
  const bits = (a) => { const b = new Uint8Array(24); for (const n of a) b[(n - 1) >> 3] |= 1 << ((n - 1) & 7); return btoa(String.fromCharCode(...b)); };
  const unbits = (s) => { const b = atob(s), o = []; for (let i = 0; i < LAST; i++) if (b.charCodeAt(i >> 3) >> (i & 7) & 1) o.push(i + 1); return o; };
  function sum(s) { let h = 0x811c9dc5; for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 0x01000193) >>> 0; return h.toString(36).padStart(7, '0'); }

  function make() {
    const b = read(K.bag, {}), d = read(K.daily, {}), f = read(K.fails, {}), n = b.n || {};
    const o = { c: bits(ids(HG.save.cleared())), b: TOOLS.map((t) => num(n[t], 9)), f: b.first ? 1 : 0, h: bits(ids(b.cheer)), s: pack(d.stamps), ...paidOf(d), t: d.today || 0,
      e: HG.ending.seen() ? 1 : 0, i: flag(K.people) ? 1 : 0, x: f, r: Object.keys(read(K.rules, {})) };
    const body = btoa(unescape(encodeURIComponent(JSON.stringify(o)))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
    return HEAD + '.' + body + '.' + sum(body);
  }
  // 코드 → 기록. 맞지 않으면 null (카카오톡이 끼워 넣은 줄바꿈·빈칸과 앞뒤의 다른 글은 괜찮음)
  function parse(text) {
    const m = String(text).replace(/\s+/g, '').match(/HG1\.([\w-]+)\.([0-9a-z]{7})/); if (!m || sum(m[1]) !== m[2]) return null;
    try {
      const o = JSON.parse(decodeURIComponent(escape(atob(m[1].replace(/-/g, '+').replace(/_/g, '/'))))), x = {};
      for (const k in o.x || {}) if (+k >= 1 && +k <= LAST && num(o.x[k], 99)) x[+k] = num(o.x[k], 99);
      return { cleared: ids(unbits(o.c)), bag: TOOLS.map((t, i) => num((o.b || [])[i], 9)), first: !!o.f, cheer: ids(unbits(o.h)), stamps: days(unpack(o.s)), paid: unpaid(o, days(unpack(o.s))), today: o.t && typeof o.t === 'object' ? o.t : null,
        ending: !!o.e, people: !!o.i, fails: x, rules: (Array.isArray(o.r) ? o.r : []).filter((s) => typeof s === 'string' && s.length < 60 && s !== '__proto__') };
    } catch (e) { return null; }
  }
  // 합쳐서 저장. 저장이 막힌 곳이면 false
  function merge(r) {
    const mine = ids(HG.save.cleared()), all = ids(mine.concat(r.cleared)), b = read(K.bag, {}), n = b.n || {}, d = read(K.daily, {}), f = read(K.fails, {}), seen = read(K.rules, {});
    for (const k of r.rules) seen[k] = seen[k] || true;
    for (const k in r.fails) f[k] = Math.max(num(f[k], 99), r.fails[k]); for (const id of all) delete f[id];
    const t = d.today, idle = !t || !(t.clear || (t.got || []).some(Boolean));
    const today = r.today && (!t || t.day < r.today.day || (t.day === r.today.day && idle)) ? r.today : t || null;
    const put = {
      [K.cleared]: JSON.stringify(all),
      [K.bag]: JSON.stringify({ n: Object.fromEntries(TOOLS.map((k, i) => [k, Math.max(num(n[k], 9), r.bag[i])])), first: !!b.first || r.first, cheer: ids(ids(b.cheer).concat(r.cheer)), fail: b.fail && !all.includes(b.fail.id) ? b.fail : { id: 0, n: 0 } }),
      [K.daily]: JSON.stringify({ today, stamps: days((d.stamps || []).concat(r.stamps)), paid: days((d.paid || []).concat(r.paid)) }),
      [K.fails]: JSON.stringify(f), [K.rules]: JSON.stringify(seen),
    };
    if (r.ending) put[K.ending] = '1'; if (r.people) put[K.people] = '1';
    const old = {};
    try { for (const k in put) { old[k] = localStorage.getItem(k); localStorage.setItem(k, put[k]); } return { all: all.length, more: all.length - mine.length }; }
    catch (e) { try { for (const k in old) old[k] == null ? localStorage.removeItem(k) : localStorage.setItem(k, old[k]); } catch (x) { /* 무시 */ } return false; }
  }
  async function copy(text) {
    try { await navigator.clipboard.writeText(text); return true; } catch (e) { /* 카카오톡 등에서 막히면 아래로 */ }
    const a = document.createElement('textarea'); a.value = text; a.readOnly = true; Object.assign(a.style, { position: 'fixed', left: '0', top: '0', opacity: '0', userSelect: 'text', webkitUserSelect: 'text' });
    document.body.append(a); a.select(); a.setSelectionRange(0, text.length); let ok = false; try { ok = document.execCommand('copy'); } catch (e) { /* 무시 */ } a.remove(); return ok;
  }

  // ---------- 창 ----------
  const Z = 72, T = () => HG.text.settings.move;
  const note = (box, y, h) => { const el = HG.ui.el('div', 'txt abs', { left: '50px', width: '260px', top: y + 'px', minHeight: h + 'px', textAlign: 'center', fontSize: '14px', lineHeight: '20px', wordBreak: 'keep-all', whiteSpace: 'pre-line' }, box); el.setAttribute('role', 'status'); return el; };
  // 글자를 고르고 붙여 넣을 수 있는 칸 (게임 전체는 글자 고르기를 막아 둠)
  function area(box, y, h, value, ro) {
    const K2 = HG.ui.T.color, a = HG.ui.el('textarea', 'abs clickable', { left: '50px', top: y + 'px', width: '260px', height: h + 'px', padding: '8px', resize: 'none', borderRadius: '8px', border: '2px solid ' + K2.brassDark, background: '#0c1128', color: K2.cream,
      font: '16px monospace', lineHeight: '20px', wordBreak: 'break-all', userSelect: 'text', webkitUserSelect: 'text', webkitTouchCallout: 'default', touchAction: 'pan-y', outline: 'none' }, box);
    a.value = value || ''; a.readOnly = !!ro; a.spellcheck = false; a.autocapitalize = 'off'; a.setAttribute('autocomplete', 'off'); return a;
  }
  function open() {
    const t = T(), ui = HG.ui, code = make(), n = HG.save.cleared().length;
    const L = ui.win(Z, { x: 30, y: 130, w: 300, h: 380, ribbon: t.title, back: () => L.close(), buttons: [
      { label: t.copy, y: 314, h: 52, w: 230, kind: 'primary', icon: false, fn: async () => { const ok = await copy(code); if (!ok) { a.focus(); a.select(); a.setSelectionRange(0, code.length); } say.textContent = ok ? t.copied : t.copyHand; } },
      { label: t.put, y: 376, h: 46, w: 230, kind: 'secondary', fn: () => { L.close(); openPut(); } },
      { label: HG.text.settings.close, y: 436, h: 42, w: 130, kind: 'secondary', fn: () => L.close() },
    ] });
    note(L.box, 156, 40).textContent = t.what(n);
    const a = area(L.box, 206, 52, code, true); a.setAttribute('aria-label', t.code);
    const say = note(L.box, 266, 40); return L;
  }
  function openPut() {
    const t = T(), L = HG.ui.win(Z, { x: 30, y: 70, w: 300, h: 330, ribbon: t.put, back: () => L.close(), buttons: [
      { label: t.merge, y: 270, h: 52, w: 230, kind: 'primary', icon: false, fn: () => {
        const r = parse(a.value); if (!r) { say.textContent = t.wrong; say.style.color = '#ff9a8c'; return HG.sfx.play('nope'); }
        const got = merge(r); if (!got) { say.textContent = t.blocked; say.style.color = '#ff9a8c'; return; }
        a.blur(); L.close(); const D = HG.ui.win(Z, { x: 40, y: 200, w: 280, h: 200, ribbon: t.title, msg: t.done(got.all, got.more), msgY: 236, buttons: [{ label: t.ok, y: 326, h: 50, w: 180, kind: 'primary', icon: false, fn: () => setTimeout(() => location.reload(), 80) }] });
        return D; // 뒤로 가기로 닫으면 js/back.js가 방문 기록을 되돌리느라 바로 한 새로 고침이 취소되므로 잠깐 뒤에 엶
      } },
      { label: HG.text.settings.close, y: 336, h: 44, w: 130, kind: 'secondary', fn: () => L.close() },
    ] });
    note(L.box, 94, 40).textContent = t.how;
    const a = area(L.box, 142, 76, ''); a.placeholder = 'HG1.…'; a.setAttribute('aria-label', t.code);
    const say = note(L.box, 226, 40); return L;
  }
  HG.move = { make, parse, merge, open };
})();
