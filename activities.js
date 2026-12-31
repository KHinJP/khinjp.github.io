// 단상 앞에서 하는 일을 관리합니다. 연설과 함성, 임원이 맡는 활동, 영입과 위원장의 능력.
// 활동의 종류와 숫자는 data.js의 ACTIVITIES와 SETTINGS에 있습니다.

function price(base) { return Math.round(base * stageInfo().price); }
function teamStat(stat) { return run.members.reduce((sum, member) => sum + member[stat], 0); }
function moraleRate() {
  return SETTINGS.moraleMinRate + (SETTINGS.moraleMaxRate - SETTINGS.moraleMinRate) * (run.morale / 100);
}
function changeMorale(amount) {
  const rate = amount < 0 ? 1 - skillValue("mental") / 100 : 1;
  run.morale = Math.max(0, Math.min(100, run.morale + amount * rate));
}
// 능력에 따른 효과의 배율. 스테이지의 보통 능력(par)이면 1입니다.
function statPower(value) { return (value / stageInfo().par) ** SETTINGS.statCurve; }
function jobPower(member, stat) {
  return statPower(member[stat]) * moraleRate() * (1 + skillValue(stat) / 100);
}

// 모두의 결속이 평균적으로 높으면 사기가 천천히, 낮으면 빨리 깎입니다.
function moraleSpeed() {
  const [slow, fast] = SETTINGS.moraleUnity;
  return Math.max(slow, Math.min(fast, 1 / statPower(teamStat("unity") / run.members.length)));
}

// ===== 연설: 아무것도 하지 않아도 위원장이 단상에서 외치며 사람을 모읍니다 =====
function findJob(id) { return run.jobs.find((job) => job.id === id); }
function peoplePerMinute() {
  const leader = run.members[0];
  const average = STATS.reduce((sum, stat) => sum + leader[stat], 0) / STATS.length;
  const power = statPower(average) * moraleRate() * (1 + skillValue("charisma") / 100);
  const posters = 1 + run.posters.reduce((sum, value) => sum + value, 0) * SETTINGS.posterBonus;
  const live = 1 + (findJob("live")?.power || 0) * SETTINGS.liveBonus;
  return peopleFor(SETTINGS.speechPeople / SETTINGS.stageMinutes * power * posters * live);
}
// 정족수에 대한 비율을 인원으로 바꿉니다. 난이도가 어려울수록 적게 모입니다.
function peopleFor(ratio) { return stageInfo().quorum * ratio * DIFFICULTIES[run.difficulty].people; }

function addPeople(people) {
  run.people += people;
  arrive(people / stageInfo().quorum);
}
// 한꺼번에 모일 때는 숫자를 크게 띄웁니다.
function rushPeople(people) {
  addPeople(people);
  cheer = 1;
  popups.push({ x: 160, y: 151, text: `+${toPeople(people)}명!`, color: "#ffd98a", size: 18, age: -0.5 });
}

// ===== 함성: 화면을 두드려 게이지를 채웁니다 =====
let voice = 0; // 함성 게이지 (0~1)
let taps = []; // 최근 1초 동안 인정한 터치 시각

// (x, y)는 그림에서 두드린 곳입니다.
function tapStage(x, y) {
  if (!run || paused || dialog.open || rally) return;
  const now = performance.now();
  taps = taps.filter((time) => now - time < 1000);
  if (taps.length >= SETTINGS.tapsPerSecond) return;
  taps.push(now);
  pulse = 1;
  playSound(findJob("fund") ? "coin" : "tap");
  if (findJob("fund")) {
    const amount = fundsPerTap();
    run.funds += amount;
    popups.push({ x, y, text: `+${Math.round(amount * 10000).toLocaleString("ko-KR")}원`, color: "#b5ea8c", age: 0.5 });
  }
  if (run.voiceRest <= 0) {
    voice += 1 / SETTINGS.shoutTaps;
    if (voice > 0.999) shoutLoud();
  }
  renderGame();
}

function shoutLoud() {
  const leader = run.members[0];
  voice = 0;
  run.voiceRest = SETTINGS.shoutRest;
  run.shouts += 1;
  buzz(60);
  earn("shout");
  if (run.shouts % SETTINGS.shoutsPerGrowth === 0) leader.promo += 1;
  const people = peopleFor(SETTINGS.shoutPeople * jobPower(leader, "promo"));
  chant = { text: pick(stageInfo().chants), age: 0 };
  playSound("cheer");
  rushPeople(people);
  setMessage(`함성이 울려 퍼졌습니다! ${stageInfo().crowd} ${toPeople(people)}명이 달려옵니다.`);
}

// 나누기 활동은 스테이지마다 나눠 주는 것이 달라 이름도 달라집니다.
function jobName(id) { return id === "candle" && run ? `${stageInfo().gift} 나누기` : ACTIVITIES[id].name; }

// ===== 활동: 쉬고 있는 임원이 하나씩 맡습니다 =====
function freeMembers() {
  return run.members.filter((_, index) => index > 0 && !run.jobs.some((job) => job.member === index));
}
// 지금 할 수 없으면 까닭을, 할 수 있으면 빈 글자를 돌려줍니다.
function jobBlocked(id) {
  const job = findJob(id);
  if (job) return `진행 중 ${Math.floor((1 - job.left / job.total) * 100)}%`;
  if (id === "poster" && run.posters.length >= SETTINGS.maxPosters) return "게시판이 꽉 참";
  if (run.minute < ACTIVITIES[id].opens) return `${clockText(ACTIVITIES[id].opens)}부터 가능`;
  if (run.rests[id] > 0) return `${Math.ceil(run.rests[id])}분 뒤 가능`;
  if (run.funds < price(ACTIVITIES[id].cost)) return `${price(ACTIVITIES[id].cost)}만원 필요`;
  if (!freeMembers().length) return "쉬는 임원 없음";
  return "";
}

// 지금 id를 시작하면 이루어지는 짝. 없으면 undefined입니다.
function readyPair(id) {
  return PAIRS.find(({ jobs, name }) => {
    if (!jobs.includes(id) || name === run.lastPair) return false;
    const partner = findJob(jobs.find((other) => other !== id));
    return partner && !partner.paired;
  });
}
function pairUp(pair) {
  run.lastPair = pair.name;
  if (!run.pairs.includes(pair.name)) run.pairs.push(pair.name);
  if (run.pairs.length === PAIRS.length) earn("pairs");
  for (const id of pair.jobs) {
    const job = findJob(id);
    job.paired = true;
    job.power *= PAIR_BONUS;
  }
  cheer = 1;
  chant = { text: `${pair.name}!`, age: 0 };
  playSound("pair");
  const names = pair.jobs.map(jobName);
  setMessage(`${pair.name}! ${josa(names[0], "과", "와")} ${names[1]} 효과가 ${PAIR_BONUS}배로 커졌습니다.`);
}

function startJob(id) {
  const pair = readyPair(id);
  const { minutes, cost, stat } = ACTIVITIES[id];
  const member = freeMembers().reduce((a, b) => (b[stat] > a[stat] ? b : a));
  const total = minutes / (1 + skillValue("speed") / 100);
  run.funds -= price(cost);
  run.jobs.push({ id, member: run.members.indexOf(member), left: total, total, power: jobPower(member, stat) });
  setMessage(`${josa(member.name, "이", "가")} ${josa(jobName(id), "을", "를")} 맡았습니다!${id === "fund" ? " 터치하면 더 모입니다!" : ""}`);
  if (pair) pairUp(pair);
  renderGame();
}

// 모금은 모인 인원에 비례하는 기본 모금액과, 위원장의 능력에 비례하는 터치 추가 모금액을 더한 것입니다.
function fundsRate() { return findJob("fund").power * stageInfo().price * (1 + skillValue("funds") / 100); }
function fundsPerMinute() {
  const [low, high] = SETTINGS.fundsPeople;
  const people = Math.max(low, Math.min(high, run.people / stageInfo().quorum));
  return SETTINGS.fundsPerMinute * people * fundsRate();
}
function fundsPerTap() {
  const leader = run.members[0];
  const [low, high] = SETTINGS.fundsTapRange;
  const amount = SETTINGS.fundsPerTap * (leader.promo + leader.logic + leader.unity) / (stageInfo().par * 3) * fundsRate();
  return Math.floor(amount * (low + Math.random() * (high - low)) * 100) / 100;
}

function workJobs(minutes) {
  changeMorale(-(SETTINGS.moralePerMinute + SETTINGS.moralePerJob * run.jobs.length) * moraleSpeed() * minutes);
  if (findJob("fund")) run.funds += fundsPerMinute() * minutes;
  for (const job of run.jobs) job.left -= minutes;
  const done = run.jobs.filter((job) => job.left <= 0);
  run.jobs = run.jobs.filter((job) => job.left > 0);
  done.forEach(finishJob);
}

function finishJob({ id, power }) {
  let text = "";
  if (id === "poster") {
    run.posters.push(power);
    text = "이제 사람이 더 빨리 모입니다.";
  } else if (id === "debate") {
    const people = peopleFor(SETTINGS.debatePeople * power);
    rushPeople(people);
    text = `감동한 ${stageInfo().crowd} ${toPeople(people)}명이 모였습니다.`;
  } else if (id === "candle") {
    const people = peopleFor(Math.min(1, run.people / stageInfo().quorum) * SETTINGS.candlePeople * power);
    rushPeople(people);
    run.sticks += 1;
    afterglow = 1.6;
    text = `${josa(stageInfo().gift, "을", "를")} 보고 친구 ${toPeople(people)}명이 따라왔습니다.`;
  } else if (id === "fund") {
    text = "잠시 쉬었다가 다시 돌릴 수 있습니다.";
  } else if (id === "show") {
    changeMorale(SETTINGS.showMorale * power);
    cheer = 1;
    text = "모두 다시 힘이 솟습니다!";
  }
  run.rests[id] = ACTIVITIES[id].rest;
  run.done += 1;
  playSound("done");
  setMessage(`${jobName(id)} 완료! ${text}`);
}

// ===== 임원 영입과 위원장의 능력 =====
// 임원의 능력은 영입한 뒤 바뀌지 않고, 위원장의 능력만 올릴 수 있습니다.
function statText(member) {
  return STATS.map((stat) => `${STAT_NAMES[stat]} ${member[stat]}`).join(", ");
}

function makeRecruit() {
  const recruit = { name: "", promo: 4, logic: 4, unity: 4 };
  const used = run.members.concat(run.candidates).map((member) => member.name);
  recruit.name = pick(RECRUIT_TITLES.filter((title) => !used.includes(title)));
  // 함께 있는 사람끼리 모습이 겹치지 않게 합니다.
  recruit.look = pick([1, 2, 3, 4, 5, 6].filter((look) => !run.members.some((member) => member.look === look)));
  const strong = pick(STATS);
  const [low, high] = stageInfo().recruit;
  const total = randomInt(low, high);
  for (let i = STATS.length * 4; i < total; i++) recruit[Math.random() < 0.5 ? strong : pick(STATS)] += 1;
  const [cheap, dear] = stageInfo().recruitCost;
  recruit.cost = Math.round(cheap + (dear - cheap) * (total - low) / (high - low));
  return recruit;
}
function refreshCandidates() {
  run.candidates = [];
  for (let i = 0; i < 3; i++) run.candidates.push(makeRecruit());
}

function openRecruit() {
  openDialog({
    title: "임원 영입",
    text: `임원이 늘면 여러 활동을 한꺼번에 할 수 있습니다.\n${STATS.map((stat) => `${STAT_NAMES[stat]}: ${STAT_USES[stat]}`).join("\n")}\n자금 ${Math.floor(run.funds)}만원`,
    stacked: true,
    buttons: [
      ...run.candidates.map((recruit) => ({
        label: `${recruit.name} (${recruit.cost}만원)`,
        detail: statText(recruit),
        disabled: run.funds < recruit.cost,
        run() {
          run.funds -= recruit.cost;
          run.members.push(recruit);
          if (run.members.length === SETTINGS.maxMembers) earn("team");
          refreshCandidates();
          setMessage(`${josa(recruit.name, "이", "가")} 합류했습니다!`);
          renderGame();
        },
      })),
      { label: "닫기" },
    ],
    cancel() {},
  });
}

function trainCost() { return price(SETTINGS.trainCost + SETTINGS.trainCostStep * run.members[0].trained); }
function trainGain() { return SETTINGS.trainGain * run.stage; }
function openTraining() {
  const leader = run.members[0];
  openDialog({
    title: "비대위원장 능력 올리기",
    text: `무엇을 올려도 연설로 모이는 사람과\n터치 추가 모금액이 늘어납니다.\n가격 ${trainCost()}만원, 자금 ${Math.floor(run.funds)}만원`,
    stacked: true,
    buttons: [
      ...STATS.map((stat) => ({
        label: TRAININGS[stat],
        detail: `${STAT_NAMES[stat]} ${leader[stat]} → ${leader[stat] + trainGain()}${LEADER_USES[stat]}`,
        run() {
          run.funds -= trainCost();
          leader.trained += 1;
          leader[stat] += trainGain();
          popMember(0, `${STAT_NAMES[stat]} +${trainGain()}`, STAT_COLORS[stat]);
          setMessage(`위원장이 ${josa(TRAININGS[stat], "을", "를")} 마쳤습니다!`);
          renderGame();
        },
      })),
      { label: "닫기" },
    ],
    cancel() {},
  });
}
