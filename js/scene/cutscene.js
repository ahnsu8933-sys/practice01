// 컷신: 배경 그림 + 인물 그림의 간단한 움직임 + 화면 아래 대화창.
// 화면을 누르면 다음 줄, 오른쪽 위 "건너뛰기"로 컷신 전체를 넘긴다. 【】 연출(cue)은 대사로 나오지 않는다.
(function () {
  const HG = (window.HG = window.HG || {});
  
  // ---------- 대화창 (수정 지시서 5) ----------
  // panel x 12–348, y 470–626 + 이름표(판 윗변에 절반 걸침) + 대사 body 16 cream, 첫 줄 y 500, 줄 간격 28, 최대 3줄.
  // 3줄을 넘는 대사는 글자를 바꾸지 않고 다음 장으로 나눈다 (HG.dialogSplits에 기록).
  class Dialog {
    // vn: 비주얼 노벨 방식(오프닝) — 대화창 안 작은 얼굴 없음, 이름표는 말하는 사람 쪽, 대사는 가로 전체
    // round: 2부 방식 — 대화창 안 왼쪽에 동그란 얼굴(표정 세트), 깜빡임은 6번 얼굴 (뉴스 미리보기와 같은 모양)
    constructor(parent, vn, round) {
      const d = HG.ui.cfg.dialog, X = HG.ui.cfg.dialogText, TK = HG.ui.T;
      this.vn = !!vn; this.round = !!round;
      this.L = HG.ui.el('div', 'abs', { left: 0, top: 0, width: '360px', height: '640px', display: 'none' }, parent);
      const w = d.x + d.w - X.right - X.x;
      this.text = HG.ui.el('div', 'abs', {
        left: X.x + 'px', top: X.firstY - TK.bodyLineH / 2 + 'px', width: w + 'px',
        font: TK.fontCss('body'), lineHeight: TK.bodyLineH + 'px', color: TK.color.cream, wordBreak: 'keep-all',
      }, this.L);
      // 줄 수 재기용 (보이지 않음)
      this.meas = HG.ui.el('div', 'abs', { left: '-1000px', top: 0, width: w + 'px', font: TK.fontCss('body'), lineHeight: TK.bodyLineH + 'px', wordBreak: 'keep-all', visibility: 'hidden' }, this.L);
      this.line = null; this.pages = []; this.page = 0; this.shown = 0; this.clock = 0; this.t = 0;
      this.appear = 1; this.blinkAt = 3 + Math.random() * 2; this.blink = 0;
    }
    faceW() {
      if (this.vn || this.round) return 0;
      const im = this.line && this.line.face && HG.img(this.line.face);
      return im ? HG.ui.cfg.dialog.faceH * im.width / im.height : 0;
    }
    // 3줄 안에 들도록 낱말 단위로 장을 나눈다
    paginate(str) {
      const max = HG.ui.cfg.dialogText.lines * HG.ui.T.bodyLineH + 2, m = this.meas;
      m.textContent = str;
      if (m.offsetHeight <= max) return [str];
      const words = str.split(' '), pages = [];
      let cur = '';
      for (const wd of words) {
        const tryS = cur ? cur + ' ' + wd : wd;
        m.textContent = tryS;
        if (m.offsetHeight > max && cur) { pages.push(cur); cur = wd; } else cur = tryS;
      }
      if (cur) pages.push(cur);
      (HG.dialogSplits = HG.dialogSplits || []).push(str);
      return pages;
    }
    // nameSide: 'L' | 'R' (vn 방식에서 이름표 자리)
    show(line, nameSide) {
      const wasHidden = !this.line;
      this.line = line; this.side = nameSide || 'L';
      this.L.style.display = 'block';
      const ch = (HG.characters || {})[line.who];
      this.nm = ch ? ch.name : line.who; this.role = ch && ch.role;
      if (this.round) { // 얼굴이 있으면 글을 얼굴 오른쪽으로
        const X = HG.ui.cfg.dialogText, d = HG.ui.cfg.dialog, R = Dialog.ROUND, off = line.face ? R.textDx : 0, w = d.x + d.w - X.right - X.x - off;
        this.text.style.left = X.x + off + 'px'; this.text.style.width = w + 'px'; this.meas.style.width = w + 'px';
      }
      this.pages = this.paginate(line.text); this.page = 0;
      this.startPage();
      if (wasHidden) this.appear = 0; // 아래에서 20px 올라오며 나타남
    }
    startPage() { this.shown = 0; this.clock = -(this.nextDelay || 0); this.nextDelay = 0; this.text.textContent = ''; }
    get cur() { return this.pages[this.page] || ''; }
    hide() { this.L.style.display = 'none'; this.line = null; }
    get pageDone() { return !this.line || this.shown >= this.cur.length; }
    get done() { return !this.line || (this.pageDone && this.page >= this.pages.length - 1); }
    finish() { if (this.line) { this.shown = this.cur.length; this.text.textContent = this.cur; } }
    // 누름: 글자가 다 나왔고 다음 장이 있으면 넘김 (true = 처리함)
    advance() {
      if (!this.line) return false;
      if (!this.pageDone) { this.finish(); return true; }
      if (this.page < this.pages.length - 1) { this.page++; this.startPage(); return true; }
      return false;
    }
    update(dt) {
      if (!this.line) return;
      this.t += dt;
      if (this.appear < 1) this.appear = Math.min(1, this.appear + dt / HG.ui.T.anim.dialogIn);
      const A = HG.ui.T.anim, k = HG.util.ease.outCubic(this.appear);
      this.text.style.transform = 'translateY(' + ((1 - k) * A.dialogRise).toFixed(1) + 'px)';
      this.text.style.opacity = k.toFixed(2);
      if (!this.pageDone) {
        this.clock += dt;
        const n = Math.max(0, Math.min(this.cur.length, Math.floor(this.clock / 0.03))); // 글자당 30ms
        if (n !== this.shown) { this.shown = n; this.text.textContent = this.cur.slice(0, n); }
      }
      // 3~5초마다 0.12초 눈 깜빡임
      this.blinkAt -= dt;
      if (this.blink > 0) this.blink -= dt;
      if (this.blinkAt <= 0) { this.blink = 0.12; this.blinkAt = 3 + Math.random() * 2; }
    }
    draw(ctx) {
      if (!this.line) return;
      const d = HG.ui.cfg.dialog, G = HG.ui.cfg.dialogTag, A = HG.ui.T.anim, D = HG.ui.draw, E = HG.util.ease;
      const k = E.outCubic(this.appear), rise = (1 - k) * A.dialogRise;
      D.dialogBox(ctx, rise, k);
      if (this.line.face && this.round) {
        const R = Dialog.ROUND, m = /^(\w+?)2_face_(\d)$/.exec(this.line.face);
        if (m && HG.p2) HG.p2.drawFace(ctx, m[1], +m[2], d.x + R.cx, d.y + R.cy + rise, R.d, this.blink > 0);
      } else if (this.line.face && !this.vn) {
        const blinkName = this.line.face.split('_face_')[0] + '_face_blink';
        const im = HG.img(this.blink > 0 && HG.img(blinkName) ? blinkName : this.line.face);
        if (im) { const w = this.faceW(); ctx.drawImage(im, d.x + 6, d.y - 52 + rise, w, d.faceH); }
      }
      // 이름표: 0.1초 뒤 따라 튀어나옴 (back-out)
      const tk = Math.max(0, Math.min(1, (this.appear * A.dialogIn - A.tagDelay) / (A.dialogIn - A.tagDelay)));
      if (tk > 0) {
        const s = E.outBack(tk), right = this.vn && this.side === 'R';
        const tx = right ? 360 - G.x : G.x + (this.faceW() ? this.faceW() + 6 : 0) + (this.round && this.line.face ? Dialog.ROUND.textDx : 0), ty = G.y + rise;
        ctx.save(); ctx.globalAlpha = Math.min(1, tk * 2);
        ctx.translate(tx, ty + G.h / 2); ctx.scale(s, s); ctx.translate(-tx, -(ty + G.h / 2));
        D.nameTag(ctx, tx, ty, G.h, this.nm, this.role, { align: right ? 'right' : 'left', maxW: G.maxW });
        ctx.restore();
      }
      if (this.pageDone && this.appear >= 1) D.nextMark(ctx, d.x + d.w - 22, d.y + d.h - 18, this.t);
    }
  }

  Dialog.ROUND = { cx: 44, cy: 78, d: 62, textDx: 70 }; // 2부 둥근 얼굴: 대화창 왼쪽 위에서 가운데까지, 지름, 글을 오른쪽으로 민 거리 (정함)

  // ---------- 컷신 화면 ----------
  // director: { update(dt), draw(ctx), drawFront?(ctx), cue(name): Promise, skip?(),
  //            vn?: bool, onLine?(line) → 이름표 자리 'L'|'R', tap?() (연출 중 누름), dialog(넣어 줌) }
  class CutsceneScreen {
    constructor(lines, director, onDone) {
      this.lines = lines; this.dir = director; this.onDone = onDone;
      this.i = -1; this.busy = false; this.ended = false;
    }
    enter() {
      HG.ui.clear();
      const L = HG.ui.layer(20);
      this.dialog = new Dialog(L, this.dir.vn, this.dir.round);
      this.dir.dialog = this.dialog;
      if (this.dir.enter) this.dir.enter(L);
      // 건너뛰기: 보조 버튼 (작은 크기, 누르는 자리 40 이상)
      HG.ui.button(L, HG.text.skip, 304, this.dir.skipTop || 8, () => this.end(true), 92, { kind: 'secondary', h: 40, font: 'label' });
      this.next();
    }
    exit() { HG.ui.clear(); }
    async next() {
      if (this.ended) return;
      this.i++;
      if (this.i >= this.lines.length) return this.end(false);
      const line = this.lines[this.i];
      if (line.cue) {
        this.dialog.hide();
        this.busy = true;
        await this.dir.cue(line.cue);
        this.busy = false;
        this.next();
      } else {
        const side = this.dir.onLine ? this.dir.onLine(line) : 'L';
        this.dialog.show(line, side);
      }
    }
    end(skipped) {
      if (this.ended) return;
      this.ended = true;
      if (skipped && this.dir.skip) this.dir.skip();
      this.onDone();
    }
    update(dt) { this.dir.update(dt); this.dialog.update(dt); }
    draw(ctx) {
      this.dir.draw(ctx);
      this.dialog.draw(ctx);
      if (this.dir.drawFront) this.dir.drawFront(ctx);
    }
    pointer(type) {
      if (type !== 'up' || this.ended) return;
      if (this.busy) { if (this.dir.tap) this.dir.tap(); return; }
      if (!this.dialog.advance()) this.next();
    }
  }

  // 오프닝은 js/scene/opening.js, 스테이지 1 시작·성공은 js/scene/stage1.js

  HG.CutsceneScreen = CutsceneScreen;
  HG.Dialog = Dialog; // 2부 판 처음·끝 상반신 대화도 같은 대화창을 씀 (수정 지시서 11)
})();
