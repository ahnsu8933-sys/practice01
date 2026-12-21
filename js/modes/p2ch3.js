// 2부 3장 · 한밤의 등대. 2부 공통 이동, 블록 비행, 조준, 대화와 장면 확대를 사용한다.
(function(){
  const H=window.HG, T=H.text.ch3, D=H.ui.draw;
  const clamp=x=>Math.max(0,Math.min(1,x)), mix=(a,b,k)=>a+(b-a)*k;
  const light='#e1f0ff', yellow='#ffe68c', red='#ff5141', cream='#fff4d9';
  const props={51:['bag',68,240,26],56:['stones',182,272,0],57:['launcher',196,282,60]};
  const layout=id=>id<55?{x:15,y:300,cell:46}:{x:22,y:330,cell:44};
  const next=b=>b.col===0?1:b.col===6?5:b.col+b.dir;
  // 검수용 안내 다시 보기. 다시 하기는 항상 제외한다.
  H.config.replayNightTips=false;
  const seenTips=new Set();
  const meter={x:95,y:5,w:170,h:34};
  const tau=Math.PI*2;
  function eye(c,x,y,d,color,alpha=1){
    c.save();c.translate(x,y);c.scale(d/18,d/18);c.globalAlpha=alpha;
    c.beginPath();c.moveTo(-9,0);c.bezierCurveTo(-4,-8,4,-8,9,0);c.bezierCurveTo(4,8,-4,8,-9,0);
    c.fillStyle='#210f1c';c.fill();c.lineJoin='round';c.lineWidth=2;c.strokeStyle=color;c.stroke();
    c.beginPath();c.arc(0,0,3,0,tau);c.fillStyle=color;c.fill();c.restore();
  }
  function waves(c,x,y,color){
    c.save();c.strokeStyle=color;c.lineWidth=2.2;c.lineCap='round';
    for(let i=0;i<3;i++){
      c.beginPath();c.arc(x-10,y,6+i*5,-.76,.76);c.stroke();
    }
    c.restore();
  }
  class Night extends H.modes.PuzzleChapter {
    static boardAt(st){return {...layout(st.id),rows:st.rows,cols:7}}
    static prepare(st){
      if(st.tools) Object.assign(st.tools,{x:[247,291,335],y:st.id<55?274:306,d:32,teach:null});
      if(H.cutinCfg?.toolFace) H.cutinCfg.toolFace[st.id]=st.who+'2_face_1';
    }
    get scene(){return {x:0,y:0,w:360,h:this.id<55?256:288}}
    get lift(){return this.id===51?0:this.id<55?45:25}
    setupScene(){
      this.id=this.st.id;
      if(this.S.every===1){
        // 정함: 53·58판은 네 종류 중 무작위 한 종류의 낙하 비중을 두 배로 한다.
        const colors=this.st.colors;
        colors.push(H.util.pick(colors));
      }
      this.street=this.id<55;
      this.hero={x:({51:96,54:200,56:40,57:140,58:52,59:124})[this.id]||30,foot:this.street?250:276};
      this.bubbleY=this.id===59?170:148;
      this.gauge=0; this.slot=0; this.turn=null; this.signs=[];this.feedback=null;this.warning=0;
      this.slide=1; this.dive=null; this.stir=0; this.flash=0; this.run=0;
      this.beams=(this.S.beams===2?[1,5]:this.S.beams?[0]:[]).map((col,i)=>({col,from:col,dir:i?-1:1}));
      if(this.beams.length){
        // 이동과 도구만 막는다. 매치, 낙하, 연쇄와 조준은 그대로 둔다.
        const bd=this.bd;
        bd.lightLocked=c=>this.beams.some(b=>b.col===c);
        bd.blockLight=()=>{
          bd.kick(2,.16);H.sfx.play('thud');
          if(!this.blockedOnce){this.blockedOnce=true;this.blockedTime=2}
        };
        bd.lightRisk=h=>this.lightRisk(h);
        bd.lightTool=active=>{
          if(active)this.turn={lit:0};
          else if(this.turn){
            const u=this.turn;this.turn=null;
            if(u.lit)this.finishMove(u,true);
          }
        };
        if(!bd.findMoves(1).length)this.queue(()=>bd.shuffle());
      }
    }
    lightRisk(h){
      const b=this.bd,lit=b.lightLocked;
      if(h.cells.some(([,c])=>lit(c)))return true;
      const [r,c]=h.mover,rr=r+h.dir[0],cc=c+h.dir[1];
      const a=b.cell(r,c).b,d=b.cell(rr,cc).b;
      if(!a.sp&&!d.sp)return false;
      if(a.sp&&d.sp)return true;
      if(a.sp==='steam_h')return true;
      if(a.sp==='boiler')return lit(cc-1)||lit(cc+1);
      if(a.sp==='compass')return b.grid.some(row=>row.some((k,i)=>lit(i)&&k.b?.color===d.color));
      return a.sp==='drone';
    }
    heroBase(){return this.hero.img}
    onStart(){} // 조준은 발각 시에만
    async preStart(){
      if(this.play.opt.retry)return;
      await super.preStart();
      const steps=T.tips[this.id];
      if(!steps)return;
      const key='hg.ch3.tip.'+this.id;
      if(!H.config.replayNightTips){
        if(seenTips.has(key))return;
        try{if(localStorage.getItem(key)==='1')return}catch{} // 저장 불가 시 이번 실행에서만 기억
      }
      // 시작 대화를 닫은 뒤 마지막 안내까지 기다려야 rules.start()가 호출된다.
      this.bd.enabled=false;
      this.play.hud.inert=true;
      this.play.hud.style.opacity='.55';
      await new Promise(done=>{this.guide={steps,i:0,t:0,done}});
      this.play.hud.inert=false;
      this.play.hud.style.opacity='';
      seenTips.add(key);
      try{localStorage.setItem(key,'1')}catch{}
    }
    pointer(type){
      const g=this.guide;
      if(!g)return super.pointer(type);
      if(type==='up'){
        H.sfx.play('tap');
        g.t=0;
        if(++g.i===g.steps.length){this.guide=null;g.done()}
      }
      return true;
    }
    drawGuide(c){
      const {steps,i,t}=this.guide,b=this.boardBox(),home=this.id===51;
      const ray=this.beams[0];
      const h=home?meter:{x:b.x+(i?next(ray):ray.col)*b.cs,y:b.y-9,w:b.cs,h:b.h+9};
      const cx=h.x+h.w/2,cy=home?h.y+h.h-3:b.y+b.cs*2.45;
      c.save();
      D.rr(c,h.x-1,h.y-1,h.w+2,h.h+2,home?8:4);c.rect(0,0,360,640);
      c.fillStyle='rgba(0,0,0,.45)';c.fill('evenodd');
      const gold='#ffdb78';
      c.strokeStyle=gold;c.lineWidth=2;c.shadowBlur=8;c.shadowColor=gold;
      if(i){
        // 다음 칸을 가리킬 때는 강조선까지 점선으로 맞춘다.
        c.setLineDash([7,5]);c.lineWidth=2.5;
        D.rr(c,h.x+2,h.y,h.w-4,h.h,4);c.stroke();c.setLineDash([]);
      }else{
        D.rr(c,h.x-2,h.y-2,h.w+4,h.h+4,home?8:4);c.stroke();
      }
      c.shadowBlur=0;
      const x=home?38:h.x+h.w+19,y=home?105:cy-34,w=home?284:343-x;
      if(home)D.bubble(c,x,y,w,79,cx,87);
      else H.p2.sideBubble(c,x,y,w,79,h.x+h.w+4,cy);
      c.font='800 15px '+H.ui.font;
      const msg=steps[i],split=msg.search(/[!.] /)+1;
      const lines=split?[msg.slice(0,split),msg.slice(split+1)]:H.p2.wrap(c,msg,w-26);
      lines.forEach((s,j)=>D.text(c,s,x+w/2,y+20+20*j,[15,800],'#2a1a10','center'));
      D.text(c,H.text.tutorialMore,x+w-15,y+62,[12,800],'#805221','right');
      const k=(1-Math.cos(t*tau/.6))/2;
      c.save();c.globalAlpha=1-k;c.strokeStyle=gold;c.lineWidth=2;
      c.beginPath();c.arc(cx,cy,6+15*k,0,tau);c.stroke();c.restore();
      c.translate(cx,cy+9*k);c.rotate(-.32);D.finger(c,0,0);
      c.restore();
    }
    convo(lines,skip){return super.convo(lines,skip||this.play.opt.retry)}
    missionDef(){
      const d=super.missionDef(), card=T.cards[this.id], last=this.id===59;
      d.card=()=>card; d.tip=()=>card.failSub; d.near=()=>card.fail;
      d.labelAt={x:8,y:this.scene.h+6,w:last?170:218,h:25};
      d.label=()=>[(H.text.stageHelp?.[this.id]?.name)||card.goal,last?Math.floor(this.progressK()*100)+'%':this.done()+'/'+this.total];
      d.badge=(ctx,x,y,s)=>H.drawFit(ctx,H.img(d.icon),x,y,s,s);
      return this.goalBand(d);
    }
    judge(){
      if(this.bd.busy||this.pend||this.dive||this.stir>0||this.jobs.length)return null;
      return this.goalDone()?'win':this.movesLeft()?null:'fail';
    }
    bigDue(){return false}
    hzStep(dt,active){
      this.hz.aimAt=Infinity;
      super.hzStep(dt,active);
    }
    // 2장과 동일한 조준 판정. 정함: 현재 빛 줄에 걸친 2×2 중 맨 윗줄과 장애물을 피한다.
    pickAim(){
      const choices=[];
      for(let r=1;r<this.bd.R-1;r++)for(let c=0;c<6;c++){
        if(this.beams.some(b=>b.col===c||b.col===c+1)&&
          this.aimCells({r,c}).every(([i,j])=>this.hzCellOk(i,j))) choices.push({r,c});
      }
      return choices.length?H.util.pick(choices):null;
    }
    detect(){
      const nearest=this.beams.reduce((a,b)=>Math.abs(this.beamX(a)-this.hero.x)<Math.abs(this.beamX(b)-this.hero.x)?a:b);
      this.dive={t:0,beam:nearest};
      this.alarmOn=true; H.sfx.play('siren');
    }
    onBoard(name,d){
      if(this.frozen)return;
      if(name==='swapOk'){
        this.turn={lit:0,max:0,special:false,green:this.id===59&&this.slot===4};
      }
      const u=this.turn;
      if(u){
        if(name==='match'&&this.id===51){
          for(const g of d.groups)if(g.cells.length>u.max){
            u.max=g.cells.length; u.at=g.cells[Math.floor(u.max/2)];
            if(u.max>=5&&!u.fx)this.trace(u,u.at);
          }
        }
        if(name==='special'&&this.id===51){u.special=true;u.at=[d.r,d.c]}
        if(name==='clear'||name==='special'){
          // 합친 특수 블록은 두 자리, 빛이 겹친 열은 한 번만 센다.
          for(const at of d.other?[[d.r,d.c],d.other]:[[d.r,d.c]]){
            if(this.beams.some(b=>b.col===at[1])){u.lit++;this.trace(u,at)}
          }
        }
      }
      super.onBoard(name,d);
      if(name==='clear'&&u?.green&&this.accepts(d.color)){
        this.launch('block_'+d.color,d);this.launch('block_'+d.color,d);
      }
      if(name==='moved'&&u){this.turn=null; this.finishMove(u)}
    }
    finishMove(u,tool=false){
      const before=this.gauge;
      if(this.id===51){
        // 정함: 특수 폭발 가산은 한 수에 한 번. 연쇄 중 가장 큰 묶음 한 개만 계산한다.
        const add=(u.max>=5?30:u.max===4?12:0)+(u.special?30:0);
        if(add)this.signs.push({txt:T.creak,at:u.at,t:0});
        this.gauge=Math.max(0,this.gauge+add-4);
        if(u.fx)u.fx.delta=add-4;
        if(this.gauge>=100){
          this.gauge=40; this.used=Math.min(this.S.moves,this.used+2); this.stir=1.5; this.movePop=1;
          H.sfx.play('alarm');
        }
        if(this.movesLeft()<=5)H.sfx.play('heart');
      }else{
        const cap=this.hz.aim&&!this.hz.aim.done?99:100;
        this.gauge=Math.max(0,Math.min(cap,this.gauge+(u.lit?8*u.lit:-2)));
        if(u.fx)u.fx.delta=this.gauge-before;
        if(!tool&&this.used%this.S.every===0){
          for(const b of this.beams){b.from=b.col;b.col=next(b);b.dir=b.col-b.from}
          this.slide=0;
          this.bd.clearHint();this.bd.setSel(null);
          if(!this.bd.findMoves(1).length)this.queue(()=>this.bd.shuffle());
        }
        if(this.gauge===100)this.detect();
        if(!tool&&this.id===59){
          this.slot=(this.slot+1)%6;
          if(this.slot===4)H.sfx.play('signal');
        }
      }
      if(before<70&&this.gauge>=70)this.warning=1.2;
      if(u.fx){
        u.fx.until=Math.max(1.15,u.fx.t+.65);
      }else if(this.id!==51){
        this.feedback={t:0,points:[],safe:true,until:.75};
      }
      if(this.locked())this.bd.enabled=false;
    }
    locked(){return this.slide<0.3||!!this.dive||this.stir>0||this.pend>0}
    step(dt,active){
      super.step(dt,active);
      this.slide+=dt;
      if(this.blockedTime>0)this.blockedTime=Math.max(0,this.blockedTime-dt);
      if(this.guide)this.guide.t+=dt;
      this.tickFeedback(dt);
      this.flash=Math.max(0,this.flash-dt);
      this.stir=Math.max(0,this.stir-dt);
      this.run=Math.max(0,this.run-dt);
      if(this.travel){
        const k=1-this.run/0.4;
        this.hero.x=mix(this.travel.from,this.travel.to,k*(2-k));
        if(!this.run)this.travel=null;
      }
      this.signs=this.signs.filter(f=>(f.t+=dt)<0.6);
      if(this.dive){
        const a=this.dive;
        a.t+=dt;
        if(a.t>=0.6&&this.alarmOn){
          this.alarmOn=false;this.gauge=50;
          const pos=this.pickAim();
          if(pos){
            this.hz.aim={...pos,n:this.aimN(),pop:1,fire:false,done:false,green:0,fade:1};
            this.hz.hang={t:0}; H.sfx.play('droneHit');
          }
        }
        if(a.t>=1.2)this.dive=null;
      }
      if(active)this.bd.enabled=!this.locked()&&!this.judge();
    }
    flyTarget(){
      const p=props[this.id], h=this.hero;
      if(this.id===54)return {x:209,y:196};
      if(this.id>=57)return {x:this.id===59?175:193,y:this.id===57?238:this.id===59?234:232};
      if(p)return {x:p[1],y:p[2]-12};
      return {x:h.x,y:h.foot-56};
    }
    launch(img,d){
      if(this.id===54&&!this.pend)this.flash=0.4;
      super.launch(img,d);
    }
    work(){
      if([52,53,55].includes(this.id)){
        this.run=0.4;this.travel={from:this.hero.x,to:this.hero.x};
      }
    }
    arrive(f){
      super.arrive(f);
      if(this.travel)this.travel.to=mix(30,this.street?300:260,this.progressK());
    }
    toStage(i){
      super.toStage(i);
      const p=props[this.id];
      if(p){this.sparkleAt(p[1],p[2]-(p[3]||22)/2,25,12);H.sfx.play('chime')}
    }
    async winTalk(){
      await super.winTalk();
      if(this.id===51){
        this.exit={k:0};await this.tw.to(this.exit,{k:1},1.6,{ease:'inOutQuad'});
      }
    }
    beamX(b,drone=false){
      const l=layout(this.id);
      return l.x+(mix(b.from,b.col,clamp(this.slide/(drone?0.3:0.25)))+0.5)*l.cell;
    }
    drawActors(c){
      const {person,fig,glow,torch}=H.nightArt;
      const id=this.id, t=this.t, h=this.hero, blink=this.gauge>=70||this.dive;
      const alt=(period=.22)=>1+Math.floor(t/period)%2;
      if(id>=57){c.fillStyle='rgba(4,13,47,.25)';c.fillRect(0,-25,360,641)}
      if(id===51){
        person(c,this.stir?'nuri3_stir':'nuri3_sleep',198+(blink?Math.sin(t*32):0),214,26);
        if(!this.stir&&!(this.feedback?.t<.85))D.text(c,'z z',236,177-(blink?0:Math.sin(t*2)*5),[12,800],light,'center');
        // 정함: 짐을 싸는 그림에는 가방이 그려져 있다. 손이 같은 가방에 닿도록 뒤집는다.
        const packing=this.pend>0&&!this.stir&&!this.exit;
        if(!this.exit&&!packing)fig(c,'bag_'+(1+this.stageNo),68,240,26);
        if(this.exit)person(c,'sol3_sneak_'+alt(.25),mix(120,310,this.exit.k),246,74,false,clamp((1-this.exit.k)*7));
        else if(packing)person(c,'sol3_pack',81,244,50,true);
        else person(c,'sol3_sneak_1',120,246,74);
        return;
      }
      if(!this.rescued)this.sources(c);
      const f=this.feedback;
      const jump=f&&!f.safe?2*Math.sin(Math.PI*clamp(f.t/.4)):0;
      if(id<=53){
        const running=!blink&&this.run>0;
        person(c,running?'sol2_run_'+alt(.12):'sol3_hide_bag',h.x,250-jump,running?58:44);
      }else if(id===54){
        const on=this.pend>0||this.goalDone();
        if(blink&&!on)person(c,'sol3_hide_bag',200,250-jump,44);
        else person(c,on?'sol3_flash_on':'sol3_flash_off',200,250-jump,58);
        if(on)torch(c,200,250-jump,this.rescued ? .4:this.flash/.4);
      }else{
        if(id===56){
          // 정함: 둑 사이 돌의 폭은 3칸 정도
          const name='stones_'+(1+this.stageNo), im=H.img(name);
          if(im)fig(c,name,182,272,132*im.height/im.width);
        }
        if(id>=57){
          const x=id===59?178:196,y=id===57?282:id===58?276:278;
          fig(c,'launcher_'+(id===57?1+this.stageNo:3),x,y,60);
          if(id>=58){
            const k=this.progressK();
            glow(c,x-3,y-44,6+13*k,'#64caff',.15+.7*k);
            glow(c,x-3,y-44,4+3*k,'#dcffff',k);
          }
        }
        if(id===55||id===56||id===58){
          const y=276-jump-(id===55?3*Math.sin(this.run/.4*Math.PI):0);
          person(c,'neoul3_hide_emp',h.x,y,58);
          person(c,'sol3_hide_bag',h.x+44,y,44);
        }else if(id===57){
          person(c,blink?'neoul3_hide_emp':'neoul2_wrench_'+alt(),140,278-jump,blink?58:62);
          person(c,'sol2_radio_talk',60,278,50);
        }else{
          const now=this.slot===4&&!this.frozen;
          person(c,now?'sol3_now':'sol2_radio_talk',50,278,50);
          person(c,blink&&!this.goalDone()?'neoul3_hide_emp':'neoul3_lever',124,278-jump,blink?58:62);
          if(now){
            H.p2.sideBubble(c,19,189,61,25,55,223);
            D.text(c,T.count[4],49,202,[13,900],'#251521','center');
          }
        }
      }
    }
    sources(c){
      const {fig,beam,glow}=H.nightArt, a=this.dive, s=this.scene;
      const plunge=a?Math.sin(Math.PI*a.t/1.2):0;
      const btm=layout(this.id).y, half=layout(this.id).cell/2;
      const danger=a&&a.t<.8;
      const color=danger?red:this.street?light:yellow;
      if(!this.street)fig(c,'guide_on',288,128,72);
      const cones=[];
      for(const [i,b] of this.beams.entries()){
        let x=288,y=113;
        const col=this.beamX(b),dive=a?.beam===b;
        if(this.street){
          x=this.beamX(b,true);y=mix(121,132,clamp((x-175)/45))+2*Math.sin(this.t*3+i);
          if(dive){x=mix(x,this.hero.x,plunge*.8);y=mix(y,184,plunge)}
          fig(c,dive?'drone_search_dive':'drone_search',x,y,62,b.dir>0);
          x+=b.dir*3;y-=8;
        }else if(dive){
          fig(c,'drone_search_dive',mix(288,this.hero.x,plunge*.85),mix(120,206,plunge),58,false,clamp(plunge*5));
        }
        if(this.boardOff||cones.some(q=>Math.abs(q.x-col)<.1))continue;
        cones.push({x:col});
        beam(c,x,y,col-half,btm,col+half,btm,color,danger ? .62:.36);
        const f=this.feedback,base=mix(col,this.hero.x,this.gauge/100);
        const reach=f?Math.sin(Math.PI*.5*clamp(f.t/.3))*clamp((.75-f.t)/.45):0;
        const dir=Math.sign(this.hero.x-base)||(this.hero.x>180?1:-1);
        const dist=f?.safe?-34:Math.min(36,Math.abs(this.hero.x-base));
        const px=Math.max(10,Math.min(350,base+dir*dist*reach));
        glow(c,px,s.h-8,43+reach*10,color,.68+.3*reach,.23);
        if(reach)glow(c,px,s.h-8,24,color,reach,.3);
        glow(c,x,y,13,color,.65);
      }
    }
    drawLamps(){} // 3장은 발각 순간에만 경보
    drawScene(c){
      super.drawScene(c);
      if(this.zoom.k>0)return;
      c.fillStyle='#c9963a';c.fillRect(0,this.scene.h,360,3);
      if(this.boardOff)return;
      this.status(c);
    }
    status(c){
      if(this.dive?.t<.8){
        this.outline(c,'!',this.hero.x+15,this.hero.foot-72,26,red);
        this.outline(c,T.found,this.street?180:74,98,16,'#ff7963');
      }
      if(this.id===59){
        if(this.slot>0&&this.slot<4)H.nightArt.owlRadio(c,T.count[this.slot],8,86,151,43);
        D.panel(c,186,294,166,26,{r:6});
        D.text(c,T.window,192,307,[10,800],cream,'left');
        for(let i=0;i<6;i++){
          const cx=231+i*19;
          D.rr(c,cx,300,17,14,2);c.fillStyle=i===4?'#51ce70':'#070e21';c.fill();
          if(i===this.slot){c.fillStyle='#fff';c.fillRect(cx+7,297,3,20)}
        }
      }
    }
    outline(c,text,x,y,size,color){
      c.save();c.font='900 '+size+'px '+H.ui.font;c.textAlign='center';c.textBaseline='middle';
      c.strokeStyle='#170e16';c.lineWidth=3;c.lineJoin='round';c.strokeText(text,x,y);
      c.fillStyle=color;c.fillText(text,x,y);c.restore();
    }
    // 연쇄는 한 수로 모은다. 실제 수치 정산은 기존대로 moved에서만 한다.
    trace(u,at){
      if(!u.fx){
        u.fx=this.feedback={t:0,from:this.gauge,points:[]};
      }
      const f=u.fx;
      // 0.45초보다 긴 연쇄는 현재까지 모인 양을 미리 보여 준다.
      const cap=this.hz?.aim&&!this.hz.aim.done?99:100;
      f.delta=this.id===51?26:Math.min(cap-f.from,8*u.lit);
      if(f.points.length<4)f.points.push({at,start:f.t});
    }
    tickFeedback(dt){
      const f=this.feedback;
      this.warning=Math.max(0,this.warning-dt);
      if(!f)return;
      f.t+=dt;
      if(!f.arrived&&f.points.length&&f.t>=.45){
        f.arrived=true;
        if(this.id!==51)H.sfx.play('nightAlert',f.from+f.delta>=70);
      }
      if(f.until&&f.t>=f.until)this.feedback=null;
    }
    drawFeedback(c){
      const f=this.feedback,home=this.id===51;
      if(!f||this.boardOff)return;
      const b=this.boardBox();
      for(const [i,{at,start}] of f.points.entries()){
        const a=clamp((f.t-start)/.45);
        if(a>=1)continue;
        const arc=Math.sin(a*Math.PI);
        const x=mix(b.x+(at[1]+.5)*b.cs,meter.x+17,a)+arc*(26+i*17);
        const y=mix(b.y+(at[0]+.5)*b.cs,22,a)-arc*34;
        c.save();c.shadowBlur=5;c.shadowColor='#330610';
        if(home){
          c.beginPath();c.arc(x,y,13,0,tau);c.fillStyle='#44202a';c.fill();
          waves(c,x,y,'#ffda70');
        }else{
          H.nightArt.glow(c,x,y,16,'#ff392d',.95);
          eye(c,x,y,14,'#ff5042');
        }
        c.restore();
      }
      if((f.arrived&&f.delta>0&&!this.stir)||f.safe){
        const n=f.safe?'−2':'+'+f.delta;
        c.save();c.globalAlpha=f.until?clamp((f.until-f.t)*5):1;
        this.outline(c,n,206,56,f.safe?15:19,f.safe?'#67ff9f':'#ff8a64');
        c.restore();
      }
    }
    drawMeter(c){
      const f=this.feedback,home=this.id===51;
      const pop=f?.arrived?Math.sin(Math.PI*clamp((f.t-.45)/.25)):0;
      let v=this.gauge;
      if(f?.points.length&&!f.arrived)v=f.from;
      else if(f?.arrived&&!f.until)v=Math.min(100,f.from+f.delta);
      const danger=v>=70, pulse=.5+.5*Math.cos(this.t*tau/.5);
      const col=danger?'#ff3f39':v<50?'#66dc93':'#ffae35';
      c.save();c.translate(180+(pop?3*Math.sin((f.t-.45)*tau*12):0),22);
      c.scale(1+.15*pop,1+.15*pop);c.translate(-85,-17);
      D.panel(c,0,0,170,34,{r:7});
      if(danger){
        c.save();c.globalAlpha=.12+.32*pulse;
        D.rr(c,2,2,166,30,6);c.fillStyle='#ff3024';c.fill();c.restore();
      }
      if(home)waves(c,17,17,'#ffce6a');
      else eye(c,17,17,18,danger?'#ff8677':'#ffce6a');
      D.text(c,home?T.noise:T.alert,30,17,[home?14:12,800],cream,'left');
      const left=home?97:86,w=161-left;
      D.rr(c,left,8,w,18,5);c.fillStyle='#100f21';c.fill();c.strokeStyle=cream;c.lineWidth=1;c.stroke();
      c.save();c.clip();c.fillStyle=col;c.globalAlpha=danger ? .57+.43*pulse : 1;
      c.fillRect(left,8,w*v/100,18);c.restore();
      this.outline(c,String(v),left+w/2,17,12,'#ffffff');
      c.restore();
    }
    drawWarning(c){
      if(!this.warning||this.frozen||this.dive||this.stir)return;
      const home=this.id===51,x=home?119:this.hero.x;
      const text=T.caution[home?0:this.street?1:2];
      const y=home?134:this.street?166:179;
      const bx=Math.min(232,Math.max(10,x-59));
      c.save();c.globalAlpha=clamp(this.warning*6);
      D.bubble(c,bx,y,118,28,x,y+38);
      D.text(c,text,bx+59,y+14,[13,800],'#30191b','center');c.restore();
    }
    drawConvo(c){
      if(!this.frozen&&!this.alarmOn&&this.gauge>=90){
        const beat=this.t%1;
        const pulse=Math.max(0,1-Math.abs(beat-.17)*6,.72-Math.abs(beat-.44)*6);
        c.save();c.globalAlpha=.25*pulse;
        for(const [x,y,dx,dy] of [[0,0,32,0],[360,0,-32,0],[0,0,0,32],[0,640,0,-32]]){
          const g=c.createLinearGradient(x,y,x+dx,y+dy);
          g.addColorStop(0,'#ff2115');g.addColorStop(1,'#ff211500');
          c.fillStyle=g;c.fillRect(x,y,dx||360,dy||640);
        }
        c.restore();
      }
      super.drawConvo(c);
      if(this.guide)this.drawGuide(c);
      if(this.blockedTime>0&&!this.frozen){
        const x=Math.max(10,Math.min(152,this.hero.x-95)),y=this.street?142:165;
        D.bubble(c,x,y,198,34,x+83,y+44);
        D.text(c,T.blocked[this.street?0:1],x+99,y+17,[14,800],'#321e11','center');
      }
    }
    drawOver(c){
      const b=this.boardBox(),w=b.cs;
      if(!this.boardOff){
        const color=this.dive?.t<.8?red:this.street?light:yellow, seen=new Set();
        c.save();
        const upcoming=new Set();
        for(const ray of this.beams){
          const x=this.beamX(ray)-w/2;
          c.fillStyle=color;c.strokeStyle=color;
          if(!seen.has(x)){
            seen.add(x);
            c.fillStyle='#000';c.globalAlpha=.2;c.fillRect(x,b.y,w,b.h);c.fillStyle=color;
            c.globalAlpha=.3;c.fillRect(x,b.y,w,b.h);
            c.globalAlpha=.9;c.lineWidth=2;c.strokeRect(x+1,b.y+1,w-2,b.h-2);
            c.globalAlpha=.16;c.fillRect(x,this.scene.h,w,b.y-this.scene.h);
            for(let r=0;r<this.bd.R;r++)eye(c,x+w/2,b.y+(r+.5)*w,18,color,.18);
          }
          const to=next(ray),nx=b.x+to*w,dir=Math.sign(to-ray.col);
          upcoming.add(nx);
          c.globalAlpha=(this.used+1)%this.S.every===0?.95:.4;
          c.setLineDash([6,5]);c.lineWidth=1.8;c.beginPath();
          for(const dx of [2,w-2]){c.moveTo(nx+dx,b.y+2);c.lineTo(nx+dx,b.y+b.h-2)}
          c.stroke();c.setLineDash([]);
          c.shadowColor='#151426';c.shadowBlur=3;
          const tx=x+w/2+dir*w*.75,ty=b.y+13;
          c.lineWidth=2.6;c.beginPath();c.moveTo(x+w/2,ty);c.lineTo(tx,ty);c.stroke();
          c.beginPath();c.moveTo(tx+dir*5,ty);c.lineTo(tx-dir*3,ty-5);c.lineTo(tx-dir*3,ty+5);c.fill();c.shadowBlur=0;
        }
        for(const x of upcoming)if(!seen.has(x))eye(c,x+w/2,b.y,16,color,.4);
        for(const x of seen){
          c.save();c.translate(x+w/2,b.y);c.globalAlpha=1;c.lineWidth=2.8;
          c.fillStyle='#281a15';c.beginPath();c.arc(0,0,10,0,tau);c.fill();
          c.strokeStyle='#efbe65';c.beginPath();c.arc(0,-2,4,Math.PI,2*Math.PI);c.stroke();
          c.fillStyle='#efbe65';c.fillRect(-7,-2,14,9);c.fillStyle='#362110';c.fillRect(-1,1,2,4);
          c.restore();
        }
        c.restore();
      }
      super.drawOver(c);
      this.drawWarning(c);
      for(const {txt,at,t} of this.signs){
        this.outline(c,txt,b.x+(at[1]+.5)*w,b.y+(at[0]+.5)*w-32*t,16,'#ff9a43');
      }
    }
    drawHud(c,t){
      if(this.hz)super.drawHud(c,t);
      else{
        const n=this.movesLeft();
        D.hudMoves(c,n,t,n<=5&&!this.frozen,1-this.movePop,this.minus,n<=3&&!this.frozen);
        if(n<=5&&!this.frozen)this.drawHeart(c);
        if(this.stir>.5)this.outline(c,'−2',69,56,19,red);
      }
      if(!this.boardOff)this.drawMeter(c);
    }
    drawTop(c){
      super.drawTop(c);
      if(this.boardOff)return;
      const a=this.hz?.aim;
      if(this.dive&&a&&!a.done&&this.dive.t<.9){
        const b=this.boardBox();
        c.save();c.strokeStyle='#ff4437';c.shadowBlur=5;c.shadowColor=red;c.lineWidth=2.5;
        c.beginPath();c.moveTo(meter.x+17,meter.y+meter.h);
        c.lineTo(b.x+(a.c+1)*b.cs,b.y+(a.r+1)*b.cs);c.stroke();c.restore();
      }
      this.drawFeedback(c);
    }
  }
  H.modes.p2ch3=Night;
})();
