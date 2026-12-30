// 웹 오디오로 만든 효과음. 첫 터치 뒤에 켠다.
(function () {
  const HG = (window.HG = window.HG || {});
  let ac = null, master = null, sfxBus = null, musicBus = null;
  // 수정 45: 음악·효과음 크기 0~10 (js/settings.js가 저장). 10 = 예전 크기. 제곱으로 줄여 귀에 고르게 들리게
  let vMusic = 10, vSfx = 10;
  const amp = (n) => (n / 10) * (n / 10);

  function unlock() {
    if(ac){if(ac.state==='suspended')ac.resume().then(drain).catch(()=>{});else drain();warmSuccess();return}
    const AC=window.AudioContext||window.webkitAudioContext;if(!AC)return;
    ac=new AC();master=ac.createGain();master.gain.value=.5;master.connect(ac.destination);
    sfxBus=ac.createGain();sfxBus.gain.value=amp(vSfx);sfxBus.connect(master);
    musicBus=ac.createGain();musicBus.gain.value=amp(vMusic);musicBus.connect(master);
    ac.addEventListener('statechange',()=>{if(ac.state==='running')drain()});
    if(ac.state==='suspended')ac.resume().then(drain).catch(()=>{});else drain();
    warmSuccess();
  }

  function tone(freq, dur, type, vol, slide, delay) {
    if (!ac || !vSfx) return;
    const t = ac.currentTime + (delay || 0);
    const o = ac.createOscillator(), g = ac.createGain();
    o.type = type || 'sine';
    o.frequency.setValueAtTime(freq, t);
    if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(20, freq * slide), t + dur);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(vol || 0.3, t + 0.01);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g); g.connect(sfxBus);
    o.start(t); o.stop(t + dur + 0.02);
  }
  function noise(dur, vol, freq, delay) {
    if (!ac || !vSfx) return;
    const t = ac.currentTime + (delay || 0);
    const n = Math.floor(ac.sampleRate * dur), buf = ac.createBuffer(1, n, ac.sampleRate), d = buf.getChannelData(0);
    for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / n);
    const s = ac.createBufferSource(); s.buffer = buf;
    const f = ac.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = freq || 1200;
    const g = ac.createGain(); g.gain.value = vol || 0.3;
    s.connect(f); f.connect(g); g.connect(sfxBus); s.start(t);
  }

  const SFX = {
    tap: () => tone(660, 0.05, 'triangle', 0.15),
    swap: () => tone(420, 0.08, 'triangle', 0.18, 1.3),
    nope: () => { tone(220, 0.08, 'square', 0.08); tone(180, 0.1, 'square', 0.08, 1, 0.08); },
    match: (combo) => { const f = 520 * Math.pow(1.12, Math.min(8, (combo || 1) - 1)); tone(f, 0.12, 'triangle', 0.22); tone(f * 1.5, 0.1, 'sine', 0.12, 1, 0.05); },
    land: () => tone(140, 0.05, 'sine', 0.12),
    make: () => { tone(700, 0.08, 'triangle', 0.2); tone(1050, 0.12, 'triangle', 0.2, 1, 0.07); },
    unlock: () => { tone(1500, 0.04, 'square', 0.12); tone(900, 0.06, 'square', 0.1, 1, 0.04); }, // 딸깍
    crack: () => noise(0.15, 0.35, 900),
    thud: () => { tone(90, 0.25, 'sine', 0.5, 0.5); noise(0.2, 0.3, 400); },
    steam: () => noise(0.4, 0.3, 3000),
    boom: () => { tone(80, 0.35, 'sine', 0.5, 0.4); noise(0.3, 0.4, 700); },
    drone: () => { tone(260, 0.4, 'sawtooth', 0.12, 2.6); tone(520, 0.35, 'square', 0.05, 2.2, 0.03); noise(0.35, 0.22, 2400); }, // 위잉 이륙 (예전: 얇은 톱니 0.3초)
    droneHit: () => { tone(110, 0.3, 'sine', 0.6, 0.4); noise(0.28, 0.5, 1800); tone(900, 0.06, 'square', 0.12, 0.5); }, // 꽝 꽂힘
    boiler: () => { tone(65, 0.6, 'sine', 0.75, 0.35); tone(130, 0.3, 'square', 0.14, 0.4); noise(0.55, 0.65, 900); noise(0.18, 0.4, 5000); }, // 쿠웅 폭발 (예전: boom)
    compass: () => { [0, 0.04, 0.08, 0.12].forEach((d, i) => tone(800 + i * 250, 0.12, 'triangle', 0.2, 1, d)); tone(55, 0.7, 'sine', 0.6, 0.5, 0.16); noise(0.5, 0.45, 3000, 0.16); tone(1800, 0.45, 'triangle', 0.14, 0.4, 0.16); }, // 띠리링 → 콰앙 (예전: 띠리링만)
    rumble: () => { tone(45, 1.2, 'sine', 0.5, 0.7); noise(1.0, 0.25, 220); }, // 낮은 굉음
    heart: () => { tone(60, 0.12, 'sine', 0.6, 0.7); tone(55, 0.12, 'sine', 0.45, 0.7, 0.18); },
    alarm: () => tone(880, 0.25, 'square', 0.06, 0.8),
    // 스테이지 1 빨간 경보음: 짧게 올라갔다 내려오는 두 음 (다른 효과음의 절반 크기)
    stormDrain: () => {noise(.42,.08,1100);tone(500,.34,'sine',.09,.32);},
    stormThunder: () => {noise(.68,.16,410);tone(96,.7,'triangle',.17,.45);},
    nightAlert: high => {
      const f=high ? 1480 : 1175;
      for(const delay of [0,.105])tone(f,.085,'sine',.16,1,delay);
    },
    sirenBig: () => { tone(620, 0.25, 'triangle', 0.18, 1.35); tone(840, 0.25, 'triangle', 0.16, 0.74, 0.25); }, // 수정 지시서 14: 큰 공습 ① 사이렌을 크게 (약 0.5초)
    sirenShort: () => tone(700, 0.3, 'triangle', 0.1, 1.25), // 작은 공습: 0.3초 짧게
    siren: () => { tone(620, 0.22, 'triangle', 0.09, 1.35); tone(840, 0.22, 'triangle', 0.08, 0.74, 0.22); },
    button: () => tone(520, 0.06, 'triangle', 0.18),
    // 스테이지 2~6 (작업 지시서 — 스테이지 2~6)
    swing: () => noise(0.12, 0.28, 2400),                                   // 휘두르기 바람 소리
    spark: () => { noise(0.08, 0.22, 5000); tone(1800, 0.05, 'square', 0.05, 0.6); },
    beep: () => tone(1046, 0.09, 'sine', 0.13),                             // 모니터 삑
    flatline: () => tone(1046, 2.2, 'sine', 0.12),
    drag: () => { tone(52, 1.6, 'sawtooth', 0.12, 0.8); noise(1.4, 0.18, 260); },        // 선체가 끌리는 낮은 소리 (3판 예고)
    creak: () => { tone(180, 0.5, 'sawtooth', 0.05, 1.35); tone(240, 0.35, 'square', 0.025, 0.75, 0.15); }, // 끼익 (3판 버팀)
    monAlarm: () => { tone(1175, 0.11, 'square', 0.05); tone(1175, 0.11, 'square', 0.05, 1, 0.17); }, // 급한 삑삑 (4판 빨강, 지시서 7)
    longBeep: () => tone(1175, 1.9, 'square', 0.035),                         // 길게 이어지는 경고음 (4판 생명 20 아래)                           // 길게 이어지는 삑
    hat: () => { noise(0.18, 0.2, 1500); tone(380, 0.12, 'triangle', 0.12, 1.4, 0.05); }, // 모자 씌우는 소리
    drill: () => { tone(170, 0.45, 'sawtooth', 0.07, 1.15); noise(0.45, 0.12, 1600); },
    whoosh: () => { noise(0.9, 0.35, 900); tone(200, 0.9, 'sine', 0.15, 0.4); }, // 발사
    roar: () => { tone(38, 1.6, 'sawtooth', 0.35, 0.6); noise(1.4, 0.5, 500); },
    radio: () => noise(0.5, 0.08, 4200),                                    // 무전 잡음 한 토막
    signal: () => { noise(0.9, 0.06, 4200); [0, 0.22, 0.44, 0.9].forEach((d, i) => tone(i === 3 ? 1180 : 1560, 0.12, 'sine', 0.09, 0.82, d)); }, // 2부 14판 징조: 잡음 속 낯선 신호음 (삐-삐-삐…삐)
    count: () => { tone(70, 0.3, 'sine', 0.55, 0.6); noise(0.15, 0.25, 300); }, // 카운트다운 쿠궁
    weapon: () => { [0, 0.08, 0.16].forEach((d, i) => tone(600 + i * 250, 0.14, 'triangle', 0.18, 1, d)); },
    bubble: () => tone(880, 0.07, 'sine', 0.1, 1.2),
    step: () => { tone(85, 0.07, 'sine', 0.28, 0.7); noise(0.05, 0.12, 300); },               // 발소리 (스테이지 2 마지막 15초, 지시서 7)
    breath: () => { noise(0.28, 0.06, 1800); noise(0.22, 0.05, 1300, 0.32); },                // 거친 숨 (들이쉬고 내쉼)
    cry: (v) => { const a = v || 0.08; tone(620, 0.32, 'triangle', a, 1.25); tone(760, 0.42, 'triangle', a * 0.9, 0.7, 0.36); }, // 아기 울음 (지시서 7, 단계마다 커짐)
    // 수정 지시서 7 수정본3 엔딩 (팔이 대각선으로 내려와 손을 폄): 모터 윙 · 묵직한 쿵(쾅을 0.6배 낮게) · 철컥 두 번 · 쉬익
    motor: () => { tone(72, 0.4, 'sawtooth', 0.05, 1.35); tone(96, 0.35, 'sawtooth', 0.045, 0.72, 0.36); tone(70, 0.35, 'sawtooth', 0.04, 1.25, 0.66); }, // 팔이 1.0초에 내려오도록 줄임 (예전 1.6초 길이)
    swoop: () => { noise(0.45, 0.5, 900); noise(0.3, 0.3, 2600, 0.05); tone(160, 0.45, 'sawtooth', 0.07, 0.35); tone(90, 0.5, 'sine', 0.25, 0.5); }, // 무거운 팔이 훅 내려오는 휘익 (2026-12-06 사용자 요청)
    endThud: () => { tone(48, 0.6, 'sine', 0.6, 0.4); noise(0.35, 0.45, 420); },
    clank: () => { for (const d of [0, 0.09]) { tone(1800, 0.06, 'square', 0.07, 0.9, d); tone(2700, 0.05, 'triangle', 0.08, 1, d); } },
    hiss: () => noise(0.5, 0.16, 6000),
    hum: () => { tone(48, 2.6, 'sine', 0.22, 0.95); tone(96, 2.4, 'sine', 0.06, 0.95, 0.05); },       // 엔딩 아주 낮은 웅웅 (지시서 7 5부)
    swish: () => { noise(0.35, 0.45, 1600); tone(420, 0.3, 'sawtooth', 0.05, 0.3); },              // 쇳덩이가 바람을 가르는 휙
    slam: () => { tone(56, 0.5, 'sine', 0.6, 0.4, 0.08); noise(0.35, 0.45, 490, 0.08); },          // 묵직한 쾅 (boom을 0.7배 낮게)
    tock: () => { tone(1250, 0.04, 'square', 0.07); tone(620, 0.05, 'sine', 0.08, 1, 0.02); }, // 마지막 10초 째깍 (수정 지시서 7)
    // 소총 (지시서 7 수정본): 철컥 장전 · 탕(짧은 잡음 0.08초 + 낮은 쿵) · 깡(금속에 맞음) · 끼익(기계 신음)
    cock: () => { noise(0.04, 0.3, 3500); noise(0.05, 0.3, 2500, 0.09); tone(900, 0.03, 'square', 0.06, 1, 0.09); },
    shot: () => { noise(0.08, 0.5, 2600); tone(70, 0.18, 'sine', 0.5, 0.5); },
    clang: () => { tone(2400, 0.12, 'triangle', 0.12, 0.92, 0.03); tone(3300, 0.08, 'sine', 0.06, 1, 0.03); },
    groan: () => { tone(110, 0.7, 'sawtooth', 0.09, 0.6); tone(150, 0.5, 'square', 0.04, 0.7, 0.1); },
    // 수정 지시서 11 1단계: 블록이 장면에 도착하는 소리 (새로 만듦) — 다온 망치 탕 · 너울 렌치 찰칵 · 누리 맑은 딩 · 솔 나무 톡
    tang: () => { noise(0.05, 0.22, 2600); tone(980, 0.06, 'square', 0.06, 0.8); tone(170, 0.1, 'sine', 0.22, 0.6); },
    ratchet: () => { noise(0.025, 0.2, 4200); tone(2300, 0.025, 'square', 0.05, 1, 0.045); noise(0.02, 0.16, 5000, 0.05); },
    ding: () => { tone(1568, 0.26, 'sine', 0.12); tone(3136, 0.12, 'sine', 0.035, 1, 0.005); },
    tok: () => { tone(560, 0.05, 'triangle', 0.2, 0.55); noise(0.03, 0.14, 1300); },
    chime: () => { tone(1320, 0.18, 'sine', 0.16); tone(1760, 0.25, 'sine', 0.12, 1, 0.07); }, // 컷인 딩 (수정 지시서 7)
    fail: () => { tone(300, 0.5, 'sawtooth', 0.12, 0.5); },
  };

  // 승인한 음악만 재생하는 단일 음악 경로. 성공 음악도 이 경로를 독점한다.
  const THEMES={title:{gain:.9},playA:{gain:.65},playB:{gain:.65},village:{gain:2},success:{gain:.65,cue:true}};
  const buffers=new Map(),loading=new Map(),failed=new Set();
  let active=null,musicWanted=null,musicLevel=1,successJob=null,pending=null,revision=0;
  let musicStartCount=0,musicStopCount=0,successStartCount=0;
  const normalize=name=>name==='home'?'title':name==='play'?'playA':THEMES[name]&&!THEMES[name].cue?name:null;
  function target(){return successJob&&vSfx?'success':vMusic?musicWanted:null}
  function decode(name){
    if(buffers.has(name)){
      const b=buffers.get(name);buffers.delete(name);buffers.set(name,b);return Promise.resolve(b);
    }
    if(loading.has(name))return loading.get(name);
    const p=Promise.resolve().then(()=>{
      const data=name==='village'?window.HG_VILLAGE_THEME:window.HG_MUSIC_DATA?.[name];
      if(!data)throw Error('음악 데이터가 없습니다: '+name);
      const raw=atob(data),bytes=new Uint8Array(raw.length);
      for(let i=0;i<raw.length;i++)bytes[i]=raw.charCodeAt(i);
      return ac.decodeAudioData(bytes.buffer);
    }).then(buffer=>{
      buffers.set(name,buffer);
      // 짧은 성공음은 보관하고, 긴 배경음악은 최근 두 곡만 캐시한다.
      while([...buffers.keys()].filter(k=>k!=='success').length>2){
        const key=[...buffers.keys()].find(k=>k!=='success');buffers.delete(key);
      }
      return buffer;
    }).finally(()=>loading.delete(name));
    loading.set(name,p);return p;
  }
  function release(m){
    m.source.disconnect();m.fade.disconnect();m.gain.disconnect();
    if(!m.cfg.cue)musicStopCount++;
  }
  function stopActive(seconds){
    if(!active)return;
    const m=active,now=ac.currentTime;
    if(seconds<=0){
      active=null;m.source.onended=null;
      try{m.source.stop()}catch{}
      release(m);return;
    }
    if(m.fading)return;
    m.fading=true;
    const current=Math.min(1,Math.max(0,(now-m.start)/.12));
    m.fade.gain.cancelScheduledValues(now);m.fade.gain.setValueAtTime(current,now);
    m.fade.gain.linearRampToValueAtTime(0,now+seconds);m.source.stop(now+seconds);
  }
  function prepare(name){
    if(!name||failed.has(name)||buffers.has(name)||pending?.name===name&&pending.revision===revision)return;
    const job={name,revision};pending=job;
    decode(name).then(()=>{
      if(job.revision===revision&&target()===name)drain();
    }).catch(error=>{
      failed.add(name);console.warn('음악을 불러오지 못했습니다.',name,error.message);
      if(name==='success')successJob=null;
      drain();
    }).finally(()=>{if(pending===job)pending=null});
  }
  function drain(){
    if(!ac||ac.state!=='running')return;
    const name=target();
    if(active&&active.name===name&&!active.fading)return;
    if(!name){stopActive(.18);return}
    prepare(name);
    if(!buffers.has(name))return;
    if(active){stopActive(active.cfg.cue?.08:.18);return}
    const cfg=THEMES[name],source=ac.createBufferSource(),gain=ac.createGain(),fade=ac.createGain();
    source.buffer=buffers.get(name);source.loop=!cfg.cue;
    gain.gain.setValueAtTime(cfg.gain*(cfg.cue?1:musicLevel),ac.currentTime);
    fade.gain.setValueAtTime(0,ac.currentTime);fade.gain.linearRampToValueAtTime(1,ac.currentTime+.12);
    source.connect(fade);fade.connect(gain);gain.connect(cfg.cue?sfxBus:musicBus);
    const m=active={name,cfg,source,gain,fade,start:ac.currentTime,fading:false,job:cfg.cue?successJob:null};
    source.onended=()=>{
      release(m);
      if(active!==m)return;
      active=null;
      if(cfg.cue&&successJob===m.job)successJob=null;
      drain();
    };
    if(cfg.cue)successStartCount++;else musicStartCount++;
    source.start();
  }
  function wantMusic(name,fade){
    name=normalize(name);
    if(name!==musicWanted){musicLevel=1;musicWanted=name;revision++;pending=null}
    // 다음 판이나 명시적 무음은 남아 있는 성공 음악보다 우선한다.
    if(successJob&&(!name||name==='playA'||name==='playB')){successJob=null;revision++;pending=null}
    if(!name&&!successJob)stopActive(fade==null?.18:Math.max(0,fade));
    drain();
  }
  function playSuccess(){
    if(!ac||!vSfx||successJob)return;
    successJob={};revision++;pending=null;drain();
  }
  function musicVolumeChanged(){
    revision++;pending=null;
    if(!vSfx&&successJob){successJob=null;if(active?.cfg.cue)stopActive(0)}
    if(!vMusic&&active&&!active.cfg.cue)stopActive(0);
    drain();
  }
  function warmSuccess(){
    if(ac&&vSfx&&!failed.has('success'))decode('success').catch(error=>{
      failed.add('success');console.warn('성공 음악을 준비하지 못했습니다.',error.message);
    });
  }


  // 엔딩의 오래 이어지는 낮은 웅웅 (켜고 끄기). 예전 hum은 2.6초 동안 줄어드는 소리
  let humNodes = null;
  function humOn() {
    if (!ac || !vSfx || humNodes) return;
    const t = ac.currentTime, g = ac.createGain();
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.22, t + 0.4); g.connect(sfxBus);
    const os = [[48, 1], [96, 0.25]].map(([f, v]) => { const o = ac.createOscillator(), gg = ac.createGain(); o.frequency.value = f; gg.gain.value = v; o.connect(gg); gg.connect(g); o.start(t); return o; });
    humNodes = { g, os };
  }
  function humOff(fade) {
    if (!ac || !humNodes) return;
    const { g, os } = humNodes, t = ac.currentTime, f = Math.max(0.05, fade || 0.5); humNodes = null;
    g.gain.cancelScheduledValues(t); g.gain.setValueAtTime(g.gain.value, t); g.gain.linearRampToValueAtTime(0.0001, t + f);
    os.forEach((o) => o.stop(t + f + 0.05));
  }

  // 구명정 엔진 웅 소리: 켜면 rise초 동안 점점 커짐 (수정 지시서 8 작별 컷)
  let engNodes = null;
  function engineOn(rise) {
    if (!ac || !vSfx || engNodes) return;
    const t = ac.currentTime, g = ac.createGain(), f = ac.createBiquadFilter();
    f.type = 'lowpass'; f.frequency.value = 420;
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.03, t + 0.15); g.gain.exponentialRampToValueAtTime(0.2, t + Math.max(0.3, rise || 1.8));
    f.connect(g); g.connect(sfxBus);
    const os = [[62, 'sawtooth', 0.6], [124, 'triangle', 0.35], [31, 'sine', 0.8]].map(([fr, ty, v]) => { const o = ac.createOscillator(), gg = ac.createGain(); o.type = ty; o.frequency.setValueAtTime(fr, t); o.frequency.linearRampToValueAtTime(fr * 1.18, t + (rise || 1.8)); gg.gain.value = v; o.connect(gg); gg.connect(f); o.start(t); return o; });
    engNodes = { g, os };
  }
  function engineOff(fade) {
    if (!ac || !engNodes) return;
    const { g, os } = engNodes, t = ac.currentTime, fd = Math.max(0.05, fade || 0.5); engNodes = null;
    g.gain.cancelScheduledValues(t); g.gain.setValueAtTime(g.gain.value, t); g.gain.linearRampToValueAtTime(0.0001, t + fd);
    os.forEach((o) => o.stop(t + fd + 0.05));
  }

  HG.sfx={
    humOn,humOff,engineOn,engineOff,unlock,
    play(name,arg){try{if(name==='win')return playSuccess();return SFX[name]&&SFX[name](arg)}catch(e){}},
    get on(){return vMusic>0||vSfx>0},
    hush(sec){if(!ac||!master)return;const g=master.gain,t=ac.currentTime;g.cancelScheduledValues(t);g.setValueAtTime(0,t);g.setValueAtTime(.5,t+sec)},
    volume(m,f){
      vMusic=m;vSfx=f;if(!ac)return;
      const t=ac.currentTime,to=(g,x)=>{g.cancelScheduledValues(t);g.setTargetAtTime(x,t,.02)};
      to(sfxBus.gain,amp(f));to(musicBus.gain,amp(m));
      if(!f){humOff(.05);engineOff(.05)}musicVolumeChanged();
    },
    sleep(v){if(!ac)return;if(v)ac.suspend();else ac.resume().then(drain).catch(()=>{})},
    music:{
      want:wantMusic,touch(){drain();warmSuccess()},
      forStage(id){return Math.abs(Math.trunc(Number(id)||1))%2?'playA':'playB'},
      get name(){return active&&!active.cfg.cue?active.name:null},
      get start(){return active&&!active.cfg.cue?active.start:null},
      get startCount(){return musicStartCount},get stopCount(){return musicStopCount},
      get wanted(){return musicWanted},get playing(){return !!active&&!active.cfg.cue},
      // 완성된 파일 곡은 승인된 속도·악기 구성을 유지한다. 화면의 긴장 연출은 그대로 동작한다.
      tension(){},
      level(k,sec){
        musicLevel=k;if(!active||active.cfg.cue||active.name!==musicWanted)return;
        const g=active.gain.gain,t=ac.currentTime;
        g.cancelScheduledValues(t);g.setValueAtTime(g.value,t);g.linearRampToValueAtTime(active.cfg.gain*k,t+Math.max(.02,sec||0));
      },
      status(){return {wanted:musicWanted,active:active?.name||null,kind:active?.cfg.cue?'success':active?'music':null,
        duration:active?.source.buffer.duration||0,loop:!!active?.source.loop,level:musicLevel,gain:active?.gain.gain.value||0,
        activeSources:active?1:0,successPending:!!successJob,successStartCount,startCount:musicStartCount,
        cached:[...buffers.keys()],loading:[...loading.keys()],failed:[...failed]}}
    }
  };
  HG.settings.apply();
})();
