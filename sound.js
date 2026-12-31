// 효과음을 만들고 음소거를 관리합니다. 음원 파일 없이 브라우저의 Web Audio로 소리를 만듭니다.
// playSound("이름")으로 부릅니다. 소리를 쓸 수 없는 브라우저에서는 아무 일도 하지 않습니다.

const MUTE_KEY = "studentAssembly.muted";
const SOUND_VOLUME = 1;   // 전체 소리 크기 (0~1)
const SOUND_GAP = 0.05;   // 같은 소리가 겹쳐 찢어지지 않게 두는 간격 (초)
let audio = null;         // 사용자가 화면을 처음 누를 때 만듭니다.
let speaker = null;       // 모든 소리가 지나가는 곳
let noiseData = null;
let muted = readStorage(MUTE_KEY) === true;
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
  renderSoundButtons();
}
function renderSoundButtons() {
  for (const button of document.querySelectorAll('[data-action="sound"]')) {
    button.textContent = muted ? "소리 꺼짐" : "소리 켜짐";
  }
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
renderSoundButtons();
