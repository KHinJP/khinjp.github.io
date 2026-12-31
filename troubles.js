// 방해가 찾아왔을 때의 미니게임과 선택 사건을 관리합니다. 0시의 결전은 final.js에 있습니다.
// 종류와 문구는 data.js의 TROUBLES, EVENTS에 있습니다. 미니게임을 하는 동안에는 시간이 멈춥니다.

let trouble = null; // 진행 중인 미니게임

// ===== 언제 찾아오는지 =====
function waitTime([min, max]) { return DIFFICULTIES[run.difficulty].gap * (min + Math.random() * (max - min)); }
function scheduleTrouble() {
  run.troubleIn = waitTime(SETTINGS.troubleMinutes) / 2;
  run.eventIn = waitTime(SETTINGS.eventMinutes);
}

// 미니게임과 선택 사건이 따로 찾아옵니다. 하나가 오면 다른 하나는 조금 미룹니다.
function passTrouble(minutes) {
  run.troubleIn -= minutes;
  run.eventIn -= minutes;
  if (SETTINGS.stageMinutes - run.minute < SETTINGS.troubleSafeMinutes) return;
  if (run.troubleIn <= 0) {
    run.troubleIn = waitTime(SETTINGS.troubleMinutes);
    run.eventIn = Math.max(run.eventIn, SETTINGS.troubleRest);
    // 붙인 대자보가 없으면 철거반은 오지 않습니다. 모두 나올 때까지는 겹치지 않습니다.
    const all = stageInfo().troubles.filter((id) => id !== "ripper" || run.posters.length);
    if (all.every((id) => run.seen.includes(id))) run.seen = run.seen.filter((id) => !all.includes(id));
    beginTrouble(pickUnseen(all));
  } else if (run.eventIn <= 0) {
    run.eventIn = waitTime(SETTINGS.eventMinutes);
    const good = Math.random() < SETTINGS.goodEventChance;
    const id = pickUnseen(stageInfo().events.filter((item) => Boolean(EVENTS[item].good) === good));
    if (!id) return;
    if (good && (run.lucky += 1) >= 4) earn("lucky");
    run.troubleIn = Math.max(run.troubleIn, SETTINGS.troubleRest);
    showEvent(id);
  }
}
function pickUnseen(ids) {
  const id = pick(ids.filter((item) => !run.seen.includes(item)));
  run.seen.push(id);
  return id;
}

// ===== 선택 사건 =====
function openEvent(id) {
  const event = EVENTS[id];
  openDialog({
    title: event.title,
    text: event.text,
    stacked: true,
    wait: 400, // 장면을 건너뛰려고 두드리던 것이 선택으로 이어지지 않게 합니다.
    buttons: event.options.map((option) => {
      let detail = "";
      let disabled = false;
      if (option.cost) {
        detail = `${price(option.cost)}만원 (지금 ${Math.floor(run.funds)}만원)`;
        disabled = run.funds < price(option.cost);
      } else if (option.stat) {
        detail = `모두의 ${STAT_NAMES[option.stat]} 합 ${option.need} 필요 (지금 ${teamStat(option.stat)})`;
        disabled = teamStat(option.stat) < option.need;
      } else if (option.people) {
        detail = `모인 인원 -${option.people * 100}%`;
      } else if (option.join) {
        detail = `+${toPeople(peopleFor(option.join))}명`;
      } else if (option.wish) {
        detail = `위원장의 능력 하나가 ${option.wish.join("~")} 오름`;
      } else if (option.funds) {
        detail = `+${price(option.funds)}만원`;
      } else {
        detail = option.morale < 0 ? "사기가 크게 떨어짐" : "사기가 오름";
      }
      return { label: option.label, detail, disabled, run() { chooseOption(option); } };
    }),
  });
}

function chooseOption(option) {
  if (option.cost) run.funds -= price(option.cost);
  if (option.people) run.people *= 1 - option.people;
  if (option.join) rushPeople(peopleFor(option.join));
  if (option.funds) run.funds += price(option.funds);
  if (option.morale) changeMorale(option.morale);
  if (option.cost || option.stat) run.solved += 1;
  let { done } = option;
  if (option.wish) {
    const stat = pick(STATS);
    const gain = randomInt(...option.wish);
    run.members[0][stat] += gain;
    popMember(0, `${STAT_NAMES[stat]} +${gain}`, STAT_COLORS[stat]);
    done += ` 위원장의 ${josa(STAT_NAMES[stat], "이", "가")} ${gain} 올랐습니다.`;
  }
  setMessage(done);
  renderGame();
}

// ===== 미니게임 =====
// state: ready(설명) → play → done(결과). 시간을 버티면 성공, 세 번 놓치면 실패입니다.
// 확성기 대결(duel)만 게이지를 100까지 밀면 성공, 0이 되거나 시간이 다 되면 실패입니다.
const SPOTS = [62, 160, 258, 62, 160, 258].map((x, i) => ({ x, y: i < 3 ? 78 : 137 }));
const TORN = { fall: 0.6, empty: 0.95, end: 1.3 }; // 놓친 대자보가 떨어지고, 비어 있다가, 새로 붙을 때까지의 시간 (초)
const LANES = [58, 160, 262];
const LANE_END = 166;

function beginTrouble(id, final = false) {
  const { name, type, hint } = { ...TROUBLES[id], ...(final && stageInfo().final) };
  trouble = {
    id, type, hint, final,
    name: final ? stageInfo().foe : name,
    state: "ready",
    timer: final ? 3.6 : 2.6,
    slips: 0,
    spawn: 0.4,
    lock: 0,
    flash: null, // 방금 누른 결과 { x, y, good, age }
    spots: SPOTS.map(() => ({ state: "ok", age: 0 })),
    cards: [],
    gauge: 50,
    push: 0,
    timing: createTiming(final),
    ...(final && createFinal()),
  };
  setMessage(final ? `${stageInfo().foe}과의 결전! ${hint}` : `${josa(name, "이", "가")} 나타났습니다! ${hint}`);
  playSound("alarm");
  document.activeElement?.blur();
  window.scrollTo(0, 0);
  renderGame();
}

// 뒤로 갈수록, 뒤 스테이지일수록 빨라집니다.
function troublePace() { return 1 + (run.stage - 1) * 0.12 + (1 - trouble.timer / SETTINGS.troubleSeconds) * 0.35; }
function reflexRate() { return 1 + skillValue("reflex") / 100; }
function spotLimit() { return 1.4 * reflexRate() / troublePace(); }

function updateTrouble(dt) {
  trouble.timer -= dt;
  trouble.lock = Math.max(0, trouble.lock - dt);
  trouble.push = Math.max(0, trouble.push - dt * 6);
  if (trouble.flash && (trouble.flash.age += dt) > 0.5) trouble.flash = null;
  for (const spot of trouble.spots) {
    if (spot.state !== "torn") continue;
    spot.age += dt;
    if (trouble.state === "done") spot.age = Math.min(spot.age, TORN.empty); // 막지 못했으면 다시 붙지 않습니다.
    else if (spot.age >= TORN.end) spot.state = "ok";
  }
  if (trouble.state === "ready") {
    if (trouble.timer > 0) return;
    trouble.state = "play";
    trouble.timer = trouble.final ? finalSeconds() : trouble.type === "duel" ? SETTINGS.duelSeconds : SETTINGS.troubleSeconds;
  } else if (trouble.state === "play") {
    if (trouble.final) updateFinal(dt);
    else if (trouble.type === "duel") updateDuel(dt);
    else if (trouble.type === "spots") updateSpots(dt);
    else updateLanes(dt);
    if (trouble.state === "play" && trouble.timer <= 0) endTrouble(trouble.final ? winning() : trouble.type !== "duel");
  } else if (trouble.timer <= 0 && !trouble.ready) {
    trouble.ready = true; // 연달아 누르다가 결과를 못 보고 넘어가지 않게 잠시 뒤에 켭니다.
    renderGame();
    padButton.focus();
  }
}

function slip(x, y) {
  trouble.slips += 1;
  playSound("bad");
  buzz([40, 40, 40]);
  trouble.flash = { x, y, good: false, age: 0 };
  if (trouble.slips >= SETTINGS.troubleLives) endTrouble(false);
}

function updateSpots(dt) {
  trouble.spots.forEach((spot, i) => {
    if (spot.state === "ok" || spot.state === "torn") return;
    spot.age += dt;
    if (spot.age < spotLimit()) return;
    const lost = spot.state === "bad";
    spot.state = "ok";
    if (!lost) return;
    if (trouble.id === "ripper") {
      Object.assign(spot, { state: "torn", age: 0 });
      playSound("rip");
    }
    slip(SPOTS[i].x, SPOTS[i].y);
  });
  trouble.spawn -= dt;
  const free = trouble.spots.filter((spot) => spot.state === "ok");
  if (trouble.spawn > 0 || !free.length || trouble.state !== "play") return;
  const decoy = trouble.id === "ripper" && Math.random() < 0.3;
  Object.assign(pick(free), { state: decoy ? "decoy" : "bad", age: 0 });
  trouble.spawn = 0.8 / troublePace();
}

function updateLanes(dt) {
  for (const card of trouble.cards) card.y += 40 * troublePace() / reflexRate() * dt;
  for (const card of trouble.cards.filter((item) => item.y > LANE_END)) {
    if (card.fake && trouble.state === "play") slip(LANES[card.lane], LANE_END - 14);
  }
  trouble.cards = trouble.cards.filter((card) => card.y <= LANE_END);
  trouble.spawn -= dt;
  if (trouble.spawn > 0) return;
  const fake = Math.random() < 0.6;
  const lanes = [0, 1, 2].filter((lane) => lane !== trouble.lastLane);
  trouble.lastLane = pick(lanes);
  trouble.cards.push({ lane: trouble.lastLane, y: 40, fake, text: pick(RUMORS[fake ? "fake" : "real"]) });
  trouble.spawn = 1.05 / troublePace();
}

function updateDuel(dt) {
  updateTiming(trouble.timing, dt);
  trouble.gauge -= trouble.timing.rule.push * dt;
  if (trouble.gauge <= 0) endTrouble(false);
}

// index는 누른 자리 번호입니다. (0부터)
function hitSpot(index) {
  const spot = trouble.spots[index];
  if (trouble.lock > 0 || !spot || spot.state === "torn") return;
  const { x, y } = SPOTS[index];
  if (spot.state === "decoy") {
    spot.state = "ok";
    return slip(x, y);
  }
  if (spot.state === "ok") {
    trouble.lock = 0.4; // 아무 데나 마구 누르는 것으로는 막을 수 없게 합니다.
    return;
  }
  spot.state = "ok";
  trouble.flash = { x, y, good: true, age: 0 };
  playSound("good");
}

// y는 누른 높이입니다. 키보드로 누르면 없고, 그때는 그 줄에서 가장 아래에 있는 것을 누릅니다.
function hitLane(lane, y) {
  if (trouble.lock > 0) return;
  const card = trouble.cards.filter((item) => item.lane === lane && (y === undefined || Math.abs(item.y - y) <= 20)).sort((a, b) => b.y - a.y)[0];
  if (!card) {
    if (y === undefined) trouble.lock = 0.4;
    return;
  }
  trouble.cards = trouble.cards.filter((item) => item !== card);
  if (card.fake) {
    trouble.flash = { x: LANES[lane], y: card.y, good: true, age: 0 };
    playSound("good");
  } else slip(LANES[lane], card.y);
}

function shout() {
  const result = pressTiming(trouble.timing);
  if (!result) return;
  playSound({ perfect: "perfect", hit: "good", miss: "bad" }[result]);
  if (result !== "hit") buzz(result === "miss" ? [40, 40, 40] : 30);
  if (result === "miss") trouble.gauge -= SETTINGS.duelMiss;
  else {
    trouble.gauge += SETTINGS.duelHit * timingPower(result);
    trouble.push = 1;
  }
  if (trouble.final) return moveGauge(0); // 결전은 끝까지 겨룹니다.
  if (trouble.gauge >= 100) endTrouble(true);
  else if (trouble.gauge <= 0) endTrouble(false);
}

// 그림의 (x, y)를 눌렀을 때
function tapTrouble(x, y) {
  if (trouble.state === "done") {
    // 아직 두드리고 있으면 조금 더 기다립니다.
    if (!trouble.ready) trouble.timer = Math.max(trouble.timer, 0.4);
    return;
  }
  if (trouble.state !== "play") return;
  if (trouble.final) return tapFinal(x, y);
  if (trouble.type === "duel") return shout();
  if (trouble.type === "lanes") return hitLane(LANES.findIndex((lane) => Math.abs(x - lane) <= 51), y);
  hitSpot(SPOTS.findIndex((spot) => Math.abs(x - spot.x) <= 48 && Math.abs(y - spot.y) <= 29));
}

function keyTrouble(key) {
  if (trouble.state !== "play") return;
  if (trouble.final) return keyFinal(key);
  if (trouble.type === "duel") {
    if (key === " ") shout();
    return;
  }
  const index = Number(key) - 1;
  if (!(index >= 0)) return;
  if (trouble.type === "lanes") {
    if (index < LANES.length) hitLane(index);
  } else hitSpot(index);
}

const FLY_SECONDS = 1.3; // 대결에서 이기면 상대가 날아가는 시간. 다 날아간 뒤에 결과를 보여 줍니다.
// 결과는 바로 적용합니다. 화면은 leaveTrouble()에서 돌아갑니다.
function endTrouble(won) {
  Object.assign(trouble, { state: "done", won, timer: trouble.id === "loud" && won ? 0.8 + FLY_SECONDS : 0.8, ready: false, gauge: won ? 100 : 0 });
  if (trouble.id !== "loud") trouble.gauge = 50;
  if (trouble.spots.some((spot) => spot.state === "torn" && spot.age < TORN.fall)) trouble.timer += TORN.fall; // 뜯기는 모습을 보여 준 뒤 결과를 띄웁니다.
  playSound(won ? "win" : "lose");
  buzz(won ? [60, 60, 120] : 300);
  if (won && trouble.id === "loud") playSound("fly");
  if (won) run.solved += 1;
  if (trouble.final) {
    trouble.flash = null;
    const change = won ? run.people * SETTINGS.finalPeople : 0;
    run.people += change;
    run.beaten = !won;
    trouble.result = run.practice ? "연습이 끝났습니다." : won ? `+${toPeople(change)}명` : `${josa(stageInfo().name, "이", "가")} 무산되었습니다.`;
    setMessage(won ? "우리의 목소리가 이겼습니다!" : "상대의 소리에 밀려 결전에서 졌습니다...");
  } else if (won) {
    if (trouble.type !== "duel" && !trouble.slips) earn("flawless");
    const people = peopleFor(SETTINGS.troubleWinPeople);
    const funds = price(SETTINGS.troubleWinFunds);
    addPeople(people);
    run.funds += funds;
    trouble.result = `+${toPeople(people)}명, +${funds}만원`;
    setMessage(`${josa(trouble.name, "을", "를")} 막아 냈습니다! 소문을 듣고 사람이 더 모입니다.`);
  } else {
    const people = run.people * SETTINGS.troubleLosePeople;
    run.people -= people;
    changeMorale(-SETTINGS.troubleLoseMorale);
    trouble.result = `-${toPeople(people)}명, 사기 하락`;
    if (trouble.id === "ripper" && run.posters.pop()) trouble.result += ", 대자보 -1장";
    setMessage(`${josa(trouble.name, "을", "를")} 막지 못했습니다. 다시 힘을 냅시다!`);
  }
  renderGame();
}

function leaveTrouble() {
  if (!trouble?.ready || paused) return;
  const { final } = trouble;
  trouble = null;
  if (run.practice) return endPractice();
  if (final) return run.beaten ? finishStage() : startCount();
  renderGame();
  focusDefault();
}

// ===== 그림 =====
function drawTrouble(time) {
  if (trouble.final) drawFinal(time);
  else if (trouble.type === "duel") drawDuel(time);
  else if (trouble.type === "lanes") drawLanes(time);
  else if (trouble.id === "wind") drawWind(time);
  else drawRippers(time);

  if (trouble.flash) {
    const { x, y, good, age, text } = trouble.flash;
    label(text || (good ? "좋아!" : "놓쳤다!"), x, y - age * 20, 14, good ? "#b5ea8c" : "#ff8fa0", "#3a3044");
  }
  if (trouble.state === "ready") {
    drawNotice(`${trouble.final ? "결전! " : ""}${trouble.name}`, "#fffaf0", trouble.hint, "#ffd98a");
    if (trouble.final) label(`세 단계가 끝날 때 게이지가 가운데 선을 넘으면 승리!${run.practice ? "" : " 지면 처음부터"}`, 160, 47, 10, "#fffaf0", "#3a3044");
    return;
  }
  if (trouble.state === "done") {
    if (trouble.timer > 0.8) return; // 상대가 날아가거나 대자보가 뜯기는 중
    drawNotice(trouble.won ? trouble.final ? "결전 승리!" : "막아 냈다!" : trouble.final ? "결전 패배..." : "못 막았다...", trouble.won ? "#ffd98a" : "#d9d4ee", trouble.result, "#fffaf0");
    return;
  }
  if (trouble.id === "loud") return;
  round("rgb(43 38 74 / 0.88)", 4, 3, 312, 19, 9.5);
  label(`${Math.ceil(trouble.timer)}초 버티기`, 160, 16.5, 12, "#fffaf0");
  for (let i = 0; i < SETTINGS.troubleLives; i++) {
    label("♥", 276 + i * 14, 17, 13, i < SETTINGS.troubleLives - trouble.slips ? "#ff7d92" : "#6a64ab");
  }
  label(trouble.name, 58, 16, 10, "#ff9fb0");
}

function drawNotice(title, titleColor, text, textColor) {
  round("rgb(43 38 74 / 0.9)", 14, 54, 292, 68, 20);
  label(title, 160, 86, 23, titleColor, "#e8485a");
  label(text, 160, 109, 11, textColor);
}

function drawKey(number, x, y) {
  circle("#3a3560", x, y, 7);
  label(number, x, y + 3.4, 9.5, "#fffaf0");
}

function drawPoster(i) {
  const { goal } = stageInfo();
  round("#fffaf0", 0, 0, 68, 54, 7);
  label(goal, 34, 19, Math.min(12, 76 / goal.length), "#e8485a");
  for (let line = 0; line < 4; line++) round("#d5cbd9", 8, 27 + line * 6, 40 + noise(i * 9 + line) * 14, 2.4, 1.2);
  circle("#ffcf5c", 34, 1, 3);
}
// 놓친 대자보가 반으로 찢겨 떨어지고, 빈자리에 새 대자보가 붙습니다.
const RIP_LINE = [[34, -6], [29, 9], [39, 20], [30, 33], [38, 44], [33, 62]];
function drawTornPoster(i, age) {
  const { x, y } = SPOTS[i];
  const fall = age / TORN.fall;
  const back = (age - TORN.empty) / (TORN.end - TORN.empty);
  if (fall < 1) {
    for (const side of [-1, 1]) {
      pen.save();
      pen.globalAlpha = Math.min(1, (1 - fall) * 2.5);
      pen.translate(x + side * fall * 22, y + fall * fall * 70);
      pen.rotate(side * fall * 1.1);
      pen.translate(-34, -27);
      pen.beginPath();
      for (const [ripX, ripY] of RIP_LINE) pen.lineTo(ripX, ripY);
      pen.lineTo(side < 0 ? -9 : 77, 62);
      pen.lineTo(side < 0 ? -9 : 77, -6);
      pen.clip();
      drawPoster(i);
      pen.restore();
    }
  } else if (back > 0) {
    pen.save();
    pen.globalAlpha = Math.min(1, back * 2);
    pen.translate(x, y);
    pen.scale(1.4 - back * 0.4, 1.4 - back * 0.4);
    pen.translate(-34, -27);
    drawPoster(i);
    pen.restore();
  }
}
// 게시판에 붙은 대자보 여섯 장을 철거반이 떼어 가려고 합니다.
function drawRippers(time) {
  rect("#a9704b", 0, 0, 320, 180);
  round("#c98f63", 5, 25, 310, 150, 14);
  for (let i = 0; i < 40; i++) circle("rgb(120 70 40 / 0.18)", 12 + noise(i) * 296, 32 + noise(i + 50) * 136, 1.3);
  for (const { x, y } of SPOTS) round("rgb(90 50 30 / 0.3)", x - 32, y - 25, 68, 54, 7); // 기운 윗줄을 덮지 않게 먼저 그림
  SPOTS.forEach(({ x, y }, i) => {
    const spot = trouble.spots[i];
    const torn = spot.state === "torn";
    const pull = spot.state === "bad" ? spot.age / spotLimit() : 0;
    if (torn) drawTornPoster(i, spot.age);
    else {
      pen.save();
      pen.translate(x - 34, y - 27);
      pen.rotate(pull * 0.3 + Math.sin(time * 30) * pull * 0.06); // 곧 떼어 갈수록 크게 기울고 떨림
      drawPoster(i);
      pen.restore();
    }
    if (spot.state !== "ok") {
      const rise = torn ? 1 - spot.age / TORN.fall : Math.min(1, spot.age * 6); // 뜯고 나면 달아납니다.
      const bad = spot.state !== "decoy";
      pen.save();
      pen.beginPath();
      pen.rect(x - 48, y - 40, 96, 70);
      pen.clip();
      drawCharacter(x + 20, y + 36 + (1 - rise) * 40, bad ? VILLAIN : LOOKS[(i % 5) + 1], {
        time, angry: bad, cap: bad, arms: bad ? "up" : undefined, mouth: bad ? 0 : 2,
      });
      pen.restore();
      if (!bad) label("♥", x + 38, y + 2 - (time * 10) % 8, 11, "#ff7d92");
    }
    drawKey(i + 1, x - 38, y - 24);
  });
}

// 강풍에 꺼지는 촛불을 다시 밝힙니다.
function drawBigCandle(time, x, y, out) {
  if (!out) glow(x, y - 14, 38, 0.55);
  round("#fffaf0", x - 6, y - 5, 12, 25, 4);
  poly("#ffe9ef", [[x - 13, y + 10], [x + 13, y + 10], [x + 8, y + 26], [x - 8, y + 26]]); // 종이컵
  round("#ff9fb0", x - 15, y + 7, 30, 5, 2.5);
  round("#e9d3dc", x - 9, y + 24, 18, 4, 2);
  limb("#3a3044", 1.4, x, y - 5, x, y - 8);
  if (!out) return drawFlame(x, y - 7, 1.5, time);
  for (let k = 0; k < 3; k++) {
    const rise = (time * 1.4 + k / 3) % 1;
    circle(`rgb(225 225 240 / ${0.6 * (1 - rise)})`, x + Math.sin(time * 5 + k) * 3 + rise * 12, y - 10 - rise * 18, 2 + rise * 2);
  }
}
function drawWind(time) {
  const sky = pen.createLinearGradient(0, 0, 0, 180);
  sky.addColorStop(0, "#241f4d");
  sky.addColorStop(1, "#6d4a78");
  pen.fillStyle = sky;
  pen.fillRect(0, 0, 320, 180);
  for (let i = 0; i < 14; i++) {
    const x = (time * (120 + noise(i) * 130) + noise(i + 40) * 380) % 380 - 40;
    round("rgb(215 220 250 / 0.4)", x, 28 + noise(i + 80) * 146, 20 + noise(i + 9) * 26, 2, 1);
  }
  SPOTS.forEach(({ x, y }, i) => {
    const spot = trouble.spots[i];
    const out = spot.state === "bad";
    drawBigCandle(time + i, x, y, out);
    if (out) {
      round("#3a3044", x - 24, y + 30, 48, 5, 2.5);
      round("#ff7d92", x - 23, y + 31, Math.max(3, 46 * (1 - spot.age / spotLimit())), 3, 1.5);
    }
    drawKey(i + 1, x - 32, y - 18);
  });
}

// 휴대폰 화면으로 떨어지는 소문에서 가짜만 골라냅니다.
function drawLanes(time) {
  rect("#565386", 0, 0, 320, 180);
  LANES.forEach((x, i) => {
    round("#3a3560", x - 49, 25, 98, 153, 13);
    round("#cfe0f5", x - 45, 29, 90, 145, 10);
    round("#ffffff", x - 14, 32, 28, 3, 1.5);
    drawKey(i + 1, x - 36, 39);
  });
  round("#ff8fa0", 6, LANE_END + 1, 308, 2.4, 1.2);
  for (const card of trouble.cards) {
    const x = LANES[card.lane];
    round("rgb(60 60 110 / 0.2)", x - 42, card.y - 8, 85, 22, 9);
    round("#ffffff", x - 43, card.y - 11, 86, 22, 9);
    label(card.text, x, card.y + 4, 11.5, "#3a3044");
  }
  drawCharacter(302, 179 + Math.sin(time * 6), VILLAIN, { time, angry: true, cap: true });
}

// 양쪽 확성기에서 나온 소리가 가운데서 부딪칩니다. 이기고 있으면 상대 쪽으로 밀려갑니다.
// 우리 확성기에서 터져 나가는 큰 소리의 물결
function drawBlast(age, y) {
  pen.lineCap = "round";
  for (let i = 0; i < 5; i++) {
    const part = (age - i * 0.13) / 0.7;
    if (part <= 0 || part >= 1) continue;
    pen.globalAlpha = 1 - part;
    pen.strokeStyle = i % 2 ? "#ffffff" : "#ffd98a";
    pen.lineWidth = 9 - part * 4;
    pen.beginPath();
    pen.arc(66, y, 14 + part * 270, -0.55, 0.45);
    pen.stroke();
  }
  pen.globalAlpha = 1;
}
// 맞혔을 때 상대에게 뻗어 나가는 소리. part는 0에서 1까지, 완벽하면 더 크고 별이 튑니다. 막대를 가리지 않게 위쪽에만 그립니다.
function drawShout(part, y, perfect) {
  pen.save();
  pen.beginPath();
  pen.rect(0, 0, SCENE_WIDTH, 142);
  pen.clip();
  pen.lineCap = "round";
  pen.globalAlpha = 1 - part;
  for (let i = 0; i < (perfect ? 4 : 2); i++) {
    pen.strokeStyle = perfect ? ["#ffffff", "#ffe14d"][i % 2] : "#a6e07a";
    pen.lineWidth = perfect ? 6 : 3;
    pen.beginPath();
    pen.arc(66, y, Math.max(1, 20 + part * (perfect ? 220 : 120) - i * 16), -0.4, 0.4);
    pen.stroke();
  }
  for (let i = 0; i < 8 && perfect; i++) {
    const turn = i * Math.PI / 4;
    star(255 + Math.cos(turn) * part * 52, y + Math.sin(turn) * part * 40, 6 * (1 - part) + 1, i % 2 ? "#ffffff" : "#ffe14d");
  }
  pen.restore();
}
// 번갈아 외치는 말. 방금 빗나갔으면 위원장이 기침을 합니다.
function drawDuelTalk(time, foeLine) {
  const { result, resultAge } = trouble.timing;
  if (result === "miss" && resultAge < 0.6) bubble("콜록!", 62, 72);
  else if (Math.sin(time * 2) > 0) bubble(pick2(stageInfo().chants, time), 74, 62);
  else bubble(foeLine, 246, 62, "#54487e", "#fffaf0");
}
function drawDuel(time) {
  drawFight(time);
  if (trouble.state !== "play") return;
  drawDuelTalk(time, "시끄러워!");
  drawTiming(trouble.timing, 50, 158, 220, 12, 160, 150);
}
// 위원장과 상대가 마주 서서 소리를 겨룹니다. rise만큼 위로 올려, 아래에 누를 것을 놓을 자리를 냅니다.
function drawFight(time, rise = 0) {
  const { gauge, state } = trouble;
  drawVenue(time, crowdRatio(), { speaker: false });
  const meet = 60 + gauge * 2;
  const ground = 134 - rise;
  rect("rgb(43 38 74 / 0.4)", 0, 0, 320, 180);
  for (let i = 0; i < 9; i++) {
    const part = (time * 1.6 + i / 9) % 1;
    const ours = 62 + (meet - 62) * part;
    const theirs = 258 - (258 - meet) * part;
    pen.globalAlpha = 0.85;
    if (gauge > 2) round("#ffd98a", ours, ground - 34 - part * 14, 3.4, 10 + part * 28, 1.7);
    if (gauge < 98) round("#c39bff", theirs, ground - 34 - part * 14, 3.4, 10 + part * 28, 1.7);
    pen.globalAlpha = 1;
  }
  const flying = state === "done" && trouble.won ? FLY_SECONDS + 0.8 - trouble.timer : 0; // 이긴 뒤 지난 시간 (초)
  if (flying) drawBlast(flying, ground - 30);
  // 방금 누른 결과의 모션. 1에서 시작해 0으로 잦아듭니다.
  const { result, resultAge } = trouble.timing;
  const move = (kind) => (state === "play" && result === kind ? Math.max(0, 1 - resultAge / 0.6) : 0);
  const perfect = move("perfect");
  const hit = move("hit");
  const miss = move("miss");
  if (perfect || hit) drawShout(1 - perfect - hit, ground - 30, Boolean(perfect));
  const spark = 6 + Math.abs(Math.sin(time * 20)) * 5 + trouble.push * 8;
  if (!flying) star(meet, ground - 29, spark, "#ffffff");
  pen.save();
  pen.translate(40 + trouble.push * 6 - miss * 5, ground - Math.sin(perfect * Math.PI) * 14 - Math.sin(hit * Math.PI) * 4);
  pen.rotate(miss * Math.sin(resultAge * 28) * 0.22); // 빗나가면 휘청입니다.
  pen.scale(1.5 + perfect * 0.35, 1.5 + perfect * 0.35);
  drawCharacter(0, 0, LOOKS[0], { time, headband: true, slump: miss > 0, arms: miss ? undefined : "mega", mouth: miss ? 1.5 : 3 + perfect * 3 });
  pen.restore();
  if (miss) {
    for (let i = 0; i < 3; i++) circle(`rgb(235 235 250 / ${miss * 0.7})`, 58 + i * 8 + (1 - miss) * 14, ground - 32 - i * 3, 3 + (1 - miss) * 4);
  }
  for (let i = 2; i >= 0; i--) {
    pen.save();
    const gone = Math.max(0, flying - 0.2 - i * 0.12) / 0.75; // 앞사람부터 차례로 날아갑니다.
    pen.translate(280 + i * 16 + trouble.push * 5 + perfect * 10 + hit * 4 - gone * (70 - i * 30), ground - i * 5 - gone * 175 - Math.abs(Math.sin(miss * 9 + i)) * miss * 7);
    pen.rotate(perfect * 0.4 + hit * 0.1);
    if (gone) {
      pen.translate(0, -20);
      pen.rotate(gone * (9 + i * 2));
      pen.translate(0, 20);
    }
    pen.scale(-1.5 + Math.min(1, gone) * 0.6, 1.5 - Math.min(1, gone) * 0.6);
    const options = { time: time + i, angry: !gone && !miss && !perfect, arms: gone || perfect ? "up" : i ? undefined : "mega", mouth: gone || perfect || miss ? 3 : 2 };
    if (trouble.final) drawFoe(0, 0, options, i > 0);
    else drawCharacter(0, 0, VILLAIN, { ...options, cap: true });
    pen.restore();
  }
  // 하늘 멀리 반짝하고 사라집니다.
  for (let i = 0; i < 3; i++) {
    const twinkle = 1 - Math.abs(flying - 1.05 - i * 0.1) / 0.18;
    if (twinkle > 0) star(210 + i * 44, 44, 9 * twinkle, "#fffaf0");
  }
  round("#3a3560", 57, 17, 206, 14, 7);
  round("#a77be0", 60, 20, 200, 8, 4);
  if (gauge > 0) round("#ffc45c", 60, 20, Math.max(8, Math.min(200, gauge * 2)), 8, 4);
  if (trouble.final) drawFinalStatus();
  else if (state === "play") label(`더 크게 외쳐라! ${Math.ceil(trouble.timer)}초`, 160, 13, 11, "#fffaf0", "#3a3044");
}
function pick2(list, time) { return list[Math.floor(time / Math.PI) % list.length]; }
