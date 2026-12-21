// 4장 컷신. 3장의 대화 입력, 초상화와 시간 진행을 그대로 쓴다.
(function(){
  const H=window.HG,T=H.text.ch4,D=H.ui.draw;
  const {rain,lightning,raft,wave}=H.stormArt;
  function fig(c,name,x,y,h,flip=false,a=1){
    const im=H.img(name),w=h*im.width/im.height;
    c.save();c.globalAlpha*=a;c.translate(x,y);if(flip)c.scale(-1,1);
    c.drawImage(im,-w/2,-h,w,h);c.restore();
  }
  const clamp=n=>Math.max(0,Math.min(1,n)),mix=(a,b,k)=>a+(b-a)*k;
  const seq={
    60:[['forecast',[['라디오',null,T.forecast]],'radio'],['skyline',T.start],['fade',.48]],
    64:[['window',.9,'stormThunder'],['phone',T.phone],['fade',.55]],
    65:[['walk',1.4],['arrive',1.1,'rumble'],['road',T.road],['helmet',.4,'swish'],['board',.7,'rumble']],
    68:[['hilltop',1.05,'rumble'],['hill',T.hill],['fade',.5]],
    69:[['meet',1.5],['yard',T.yard],['fade',.5]],
    73:[['ready',.8],['depart',T.depart],['recognize',.8],['launch',1.65,'rumble']],
    78:[['return',1.65,'rumble'],['run',1],['embrace',.85],['hug',T.hug],
        ['radio',[['라디오',null,T.clear]],'radio'],['approach',2.2],['sky',T.sky],['fade',.85]]
  };
  function shade(c,a,color='#060b20'){
    c.save();c.fillStyle=color;c.globalAlpha=clamp(a);c.fillRect(0,0,360,640);c.restore();
  }
  function view(c,key,zoom,x,top){
    c.translate(180,0);c.scale(zoom,zoom);c.translate(-x,-top);
    const im=H.img(key),w=360,h=w*im.height/im.width;
    c.imageSmoothingQuality='high';c.drawImage(im,0,0,w,h);
  }
  function toolbox(c,x,y){
    c.save();c.translate(x,y);c.lineWidth=2;c.strokeStyle='#251c21';
    D.rr(c,-6,-17,12,8,2);c.stroke();
    D.rr(c,-15,-13,30,14,2);c.fillStyle='#633d29';c.fill();c.stroke();
    c.fillStyle='#dfac58';c.fillRect(-15,-9,30,1);c.fillRect(-3,-10,6,5);c.restore();
  }
  H.StormScreen=class extends H.NightScreen{
    constructor(id,done){
      super(id,done);
      this.seq=seq[id];this.breakTime=0;this.thunder=0;
    }
    revealLine(){
      super.revealLine();
      this.dialog.text.style.fontSize=this.phase==='forecast'?'14px':'16px';
      if(this.phase==='forecast')this.dialog.pages[0]=T.forecast.split(' 벼락.')[0];
    }
    pointer(type){
      if(this.phase==='forecast'&&!this.cloud&&this.dialog.done)return;
      super.pointer(type);
    }
    update(dt){
      if(this.phase==='forecast'&&!this.cloud&&this.dialog.done){
        this.breakTime+=dt;
        if(this.breakTime>=.6){
          this.cloud=true;this.thunder=.22;H.sfx.play('stormThunder');
          this.dialog.pages[0]=T.forecast;this.dialog.finish();
        }
      }
      this.thunder=Math.max(0,this.thunder-dt);
      super.update(dt);
    }
    draw(c){
      const p=this.phase,k=this.line?1:clamp(this.time/this.duration),t=this.clock;
      c.save();
      if(this.id===60){
        const im=H.img(this.cloud?'news_cloud':'news_sunny');
        shade(c,1);D.panel(c,5,190,350,204,{r:8});
        c.drawImage(im,11,197,338,190);
        if(this.thunder)shade(c,this.thunder/.22,'#ffffff');
      }else if(this.id===64){
        view(c,'ch4_hospital_2',1.72,180,79);
        fig(c,'nuri2_phone_worried',125,294,79,false);
        if(t%3<.28){lightning(c,125,62,137,210,t);shade(c,.28,'#ffffff')}
      }else if(this.id===65){
        view(c,'ch4_road_1',1.76,168,0);
        const walking=p==='walk',riding=p==='board',x=p==='arrive'?mix(-20,146,1-(1-k)**3):146;
        if(!riding)fig(c,walking?'sol2_run_'+(1+Math.floor(t*6)%2):'sol2_idle',
          walking?mix(118,236,k)+5*Math.sin(k*15):236,216-(walking?3*Math.abs(Math.sin(k*16)):0),58,!walking);
        if(!walking)fig(c,riding?'neoul4_moto_rope_1':'neoul3_moto',x,216,100);
        if(p==='helmet'){
          c.beginPath();c.arc(mix(x+46,236,k),mix(150,156,k)-104*k*(1-k),7,0,7);
          c.fillStyle='#ffdb43';c.fill();c.lineWidth=1.3;c.strokeStyle='#c9963a';c.stroke();
        }
        rain(c,t,{x:0,y:-12,w:360,h:420},true);
      }else if(this.id===68){
        view(c,'ch4_hill_1',2.35,86,0);
        fig(c,'neoul4_moto_rope_2',p==='hilltop'?mix(-44,71,1-(1-k)**3):71,149,73);
        rain(c,t,{x:0,y:-20,w:360,h:340});
      }else if(this.id===69){
        view(c,'ch4_yard_1',1.62,173,1);
        const u=p==='meet'?k:1,bob=p==='meet'?2*Math.abs(Math.sin(t*12)):0;
        fig(c,'daon2_plank',225,232,68,true);
        fig(c,'neoul2_idle',mix(2,108,u),232-bob,68);
        fig(c,'sol2_idle',mix(39,153,u),232-bob,55);
        rain(c,t,{x:0,y:0,w:360,h:410});
      }else if(this.id===73){
        view(c,'ch4_yard_2',1.5,169,0);
        const u=p==='launch'?k*k:0;
        fig(c,'daon4_rope_hold',90,231,68);
        fig(c,'neoul2_idle',243,232,62,true);
        toolbox(c,108,233);
        wave(c,0,238,360,220,t,'#785036');
        raft(c,3,128+189*u,247,48);
        fig(c,'sol4_oar',176+189*u,225,55);
        rain(c,t,{x:0,y:0,w:360,h:450});
      }else if(['approach','sky','fade'].includes(p)){
        view(c,'ch4_hill_2',1.88,116,0);
        const a=p==='approach'?k:1;
        for(let i=0;i<11;i++){
          const h=(4+(i%3)*2)*(1+a*.84);
          fig(c,'drone_s_fly_'+(1+Math.floor(t*5)%2),170-24*a+(i%4-1.5)*(12+a*16),32+Math.floor(i/4)*17+10*a+3*Math.sin(i*5+t),h);
        }
        fig(c,'neoul2_idle',44,147,57);
        fig(c,'daon4_hug_bomi',84,149,51);
        fig(c,'sol2_idle',115,148,44);
        if(p==='approach')shade(c,1-k*4);
      }else{
        view(c,'ch4_yard_2',1.55,165,0);
        const sailing=p==='return',running=p==='run',u=sailing?1-(1-k)**2:1;
        const xx=mix(300,162,u);
        wave(c,0,232,360,210,t,'#785036');
        raft(c,3,xx,249,48,true);
        fig(c,'neoul2_idle',81,229,61);
        fig(c,sailing||running?'daon2_walk_1':'daon4_hug_bomi',123,231,66);
        fig(c,sailing?'sol4_hold_bomi':'sol2_idle',xx+37,227,55,true);
        if(running)fig(c,'bomi2_wave',mix(186,131,k),229-4*Math.abs(Math.sin(k*13)),34,true);
        if(p==='radio')shade(c,.3*clamp(this.time));
      }
      c.restore();
      if(p==='recognize'){
        shade(c,.28);fig(c,'neoul2_face_4',242,527,276,false,clamp(this.time*9));
      }
      if(p==='fade')shade(c,k);
      super.draw(c);
    }
  };
})();
