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



  // ---------- 위험할 때 북소리 (수정 57) ----------
  // 퍼즐곡의 박자 자리(1/100초, 처음 값과 사이 간격). tools/find-beats.py가 mp3에서 찾음. 곡을 바꾸면 다시 만듦
  const BEATS={playA:'5,47,46,48,46,48,46,48,46,47,47,47,46,48,46,47,47,47,46,47,47,47,47,47,46,48,47,47,46,48,46,47,47,47,47,47,46,47,47,47,47,47,47,47,46,47,47,48,46,47,47,47,46,47,48,46,47,47,47,47,46,48,46,47,47,47,47,47,46,48,46,47,47,47,46,47,47,48,46,47,47,47,47,46,47,48,46,47,47,47,46,48,46,47,47,47,47,47,46,48,46,47,47,48,46,47,47,47,46,48,46,48,46,47,47,47,47,46,47,47,47,47,47,47,47,47,46,47,47,47,46,48,58,58,48,46,47,48,46,47,47,47,46,47,47,47,47,46,48,46,47,47,48,47,47,46,48,46,46,47,47,48,46,48,47,46,46,47,47,48,46,47,48,46,47,46,47,48,47,46,46,48,46,47,47,48,46,48,46,48,45,48,48,46,47,47,47,47,46,46,48,47,47,46,48,47,46,46,48,47,47,47,47,47,46,46,48,47,47,47,47,46,47,46,48,47,45,48,47,48,46,46,48,47,47,46,48,47,45,47,48,47,47,46,48,46,47,46,48,47,47,46,48,47,46,47',playB:'3,50,50,50,50,50,50,49,50,50,51,50,50,50,51,49,50,51,50,49,50,50,51,49,50,49,52,48,50,50,51,50,50,51,50,49,49,52,49,50,50,49,52,48,51,52,49,48,51,51,50,49,50,50,50,50,50,49,52,49,50,50,50,50,50,51,50,49,50,50,50,50,50,49,52,49,50,49,51,49,51,51,50,49,50,50,50,50,49,50,52,49,50,50,50,50,49,52,50,49,50,50,50,50,49,50,52,49,50,50,51,48,51,51,51,48,50,50,50,49,50,50,51,50,50,50,51,49,50,50,51,49,51,50,50,48,50,51,50,49,51,49,50,50,51,51,50,49,50,50,51,48,50,51,50,49,50,50,51,49,51,50,51,49,49,51,50,49,50,51,50,49,50,50,51,49,51,51,50,48,51,51,49,49,50,52,50,48,50,50,50,49,51,52,50,49,50,50,50,48,51,50,51,49,50,50,51,50,50,51,50,49,49,52,49,48,51,52,50,48,50,51,50,49,50,52,50,49,50,50,50,49,50,50,52,49,50,50,50,49'};
  for(const k in BEATS){let t=0;BEATS[k]=BEATS[k].split(',').map(x=>(t+=+x)/100)}
  const DRUM={kick:.13,snare:.05,ahead:.3}; // 크기, 미리 걸어 두는 시간(초)
  let drumLv=0,drumTimer=null,drumTo=0,snareBuf=null,laid=[]; // 0 없음, 1 두 박에 한 번 둥, 2 둥-탁. laid = 미리 걸어 둔 북
  const dropDrums=()=>{for(const h of laid)if(h.t>ac.currentTime)h.g.disconnect();laid=[];drumTo=0}; // 아직 안 울린 북을 거둠 (멈춘 뒤에 한두 번 더 울리거나 돌아왔을 때 겹치지 않게)
  function hit(t,snare){
    const g=ac.createGain();g.connect(musicBus);laid=laid.filter(h=>h.t>ac.currentTime);laid.push({t,g});
    if(snare){
      if(!snareBuf){snareBuf=ac.createBuffer(1,ac.sampleRate*.12,ac.sampleRate);const d=snareBuf.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=(Math.random()*2-1)*Math.pow(1-i/d.length,3)}
      const s=ac.createBufferSource(),f=ac.createBiquadFilter();s.buffer=snareBuf;f.type='bandpass';f.frequency.value=1500;f.Q.value=.7;g.gain.value=DRUM.snare;s.connect(f);f.connect(g);s.start(t);
    }else{
      const o=ac.createOscillator();o.type='sine';o.frequency.setValueAtTime(110,t);o.frequency.exponentialRampToValueAtTime(42,t+.14);
      g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(DRUM.kick,t+.006);g.gain.exponentialRampToValueAtTime(.0001,t+.24);o.connect(g);o.start(t);o.stop(t+.26);
    }
  }
  const drumOn=()=>drumLv>0&&ac&&ac.state==='running'&&active&&!active.fading&&BEATS[active.name];
  // t 뒤의 첫 박자 (곡이 되풀이되는 것까지). step 2 = 센 박만
  function beatAfter(t,step){
    const B=BEATS[active.name],D=active.source.buffer.duration,p=Math.max(0,t-active.start);let r=Math.floor(p/D);const at=p-r*D;
    let i=B.findIndex(b=>b>at+.001);if(i<0||B[i]>D+B[0]-.35){r++;i=0} // 되풀이되는 이음새에 너무 붙은 마지막 박은 뺌
    while(i%step){i++;if(i>=B.length){r++;i=0}}
    return{t:active.start+r*D+B[i],strong:i%2===0};
  }
  function drumTick(){
    if(!drumOn()){if(drumTo)dropDrums();return}
    const end=ac.currentTime+DRUM.ahead;drumTo=Math.max(drumTo,ac.currentTime+.02);
    for(let n=0;n<8;n++){const b=beatAfter(drumTo,drumLv>1?1:2);if(b.t>end)break;hit(b.t,!b.strong);drumTo=b.t+.01}
  }
  function setDrum(lv){
    if(lv===drumLv)return;drumLv=lv;
    if(lv&&!drumTimer)drumTimer=setInterval(drumTick,100);
    if(!lv&&drumTimer){clearInterval(drumTimer);drumTimer=null;if(ac)dropDrums()}
  }

  // 승인한 음악만 재생하는 단일 음악 경로. 성공 음악도 이 경로를 독점한다.
  const THEMES={title:{gain:.9},playA:{gain:.65},playB:{gain:.65},village:{gain:2},success:{gain:.65,cue:true}};
  const buffers=new Map(),loading=new Map(),failed=new Set();
  let active=null,musicWanted=null,musicLevel=1,successJob=null,pending=null,revision=0;
  let musicStartCount=0,musicStopCount=0,successStartCount=0;
  const normalize=name=>name==='home'?'title':name==='play'?'playA':THEMES[name]&&!THEMES[name].cue?name:null;
  function target(){return successJob&&vSfx?'success':vMusic?musicWanted:null}
  // 수정 56: 음악은 첫 화면이 뜬 뒤 mp3로 따로 받는다. 한 파일은 안에 든 자료, 내 컴퓨터에서 연 것(file:)은 자료 파일을 그때 읽는다.
  const FILES={title:'assets/audio/main_lights_b.mp3?v=7d4dd651',playA:'assets/audio/puzzle_steps.mp3?v=ee050330',playB:'assets/audio/puzzle_choices.mp3?v=c62da537',success:'assets/audio/success_light_b.mp3?v=7583218d',village:'assets/audio/village_together.mp3?v=20322501'};
  const got=new Map(),scripts={};
  const inner=name=>name==='village'?window.HG_VILLAGE_THEME:window.HG_MUSIC_DATA?.[name];
  function fromInner(name){
    const raw=atob(inner(name)),b=new Uint8Array(raw.length);
    for(let i=0;i<raw.length;i++)b[i]=raw.charCodeAt(i);
    return b.buffer;
  }
  const script=url=>scripts[url]??=new Promise((ok,no)=>{const s=document.createElement('script');s.src=url;s.onload=ok;s.onerror=()=>{delete scripts[url];no(Error('음악 자료 없음: '+url))};document.head.append(s)});
  function download(name,left){
    const stop=new AbortController();let tm=setTimeout(()=>stop.abort(),60000);
    return fetch(FILES[name],{signal:stop.signal}).then(r=>{if(!r.ok)throw Error('음악 '+r.status+': '+name);return r.arrayBuffer()})
      .catch(e=>{if(!left)throw e;return new Promise(r=>setTimeout(r,1500)).then(()=>download(name,left-1))}).finally(()=>clearTimeout(tm));
  }
  function bytesOf(name){
    if(inner(name))return Promise.resolve(fromInner(name));
    if(got.has(name))return got.get(name);
    const p=location.protocol==='file:'?script(name==='village'?'js/village-theme.js':'js/music-data.js').then(()=>fromInner(name)):download(name,2);
    got.set(name,p);p.catch(()=>got.delete(name));return p;
  }
  // 소리를 틀기 전에 파일만 차례로 받아 둠 (첫 터치 전에도 됨)
  const warm=names=>names.reduce((p,n)=>p.then(()=>inner(n)||location.protocol==='file:'?null:bytesOf(n)).catch(()=>{}),Promise.resolve());

  function decode(name){
    if(buffers.has(name)){
      const b=buffers.get(name);buffers.delete(name);buffers.set(name,b);return Promise.resolve(b);
    }
    if(loading.has(name))return loading.get(name);
    const p=Promise.resolve().then(()=>bytesOf(name)).then(bytes=>ac.decodeAudioData(bytes.slice(0))).then(buffer=>{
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
      failed.add(name);setTimeout(()=>{failed.delete(name);if(target()===name)drain()},20000);console.warn('음악을 불러오지 못했습니다.',name,error.message);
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
  function playSuccess(owner){
    if(!ac||!vSfx||successJob)return;
    successJob={owner};revision++;pending=null;drain();
  }
  function cancelSuccess(owner){
    if(!successJob||(owner&&successJob.owner!==owner))return;
    successJob=null;revision++;pending=null;
    if(active?.cfg.cue)stopActive(.08);
    drain();
  }
  function musicVolumeChanged(){
    revision++;pending=null;
    if(!vSfx&&successJob){successJob=null;if(active?.cfg.cue)stopActive(0)}
    if(!vMusic&&active&&!active.cfg.cue)stopActive(0);
    drain();
  }
  function warmSuccess(){
    if(ac&&vSfx&&!failed.has('success'))decode('success').catch(error=>{
      failed.add('success');setTimeout(()=>failed.delete('success'),20000);console.warn('성공 음악을 준비하지 못했습니다.',error.message);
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
    play(name,arg){try{if(name==='win')return playSuccess(arg?.owner);return SFX[name]&&SFX[name](arg)}catch(e){}},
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
      want:wantMusic,warm,cancelSuccess,touch(){drain();warmSuccess()},
      forStage(id){return Math.abs(Math.trunc(Number(id)||1))%2?'playA':'playB'},
      get name(){return active&&!active.cfg.cue?active.name:null},
      get start(){return active&&!active.cfg.cue?active.start:null},
      get startCount(){return musicStartCount},get stopCount(){return musicStopCount},
      get wanted(){return musicWanted},get playing(){return !!active&&!active.cfg.cue},
      // 곡의 빠르기와 악기는 그대로 두고, 위험할 때 박자에 맞춰 북만 얹는다 (수정 57)
      tension(drums,tempo){setDrum(!drums?0:tempo>1?2:1)},
      // 심장 소리를 북에 맞추려고 씀: 다음 박까지 남은 초와 센 박인지, left() = 그때그때 남은 초. 북이 안 나오면 null
      nextBeat(step){if(!drumOn())return null;const b=beatAfter(ac.currentTime+.12,step);return{in:b.t-ac.currentTime,strong:b.strong,left:()=>ac.state==='running'?b.t-ac.currentTime:null}},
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
