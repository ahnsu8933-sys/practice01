// 2부 5장 · 다섯이 모인 밤. 화면 문구는 임시.
(function(){
  const H=window.HG,T=H.text.ch5,D=H.ui.draw,base=H.modes.p2.prototype;
  const clamp=x=>Math.max(0,Math.min(1,x)),mix=(a,b,k)=>a+(b-a)*clamp(k);
  const frame=(t,d=.2)=>1+Math.floor(t/d)%2;
  function bar(c,x,y,w,h,k,col){
    c.save();D.rr(c,x,y,w,h,h/2);c.fillStyle='#121529';c.fill();
    c.save();c.clip();c.fillStyle=col;c.fillRect(x,y,w*clamp(k),h);c.restore();
    c.strokeStyle='#fff6db';c.lineWidth=1;c.stroke();c.restore();
  }
  function panel(c,x,y,w,h,color='#c9963a'){
    c.save();D.rr(c,x,y,w,h,7);c.fillStyle='#17172b';c.fill();
    c.strokeStyle=color;c.lineWidth=1.7;c.stroke();c.restore();
  }
  function meter(c,name,value,col){
    panel(c,214,206,140,26);
    const wide=name.length>=4;
    D.text(c,name,222,219,[wide?10.5:12,900],'#fff4d8','left');
    bar(c,wide?277:275,215,wide?68:70,8,value/100,col);
  }
  function radio(c,pilot,line,x,y,w,h,color){
    panel(c,x,y,w,h,color);
    H.drawFit(c,H.img('pilot_'+pilot+'_bust'),x+h*.49,y+h/2,h-5,h-5);
    const big=h>60;
    D.text(c,pilot==='maru'?'강마루':'도바위',x+h,y+h*.24,[big?14:11,900],color,'left');
    c.save();c.font='800 '+(big?15:12)+'px '+H.ui.font;
    H.p2.wrap(c,line,w-h-10).forEach((s,i)=>D.text(c,s,x+h,y+h*.55+i*(big?19:14),[big?15:12,800],'#fff6d8','left'));
    c.restore();
  }
  H.shelterArt={radio,frame,clamp,mix};
  // 82판은 3장 빛줄 판정을, 나머지는 2장 공습·침대·천장 판정을 상속한다.
  const Layout=Parent=>class extends Parent{
    static boardAt(){return {x:15,y:284,cell:46,rows:7,cols:7}}
    static prepare(st){
      Object.assign(st.tools,{x:[247,291,335],y:258,d:32,teach:null});
      H.cutinCfg.toolFace[st.id]=st.who+'2_face_1';
    }
    get scene(){return {x:0,y:0,w:360,h:240}}
    get lift(){return this.id===82?40:this.id<=84?50:this.id===89?60:70}
    missionDef(){
      const d=base.missionDef.call(this),card=T.cards[this.id];
      d.card=()=>card;d.tip=()=>card.failSub;d.near=()=>card.fail;d.people=null;
      d.labelAt={x:8,y:246,w:218,h:25};
      d.label=()=>[(H.text.stageHelp?.[this.id]?.name)||card.goal,this.got+'/'+this.S.need];
      return this.goalBand(d);
    }
    convo(lines,skip){if(!this.play.opt.retry)return super.convo(lines,skip)}
    drawScene(c){
      base.drawScene.call(this,c);
      if(this.zoom.k>0)return;
      c.fillStyle='#c9963a';c.fillRect(0,240,360,3);
      if(!this.boardOff)this.status(c);
    }
  };
  class Yard extends Layout(H.modes.p2ch3){
    setupScene(){super.setupScene();this.street=true;this.hero.foot=214;this.stop=0;this.bubbleY=110}
    beamX(b){return 38+46*mix(b.from,b.col,this.slide/.3)}
    flyTarget(){return {x:this.hero.x,y:175}}
    arrive(f){
      super.arrive(f);
      const stop=Math.min(4,Math.floor(this.progressK()*4));
      if(this.stop!==stop){
        this.stop=stop;this.run=.4;
        this.travel={from:this.hero.x,to:[30,117,184,240,300][stop]};
      }
    }
    locked(){return super.locked()||!!this.travel}
    judge(){if(!this.locked())return super.judge()}
    finishMove(u,tool){
      super.finishMove(u,tool);
      if(!this.warned&&this.gauge>=70){this.warned=true;this.say2(['누리',4,'숨 참아…'],1.5,false)}
    }
    drawWarning(){}
    drawActors(c){
      const x=this.beamX(this.beams[0]),y=76+(this.dive?65*Math.sin(Math.PI*this.dive.t/1.2):3*Math.sin(this.t*3));
      const col=this.dive?'#ff6c49':'#fff7bc';
      H.nightArt.beam(c,x,y,x-23,240,x+23,240,col,.55);
      H.nightArt.glow(c,x,y,15,col);
      H.scene.drawFig(c,this.dive?'drone_search_dive':'drone_search',x,y+7,31);
      H.scene.drawFig(c,this.travel?'nuri5_run_'+frame(this.t,.15):'nuri5_hide',this.hero.x,214,54);
    }
    status(c){meter(c,H.text.ch3.alert,this.gauge,this.gauge>=70?'#ff6951':'#76d584')}
    drawHud(c,t){base.drawHud.call(this,c,t)}
    drawTop(c){
      H.modes.PuzzleChapter.prototype.drawTop.call(this,c);
      const f=this.feedback;
      if(!f||this.boardOff)return;
      for(const {at:[r,col],start} of f.points){
        const k=clamp((f.t-start)/.45);
        if(k<1)H.nightArt.glow(c,mix(38+46*col,282,k),mix(307+46*r,219,k),10,'#ffb442');
      }
      if(f.arrived||f.safe)D.text(c,f.safe?'−2':'+'+f.delta,324,195,[14,900],f.safe?'#96ffc0':'#ffac68','center');
    }
  }
  class Shelter extends Layout(H.modes.p2ch2){
    setupScene(){
      super.setupScene();
      this.hero.x=({79:245,81:70,83:262,84:262,85:300})[this.id]||180;
      this.wall=this.S.wall;this.bend=20;this.bubbleY=106;
      this.trips=[];this.delivered=0;this.broken=0;this.shock=0;
      if(this.id===87)this.alarmOn=false;
    }
    onStart(){if(this.id!==87)return super.onStart()}
    hintPref(cells,colors){
      return this.id===88&&colors.includes('medical')&&super.hintPref(cells,colors);
    }
    bigDue(){return this.hz.bigN<this.S.raids&&super.bigDue()}
    untilBig(){return this.hz.bigN<this.S.raids?super.untilBig():Infinity}
    bombTargets(){return super.bombTargets().map(p=>({...p,type:'rubble'}))}
    startRaid(kind){
      super.startRaid(kind);
      if(this.id===79&&!this.shouted){
        this.shouted=true;this.say2(['솔',4,T.alert[79]],1.5,false);
      }
    }
    raidCutin(t){
      const done=super.raidCutin(t),s=T.alert[this.id];
      if(s)Object.assign(this.hz.cut,{face:4,shout:[s]});
      return done;
    }
    seqNext(){
      super.seqNext();
      const s=this.hz.seq;
      if(s&&s.ph[s.i]==='pass')s.say=null;
    }
    bomb(){
      if(this.S.wall>0){
        this.wall=Math.max(0,this.wall-30);this.broken=.7;
        if(this.wall<30&&!this.warned){this.warned=true;this.say2(['다온',4,'판자가 떨어져! 다시 막아!'],1.6,false)}
        if(!this.wall)this.critical=true;
      }
      return super.bomb();
    }
    onBoard(name,d){
      if(this.frozen)return;
      if(name==='clear'){
        if(this.S.wall>0&&d.color==='material')this.wall=Math.min(100,this.wall+1);
        if(this.id===86&&this.accepts(d.color))this.bend=Math.max(0,this.bend-1);
      }
      super.onBoard(name,d);
      if(name==='moved'&&this.id===86&&this.used%(H.ruleConst?.DOOR_EVERY||4)===0){
        this.bend=Math.min(100,this.bend+(H.ruleConst?.DOOR_BEND||15));
        this.shock=.55;this.shake(3,.35);this.bd.kick(3,.35);H.sfx.play('slam');
        if(this.bend>=70&&!this.warned){this.warned=true;this.say2(['다온',4,'문이 휜다…!'],1.5,false)}
        if(this.bend===100)this.critical=true;
      }
    }
    slideTurn(){
      // 첫 네 칸이 소진되면 다음 낙하 지점을 먼저 보여 준 뒤 한 칸만 보충한다.
      super.slideTurn();
      const b=this.bd;
      if(this.used%3===2&&!this.arrow){
        const cols=b.grid[0].flatMap((k,i)=>k.b&&!k.b.sp?[i]:[]);
        if(cols.length){
          this.flying={col:H.util.pick(cols),pic:'rubble_indoor_'+(1+this.hz.rub%6)};
          this.previewCount++;
        }
      }else if(this.used%3===0&&this.flying){
        const {col,pic}=this.flying;this.flying=null;
        this.queue(async()=>{
          const k=b.grid[0][col];
          if(!k.b||k.b.sp)return;
          await this.flyDebris(0,col,pic);
          this.toRubble(k,'indoor');k.look=pic;k.slides=true;
          if(!b.findMoves(1).length)await b.shuffle();
        });
      }
    }
    checkStage(){
      super.checkStage();
      if(this.id===80)this.wall=100*this.progressK();
    }
    rescueOne(){
      if(this.id!==87)this.trips.push({i:this.saved-1,t:0});
      H.sfx.play('ding');
    }
    midSay(){
      if(this.id!==84)return super.midSay();
      if(this.fleet)return;
      this.fleet={t:0};this.bd.enabled=false;this.alarmOn=false;
      this.hzEnd();this.hz.aimAt=Infinity;this.drones.length=0;
      H.sfx.play('radio');H.sfx.play('swish');
    }
    locked(){return !!(this.fleet?.t<1.5||this.trips.length||this.shock>0||this.jobs.length||this.pend)}
    pointer(...args){return this.locked()||super.pointer(...args)}
    judge(){return this.locked()?null:super.judge()}
    step(dt,active){
      super.step(dt,active);
      this.broken=Math.max(0,this.broken-dt);this.shock=Math.max(0,this.shock-dt);
      if(this.fleet&&this.fleet.t<1.5){
        this.fleet.t+=dt;
        if(!this.fleet.hit&&this.fleet.t>=.45){this.fleet.hit=true;H.sfx.play('crack')}
      }
      if(this.trips.length&&(this.trips[0].t+=dt)>=.86){this.trips.shift();this.delivered++}
      if(active&&this.locked())this.bd.enabled=false;
    }
    flyTarget(d){
      const [x,y]=({
        79:[282+15*Math.min(3,this.saved),168],80:[216,145],81:[36,211],83:[216,145],
        84:[216,145],85:[38+45*Math.min(3,this.saved),this.saved===0?139:164],86:[300,156],87:[318,165],
        88:[d?.c<3?264:316,146],89:[180,183]
      })[this.id];
      return {x,y};
    }
    status(c){
      const id=this.id;
      if(this.wall!=null){
        const v=this.wall;
        meter(c,'방벽',v,v<60&&id!==80?'#ff6945':'#84c7ff');
      }
      if(id===86){
        meter(c,'문 휨',this.bend,this.bend>=70?'#ff5645':'#ef9a3a');
        panel(c,102,208,107,22);
        D.text(c,'다음 충격까지 '+((H.ruleConst?.DOOR_EVERY||4)-this.used%(H.ruleConst?.DOOR_EVERY||4)),155,219,[11,800],'#ffdf96','center');
      }

      if(this.kind==='rescue'&&!this.goalDone()){
        const {x,y}=this.flyTarget();
        bar(c,x-15,y,30,5,(this.got-this.saved*this.S.per)/this.S.per,'#7be28d');
        if(id===87)D.text(c,'봄이',x,154,[12,900],'#fff6db','center');
      }
      if(id===88)this.beds.forEach((n,i)=>bar(c,243+52*i,136,42,6,n/this.bedGoal,i?'#65e799':'#ff7666'));
    }

    drawActors(c){
      const id=this.id,t=this.t,f=frame(t),working=t<this.working,trip=this.trips[0];
      const fig=(key,x,h,y=226,flip=false)=>H.scene.drawFig(c,key,x,y,h,flip,1);
      if(id===79){
        for(let i=0;i<4;i++){
          const a=i<3?'kinder_'+'abc'[i]+'_':'friend_1_';
          if(i<this.delivered)fig(a+(i<3?'sit':'safe'),35+i*26,i<3?30:38);
          else if(i!==trip?.i)fig(a+(i<3?'wait':'stand'),282+i*15,i<3?34:44,219+i%2*7);
        }
        fig('yeseo_relief',150,46);
        if(trip)fig('sol5_lead_kid',mix(274,45+26*trip.i,trip.t/.86),66,226-2*Math.abs(Math.sin(17*t)),true);
        else fig('sol2_idle',this.delivered===4?117:245,66);
      }
      if(id===80||id===81||id===83||id===84){
        const level=id===80?this.stageNo+1:id===81||this.wall>=60?3:this.wall>=30?2:1;
        for(const x of [196,236])fig('window_'+level,x,58,174);
        if(this.broken){
          const k=1-this.broken/.7;
          for(let i=-1;i<=1;i+=2)this.drawRot(c,'rubble_indoor_2',218+i*50*k,144+95*k*k,22,k*7,false,1-k);
        }
        if(id>80)fig('generator_'+(id===81?this.stageNo+1:3),36,24,232);
        if(id===80){
          for(let i=0;i<3;i++)fig('kinder_'+'abc'[i]+'_sit',50+24*i,30);
          fig('sol2_idle',128,52);
        }
        if(id===81)fig('neoul2_wrench_'+f,70,58,226,true);
        if(id>=83){
          fig('friends_hide',177,34,222);
          fig('kinder_a_sit',97,28,232);fig('kinder_b_sit',142,28,232);
          fig('neoul2_wrench_'+f,68,58,226,true);fig('nuri2_guide',119,66,217);
          fig('sol2_brave',318,52,205);
        }
        if(id!==81)fig(working||id!==80?'daon2_hammer_'+(f===1?'up':'down'):'daon5_board_up',262,id===80?78:70,220);
      }
      if(id===85){
        for(let i=3;i>=this.delivered;i--){
          const k=trip?.i===i?trip.t/.86:0,x=mix(38+45*i,310,k);
          fig(i?'friend_'+i+'_run_'+f:'kinder_walk_'+f,x,i?44:34,Math.min(229,156+x*.58)-Math.abs(Math.sin(t*14))*2);
        }
        fig('daon2_shout',300,70,232,true);
      }
      if(id===86){
        fig('door_'+(1+this.stageNo),300,126,240);
        fig('shelter_family',66,46,232);fig('shelter_elders',148,46,202);
        fig(this.shock?'daon5_bar':'daon5_push_door',236,72,230);
        if(this.shock)for(let i=0;i<12;i++)H.drawFit(c,H.img('rubble_dust_'+(i%3+1)),(i*87)%360,60+(1-this.shock/.55)**2*145,42,36,0,this.shock*1.5);
      }
      if(id===87){
        fig(this.saved?'bomi5_reach':'bomi5_cry',318,34,205,true);
        fig(this.saved?'sol5_reach':'sol2_crawl_'+f,40+240*this.progressK(),this.saved?50:40,229-24*this.progressK());
      }
      if(id===88){
        fig('shelter_family',80,44,232);
        this.beds.forEach((v,i)=>{
          const x=264+52*i;
          const key='shelter_'+(i?'woman_':'old_')+(v===this.bedGoal?'calm':'pain');
          H.drawFit(c,H.img(key),x,165,51,30);
        });
        fig(working?'nuri2_bandage_'+f:'nuri2_pulse_neck',215,64,231);
      }
      if(id===89)fig(working?'neoul2_wrench_'+f:'neoul2_lever',180,60,232);
    }
    drawRaidScene(c){
      super.drawRaidScene(c);
      if(this.S.wall>0&&!this.fleet&&!this.frozen){
        const x=330+8*Math.sin(this.t),y=83+6*Math.sin(this.t*3);
        this.drawRot(c,'drone_s_fly_'+frame(this.t),x,y,26,0,false,1);
        const a=this.hz.aim;
        if(a&&!a.done){
          c.save();c.strokeStyle='#ff4545';c.lineWidth=1.5;c.beginPath();c.moveTo(x,y+7);c.lineTo(236,148);c.stroke();c.restore();
        }
      }
    }
    drawOver(c){
      const a=this.hz?.aim;
      if(this.S.wall>0&&a&&!a.done){
        c.save();c.strokeStyle='#ff6451';c.lineWidth=1.6;c.beginPath();c.moveTo(236,148);c.lineTo(15+(a.c+1)*46,284+(a.r+1)*46);c.stroke();c.restore();
      }
      super.drawOver(c);
      if(this.fleet?.t<1.5){
        const t=this.fleet.t;
        for(let i=0;i<4;i++){
          const k=clamp((t-.28-.12*i)/.45);
          this.drawRot(c,k<.1?'drone_s_fly_1':'drone_s_hit',285-i*63,85+15*(i%2)+95*k*k,25,k*5,false,1-k);
          if(k>.1&&k<.6)this.drawRot(c,'drone_s_explode',285-i*63,91+15*(i%2),35,0,false,1-k);
        }
        for(let i=0;i<2;i++){
          const k=clamp((t-i*.19)/1.13);
          this.drawRot(c,i?'plane_ox_side':'plane_hawk_side',444-535*k,56+i*36+95*k-40*k*k,i?53:44,-.12,false,1);
        }
        radio(c,'maru',T.support,8,147,219,49,'#ff913e');
      }
    }
  }
  // 87판. 잔해 이동이 일으킨 연쇄까지 한 수로 묶는다.
  let roofTipSeen=false;
  class Tunnel extends Shelter{
    setupScene(){
      super.setupScene();
      this.roofView=this.roof;
      this.crack=Infinity; // 충격은 천장이 실제로 내려갈 때만 준다.
      this.roofTurn=null;
      this.roofFx=null;
    }
    onBoard(name,d){
      if(this.frozen)return;
      if(name==='swapOk'){
        this.roofTurn={energy:0,ended:false};
        this.roofFx=null;
      }
      const turn=this.roofTurn;
      // 특수 블록으로 바뀐 한 칸은 clear가 아니라 make로 들어온다.
      if(turn&&(name==='clear'||name==='make')&&d.color==='energy')turn.energy++;
      super.onBoard(name,d);
      if(turn&&name==='moved')turn.ended=true;
    }
    finishRoof(){
      const n=this.roofTurn.energy;
      this.roofTurn=null;
      const from=this.roof;
      this.roof=Math.max(0,Math.min(100,from+(n>=5?this.S.roofLift:n?0:-this.S.roofLoss)));
      this.roofFx={n,from,t:0,hit:false};
      if(!this.roof)this.critical=true;
      if(this.roof<30&&this.roof>0&&!this.warned){
        this.warned=true;this.say2(['솔',4,'천장이…!'],1.5,false);
      }
      if(n)H.sfx.play(n>=5?'chime':'ding');
    }
    locked(){return !!this.roofTurn||this.roofFx?.t<.36||super.locked()}
    step(dt,active){
      super.step(dt,active);
      if(active&&this.roofTurn?.ended&&!this.bd.busy&&!this.jobs.length)this.finishRoof();
      const fx=this.roofFx;
      if(fx){
        fx.t+=dt;
        const k=clamp(fx.t/.32);
        this.roofView=mix(fx.from,this.roof,fx.n?1-(1-k)**3:k*k);
        if(!fx.n&&k===1&&!fx.hit){
          fx.hit=true;this.shake(this.roof?2:4,.24);H.sfx.play('thud');
        }
      }
    }
    drawRaidScene(c){base.drawRaidScene.call(this,c)}
    async preStart(){
      await super.preStart();
      if(this.play.opt.retry||roofTipSeen)return;
      const key='hg.ch5.roofTip.87';
      try{if(localStorage.getItem(key)==='1')return}catch{}
      this.play.hud.inert=true;
      await new Promise(resolve=>{this.guide=resolve});
      this.play.hud.inert=false;roofTipSeen=true;
      try{localStorage.setItem(key,'1')}catch{}
    }
    pointer(type,...args){
      if(!this.guide)return super.pointer(type,...args);
      if(type==='up'){this.guide();this.guide=null;H.sfx.play('tap')}
      return true;
    }
    drawConvo(c){
      super.drawConvo(c);
      if(!this.guide)return;
      c.save();
      c.fillStyle='rgba(6,10,26,.48)';c.fillRect(0,242,360,398);
      H.p2.drawFace(c,'sol',5,36,319,52,this.blinkOn>0);
      H.p2.sideBubble(c,75,276,278,99,59,318);
      H.drawFit(c,H.img('block_energy'),99,300,26,26);
      D.text(c,T.roofTip,118,300,[14,900],'#322219','left');
      D.text(c,T.roofLift,91,326,[14,800],'#15556b','left');
      D.text(c,H.text.tutorialMore,337,353,[12,800],'#835532','right');
      c.restore();
    }
    status(c){
      super.status(c);
      const fx=this.roofFx,lit=fx?.n>0&&fx.t<1.15;
      const color=lit?'#65ecff':this.roofView<30?'#ff5847':'#ffbb57';
      panel(c,214,206,140,26,lit?color:'#c9963a');
      D.text(c,'천장',224,219,[12,900],'#fff4d8','left');
      bar(c,254,215,64,8,this.roofView/100,color);
      D.text(c,String(Math.round(this.roofView)),336,219,[12,900],color,'center');
    }
    drawActors(c){
      c.save();
      // 통로 바닥이 오른쪽으로 24px 높아지는 만큼 끝단의 기울기도 맞춘다.
      c.transform(1,-.1*(1-this.roofView/100),0,1,0,0);
      this.drawCeiling(c);
      c.restore();
      super.drawActors(c);
    }
    drawCeiling(c){
      // 터널의 실제 콘크리트 윗부분과 아래 보강재가 함께 움직인다. 오른쪽 봄이 자리에는 닿지 않는다.
      const y=85+(100-this.roofView)*1.08;
      const fx=this.roofFx,lit=fx?.n>0,up=lit&&this.roof>fx.from;
      const power=fx?clamp((1.2-fx.t)*3):0;
      const cold='#70eaff',hot='#ff8051';
      c.save();
      c.beginPath();c.rect(8,43,282,y-43);c.clip();
      const steel=c.createLinearGradient(0,43,0,y);
      steel.addColorStop(0,'#100f1b');steel.addColorStop(1,'#594236');
      c.fillStyle=steel;c.fillRect(8,43,282,y-43);
      for(let x=19;x<290;x+=51){
        c.fillStyle='#241b1f';c.fillRect(x,43,9,y-43);
        c.fillStyle='#85573b';c.fillRect(x,43,1,y-43);
        c.fillStyle='#120f19';c.fillRect(x+8,43,2,y-43);
      }
      const im=H.img(this.bgCur),s=im.width/360;
      c.drawImage(im,8*s,113*s,282*s,36*s,8,y-42,282,36);
      c.fillStyle='#211820';c.fillRect(8,y-10,282,10);
      c.fillStyle='#aa7545';c.fillRect(8,y-10,282,1.5);
      c.fillStyle='#e8af48';
      for(let x=11;x<290;x+=16){
        c.beginPath();c.moveTo(x,y-2);c.lineTo(x+7,y-2);c.lineTo(x+12,y-8);c.lineTo(x+5,y-8);c.fill();
      }
      c.restore();
      c.save();
      const shadow=c.createLinearGradient(0,y,0,y+20);
      shadow.addColorStop(0,'#0e0a16d9');shadow.addColorStop(1,'#0e0a1600');
      c.fillStyle=shadow;c.fillRect(8,y,282,20);
      if(lit&&power){
        c.globalAlpha=power;
        c.fillStyle=cold;c.shadowBlur=9;c.shadowColor=cold;c.fillRect(9,y-3,280,3);
        for(const x of [33,137,259]){
          const glow=c.createLinearGradient(0,y,0,y+59);
          glow.addColorStop(0,'#74faffad');glow.addColorStop(1,'#5be6ff00');
          c.fillStyle=glow;c.fillRect(x-11,y,22,59);
          c.strokeStyle='#abfaff';c.lineWidth=2.5;
          for(let i=0;i<(up?3:1);i++){
            const h=y+9+((i*13+38-(fx.t*42)%38)%38);
            c.beginPath();c.moveTo(x-6,h+5);c.lineTo(x,h);c.lineTo(x+6,h+5);c.stroke();
          }
        }
      }else if(fx?.hit&&power){
        const age=fx.t-.32;
        for(let i=0;i<12;i++){
          const x=22+(i*73)%250,h=y+age*age*(91+i*10);
          H.drawFit(c,H.img('rubble_dust_'+(i%3+1)),x,h,34,22,0,.72*power);
          c.fillStyle='#cb9168';c.fillRect(x+6,h+9,2+i%3,3);
        }
      }
      c.restore();
      if(!fx||!power||this.boardOff||this.talkNow)return;
      c.save();c.globalAlpha=power;
      const color=lit?cold:hot;
      const msg=up?'천장 상승':fx.n>=5?'최대 높이':lit?'천장 멈춤':'천장 하강';
      panel(c,85,y-36,128,23,color);
      H.drawFit(c,H.img('block_energy'),100,y-24,17,17);
      D.text(c,fx.n+'개',112,y-24,[12,900],'#fff4db','left');
      D.text(c,msg,201,y-24,[12,900],color,'right');
      c.restore();
    }
  }
  H.modes.p2ch5Tunnel=Tunnel;
  H.modes.p2ch5=Shelter;H.modes.p2ch5Yard=Yard;
})();
