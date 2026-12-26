// 웹 오디오로 만든 효과음. 첫 터치 뒤에 켠다.
(function () {
  const HG = (window.HG = window.HG || {});
  let ac = null, master = null, sfxBus = null, musicBus = null;
  // 수정 45: 음악·효과음 크기 0~10 (js/settings.js가 저장). 10 = 예전 크기. 제곱으로 줄여 귀에 고르게 들리게
  let vMusic = 10, vSfx = 10;
  const amp = (n) => (n / 10) * (n / 10);

  function unlock() {
    if (ac) { if (ac.state === 'suspended') ac.resume(); return; }
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    ac = new AC();
    master = ac.createGain(); master.gain.value = 0.5; master.connect(ac.destination);
    sfxBus = ac.createGain(); sfxBus.gain.value = amp(vSfx); sfxBus.connect(master);
    musicBus = ac.createGain(); musicBus.gain.value = amp(vMusic); musicBus.connect(master);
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
    win: () => [523, 659, 784, 1046].forEach((f, i) => tone(f, 0.25, 'triangle', 0.22, 1, i * 0.1)),
    fail: () => { tone(300, 0.5, 'sawtooth', 0.12, 0.5); },
  };

  // ---------- 음악 ----------
  // 곡 = 32박 한 바퀴의 소리 목록 {beat, kind, notes|note(MIDI 번호), len} + 빠르기 + 크기
  const midi = (m) => 440 * Math.pow(2, (m - 69) / 12);
  function makeSong(bpm, gain, bars) { // bars: [{pad, bass:[[beat,note,len]...], mel:[[note,len]...], tick}]
    const ev = [];
    bars.forEach((bar, i) => {
      const b0 = i * 4;
      if (bar.pad) ev.push({ beat: b0, kind: 'pad', notes: bar.pad, len: 4 });
      for (const [bt, n, l] of bar.bass) ev.push({ beat: b0 + bt, kind: 'bass', note: n, len: l });
      let b = b0;
      for (const [n, l] of bar.mel) { if (n) ev.push({ beat: b, kind: bar.melKind || 'mel', note: n, len: l }); b += l; }
      if (bar.tick) for (let t = 0; t < 4; t += 0.5) ev.push({ beat: b0 + t, kind: 'tick', accent: t % 1 === 0 });
    });
    ev.sort((x, y) => x.beat - y.beat);
    return { beat: 60 / bpm, gain, ev, loop: bars.length * 4 };
  }

  // 타이틀 곡 (수정 지시서 3): 84 BPM, 8마디 반복, D Bm G A ×2. 패드 + 베이스(1·3박) + 오르골 멜로디. 크기는 효과음의 60%.
  const T_CH = [[62, 66, 69], [59, 62, 66], [55, 59, 62], [57, 61, 64]], T_BASS = [38, 35, 31, 33];
  const T_MEL = [
    [[69, 1], [74, 1], [78, 1], [76, 1]], [[74, 1.5], [71, 0.5], [66, 2]], [[67, 1], [71, 1], [74, 1], [76, 1]], [[73, 2], [69, 2]],
    [[69, 1], [74, 1], [78, 1], [81, 1]], [[79, 1], [78, 1], [74, 2]], [[76, 1], [74, 1], [71, 1], [67, 1]], [[69, 1], [73, 1], [74, 2]],
  ];
  const TITLE = makeSong(84, 0.6, T_MEL.map((mel, i) => ({ pad: T_CH[i % 4], bass: [[0, T_BASS[i % 4], 2], [2, T_BASS[i % 4], 2]], mel })));

  // 플레이 곡 (2026-12-05 사용자 요청: 긴장감 있게, 타이틀 곡의 70%): 120 BPM, D단조 Dm Bb Gm A ×2.
  // 낮은 베이스가 8분음표로 계속 두드리고, 짧게 끊는 멜로디가 반복, 반 박마다 작은 '칙' 소리.
  const P_CH = [[50, 53, 57], [46, 50, 53], [43, 46, 50], [45, 49, 52]], P_BASS = [38, 34, 31, 33];
  const P_MEL = [
    [[74, 0.5], [77, 0.5], [69, 1], [74, 0.5], [76, 0.5], [77, 1]],
    [[74, 0.5], [72, 0.5], [70, 1], [65, 2]],
    [[67, 0.5], [70, 0.5], [74, 1], [72, 0.5], [70, 0.5], [69, 1]],
    [[69, 1], [73, 1], [76, 2]],
    [[74, 0.5], [77, 0.5], [81, 1], [79, 0.5], [77, 0.5], [76, 1]],
    [[77, 1], [74, 1], [70, 2]],
    [[67, 0.5], [69, 0.5], [70, 0.5], [74, 0.5], [72, 1], [70, 1]],
    [[69, 0.5], [76, 0.5], [73, 1], [69, 2]],
  ];
  const PLAY = makeSong(120, 0.6 * 0.7, P_MEL.map((mel, i) => {
    const root = P_BASS[i % 4], bass = [];
    for (let t = 0; t < 4; t += 0.5) bass.push([t, t === 2 ? root + 12 : root, 0.4]); // 8분음표, 셋째 박만 한 옥타브 위
    return { pad: P_CH[i % 4], bass, mel, melKind: 'pluck', tick: true };
  }));
  // 수정 지시서 7: 위험 3단계부터 더하는 북 소리 층 (1·3박 큰북, 2·4박 작은북). 평소에는 울리지 않음
  for (let b = 0; b < PLAY.loop; b++) PLAY.ev.push({ beat: b, kind: 'drum', snare: b % 2 === 1 });
  PLAY.ev.sort((x, y) => x.beat - y.beat);
  const SONGS = { title: TITLE, play: PLAY };

  // 승인한 메인 테마·마을/엔딩 곡. 기존 곡 위에 덧붙이지 않고 같은 단일 재생기를 사용한다.
  const THEMES = { home: { gain: 2 }, village: { gain: 2 } };
  const themeBuffers = new Map(), themeLoading = new Map();
  function loadFileTheme(name) {
    if (themeBuffers.has(name)) return Promise.resolve(themeBuffers.get(name));
    if (themeLoading.has(name)) return themeLoading.get(name);
    const loading = Promise.resolve().then(() => {
      const data = name === 'home' ? window.HG_HOME_THEME : window.HG_VILLAGE_THEME;
      if (!data) throw new Error('음악 데이터가 없습니다: ' + name);
      const bytes = Uint8Array.from(atob(data), c => c.charCodeAt(0));
      return ac.decodeAudioData(bytes.buffer);
    }).then(buffer => {
      themeLoading.delete(name);
      // 모바일 메모리: 최근 사용한 한 곡만 캐시하고 지난 화면의 디코딩 결과는 버린다.
      if (musicWanted === name) { themeBuffers.clear(); themeBuffers.set(name, buffer); }
      return buffer;
    }).catch(error => { themeLoading.delete(name); throw error; });
    themeLoading.set(name, loading);
    return loading;
  }
  const retiringMusic = new Set();
  function disposeMusic(m) {
    clearInterval(m.timer);
    if (m.source) { try { m.source.stop(); } catch (e) { /* 이미 멈춤 */ } }
    try { m.gain.gain.cancelScheduledValues(ac.currentTime); m.gain.gain.setValueAtTime(0, ac.currentTime); m.gain.disconnect(); } catch (e) { /* 이미 해제 */ }
    retiringMusic.delete(m);
  }

  let music = null; // {name, song, gain, timer, start, idx, loop}
  let musicStartCount = 0, musicStopCount = 0; // 수정 39: 시험용 시작·멈춤 횟수

  function voice(out, type, freq, t, len, vol, attack, release) {
    const o = ac.createOscillator(), g = ac.createGain();
    o.type = type; o.frequency.setValueAtTime(freq, t);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(vol, t + attack);
    g.gain.setValueAtTime(vol, t + Math.max(attack, len));
    g.gain.linearRampToValueAtTime(0.0001, t + Math.max(attack, len) + release);
    o.connect(g); g.connect(out);
    o.start(t); o.stop(t + Math.max(attack, len) + release + 0.05);
  }
  function musicBox(out, freq, t) { // 사인 + 한 옥타브 위 삼각파(절반 크기), 0.6초에 사라짐
    for (const [f, v, type] of [[freq, 0.05, 'sine'], [freq * 2, 0.025, 'triangle']]) {
      const o = ac.createOscillator(), g = ac.createGain();
      o.type = type; o.frequency.setValueAtTime(f, t);
      g.gain.setValueAtTime(0.0001, t);
      g.gain.exponentialRampToValueAtTime(v, t + 0.008);
      g.gain.exponentialRampToValueAtTime(0.0001, t + 0.6);
      o.connect(g); g.connect(out); o.start(t); o.stop(t + 0.65);
    }
  }
  let tickBuf = null;
  function tickNoise(out, t, accent) { // 짧은 '칙' (고음 잡음)
    if (!tickBuf) {
      const n = Math.floor(ac.sampleRate * 0.04); tickBuf = ac.createBuffer(1, n, ac.sampleRate);
      const d = tickBuf.getChannelData(0); for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / n, 3);
    }
    const s = ac.createBufferSource(); s.buffer = tickBuf;
    const f = ac.createBiquadFilter(); f.type = 'highpass'; f.frequency.value = 6000;
    const g = ac.createGain(); g.gain.value = accent ? 0.05 : 0.025;
    s.connect(f); f.connect(g); g.connect(out); s.start(t);
  }
  function drum(out, t, snare) {
    if (snare) {
      if (!tickBuf) return;
      const s = ac.createBufferSource(); s.buffer = tickBuf; s.playbackRate.value = 0.35;
      const f = ac.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = 1800;
      const g = ac.createGain(); g.gain.value = 0.16;
      s.connect(f); f.connect(g); g.connect(out); s.start(t);
    } else {
      const o = ac.createOscillator(), g = ac.createGain();
      o.type = 'sine'; o.frequency.setValueAtTime(110, t); o.frequency.exponentialRampToValueAtTime(42, t + 0.14);
      g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.22, t + 0.005); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.2);
      o.connect(g); g.connect(out); o.start(t); o.stop(t + 0.22);
    }
  }
  function playEvent(e, t) {
    if (e.kind === 'drum') { if (music.drums) drum(music.gain, t, e.snare); return; }
    const out = music.gain, len = e.len * music.beat;
    if (e.kind === 'pad') e.notes.forEach((n) => voice(out, 'triangle', midi(n), t, len - 0.3, 0.04, 0.3, 0.8));
    else if (e.kind === 'bass') voice(out, 'sine', midi(e.note), t, len * 0.8, 0.06, 0.02, music.name === 'play' ? 0.08 : 0.3);
    else if (e.kind === 'pluck') voice(out, 'triangle', midi(e.note), t, Math.min(len * 0.5, 0.18), 0.045, 0.005, 0.12); // 짧게 끊는 멜로디
    else if (e.kind === 'tick') tickNoise(out, t, e.accent);
    else musicBox(out, midi(e.note), t);
  }
  function tick() { // 25ms마다, 0.1초 앞까지 미리 예약
    if (!music || !ac) return;
    const until = ac.currentTime + 0.1, S = music.song;
    for (;;) {
      const e = S.ev[music.idx];
      // 빠르기가 바뀌어도 이어지게: 기준 시각(at)·기준 박(ab)에서 지금 박 길이로 잰다 (예전: start + 박 × S.beat)
      const t = music.at + (music.loop * S.loop + e.beat - music.ab) * music.beat;
      if (t > until) break;
      if (t >= ac.currentTime - 0.05) playEvent(e, t);
      music.idx++;
      if (music.idx >= S.ev.length) { music.idx = 0; music.loop++; }
    }
  }
  function musicStart(name) {
    unlock();
    if (!ac || !vMusic || (!SONGS[name] && !THEMES[name])) return;
    if (music && music.name === name) return;   // 같은 곡이면 끊지 않고 이어 감
    // 다른 곡을 시작하기 전에 현재 곡과 페이드 중인 잔여 곡까지 완전히 정리한다.
    if (music) musicStop(0);
    for (const old of retiringMusic) disposeMusic(old);
    const song = THEMES[name] || SONGS[name], gain = ac.createGain(); gain.gain.value = song.gain; gain.connect(musicBus);
    musicStartCount++;
    if (THEMES[name]) {
      const m = music = { name, song, gain, level: 1, source: null, start: null, timer: null };
      loadFileTheme(name).then(buffer => {
        if (music !== m || !vMusic || musicWanted !== name) return;
        const source = ac.createBufferSource(); source.buffer = buffer; source.loop = true;
        source.connect(gain); m.source = source; m.start = ac.currentTime + 0.02;
        gain.gain.setValueAtTime(0, m.start); gain.gain.linearRampToValueAtTime(song.gain * m.level, m.start + 0.08);
        source.start(m.start);
      }).catch(error => { if (music === m) musicStop(0); console.warn('음악을 불러오지 못했습니다.', error); });
      return;
    }
    music = { name, song, gain, start: ac.currentTime + 0.1, at: ac.currentTime + 0.1, ab: 0, beat: song.beat, drums: false, idx: 0, loop: 0, timer: setInterval(tick, 25) };
    tick();
  }
  function musicStop(fade) {
    if (!music) return;
    musicStopCount++;
    const m = music; music = null;
    clearInterval(m.timer);
    const t = ac.currentTime, f = fade == null ? 1.5 : fade;
    if (f <= 0) { disposeMusic(m); return; }
    retiringMusic.add(m);
    m.gain.gain.cancelScheduledValues(t);
    m.gain.gain.setValueAtTime(m.gain.gain.value, t);
    m.gain.gain.linearRampToValueAtTime(0.0001, t + Math.max(0.02, f));
    if (m.source) m.source.stop(t + f + 0.05);
    setTimeout(() => disposeMusic(m), (f + 0.2) * 1000);
  }
  let musicWanted = null; // 지금 화면이 원하는 곡 이름 ('home' | 'play' | 'village' | null)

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

  HG.sfx = {
    humOn, humOff, engineOn, engineOff,
    unlock,
    play(name, arg) { try { SFX[name] && SFX[name](arg); } catch (e) { /* 소리 실패는 무시 */ } },
    get on() { return vMusic > 0 || vSfx > 0; },
    // 5부 5장: 트루먼이 자기 목소리로 말하는 순간 모든 소리를 잠깐 멈춤
    hush(sec) {
      if (!ac || !master) return;
      const g = master.gain, t = ac.currentTime;
      g.cancelScheduledValues(t); g.setValueAtTime(0, t); g.setValueAtTime(0.5, t + sec);
    },
    // 수정 45: 크기 바꾸기 (0~10). 음악을 0으로 하면 멈추고, 올리면 지금 화면의 곡을 다시 시작
    volume(m, f) {
      const was = vMusic; vMusic = m; vSfx = f;
      if (!ac) return;
      const t = ac.currentTime, to = (g, x) => { g.cancelScheduledValues(t); g.setTargetAtTime(x, t, 0.02); };
      to(sfxBus.gain, amp(f)); to(musicBus.gain, amp(m));
      if (!m) musicStop(0.05); else if (!was && musicWanted) musicStart(musicWanted);
      if (!f) { humOff(0.05); engineOff(0.05); }
    },
    // 앱이 뒤로 가면 소리를 멈추고, 돌아오면 이어 감
    sleep(v) { if (!ac) return; if (v) ac.suspend(); else ac.resume(); },
    // 음악: want(이름)는 화면이 바뀔 때, touch()는 첫 터치 때 (브라우저 규칙상 터치 전에는 소리가 안 남)
    music: {
      want(name, fade) {
        // 과거 장면이 title을 직접 요청해도 승인한 메인 테마로 통일한다.
        musicWanted = name === 'title' ? 'home' : (name || null);
        if (!musicWanted) musicStop(fade == null ? 1.5 : fade);
        else if (ac && ac.state === 'running') { try { musicStart(musicWanted); } catch (e) { /* 무시 */ } }
      },
      touch() { if (musicWanted) { try { musicStart(musicWanted); } catch (e) { /* 무시 */ } } },
      get name() { return music ? music.name : null; },
      get start() { return music ? music.start : null; },
      get startCount() { return musicStartCount; },
      get stopCount() { return musicStopCount; },
      get wanted() { return musicWanted; },
      // 수정 지시서 7: 긴장 층. drums 켜기/끄기, tempo = 원래 빠르기의 배수 (1.1 = 10% 빠르게)
      tension(drums, tempo) {
        if (!music || !ac || THEMES[music.name]) return;
        if (!tickBuf) tickNoise(ac.createGain(), ac.currentTime, false); // 작은북용 잡음 버퍼 미리 만들기
        music.drums = !!drums;
        const nb = music.song.beat / (tempo || 1);
        if (Math.abs(nb - music.beat) > 1e-6) {
          const now = ac.currentTime + 0.1;
          music.ab = music.ab + (now - music.at) / music.beat; music.at = now; music.beat = nb;
        }
      },
      get playing() { return !!music; },
      // 엔딩: 곡을 끊지 않고 크기만 바꿈 (1 = 원래 크기)
      level(k, sec) {
        if (!music || !ac) return;
        music.level = k;
        const g = music.gain.gain, t = ac.currentTime;
        g.cancelScheduledValues(t); g.setValueAtTime(g.value, t); g.linearRampToValueAtTime(music.song.gain * k, t + Math.max(0.02, sec || 0));
      },
    },
  };
  HG.settings.apply(); // 저장된 크기
})();
