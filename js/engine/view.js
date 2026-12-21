// 퍼즐판 그리기와 입력(밀기·두 번 눌러 바꾸기). 판은 화면 흔들림을 받지 않는다.
(function () {
  const HG = (window.HG = window.HG || {});

  // 그림을 (cx,cy) 가운데에 w×h 상자 안에 비율 지켜 그리기
  function drawFit(ctx, im, cx, cy, w, h, rot, alpha) {
    if (!im) return;
    let iw = im.width, ih = im.height;
    if (rot && Math.abs(Math.sin(rot)) > 0.5) { const t = iw; iw = ih; ih = t; }
    const k = Math.min(w / iw, h / ih);
    ctx.save();
    ctx.translate(cx, cy);
    if (rot) ctx.rotate(rot);
    if (alpha != null) ctx.globalAlpha *= alpha;
    const dw = im.width * k, dh = im.height * k;
    ctx.drawImage(HG.scene.small(im, dw), -dw / 2, -dh / 2, dw, dh);
    ctx.restore();
  }

  function blockImage(b) {
    if (!b.sp) return { name: 'block_' + b.color + (b.sel ? '_selected' : ''), rot: 0 };
    if (b.sp === 'steam_h') return b.active ? { name: 'special_steam_v_active', rot: -Math.PI / 2 } : { name: 'special_steam_h', rot: 0 };
    if (b.sp === 'steam_v') return b.active ? { name: 'special_steam_v_active', rot: 0 } : { name: 'special_steam_h', rot: Math.PI / 2 };
    return { name: 'special_' + b.sp + (b.active ? '_active' : ''), rot: 0 };
  }
  const DEBRIS = ['debris_1_whole', 'debris_2_cracked', 'debris_3_crumbling'];

  class BoardView {
    constructor(board) {
      this.bd = board;
      const L = HG.layout.board;
      this.ox = L.x; this.oy = L.y; this.cs = L.cell;
      this.down = null; this.lastTap = null;
      this.clock = 0; this.queued = null; this.easing = []; // 기억해 둔 밀기 · 제자리로 돌아가는 블록
    }
    // 매 프레임: 누른 블록 키우기·되돌리기, 움직임이 끝나면 기억해 둔 밀기 실행
    update(dt) {
      const P = HG.tuning.press, bd = this.bd;
      this.clock += dt;
      if (bd.kickT > 0) { bd.kickT = Math.max(0, bd.kickT - dt); const a = bd.kickAmp * bd.kickT / bd.kickDur; bd.kx = (Math.random() * 2 - 1) * a; bd.ky = (Math.random() * 2 - 1) * a; } else bd.kx = bd.ky = 0; // 판 흔들림
      const held = this.down && this.down.b;
      if (held) held.gs = (held.gs || 1) + (P.scale - (held.gs || 1)) * (1 - Math.exp(-dt * P.grow));
      const k = 1 - Math.exp(-dt * P.back);
      this.easing = this.easing.filter((b) => {
        if (b === held) return false;
        b.gx = (b.gx || 0) * (1 - k); b.gy = (b.gy || 0) * (1 - k); b.gs = 1 + ((b.gs || 1) - 1) * (1 - k);
        if (Math.abs(b.gx) + Math.abs(b.gy) + Math.abs(b.gs - 1) < 0.002) { b.gx = b.gy = 0; b.gs = 1; return false; }
        return true;
      });
      const q = this.queued;
      if (q && this.clock - q.t > HG.tuning.swipeKeep) this.queued = null;
      else if (q && !bd.busy && bd.enabled && !bd.toolSel) { this.queued = null; bd.setSel(null); bd.trySwap(q.r, q.c, q.r2, q.c2); }
    }
    release(b) { if (b && this.easing.indexOf(b) < 0) this.easing.push(b); }
    px(c) { return this.ox + c * this.cs; }
    py(r) { return this.oy + r * this.cs; }

    drawTiles(ctx) {
      if (this.layered) return; // 판 테두리와 함께 한 장으로 미리 그려 둠 (drawFrame)
      this.drawTilesRaw(ctx);
    }
    drawTilesRaw(ctx) {
      const bd = this.bd, cs = this.cs;
      const tl = HG.img('tile_light'), td = HG.img('tile_dark');
      for (let r = 0; r < bd.R; r++) for (let c = 0; c < bd.C; c++) {
        const im = (r + c) % 2 ? td : tl;
        if (im) ctx.drawImage(im, this.px(c), this.py(r), cs, cs);
      }
    }

    // 판 테두리 + 49칸 타일은 안 움직이니 한 장으로 미리 그려 두고 붙인다 (수정 지시서 6)
    drawFrame(ctx) {
      const D = HG.ui.draw, bd = this.bd, cs = this.cs;
      const ok = HG.img('frame_edge') && HG.img('tile_light') && HG.img('tile_dark');
      this.layered = !!(ok && D.onGame(ctx));
      if (!this.layered) { this.drawFrameRaw(ctx); return; }
      const w = bd.C * cs, h = bd.R * cs;
      D.sprite(ctx, 'board|' + bd.R + '|' + bd.C + '|' + cs, this.ox, this.oy, w, h, 14, (c) => {
        c.translate(-this.ox, -this.oy);
        this.drawFrameRaw(c); this.drawTilesRaw(c);
      });
    }
    drawFrameRaw(ctx) {
      const bd = this.bd, cs = this.cs;
      const x0 = this.ox, y0 = this.oy, x1 = x0 + bd.C * cs, y1 = y0 + bd.R * cs;
      const T = 12, O = 9; // 테두리 두께, 판 밖으로 나간 정도
      const edge = HG.img('frame_edge');
      if (edge) {
        const seg = T * edge.width / edge.height;
        const bar = (len, fn) => { const n = Math.max(1, Math.round(len / seg)), s = len / n; for (let i = 0; i < n; i++) fn(i * s, s); };
        bar(x1 - x0, (o, s) => { ctx.drawImage(edge, x0 + o, y0 - O, s, T); ctx.drawImage(edge, x0 + o, y1 + O - T, s, T); });
        bar(y1 - y0, (o, s) => {
          for (const x of [x0 - O, x1 + O - T]) {
            ctx.save(); ctx.translate(x + T / 2, y0 + o + s / 2); ctx.rotate(Math.PI / 2);
            ctx.drawImage(edge, -s / 2, -T / 2, s, T); ctx.restore();
          }
        });
      }
      const ca = HG.img('frame_corner_a'), cb = HG.img('frame_corner_b'), S = 26;
      const corner = (im, x, y, rot) => { if (!im) return; ctx.save(); ctx.translate(x, y); ctx.rotate(rot); ctx.drawImage(im, -S / 2, -S / 2, S, S); ctx.restore(); };
      const d = S / 2 - O;
      corner(cb, x0 - O + S / 2, y0 - O + S / 2, 0);           // 왼쪽 위
      corner(ca, x1 + O - S / 2, y0 - O + S / 2, 0);           // 오른쪽 위
      corner(ca, x0 - O + S / 2, y1 + O - S / 2, Math.PI);     // 왼쪽 아래
      corner(cb, x1 + O - S / 2, y1 + O - S / 2, Math.PI);     // 오른쪽 아래
      void d;
    }

    drawBlock(ctx, b) {
      const cs = this.cs, sc = HG.tuning.blockScale;
      const info = blockImage(b);
      const im = HG.img(info.name);
      const cx = this.px(b.x + (b.hx || 0) + (b.gx || 0)) + cs / 2, cy = this.py(b.y + (b.hy || 0) + (b.gy || 0)) + cs / 2;
      const size = cs * sc * b.s * (b.gs || 1); // gs·gx·gy: 손가락으로 누르고 미는 동안
      // 떨어지는 선물: 위쪽으로 작은 빛 꼬리
      if (b.trail) {
        const g = ctx.createLinearGradient(0, cy - cs * 1.4, 0, cy);
        g.addColorStop(0, 'rgba(255,236,140,0)'); g.addColorStop(1, 'rgba(255,236,140,0.55)');
        ctx.fillStyle = g; ctx.fillRect(cx - cs * 0.18, cy - cs * 1.4, cs * 0.36, cs * 1.4);
      }
      ctx.save();
      ctx.globalAlpha = b.a;
      // 눌림(sy): 바닥 기준으로 납작하게
      ctx.translate(cx, cy + size / 2);
      ctx.scale(1 + (1 - b.sy) * 0.6, b.sy);
      ctx.translate(-cx, -(cy + size / 2));
      drawFit(ctx, im, cx, cy, size, size, info.rot);
      if (b.flash > 0) { // 하얗게 번쩍: 밝게 더하기
        ctx.globalCompositeOperation = 'lighter';
        drawFit(ctx, im, cx, cy, size, size, info.rot, b.flash * 0.9);
      }
      // 특수 블록: 1.5초마다 아주 엷게 빛남 (눈에 띄게)
      if (b.sp && !b.active && this.time != null) {
        const P = HG.tuning.specialPulse, p = ((this.time + b.id * 0.37) % P) / P;
        const k = p < 0.35 ? Math.sin(Math.PI * p / 0.35) : 0;
        if (k > 0.01) { ctx.globalCompositeOperation = 'lighter'; drawFit(ctx, im, cx, cy, size, size, info.rot, 0.28 * k); }
      }
      ctx.restore();
    }

    // 빛나는 테두리 힌트 (블록 그림 아래 층 — 번짐만 밖으로 보임)
    hintCells(h) { return h.cells.concat(h.locks); }
    drawHint(ctx, h, t) {
      const H = HG.tuning.hint, cs = this.cs;
      const blink = H.aLo + (H.aHi - H.aLo) * (0.5 + 0.5 * Math.cos(t * Math.PI * 2 / H.period));
      const a = blink * (h.a == null ? 1 : h.a);
      if (a <= 0.01) return;
      // 빛나는 테두리 한 칸 그림은 한 번만 그려 두고 붙인다 (수정 지시서 6: 매 프레임 번짐 계산 없음)
      const D = HG.ui.draw, make = !!h.make;
      const cell = (c) => {
        c.lineWidth = H.line; c.strokeStyle = make ? H.makeColor : H.color;
        c.shadowColor = H.glow; c.shadowBlur = make ? H.makeBlur : H.blur;
        D.rr(c, H.line / 2 + 1, H.line / 2 + 1, cs - H.line - 2, cs - H.line - 2, H.radius);
        c.stroke(); c.stroke();
      };
      ctx.save();
      ctx.globalAlpha = a;
      for (const [r, c] of this.hintCells(h)) D.sprite(ctx, 'hint|' + make + '|' + cs, this.px(c), this.py(r), cs, cs, 24, cell);
      ctx.restore();
    }
    // 움직일 쪽 테두리 가운데 작은 삼각형 (블록 위 층)
    drawHintArrow(ctx, h, t) {
      const H = HG.tuning.hint, cs = this.cs;
      const a = (H.aLo + (H.aHi - H.aLo) * (0.5 + 0.5 * Math.cos(t * Math.PI * 2 / H.period))) * (h.a == null ? 1 : h.a);
      const [r, c] = h.mover, [dr, dc] = h.dir;
      const cx = this.px(c) + cs / 2 + dc * (cs / 2 - 1), cy = this.py(r) + cs / 2 + dr * (cs / 2 - 1);
      const s = H.tri, ang = Math.atan2(dr, dc);
      ctx.save(); ctx.globalAlpha = a; ctx.translate(cx, cy); ctx.rotate(ang);
      HG.ui.draw.sprite(ctx, 'harrow|' + !!h.make + '|' + s, -s / 2, -s / 2, s, s, 10, (g) => {
        g.translate(s / 2, s / 2);
        g.beginPath(); g.moveTo(s * 0.58, 0); g.lineTo(-s * 0.29, -s / 2); g.lineTo(-s * 0.29, s / 2); g.closePath();
        g.shadowColor = H.glow; g.shadowBlur = 6;
        g.fillStyle = h.make ? H.makeColor : H.color; g.fill();
        g.lineWidth = 1.2; g.strokeStyle = '#2a1a10'; g.stroke();
      });
      ctx.restore();
    }

    draw(ctx, t) {
      const bd = this.bd, cs = this.cs;
      this.time = t;
      this.drawTiles(ctx);
      const hint = bd.hint || bd.hintFade;
      if (hint) this.drawHint(ctx, hint, t);
      // 블록 (판 영역 밖은 잘라 냄 — 위에서 떨어지는 새 블록)
      ctx.save();
      ctx.beginPath(); ctx.rect(this.ox, this.oy, bd.C * cs, bd.R * cs); ctx.clip();
      for (let r = 0; r < bd.R; r++) for (let c = 0; c < bd.C; c++) { const b = bd.grid[r][c].b; if (b) this.drawBlock(ctx, b); }
      for (const f of bd.fx) if (f.ghost && !f.fly) this.drawBlock(ctx, f.ghost);
      ctx.restore();
      // 잠금·잔해
      for (let r = 0; r < bd.R; r++) for (let c = 0; c < bd.C; c++) {
        const k = bd.grid[r][c];
        const cx = this.px(c) + cs / 2, cy = this.py(r) + cs / 2;
        if (k.lock > 0) drawFit(ctx, HG.img(k.glow ? 'lock_glow' : 'lock'), cx, cy + 4, cs * 0.78, cs * 0.78);
        if (k.lock > 0 && k.grab) HG.ui.draw.claw(ctx, cx, this.py(r) + cs * 0.2 - (k.grabDrop || 0) * cs, cs * 0.5); // 움켜쥔 칸: 잠금 위 작은 집게
        if (bd.cellLook && (k.fire > 0 || (k.debris > 0 && k.look))) { bd.cellLook(ctx, k, this.px(c), this.py(r), cs, t); continue; } // 2부 폭격 잔해·불 칸 (수정 지시서 13, 모드가 그림)
        if (k.debris > 0) {
          const max = k.debrisMax || k.debris;
          const name = DEBRIS[Math.min(2, max - k.debris)] + (k.glow ? '_glow' : '');
          drawFit(ctx, HG.img(name), cx + k.dx * cs, cy, cs * 0.96, cs * 0.96);
        }
      }
      if (hint) this.drawHintArrow(ctx, hint, t);
      // 도구를 고른 동안: 쓸 수 없는 칸만 30% 어둡게
      if (bd.toolSel) {
        ctx.fillStyle = 'rgba(0,0,0,0.3)';
        for (let r = 0; r < bd.R; r++) for (let c = 0; c < bd.C; c++) if (!bd.toolOk(bd.toolSel, r, c)) ctx.fillRect(this.px(c), this.py(r), cs, cs);
      }
      // 잔해 예고
      for (const w of bd.warn) HG.ui.draw.debrisWarn(ctx, this.px(w.c), this.py(w.r), cs, w.left, t);
      // 판 가장자리 빨간 깜빡임 (스테이지 3 내리치기 예고 'L'|'R', 스테이지 6 공격 예고 'all')
      if (bd.edgeWarn) HG.ui.draw.edgeWarn(ctx, this.ox, this.oy, bd.C * cs, bd.R * cs, bd.edgeWarn, t);
      // 효과
      for (const f of bd.fx) {
        if (f.ghost) { if (f.fly) this.drawBlock(ctx, f.ghost); continue; }
        const im = HG.img(f.name);
        if (!im) continue;
        const cx = this.ox + f.x * cs, cy = this.oy + f.y * cs;
        let w, h;
        if (f.vert) { h = f.w * cs * f.s; w = h * im.width / im.height; }
        else if (f.fit) { w = f.w * cs * f.s; h = w * im.height / im.width; }
        else { w = h = f.w * cs * f.s; }
        ctx.save(); ctx.globalAlpha = Math.max(0, f.a);
        ctx.translate(cx, cy); if (f.rot) ctx.rotate(f.rot);
        ctx.drawImage(im, -w / 2, -h / 2, w, h);
        ctx.restore();
      }
    }

    // 화면 좌표(360×640) → 칸
    cellAt(x, y) {
      const c = Math.floor((x - this.ox) / this.cs), r = Math.floor((y - this.oy) / this.cs);
      return this.bd.inb(r, c) ? [r, c] : null;
    }
    pointerDown(x, y) {
      const bd = this.bd;
      const rc = this.cellAt(x, y);
      if (rc) bd.clearHint(); // 판을 누르면 힌트는 바로 사라짐
      if (!bd.enabled || !rc) return;
      // 움직이는 동안 누른 것도 받아 둔다 (밀기는 기억했다가 끝나면 실행)
      const b = !bd.busy && !bd.toolSel && bd.movable(rc[0], rc[1]) ? bd.grid[rc[0]][rc[1]].b : null;
      this.down = { x, y, rc, moved: false, b };
    }
    pointerMove(x, y) {
      const d = this.down, bd = this.bd;
      if (!d || d.moved || !bd.enabled) return;
      const dx = x - d.x, dy = y - d.y, P = HG.tuning.press;
      const horiz = Math.abs(dx) > Math.abs(dy);
      if (Math.hypot(dx, dy) < HG.tuning.swipeMin) {
        // 손가락 쪽으로 따라옴 (한 방향만, 최대 0.3칸)
        if (d.b && !bd.busy) { const cl = (v) => Math.max(-P.follow, Math.min(P.follow, v / this.cs)); d.b.gx = horiz ? cl(dx) : 0; d.b.gy = horiz ? 0 : cl(dy); }
        return;
      }
      d.moved = true;
      const [r, c] = d.rc;
      const [r2, c2] = horiz ? [r, c + Math.sign(dx)] : [r + Math.sign(dy), c];
      if (d.b) { this.release(d.b); d.b = null; } // 바꾸기 시작: 따라온 만큼 부드럽게 제자리로
      if (bd.busy) { this.queued = { r, c, r2, c2, t: this.clock }; return; } // 마지막 한 번만 기억
      bd.setSel(null);
      bd.trySwap(r, c, r2, c2);
    }
    pointerUp() {
      const d = this.down, bd = this.bd;
      this.down = null;
      if (d && d.b) this.release(d.b); // 손을 떼면 제자리로
      if (!d || d.moved || bd.busy || !bd.enabled) return;
      const [r, c] = d.rc;
      const s = bd.sel;
      if (s && Math.abs(s[0] - r) + Math.abs(s[1] - c) === 1) { bd.setSel(null); bd.trySwap(s[0], s[1], r, c); return; }
      if (s && s[0] === r && s[1] === c) { bd.setSel(null); return; }
      if (bd.lightLocked?.(c)) { bd.setSel(null);bd.blockLight();return; }
      if (bd.movable(r, c)) { bd.setSel([r, c]); HG.sfx && HG.sfx.play('tap'); }
    }
  }

  HG.BoardView = BoardView;
  HG.drawFit = drawFit;
})();
