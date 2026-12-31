// 0시의 결전을 관리합니다. 스테이지마다 방식이 다르고, 모두 세 단계로 갈수록 세집니다.
// 어느 방식이든 중간에 끝나지 않고, 마지막에 게이지가 가운데 선을 넘어 있으면 이깁니다. 지면 인원이 충분해도 스테이지에 실패합니다.
// 방식은 data.js의 STAGES에 있는 final에서 정합니다. 시작하고 끝내는 것은 troubles.js가 맡습니다.
//   duel: 확성기 대결 (막대의 빠르기는 timing.js의 TIMING.final), echo: 구호 따라 외치기, guard: 촛불 지키기와 되받아치기

// 배열은 단계의 순서입니다. 시간은 모두 실제 초이고, 순발력 스킬이 있으면 더 여유로워집니다.
const FINAL = {
  phases: 3,
  seconds: 21.6,           // duel과 guard의 길이. 세 단계로 똑같이 나눕니다.
  banner: 1.4,             // "2단계!"를 보여 주는 시간
  echo: {
    rounds: [0, 1, 2, 2],  // 외치는 구호마다의 단계. 마지막 단계만 두 번 외칩니다.
    length: [4, 5, 5],     // 구호의 길이
    beat: [0.5, 0.45, 0.4], // 위원장이 한 마디를 외치는 시간
    answer: [1, 0.9, 0.8], // 한 마디를 따라 외칠 때까지 기다려 주는 시간
    rest: 0.65,            // 맞았는지 보여 주는 시간
    hit: 10,               // 똑같이 외쳤을 때 미는 힘
    miss: 26,              // 틀렸을 때 밀리는 힘
  },
  guard: {
    cycle: 3.6,            // 바람이 불고 숨을 고르는 한 번의 길이
    gap: 1.2,              // 그 가운데 상대가 숨을 고르는 시간. 이때만 함성이 통하고, 밀리지 않습니다.
    out: [0.85, 0.68, 0.55], // 촛불이 하나씩 꺼지는 간격
    push: [1.26, 1.62, 1.98], // 바람이 불 때 1초에 미는 힘
    cold: 1.26,            // 꺼진 촛불 하나마다 1초에 더 밀리는 힘
    hit: 4,                // 함성을 지를 때 켜진 촛불 하나마다 미는 힘
    miss: 3.6,             // 바람이 불 때 외치면 밀리는 힘
  },
};
const WORDS = [
  { text: "탄핵", color: "#ff8fa0" }, { text: "반대", color: "#8fc9ff" },
  { text: "대학", color: "#d3b3ff" }, { text: "독립", color: "#b5ea8c" },
  { text: "지키자", color: "#ffd98a" },
];
const WORD_X = [36, 98, 160, 222, 284];
const CANDLE_X = [38, 99, 160, 221, 282];
const FIGHT_LINE = 118; // 이 아래를 누르면 구호나 촛불, 위를 누르면 함성입니다.

function createFinal() {
  return {
    phase: 0,
    banner: FINAL.banner,
    echo: { round: -1, step: "rest", left: 0.6, order: [], said: 0, lit: -1, glow: 0, good: null },
    guard: { candles: CANDLE_X.map(() => true), blowing: true, left: gustSeconds(), next: 1.2, shouted: false },
  };
}
function finalSeconds() { return trouble.type === "echo" ? Infinity : FINAL.seconds; } // echo는 구호를 모두 외치면 끝납니다.
function moveGauge(amount) { trouble.gauge = Math.max(0, Math.min(100, trouble.gauge + amount)); }
function foePower() { return DIFFICULTIES[run.difficulty].foe; }
function winning() { return trouble.gauge > 50; }

function setPhase(phase) {
  if (phase === trouble.phase) return;
  trouble.phase = phase;
  trouble.banner = FINAL.banner;
  if (trouble.type === "duel") trouble.timing.rule = timingRule(TIMING.final, phase);
  playSound("alarm");
}

function updateFinal(dt) {
  trouble.banner = Math.max(0, trouble.banner - dt);
  if (trouble.type === "echo") return updateEcho(dt);
  setPhase(Math.max(0, Math.min(FINAL.phases - 1, Math.floor((1 - trouble.timer / FINAL.seconds) * FINAL.phases))));
  if (trouble.type === "guard") updateGuard(dt);
  else {
    updateTiming(trouble.timing, dt);
    moveGauge(-trouble.timing.rule.push * foePower() * dt);
  }
}

// ===== 2스테이지: 위원장이 외친 구호를 기억했다가 똑같이 외칩니다 =====
// step: listen(듣기) → answer(따라 외치기) → rest(결과)
function updateEcho(dt) {
  const { echo } = trouble;
  const rule = FINAL.echo;
  echo.left -= dt;
  if (echo.step === "listen") {
    const beat = rule.beat[trouble.phase] * reflexRate();
    const at = echo.order.length - echo.left / beat; // 지금 몇 번째 마디인지
    const index = Math.floor(at);
    const lit = at >= 0 && at % 1 < 0.72 ? echo.order[index] ?? -1 : -1; // 같은 마디가 이어져도 구분되게 사이를 띄웁니다.
    if (lit >= 0 && echo.lit < 0) playSound(`word${lit}`);
    echo.lit = lit;
    if (echo.left <= 0) Object.assign(echo, { step: "answer", lit: -1, left: answerSeconds() });
    return;
  }
  if (echo.step === "answer" && (echo.glow -= dt) <= 0) echo.lit = -1; // 누른 마디는 잠깐만 빛납니다.
  if (echo.left > 0) return;
  if (echo.step === "answer") finishEcho(false);
  else nextEcho();
}
function answerSeconds() { return 0.8 + trouble.echo.order.length * FINAL.echo.answer[trouble.phase] * reflexRate(); }
function nextEcho() {
  const { echo } = trouble;
  const rule = FINAL.echo;
  echo.round += 1;
  if (echo.round >= rule.rounds.length) return endTrouble(winning());
  setPhase(rule.rounds[echo.round]);
  const order = [];
  while (order.length < rule.length[trouble.phase] + DIFFICULTIES[run.difficulty].words) {
    const word = randomInt(0, WORDS.length - 1);
    if (word !== order.at(-1) || word !== order.at(-2)) order.push(word); // 같은 마디는 두 번까지만 이어집니다.
  }
  const lead = trouble.banner ? 1 : 0.3;
  Object.assign(echo, { step: "listen", order, said: 0, lit: -1, good: null, left: lead + order.length * rule.beat[trouble.phase] * reflexRate() });
}
function finishEcho(good) {
  Object.assign(trouble.echo, { step: "rest", left: FINAL.echo.rest, good });
  moveGauge(good ? FINAL.echo.hit : -FINAL.echo.miss);
  if (good) trouble.push = 1;
  playSound(good ? "cheer" : "bad");
  buzz(good ? 60 : [40, 40, 40]);
}
function sayWord(word) {
  const { echo } = trouble;
  if (echo.step !== "answer" || !WORDS[word]) return;
  Object.assign(echo, { lit: word, glow: 0.18 });
  if (echo.order[echo.said] !== word) return finishEcho(false);
  playSound(`word${word}`);
  echo.said += 1;
  if (echo.said === echo.order.length) finishEcho(true);
}

// ===== 3스테이지: 바람에 꺼지는 촛불을 지키다가, 상대가 숨을 고르면 함성으로 되받아칩니다 =====
function gapSeconds() { return FINAL.guard.gap * reflexRate(); }
function gustSeconds() { return FINAL.guard.cycle - gapSeconds(); }
function litCandles() { return trouble.guard.candles.filter(Boolean).length; }
function updateGuard(dt) {
  const { guard, phase } = trouble;
  const rule = FINAL.guard;
  guard.left -= dt;
  if (guard.left <= 0) {
    guard.blowing = !guard.blowing;
    guard.shouted = false;
    guard.left = guard.blowing ? gustSeconds() : gapSeconds();
    guard.next = 0.3;
    if (!guard.blowing) playSound("done");
    else playSound("wind");
  }
  if (guard.blowing && (guard.next -= dt) <= 0) {
    guard.next = rule.out[phase] * reflexRate() * (0.3 + Math.random() * 1.4); // 바람은 고르지 않게 붑니다.
    const lit = guard.candles.map((_, i) => i).filter((i) => guard.candles[i]);
    if (lit.length) guard.candles[pick(lit)] = false;
  }
  if (guard.blowing) moveGauge(-(rule.push[phase] + rule.cold * (CANDLE_X.length - litCandles())) * foePower() * dt);
}
function lightCandle(index) {
  const { candles } = trouble.guard;
  if (trouble.lock > 0 || candles[index] === undefined) return;
  if (candles[index]) {
    trouble.lock = 0.4; // 마구 누르는 것으로는 지킬 수 없게 합니다.
    return;
  }
  candles[index] = true;
  playSound("good");
}
function shoutBack() {
  const { guard } = trouble;
  if (trouble.lock > 0 || guard.shouted) return;
  if (guard.blowing) {
    trouble.lock = 0.5;
    trouble.flash = { x: 74, y: 60, good: false, text: "아직이에요!", age: 0 };
    moveGauge(-FINAL.guard.miss);
    buzz([40, 40, 40]);
    return playSound("bad");
  }
  guard.shouted = true;
  trouble.push = 1;
  const power = litCandles();
  trouble.flash = { x: 160, y: 78, good: true, text: power === CANDLE_X.length ? "완벽한 함성!" : "함성!", age: 0 };
  moveGauge(FINAL.guard.hit * power);
  buzz(60);
  playSound("cheer");
}

// ===== 입력 =====
// 화면을 누르면 (x, y), 아래 버튼을 누르면 (0, 0)입니다.
function tapFinal(x, y) {
  const near = (places) => places.reduce((best, place, i) => (Math.abs(place - x) < Math.abs(places[best] - x) ? i : best), 0);
  if (trouble.type === "duel") shout();
  else if (trouble.type === "echo") {
    if (y > FIGHT_LINE) sayWord(near(WORD_X));
  } else if (y > FIGHT_LINE) lightCandle(near(CANDLE_X));
  else shoutBack();
}
function keyFinal(key) {
  if (trouble.type === "echo") return sayWord(Number(key) - 1);
  if (key === " ") return trouble.type === "duel" ? shout() : shoutBack();
  if (trouble.type === "guard") lightCandle(Number(key) - 1);
}

// ===== 그림 =====
function drawFinal(time) {
  if (trouble.type === "duel") drawFight(time);
  else {
    drawFight(time, 26);
    if (trouble.type === "echo") drawEcho(time);
    else drawGuard(time);
  }
  if (trouble.state !== "play") return;
  if (trouble.type === "duel") {
    drawTiming(trouble.timing, 50, 158, 220, 12, 160, 150);
    drawDuelTalk(time, stageInfo().foeLine);
  }
  const { phase, banner } = trouble;
  if (!banner) return;
  pen.globalAlpha = Math.min(1, banner * 3);
  label(`${phase + 1}단계!`, 160, 84, 28 * Math.min(1, (FINAL.banner - banner) * 6 + 0.3), "#ffd98a", "#e8485a");
  if (phase) label(["", "더 거세집니다!", "마지막 고비입니다!"][phase], 160, 102, 12, "#fffaf0", "#3a3044");
  pen.globalAlpha = 1;
}
// 단계와 남은 양, 이기고 있는지를 보여 줍니다. 게이지는 drawFight에서 그립니다.
function drawFinalStatus() {
  round("#fffaf0", 158.8, 15, 2.4, 18, 1.2); // 이 선을 넘으면 이깁니다.
  for (let i = 0; i < FINAL.phases; i++) star(18 + i * 15, 24, i <= trouble.phase ? 7 : 4.5, i <= trouble.phase ? "#ffd98a" : "#6a64ab");
  if (trouble.state !== "play") return;
  const left = trouble.type === "echo"
    ? `남은 구호 ${FINAL.echo.rounds.length - Math.max(0, trouble.echo.round)}개`
    : `${Math.ceil(trouble.timer)}초`;
  const state = winning() ? "이기는 중!" : trouble.gauge === 50 ? "팽팽해요!" : "밀리는 중!";
  label(`${left}, ${state}`, 160, 13, 11, winning() ? "#ffe27a" : trouble.gauge === 50 ? "#ffffff" : "#ff9fb0", "#3a3044");
}

function drawEcho(time) {
  const { echo, state } = trouble;
  const playing = state === "play";
  round("rgb(43 38 74 / 0.82)", 4, FIGHT_LINE, 312, 60, 12);
  WORDS.forEach(({ text, color }, i) => {
    const lit = playing && echo.lit === i && echo.step !== "rest";
    const wait = playing && echo.step === "answer";
    pen.globalAlpha = lit || wait ? 1 : 0.5;
    round(lit ? "#ffffff" : color, WORD_X[i] - 29, 138 - (lit ? 3 : 0), 58, 34, 10);
    label(text, WORD_X[i], 161 - (lit ? 3 : 0), 16, "#3a3044");
    drawKey(i + 1, WORD_X[i] - 25, 139 - (lit ? 3 : 0));
    pen.globalAlpha = 1;
  });
  if (!playing || echo.round < 0) return;
  if (echo.step === "listen") {
    label("잘 듣고 기억하세요", 160, 131, 11, "#d9d4ee");
    if (echo.lit >= 0) bubble(`${WORDS[echo.lit].text}!`, 84, 58);
    return;
  }
  // 외친 마디와 남은 마디. 틀리면 정답을 보여 줍니다.
  const wrong = echo.good === false;
  const gap = 34;
  echo.order.forEach((word, i) => {
    const x = 160 + (i - (echo.order.length - 1) / 2) * gap;
    const known = i < echo.said || wrong;
    round(known ? WORDS[word].color : "#5a5488", x - 15.5, 92, 31, 16, 8);
    label(known ? WORDS[word].text : "?", x, 103.6, 10, known ? "#3a3044" : "#d9d4ee");
  });
  if (echo.step === "answer") {
    label("똑같이 외치세요!", 160, 131, 11, "#ffe27a");
    round("#3a3560", 100, 111, 120, 4, 2);
    round("#ffd98a", 100, 111, Math.max(4, 120 * echo.left / answerSeconds()), 4, 2);
  } else label(echo.good ? "똑같이 외쳤다!" : "틀렸다...", 160, 82, 18, echo.good ? "#b5ea8c" : "#ff8fa0", "#3a3044");
}

function drawGuard(time) {
  const { guard, state } = trouble;
  const playing = state === "play";
  round("rgb(43 38 74 / 0.6)", 4, FIGHT_LINE, 312, 60, 12);
  CANDLE_X.forEach((x, i) => {
    drawBigCandle(time + i, x, 147, !guard.candles[i]);
    drawKey(i + 1, x - 21, 130);
  });
  if (!playing) return;
  if (guard.blowing) {
    for (let i = 0; i < 12; i++) {
      const x = 340 - (time * (150 + noise(i) * 130) + noise(i + 40) * 380) % 380;
      round("rgb(215 220 250 / 0.45)", x, 46 + noise(i + 80) * 122, 20 + noise(i + 9) * 26, 2, 1);
    }
    bubble("후우우우!", 250, 56, "#54487e", "#fffaf0");
    return;
  }
  bubble("헉헉...", 250, 56, "#54487e", "#fffaf0");
  for (let i = 0; i < 2; i++) circle("#a8dcff", 262 + i * 14, 66 + ((time + i / 2) % 1) * 10, 2);
  if (guard.shouted) return;
  label("지금 함성!", 160, 92 - Math.abs(Math.sin(time * 9)) * 4, 19, "#ffe27a", "#e8485a");
  round("#3a3560", 100, 100, 120, 5, 2.5);
  round("#ffd98a", 100, 100, Math.max(5, 120 * guard.left / gapSeconds()), 5, 2.5);
}
