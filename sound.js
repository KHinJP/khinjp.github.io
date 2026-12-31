// 효과음과 배경음악을 만들고 소리, 음악, 진동의 설정을 관리합니다. 음원 파일 없이 브라우저의 Web Audio로 소리를 만듭니다.
// playSound("이름")으로 부릅니다. 소리를 쓸 수 없는 브라우저에서는 아무 일도 하지 않습니다.

const MUTE_KEY = "studentAssembly.muted";
const MUSIC_KEY = "studentAssembly.musicOff";
const BUZZ_KEY = "studentAssembly.buzzOff";
const SOUND_VOLUME = 1;   // 전체 소리 크기 (0~1)
const SOUND_GAP = 0.05;   // 같은 소리가 겹쳐 찢어지지 않게 두는 간격 (초)
let audio = null;         // 사용자가 화면을 처음 누를 때 만듭니다.
let speaker = null;       // 모든 소리가 지나가는 곳
let noiseData = null;
let muted = readStorage(MUTE_KEY) === true;
let musicOff = readStorage(MUSIC_KEY) === true;
let buzzOff = readStorage(BUZZ_KEY) === true;
const lastPlayed = {};

// 브라우저는 사용자가 누르기 전에는 소리를 막으므로, 누를 때마다 켜져 있는지 확인합니다.
function wakeSound() {
  const Context = window.AudioContext || window.webkitAudioContext;
  if (!Context || muted || storePaused) return;
  try {
    if (!audio) {
      audio = new Context();
      speaker = audio.createGain();
      speaker.gain.value = SOUND_VOLUME;
      // 여러 소리가 겹쳐도 찢어지지 않게 눌러 줍니다.
      speaker.connect(audio.createDynamicsCompressor()).connect(audio.destination);
      noiseData = audio.createBuffer(1, audio.sampleRate * 2, audio.sampleRate);
      const samples = noiseData.getChannelData(0);
      for (let i = 0; i < samples.length; i++) samples[i] = Math.random() * 2 - 1;
    }
    if (audio.state !== "running") audio.resume().catch(() => {});
  } catch {
    audio = null; // 소리를 만들 수 없어도 게임은 그대로 됩니다.
  }
}
for (const type of ["pointerdown", "pointerup", "keydown"]) document.addEventListener(type, wakeSound, true);

function toggleSound() {
  applyMute(!muted);
  writeStorage(MUTE_KEY, muted || null);
  wakeSound();
  playSound("done");
}
function applyMute(value) {
  muted = value;
  if (speaker) speaker.gain.value = muted ? 0 : SOUND_VOLUME;
}
function toggleMusic() {
  musicOff = !musicOff;
  writeStorage(MUSIC_KEY, musicOff || null);
}
function toggleBuzz() {
  buzzOff = !buzzOff;
  writeStorage(BUZZ_KEY, buzzOff || null);
  buzz(60);
}
// 휴대폰을 진동시킵니다. pattern은 울리는 시간이나 [울림, 쉼, 울림...]입니다. (밀리초)
function buzz(pattern) {
  if (!buzzOff && !storePaused) navigator.vibrate?.(pattern);
}

function openSettings() {
  const toggle = (name, off, change) => ({
    label: `${name} ${off() ? "꺼짐" : "켜짐"}`,
    keep: true,
    run(button) {
      change();
      button.textContent = `${name} ${off() ? "꺼짐" : "켜짐"}`;
    },
  });
  openDialog({
    title: "설정",
    text: "소리를 끄면 배경음악도 함께 꺼집니다.",
    stacked: true,
    buttons: [
      toggle("소리", () => muted, toggleSound),
      toggle("배경음악", () => musicOff, toggleMusic),
      ...(navigator.vibrate ? [toggle("진동", () => buzzOff, toggleBuzz)] : []),
      { label: "닫기" },
    ],
    cancel() {},
  });
}

// ===== 소리의 재료 =====
// at: 지금부터 몇 초 뒤, length: 길이 (초)
function shape(source, at, length, volume) {
  const start = audio.currentTime + at;
  const gain = audio.createGain();
  gain.gain.setValueAtTime(0.0001, start);
  gain.gain.exponentialRampToValueAtTime(volume, start + Math.min(0.02, length / 4));
  gain.gain.exponentialRampToValueAtTime(0.0001, start + length);
  source.connect(gain).connect(speaker);
  return start;
}
// 음 하나. to가 있으면 그 높이까지 미끄러집니다.
function tone(pitch, at, length, { type = "triangle", volume = 0.3, to = pitch } = {}) {
  const source = audio.createOscillator();
  source.type = type;
  const start = shape(source, at, length, volume);
  source.frequency.setValueAtTime(pitch, start);
  source.frequency.exponentialRampToValueAtTime(to, start + length);
  source.start(start);
  source.stop(start + length);
}
// 쏴 하는 소리. pitch 근처만 남겨 함성이나 폭죽처럼 들리게 합니다.
function hiss(pitch, at, length, { volume = 0.3, to = pitch, sharp = 1 } = {}) {
  const source = audio.createBufferSource();
  const filter = audio.createBiquadFilter();
  source.buffer = noiseData;
  source.loop = true;
  filter.type = "bandpass";
  filter.Q.value = sharp;
  source.connect(filter);
  const start = shape(filter, at, length, volume);
  filter.frequency.setValueAtTime(pitch, start);
  filter.frequency.exponentialRampToValueAtTime(to, start + length);
  source.start(start, Math.random());
  source.stop(start + length);
}
function melody(pitches, step, length, options) {
  pitches.forEach((pitch, i) => tone(pitch, i * step, length, options));
}

const SOUNDS = {
  tap() { tone(330 + voice * 330, 0, 0.09, { volume: 0.2 }); }, // 게이지가 찰수록 높아집니다.
  coin() { melody([988, 1319], 0.05, 0.12, { type: "square", volume: 0.07 }); },
  cheer() {
    hiss(700, 0, 1.3, { volume: 0.7, to: 1300, sharp: 0.8 });
    hiss(1500, 0.1, 1, { volume: 0.3, to: 2200 });
    for (const pitch of [262, 330, 392]) tone(pitch, 0, 0.7, { type: "sawtooth", volume: 0.07, to: pitch * 1.12 });
  },
  done() { melody([659, 880], 0.09, 0.2); },
  pair() { melody([523, 659, 784, 1047], 0.07, 0.25); },
  alarm() { melody([440, 349, 440, 349], 0.13, 0.13, { type: "square", volume: 0.12 }); },
  good() { tone(784, 0, 0.13, { to: 1175 }); },
  perfect() { melody([784, 1175, 1568], 0.05, 0.2, { volume: 0.4 }); },
  rip() { hiss(2600, 0, 0.35, { volume: 0.5, to: 1200, sharp: 0.7 }); },
  bad() { tone(220, 0, 0.22, { type: "sawtooth", volume: 0.18, to: 130 }); },
  win() { melody([523, 659, 784, 1047, 1319], 0.09, 0.3); },
  lose() { melody([392, 349, 311, 262], 0.16, 0.32); },
  villain() {
    melody([98, 92, 87], 0.35, 0.5, { type: "sawtooth", volume: 0.25 });
    tone(70, 1.1, 0.6, { type: "sine", volume: 0.7, to: 38 });
  },
  fanfare() {
    melody([523, 523, 523, 698, 880, 1047], 0.13, 0.35, { volume: 0.32 });
    hiss(900, 0.6, 2, { volume: 0.5, to: 1500, sharp: 0.8 });
  },
  boom() {
    tone(150, 0, 0.45, { type: "sine", volume: 0.7, to: 45 });
    hiss(2400, 0.05, 0.7, { volume: 0.2, to: 700 });
  },
  clunk() {
    hiss(1800, 0, 0.07, { volume: 0.5 });
    tone(180, 0.02, 0.14, { type: "square", volume: 0.25, to: 90 });
  },
  // 결전에서 외치는 구호의 다섯 마디. 높이가 달라 소리로도 외울 수 있습니다.
  word0() { tone(392, 0, 0.26, { volume: 0.35 }); },
  word1() { tone(523, 0, 0.26, { volume: 0.35 }); },
  word2() { tone(659, 0, 0.26, { volume: 0.35 }); },
  word3() { tone(784, 0, 0.26, { volume: 0.35 }); },
  word4() { tone(1047, 0, 0.26, { volume: 0.35 }); },
  wind() { hiss(500, 0, 1.1, { volume: 0.5, to: 900, sharp: 1.5 }); },
  squeal() { tone(1900, 0, 0.9, { type: "sine", volume: 0.12, to: 2300 }); },
  fly() {
    hiss(600, 0.05, 0.8, { volume: 0.8, to: 2600, sharp: 0.8 });
    tone(420, 0.2, 0.8, { volume: 0.25, to: 1700 }); // 멀리 날아가는 소리
    tone(2100, 1, 0.25, { type: "sine", volume: 0.2 }); // 반짝
  },
  thunder() { hiss(260, 0, 1.6, { volume: 1, to: 70, sharp: 0.6 }); },
};

function playSound(name) {
  if (muted || storePaused || audio?.state !== "running") return;
  if (audio.currentTime - (lastPlayed[name] ?? -1) < SOUND_GAP) return;
  lastPlayed[name] = audio.currentTime;
  SOUNDS[name]();
}

// ===== 배경음악 =====
// 반 박자마다 한 칸씩 나아가며 되풀이합니다. 숫자는 음의 높이(60이 가운데 도)이고, 0은 쉼표입니다.
const MUSIC_VOLUME = 0.075;
const MUSIC_AHEAD = 0.25; // 끊기지 않게 미리 예약해 두는 시간 (초)
const SONGS = {
  // 평소: 비장하고 웅장한 행진곡 (다단조). 한 줄이 한 마디, 한 칸이 16분음표입니다
  plaza: {
    lead: [
      // 발을 맞춰 걷는 가락
      67, 0, 0, 67, 72, 0, 0, 0, 72, 0, 0, 74, 75, 0, 0, 0,
      74, 0, 0, 72, 74, 0, 0, 0, 67, 0, 0, 0, 0, 0, 0, 0,
      67, 0, 0, 67, 75, 0, 0, 0, 75, 0, 0, 77, 79, 0, 0, 0,
      77, 0, 0, 75, 74, 0, 0, 0, 77, 0, 0, 0, 0, 0, 0, 0,
      80, 0, 0, 0, 80, 0, 79, 77, 79, 0, 0, 0, 75, 0, 0, 0,
      77, 0, 0, 0, 77, 0, 75, 74, 75, 0, 0, 0, 72, 0, 0, 0,
      72, 0, 0, 74, 75, 0, 0, 77, 79, 0, 0, 0, 74, 0, 0, 0,
      72, 0, 0, 0, 72, 0, 72, 72, 72, 0, 0, 0, 0, 0, 0, 0,
      // 넓게 펼쳐지는 가락
      79, 0, 0, 0, 0, 0, 75, 0, 70, 0, 0, 0, 75, 0, 0, 0,
      77, 0, 0, 0, 0, 0, 75, 0, 74, 0, 0, 0, 70, 0, 0, 0,
      72, 0, 0, 0, 0, 0, 74, 0, 75, 0, 0, 0, 79, 0, 0, 0,
      74, 0, 0, 0, 0, 0, 0, 0, 70, 0, 74, 0, 79, 0, 0, 0,
      80, 0, 0, 0, 0, 0, 79, 0, 77, 0, 0, 0, 80, 0, 0, 0,
      79, 0, 0, 0, 0, 0, 77, 0, 75, 0, 0, 0, 79, 0, 0, 0,
      84, 0, 0, 84, 84, 0, 0, 0, 82, 0, 0, 80, 79, 0, 0, 0,
      79, 0, 0, 79, 79, 0, 79, 79, 74, 0, 0, 0, 71, 0, 0, 0,
    ],
    // 여덟 칸마다 하나씩
    bass: [48, 48, 43, 43, 48, 51, 46, 46, 41, 48, 46, 44, 48, 43, 48, 48, 51, 51, 46, 46, 48, 48, 43, 43, 44, 41, 51, 48, 44, 51, 43, 43],
    // 화음의 가운데 음. 3은 단조, 4는 장조
    thirds: [3, 3, 4, 4, 3, 4, 4, 4, 3, 3, 4, 4, 3, 4, 3, 3, 4, 4, 4, 4, 3, 3, 3, 3, 4, 3, 4, 3, 4, 4, 4, 4],
  },
  // 방해와 결전: 낮고 빠른 단조
  tense: {
    lead: [
      69, 0, 0, 72, 0, 0, 71, 0, 69, 0, 0, 64, 0, 0, 0, 0, 65, 0, 0, 69, 0, 0, 72, 0, 71, 0, 0, 68, 0, 0, 0, 0,
    ],
    bass: [45, 45, 41, 40],
    thirds: [3, 3, 4, 4],
  },
};
let music = null; // { song, step, at } 지금 곡과 다음 칸을 울릴 시각

// 지금 어울리는 곡. 없으면 조용히 합니다. drums는 북의 세기, quiet이면 멜로디를 쉽니다.
function musicMood() {
  if (currentScreen !== "game") return { song: "plaza", tempo: 208, drums: 1 };
  if (paused || story?.kind === "fail" || rally?.state === "count" || trouble?.state === "done") return null;
  if (trouble || rally) {
    // 구호를 소리로 외울 수 있게 그때는 북만 울립니다.
    return { song: "tense", tempo: 148, drums: 2, quiet: trouble?.type === "echo" };
  }
  if (story) return { song: "plaza", tempo: 216, drums: 1 };
  const late = run.minute / SETTINGS.stageMinutes; // 0시가 가까울수록 빨라지고 북이 더해집니다.
  return { song: "plaza", tempo: 216 + late * 48, drums: late < 0.6 ? 1 : 2 };
}
function updateMusic() {
  const mood = !muted && !musicOff && !storePaused && !document.hidden && audio?.state === "running" ? musicMood() : null;
  if (!mood) {
    music = null;
    return;
  }
  if (music?.song !== mood.song) music = { song: mood.song, step: 0, at: audio.currentTime + 0.1 };
  if (music.at < audio.currentTime) music.at = audio.currentTime + 0.02; // 늦었으면 밀린 만큼 건너뜁니다.
  while (music.at < audio.currentTime + MUSIC_AHEAD) {
    const beat = 30 / mood.tempo;
    playStep(SONGS[mood.song], music.step, music.at - audio.currentTime, beat, mood);
    music.step += 1;
    music.at += beat;
  }
}
function playStep({ lead, bass, thirds }, step, at, beat, { drums, quiet }) {
  const pitch = (note) => 440 * 2 ** ((note - 69) / 12);
  const note = lead[step % lead.length];
  const root = bass[Math.floor(step / 8) % bass.length];
  const third = thirds[Math.floor(step / 8) % bass.length];
  const part = step % 8;
  if (!quiet) {
    if (note) {
      let hold = 1; // 다음 음이 나올 때까지 이어집니다.
      while (hold < 8 && !lead[(step + hold) % lead.length]) hold += 1;
      tone(pitch(note), at, beat * (hold + 0.4), { volume: MUSIC_VOLUME * 0.8 });
      tone(pitch(note - 12), at, beat * (hold + 0.2), { type: "sawtooth", volume: MUSIC_VOLUME * 0.3 }); // 금관악기 느낌
    }
    if (part % 4 === 0) for (const gap of [12, 12 + third, 19]) tone(pitch(root + gap), at, beat * 4, { volume: MUSIC_VOLUME * 0.35 });
    if (part % 4 === 0) tone(pitch(root), at, beat * 2.5, { volume: MUSIC_VOLUME * 0.9 }); // 박자를 받치는 낮은 음
    if (part % 4 === 2) tone(pitch(root + (part > 4 ? 7 : 0)), at, beat * 1.5, { volume: MUSIC_VOLUME * 0.6 });
  }
  if (drums && part % 4 === 0) tone(120, at, 0.16, { type: "sine", volume: MUSIC_VOLUME * (part ? 1.6 : 2.6), to: 45 });
  if (drums && [2, 5, 6, 7].includes(part)) hiss(2500, at, 0.07, { volume: MUSIC_VOLUME * (part % 4 === 2 ? 0.9 : 0.5) }); // 행진하는 작은북
  if (drums > 1 && part % 2 === 1) hiss(6000, at, 0.05, { volume: MUSIC_VOLUME * 0.5 });
}
setInterval(updateMusic, 100);
