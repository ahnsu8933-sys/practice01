// 2부 5장 컷신. 장면에 카메라를 적용한 뒤 상반신·무전·뉴스는 화면 좌표로 그린다.
(function(){
  const H=window.HG,T=H.text.ch5,D=H.ui.draw;
  const {radio,frame,clamp,mix}=H.shelterArt;
  const seq={
    start:[['enter',1.65],['hall',T.start],['fade',.4]],
    79:[['dial',.65,'radio'],['phone',T.phone,'signal'],['smile',.5],['fade',.4]],
    81:[['box',.65,'clank'],['paper',.4,'swish'],['plan',T.plan],['pocket',.8],['fade',.35]],
    82:[['run',1,'unlock'],['embrace',.6],['hug',T.hug],['sol',1],['hold',1]],
    84:[['call',T.call,'radio'],['listen',.6],['radio',T.radio,'radio'],['depart',1.2,'rumble'],
        ['shield',2,'siren'],['evacuate',.8]],
    85:[['crowd',.85,'slam'],['lost',T.lost],['fade',.45]],
    87:[['return',1.45],['found',T.found],['fade',.45]],
    89:[['warm',.6,'unlock'],['screen',.65,'signal'],['trace',1.2],['static',.7,'radio'],['terminal',T.terminal],
        ['storm',2,'stormThunder'],['tv',3,'signal'],['daon',.8],['neoul',.8],['silence',.8,'radio'],['dark',.65],['end',2]]
  };
  function shade(c,a,color='#060817'){
    c.save();c.globalAlpha=clamp(a);c.fillStyle=color;c.fillRect(0,0,360,640);c.restore();
  }
  function fig(c,key,x,y,h,flip=false,a=1){
    const im=H.img(key),w=h*im.width/im.height;
    c.save();c.translate(x,y);c.globalAlpha*=a;if(flip)c.scale(-1,1);
    c.drawImage(im,-w/2,-h,w,h);c.restore();
  }
  function view(c,key,z,center,top){
    c.translate(180,0);c.scale(z,z);c.translate(-center,-top);
    c.imageSmoothingQuality='high';c.drawImage(H.img('ch5_'+key),0,0,360,640);
  }
  function portrait(c,key,n,x=180,y=478,h=245){
    fig(c,key+'2_face_'+n,x,y,h);
  }
  function news(c,key){
    shade(c,1);c.drawImage(H.img('news_'+key),0,219,360,202);
  }
  function opened(c,k){
    c.fillStyle='#181424';c.fillRect(280,193,22*k,55);
    H.nightArt.glow(c,291,239,37,'#ffcc85',.25*k);
  }
  // 단말기. 이름 칸에는 글자를 넣지 않고 잡음만 그린다.
  function terminal(c,k,progress,t){
    c.save();c.translate(mix(312,180,k),mix(114,214,k));c.scale(mix(.09,1,k),mix(.1,1,k));
    D.rr(c,-164,-119,328,238,19);c.fillStyle='#49362b';c.fill();c.lineWidth=4;c.strokeStyle='#b18551';c.stroke();
    D.rr(c,-154,-109,308,218,14);c.fillStyle='#021c17';c.fill();c.clip();
    c.lineWidth=.5;c.strokeStyle='#1e4235';
    for(let i=-150;i<=150;i+=15){c.beginPath();c.moveTo(i,-110);c.lineTo(i,110);c.moveTo(-160,i);c.lineTo(160,i);c.stroke()}
    c.save();c.beginPath();c.rect(-150,66-143*progress,300,143*progress);c.clip();
    c.strokeStyle='#7fffc0';c.lineWidth=1.4;c.shadowBlur=4;c.shadowColor='#59ffbc';
    for(const sign of [-1,1]){
      c.save();c.scale(sign,1);c.beginPath();c.moveTo(0,-61);c.lineTo(26,-61);c.lineTo(26,-33);
      c.lineTo(55,-33);c.lineTo(55,2);c.lineTo(80,2);c.lineTo(80,-17);c.lineTo(106,-17);c.lineTo(106,22);
      c.lineTo(128,22);c.lineTo(138,52);c.lineTo(0,52);c.stroke();
      c.strokeRect(31,-20,16,36);c.strokeRect(89,-48,6,31);c.strokeRect(76,26,37,18);
      for(let j=0;j<4;j++)c.strokeRect(6+j*12,25,7,21);
      c.restore();
    }
    c.beginPath();c.arc(0,-11,19,0,Math.PI*2);c.moveTo(-26,14);c.lineTo(26,14);c.stroke();c.restore();
    if(progress>=1){
      D.text(c,T.facility,0,-85,[18,900],'#9affca','center');
      D.text(c,T.designer,-125,81,[14,800],'#77ffbb','left');
      for(let j=0;j<23;j++){
        c.fillStyle=j%2?'#b2ffdf':'#3fc58f';
        c.fillRect(-20+(j*37+Math.floor(t*22)*17)%103,74+(j*7)%15,3+j%9,1);
      }
    }
    c.fillStyle='rgba(0,8,12,.19)';for(let y=-107;y<110;y+=4)c.fillRect(-158,y,316,1);
    c.restore();
  }
  class ShelterScreen extends H.NightScreen{
    constructor(id,done){super(id,done);this.seq=seq[id];this.tv=new H.NewsScreen(()=>{})}
    revealLine(){
      if(this.line[0]==='도바위'){this.time=0;this.pause=0;return}
      super.revealLine();
    }
    pointer(type){
      if(this.line?.[0]!=='도바위')return super.pointer(type);
      if(type==='up'&&this.time>.15){
        if(++this.lineNo<this.duration.length)this.show();else this.next();
      }
    }
    update(dt){
      if(this.phase==='shield'&&this.time<1&&this.time+dt>=1)H.sfx.play('siren');
      super.update(dt);
    }
    draw(c){
      const p=this.phase,k=this.line?1:clamp(this.time/this.duration),t=this.clock,f=frame(t);
      c.save();
      switch(this.id){
        case 'start':{
          view(c,'hall_1',1.55,200,58);opened(c,1);
          const u=p==='enter'?k:1;
          for(const [i,key] of ['sol2_run_'+f,'daon2_carry_bomi','neoul2_idle','kinder_walk_'+f].entries()){
            const a=clamp((u-i*.105)/.68);
            if(a>0)fig(c,key,mix(301,106+50*i,a),269-(a<1?3*Math.abs(Math.sin(t*16)):0),[53,72,59,33][i],true);
          }
          break;
        }
        case 79:{
          c.save();view(c,'hall_1',p==='dial'?mix(1,1.95,k):1.95,180,p==='dial'?85*k:85);
          fig(c,'sol2_phone',154,272,68);c.restore();
          if(p==='phone'||p==='smile'){
            D.panel(c,217,51,130,140,{r:9});c.strokeStyle='#7ad69b';c.lineWidth=2;
            D.rr(c,219,53,126,136,8);c.stroke();
            fig(c,p==='smile'?'nuri2_phone_smile':'nuri2_phone_worried',281,184,122,true);
          }
          break;
        }
        case 81:{
          c.save();view(c,'hall_1',2.1,98,103);
          fig(c,'generator_3',38,282,24);fig(c,'neoul5_toolbox',109,276,82);c.restore();
          if(p==='paper'||p==='plan'){
            const s=p==='paper'?k:1;
            fig(c,'blueprint',mix(241,180,s),mix(330,185,s),s*220*H.img('blueprint').height/H.img('blueprint').width);
          }
          if(p==='pocket'){portrait(c,'neoul',4,92,512,218);fig(c,'datastick',mix(264,162,k),mix(223,311,k),mix(42,2,k),false,1-k)}
          break;
        }
        case 82:{
          const zoom=p==='run'?1.55:p==='embrace'?mix(1.55,2.15,k):2.15;
          view(c,'hall_2',zoom,180,mix(62,100,(zoom-1.55)/.6));opened(c,p==='run'?clamp(k*6):1);
          for(const x of [196,236])fig(c,'window_3',x,224,58);
          if(p==='run'){
            fig(c,'sol2_idle',157,272,55);
            fig(c,'nuri5_run_'+frame(t,.15),mix(300,187,k),272,76,true);
          }else fig(c,'nuri5_hug_sol',180,273,78);
          break;
        }
        case 84:{
          if(p==='shield'){
            news(c,'shield');
            for(const [x,dx] of [[0,30],[360,-30]]){
              const g=c.createLinearGradient(x,0,x+dx,0);
              g.addColorStop(0,'rgba(255,27,12,'+(.45+.3*Math.sin(10*t))+')');g.addColorStop(1,'#ff211100');
              c.fillStyle=g;c.fillRect(x,0,dx,640);
            }
          }else{
            const moving=p==='evacuate';
            view(c,'hall_3',1.46,185,0);
            if(!moving)fig(c,'plane_ox_side',mix(191,410,p==='depart'?k*k:0),mix(93,-25,p==='depart'?k:0),54,true);
            else opened(c,1);
            for(const [i,key] of ['kinder_walk_'+f,'neoul2_idle',moving?'nuri5_run_'+f:'nuri2_idle','sol2_run_'+f,'daon2_carry_bomi'].entries()){
              const x=105+i*41+(moving?210*k:0);
              if(x<302)fig(c,key,x,271-(moving?2*Math.sin(19*t):0),[36,59,68,51,73][i]);
            }
          }
          break;
        }
        case 85:{
          view(c,'bunker_door',1.7,225,72);
          const u=p==='crowd'?k:1;
          fig(c,'door_1',300+4*Math.sin(42*t)*(1-u),310,126);
          for(let i=0;i<3;i++)fig(c,'friend_'+(1+i)+'_run_'+f,mix(277+35*i,34+i*27,u),302,43,true);
          fig(c,'daon5_call_bomi',237,304,85);fig(c,'sol2_brave',166,304,54);
          break;
        }
        case 87:{
          view(c,'bunker_room',1.42,201,53);
          fig(c,'door_2',301,310,118);fig(c,'daon5_push_door',240,300,60);
          fig(c,'sol5_carry_bomi_'+(p==='return'?f:1),mix(38,181,p==='return'?k:1),301,65);
          break;
        }
        case 89:this.ending(c,p,k,t);break;
      }
      c.restore();
      if(p==='sol')portrait(c,'sol',3,122,508,232);
      if(p==='listen')portrait(c,'neoul',1,138,514,238);
      if(p==='fade')shade(c,k);
      if(!this.line)return;
      const [who,n,line]=this.line;
      if(who==='도바위'){
        radio(c,'bawi',line,12,434,336,94,'#ecd7b7');D.nextMark(c,330,514,t);
      }else{
        shade(c,.13);
        if(who!=='누리'||this.id!==79){
          const small=[82,85,87,89].includes(this.id)||this.id==='start';
          portrait(c,H.p2.WHO_KEY[who],this.dialog.blink>0?6:n,this.id===87?76:who==='솔'||who==='다온'?257:103,481,small?159:222);
        }
        this.dialog.draw(c);
      }
    }

    ending(c,p,k,t){
      if(p==='end'){shade(c,1);D.text(c,T.end,180,320,[26,900],'#fff0ce','center');return}
      if(p==='storm'){news(c,'storm');return}
      if(['tv','daon','neoul','silence','dark'].includes(p)){
        H.scene.drawCover(c,H.img('ch5_bunker_room'));
        const u=p==='tv'?clamp(this.time/.55):1;
        shade(c,.85*u);
        const x=mix(222,6,u),y=mix(165,148,u),w=mix(23,348,u),h=mix(17,198,u);
        c.save();this.tv.clipR(c,x,y,w,h);this.tv.fill(c,H.img('news_dawn_storm'),x,y,w,h);c.restore();
        this.tv.frame(c,x,y,w,h);
        if(p==='tv'&&u===1){
          c.fillStyle='#a82826';c.fillRect(6,362,66,30);D.text(c,'속보',39,377,'title','#fff','center');
          D.text(c,T.headline,81,377,[14,800],'#fff3cc','left');
        }
        if(p==='daon'){
          fig(c,'daon2_carry_bomi',97,588,230,true);
          portrait(c,'daon',5,239,556,206);
        }
        if(p==='neoul'){portrait(c,'neoul',5,178,565,242);fig(c,'datastick',222,578,35)}
        if(p==='silence'||p==='dark'){
          portrait(c,'sol',3,157,539,218);
          fig(c,'sol2_radio_listen',282,565,114,true);
          if(p==='dark')shade(c,k);
        }
        return;
      }
      H.scene.drawCover(c,H.img('ch5_bunker_machine'));
      const lit=p==='warm'?k:1;
      shade(c,.6*(1-lit),'#3b0810');
      H.nightArt.glow(c,190,128,245,'#ffbe52',lit*.22);
      c.save();c.translate(58,156);c.scale(.86,1);
      for(let j=0;j<6;j++){
        c.rotate(Math.PI/3);c.save();c.rotate(t*lit*9);c.fillStyle='rgba(191,172,133,.24)';
        c.beginPath();c.moveTo(2,-6);c.quadraticCurveTo(25,-24,42,-9);c.lineTo(40,3);c.lineTo(3,4);c.fill();c.restore();
      }
      c.restore();
      fig(c,'neoul5_terminal',254,270,119);
      terminal(c,p==='warm'?0:p==='screen'?k:1,p==='warm'||p==='screen'?0:p==='trace'?k:1,t);
    }
  }
  H.ShelterScreen=ShelterScreen;
})();
