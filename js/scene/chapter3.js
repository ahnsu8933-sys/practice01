// 2부 3장 · 밤 장면과 컷신 공용 그리기. 원본 그림은 보존한다.
(function(){
  const H=window.HG, D=H.ui.draw, T=H.text.ch3, tint=new Map();
  const clamp=v=>Math.max(0,Math.min(1,v));
  const fig=(c,n,x,y,h,flip=false,a=1)=>H.scene.drawFig(c,n,x,y,h,flip,a);
  function person(c,n,x,y,h,flip=false,a=1,zoom=1){
    const im=H.img(n); if(!im)return;
    const w=h*im.width/im.height, small=H.scene.small(im,w*zoom);
    let cv=tint.get(n);
    if(!cv||cv.source!==small){
      cv=document.createElement('canvas');cv.width=small.width;cv.height=small.height;
      const g=cv.getContext('2d');g.drawImage(small,0,0);
      g.globalCompositeOperation='source-atop';g.fillStyle='rgba(5,22,72,.19)';g.fillRect(0,0,cv.width,cv.height);
      cv.source=small;tint.set(n,cv);
    }
    c.save();c.globalAlpha*=a;c.translate(x,y);if(flip)c.scale(-1,1);
    c.drawImage(cv,-w/2,-h,w,h);c.restore();
  }
  function glow(c,x,y,r,color,a=1,sy=1){
    c.save();c.translate(x,y);c.scale(1,sy);c.globalAlpha*=clamp(a);
    const g=c.createRadialGradient(0,0,0,0,0,r);
    g.addColorStop(0,color);g.addColorStop(.36,color+'88');g.addColorStop(1,color+'00');
    c.fillStyle=g;c.fillRect(-r,-r,r*2,r*2);c.restore();
  }
  function beam(c,x,y,x1,y1,x2,y2,color,a){
    c.save();c.globalAlpha*=clamp(a);
    const g=c.createLinearGradient(x,y,(x1+x2)/2,(y1+y2)/2);
    g.addColorStop(0,color);g.addColorStop(.25,color+'66');g.addColorStop(1,color+'aa');
    c.fillStyle=g;c.beginPath();c.moveTo(x,y);c.lineTo(x1,y1);c.lineTo(x2,y2);c.closePath();c.fill();
    c.restore();
  }
  function torch(c,x,y,k){
    const lx=x+9,ly=y-54;
    if(k>0)beam(c,lx,ly,lx-12,ly-185,lx+64,ly-185,'#fff1bd',k*.65);
    glow(c,lx,ly,16,'#ffb330',.75);glow(c,lx,ly,6,'#ffffdc');
  }
  function owlRadio(c,text,x,y,w,h){
    c.save();D.panel(c,x,y,w,h,{r:8});
    const col='#c9b6ff', large=w>200, size=large?15:12;
    c.lineWidth=2;c.strokeStyle=col;D.rr(c,x+1,y+1,w-2,h-2,7);c.stroke();
    H.drawFit(c,H.img('pilot_saebyeok_bust'),x+h*.5,y+h*.5,h-6,h-6);
    D.text(c,'윤새벽 · 올빼미',x+h,y+h*.26,[large?14:10,800],col,'left');
    c.font='800 '+size+'px '+H.ui.font;
    H.p2.wrap(c,text,w-h-10).forEach((s,i)=>D.text(c,s,x+h,y+h*.58+i*19,[size,800],'#fff9e3','left'));
    c.restore();
  }
  H.nightArt={person,fig,glow,beam,torch,owlRadio};
  // 대화는 입력으로, 동작은 경과 시간으로 진행한다. 한 화면에 대화 레이어 하나만 유지한다.
  const scenes={
    51:[['voice',.55,'radio'],['intro',T.intro,'radio'],['fade',.65]],
    54:[['dive',.8,'drone'],['rescue',.8,'swish'],['owl',T.owl]],
    55:[['arrive',1,'rumble'],['ride',T.ride],['drone',1,'siren'],['escape',T.escape],
        ['board',.4,'rumble'],['leave',.9],['sweep',.52],['fade',.4]],
    59:[['pulse',.55,'signal'],['flash',.2,'boom'],['dark',.6],
        ['attack1',1.2,'radio'],['attack2',1.2,'radio'],['fall',1.4,'rumble'],['catch',.9,'swish'],
        ['tow',2,'rumble'],['pass',1.3,'swish'],['radio',T.radio,'radio'],['names',T.names],
        ['outside',1.25,'rumble'],['home',T.home],['return',3.2],['end',.85]]
  };
  const lerp=(a,b,k)=>a+(b-a)*clamp(k);
  function veil(c,color,a){
    c.save();c.globalAlpha=clamp(a);c.fillStyle=color;c.fillRect(0,0,360,640);c.restore();
  }
  function bike(c,x,y,both,h=106){
    const lens=x+h*.43;
    beam(c,lens,y-h*.51,lens+156,y-h*.67,lens+156,y+3,'#ffe5a0',.5);
    person(c,both?'neoul3_moto_sol':'neoul3_moto',x,y,h);
    glow(c,lens,y-h*.51,17,'#fff3b8',.95);
  }
  // 수정 17 · 배경과 장면은 같은 카메라로 그리고, 대화 레이어 앞에서 복원한다.
  // [배율, 중심 x, 화면 위쪽의 원본 y]. 논리 화면은 360×640.
  const cameras={
    owl:[1.7,190,75], street:[1.7,170,75], hill:[1.5,185,47], room:[1.6,200,2]
  };
  function camera(id,p){
    if(id===54)return cameras.owl;
    if(id===55)return cameras.street;
    if(id!==59||p==='outside'||p==='home')return null;
    return p==='return'||p==='end'?cameras.room:cameras.hill;
  }
  // 작은 배경 사본을 거치지 않고 원본에서 현재 뷰에 보이는 영역만 읽는다.
  function backdrop(c,key){
    const im=H.img(key);
    const scale=Math.max(360/im.width,640/im.height);
    const w=im.width*scale,h=im.height*scale;
    c.drawImage(im,(360-w)/2,(640-h)/2,w,h);
  }
  function vehicle(c,key,x,y,h,flip=false,alpha=1){
    const im=H.img(key),w=h*im.width/im.height;
    c.save();c.globalAlpha*=alpha;c.translate(x,y);if(flip)c.scale(-1,1);
    c.drawImage(im,-w/2,-h,w,h);c.restore();
  }
  function streetBike(c,x,both,left){
    c.save();c.translate(x,301);
    if(left)c.scale(-1,1);
    // 렌즈에서 솔의 머리와 발 쪽으로 퍼지는 전조등. 출발할 때 빛도 함께 돌린다.
    const g=c.createLinearGradient(44,-51,148,-34);
    g.addColorStop(0,'#fff5afdf');g.addColorStop(.47,'#ffe9a251');g.addColorStop(1,'#ffd78400');
    c.fillStyle=g;c.beginPath();c.moveTo(44,-51);c.lineTo(148,-80);c.lineTo(148,18);c.fill();
    glow(c,109,-2,62,'#ffe590',.48,.17);
    person(c,both?'neoul3_moto_sol':'neoul3_moto',0,0,100,false,1,1.7);
    glow(c,44,-51,17,'#fff3b8',.9);glow(c,44,-51,6,'#fffef4');
    c.restore();
  }
  function flightRadio(c,second){
    const [name,line]=T.attack[second?1:0];
    const col=second?'#e8d9b0':'#ff8a3d';
    c.save();
    // 카메라와 화면 흔들림을 적용하기 전의 논리 화면으로 돌아간다.
    const [zoom,fx,top]=cameras.hill;
    c.translate(fx,top);c.scale(1/zoom,1/zoom);c.translate(-180+9,8);
    D.panel(c,0,0,179,49,{r:7});
    c.strokeStyle=col;c.lineWidth=1.5;D.rr(c,2,2,175,45,6);c.stroke();
    H.drawFit(c,H.img(second?'pilot_bawi_bust':'pilot_maru_bust'),23,25,39,42);
    D.text(c,name+(second?' · 황소':' · 매'),46,11,[11,800],col,'left');
    c.font='700 11px '+H.ui.font;
    H.p2.wrap(c,line,126).forEach((s,i)=>D.text(c,s,46,25+i*12,[11,700],'#fff9e3','left'));
    c.restore();
  }

  // 각 폭발의 시작 초, 중심에서의 거리, 높이. 같은 시각에는 같은 그림이 나온다.
  const bursts=[
    [[.17,-41,7,28],[.4,-18,12,36],[.62,24,5,40],[.89,42,-6,32]],
    [[.12,42,-9,40],[.33,20,-13,47],[.51,-32,-6,52],[.72,-51,5,45],[.94,9,2,56]]
  ];
  function flyby(c,second,t,gx,gy){
    const pair=second?['plane_owl_side','plane_swallow_side']:['plane_hawk_side','plane_ox_side'];
    // 기체를 나중에 그려 빛줄기가 다른 기체를 덮지 않게 한다.
    const planes=[];
    for(let i=0;i<2;i++){
      const h=second?(i?44:46):(i?52:44);
      const lag=second ? .31 : .21;
      const u=clamp((t-lag*i)/(1.2-lag));
      const x=second?lerp(366,3,u):lerp(3,366,u);
      const y=second?73+4*i+81*u*u:195+39*i-35*u;
      const angle=second?-.12*u:-.115;
      const w=h*H.img(pair[i]).width/H.img(pair[i]).height;
      const front=(second?-1:1)*w*.48;
      const sx=x+front*Math.cos(angle),sy=y+front*Math.sin(angle);
      planes.push({x,y,h,angle,key:pair[i]});
      const beat=(t-.055-lag*i)/(second ? .11 : .128), n=Math.floor(beat);
      if(n<0||n>=6||beat-n>.78)continue;
      const [,dx,dy]=bursts[+second][n%bursts[+second].length];
      c.save();c.strokeStyle='#ffd966';c.lineWidth=2;c.setLineDash([7,5]);
      c.lineDashOffset=-24*(beat-n);c.shadowColor='#ff8b21';c.shadowBlur=4;
      c.beginPath();c.moveTo(sx,sy);c.lineTo(gx+dx,gy+dy);c.stroke();
      glow(c,sx,sy,9,'#ffdc68');c.restore();
    }
    for(const {x,y,h,angle,key} of planes){
      c.save();c.translate(x,y);c.rotate(angle);
      vehicle(c,key,0,h/2,h,!second);c.restore();
    }
  }
  function impacts(c,second,t,x,y){
    for(const [start,dx,dy,h] of bursts[+second]){
      const a=(t-start)/.25;
      if(a<0||a>1)continue;
      const size=h*(.65+.35*Math.sin(a*Math.PI));
      glow(c,x+dx,y+dy,size*.83,'#ff8819',1-a);
      vehicle(c,'drone_s_explode',x+dx,y+dy+size/2,size,false,1-a*a);
    }
    if(!second)return;
    for(let i=0;i<3;i++){
      const age=t-.21-i*.13;
      if(age<0||age>.74)continue;
      c.save();c.translate(x-43-i*5-age*(58-i*18),y+age*age*226);
      c.globalAlpha=clamp((.74-age)*8);c.rotate(i*2-age*9);c.fillStyle='#b3bac6';c.strokeStyle='#40475a';c.lineWidth=1;
      c.beginPath();c.moveTo(0,8);c.lineTo(-4,-5);c.lineTo(4,-5);c.closePath();c.fill();c.stroke();
      c.restore();
    }
  }

  // 추락 시작을 0초로 두고 연기가 발생한 시점의 위치를 다시 구한다.
  const latch=1.4+.75, towStart=1.4+.9;
  function guidePos(t){
    // 언덕 화면의 오른쪽 끝은 x 305. 기체와 견인줄이 잘리지 않도록
    // 길잡이의 중심을 x 245 → 228 → 225로 옮긴다.
    if(t<0)return [lerp(226,245,clamp((t+.58)/.58)**2),153];
    if(t<1.4){
      const a=t/1.4;
      return [lerp(245,228,a*a),153+71*a*a];
    }
    if(t<latch){
      const a=(t-1.4)/.75;
      return [lerp(228,225,a),224+21*a];
    }
    if(t<towStart)return [225,245-4*Math.sin(Math.PI*(t-latch)/.15)];
    const u=clamp((t-towStart)/2);
    // 견인 직후에는 두 기체가 보이도록 천천히, 이후에는 가속해 퇴장한다.
    const a=u<.5?.16*u*u:.04+.16*(u-.5)+3.52*(u-.5)**2;
    return [lerp(225,-160,a),245-20*a];
  }
  function hullHeight(t){
    return t<0?lerp(72,55,clamp((t+.58)/.58)**2):lerp(55,72,clamp(t/latch));
  }
  function trail(c,t){
    const fade=clamp((towStart+1.55-t)/1.55);
    if(!fade)return;
    c.save();
    for(let i=0;i<19;i++){
      const frame=Math.floor(t*20)-i,when=frame/20,age=t-when;
      if(when<-.25)continue;
      const [x,y]=guidePos(when);
      const dx=x-22+age*26+Math.sin(when*27)*5;
      const dy=y-45-age*52;
      c.globalAlpha=fade*(1-age)*.64;c.fillStyle=frame%2?'#83848b':'#62636b';
      c.beginPath();c.arc(dx,dy,5+age*14,0,7);c.fill();
      if(when<0||when>latch||age>.66)continue;
      c.fillStyle=frame%2?'#ff8719':'#ffe581';c.globalAlpha=fade*clamp(1.4-2*age);
      const fx=x-31+Math.sin(when*56)*18+age*11,fy=y-5+age*age*146;
      glow(c,fx,fy,5,'#ff7618',.8);c.fillRect(fx,fy,1.6,2+age*4);
    }
    c.restore();
  }
  function recovery(c,t){
    const [x,y]=guidePos(t);
    trail(c,t);
    if(t<latch){
      const h=hullHeight(t);
      c.save();c.translate(x,y-h/2);
      c.rotate(-28*Math.PI/180*clamp(t/1.4));
      vehicle(c,'guide_off',0,h/2,h);c.restore();
    }else vehicle(c,'guide_down',x-10,y+3,82);
    if(t<1.4)return;
    const u=1-(1-clamp((t-1.4)/.75))**2;
    vehicle(c,'plane_owl_side',lerp(392,x-124,u),lerp(32,y-58,u),26); // 왼쪽을 보는 그림이라 오른쪽에서 들어옴 (수정 51)
    vehicle(c,'plane_swallow_side',lerp(466,x-124,u),lerp(44,y-29,u),24);
  }
  H.NightScreen=class {
    constructor(id,done,play){
      this.id=id;this.done=done;this.play=play;this.music=true;
      this.seq=scenes[id];this.index=-1;this.time=0;this.clock=0;
    }
    enter(){
      H.ui.clear();this.dialog=new H.Dialog(H.ui.layer(12),true);
      this.next();
    }
    exit(){this.dialog.hide();H.ui.clear()}
    next(){
      this.dialog.hide();this.line=null;this.time=0;this.index++;
      if(this.index===this.seq.length)return this.done();
      const [phase,duration,sound]=this.seq[this.index];
      this.phase=phase;this.duration=duration;
      if(sound)H.sfx.play(sound);
      if(phase==='drone')this.droneAt=this.clock;
      if(phase==='owl')this.play.mode.rescued=true;
      if(Array.isArray(duration)){this.lineNo=0;this.show()}
    }
    show(){
      this.time=0;this.line=this.duration[this.lineNo];
      this.dialog.hide();
      this.pause=this.line[3]?.pause||0;
      if(!this.pause)this.revealLine();
    }
    revealLine(){
      this.pause=0;this.time=0;
      const [who,,text]=this.line;
      if(who==='윤새벽')H.sfx.play('radio');
      else this.dialog.show({who,text},'L');
    }
    pointer(type){
      if(type!=='up'||!this.line)return;
      if(this.pause){this.revealLine();return}
      if(this.dialog.advance())return;
      if(++this.lineNo<this.duration.length)this.show();else this.next();
    }
    update(dt){
      const prev=this.time;this.time+=dt;this.clock+=dt;
      if(!this.line){
        if(this.phase==='rescue'&&prev<.35&&this.time>=.35)H.sfx.play('boom');
        if(this.time>=this.duration)this.next();
        return;
      }
      if(this.pause){
        this.pause-=dt;
        if(this.pause<=1e-6)this.revealLine();
        return;
      }
      this.dialog.update(dt);
      if(this.line[0]==='무전기'){
        const el=this.dialog.text, t=this.time;
        el.style.transform='translate('+Math.sin(t*68)*1.1+'px,'+Math.cos(t*43)*.7+'px)';
        // 확정 대사 데이터는 유지하고 일부 글자의 표시만 0.1~0.3초 끊는다.
        const frame=Math.min(16,Math.floor(t*10)),key=this.dialog.shown+'-'+frame;
        if(this.noiseFrame!==key){
          this.noiseFrame=key;
          el.replaceChildren(...Array.from(this.dialog.cur.slice(0,this.dialog.shown),(ch,i)=>{
            const s=document.createElement('span');s.textContent=ch;
            if(frame<16&&(i*7+frame)%19<1+i%3)s.style.visibility='hidden';
            return s;
          }));
        }
      }
    }
    draw(c){
      const k=this.line?1:clamp(this.time/this.duration),p=this.phase;
      c.save();
      const view=camera(this.id,p);
      if(view){
        const [zoom,fx,top]=view;
        c.translate(180,0);c.scale(zoom,zoom);c.translate(-fx,-top);
        c.imageSmoothingQuality='high';
      }
      if(this.id===51){
        H.scene.drawCover(c,H.img('news_sol'));veil(c,'#041440',.58);
        if(p==='voice')veil(c,'#040817',1-k);
        if(p==='fade')veil(c,'#030512',k);
      }
      if(this.id===54)this.alley(c,p,k);
      if(this.id===55)this.meeting(c,p,k);
      if(this.id===59)this.finale(c,p,k);
      c.restore();
      if(this.line&&!this.pause){
        c.save();
        const [who,f,text]=this.line;
        if(who==='윤새벽'){
          owlRadio(c,text,18,448,324,84);
          D.nextMark(c,318,515,this.clock);
        }else{
          if(f){
            veil(c,'#040616',.18);
            const n=H.p2.WHO_KEY[who]+'2_face_'+(this.dialog.blink>0?6:f);
            // 솔이 일어서고 뒤돌아보는 순간은 초상화에 가리지 않도록 먼저 보여 준다.
            const delay=(p==='ride'||p==='escape')&&this.lineNo===1 ? .65 : 0;
            person(c,n,who==='너울'?115:238,478,259,false,clamp((this.time-delay)*6));
          }
          this.dialog.draw(c);
        }
        c.restore();
      }
    }
    meeting(c,p,k){
      backdrop(c,'ch3_alley');veil(c,'#060e32',.23);
      const boarding=p==='board',leaving=p==='leave',gone=p==='sweep'||p==='fade';
      const crouch=p==='arrive'||(p==='ride'&&this.lineNo===0);
      const turned=p==='escape'&&this.lineNo>0;
      const x=p==='arrive'?lerp(-80,167,1-(1-k)**3):leaving?lerp(167,-4,k*k):167;
      if(!boarding&&!leaving&&!gone){
        person(c,crouch?'sol3_hide_bag':'sol3_lookup',247,298,crouch?50:58,turned,1,1.7);
      }
      if(!gone)streetBike(c,x,boarding||leaving,leaving);
      if(this.line?.[3]?.helmet&&this.time<.4){
        // 너울의 손에서 솔 머리 위까지 0.4초 동안 포물선을 그린다.
        const t=this.time/.4;
        const hx=lerp(x+46,247,t),hy=lerp(235,238,t)-4*26*t*(1-t);
        c.save();
        c.beginPath();c.arc(hx,hy,7,0,2*Math.PI);
        c.fillStyle='#ffdb43';c.fill();
        c.strokeStyle='#c9963a';c.lineWidth=1.3;c.stroke();
        c.restore();
      }
      if(p==='arrive'||p==='ride')return;
      // 정함: 드론은 입구에서 맴돌다가 오토바이가 빠져나간 직후 빈 자리를 훑는다.
      const t=this.clock-this.droneAt;
      const dx=p==='drone'?lerp(36,105,1-(1-k)**2):105+3*Math.sin((t-1)*2.3);
      const dy=p==='drone'?lerp(94,161,1-(1-k)**2):161+3*Math.sin((t-1)*3);
      const wave=87+8*Math.sin((t-1)*3.4);
      // 탑승할 때 빛이 왼쪽 벽을 향한다. 두 사람이 빠져나가면 바닥으로 돌아온다.
      const sweep=p==='fade'?1:k*k*(3-2*k);
      const raised=boarding?k:leaving?1:gone?clamp(1-2*k):0;
      const track=p==='drone'?lerp(54,87,k):gone?lerp(55,235,sweep):lerp(wave,55,raised);
      const floor=lerp(299,198,raised);
      const lx=dx+3,ly=dy-7;
      vehicle(c,'drone_search',dx,dy,49,true);
      beam(c,lx,ly,track-24,floor,track+24,floor,'#e1f0ff',.52);
      beam(c,lx,ly,track-12,floor,track+12,floor,'#e1f0ff',.19);
      glow(c,lx,ly,11,'#e1f0ff');glow(c,track,floor,38,'#e1f0ff',.9,.19);
      if(p==='fade')veil(c,'#030512',k);
    }
    alley(c,p,k){
      const dive=p==='dive', fly=p==='rescue';
      if(HG.settings.get('shake')&&fly&&k>.36&&k<.8)c.translate(Math.sin(k*112)*2,Math.cos(k*87)*2);
      backdrop(c,'ch3_alley');
      person(c,'sol3_flash_on',200,295,58,false,1,1.7);torch(c,200,295,dive?1:.4);
      const m=this.play.mode;
      m.beams.forEach((b,i)=>{
        const x=lerp(Math.max(114,Math.min(265,m.beamX(b,true))),i?254:141,k*k),y=lerp(166,216+i*7,k*k);
        const hit=i?.64:.36;
        if(dive||fly&&k<hit)vehicle(c,'drone_search_dive',x,y,62,!i);
        else if(fly&&k<hit+.32){
          const t=(k-hit)/.32;glow(c,x,y-22,56,'#ffbe49',1-t);
          vehicle(c,'drone_s_explode',x,y+8,52+t*30,false,1-t*t);
        }
      });
      if(fly)vehicle(c,'plane_owl_side',lerp(21,359,k),186+23*Math.sin(k*Math.PI),50,true);
    }
    finale(c,p,k){
      if(p==='outside'||p==='home'){
        H.scene.drawCover(c,H.img('ch3_home_dawn'));
        bike(c,lerp(-88,179,1-(1-k)**3),339,true);
        if(p==='outside')veil(c,'#060d24',1-clamp(k*4));
        return;
      }
      if(p==='return'||p==='end'){
        backdrop(c,'ch3_home_night');veil(c,'#081d51',.09);
        person(c,'nuri3_sleep',198,214,26,false,1,1.6);
        person(c,'sol3_sneak_'+(1+Math.floor(this.clock/.25)%2),lerp(325,58,k),246-Math.abs(Math.sin(k*40))*2,74,true,clamp((1-k)*7),1.6);
        veil(c,'#030615',p==='end'?k:1-clamp(k*7));
        return;
      }
      const lit=p==='pulse'||p==='flash', off=lit?0:p==='dark'?k:1;
      const second=p==='attack2', attacking=p==='attack1'||second;
      const falling=p==='fall', recovering=falling||p==='catch'||p==='tow';
      const t=this.time;
      let hit=0;
      if(attacking){
        for(const [start] of bursts[+second]){
          if(t>=start)hit=clamp(1-(t-start)/.23);
        }
      }
      c.save();
      const shake=!HG.settings.get('shake') ? 0 : falling ? .65 : hit*1.3;
      c.translate(shake*Math.sin(113*t),shake*Math.cos(91*t));
      backdrop(c,'ch3_hill_lit');veil(c,'#040d2f',.25);
      if(off){c.save();c.globalAlpha=off;backdrop(c,'ch3_hill_dark');c.restore()}
      // 정함: 확대된 화면의 좌우 끝에서 솔과 등대선이 잘리지 않도록 안쪽에 배치한다.
      const look=recovering||p==='pass'||p==='radio'||p==='names';
      const eyeX=226;
      person(c,look?'sol3_lookup':'sol2_radio_talk',88,303,50,false,1,1.5);
      vehicle(c,'launcher_3',194,303,60);person(c,'neoul3_lever',141,303,62,false,1,1.5);
      if(lit||p==='dark'){
        vehicle(c,'guide_on',eyeX,153,72);
        if(off)vehicle(c,'guide_off',eyeX,153,72,false,off);
        if(lit){
          const x=this.play.mode.beamX(this.play.mode.beams[0]);
          beam(c,eyeX,138,x-26,312,x+26,312,'#ffe68c',.42);
        }
      }
      if(p==='pulse'){
        const x=lerp(211,eyeX,k),y=lerp(266,138,k);
        c.strokeStyle='#88dfff';c.lineWidth=3;c.beginPath();c.moveTo(211,266);c.lineTo(x,y);c.stroke();
        glow(c,x,y,27,'#56ccff');glow(c,x,y,9,'#ffffff');
      }
      if(p==='flash'||p==='dark'){
        const t=p==='flash'?k*.25:.25+k*.75;
        glow(c,eyeX,138,136,'#43caff',1-t);
        c.save();c.lineWidth=6;c.shadowBlur=18;c.shadowColor='#0086ff';c.strokeStyle='#87efff';
        c.beginPath();c.arc(eyeX,138,420*t,0,7);c.stroke();c.restore();
        if(p==='flash')veil(c,'#ffffff',Math.sin(k*Math.PI));
      }
      if(attacking){
        const x=(second?guidePos(t-1.2)[0]:eyeX)+1.5*hit*Math.sin(99*t);
        const y=153-2*hit+(second?17*Math.sin(t*Math.PI/1.2)**2:0);
        const h=second?hullHeight(t-1.2):72;
        vehicle(c,'guide_off',x,y,h);
        if(second)trail(c,t-1.2);
        flyby(c,second,t,x,y-h/2);
        impacts(c,second,t,x,y-h/2);
      }
      if(recovering)recovery(c,t+(falling?0:p==='catch'?1.4:towStart));
      c.restore();
      if(attacking)flightRadio(c,second);
      if(p==='pass')vehicle(c,'plane_swallow_side',lerp(-12,381,k),165-45*k+20*Math.sin(k*Math.PI),49,true);
    }
  };
})();
