// 최고 기록, 화면 전환, 시간의 흐름, 입력을 관리합니다.
// 숫자와 문구는 data.js, 활동과 임원은 activities.js, 방해는 troubles.js, 그림은 art.js에 있습니다.

// ===== 최고 기록 =====
// 진행 중인 게임은 저장하지 않습니다. 새로고침하면 처음부터 시작합니다.
const BEST_KEY = "studentAssembly.best";

function readStorage(key) {
  try {
    return JSON.parse(localStorage.getItem(key));
  } catch {
    return null; // 저장이 막혔거나 내용이 깨졌으면 기록이 없는 것으로 봅니다.
  }
}
function writeStorage(key, value) {
  try {
    if (value === null) localStorage.removeItem(key);
    else localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // 저장이 막힌 브라우저에서는 탭을 닫을 때까지만 유지됩니다.
  }
}
// 예전 버전이 남긴 저장을 치웁니다.
for (const key of ["save", "skills"]) writeStorage(`studentAssembly.${key}`, null);

let run = null; // 진행 중인 게임

// ===== 공용 도구 =====
function randomInt(min, max) { return min + Math.floor(Math.random() * (max - min + 1)); }
function pick(list) { return list[randomInt(0, list.length - 1)]; }
function stageInfo() { return STAGES[run.stage - 1]; }
function skillValue(id) { return run.skills[id] * SKILLS[id].value; }
function toPeople(value) { return Math.floor(value).toLocaleString("ko-KR"); }
function setText(id, value) { document.getElementById(id).textContent = value; }
function setMessage(text) { setText("message", text); }
function clockText(time = run.minute) {
  const minute = Math.floor(time) + SETTINGS.startHour * 60;
  const two = (value) => String(value).padStart(2, "0");
  return `${two(Math.floor(minute / 60) % 24)}:${two(minute % 60)}`;
}
// 받침에 맞는 조사를 붙입니다. 예: josa("대자보", "을", "를") → 대자보를
function josa(word, withFinal, withoutFinal) {
  const last = word.at(-1);
  const hasFinal = /[a-z\d]/i.test(last)
    ? "013678lmnr".includes(last.toLowerCase())
    : (last.charCodeAt(0) - 0xac00) % 28 > 0;
  return word + (hasFinal ? withFinal : withoutFinal);
}

// ===== 공용 창 =====
const dialog = document.getElementById("dialog");
let dialogSpec = null;

// wait: 창이 뜬 뒤 이 시간(밀리초)이 지나야 고를 수 있습니다.
// list: 글이 긴 목록이면 왼쪽으로 맞추고, 방향키로 글을 넘깁니다.
// buttons: { label, detail, disabled, keep, run }. cancel이 없으면 반드시 하나를 골라야 합니다.
function openDialog(spec) {
  dialogSpec = spec;
  const readyAt = performance.now() + (spec.wait || 0);
  dialog.classList.toggle("list", Boolean(spec.list));
  setText("dialog-title", spec.title);
  setText("dialog-text", spec.text);
  const box = document.getElementById("dialog-buttons");
  box.classList.toggle("stacked", Boolean(spec.stacked));
  box.replaceChildren(...spec.buttons.map((item) => {
    const button = makeButton(item.label, item.detail);
    button.disabled = Boolean(item.disabled);
    // keep이면 창을 닫지 않고 그 버튼에 결과를 보여 줍니다.
    button.addEventListener("click", () => {
      if (performance.now() < readyAt) return;
      if (item.keep) item.run(button);
      else closeDialog(item.run);
    });
    return button;
  }));
  if (!dialog.open) dialog.showModal();
  dialog.scrollTop = 0;
  box.querySelector("button:not(:disabled)").focus();
}

function closeDialog(next) {
  dialogSpec = null;
  dialog.close();
  if (next) next();
  if (currentScreen === "game" && !dialog.open) focusDefault();
}

// 뒤로 가기 등으로 브라우저가 창을 직접 닫은 경우
dialog.addEventListener("close", () => {
  if (!dialogSpec || dialog.open) return;
  if (dialogSpec.cancel) closeDialog(dialogSpec.cancel);
  else dialog.showModal();
});

function makeButton(label, detail) {
  const button = document.createElement("button");
  button.type = "button";
  button.textContent = label;
  if (detail) {
    const small = document.createElement("small");
    small.textContent = detail;
    button.append(small);
  }
  return button;
}

// ===== 화면 전환 =====
const screens = {
  title: document.getElementById("screen-title"),
  setup: document.getElementById("screen-setup"),
  stats: document.getElementById("screen-stats"),
  partner: document.getElementById("screen-partner"),
  game: document.getElementById("screen-game"),
  quit: document.getElementById("screen-quit"),
};
let currentScreen = "title";
const about = document.getElementById("about");
for (const item of about.querySelectorAll("[data-look], [data-foe]")) item.prepend(drawPortrait(Number(item.dataset.look), Number(item.dataset.foe)));

function showScreen(name) {
  currentScreen = name;
  for (const [key, element] of Object.entries(screens)) element.hidden = key !== name;
  about.hidden = name !== "title" || Boolean(store);
  if (name === "title") {
    const best = readStorage(BEST_KEY);
    setText("best", best?.grade ? `최고 기록: ${best.difficulty ? `${best.difficulty} ` : ""}${best.grade}등급, 모인 사람 ${toPeople(best.people)}명` : "");
  }
  window.scrollTo(0, 0);
  focusDefault();
}

// 키보드로 바로 조작할 수 있게 버튼 하나를 골라 둡니다.
function focusDefault() {
  let button = null;
  if (currentScreen === "setup") button = difficultyBox.querySelector('[aria-pressed="true"]');
  if (currentScreen === "game") {
    if (trouble) return;
    button = padShown() ? padButton : commandBox.querySelector("button:not(:disabled)") || pauseButton;
  }
  (button || screens[currentScreen].querySelector("button:not(:disabled)")).focus();
}

function leaveGame() {
  run = null;
  story = null;
  trouble = null;
  incident = null;
  rally = null;
  showScreen("title");
}

const actions = {
  new: openSetup,
  help() {
    openDialog({
      title: "게임 방법",
      text: "위원장이 단상에서 외치면 사람들이 모여듭니다.\n"
        + "화면을 두드리면(스페이스) 함성 게이지가 차고, 가득 차면 한꺼번에 모입니다!\n"
        + "임원을 보내 대자보, 모금, 생중계를 동시에 해 보세요.\n"
        + "모금은 모인 사람이 많을수록, 터치 추가 모금은 위원장의 능력이 높을수록 늘어납니다.\n"
        + "모은 돈으로 임원을 늘리고, 방해꾼을 막으며 0시까지 정족수를 채우면 됩니다!\n\n"
        + `짝이 되는 활동을 동시에 하면 효과가 ${PAIR_BONUS}배! (같은 짝을 연달아 하면 그대로)\n`
        + PAIRS.map(({ name, jobs }) => `${name}: ${jobs.map((id) => jobName(id)).join(" + ")}`).join("\n"),
      buttons: [{ label: "알겠어요" }],
      cancel() {},
    });
  },
  stats() { if (setupPoints() === 0) openLeaderStats(); },
  spread: () => spreadStats(),
  grown() { if (statPoints() === 0) statPlan.next(); },
  back() { if (currentScreen === "partner") openLeaderStats(); else showScreen("setup"); },
  quit() {
    if (store) return store.quit();
    // 직접 연 탭은 브라우저가 닫기를 막으므로 종료 화면도 함께 보여 줍니다.
    showScreen("quit");
    window.close();
  },
  title() {
    if (!run) return leaveGame();
    openDialog({
      title: "나갈까요?",
      text: run.practice ? "연습을 끝내고 시작 화면으로 돌아갑니다." : "진행 중인 게임은 저장되지 않고 사라집니다.",
      buttons: [{ label: "계속하기" }, { label: "나가기", run: leaveGame }],
      cancel() {},
    });
  },
  settings: () => openSettings(),
  achievements: () => openAchievements(),
  practice: () => openPractice(),
  skipGuide() {
    endGuide();
    renderGame();
    focusDefault();
  },
  pause() {
    paused = !paused;
    renderGame();
  },
  speed() {
    speed = speed === 4 ? 1 : speed * 2;
    renderGame();
  },
};
document.addEventListener("click", (event) => {
  const button = event.target.closest("button[data-action]");
  if (button) actions[button.dataset.action]();
});

// ===== 시작 전에 난이도와 스킬 고르기 =====
let setupLevels = {};
let difficulty = Object.keys(DIFFICULTIES).find((id) => DIFFICULTIES[id].default);
const difficultyBox = document.getElementById("difficulty");
for (const [id, { name, points }] of Object.entries(DIFFICULTIES)) {
  const button = makeButton(name, `스킬 ${points}점`);
  button.dataset.difficulty = id;
  button.addEventListener("click", () => {
    difficulty = id;
    if (setupPoints() < 0) resetSkills(); // 찍은 스킬이 새 난이도의 포인트보다 많으면 처음부터 찍습니다.
    renderSetup();
  });
  difficultyBox.append(button);
}
function resetSkills() { setupLevels = Object.fromEntries(Object.keys(SKILLS).map((id) => [id, 0])); }
function openSetup() {
  resetSkills();
  setupStats = null;
  renderSetup();
  showScreen("setup");
}
function setupPoints() {
  return DIFFICULTIES[difficulty].points - Object.values(setupLevels).reduce((sum, level) => sum + level, 0);
}
function renderSetup() {
  const points = setupPoints();
  setText("skill-points", points);
  document.querySelector('[data-action="stats"]').disabled = points > 0;
  setText("difficulty-text", DIFFICULTIES[difficulty].text);
  for (const button of difficultyBox.children) {
    button.setAttribute("aria-pressed", String(button.dataset.difficulty === difficulty));
  }
  document.getElementById("skill-list").replaceChildren(...Object.entries(SKILLS).map(([id, skill]) => {
    const level = setupLevels[id];
    const item = document.createElement("li");
    const info = document.createElement("div");
    const name = document.createElement("strong");
    const stars = document.createElement("span");
    const text = document.createElement("small");
    name.textContent = skill.name;
    stars.className = "level";
    stars.textContent = "★".repeat(level) + "☆".repeat(SKILL_MAX - level);
    stars.setAttribute("aria-label", `${level}레벨`);
    text.textContent = skill.text.replaceAll("{value}", skill.value * Math.max(1, level));
    info.append(name, stars, text);
    const change = (sign, amount, disabled) => {
      const button = makeButton(sign);
      button.dataset.skill = id + sign;
      button.setAttribute("aria-label", `${skill.name} ${amount > 0 ? "올리기" : "내리기"}`);
      button.disabled = disabled;
      button.addEventListener("click", () => {
        setupLevels[id] += amount;
        renderSetup();
        const again = document.querySelector(`[data-skill="${id}${sign}"]`);
        // 더 누를 수 없으면 다음에 올릴 스킬로, 포인트를 다 썼으면 다음 화면 버튼으로 옮깁니다.
        const next = document.querySelector('[data-skill$="+"]:not(:disabled)') || document.querySelector('[data-action="stats"]');
        (again.disabled ? next : again).focus();
      });
      return button;
    };
    item.append(info, change("-", -1, level === 0), change("+", 1, level === SKILL_MAX || points === 0));
    return item;
  }));
}

// ===== 위원장의 능력 나누기 =====
// 처음 시작할 때와 스테이지를 성공했을 때 씁니다. base: 지금 능력, added: 이번에 나눈 점수, next: 다 나눈 뒤에 할 일
let setupStats = null; // 처음에 나눈 점수. 돌아왔다가 다시 와도 남습니다.
let statPlan = null;
const statCanvas = document.getElementById("stats-scene");

function openLeaderStats() {
  const points = DIFFICULTIES[difficulty].stats;
  // 난이도를 바꿔 점수가 모자라면 처음부터 나눕니다.
  if (!setupStats || sumStats(setupStats) > points) setupStats = { promo: 0, logic: 0, unity: 0 };
  openStats({
    title: "위원장의 능력",
    text: "무엇을 올려도 연설로 모이는 사람과 터치 모금액이 늘어납니다.",
    button: "임원 고르기",
    points,
    base: Object.fromEntries(STATS.map((stat) => [stat, SETTINGS.leaderStat])),
    added: setupStats,
    next: () => showScreen("partner"),
  });
}
// 스테이지를 성공하면 위원장이 성장합니다.
function openGrowth() {
  const leader = run.members[0];
  openStats({
    title: "위원장이 성장했습니다!",
    text: `${josa(stageInfo().name, "을", "를")} 치르며 한 뼘 더 자랐습니다. 어떤 능력을 키울까요?`,
    button: "다음 스테이지로",
    growth: true,
    points: SETTINGS.growthPoints,
    base: Object.fromEntries(STATS.map((stat) => [stat, leader[stat]])),
    added: { promo: 0, logic: 0, unity: 0 },
    next() {
      for (const stat of STATS) leader[stat] += statPlan.added[stat];
      startStage();
    },
  });
  playSound("fanfare");
}
function sumStats(stats) { return STATS.reduce((sum, stat) => sum + stats[stat], 0); }
function statPoints() { return statPlan.points - sumStats(statPlan.added); }
function openStats(plan) {
  statPlan = plan;
  document.getElementById("stats-back").hidden = Boolean(plan.growth);
  renderStats();
  showScreen("stats");
}
function spreadStats() {
  for (let i = 0; statPoints() > 0; i++) statPlan.added[STATS[i % STATS.length]] += 1;
  renderStats();
  document.getElementById("stats-done").focus();
}
function renderStats() {
  const { title, text, button, base, added } = statPlan;
  const points = statPoints();
  if (reducedMotion.matches) drawStatScene(1); // 움직임을 줄인 화면에서는 바뀔 때만 다시 그립니다.
  setText("stats-title", title);
  setText("stats-text", text);
  setText("stats-done", button);
  setText("stat-points", points);
  document.getElementById("stats-done").disabled = points > 0;
  document.getElementById("stats-spread").disabled = points === 0;
  document.getElementById("stat-list").replaceChildren(...STATS.map((stat) => {
    const item = document.createElement("li");
    const info = document.createElement("div");
    const name = document.createElement("strong");
    const value = document.createElement("span");
    const use = document.createElement("small");
    name.textContent = STAT_NAMES[stat];
    value.className = "level";
    value.textContent = base[stat] + added[stat] + (added[stat] ? ` (+${added[stat]})` : "");
    use.textContent = LEADER_GUIDE[stat];
    info.append(name, value, use);
    const change = (sign, amount, disabled) => {
      const control = makeButton(sign);
      control.dataset.stat = stat + sign;
      control.setAttribute("aria-label", `${STAT_NAMES[stat]} ${amount > 0 ? "올리기" : "내리기"}`);
      control.disabled = disabled;
      control.addEventListener("click", () => {
        added[stat] += amount;
        playSound("good");
        renderStats();
        const again = document.querySelector(`[data-stat="${stat}${sign}"]`);
        (again.disabled ? document.querySelector('[data-stat$="+"]:not(:disabled)') || document.getElementById("stats-done") : again).focus();
      });
      return control;
    };
    item.append(info, change("-", -1, added[stat] === 0), change("+", 1, points === 0));
    return item;
  }));
}

// ===== 처음에 함께할 임원 고르기 =====
for (const starter of STARTERS) {
  const button = makeButton("");
  const name = document.createElement("strong");
  const stats = document.createElement("span");
  const text = document.createElement("small");
  name.textContent = starter.name;
  stats.textContent = statText(starter);
  text.textContent = starter.text;
  button.append(drawPortrait(starter.look), name, stats, text);
  button.addEventListener("click", () => startNewGame(starter));
  document.getElementById("partner-list").append(button);
}

// ===== 게임 진행 =====
const commandBox = document.getElementById("commands");
const pauseButton = document.getElementById("pause");
const pad = document.getElementById("pad");
const padButton = document.getElementById("strike");
let paused = false;
let speed = 1;
let tickTimer = 0;
let popups = []; // 그림 위로 떠오르는 글자
let rally = null; // 0시 장면 { state: arrive → count, age }

function startNewGame(starter) {
  if (setupPoints() > 0) return;
  run = createRun(starter, setupLevels, setupStats);
  guideLeft = readStorage(GUIDE_KEY) ? [] : Object.keys(GUIDE);
  startStage();
}
function createRun({ text, ...starter }, skills, stats) {
  const created = {
    difficulty,
    skills: { ...skills },
    stage: 0,
    people: 0,  // 모인 사람. 다음 스테이지로 이어집니다.
    funds: 0,
    members: [
      { name: "비대위원장", trained: 0, look: 0, ...Object.fromEntries(STATS.map((stat) => [stat, SETTINGS.leaderStat + (stats?.[stat] || 0)])) },
      { ...starter },
    ],
    done: 0,    // 마친 활동
    shouts: 0,  // 함성을 지른 횟수
    rates: [],  // 스테이지마다 모인 인원 ÷ 정족수
    solved: 0,  // 막아 낸 방해
    pairs: [],  // 이룬 짝의 이름
    lucky: 0,   // 만난 좋은 사건
    failed: false, // 한 번이라도 실패했는지
  };
  created.funds = SETTINGS.startFunds + skills.funds * SKILLS.funds.value;
  return created;
}

function startStage() {
  run.stage += 1;
  resetStage();
  run.funds += stageInfo().bonus;
  refreshCandidates();
  scheduleTrouble();
  run.checkpoint = null;
  run.checkpoint = JSON.stringify(run); // 실패하면 여기부터 다시 도전합니다.
  openGame();
  playStory("opening", openIntro);
}
function resetStage() {
  Object.assign(run, {
    minute: 0, morale: 100, jobs: [], voiceRest: 0, rests: {}, lastPair: "",
    beaten: false, // 0시의 결전에서 졌는지
    sticks: 0, // 야광봉을 나눈 횟수
    posters: [], // 붙인 대자보마다의 효과
    seen: [], candidates: [],
  });
}

function retryStage() {
  const { checkpoint } = run;
  run = { ...JSON.parse(checkpoint), checkpoint, failed: true };
  refreshCandidates();
  openGame();
  openIntro(); // 다시 도전할 때는 오프닝을 건너뜁니다.
}

// ===== 0시의 결전 연습 =====
// 스킬 없이 결전만 해 봅니다. 최고 기록과 업적에는 넣지 않습니다.
function openPractice() {
  const levels = Object.keys(DIFFICULTIES);
  openDialog({
    title: "결전 연습",
    text: "스테이지 끝에 벌이는 결전을 미리 해 보세요.\n스킬 없이 하며, 기록에는 남지 않습니다.",
    stacked: true,
    buttons: [
      ...STAGES.map(({ final, foe }, i) => ({ label: `${i + 1}. ${final.title}`, detail: `상대: ${foe}`, run: () => startPractice(i + 1) })),
      {
        label: `난이도 ${DIFFICULTIES[difficulty].name}`, keep: true,
        run(button) {
          difficulty = levels[(levels.indexOf(difficulty) + 1) % levels.length];
          button.textContent = `난이도 ${DIFFICULTIES[difficulty].name}`;
        },
      },
      { label: "시작 화면으로", run: leaveGame },
    ],
    cancel: leaveGame,
  });
}
function startPractice(stage) {
  run = createRun(STARTERS[0], Object.fromEntries(Object.keys(SKILLS).map((id) => [id, 0])));
  Object.assign(run, { practice: true, stage, people: STAGES[stage - 1].quorum });
  resetStage();
  run.minute = SETTINGS.stageMinutes;
  guideLeft = [];
  openGame();
  beginTrouble("loud", true);
}
function endPractice() {
  openDialog({
    title: run.beaten ? "아쉬운 패배..." : "연습 승리!",
    text: run.beaten ? "조금만 더 하면 이길 수 있습니다!" : "실전에서도 이대로만 하세요!",
    stacked: true,
    buttons: [
      { label: "한 번 더", run: () => startPractice(run.stage) },
      { label: "다른 결전 고르기", keep: true, run: openPractice },
      { label: "시작 화면으로", run: leaveGame },
    ],
    cancel: leaveGame,
  });
}

function openGame() {
  paused = false;
  tickTimer = 0;
  popups = [];
  voice = 0;
  trouble = null;
  incident = null;
  rally = null;
  resetPlaza();
  showScreen("game");
  renderGame();
}

function openIntro() {
  setMessage("화면을 두드려 크게 외치고, 임원에게 활동을 맡겨 보세요!");
  const info = stageInfo();
  openDialog({
    title: `${run.stage}스테이지: ${info.goal}`,
    text: `${info.intro}${info.bonus ? `\n후원금 ${info.bonus}만원을 받았습니다.\n지난 총회의 ${toPeople(run.people)}명도 함께 왔습니다!` : ""}`,
    buttons: [{ label: "시작하기" }],
  });
}

function passTick() {
  const minutes = SETTINGS.tickMinutes;
  run.minute += minutes;
  run.voiceRest = Math.max(0, run.voiceRest - minutes);
  for (const id in run.rests) run.rests[id] = Math.max(0, run.rests[id] - minutes);
  addPeople(peoplePerMinute() * minutes);
  workJobs(minutes);
  for (const [id, { opens }] of Object.entries(ACTIVITIES)) {
    if (opens > run.minute - minutes && opens <= run.minute) {
      setMessage(`이제 ${jobName(id)} 활동을 할 수 있습니다!`);
      playSound("good");
    }
  }
  if (run.minute >= SETTINGS.stageMinutes) return startRally();
  passTrouble(minutes);
  renderGame();
}

// ===== 0시: 결전을 벌이고 모인 사람을 셉니다 =====
function startRally() {
  run.jobs = [];
  rally = { state: "arrive", age: 0 };
  window.scrollTo(0, 0);
  setMessage(`0시입니다! ${josa(stageInfo().name, "을", "를")} 시작합니다.`);
  renderGame();
  padButton.focus();
}
function startCount() {
  rally = { state: "count", age: 0 };
  setMessage("모인 사람을 세고 있습니다...");
  renderGame();
}
function updateRally(dt) {
  if (rally.state === "arrive" && rally.age < FOE_ENTER && rally.age + dt >= FOE_ENTER) playSound("villain");
  rally.age += dt;
  if (rally.state === "arrive" && rally.age > 4) beginTrouble("loud", true);
  if (rally.state === "count" && rally.age > 3.6) finishStage();
}

function stageResult() {
  const info = stageInfo();
  return `모인 인원 ${toPeople(run.people)}명 / 정족수 ${toPeople(info.quorum)}명`;
}
function finishStage() {
  if (run.beaten || run.people < stageInfo().quorum) {
    playStory("fail", showFail);
  } else {
    if (run.stage < STAGES.length) earn(`stage${run.stage}`);
    if (run.people >= stageInfo().quorum * 2) earn("double");
    playStory("clear", showClear);
  }
}

function showFail() {
  openDialog({
    title: run.beaten ? "결전 패배..." : "정족수 미달...",
    text: `${stageResult()}\n${run.beaten ? `${stageInfo().foe}과의 결전에서 밀려` : "아쉽지만"} ${josa(stageInfo().name, "이", "가")} 무산되었습니다.`,
    stacked: true,
    buttons: [
      { label: `${run.stage}스테이지 다시 도전하기`, keep: true, run: () => showAd(() => closeDialog(retryStage)) },
      { label: "시작 화면으로", run: leaveGame },
    ],
  });
}

function showClear() {
  const info = stageInfo();
  const last = run.stage === STAGES.length;
  openDialog({
    title: `${info.goal} 성공!`,
    text: `${info.win}\n${stageResult()}`,
    buttons: [{
      label: last ? "결과 보기" : "계속하기",
      keep: true,
      run() {
        run.rates.push(run.people / info.quorum);
        if (last) closeDialog(run.people >= info.secretPeople ? showSecret : showEnding);
        else showAd(() => closeDialog(openGrowth));
      },
    }],
  });
}

// 숨겨진 이야기: 위원장이 새 지도자로 취임합니다.
function showSecret() {
  earn("secret");
  playStory("secret", showEnding);
}
function showEnding() {
  const rate = run.rates.reduce((sum, value) => sum + value, 0) / run.rates.length / DIFFICULTIES[run.difficulty].people;
  const level = DIFFICULTIES[run.difficulty].name;
  const grade = GRADES.find((item) => rate >= item.rate);
  const best = readStorage(BEST_KEY);
  const record = !(best?.rate >= rate);
  if (record) writeStorage(BEST_KEY, { grade: grade.name, rate, people: run.people, difficulty: level });
  const text = `${grade.text}\n\n난이도 ${level}\n모인 사람 ${toPeople(run.people)}명\n마친 활동 ${run.done}번, 함성 ${run.shouts}번\n`
    + `막아 낸 방해 ${run.solved}번${record ? "\n최고 기록입니다!" : ""}`;
  openDialog({
    title: `최종 등급 ${grade.name}`,
    text,
    buttons: [
      { label: "결과 공유하기", keep: true, run: (button) => shareResult(button, level, grade.name, run.people) },
      { label: "시작 화면으로", run: leaveGame },
    ],
    cancel: leaveGame,
  });
  earn("ending");
  if (!run.failed) earn("unbroken");
  if (run.difficulty === "hard") earn("hard");
  if (grade.name === "S") earn("gradeS");
}

// 휴대폰에서는 공유 창을 열고, 쓸 수 없으면 글을 복사합니다.
async function shareResult(button, level, grade, total) {
  const text = `[0시의 시위: 100만 촛불 모으기]\n난이도 ${level}, 최종 등급 ${grade}\n모인 사람 ${toPeople(total)}명! 당신도 단상에 올라 보세요.`;
  if (navigator.share && window.matchMedia("(pointer: coarse)").matches) {
    try {
      await navigator.share({ text, url: GAME_URL });
      return;
    } catch (error) {
      if (error.name === "AbortError") return; // 사용자가 공유를 취소했습니다.
    }
  }
  try {
    await navigator.clipboard.writeText(`${text}\n${GAME_URL}`);
    button.textContent = "복사했습니다!";
  } catch {
    button.textContent = "복사하지 못했습니다";
  }
}

// ===== 첫 스테이지의 안내 =====
const GUIDE_KEY = "studentAssembly.guided"; // 안내를 끝냈거나 껐으면 true
const GUIDE_DONE = {
  shout: () => run.shouts > 0,
  poster: () => findJob("poster") || run.posters.length > 0,
  fund: () => findJob("fund") || run.rests.fund > 0,
  recruit: () => run.members.length > 2,
};
let guideLeft = []; // 아직 하지 않은 안내

function endGuide() {
  guideLeft = [];
  writeStorage(GUIDE_KEY, true);
}
function renderGuide() {
  const playing = run.stage === 1 && !story && !trouble && !incident && !rally;
  if (playing && guideLeft.length) {
    // 순서와 다르게 먼저 한 일도 한 것으로 칩니다.
    guideLeft = guideLeft.filter((id) => !GUIDE_DONE[id]());
    if (!guideLeft.length) {
      endGuide();
      setMessage("안내 끝! 이제 0시까지 정족수를 채워 보세요.");
    }
  }
  let id = playing ? guideLeft[0] : undefined;
  // 돈을 먼저 다 썼으면 대자보보다 모금을 먼저 안내합니다.
  if (id === "poster" && run.funds < price(ACTIVITIES.poster.cost) && guideLeft.includes("fund")) id = "fund";
  document.getElementById("guide").hidden = !id;
  document.getElementById("message").hidden = Boolean(id);
  scene.classList.toggle("guide-target", id === "shout");
  for (const command of COMMANDS) command.button.classList.toggle("guide-target", command.id === id);
  if (!id) return;
  const total = Object.keys(GUIDE).length;
  const text = `(${total - guideLeft.length + 1}/${total}) ${GUIDE[id]}`;
  // 같은 글을 다시 쓰면 화면 낭독기가 되풀이해 읽습니다.
  if (document.getElementById("guide-text").textContent !== text) setText("guide-text", text);
}

// ===== 입력 =====
function padShown() { return Boolean(story || incident || foeArriving() || trouble && (["duel", "guard"].includes(trouble.type) || trouble.state === "done")); }
function foeArriving() { return !trouble && rally?.state === "arrive"; }
function pressPad() {
  if (paused || dialog.open) return;
  if (story) return skipStory();
  // 앞 화면에서 두드리던 것이 이어져 바로 넘어가지 않게 합니다.
  if (incident) return incident.age > 0.8 ? endIncident() : undefined;
  if (foeArriving()) return rally.age > 0.6 ? beginTrouble("loud", true) : undefined;
  if (trouble?.ready) return leaveTrouble();
  if (trouble) tapTrouble(0, 0);
}

// Esc와 휴대폰의 뒤로 가기. 할 일이 없으면 false를 돌려주고, 그러면 원스토어가 종료할지 묻습니다.
function goBack() {
  if (dialog.open) {
    if (!dialogSpec?.cancel) return false;
    closeDialog(dialogSpec.cancel);
  } else if (currentScreen === "title") return false;
  else if (!run && ["stats", "partner"].includes(currentScreen)) actions.back();
  else actions.title();
  return true;
}

document.addEventListener("keydown", (event) => {
  if (event.key === "Escape") {
    event.preventDefault();
    goBack();
    return;
  }
  // 소개를 읽는 동안에는 키를 브라우저에 맡깁니다. 골라 둔 시작 버튼이 눌리거나 화면이 위로 튀지 않게 풀어 둡니다.
  if (!about.hidden && !dialog.open && about.getBoundingClientRect().top < window.innerHeight / 2) {
    if (screens.title.contains(document.activeElement)) document.activeElement.blur();
    return;
  }
  // 장면을 넘기려고 꾹 누르고 있던 키가 창의 버튼을 누르지 않게 합니다.
  if (event.repeat && dialog.open && (event.key === "Enter" || event.key === " ")) return event.preventDefault();
  const playing = currentScreen === "game" && !dialog.open;
  if (playing && !paused && trouble && !trouble.ready) {
    if (!event.repeat) keyTrouble(event.key); // 꾹 누르기는 한 번으로 칩니다.
    if (event.key.startsWith("Arrow") || event.key === " ") event.preventDefault();
    return;
  }
  // 스페이스는 외치기와 장면 넘기기에 씁니다. 버튼은 Enter로 누릅니다.
  if (event.key === " " && playing) {
    event.preventDefault();
    if (event.repeat) return;
    if (padShown()) pressPad();
    else tapStage(130 + Math.random() * 60, 80);
    return;
  }
  const step = { ArrowUp: -1, ArrowLeft: -1, ArrowDown: 1, ArrowRight: 1 }[event.key];
  if (!step || dialog.open && dialogSpec?.list) return;
  event.preventDefault();
  const area = dialog.open ? dialog : screens[currentScreen];
  const buttons = [...area.querySelectorAll("button:not(:disabled)")].filter((button) => button.offsetParent);
  if (!buttons.length) return;
  const index = buttons.indexOf(document.activeElement);
  buttons[index < 0 ? 0 : (index + step + buttons.length) % buttons.length].focus();
});

// 대결에서는 누르는 순간이 중요하므로 click이 아니라 pointerdown으로 받습니다.
screens.game.addEventListener("pointerdown", (event) => {
  if (event.button !== 0 || !run || paused || dialog.open) return;
  const button = event.target.closest("button");
  if (button) {
    if (button === padButton && trouble && !trouble.ready) tapTrouble(0, 0);
    return;
  }
  const box = scene.getBoundingClientRect();
  const x = ((event.clientX - box.left) / box.width) * SCENE_WIDTH;
  const y = ((event.clientY - box.top) / box.height) * SCENE_HEIGHT;
  if (trouble && !trouble.ready) return tapTrouble(x, y);
  if (!padShown()) tapStage(Math.max(24, Math.min(296, x)), Math.max(40, Math.min(172, y)));
});
// 장면을 넘기는 것은 손을 뗄 때 합니다. 누를 때 넘기면 바뀐 화면의 버튼까지 함께 눌립니다.
screens.game.addEventListener("click", (event) => {
  const button = event.target.closest("button");
  // 장면은 건너뛰기 버튼으로만 넘깁니다. 방해와 결전의 결과는 화면 어디를 눌러도 넘어갑니다.
  if (button === padButton ? story || incident || foeArriving() || trouble?.ready : !button && trouble?.ready) pressPad();
});
padButton.addEventListener("contextmenu", (event) => event.preventDefault());
// 연달아 두드려도 글자가 선택되거나 고른 버튼이 풀리지 않게 합니다.
screens.game.addEventListener("mousedown", (event) => {
  if (!event.target.closest("button")) event.preventDefault();
});

// ===== 화면 표시 =====
// 아래 버튼들. blocked가 까닭을 돌려주면 지금은 누를 수 없고, 그 까닭을 버튼에 보여 줍니다.
const COMMANDS = [
  ...Object.entries(ACTIVITIES).map(([id, { name, cost, text }]) => ({
    id, label: name,
    detail: () => `${cost ? `${price(cost)}만원` : "무료"}, ${readyPair(id) ? `짝! 효과 ${PAIR_BONUS}배` : text}`,
    pair: () => Boolean(readyPair(id)),
    blocked: () => jobBlocked(id),
    run() { startJob(id); },
  })),
  {
    id: "recruit", label: "임원 영입", detail: () => `${run.members.length}/${SETTINGS.maxMembers}명`,
    blocked: () => (run.members.length < SETTINGS.maxMembers ? "" : "모두 모였음"), run: openRecruit,
  },
  { id: "train", label: "비대위원장 능력 올리기", detail: () => `${trainCost()}만원, 연설과 모금`,
    blocked: () => (run.funds < trainCost() ? `${trainCost()}만원 필요` : ""), run: openTraining,
  },
];
for (const command of COMMANDS) {
  command.button = makeButton(command.label, " ");
  command.button.addEventListener("click", () => {
    if (run && !trouble && !incident && !rally && !command.blocked()) command.run();
  });
  commandBox.append(command.button);
}

function renderGame() {
  if (!run) return;
  const info = stageInfo();
  setText("stage-name", run.practice ? `연습: ${info.final.title}` : `${run.stage}. ${info.goal}`);
  setText("clock", clockText());
  setText("funds", Math.floor(run.funds));
  setText("morale", Math.ceil(run.morale));
  setText("forecast", toPeople(run.people));
  setText("quorum", toPeople(info.quorum));
  document.getElementById("bar-people").style.width = `${Math.min(100, run.people / info.quorum * 100)}%`;
  document.getElementById("bar-morale").style.width = `${run.morale}%`;
  pauseButton.textContent = paused ? "계속하기" : "일시정지";
  setText("speed", `속도 ×${speed}`);

  renderGuide();
  pad.hidden = !padShown();
  commandBox.hidden = Boolean(story || trouble || incident || rally);
  padButton.textContent = story || incident || foeArriving() ? "건너뛰기" : trouble && trouble.state !== "done" ? (trouble.type === "guard" ? "함성!" : "지금!") : "계속";
  padButton.setAttribute("aria-disabled", String(trouble?.state === "done" && !trouble.ready));
  if (commandBox.hidden) return;
  COMMANDS.find(({ id }) => id === "candle").button.firstChild.data = jobName("candle");
  for (const command of COMMANDS) {
    // 진짜로 잠그면 키보드로 고른 자리가 풀리므로 표시만 바꿉니다.
    const reason = command.blocked();
    command.button.setAttribute("aria-disabled", String(Boolean(reason)));
    command.button.classList.toggle("pair", !reason && Boolean(command.pair?.()));
    command.button.lastChild.textContent = reason || command.detail();
  }
}

function updateGame(dt) {
  if (!run || paused || dialog.open) return;
  if (story) return updateStory(dt);
  if (incident) return updateIncident(dt);
  if (trouble) return updateTrouble(dt); // 미니게임과 장면은 배속의 영향을 받지 않습니다.
  const quick = dt * Math.sqrt(speed);
  popups = popups.filter((popup) => (popup.age += quick) < 1.1);
  updatePlaza(quick);
  if (rally) return updateRally(dt);
  voice = Math.max(0, voice - SETTINGS.shoutDecay * dt);
  tickTimer += dt * speed;
  while (tickTimer >= SETTINGS.secondsPerMinute * SETTINGS.tickMinutes && !trouble && !incident && !rally && !dialog.open) {
    tickTimer -= SETTINGS.secondsPerMinute * SETTINGS.tickMinutes;
    passTick();
  }
}

function drawGame(time) {
  if (!run) return;
  if (story) drawStory(time);
  else if (incident) drawIncident(time);
  else if (trouble) drawTrouble(time);
  else if (rally) drawRally(time);
  else {
    drawPlaza(time);
    drawPopups();
  }
  if (paused) {
    rect("rgb(43 38 74 / 0.6)", 0, 0, SCENE_WIDTH, SCENE_HEIGHT);
    label("일시정지", 160, 98, 26, "#f3eee1");
  }
}

let lastTime = 0;
let sceneTime = 0; // 게임 그림의 시간. 일시정지하거나 창이 열려 있으면 멈춥니다.
function frame(now) {
  // 다른 탭에 다녀와도 한꺼번에 시간이 흐르지 않도록 제한합니다.
  const dt = Math.max(0, Math.min((now - lastTime) / 1000, 0.05));
  lastTime = now;
  if (storePaused) {
    // 광고가 나오거나 앱을 내린 동안에는 멈춥니다.
  } else if (currentScreen === "game") {
    updateGame(dt);
    if (!paused && !dialog.open) sceneTime += dt;
    drawGame(sceneTime);
  } else if (currentScreen === "stats" && !reducedMotion.matches) {
    drawStatScene(now / 1000);
  } else if (currentScreen === "title" && !reducedMotion.matches) {
    drawBackdrop(now / 1000);
  }
  requestAnimationFrame(frame);
}

window.addEventListener("resize", resizeBackdrop);
resizeBackdrop();
showScreen("title");
requestAnimationFrame(frame);
