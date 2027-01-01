// 2부 2장 · 새벽 편대 출격. 1장 모드의 이동·비행·공습·대화·확대 연출을 공유한다.
(function () {
  const HG = window.HG, D = HG.ui.draw, T = HG.text.ch2;
  const { pick } = HG.util, { drawFig } = HG.scene;
  const clamp = k => Math.max(0, Math.min(1, k));
  const red = '#e63228', gold = '#fad679', cyan = '#85e6ff';
  const layouts = {
    er:     { h: 256, lift: 38, y: 300, cell: 46 },
    school: { h: 224, lift: 80, y: 268, cell: 46 },
    hangar: { h: 288, lift: 16, y: 330, cell: 44 },
  };
  // 정함: 미리보기의 발 중앙 기준. 시설은 완성 뒤에도 이어지는 장면에 남긴다.
  const prop = {
    site: ['prop_frame', 52, 520, 64, 27], er: ['er_cart', 214, 214, 46, 32],
    school: ['relay', 30, 214, 54, 37], fire: ['firedoor', 36, 372, 48, 47],
  };
  const hero = { site: [92,522,70], er: [168,226,92], school: [40,214,36],
    hangar: [214,256,72], fire: [104,372,62] };
  // 정함: 인물과 목표물을 가리지 않는 벽·바닥·지붕의 불 위치
  const flames = {
    er: [[344,213],[26,207],[250,155]], school: [[160,180],[62,160],[334,143]],
    hangar: [[26,237],[276,206],[116,156]], fire: [[42,292],[149,331],[85,226]],
  };
  Object.assign(HG.p2.WHO_KEY, { '예서': 'yeseo', '도바위': 'bawi' });
  class Chapter2 extends HG.modes.PuzzleChapter {
    static boardAt(st) {
      const l = layouts[st.place];
      return { x: l ? (360 - st.cols*l.cell)/2 : 184, y: l ? l.y : 144,
        cell: l ? l.cell : 40, rows: st.rows, cols: st.cols };
    }
    static prepare(st) {
      const l = layouts[st.place];
      Object.assign(st.tools, l ? { x: [247,291,335], y: l.h+18, d: 32 } :
        { x: [212,264,316], y: 114, d: 40 });
      st.tools.teach = null;
      if (HG.cutinCfg?.toolFace) HG.cutinCfg.toolFace[st.id] = st.who + '2_face_1';
    }
    get lrLayout() { return HG.modes.LP2.LR.daon; }
    get lift() { return layouts[this.st.place]?.lift || 0; }
    get scene() { return this.lr ? this.lrLayout.scene : { x:0,y:0,w:360,h:layouts[this.st.place].h }; }
    setupScene() {
      const { id, place, raid, S } = this.st;
      this.id = id;
      this.splitFlights = !!S.bedGoal;
      if (this.lr) this.bubbleY = 163;
      if (id===33) this.bubbleY = 145;
      const [x,foot,h] = hero[place] || [180,226,64];
      this.hero = { x, foot, h, img: '', q: 0 };
      this.crowds = []; this.total = S.people || S.need;
      this.raid = raid === 'big' || raid === 'small';
      this.alarmOn = !!raid || id === 33;
      this.roof = 100; this.shutter = S.shutter;
      this.bedGoal = S.bedGoal || 100;
      this.beds = [40,40]; this.spot = {x:this.bd.C/2,y:this.bd.R/2};
      this.escape = { k:0 }; this.dust = 0; this.crack = 0; this.lunge = 0;
      if (id === 39) this.resetSignal();
      if (!this.hz) return;
      if (raid === 'small') this.hz.aimAt = 2; // 정함: 첫 큰 공습과 같은 시점
      for (const row of this.bd.grid) for (const k of row) if (k.debris) {
        k.look = 'rubble_' + (this.outdoor() ? 'town_' : 'indoor_') + (1+this.hz.rub++%6);
        k.slides = !!S.slide;
      }
      if (id === 48) {
        // 정함: 시작 불 3칸은 흩어 놓고 첫 수를 남긴다.
        for (const [r,c] of [[2,0],[5,3],[9,1]]) this.ignite(r,c);
        this.hz.fireAt = 2;
      }
    }
    figH() { return this.hero.h; }
    heroBase() { return this.hero.img; }
    work() { this.working = this.t + 0.6; }
    preStart() { if (!this.play.opt.retry) return super.preStart(); }
    convo(lines,skippable) {
      return super.convo(lines,skippable || this.play.opt.retry);
    }
    convoLine(line) {
      if (this.id===46 && this.cv.lines===HG.text.p2.convo[46].end && this.cv.i>0) {
        this.cv.portraitH=198; // 정함: 상반신 위로 장치를 건네는 두 사람이 함께 보이게 한다.
      }
      super.convoLine(line);
    }
    onStart() { if (this.st.raid !== 'quake') return super.onStart(); }
    missionDef() {
      const def = super.missionDef(), card = T.cards[this.id];
      def.card = () => card;
      def.labelAt = this.lr ? def.labelAt : { x:8, y:this.scene.h+6, w:218, h:25 };
      def.people = null;
      def.label = () => [(HG.text.stageHelp?.[this.id]?.name) || card.goal, (this.kind === 'rescue' ? this.got : this.done()) + '/' + this.S.need];
      def.near = () => this.roof <= 0 && this.id === 30 ? T.cards[29].fail : card.fail;
      def.tip = () => this.roof <= 0 && this.id === 30 ? T.cards[29].failSub : card.failSub;
      if (this.kind === 'rest') def.badge = (ctx,x,y,s) => HG.drawFit(ctx,HG.img(def.icon),x,y,s,s);
      if (this.id === 33 || this.id === 39) def.cells = () => [];
      if (this.id === 48) {
        def.cells = () => this.fireCells();
        def.icon = 'fire';
        def.badge = (ctx,x,y,s) => this.drawFlame(ctx,x,y+s/2,s*0.7,s,0);
      }
      return this.goalBand(def);
    }
    judge() {
      if (this.bd.busy || this.pend || this.jobs.length || this.reveal) return null;
      if (this.critical) return 'fail';
      if (this.goalDone()) return 'win'; // 정함: 마지막 수의 연쇄와 도착을 모두 반영
      if (this.roof <= 0 || this.shutter <= 0 || this.beds.includes(0) || !this.movesLeft()) return 'fail';
      return null;
    }
    progressK() { return this.kind === 'rescue' ? this.got / this.S.need : super.progressK(); }
    checkStage() {
      const before = this.stageNo;
      super.checkStage();
      if (this.kind === 'rescue' && this.stageNo) this.midSay();
      if (before === this.stageNo) return;
      const p = prop[this.st.place];
      if (p && this.id === p[4]) {
        this.sparkleAt(p[1], p[2]-p[3]/2, 22, p[3]/2);
        HG.sfx.play('make'); HG.sfx.play('chime');
      }
      if (this.id === 45 && !before) { this.lunge = 1; this.shake(3,0.3); HG.sfx.play('clank'); }
    }
    midSay() {
      if (this.id === 39) return; // 첫 신호의 대사와 중복 방지
      super.midSay();
    }
    flyTarget(d) {
      const coords = { 30:[140,484], 35:[92,145], 40:[318,169], 48:[90,278], 49:[91,387] };
      const p = prop[this.st.place];
      let [x,y] = coords[this.id] || [this.hero.x,this.hero.foot-this.hero.h/2];
      if (p && p[4] === this.id) { x=p[1]; y=p[2]-p[3]/2; }
      if (this.st.place === 'hangar') { x=103; y=210; }
      if (this.id === 33) { x=d.c<3?66:292; y=111; }
      return {x,y};
    }
    // 정함: 두 환자의 게이지 차이가 크면 덜 회복한 쪽을 우선 안내한다.
    hintPref(cells) {
      if (!this.S.bedGoal) return false;
      const [left,right] = this.beds;
      return Math.abs(left-right) >= 9 && cells.filter(([,c]) => (c<3) === (left<right)).length >= 3;
    }
    needMore() { return this.S.bedGoal ? !this.goalDone() : super.needMore(); }
    arrive(f) {
      if (!this.S.bedGoal) return super.arrive(f);
      this.pend -= f.n;
      const i = f.x1 < this.flyTarget({c:3}).x ? 0 : 1;
      this.beds[i] = Math.min(this.bedGoal, this.beds[i]+(this.S.heal||1.5)*f.n);
      this.got = this.beds.filter(v => v === this.bedGoal).length;
      this.sparkleAt(f.x1,f.y1,15,4); HG.sfx.play('ding'); this.checkStage();
    }
    onBoard(name,d) {
      if (this.frozen) return;
      const id = this.id;
      if (name === 'swapOk') {
        if (this.S.drain) this.roof = Math.max(0,this.roof-this.S.drain);
        if (this.shutter) this.shutter = Math.max(0, this.shutter - (HG.ruleConst?.SHUTTER_DRAIN || 1));
        if (this.S.bedGoal) {
          this.beds = this.beds.map(v => v === this.bedGoal ? v : Math.max(0,v-3));
          if (this.beds.includes(0)) this.critical=true;
        }
        if (this.S.oxygen) this.got = Math.max(0,this.got-this.S.oxygen);
      }
      if (name === 'clear') {
        if (this.S.drain && this.accepts(d.color)) this.roof = Math.min(100,this.roof+1);
        if (this.S.bedGoal) {
          if ((id===33 || this.accepts(d.color)) && !this.critical && this.beds[d.c<3?0:1] < this.bedGoal) this.launch('block_'+d.color,d);
          return;
        }
        if (id === 34) this.lightMove = { from:this.spot, x:d.c+0.5,y:d.r+0.5,t:0 };
        if (id === 39) { this.hzClear(d.r,d.c); this.scan(d); return; }
      }
      if (id === 48) {
        if (name === 'debrisBreak') return;
        if (name === 'fireOut') { this.got++; this.checkStage(); }
      }
      super.onBoard(name,d);
      if (name === 'swapOk' && !this.hz && this.movesLeft() <= 5) HG.Tension.heart();
      if (name === 'moved' && !this.goalDone() && this.movesLeft()) {
        if (this.S.slide) this.slideTurn();
        if (this.S.debris) this.refillDebris();
        if (id === 44 && this.used%4 === 0) this.queue(() => this.doorDebris());
        if (id === 48 && !this.fireCells().length) this.rekindle();
      }
    }
    resetSignal() {
      // 정함: 중앙 5×5에서 신호를 뽑아 모서리의 거리 점수 편차를 줄인다.
      const spots = this.bd.giftCells((r,c) => !r || !c || r===6 || c===6 ||
        this.signal?.r === r && this.signal.c === c);
      const [r,c] = pick(spots.length ? spots : [[3,3]]);
      this.signal = {r,c,value:0};
    }
    scan(d) {
      if (this.reveal || this.goalDone()) return;
      const s = this.signal;
      const dist = Math.abs(s.r-d.r)+Math.abs(s.c-d.c); // 정함: 상하좌우 거리
      s.value = Math.min(this.S.signalNeed,s.value+([15,15,8,5][dist] || 0));
      if (s.value < this.S.signalNeed) return;
      this.reveal = 1.35;
      this.say2(T.signals[this.got],1.35,false);
      HG.sfx.play('signal'); HG.sfx.play('radio'); this.got++; this.checkStage();
    }
    // 이동 단위의 위험 장치. 블록 연쇄 중에는 판을 바꾸지 않는다.
    bigDue() { return this.st.raid !== 'small' && super.bigDue(); }
    untilBig() { return this.st.raid === 'small' ? Infinity : super.untilBig(); }
    startRaid(kind) {
      if (this.st.raid === 'quake') {
        if (kind !== 'big') return;
        this.hz.bigN++;
        this.queue(async () => {
          this.dust=1.5; HG.sfx.play('rumble'); this.say2(T.quake[0],0.5,false);
          await this.tw.wait(0.5);
          this.say2(T.quake[1],0.8,false); this.quaking=true; this.shake(4,0.8);
          await this.tw.wait(0.8); this.quaking=false;
          for (const {r,c} of this.bombTargets()) this.toRubble(this.bd.grid[r][c],'town');
          this.dust=0.8; HG.sfx.play('slam');
        });
        return;
      }
      if (this.id === 47 && this.once) { this.hz.aimAt=Infinity; return; }
      this.once = true;
      super.startRaid(kind);
    }
    dropLand() {
      super.dropLand();
      if (this.S.support && this.hz.aim && !this.assistTarget) {
        this.assistTarget = this.hz.aim; this.aimStart = this.used;
      }
      if (this.id === 47) this.ignite(); // 작은 공습에서 날아온 불씨
    }
    bombHit() {
      if (this.fireCells().length >= (this.S.fireMax || 6))
        this.hz.seq.targets = this.hz.seq.targets.filter(t => t.type !== 'fire');
      super.bombHit();
    }
    // 수정 59: 못 피한 조준이 터질 때만 셔터가 더 줄어듦 (큰 공습은 피할 수 없으므로 깎지 않음)
    bomb() {
      const n = this.S.shutterHit || 0;
      if (n && this.shutter) { this.shutter = Math.max(0, this.shutter - n); this.lunge = 1; HG.sfx.play('clank'); }
      return super.bomb();
    }
    hzMove() {
      super.hzMove();
      if (this.assistTarget && !this.support && this.used-this.aimStart === 2)
        this.callSupport();
    }
    callSupport() {
      // 정함: 이미 피한 조준은 되살리지 않는다. 그때는 장면에 남은 드론을 편대가 처리.
      const a=this.hz.aim;
      this.support={t:0,a:a && !a.done ? a : null};
      HG.sfx.play('radio'); HG.sfx.play('swish');
    }
    hzClear(r,c) {
      if (this.support && this.support.t < 0.4 && this.support.a === this.hz.aim) return;
      super.hzClear(r,c);
    }
    hzStep(dt,active) {
      const f = this.support;
      if (f && f.t < 1.5) {
        f.t += dt;
        if (f.t >= 0.4 && !f.hit) {
          f.hit=true;
          if (f.a && f.a === this.hz.aim && !f.a.done) super.hzClear(f.a.r,f.a.c);
          else { HG.sfx.play('crack'); this.booms.push({x:this.scene.x+this.scene.w*0.8,y:139,t:0}); }
        }
        this.bubbleY=f.t<1.5 ? (this.lr ? 163 : 140) : (this.lr ? 163 : 0);
      }
      super.hzStep(dt,active && !this.jobs.length && !this.pend && !this.reveal && !this.judge() && !(f && f.t<0.45));
    }
    ignite(r,c) {
      const cells = this.bd.giftCells((i,j) => !this.fireOk(i,j));
      if (r == null || !this.fireOk(r,c)) {
        if (!cells.length) return;
        [r,c] = pick(cells);
      }
      const k = this.bd.grid[r][c]; k.fire=1;
      if (!this.used && !this.bd.findMoves(1).length) {
        k.fire=0;
        const safe=cells.find(([i,j])=>{
          const cell=this.bd.grid[i][j]; cell.fire=1;
          if (this.bd.findMoves(1).length) return true;
          cell.fire=0; return false;
        });
        if (!safe) return;
      }
      if (this.fireCells().length === 1) this.hz.fireAt = this.used+2;
      this.pickFireNext();
    }
    rekindle() {
      // 정함: 전부 진화해도 목표가 남으면 창고의 불씨가 판으로 튄다. 목표를 넘기지 않는다.
      this.queue(async () => {
        if (this.goalDone() || this.fireCells().length) return;
        const cells = this.bd.giftCells((r,c) => !this.fireOk(r,c));
        for (let i=0; i<Math.min(2,this.total-this.got) && cells.length; i++) {
          const [r,c] = cells.splice(Math.floor(Math.random()*cells.length),1)[0];
          await this.toss(r,c,'ember');
          this.ignite(r,c);
        }
      });
    }
    async toss(r,c,type) {
      const f = this.fragment = {r,c,type,k:0};
      await this.tw.to(f,{k:1},0.3);
      this.fragment=null; HG.sfx.play(type==='ember'?'hiss':'clank');
    }
    async doorDebris() {
      const opts = this.bd.giftCells((r,c) => c!==6 || this.inAim(r,c));
      if (!opts.length) return;
      const [r,c]=pick(opts);
      await this.toss(r,c,'shard'); this.toRubble(this.bd.grid[r][c],'indoor');
    }
    // 수정 15 정함: 38·49판의 초기 잔해 14칸은 유지하고 남은 목표 안에서만 보충한다.
    refillDebris() {
      const bd=this.bd, count=bd.grid.flat().filter(k=>k.debris).length;
      const missing=Math.min(this.S.debris, this.total-this.got-this.pend)-count;
      if (missing<=0) return;
      const cells=bd.giftCells((r,c)=>r<2 || this.inAim(r,c) || (this.hz.fireNext &&
        this.hz.fireNext.to[0]===r && this.hz.fireNext.to[1]===c));
      for (let i=0;i<Math.min(2,missing);i++) {
        const choices=cells.filter(([r,c])=>!bd.fixed(r,c) && !bd.cell(r-1,c)?.debris &&
          !bd.cell(r+1,c)?.debris && bd.grid[r].filter(k=>k.debris||k.fire).length<bd.C-2);
        if (!choices.length) break;
        const [r,c]=pick(choices);
        this.toRubble(bd.grid[r][c],this.outdoor()?'town':'indoor');
        bd.addFx('rubble_dust_1',c+0.5,r+0.5,1.2,0.32);
      }
      if (!bd.findMoves(1).length) this.queue(()=>bd.shuffle());
    }
    slideTurn() {
      const bd = this.bd;
      if (this.used%3===0 && this.arrow) {
        const [r,c] = this.arrow; this.arrow=null;
        this.queue(async () => {
          const k=bd.grid[r][c], under=bd.grid[r+1][c];
          if (!k.debris || !k.slides || !under.b || this.inAim(r+1,c)) return;
          const b=under.b;
          k.inFlight=true;
          await this.flyDebris(r+1,c,k.look);
          k.inFlight=false;
          bd.grid[r][c]=under; bd.grid[r+1][c]=k;
          this.dust=0.8;
          await bd.tw.to(b,{y:r},0.22);
        });
      }
      if (this.id===28) {
        // 정함: 무너지는 입구에서 부족분만 보충. 동시에 흘러내리는 잔해는 최대 4개.
        const count = bd.grid.flat().filter(k => k.debris).length;
        let left = Math.min(4,this.total-this.got-this.pend)-count;
        for (let c=0; c<4 && left>0; c++) {
          const k = bd.grid[0][c];
          if (!k.b || k.b.sp || this.inAim(0,c)) continue;
          this.toRubble(k,'town'); k.slides=true; this.dust=0.65; left--;
        }
      }
      if (!bd.findMoves(1).length) this.queue(() => bd.shuffle());
      if (this.used%3===2) {
        this.arrow=null;
        for (let r=0; r<bd.R-1; r++) {
          const cs = bd.grid[r].map((_,c)=>c).filter(c => bd.grid[r][c].slides && bd.grid[r][c].debris && bd.grid[r+1][c].b && !this.inAim(r+1,c));
          if (cs.length) { this.arrow=[r,pick(cs)]; this.previewCount++; break; }
        }
      }
    }
    step(dt, active) {
      super.step(dt,active);
      this.dust=Math.max(0,this.dust-dt);
      this.lunge=Math.max(0,this.lunge-dt*1.6);
      if (this.lightMove) {
        const m=this.lightMove, k=clamp((m.t+=dt)/0.3);
        this.spot={x:m.from.x+(m.x-m.from.x)*k,y:m.from.y+(m.y-m.from.y)*k};
        if (k===1) this.lightMove=null;
      }
      if (this.reveal && (this.reveal-=dt)<=0) {
        this.reveal=0;
        if (!this.goalDone()) this.resetSignal();
      }
      if (this.quaking) { this.bd.kx=this.sx; this.bd.ky=this.sy; }
      if (active && this.roof<30 && (this.crack-=dt)<=0) {
        this.shake(2,0.25); this.crack=2;
      }
      if (active && this.beds.some(v=>v<30) && this.t>=(this.pulse||0)) {
        HG.Tension.heart(); this.pulse=this.t+0.46;
      }
      // 신호 공개·비행 처리 중 다음 입력이 끼어들지 않도록 한다.
      if (active) this.bd.enabled = !this.reveal && !this.jobs.length && !this.pend && !this.judge();
      if (this.id===38 || this.id===39) {
        const target=this.id===38 ? 40+240*this.progressK() : 110+165*this.progressK();
        this.hero.x += (target-this.hero.x)*Math.min(1,dt*5);
      }
    }
    async winTalk() {
      if (this.S.support) {
        // 정함: 2수를 채우기 전 연쇄로 승리한 경우에도 작별 비행과 무전을 한 번 보장.
        if (!this.support) this.callSupport();
        if (this.support.t<1.5) await this.tw.wait(1.5-this.support.t);
      }
      if (this.id===46) await super.winTalk(); // 인계 대화가 끝난 뒤 이륙
      if ([30,40,46].includes(this.id)) {
        this.leaving=true;
        HG.sfx.play(this.id===46?'rumble':'unlock');
        if (this.id===40) await this.tw.wait(0.4);
        await this.tw.to(this.escape,{k:1},this.id===30?0.9:1.45,{ease:this.id===46?'inQuad':'inOutQuad'});
      }
      if (this.id!==46) await super.winTalk();
    }
    async failSequence() {
      this.freeze();
      if (this.shutter===0) {
        HG.sfx.play('slam'); this.shake(4,0.4);
        await this.tw.to(this.escape,{k:1},0.45);
      }
      return super.failSequence();
    }
    drawCellLook(ctx,k,x,y,cs,t) {
      if(!k.inFlight)super.drawCellLook(ctx,k,x,y,cs,t);
    }
    drawActors(ctx) {
      const id=this.id, place=this.st.place, h=this.hero, t=this.t, k=this.escape.k;
      const step=(prefix,speed=0.29)=>prefix+(Math.floor(t/speed)%2+1);
      const fig=(name,x,y,height,flip=false)=>drawFig(ctx,name,x,y,height,flip,1);
      const lead=(name,x=h.x,y=h.foot,height=h.h,flip=false)=>{
        h.img=name; fig(name,x,y,height,flip);
      };
      const p=prop[place];
      if (p && ![31,36,41,50].includes(id)) fig(p[0]+'_'+(p[4]===id?1+this.stageNo:3),p[1],p[2],p[3]);
      if (place==='site') {
        if (id===31) {
          fig('grandma_bomi', 40,519,66);
          if (this.stageNo) { fig('family_hug',127,523,72); lead('daon2_rest_sit',70,522, 50); }
          else lead('daon_handover',105,522,76);
        } else if (this.leaving) {
          lead('daon_carry_kid',102-30*k,522-120*k-Math.abs(Math.sin(k*16))*4,73,true);
        } else {
          // 30판은 지시서의 중심과 발 위치를 유지하고, 지하실 벽에서 인물 윤곽을 분리한다.
          if (id===30) {
            ctx.save(); ctx.shadowColor='#25100a'; ctx.shadowBlur=5;
            ctx.shadowOffsetY=1;
          }
          if (id===29) fig('kid_cry',140,524,32,true);
          if (id===28) lead(this.goalDone()?'daon2_stairs':step('daon2_dig_'));
          else if (id===30) lead(this.progressK()>=0.5?'daon2_reach_down':'daon2_push_beam');
          else lead(id===27 && !this.used?step('daon2_bomi_back_'):'daon2_push_beam');
          if (id===30) {
            fig(this.progressK()>=0.5?'kid_reach':'kid_cry',140,524,32,true);
            ctx.restore();
          }
        }
      }
      if (place==='er') {
        // 수정 16: 옆으로 놓인 침대의 베개는 모두 왼쪽. 폭을 기준으로 그림 비율을 유지한다.
        const bedY=216, bedWidth=86;
        const lie=(name,left)=>{
          const im=HG.img(name);
          if (im) fig(name,left+bedWidth/2,bedY,bedWidth*im.height/im.width);
        };
        if (id===32) {
          lead(step('nuri2_bandage_'));
        } else if (id===33 || id===34) {
          lie(this.beds[0]===this.bedGoal?'er_woman_calm':'er_woman_pain',31);
          lie(this.beds[1]===this.bedGoal?'patient_breathing':'patient_unconscious',218);
          lead(id===34?'nuri2_flashlight':'nuri2_pulse_neck');
        } else if (id===35) {
          // 정함: 다친 아이는 35·36판 모두 왼쪽 침대에 둔다.
          fig('mom_pray',36,222,74);
          lie(this.saved?'er_girl_wake':'er_girl_out',31);
          lead(this.saved?'nuri2_pray':'nuri2_mask',154,226,92,true);
        } else {
          fig('er_girl_sit',69,bedY,58);
          if (this.stageNo) lead('mom_nuri_hands',193,226,98);
          else {
            // 정함: 오른쪽 침대 바퀴보다 앞쪽 바닥에 의자와 발을 놓는다.
            const x=275, floorY=249;
            ctx.save();
            ctx.fillStyle='rgba(77,39,23,0.32)';
            ctx.beginPath(); ctx.ellipse(x,floorY-2,29,4,0,0,Math.PI*2); ctx.fill();
            ctx.restore();
            fig('mom_sleep',x,floorY,60);
            lead('nuri2_wipe');
          }
        }
      }
      if (place==='school') {
        if (id===41) lead(this.stageNo?'sol_yeseo_hug':step('sol_yeseo_walk_'),180,214,74,true);
        else if (this.leaving && k>0) lead(step('sol_yeseo_walk_',0.18),284-240*k,214,63,true);
        else {
          if (id>=38) fig(this.id===40 && this.stageNo?'yeseo_reach':'yeseo_trapped',318,212,34,true);
          if (id===37) lead('sol2_antenna',72,214,62,true);
          if (id===38) lead(this.flies.length?'sol2_push_rubble':step('sol2_crawl_'));
          if (id===39) lead(this.reveal?'sol2_radio_talk':step('sol2_crawl_'),h.x,214,this.reveal?50:36);
          if (id===40) lead(this.leaving?'sol2_pull':this.stageNo?'sol2_reach_gap':step('sol2_crawl_'),272,214,this.leaving?56:36);
        }
      }
      if (place==='hangar') {
        const ox=id===42 && !this.goalDone()?'crashed':id===46?(this.leaving?'takeoff':'ground_ready'):'repair';
        fig('ox_'+ox,92+455*k,256-205*k,100);
        if (id===46 && this.cv?.lines===HG.text.p2.convo[46].end && this.cv.i>0) {
          fig('bawi_give_emp',180,256,72);
        } else {
          if (!this.leaving) fig(id===42?'bawi_point':id===44?'bawi_hold_pipe':id===46?'bawi_climb':
            this.goalDone()?'bawi_thumbs':step('bawi_wrench_'),150,256,62);
          lead(id===42?'neoul2_part_look':id===43?(this.stageNo||this.working>t?'neoul2_part_give':'neoul2_part_look'):id===46?'neoul2_lookup':step('neoul2_wrench_'),214,256,72,id!==46);
        }
        if (this.S.shutter && this.zoom.k===0) {
          const loss=1-this.shutter/this.S.shutter;
          // 정함: 첫 화면에서 집게 55px 노출. 셔터가 닳으면 20px 전진, 마지막 돌진은 x=270까지.
          const normal=305-20*loss-(id===45 && this.stageNo ? 5 : 0);
          const tip=normal-(normal-270)*Math.max(this.lunge,k);
          ctx.save(); ctx.beginPath(); ctx.rect(270,0,90,this.scene.h); ctx.clip();
          this.drawArm(ctx,{x:tip,y:214+Math.sin(t*4)*2,len:360-tip,thick:21,
            head:this.shutter===0?'grab':(id===43||this.lunge>0?'hit':'open')});
          ctx.restore();
        }
      }
      if (place==='fire') {
        if (id===50) lead('neoul2_bunker_sit',104,565,58);
        else if (id===49) lead(this.goalDone()?'neoul2_ladder':'neoul2_hatch',104,this.goalDone()?434:372,62,true);
        else lead(id===47?'neoul2_push_plate':step('neoul2_smoke_'),104,372,62,true);
      }
      if (this.kind==='judge' && id!==48 && !this.goalDone()) {
        const n=Math.ceil(7*(1-this.progressK()));
        for (let i=0;i<n;i++) {
          const x=id===38?Math.min(317,h.x+35+22*(i%4)):48+24*(i%4);
          const y=(id===38?217:id===49?401:432)-Math.floor(i/4)*11;
          fig('rubble_'+(this.outdoor()?'town_':'indoor_')+(i%6+1),x,y,17);
        }
      }
    }
    drawRaidScene(ctx) {
      super.drawRaidScene(ctx);
      const spots=flames[this.st.place];
      if (spots) this.hz.sf.forEach((f,i)=>{
        if (f.v>0.01) this.drawFlame(ctx,...spots[i],22*f.v,35*f.v,i);
      });
      if (this.dust || this.roof<30) {
        const s=this.scene, top=Math.max(60,s.y)+(this.st.place==='site'?299:0);
        for (let i=0;i<14;i++) {
          const k=(this.t*1.6+i*0.39)%1;
          const x=s.x+((i*73)%s.w),y=top+k*k*120;
          HG.drawFit(ctx,HG.img(i%3?'rubble_town_2':'rubble_dust_'+(1+Math.floor(i/3)%3)),x,y,i%3?7:42,i%3?7:36,k,1-k);
        }
      }
    }
    drawScene(ctx) {
      super.drawScene(ctx);
      if (this.zoom.k>0) return;
      if (!this.lr) { ctx.fillStyle='#c9963a'; ctx.fillRect(0,this.scene.h,360,3); }
      if (this.goalDone() && !this.reveal) return;
      const bar=(x,y,w,value,label,color=gold,height=7)=>{
        ctx.save();
        if (label) {
          ctx.font='800 12px '+HG.ui.font; ctx.textAlign='left'; ctx.textBaseline='bottom';
          ctx.lineJoin='round'; ctx.strokeStyle='#201726'; ctx.lineWidth=3.4;
          ctx.strokeText(label,x,y-3); ctx.fillStyle='#fff7df'; ctx.fillText(label,x,y-3);
        }
        D.rr(ctx,x,y,w,height,2); ctx.fillStyle='#19172c'; ctx.fill();
        ctx.save(); ctx.clip(); ctx.fillStyle=color; ctx.fillRect(x,y,w*clamp(value),height); ctx.restore();
        ctx.lineWidth=1.3; ctx.strokeStyle='#fff2ce'; ctx.stroke(); ctx.restore();
      };
      if (this.S.drain) {
        const [x,y] = this.id===40?[253,91]:this.id===49?[18,111]:[18,413];
        bar(x,y,82,this.roof/100,this.id===49?'지붕 ▼':'천장 ▼',red);
      }
      if (this.S.shutter) bar(254,101,88,this.shutter/this.S.shutter,'셔터 '+this.shutter,this.shutter<=5&&Math.sin(this.t*9)>0?'#ff3b30':'#ff7948'); // 수정 59: 숫자 = 앞으로 버티는 차례
      if (this.id===33) this.beds.forEach((v,i)=>{
        ctx.save(); if (v<30) ctx.globalAlpha=0.65+0.35*Math.sin(this.t*14);
        bar(i?252:26,108,80,v/this.bedGoal,i?'오른쪽':'왼쪽',i?'#71e39e':'#ff7264'); ctx.restore(); // 임시
      });
      if (this.id===39) bar(245,114,88,this.signal.value/this.S.signalNeed,'신호 세기',cyan);
      if (this.kind==='rescue') {
        const {x,y}=this.flyTarget();
        if (this.id===30) {
          // 정함: 30×5 구조 막대 뒤에 진한 받침과 숫자를 두어 시작 시에도 위치가 보이게 한다.
          ctx.save(); D.rr(ctx,x-22,y-17,44,26,5);
          ctx.fillStyle='rgba(22,18,32,.91)'; ctx.fill();
          D.text(ctx,this.got+'/'+this.S.need,x,y-9,[10,800],'#fff6d2','center'); ctx.restore();
        }
        bar(x-15,y,30,this.progressK(),null,gold,5);
      }
    }
    drawOver(ctx) {
      const b=this.boardBox(), s=b.cs;
      ctx.save();
      if (this.boardOff) ctx.translate(this.boardOff.x,this.boardOff.y);
      if (this.S.bedGoal) {
        for (const [a,n,col] of [[0,3,'#ff7062'],[3,4,'#65e799']]) {
          ctx.lineWidth=2; ctx.strokeStyle=col;
          ctx.strokeRect(b.x+a*s+1,b.y+1,n*s-2,b.h-2);
        }
      }
      if (this.id===34) {
        const x=b.x+this.spot.x*s,y=b.y+this.spot.y*s;
        // 정함: 반경 2.2칸의 안쪽 84%는 원래 밝기, 가장자리만 부드럽게 감쇠.
        const g=ctx.createRadialGradient(x,y,0,x,y,s*2.2);
        g.addColorStop(0,'rgba(2,5,18,0)');
        g.addColorStop(0.84,'rgba(2,5,18,0)');
        g.addColorStop(0.91,'rgba(255,213,122,0.13)');
        g.addColorStop(1,'rgba(2,5,18,0.75)');
        ctx.fillStyle=g; ctx.fillRect(b.x,b.y,b.w,b.h);
        const hint=this.bd.hint || this.bd.hintFade;
        if (hint) { this.play.view.drawHint(ctx,hint,this.t); this.play.view.drawHintArrow(ctx,hint,this.t); }
      }
      if (this.reveal) {
        const q=this.signal, x=b.x+(q.c+0.5)*s, y=b.y+(q.r+0.5)*s;
        ctx.fillStyle='rgba(103,221,255,0.45)';ctx.fillRect(x-s/2,y-s/2,s,s);
        ctx.strokeStyle=cyan;ctx.lineWidth=2;
        for(let i=0;i<3;i++) {ctx.beginPath();ctx.arc(x,y,7+i*7+2*Math.sin(this.t*8),0,Math.PI*2);ctx.stroke();}
      }
      const f=this.fragment;
      if (f) {
        const ember=f.type==='ember', x0=ember?90:320, y0=ember?258:213;
        const x=x0+f.k*(b.x+(f.c+0.5)*s-x0),y=y0+f.k*(b.y+(f.r+0.5)*s-y0)-36*Math.sin(f.k*Math.PI);
        if (ember) this.drawFlame(ctx,x,y,13,17,1);
        else HG.drawFit(ctx,HG.img('rubble_indoor_4'),x,y,27,27,f.k*5);
      }
      ctx.restore();
      const child=this.talkNow && !this.talkNow.key;
      if (child) {
        const tn=this.talkNow; this.talkNow=null; super.drawOver(ctx); this.talkNow=tn;
        D.bubble(ctx,85,428,79, 30,139,472);
        D.text(ctx,tn.text,124,443,[13,800],'#342323','center');
      } else super.drawOver(ctx);
      if (this.support && this.support.t<1.5) this.drawSupport(ctx,b);
    }
    drawSupport(ctx,b) {
      const {a,t}=this.support, owl=['school','fire'].includes(this.st.place);
      const col=owl?'#c9b6ff':'#ff8a3d', s=this.scene;
      const x=s.x-72+(s.w+144)*t/0.8,y=(this.lr?186:146)-33*t;
      ctx.save();
      if (t<0.8) {
        if (!a && t<0.4) this.drawRot(ctx,'drone_s_hit',s.x+s.w*0.8,139,25,0,false,1);
        this.drawRot(ctx,owl?'plane_owl_side':'plane_hawk_side',x,y,38,-0.08,true,1);
        if (t>0.27 && t<0.42) {
          ctx.strokeStyle=gold;ctx.lineWidth=2;ctx.beginPath();ctx.moveTo(x+22,y);
          if (a) ctx.lineTo(b.x+(a.c+1)*b.cs,b.y+(a.r+1)*b.cs);
          else ctx.lineTo(s.x+s.w*0.8,139);
          ctx.stroke();
        }
      }
      const left=s.x+9, top=this.lr?82:62;
      ctx.translate(left,top); ctx.globalAlpha=clamp((1.5-t)*6);
      D.panel(ctx,0,0,142,44,{r:7});
      ctx.strokeStyle=col;ctx.lineWidth=1.5;D.rr(ctx,2,2,138,40,6);ctx.stroke();
      HG.drawFit(ctx,HG.img(owl?'pilot_saebyeok_bust':'pilot_maru_bust'),21,22,36,38);
      D.text(ctx,owl?'윤새벽 · 올빼미':'강마루 · 매',41,10,[10,800],col,'left');
      ctx.font='700 10px '+HG.ui.font;
      HG.p2.wrap(ctx,T.support[this.st.place],96).forEach((line,i)=>D.text(ctx,line,41,23+i*11,[10,700],'#fff9e3','left'));
      ctx.restore();
    }
    drawConvo(ctx) {
      if (this.S.bedGoal && this.beds.some(v=>v<30) && !this.frozen) {
        ctx.save();
        ctx.strokeStyle='rgba(230,50,40,'+(0.45+0.3*Math.sin(this.t*14))+')';
        ctx.lineWidth=6; ctx.strokeRect(0,0,360,640); ctx.restore();
      }
      super.drawConvo(ctx);
    }
    drawHud(ctx,t) {
      if (this.hz) return super.drawHud(ctx,t);
      const left=this.movesLeft();
      D.hudMoves(ctx,left,t,left<=5&&!this.frozen,1-this.movePop,this.minus,left<=3&&!this.frozen);
      if (left<=5 && !this.frozen) this.drawHeart(ctx);
    }
  }
  HG.modes.p2ch2=Chapter2;
})();
