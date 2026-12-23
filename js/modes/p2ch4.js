// 2부 4장 · 먹구름의 재해
(function(){
  const H=window.HG,D=H.ui.draw,T=H.text.ch4;
  const clamp=x=>Math.max(0,Math.min(1,x)),mix=(a,b,k)=>a+(b-a)*k;
  const gold='#ffdc86',cream='#fff4da',blue='#91e7ff',red='#ff7060';
  const junk=['debris_sign','debris_branch','debris_tin','debris_chair','debris_bucket'];
  const readTips=new Set();
  H.config.replayStormTips=false;
  const boardX=id=>id<65?184:8;
  const height=id=>id<=68?218:240;
  const fig=H.scene.drawFig;
  function rain(c,t,s,strong=false){
    c.save();c.strokeStyle='#d4eaff';c.lineWidth=.85;
    const speed=strong?2:1;
    for(let i=0;i<(strong?105:52);i++){
      const v=250+i%5*42,x=s.x+s.w-((i*37+t*v*.35*speed)%(s.w+30))+22;
      const y=s.y+((i*73+t*v)%(s.h+50))-30;
      c.globalAlpha=.12+.063*(i%4);c.beginPath();c.moveTo(x,y);
      c.lineTo(x-7*speed,y+18+i%8);c.stroke();
    }
    c.restore();
  }
  function wave(c,x,y,w,h,t,color){
    c.save();c.beginPath();
    for(let i=0;i<=w;i+=2)c.lineTo(x+i,y+2*Math.sin(i*.13+t*3)+1.4*Math.cos(i*.22-t*2));
    c.strokeStyle='#e7fcff';c.lineWidth=1.7;c.stroke();
    c.lineTo(x+w,y+h);c.lineTo(x,y+h);c.closePath();
    c.fillStyle=color;c.globalAlpha=.6;c.fill();c.clip();
    c.lineWidth=1.1;
    for(let i=0;i<24;i++){
      const px=x+(i*53+t*(9+i%6))%w,py=y+5+(i*19)%Math.max(5,h);
      c.globalAlpha=.18+.12*Math.sin(t+i);c.beginPath();c.moveTo(px,py);c.lineTo(px+6+i%10,py-1);c.stroke();
    }
    c.restore();
  }
  function lightning(c,x,y,tx,ty,t){
    c.save();c.lineJoin='round';c.shadowColor='#eeecff';c.shadowBlur=9;
    c.beginPath();c.moveTo(x,y);
    for(let j=1;j<14;j++){
      const d=Math.sin(j*34+Math.floor(t*18))*14;
      c.lineTo(mix(x,tx,j/14)+d,mix(y,ty,j/14)-d*.42);
    }
    c.lineTo(tx,ty);c.strokeStyle='#b899ff';c.lineWidth=5;c.stroke();
    c.lineWidth=2.5;c.strokeStyle='#fffce6';c.stroke();c.restore();
  }
  function raft(c,n,x,y,h,flip=false){
    // 뗏목의 왼쪽과 물에 닿는 선을 기준으로 배치한다.
    const im=H.img('raft_'+n);
    const w=h*im.width/im.height;
    c.save();c.translate(x+w/2,y);if(flip)c.scale(-1,1);
    c.drawImage(im,-w/2,-h,w,h);c.restore();
  }
  H.stormArt={wave,rain,lightning,raft};
  class Storm extends H.modes.PuzzleChapter {
    static boardAt(st){
      const lr=st.lay==='LR';
      return {rows:st.rows,cols:st.cols,x:lr?boardX(st.id):15,y:lr?136:height(st.id)+44,cell:lr?40:46};
    }
    static prepare(st){
      const x=boardX(st.id);
      Object.assign(st.tools,st.lay==='LR'?{x:[x+28,x+80,x+132],y:114,d:32}:{x:[247,291,335],y:height(st.id)+18,d:32});
      st.tools.teach=null;
      H.cutinCfg.toolFace[st.id]=st.who+'2_face_1';
    }
    get lrLayout(){
      return {col:boardX(this.id),crop:.5,scene:{x:this.id<65?8:190,y:64,w:162,h:568}};
    }
    get scene(){return this.lr?this.lrLayout.scene:{x:0,y:0,w:360,h:height(this.id)}}
    get lift(){return (this.id>=66&&this.id<=68)||this.id===78?20:0}
    setupScene(){
      this.id=this.st.id;
      this.hero={x:this.scene.x+this.scene.w/2,foot:this.scene.y+this.scene.h-10};
      this.bubbleY=this.lr?137:118;
      this.flowOffset=0;this.level=0;this.surface=0;this.limit=this.lr?7:5;
      this.distance=60;this.travel=0;this.carry=[];this.notices=[];
      this.bolts=[];this.shift=0;this.rope=0;this.stormCover=0;
      this.bd.cellLook=(c,k,x,y,w)=>{
        c.save();if(k.burnt)c.filter='brightness(58%)';
        H.drawFit(c,H.img(k.look),x+w/2,y+w/2,w*.93,w*.9);c.restore();
      };
      if(this.id===74)this.bd.grid.flat().forEach((k,i)=>{if(k.debris)k.look=junk[i%junk.length]});
      if(this.S.bolt)this.bolts=[1,2].map(i=>Math.round(this.S.moves*i/3));
      this.preview();
    }
    heroBase(){return null}
    work(){this.workTime=.5}
    onStart(){if(this.id===63)this.notice(T.barrier,2.5)}
    convo(lines,skip){return super.convo(lines,skip||this.play.opt.retry)}
    async preStart(){
      if(this.play.opt.retry)return;
      await super.preStart();
      const key='hg.ch4.tip.'+this.id;
      if(!T.tips[this.id])return;
      if(!H.config.replayStormTips){
        if(readTips.has(key))return;
        try{if(localStorage.getItem(key)==='1')return}catch{}
      }
      this.play.hud.inert=true;this.play.hud.style.opacity='.55';
      await new Promise(done=>this.guide={done,t:0});
      this.play.hud.inert=false;this.play.hud.style.opacity='';
      readTips.add(key);try{localStorage.setItem(key,'1')}catch{}
    }
    pointer(type){
      if(!this.guide)return super.pointer(type);
      if(type==='up'){this.guide.done();this.guide=null;H.sfx.play('tap')}
      return true;
    }
    missionDef(){
      const d=super.missionDef(),card=T.cards[this.id],x=boardX(this.id);
      d.card=()=>card;d.tip=()=>card.failSub;d.near=()=>card.fail;
      d.labelAt=this.lr?{x:x-3,y:64,w:166,h:28}:{x:8,y:this.scene.h+6,w:218,h:25};
      d.label=()=>[(H.text.stageHelp?.[this.id]?.name)||card.goal,this.done()+'/'+this.total];
      d.badge=(c,x,y,s)=>H.drawFit(c,H.img(d.icon),x,y,s,s);
      return this.goalBand(d);
    }
    progressK(){return clamp(this.got/(this.kind==='rescue'?this.total*this.S.per:this.total))}
    checkStage(){super.checkStage();if(this.progressK()>=.5)this.midSay()}
    toStage(i){
      super.toStage(i);
      if(this.kind==='build'){
        const {x,y}=this.flyTarget();this.sparkleAt(x,y,24,14);H.sfx.play('chime');
      }
    }
    flyTarget(){
      const id=this.id;
      if(id===60)return {x:120,y:538};
      if(id<=63){const p=this.patient(this.trip());return {x:p.x,y:p.y-70}}
      if(id===64)return {x:96,y:250};
      if(id<=68)return {x:196,y:165};
      if(id<=70)return {x:169,y:208};
      if(id<=72)return {x:298,y:216};
      if(id===73)return {x:202,y:174};
      if(id===78)return {x:180,y:202-this.lift};
      if(id===74)return {x:258,y:this.waterY()-15};
      return this.passenger();
    }
    rescueOne(){this.carry.push({index:this.saved-1,t:0,dur:this.id===77 ? .5 : .78});H.sfx.play('ding')}
    notice(text,dur=1.6){this.notices.push({text,dur})}
    locked(){return this.settling||this.pend>0||this.carry.length>0||!!this.guide}
    judge(){
      if(this.bd.busy||this.locked())return null;
      if(this.lost)return 'fail';
      return this.goalDone()?'win':this.movesLeft()?null:'fail';
    }
    hintPref(cells){
      return cells.some(([r,c])=>this.inBolt(r,c)||(this.level>=(this.id===72?4:1)&&r===this.bd.R-this.level-1));
    }
    inBolt(r,c){
      const a=this.bolt;return a&&r>=a.r&&r<=a.r+1&&c>=a.c&&c<=a.c+1;
    }
    onBoard(name,d){
      if(this.frozen)return;
      if(name==='swapOk'){
        this.turn={drain:false,boost:0};
        if(this.S.oxygen)this.got=Math.max(0,this.got-this.S.oxygen);
      }
      if(name==='match'&&this.turn&&this.level){
        const edge=this.bd.R-this.level-1;
        if(d.groups.some(g=>g.cells.some(([r])=>r===edge)))this.turn.drain=true;
      }
      if(name==='clear'||name==='special'){
        if(this.turn&&this.S.wind&&this.accepts(d.color))this.turn.boost++;
        if(this.inBolt(d.r,d.c)||(d.other&&this.inBolt(...d.other))){
          this.avoided={...this.bolt,t:0};this.bolt=null;H.sfx.play('chime');
        }
      }
      super.onBoard(name,d);
      if(name==='moved'&&this.turn)this.settle();
    }
    preview(){
      const {S,bd:b}=this;
      this.flying=null;this.row=null;
      if(S.fall&&(this.used+1)%S.fall===0){
        const options=b.grid[0].map((k,i)=>k.b&&!this.inBolt(0,i)?i:-1).filter(i=>i>=0);
        if(options.length){
          this.previewCount++;
          const col=H.util.pick(options),pic=H.util.pick(junk);
          this.flying={col,pic:this.id===66&&this.previewCount===1?'debris_sign':pic};
        }
      }
      if(S.current&&(this.used+1)%S.current===0){
        const rows=b.grid.map((row,r)=>row.filter(k=>!k.wet&&k.b).length>=2?r:-1).filter(r=>r>=0);
        if(rows.length)this.row=H.util.pick(rows);
      }
    }
    // 물살은 잔해를 건너뛰고 남은 블록만 순환시킨다. 생긴 연쇄는 같은 한 수에 포함한다.
    async pushRow(r){
      const b=this.bd,row=b.grid[r],cols=[];
      row.forEach((k,c)=>{if(!k.wet&&k.b)cols.push(c)});
      if(cols.length<2)return;
      this.shift=.48;H.sfx.play('stormDrain');
      const blocks=cols.map(c=>row[c].b);
      const motion=blocks.map(async (block,i)=>{
        const to=cols[(i+1)%cols.length];
        row[to].b=block;
        if(i===cols.length-1){
          await b.tw.to(block,{x:b.C,s:0},.14);block.x=-1;
          await b.tw.to(block,{x:to,s:1},.14);
        }else await b.tw.to(block,{x:to},.28);
      });
      await Promise.all(motion);await b.cascade(0);
    }
    setLevel(n){
      this.level=n;
      this.bd.grid.forEach((row,r)=>row.forEach(k=>{k.wet=r>=this.bd.R-n}));
      if(n===this.limit)this.lost='water';
      if(this.bolt&&this.bolt.r+1>=this.bd.R-n)this.bolt=null;
    }
    async tide(){
      const old=this.level,down=this.turn.drain&&old>0,up=this.used%this.S.water===0;
      if(down){
        this.splash=.75;H.sfx.play('stormDrain');
        await this.tw.to(this,{surface:old-1},.26);
      }
      const n=old+(up?1:0)-(down?1:0);
      this.setLevel(n);
      if(up)await this.tw.to(this,{surface:n},.32);
      if(n===this.limit-1&&!this.waterWarned){this.waterWarned=true;this.notice(T.warn[this.who])}
      if(down&&!up)await this.bd.cascade(0);
    }
    rubble(r,c,pic,burnt){
      const k=this.bd.grid[r][c];if(k.wet||k.debris)return;
      k.b=null;k.debris=k.debrisMax=1;k.look=pic;k.burnt=burnt;
    }
    aim(){
      const spots=[],b=this.bd;
      const dry=b.R-this.level;
      for(let r=1;r<dry-1;r++)for(let c=0;c<b.C-1;c++){
        const a={r,c,n:2};
        if(this.aimCells(a).every(([i,j])=>b.movable(i,j)))spots.push(a);
      }
      const safe=spots.filter(a=>!this.S.water||a.r+2<dry);
      return H.util.pick(safe.length?safe:spots);
    }
    async lightning(){
      if(this.bolt&&--this.bolt.n===0){
        for(const [r,c] of this.aimCells(this.bolt))this.rubble(r,c,'rubble_indoor_'+(1+(r+c)%6),true);
        this.bolt=null;H.sfx.play('thud');
      }
      if(this.bolts.includes(this.used)){
        const a=this.aim();if(!a)return;
        this.flash=.15;await this.tw.wait(.15);H.sfx.play('stormThunder');
        this.bolt=a;this.strike=.3;await this.tw.wait(.3);
      }
    }
    wind(){
      const prev=this.distance;
      this.distance=Math.min(100,Math.max(0,prev-this.S.wind+this.turn.boost));
      if(this.distance<30&&!this.warned){this.warned=true;this.notice(T.close)}
      if(this.id===67&&!this.distance&&!this.tied){
        this.tied=true;this.distance=25;this.rope=1.4;
        this.notices.unshift({text:T.rope,dur:1.4});H.sfx.play('rumble');
      }
      if(!this.distance)this.lost='wind';
    }
    async settle(){
      const b=this.bd;
      this.settling=true;b.enabled=false;b.busy=true;
      try{
        if(this.row!==null)await this.pushRow(this.row);
        if(this.S.water)await this.tide();
        if(this.S.wind)this.wind();
        if(!this.lost){
          if(this.flying){
            const f=this.flying;
            if(this.id===66&&this.previewCount===1)this.notice('간판이 날아와!'); // 임시
            await this.flyDebris(0,f.col,f.pic);
            this.rubble(0,f.col,f.pic,false);this.flying=null;
          }
          if(this.S.bolt)await this.lightning();
          await b.afterMove();
          this.preview();
        }
      }finally{
        this.turn=null;b.busy=false;this.settling=false;
      }
    }
    step(dt,active){
      super.step(dt,active);
      if(this.guide)this.guide.t+=dt;
      if(this.shift)this.flowOffset+=dt*95;
      for(const k of ['shift','flash','strike','rope','splash','workTime'])if(this[k])this[k]=Math.max(0,this[k]-dt);
      if(this.avoided&&(this.avoided.t+=dt)>.8)this.avoided=null;
      if(this.carry.length&&(this.carry[0].t+=dt)>=this.carry[0].dur)this.carry.shift();
      if(this.notices.length&&!this.talkNow&&(this.notices[0].dur-=dt)<=0)this.notices.shift();
      if(active&&this.S.wind&&this.distance<15&&!this.lost){
        if(!(this.beat>0)){H.sfx.play('heart');this.beat=.85}
        this.beat-=dt;
      }else this.beat=0;
      if(this.S.wind)this.travel+=dt*(this.distance<30?1.8:1);
      if(active)this.bd.enabled=!this.locked()&&!this.judge();
    }
    async failSequence(){
      this.freeze();
      if(this.lost==='wind')await this.tw.to(this,{stormCover:1},.65);
      await this.tw.to(this.dark,{a:.72},.65);
    }
    waterY(){
      if(this.id<=64)return mix(592,335,this.surface/7);
      if(this.id===78)return 240-this.lift;
      if(this.id<=73)return mix(240,217,this.surface/5);
      return mix(493,this.id<76?384:365,this.surface/7);
    }
    trip(){
      return this.saved===this.total||this.carry.length?1:clamp(this.got/this.S.per-this.saved);
    }
    patient(k){
      const a=clamp(k)*2;
      return {x:a<1?mix(120,56,a):mix(56,121,a-1),y:a<1?mix(556,433,a):mix(433,326,a-1)};
    }
    passenger(){return {x:270,y:(this.id===75?366:370)-58}}
    drawActors(c){
      const id=this.id,t=this.t,s=this.scene;
      if(id<=64)this.hospital(c);
      else if(id<=68)this.road(c);
      else if(id<=73)this.yard(c);
      else if(id<=77)this.school(c);
      else{
        // 78판은 작업장 바닥과 수면을 배경과 함께 20px 올린다.
        const floor=232-this.lift,water=this.waterY(),arrived=this.progressK()>=.5;
        wave(c,0,water,s.w,640-water,t,'#78603c');
        fig(c,arrived?'daon4_hug_bomi':'daon2_walk_1',111,floor,65);
        fig(c,'neoul2_idle',249,floor,66,true);
        fig(c,arrived?'sol2_idle':'sol4_hold_bomi',180,floor,56,true);
      }
      if(id>64&&id!==78)rain(c,t,s,this.S.wind&&this.distance<30);
      if(id===62||id===63){
        c.fillStyle='rgba(5,9,40,.14)';c.fillRect(-90,64,360,568);
        if(t%6.3<.125)lightning(c,114,60,130,154,t);
      }
    }
    flood(c){
      const s=this.scene,wide=this.zoom.k>0;
      const y=this.waterY(),x=wide?s.x-90:s.x,w=wide?s.w+180:s.w;
      const t=this.t;
      wave(c,x,y,w,s.h+s.y+6-y,t,'#78603c');
      for(let i=0;i<13;i++){
        const px=x+((i*83+t*(10+i%6)+this.flowOffset)%w);
        const py=y+6+(i*27)%Math.max(5,s.h+s.y-y-4)+Math.sin(t*2+i)*2;
        c.save();c.translate(px,py);c.rotate(.3*Math.sin(t*2+i));
        c.fillStyle=i%2?'#553524':'#bd9255';c.fillRect(-6,-2,10+i%7,3);c.restore();
      }
    }
    meter(c,x,y,k,w=48,color='#77ef98'){
      c.save();D.rr(c,x-w/2,y,w,7,3);c.fillStyle='#162039';c.fill();
      c.lineWidth=1;c.strokeStyle=cream;c.stroke();c.clip();
      c.fillStyle=color;c.fillRect(x-w/2,y,w*clamp(k),7);c.restore();
    }
    hospital(c){
      const id=this.id,a=this.carry[0],n=a?a.index:this.saved;
      if(id===60){
        fig(c,'sandbag_'+(this.stageNo+1),122,556,30);
        fig(c,this.workTime||this.stageNo===2?'nuri4_hammer':'nuri4_sandbag',65,557,62);
        return;
      }
      const safe=id===64?5:n;
      for(let i=0;i<safe;i++)fig(c,'hosp_'+(i+1)+'_safe',31+29*i,326,40);
      if(id===64){fig(c,'nuri2_idle',96,326,62);return}
      const trip=this.trip(),p=this.patient(trip),cycle=1+Math.floor(this.t*5)%2;
      if(id===61)for(let i=n+1;i<this.total;i++)fig(c,'hosp_'+(i+1)+'_stand',24+(i-1)*29,555,38);
      if(a){
        const q=clamp(a.t/a.dur);
        fig(c,'hosp_'+(n+1)+'_run_'+cycle,mix(p.x,31+29*n,q),mix(p.y,326,q)-10*Math.sin(q*Math.PI),42,true);
        fig(c,'nuri2_idle',p.x-16,p.y,59);
      }else if(n===this.total)fig(c,'nuri2_idle',p.x,p.y,62);
      else{
        const pic=id===61?'nuri4_support_'+cycle:id===62?'nuri4_stretcher_'+cycle:'nuri4_wheelchair';
        fig(c,pic,p.x,p.y,id===61?62:id===62?54:56,trip<.5);
        const y=p.y-74;
        if(id===63)this.caption(c,T.oxygen,p.x,y-11,12,cream);
        this.meter(c,p.x,y,(this.got-n*this.S.per)/this.S.per,56,id===63?blue:'#70e695');
      }
      this.flood(c);
    }
    road(c){
      const t=this.travel,near=this.distance<30;
      if(this.S.wind){
        for(let i=0;i<16;i++){
          const x=410-((t*(140+i%4*66)+i*71)%490);
          c.fillStyle=i%4?'#f4fdff8c':'#16102470';c.fillRect(x,191+i*7%25,15+i%6*5,i%4?1:3);
        }
        fig(c,'wind_wall',mix(150,26,this.distance/100)+Math.sin(t*8)*3,232,250);
      }
      const hill=this.id===68;
      c.save();c.translate(hill?71:196,(hill?125:214)+Math.sin(t*15)*(near?2:1));
      const j=Math.sin(Math.PI*this.rope/1.4);c.rotate(-j*.28+.015*Math.sin(t*6));
      fig(c,'neoul4_moto_rope_'+(this.id===65&&!this.stageNo?1:2),0,0,hill?76:100);
      if(j>0){
        H.nightArt.glow(c,-36,-41,34,'#ffe25e',j);
        c.strokeStyle=gold;c.lineWidth=2.5;c.beginPath();c.moveTo(-51,-28);
        c.quadraticCurveTo(-28,-16-19*j,-7,-44);c.stroke();
      }
      c.restore();
    }
    yard(c){
      const id=this.id,k=this.stageNo,offset=this.drift();
      if(this.S.water)this.flood(c);
      if(id===69){
        if(k)raft(c,k,108,232,k===1?30:43);
        fig(c,this.workTime?'daon2_hammer_'+(Math.floor(this.t*6)%2?'up':'down'):k?'daon4_lash':'daon2_plank',65,232,64);
      }else if(id===73){
        raft(c,3,143,232,48);fig(c,'sol4_oar',198,209,58);
      }else{
        const x=108+offset;
        if(id===72&&k===2)raft(c,3,x,232,51);
        else{
          raft(c,2,x,232,42);
          if(id===70)for(let i=0;i<k;i++){
            c.save();c.translate(x+40+i*35,215);c.fillStyle='#916033';c.strokeStyle='#2b1815';c.lineWidth=1.5;
            D.rr(c,-10,-17,20,27,5);c.fill();c.stroke();
            c.fillStyle='#e7b95b';c.fillRect(-11,-13,22,3);c.fillRect(-11,3,22,3);c.restore();
          }
        }
        fig(c,id===70?(k===2?'daon4_lash':'daon4_barrel'):'daon4_rope_hold',67,232,64);
        if(id>=71){
          const starting=id===72&&(this.workTime||k===2);
          if(!starting)fig(c,'motor_'+(id===71?(k?2:1):(k?3:2)),302,232,30);
          const pic=starting?'neoul4_pullstart':id===71&&!k&&!this.workTime?'neoul4_search':'neoul2_wrench_'+(1+Math.floor(this.t*4)%2);
          fig(c,pic,starting?271:247,232,62);
        }
      }
    }
    drift(){return 11*Math.sin(Math.PI*this.shift/.48)}
    school(c){
      const id=this.id,kids=id===75,a=this.carry[0],n=a?a.index:this.saved;
      const x=270+this.drift(),y=this.waterY()+3*Math.sin(2*this.t),deck=y-9;
      const balcony=kids?366:370;
      if(kids||id===77){
        if(kids&&n<4)fig(c,'teacher_handover',221,balcony,54);
        for(let i=n+(a?1:0);i<this.total;i++){
          const pic=kids?(i===3?'bomi2_wave':'kinder_'+'abc'[i]+'_wait'):'friend_'+(i+1)+'_stand';
          fig(c,pic,kids?253+i*26:230+42*i,balcony,kids?34:40);
        }
      }
      this.flood(c);
      if(id===74)for(let i=0;i<this.total-this.done();i++){
        const x=207+(i*31)%128;
        fig(c,junk[i%5],x,y+31+Math.floor(i/4)*22+3*Math.sin(this.t+i),22);
      }
      raft(c,3,x-49,y+10,40);
      for(let i=0;i<n&&i<3;i++){
        const pic=kids?'kinder_'+'abc'[i]+'_sit':'friend_'+(i+1)+'_safe';
        fig(c,pic,x-38+i*18,deck+3,kids?24:29);
      }
      const bomi=kids&&a&&n===3;
      const pic=bomi?'sol4_catch_bomi':kids&&n===4?'sol4_hold_bomi':id===77&&a?'sol4_pull_friend':'sol4_oar';
      fig(c,pic,x+(n?15:0),deck,56,bomi||id===77&&!!a);
      if(a&&!bomi){
        const k=clamp(a.t/a.dur);
        fig(c,kids?'kinder_'+'abc'[n]+'_wait':'friend_'+(n+1)+'_run_1',
          mix(kids?230:230+n*42,x-38+n*18,k),mix(balcony,deck,k)-12*Math.sin(k*Math.PI),32);
      }else if((kids||id===77)&&n<this.total){
        this.meter(c,270,balcony-66,(this.got-n*this.S.per)/this.S.per,64);
      }
    }
    caption(c,text,x,y,size=13,color=cream){
      c.save();c.font='900 '+size+'px '+H.ui.font;c.textAlign='center';c.textBaseline='middle';
      c.lineWidth=3;c.lineJoin='round';c.strokeStyle='#181128';c.strokeText(text,x,y);
      c.fillStyle=color;c.fillText(text,x,y);c.restore();
    }
    drawScene(c){
      c.save();
      if(window.HG.settings.get('shake')&&this.S.wind&&this.distance<30&&!this.frozen)c.translate(Math.sin(this.t*61)*1.4,Math.sin(this.t*79));
      super.drawScene(c);c.restore();
      if(this.boardOff||this.zoom.k)return;
      if(!this.lr){c.fillStyle='#c9963a';c.fillRect(0,this.scene.h,360,3)}
      if(this.S.wind){
        D.panel(c,150,58,200,29,{r:8});D.text(c,T.wind,160,73,[13,800],cream,'left');
        this.meter(c,279,68,this.distance/100,122,this.distance<30?red:'#ffb04b');
        this.caption(c,String(this.distance),279,72,12);
        if(this.id===67){
          c.save();c.strokeStyle=this.tied?'#93949a':gold;c.lineWidth=3;
          c.beginPath();c.ellipse(136,71,7,9,.48,0,2*Math.PI);c.stroke();
          c.beginPath();c.moveTo(132,79);c.lineTo(139,84);c.stroke();c.restore();
        }
        if(this.distance>0&&this.distance<30){
          const n=Math.ceil(this.distance/this.S.wind);
          this.caption(c,n+'번 안에 따라잡혀요',64,73,12,'#ff776a'); // 임시
        }
      }
    }
    drawHud(c,t){
      super.drawHud(c,t);
      if(!this.boardOff&&!this.frozen&&this.movesLeft()>5)this.drawHeart(c);
    }
    badge(c,text,x,y,color){
      c.save();c.font='800 12px '+H.ui.font;
      const w=c.measureText(text).width+12;
      D.rr(c,x-w/2,y-9,w,19,5);c.fillStyle='rgba(4,13,32,.9)';c.fill();
      D.text(c,text,x,y,[12,800],color,'center');c.restore();
    }
    drawBolt(c,a,preview=false){
      const b=this.boardBox(),x=b.x+(a.c+1)*b.cs,y=b.y+(a.r+1)*b.cs,w=b.cs;
      c.save();c.translate(x,y);
      c.fillStyle='rgba(255,219,0,.28)';c.fillRect(-w,-w,2*w,2*w);
      c.strokeStyle='#ffe65a';c.lineWidth=2.5;c.strokeRect(1-w,1-w,2*w-2,2*w-2);
      c.beginPath();c.arc(0,0,w*.79,0,Math.PI*2);c.stroke();
      c.fillStyle='#ffe65a';c.strokeStyle='#8c520a';c.lineWidth=1.35;
      c.beginPath();c.moveTo(2,-22);c.lineTo(-12,2);c.lineTo(-2,2);c.lineTo(-6,18);
      c.lineTo(13,-5);c.lineTo(3,-5);c.lineTo(9,-22);c.closePath();c.fill();c.stroke();
      c.beginPath();c.arc(0,w-6,13,0,7);c.fillStyle='#b6690b';c.fill();c.strokeStyle=cream;c.lineWidth=2;c.stroke();
      this.caption(c,String(a.n),0,w-6,16);c.restore();
      if(this.strike&&!preview)lightning(c,this.scene.x+this.scene.w*.72,this.scene.y+40,x,y,this.t);
    }
    drawCurrent(c,r){
      const b=this.boardBox(),y=b.y+(r+.5)*b.cs;
      for(let j=0;j<this.bd.C;j++){
        if(this.bd.grid[r][j].debris)continue;
        this.caption(c,'→',b.x+(j+.38+.22*(this.t*2%1))*b.cs,y,26,blue);
      }
      this.badge(c,T.current,b.x+34,y+(r===0?24:-24),blue);
    }
    drawOver(c){
      const b=this.boardBox(),w=b.cs,t=this.t;
      if(!this.boardOff){
        if(this.S.water){
          const y=b.y+b.h-w*this.surface,remaining=this.S.water-this.used%this.S.water;
          if(this.surface>0)wave(c,b.x,y,b.w,b.y+b.h-y+2,t,'#285a96');
          if(remaining===1&&!this.settling){
            c.fillStyle=D.rgba('#59b6ff',.19+.15*Math.sin(10*t));c.fillRect(b.x,y-w,b.w,w);
          }
          const x=b.x+b.w-29;
          this.badge(c,T.water+remaining,x,y-4,remaining===1?'#fff':'#a2dcff');
          if(this.splash){
            const k=1-this.splash/.75;
            this.caption(c,T.drain,b.x+b.w/2,y-24-20*k,16,blue);
            c.fillStyle=blue;
            for(let i=0;i<16;i++)c.fillRect(b.x+(i*53)%b.w,y-7-(20+i%7)*Math.sin(k*Math.PI),2,4);
          }
        }
        if(this.row!==null&&!this.settling)this.drawCurrent(c,this.row);
        if(this.bolt)this.drawBolt(c,this.bolt);
        if(this.flash){c.fillStyle='rgba(255,255,255,.79)';c.fillRect(this.scene.x,this.scene.y,this.scene.w,this.scene.h)}
        if(this.avoided){
          const a=this.avoided;
          this.caption(c,T.avoid,b.x+(a.c+1)*w,b.y+(a.r+1)*w-a.t*32,17,'#71ffad');
        }
      }
      super.drawOver(c);
      if(!this.talkNow&&this.notices.length&&!this.frozen){
        const s=this.scene,msg=this.notices[0].text;
        c.save();c.font='800 13px '+H.ui.font;
        const lines=H.p2.wrap(c,msg,s.w-34),w=Math.min(s.w-16,Math.max(...lines.map(l=>c.measureText(l).width))+28);
        const x=s.x+s.w/2,y=this.lr?138:108,h=12+lines.length*18;
        D.bubble(c,x-w/2,y,w,h,x,y+h+9);
        lines.forEach((line,i)=>D.text(c,line,x,y+15+18*i,[13,800],'#392010','center'));
        c.restore();
      }
    }
    drawConvo(c){
      super.drawConvo(c);
      if(this.guide)this.drawGuide(c);
      if(!this.frozen&&(this.level===this.limit-1||this.S.wind&&this.distance<15)){
        c.save();c.shadowColor=red;c.shadowBlur=26;c.strokeStyle=D.rgba(red,.28+.2*Math.cos(this.t*9));
        c.lineWidth=12;c.strokeRect(-3,-3,366,646);c.restore();
      }
      if(this.stormCover){
        c.save();c.globalAlpha=this.stormCover;
        fig(c,'wind_wall',mix(120,180,this.stormCover),mix(232,1380,this.stormCover),mix(250,1500,this.stormCover));
        c.globalAlpha=this.dark.a;c.fillStyle='#060b20';c.fillRect(0,0,360,640);c.restore();
      }
    }
    drawGuide(c){
      const b=this.boardBox(),w=b.cs,id=this.id,t=this.guide.t;
      const row=this.row??3;
      const h=id===65?[149,57,202,31]:id===61?[b.x,b.y+b.h-2*w,b.w,2*w]:
        id===62?[b.x+w,b.y+4*w,2*w,2*w]:[b.x,b.y+w*row,b.w,w];
      const [x,y,bw,bh]=h;
      c.save();
      if(id===61)wave(c,b.x,y+w,b.w,w,t,'#285a96');
      if(id===62)this.drawBolt(c,{r:4,c:1,n:2},true);
      if(id===72)this.drawCurrent(c,row);
      D.rr(c,x-2,y-2,bw+4,bh+4,5);c.rect(0,0,360,640);
      c.fillStyle='rgba(0,0,0,.45)';c.fill('evenodd');
      D.rr(c,x-2,y-2,bw+4,bh+4,5);c.lineWidth=2;c.strokeStyle=gold;c.stroke();
      const below=y<215,bx=24,by=below?y+bh+52:y-104;
      const cx=x+bw/2;
      D.bubble(c,bx,by,312,82,cx,below?by-14:y-6);
      c.font='800 15px '+H.ui.font;
      const lines=H.p2.wrap(c,T.tips[id],282);
      lines.forEach((line,i)=>D.text(c,line,180,by+21+i*20,[15,800],'#301b10','center'));
      D.text(c,H.text.tutorialMore,317,by+65,[12,800],'#845522','right');
      D.finger(c,cx,y+bh*.58+5*Math.cos(t*10.47));c.restore();
    }
  }
  H.modes.p2ch4=Storm;
})();
