// 스테이지의 오프닝, 클리어, 실패 애니메이션을 관리합니다. 이야기마다 다섯 장면이 차례로 나옵니다.
// 자막은 data.js의 STAGES에 있는 opening, clear, fail, secret입니다. 그림은 art.js의 도구로 그립니다.

const SCENE_SECONDS = 2.7; // 한 장면의 길이
const SCENE_COUNT = 5;
let story = null; // 보여 주는 중인 이야기 { kind: opening, clear, fail, secret 중 하나, age, next }

// 장면에 맞춰 내는 소리 [장면 번호(0부터), 장면이 시작한 뒤 지난 시간(초), 소리 이름]. 스테이지 순서대로 적습니다.
const STORY_SOUNDS = {
  opening: [
    [[0, 0.4, "coin"], [0, 1.1, "coin"], [0, 1.8, "coin"], [2, 0.3, "clunk"], [2, 0.8, "clunk"], [2, 1.9, "done"], [3, 0.9, "clunk"], [4, 1, "pair"]],
    [[0, 1.2, "alarm"], [1, 1.3, "thunder"], [2, 0.3, "villain"], [4, 0.8, "cheer"]],
    [[0, 0.6, "alarm"], [1, 1.9, "clunk"], [2, 0.6, "good"], [4, 0.6, "cheer"]],
  ],
  clear: [
    [[0, 0.4, "cheer"], [1, 0.5, "clunk"], [2, 1.2, "coin"], [2, 1.5, "coin"], [3, 0.5, "fanfare"], [4, 0.3, "alarm"], [4, 1.4, "alarm"]],
    [[0, 0.3, "cheer"], [1, 0.5, "pair"], [2, 0.3, "lose"], [3, 0.4, "fanfare"], [4, 1.2, "villain"]],
    [[0, 0.5, "cheer"], [1, 0.6, "done"], [2, 0.5, "clunk"], [2, 0.8, "win"], ...Array.from({ length: 5 }, (_, i) => [3, 0.4 + i * 0.45, "boom"]), [3, 0.5, "fanfare"], ...[0.4, 0.65, 0.9, 1.45, 1.65, 1.9, 2.05, 2.25].map((at) => [4, at, "boom"]), [4, 1.2, "clunk"], [4, 1.5, "win"]],
  ],
  secret: [[], [],
    [[0, 0.3, "cheer"], [1, 0.9, "clunk"], [1, 2.1, "clunk"], [2, 0.5, "fanfare"], [3, 0.8, "cheer"], [4, 0.6, "win"]],
  ],
  fail: [
    [[0, 0.05, "lose"], [1, 1, "clunk"], [4, 0.6, "pair"]],
    [[0, 0.05, "lose"], [1, 1, "thunder"], [2, 0.2, "villain"], [4, 0.6, "pair"]],
    [[0, 0.05, "lose"], [1, 0.2, "villain"], [2, 0.8, "bad"], [2, 1.5, "bad"], [4, 0.6, "pair"]],
  ],
};

function playStory(kind, next) {
  story = { kind, age: 0, next };
  setMessage("건너뛰기 버튼이나 스페이스를 누르면 넘어갑니다.");
  window.scrollTo(0, 0);
  renderGame();
  padButton.focus();
}
function skipStory() {
  // 앞 화면에서 누르던 것이 이어져 바로 넘어가지 않게 합니다.
  if (story.age > 0.4) endStory();
}
function endStory() {
  const { next } = story;
  story = null;
  renderGame();
  next();
}
function updateStory(dt) {
  for (const [index, seconds, name] of STORY_SOUNDS[story.kind][run.stage - 1]) {
    const at = index * SCENE_SECONDS + seconds;
    if (story.age < at && story.age + dt >= at) playSound(name);
  }
  story.age += dt;
  if (story.age >= SCENE_SECONDS * SCENE_COUNT) endStory();
}

function sceneIndex() { return Math.min(SCENE_COUNT - 1, Math.floor(story.age / SCENE_SECONDS)); }
// 지금 장면이 시작한 뒤 지난 시간 (초). events.js의 사건 장면에서도 씁니다.
function sceneAge() { return incident ? incident.age : story.age - sceneIndex() * SCENE_SECONDS; }
// 장면의 from초에서 to초 사이에 0에서 1까지 부드럽게 바뀌는 값
function storyPart(from, to) {
  const part = Math.max(0, Math.min(1, (sceneAge() - from) / (to - from)));
  return part * part * (3 - 2 * part);
}

function drawStory(time) {
  const index = sceneIndex();
  STORY_SCENES[story.kind][run.stage - 1][index](time);
  // 장면이 바뀔 때 살짝 어두워졌다가 밝아집니다.
  const dark = 1 - storyPart(0, 0.25);
  if (dark) rect(`rgb(24 18 48 / ${dark * 0.8})`, 0, 0, SCENE_WIDTH, SCENE_HEIGHT);

  const last = run.stage === STAGES.length;
  if (story.kind === "clear") {
    const grow = index === 3 ? storyPart(0.4, 0.8) : 0;
    if (grow) label(last ? "우리가 해냈다!" : "총회 성사!", 160, last ? 62 : 44, (last ? 40 : 30) * grow, "#ffd98a", "#e8485a");
  } else if (story.kind !== "secret") {
    round("rgb(43 38 74 / 0.85)", 6, 6, 70, 19, 9.5);
    label(`${run.stage}스테이지`, 41, 19.5, 11, "#ffd98a");
  }
  drawCaption(story.kind === "fail" && !index && run.beaten ? "결전에서 밀려 사람들이 흩어졌습니다." : stageInfo()[story.kind][index]);
}
// 그림 아래에 보여 주는 자막
function drawCaption(line) {
  setFont(12);
  const wide = pen.measureText(line).width + 26;
  round("rgb(43 38 74 / 0.92)", 160 - wide / 2, 155, wide, 21, 10.5);
  label(line, 160, 169.6, 12, "#fffaf0");
}

// ===== 함께 쓰는 그림 =====
// 뒷모습의 사람들. candle이 있으면 촛불을 듭니다. shown은 나와 있는 정도(0~1)입니다.
function drawStoryCrowd(time, { top, rows = 3, scale = 1, shown = 1, jump = 0, candle = false }) {
  const count = Math.ceil(170 / (17 * scale));
  for (let row = 0; row < rows; row++) {
    for (let i = -count; i <= count; i++) {
      const id = row * 90 + i + 45;
      const x = 160 + (i * 17 + (row % 2) * 8.5) * scale;
      const y = top + row * 13 * scale + (1 - shown) * 70 - Math.abs(Math.sin(time * 7 + noise(id) * 9)) * jump * scale;
      const up = jump > 0 && noise(id + 5) < 0.7;
      pen.save();
      pen.translate(x, y);
      pen.scale(scale, scale);
      drawCrowdPerson(Math.floor(noise(id + 300) * CROWD_LOOKS.length), 0, 0, up);
      if (candle && id % 2) drawStoryCandle(10, up ? -28 : -11, time + id);
      pen.restore();
    }
  }
}
function drawStoryCandle(x, y, time) {
  circle("rgb(255 180 90 / 0.22)", x, y - 9, 9);
  round("#fffaf0", x - 1.3, y - 7, 2.6, 8, 1);
  oval("#ffb04a", x, y - 9.5, 1.8, 3.4 + Math.sin(time * 9) * 0.5);
}
function drawConfetti(time, amount) {
  for (let i = 0; i < 50 * amount; i++) {
    const fall = (time * (0.2 + noise(i) * 0.25) + noise(i + 30)) % 1;
    circle(["#ffd98a", "#ff7d92", "#8fc9ff", "#b5ea8c"][i % 4], noise(i + 90) * 320 + Math.sin(time * 3 + i) * 5, fall * 190 - 8, 2.2);
  }
}

// 가운데를 기준으로 크게 그립니다. (x, y)가 그림의 (160, 140)에 옵니다.
function drawClose(size, x, y, draw) {
  pen.save();
  pen.translate(160, 140);
  pen.scale(size, size);
  pen.translate(-x, -y);
  draw();
  pen.restore();
}
// 여러 학생을 한 줄로 세웁니다.
function drawFriends(time, places, options = {}) {
  places.forEach(([x, y], i) => {
    const hop = options.hop ? Math.abs(Math.sin(time * 7 + i)) * options.hop : 0;
    drawCharacter(x, y - hop, LOOKS[i % 6 + 1], { time: time + i, ...options });
  });
}
function drawLeader(time, x, y, options = {}) { drawCharacter(x, y, LOOKS[0], { time, headband: true, ...options }); }
// 함께한 임원들이 모두 만세를 합니다.
function drawTeam(time, y, gap, hop) {
  run.members.forEach((member, i) => {
    const x = 160 + ([0, -1, 1, -2, 2, -3][i] + (run.members.length > 5 ? 0.5 : 0)) * gap;
    drawCharacter(x, y - Math.abs(Math.sin(time * 7 + i)) * hop, LOOKS[member.look], {
      time: time + i, headband: i === 0, arms: hop > 2 ? "up" : undefined, mouth: hop > 2 ? 2 : 0,
    });
  });
}
function drawDaybreak(time, bright) {
  drawSky(time);
  pen.globalAlpha = bright;
  drawSky(time, true);
  pen.globalAlpha = 1;
}
function drawSunbeams(time, x, y, power) {
  if (!power) return;
  for (let i = 0; i < 12; i++) {
    const angle = i * Math.PI / 6 + time * 0.12;
    poly(`rgb(255 246 200 / ${0.26 * power})`, [
      [x, y], [x + Math.cos(angle) * 300, y + Math.sin(angle) * 300], [x + Math.cos(angle + 0.22) * 300, y + Math.sin(angle + 0.22) * 300],
    ]);
  }
  circle("#fff6d0", x, y, 15 * power);
}
// 확성기나 함성에서 퍼지는 둥근 소리. facing은 1이면 오른쪽, -1이면 왼쪽입니다.
function drawWaves(time, x, y, facing, color, reach) {
  pen.lineCap = "round";
  for (let i = 0; i < 4; i++) {
    const part = (time * 0.9 + i / 4) % 1;
    pen.globalAlpha = 1 - part;
    pen.strokeStyle = color;
    pen.lineWidth = 3;
    pen.beginPath();
    pen.arc(x, y, 8 + part * reach, facing > 0 ? -0.6 : Math.PI - 0.6, facing > 0 ? 0.6 : Math.PI + 0.6);
    pen.stroke();
  }
  pen.globalAlpha = 1;
}

// ===== 1스테이지: 학생회장이 회비를 화단에 묻고 총회장 문을 잠급니다 =====
// open은 문이 열린 정도(0~1)입니다. 열리면 안쪽의 무대와 객석이 보입니다.
function drawHall(time, open, day = false) {
  drawSky(time, day);
  round("#a59bd6", 70, 118, 180, 8, 3);
  round("#8f84c4", 80, 112, 160, 9, 3);
  round("#7a6cb8", 84, 32, 152, 82, 4);
  pen.lineJoin = "round";
  poly("#5f5299", [[74, 34], [160, 4], [246, 34]]);
  poly("#8a7cc9", [[92, 31], [160, 9], [228, 31]]);
  round("#fffaf0", 128, 16, 64, 17, 7);
  label("총회장", 160, 28.8, 12, "#e8485a");
  for (const x of [90, 220]) {
    round("#cfc6ee", x, 38, 10, 74, 3);
    round("#e6e1f2", x - 2, 36, 14, 5, 2);
    round("#e6e1f2", x - 2, 109, 14, 5, 2);
  }
  // 문 안쪽: 막이 걷힌 무대와 줄지어 놓인 의자
  pen.save();
  pen.beginPath();
  pen.roundRect(108, 46, 104, 67, [12, 12, 0, 0]);
  pen.clip();
  rect("#3a3560", 108, 46, 104, 67);
  if (open > 0) {
    pen.globalAlpha = open;
    drawHallStage(time);
    pen.globalAlpha = 1;
  }
  const door = 52 * (1 - open * 0.86); // 열릴수록 문짝이 좁아집니다.
  for (const [x, knob] of [[108, 108 + door - 6], [212 - door, 212 - door + 6]]) {
    rect("#c98f63", x, 46, door, 67);
    rect("#a9704b", x + door * 0.16, 54, door * 0.68, 22);
    rect("#a9704b", x + door * 0.16, 82, door * 0.68, 24);
    if (open < 0.6) circle("#ffd98a", knob, 84, 2.2);
  }
  pen.restore();
  if (open > 0) poly(`rgb(255 233 176 / ${0.3 * open})`, [[110, 113], [210, 113], [262, 180], [58, 180]]);
}
// 문 사이로 보이는 총회장 안. 가로 104, 세로 67의 작은 무대입니다.
function drawHallStage(time) {
  rect("#ffe9b0", 108, 46, 104, 67);
  poly("rgb(255 255 255 / 0.5)", [[150, 46], [170, 46], [184, 88], [136, 88]]);
  round("#fffaf0", 134, 53, 52, 11, 3);
  label("학생총회", 160, 61.6, 8, "#e8485a");
  for (const [x, facing] of [[108, 1], [212, -1]]) {
    for (let i = 0; i < 3; i++) round(i % 2 ? "#d13c50" : "#e8485a", x + facing * i * 6 - (facing > 0 ? 0 : 8), 44, 8, 46 - i * 5, [0, 0, 4, 4]);
  }
  rect("#c98f63", 108, 87, 104, 6);
  round("#8a5f45", 153, 75, 14, 13, 2);
  for (let row = 0; row < 3; row++) {
    for (let i = 0; i < 9 + row; i++) round(["#5f72ad", "#4f5f98", "#425083"][row], 160 - (9 + row) * 5.6 + i * 11.2, 94 + row * 7, 9.4, 9, 3);
  }
}
// 총회장 안을 가까이서 본 모습. full은 자리가 찬 정도(0~1)입니다.
function drawHallInside(time, full) {
  rect("#6b4a63", 0, 0, 320, 180);
  round("#ffe9b0", 44, 14, 232, 104, 8);
  poly("rgb(255 255 255 / 0.45)", [[138, 14], [182, 14], [216, 112], [104, 112]]);
  for (const [x, facing] of [[34, 1], [286, -1]]) {
    for (let i = 0; i < 4; i++) {
      round(i % 2 ? "#d13c50" : "#e8485a", x + facing * i * 11 - (facing > 0 ? 8 : 8), 8, 16, 106 - i * 9 + Math.sin(time * 1.5 + i) * 1.5, [0, 0, 8, 8]);
    }
  }
  round("#c13347", 24, 4, 272, 13, 6);
  rect("#d99a66", 20, 106, 280, 9);
  rect("#a9704b", 20, 114, 280, 7);
  round("#8a5f45", 142, 84, 36, 24, 4);
  round("#a9704b", 138, 80, 44, 7, 3);
  for (let row = 0; row < 4; row++) {
    const y = 124 + row * 15;
    for (let i = -9; i <= 9; i++) {
      const id = row * 40 + i + 700;
      const x = 160 + i * 18.5 + (row % 2) * 9;
      round(["#5f72ad", "#4f5f98"][row % 2], x - 8, y - 4, 16, 18, 5);
      if (noise(id) > full) continue;
      const up = full > 0.6 && noise(id + 3) < 0.7;
      drawCrowdPerson(Math.floor(noise(id + 9) * CROWD_LOOKS.length), x, y + 20 - (up ? Math.abs(Math.sin(time * 7 + id)) * 3 : 0), up);
    }
  }
}
function drawLock(x, y, size = 1) {
  pen.save();
  pen.translate(x, y);
  pen.scale(size, size);
  pen.strokeStyle = "#e6e1f2";
  pen.lineWidth = 3;
  pen.beginPath();
  pen.arc(0, -6, 6, Math.PI, 0);
  pen.stroke();
  round("#ffcf5c", -10, -6, 20, 16, 5);
  circle("#8a5f45", 0, 1, 2.4);
  pen.restore();
}
function drawFundBox(x, y) {
  round("#fffaf0", x - 13, y - 17, 26, 17, 4);
  round("#5cb987", x - 13, y - 17, 26, 5, [4, 4, 0, 0]);
  label("학생회비", x, y - 3.5, 6.2, "#3a3044");
}
// 화단. deep은 땅을 판 정도, mound는 다시 덮어 볼록한 정도(0~1)입니다.
function drawFlowerBed(time, x, y, deep = 0, mound = 0) {
  round("#d8cfe6", x - 34, y - 9, 68, 13, 6);
  round("#7a4f3d", x - 31, y - 11, 62, 11, 5);
  if (deep) oval("#3b2430", x, y - 6, 17 * deep, 4.6 * deep);
  if (mound) oval("#94624a", x, y - 9, 15, 6 * mound);
  for (const [dx, color] of [[-27, "#ff8fa0"], [-20, "#ffd95c"], [20, "#c79bff"], [27, "#ff8fa0"]]) drawFlower(time, x + dx, y - 8, color);
  if (mound === 1) drawFlower(time, x, y - 13, "#ffd95c");
}
function drawFlower(time, x, y, color) {
  const sway = Math.sin(time * 2 + x) * 0.8;
  limb("#4d8a78", 1.6, x, y, x + sway, y - 9);
  for (let i = 0; i < 5; i++) circle(color, x + sway + Math.cos(i * 1.257) * 2.6, y - 11 + Math.sin(i * 1.257) * 2.6, 2);
  circle("#fff6d0", x + sway, y - 11, 1.6);
}
function drawShovel(x, y, tilt) {
  pen.save();
  pen.translate(x, y);
  pen.rotate(tilt);
  limb("#a9704b", 2.2, 0, -24, 0, -5);
  limb("#a9704b", 2.2, -3, -24, 3, -24);
  round("#d8dcea", -4, -7, 8, 11, [1, 1, 5, 5]);
  pen.restore();
}

const hallScenes = {
  opening: [
    (time) => {
      drawHall(time, 1, true);
      drawFoe(160, 124, { time, mouth: 1 });
      round("#a9704b", 134, 127, 52, 6, 3);
      drawFundBox(160, 128);
      const places = [[62, 140], [100, 146], [220, 146], [258, 140]];
      drawFriends(time, places, { mouth: 1 });
      places.forEach(([x, y], i) => {
        const part = storyPart(0.2 + i * 0.4, 0.9 + i * 0.4);
        if (part > 0 && part < 1) circle("#ffcf5c", x + (160 - x) * part, y - 26 + (112 - y + 26) * part - Math.sin(part * Math.PI) * 26, 4);
      });
    },
    (time) => {
      drawHall(time, 0.35);
      drawFlowerBed(time, 276, 144);
      const part = storyPart(0.2, 2.6);
      const x = 150 + part * 88;
      drawFoe(x, 138 - Math.abs(Math.sin(time * 6)) * 2.5, { time, step: Math.sin(time * 6) * 2.4, arms: "hold" });
      drawFundBox(x, 132);
      if (sceneAge() % 0.9 < 0.55) label("살금살금", x, 88, 11, "#d9d4ee", "#3a3044");
    },
    (time) => {
      drawSky(time);
      const dig = storyPart(0.1, 1.3);
      const cover = storyPart(1.8, 2.2);
      drawClose(1.8, 160, 134, () => {
        drawFlowerBed(time, 160, 134, cover === 1 ? 0 : dig, cover);
        const lower = storyPart(1.3, 1.8);
        if (cover < 0.5) {
          // 구덩이 아래로 내려가는 상자는 땅에 가려 보이지 않습니다.
          pen.save();
          pen.beginPath();
          pen.rect(100, 60, 120, 68);
          pen.clip();
          drawFundBox(lower ? 160 : 118, lower ? 118 + lower * 30 : 128);
          pen.restore();
        }
        const working = sceneAge() < 1.3 || sceneAge() > 1.8 && cover < 1;
        const swing = working ? Math.sin(time * 14) : 0;
        drawFoe(196, 137, { time, arms: "hold", mouth: cover === 1 ? 2 : 0, angry: cover < 1 });
        drawShovel(174 - swing * 2, 131 + swing * 2, 0.95 + swing * 0.25);
        for (let i = 0; i < 7 && working; i++) {
          const fly = (time * 1.8 + i / 7) % 1;
          circle("#7a4f3d", 164 - fly * (18 + i * 5), 126 - Math.sin(fly * Math.PI) * (14 + i * 3), 2);
        }
        if (cover === 1) label("히히", 214, 98, 9, "#ffd98a", "#3a3044");
      });
    },
    (time) => {
      const lock = storyPart(0.8, 1);
      drawHall(time, 0.5 * (1 - storyPart(0.2, 0.7)));
      drawFlowerBed(time, 284, 144, 0, 1);
      drawFoe(228, 134, { time, angry: true, arms: "hold" });
      if (lock) {
        const shake = sceneAge() < 1.4 ? Math.sin(time * 50) * 1.5 : 0;
        drawLock(160 + shake, 88, 2.6 - lock * 1.1);
        if (sceneAge() < 2) label("철컥!", 160, 57, 18, "#ffd98a", "#3a3044");
      }
      const upset = sceneAge() > 1.2;
      drawFriends(time, [[28, 144], [62, 138], [96, 146]], { angry: upset, mouth: upset ? 2 : 0 });
      if (upset) for (const x of [28, 62, 96]) label("!", x, 98, 16, "#ff7d92", "#3a3044");
    },
    (time) => {
      drawSky(time);
      const ready = sceneAge() > 1;
      drawClose(1.5, 160, 138, () => {
        drawFriends(time, [[98, 124], [122, 128], [198, 128], [222, 124]], { arms: ready ? "up" : undefined, mouth: ready ? 2 : 0, hop: ready ? 4 : 0 });
        round("#a9704b", 132, 128, 56, 14, 5);
        round("#d99a66", 130, 125, 60, 6, 3);
        drawCharacter(160, 127 + (1 - storyPart(0, 0.7)) * 40, LOOKS[0], { time, headband: ready, arms: ready ? "mega" : undefined, mouth: ready ? 3 : 0, angry: !ready });
        if (ready && sceneAge() < 1.4) star(160, 96, 16, "rgb(255 255 255 / 0.9)");
      });
      if (ready) bubble("다 함께 외칩시다!", 160, 78);
    },
  ],
  clear: [
    (time) => {
      drawHall(time, 0);
      drawLock(160 + Math.sin(time * 50) * 2 * storyPart(0.8, 2.4), 88, 1.5);
      drawFlowerBed(time, 284, 144, 0, 1);
      drawFoe(238, 132, { time, angry: true });
      circle("#a8dcff", 249, 100 + (time % 1) * 8, 1.8);
      drawLeader(time, 160, 142, { arms: "mega", mouth: 3 });
      drawStoryCrowd(time, { top: 172, rows: 2, shown: storyPart(0, 1), jump: 6 });
    },
    (time) => {
      const open = storyPart(0.6, 1.5);
      drawHall(time, open);
      const fly = Math.max(0, sceneAge() - 0.5) / 0.9;
      if (fly < 1.5) drawLock(160 + fly * 70, 88 - Math.sin(Math.min(1, fly) * Math.PI) * 34 + fly * 34, 1.5);
      const dash = storyPart(0.8, 2.2);
      [[-1, 44], [1, 44], [-1, 80], [1, 80]].forEach(([side, gap], i) => {
        drawCharacter(160 + side * (gap + (1 - dash) * 170), 142 - Math.abs(Math.sin(time * 8 + i)) * 5, LOOKS[i + 1], { time: time + i, arms: "up", mouth: 2 });
      });
      drawLeader(time, 160, 142 - Math.abs(Math.sin(time * 8)) * 4, { arms: "mega", mouth: 3 });
    },
    (time) => {
      drawSky(time);
      const lift = storyPart(0.7, 1.3);
      drawClose(1.8, 160, 134, () => {
        drawFlowerBed(time, 160, 134, 1);
        drawFriends(time, [[122, 134], [198, 134]], { arms: lift === 1 ? "up" : "hold", mouth: lift === 1 ? 2 : 0 });
        if (lift < 1) drawShovel(145, 131 + Math.sin(time * 14) * 2, -0.95);
        pen.save();
        pen.beginPath();
        pen.rect(100, 40, 120, 89);
        pen.clip();
        if (lift) glow(160, 112, 30 * lift, 0.7);
        drawFundBox(160, 146 - lift * 30);
        pen.restore();
        for (let i = 0; i < 6 && lift === 1; i++) {
          const rise = (time * 0.9 + i / 6) % 1;
          circle("#ffcf5c", 160 + Math.sin(i * 2.4) * rise * 30, 104 - rise * 26, 2.6 * (1 - rise));
        }
      });
      drawClose(1.4, 80, 140, () => {
        drawFoe(172, 141, { time, slump: true });
        circle("#a8dcff", 183, 108 + (time % 1) * 8, 1.8);
      });
    },
    (time) => {
      drawHallInside(time, 1);
      drawLeader(time, 160, 86, { arms: "up", mouth: 2 });
      drawTeamBeside(time, 106);
      drawConfetti(time, storyPart(0.5, 1.4));
    },
    (time) => {
      drawSky(time);
      const ring = Math.sin(time * 40) * (sceneAge() % 1.1 < 0.6 ? 1 : 0);
      drawClose(1.8, 160, 140, () => {
        drawLeader(time, 146, 140, { arms: "hold", mouth: sceneAge() > 1.4 ? 2 : 0 });
        round("#3a3044", 168 + ring, 112, 13, 23, 3);
        round("#8fc9ff", 169.5 + ring, 115, 10, 16, 1.5);
        circle("#5cb987", 174.5 + ring, 127, 2);
        circle(SKIN, 169 + ring, 131, 2.6);
        limb(LOOKS[0].shirt, 4, 153, 126, 167 + ring, 131);
      });
      if (sceneAge() > 0.8) bubble("큰일이에요! 우리 대학이 위험해요!", 200, 82);
    },
  ],
  fail: [
    (time) => {
      drawHallInside(time, 0.22);
      drawLeader(time, 160, 86, { slump: true });
      rect("rgb(24 18 48 / 0.35)", 0, 0, 320, 180);
    },
    (time) => {
      const lock = storyPart(0.9, 1.1);
      drawHall(time, 1 - storyPart(0.1, 0.8));
      if (lock) drawLock(160, 88, 2.6 - lock * 1.1);
      drawFlowerBed(time, 284, 144, 0, 1);
      drawFoe(214, 136 - Math.abs(Math.sin(time * 9)) * 2, { time, mouth: 3 });
      if (sceneAge() > 1.1) bubble("하하하!", 218, 92, "#54487e", "#fffaf0");
      const leave = storyPart(0.4, 2.6) * 70;
      drawFriends(time, [[108 - leave, 142], [78 - leave, 146], [46 - leave, 140]], { slump: true, step: Math.sin(time * 8) * 2 });
    },
    (time) => {
      drawSky(time);
      drawClose(1.8, 160, 134, () => {
        drawFlowerBed(time, 160, 134, 0, 1);
        drawFoe(202, 137, { time, mouth: 1 });
        // 물뿌리개
        round("#8fc9ff", 180, 114, 12, 10, 3);
        limb("#8fc9ff", 2.4, 181, 118, 172, 113);
        limb(FOES[0].shirt, 3.8, 196, 122, 191, 118);
        for (let i = 0; i < 6; i++) {
          const fall = (time * 1.6 + i / 6) % 1;
          circle("#a8dcff", 171 - (i % 3) * 3 - fall * 5, 115 + fall * 12, 1.1);
        }
      });
      if (sceneAge() > 0.8) bubble("쑥쑥 자라라~", 236, 72, "#54487e", "#fffaf0");
    },
    (time) => {
      drawHall(time, 0);
      drawLock(160, 88, 1.5);
      rect("rgb(24 18 48 / 0.4)", 0, 0, 320, 180);
      glow(160, 120, 90, 0.35);
      const come = storyPart(0.3, 1.8);
      drawLeader(time, 160, 144, { slump: come < 0.8 });
      const walk = come < 1 ? Math.sin(time * 11) * 2.4 : 0;
      drawFriends(time, [[126 - (1 - come) * 140, 144], [194 + (1 - come) * 140, 144], [96 - (1 - come) * 150, 138], [224 + (1 - come) * 150, 138]], { step: walk });
      if (come === 1) label("♥", 160, 98 - storyPart(1.8, 2.7) * 8, 18, "#ff7d92", "#3a3044");
    },
    (time) => {
      drawDaybreak(time, storyPart(0, 1.4));
      drawSunbeams(time, 262, 30, storyPart(0.3, 1.6));
      drawFriends(time, [[72, 140], [108, 146], [212, 146], [248, 140]], { arms: "up", mouth: 2, hop: 5 });
      round("#a9704b", 124, 132, 72, 16, 6);
      round("#d99a66", 122, 129, 76, 7, 3.5);
      drawLeader(time, 160, 131, { arms: "mega", mouth: 3 });
      bubble("다시 한번 해 봅시다!", 160, 88);
    },
  ],
};
// 무대 위에서 위원장 옆에 선 임원들
function drawTeamBeside(time, y) {
  run.members.slice(1).forEach((member, i) => {
    const x = 160 + [-52, 52, -84, 84, -116][i];
    drawCharacter(x, y - Math.abs(Math.sin(time * 7 + i)) * 4, LOOKS[member.look], { time: time + i, arms: "up", mouth: 2 });
  });
}

// ===== 2스테이지: 대학에 먹구름이 끼고, 전국의 학생들이 버스를 타고 옵니다 =====
// cover는 먹구름이 덮은 정도(0~1)입니다.
function drawClouds(time, cover) {
  if (!cover) return;
  rect(`rgb(30 26 58 / ${0.5 * cover})`, 0, 0, 320, 180);
  for (let i = 0; i < 10; i++) {
    const side = i % 2 ? 1 : -1;
    const x = 160 + side * (18 + Math.floor(i / 2) * 34 + (1 - cover) * 240) + Math.sin(time + i) * 3;
    const y = 16 + noise(i + 3) * 20;
    const color = i % 3 ? "#575279" : "#48436a";
    round(color, x - 34, y, 68, 19, 9.5);
    circle(color, x - 12, y + 2, 14);
    circle(color, x + 11, y + 4, 11);
  }
}
function drawBus(x, y, color, name, facing, time) {
  const bounce = Math.abs(Math.sin(time * 9 + x)) * 0.8;
  oval("rgb(20 16 40 / 0.25)", x, y, 38, 4);
  round(color, x - 37, y - 39 - bounce, 74, 34, 9);
  round("#fffaf0", x - 37, y - 16 - bounce, 74, 5, 0);
  for (let i = 0; i < 4; i++) {
    const windowX = x - 31 + i * 16;
    round("#cfe0f5", windowX, y - 34 - bounce, 13, 13, 4);
    const look = LOOKS[(i + name.length) % 6 + 1];
    circle(look.hair, windowX + 6.5, y - 27 - bounce, 4.6);
    round(SKIN, windowX + 2.6, y - 27.5 - bounce, 7.8, 6.5, 3);
  }
  circle("#ffe27a", x + facing * 35, y - 9 - bounce, 2.6);
  for (const wheel of [-21, 21]) {
    circle("#3a3044", x + wheel, y - 4, 6.5);
    circle("#d8cfe6", x + wheel, y - 4, 2.6);
  }
  round("#fffaf0", x - 17, y - 48 - bounce, 34, 11, 5);
  label(name, x, y - 39.6 - bounce, 8.5, "#3a3044");
}

function drawBolt() {
  rect("rgb(255 255 255 / 0.35)", 0, 0, 320, 180);
  poly("#ffe27a", [[214, 46], [204, 66], [212, 66], [205, 86], [224, 61], [215, 61], [222, 46]]);
}
function drawRain(time, amount) {
  for (let i = 0; i < 70 * amount; i++) {
    const fall = (time * (1.3 + noise(i) * 0.5) + noise(i + 30)) % 1;
    const x = noise(i + 90) * 350 - fall * 20;
    limb("rgb(190 205 245 / 0.55)", 1.2, x, fall * 200 - 14, x - 2, fall * 200 - 4);
  }
}
function drawEnvelope(x, y) {
  round("#fffaf0", x - 8, y - 6, 16, 11, 2);
  poly("#e6d8c8", [[x - 7, y - 5], [x + 7, y - 5], [x, y + 1]]);
  circle("#e8485a", x, y, 1.8);
}
// 추진단 세 사람. x는 맨 앞에 선 사람의 자리입니다.
function drawFoeTeam(time, x, y, options = {}) {
  for (const i of [2, 1, 0]) drawFoe(x + i * 26, y - (i % 2) * 4, { time: time + i, angry: true, ...options }, i > 0);
}
// 바람에 날리는 서류
function drawPapers(time, x, y, amount) {
  for (let i = 0; i < 9 * amount; i++) {
    const fly = (time * 0.6 + i / 9) % 1;
    pen.save();
    pen.translate(x - fly * (40 + i * 9), y - Math.sin(fly * Math.PI) * (20 + noise(i) * 34) + fly * 26);
    pen.rotate(time * 3 + i);
    round("#fffaf0", -5, -6, 10, 12, 1.5);
    round("#b9adc6", -3, -3, 6, 1.3, 0.6);
    round("#b9adc6", -3, 0, 6, 1.3, 0.6);
    pen.restore();
  }
}

// 학생들이 지키려는 대학 이사장
function drawChairman(x, y, options) {
  drawCharacter(x, y, { hair: "#d9d4e6", shirt: "#5b7f73", style: 0 }, options);
  poly("#fffaf0", [[x - 3.6, y - 18.5], [x + 3.6, y - 18.5], [x, y - 11]]);
  for (const side of [-1, 1]) poly("#e8485a", [[x, y - 16.5], [x + side * 4, y - 18.8], [x + side * 4, y - 14.2]]); // 나비넥타이
}

const campusScenes = {
  opening: [
    (time) => {
      drawSky(time);
      const come = storyPart(0, 1);
      drawFriends(time, [[62, 140], [96, 144]], {});
      drawLeader(time, 134, 142, { mouth: come === 1 ? 2 : 0 });
      const x = 340 - come * 158;
      drawCharacter(x, 142 - (come < 1 ? Math.abs(Math.sin(time * 12)) * 4 : 0), LOOKS[6], { time, step: come < 1 ? Math.sin(time * 14) * 2.4 : 0, arms: "hold", mouth: 2 });
      drawEnvelope(x - 12, 126);
      if (come === 1) {
        bubble("우리 대학을 지켜 주세요!", 200, 100);
        for (const place of [62, 96, 134]) label("!", place, 98, 16, "#ff7d92", "#3a3044");
      }
    },
    (time) => {
      drawSky(time);
      drawClouds(time, storyPart(0.1, 1.3));
      if (sceneAge() > 1.3 && sceneAge() < 1.75) drawBolt();
      drawFriends(time, [[96, 144], [224, 144]], { mouth: 1 });
      drawLeader(time, 160, 146, { angry: true });
    },
    (time) => {
      drawSky(time);
      drawClouds(time, 1);
      const come = storyPart(0.1, 1);
      drawFoeCar(244 + (1 - come) * 180, 130, time, come === 1);
      drawChairman(56, 144, { time, mouth: come === 1 ? 1.5 : 0 });
      if (come === 1) circle("#a8dcff", 67, 112 + (time % 1) * 8, 1.8); // 식은땀
      // 본관 벽에 붙인 종이
      const stick = storyPart(1.2, 1.5);
      if (stick) {
        pen.save();
        pen.translate(118, 74);
        pen.rotate(-0.06);
        round("#fffaf0", -26 * stick, -19 * stick, 52 * stick, 38 * stick, 4);
        label("이사장", 0, -3, 10 * stick, "#3a3044");
        label("물러나라", 0, 11, 11 * stick, "#54487e");
        pen.restore();
      }
      drawFoeTeam(time, 168 + (1 - come) * 190, 146, { step: come < 1 ? Math.sin(time * 13) * 2.4 : 0, mouth: come === 1 ? 2 : 0 });
    },
    (time) => {
      drawSky(time);
      drawClouds(time, 1);
      round("#5d6590", 0, 112, 320, 44, 0);
      for (let i = 0; i < 8; i++) round("#d9d4ee", 6 + i * 42, 133, 20, 2.4, 1.2);
      [["#4f9bd9", "부산", 1, 0.1, 62], ["#f2b04b", "강릉", -1, 0.4, 262], ["#5cb987", "광주", 1, 0.8, 162]].forEach(([color, name, facing, from, stop], i) => {
        const part = storyPart(from, from + 1.4);
        const x = (facing > 0 ? -50 : 370) * (1 - part) + stop * part;
        if (part) drawBus(x, i === 2 ? 152 : 134, color, name, facing, part < 1 ? time : 0);
      });
    },
    (time) => {
      drawSky(time);
      drawClouds(time, 0.7);
      const rise = storyPart(0, 0.8);
      pen.save();
      pen.translate(0, (1 - rise) * 110);
      drawPodium(time);
      drawSpeaker(time, PODIUM.x);
      pen.restore();
      drawFriends(time, [[52, 122], [82, 126], [238, 126], [268, 122]], { arms: rise === 1 ? "up" : undefined, mouth: 1, hop: rise === 1 ? 4 : 0 });
      drawStoryCrowd(time, { top: 162, rows: 2, shown: storyPart(0.5, 1.5), jump: 5 });
    },
  ],
  clear: [
    (time) => {
      drawSky(time);
      drawClouds(time, 1);
      drawWaves(time, 140, 108, -1, "#ffd98a", 110);
      drawWaves(time, 180, 108, 1, "#ffd98a", 110);
      drawTeam(time, 134, 36, 3);
      drawStoryCrowd(time, { top: 164, shown: storyPart(0, 0.8), jump: 7 });
    },
    (time) => {
      const clear = storyPart(0.2, 2);
      drawDaybreak(time, clear);
      drawClouds(time, 1 - clear);
      drawSunbeams(time, 262, 24, clear);
      drawTeam(time, 134, 40, 5 * clear);
      drawStoryCrowd(time, { top: 164, jump: 4 });
    },
    (time) => {
      drawSky(time, true);
      const run1 = storyPart(0.1, 2.2);
      drawFoeCar(300 + storyPart(1.7, 2.7) * 160, 132, time, sceneAge() < 1.7);
      drawPapers(time, 150 + run1 * 170, 122, 1);
      drawFoeTeam(time, 120 + run1 * 220, 146 - Math.abs(Math.sin(time * 14)) * 3, { step: Math.sin(time * 18) * 2.6, mouth: 2, angry: false });
      drawFriends(time, [[34, 144], [70, 146]], { arms: "up", mouth: 2, hop: 5 });
      if (sceneAge() > 0.4 && run1 < 0.8) bubble("후퇴! 후퇴!", 150 + run1 * 200, 92, "#54487e", "#fffaf0");
    },
    (time) => {
      drawSky(time, true);
      drawSunbeams(time, 262, 24, 1);
      drawChairman(160, 101, { time, arms: "up", mouth: 2 });
      drawTeam(time, 134, 42, 6);
      drawStoryCrowd(time, { top: 162, jump: 7 });
      drawConfetti(time, storyPart(0.4, 1.4));
    },
    (time) => {
      drawSky(time, true);
      rect("rgb(24 18 48 / 0.55)", 0, 0, 320, 180);
      const grow = 0.6 + storyPart(0, 0.7) * 0.4;
      pen.save();
      pen.translate(160, 80);
      pen.rotate(-0.05);
      pen.scale(grow, grow);
      round("#fffaf0", -62, -66, 124, 134, 6);
      label("비밀 계획서", 0, -44, 15, "#3a3044");
      for (let i = 0; i < 4; i++) round("#d5cbd9", -48, -30 + i * 11, 96 - (i % 2) * 20, 4, 2);
      label("지시한 사람", 0, 28, 11, "#7a6f8a");
      const reveal = storyPart(1.1, 1.5);
      if (reveal) label("지도자", 0, 52, 24 * reveal, "#e8485a");
      pen.restore();
      if (reveal) for (const x of [44, 276]) label("?!", x, 92, 26, "#ffd98a", "#3a3044");
    },
  ],
  fail: [
    (time) => {
      drawSky(time);
      drawClouds(time, 0.6);
      drawLeader(time, 160, 136, { slump: true });
      drawFriends(time, [[92, 142], [122, 146], [204, 144]], { slump: true });
      rect("rgb(24 18 48 / 0.25)", 0, 0, 320, 180);
    },
    (time) => {
      drawSky(time);
      drawClouds(time, 1);
      drawLeader(time, 160, 142, { slump: true });
      drawFriends(time, [[116, 144], [206, 144]], { slump: true });
      if (sceneAge() > 1 && sceneAge() < 1.4) drawBolt();
      drawRain(time, storyPart(0.1, 0.8));
    },
    (time) => {
      drawSky(time);
      drawClouds(time, 1);
      const come = storyPart(0, 0.9);
      drawFoeCar(226 + (1 - come) * 170, 126, time, come === 1);
      drawFoeTeam(time, 150 + (1 - come) * 190, 146, { step: come < 1 ? Math.sin(time * 13) * 2.4 : 0, arms: come === 1 ? "hold" : undefined });
      if (come === 1) bubble("학생들은 돌아가라!", 152, 96, "#54487e", "#fffaf0");
      drawFriends(time, [[36, 144], [70, 146]], { angry: true });
      drawRain(time, 1);
    },
    (time) => {
      drawSky(time);
      drawClouds(time, 1);
      const come = storyPart(0.2, 1.5);
      const step = come < 1 ? Math.sin(time * 11) * 2.4 : 0;
      drawFriends(time, [[128 - (1 - come) * 150, 146], [192 + (1 - come) * 150, 146]], { step });
      drawLeader(time, 160, 146, { arms: "hold", mouth: come === 1 ? 1 : 0 });
      drawRain(time, 1);
      // 큰 우산
      limb("#d8cfe6", 2.4, 168, 134, 168, 62);
      pen.fillStyle = "#e8485a";
      pen.beginPath();
      pen.moveTo(100, 98);
      pen.quadraticCurveTo(112, 58, 168, 56);
      pen.quadraticCurveTo(224, 58, 236, 98);
      for (let i = 0; i < 4; i++) pen.quadraticCurveTo(219 - i * 34, 88, 202 - i * 34, 98);
      pen.fill();
      if (come === 1) label("♥", 160, 52, 15, "#ff9fb0", "#3a3044");
    },
    (time) => {
      drawDaybreak(time, storyPart(0, 1.2));
      drawClouds(time, 1 - storyPart(0, 1.2));
      pen.lineWidth = 5;
      ["#ff8fa0", "#ffd98a", "#b5ea8c", "#8fc9ff", "#d3b3ff"].forEach((color, i) => {
        pen.globalAlpha = 0.75 * storyPart(0.7, 1.6);
        pen.strokeStyle = color;
        pen.beginPath();
        pen.arc(160, 128, 122 - i * 5, Math.PI, Math.PI * 2);
        pen.stroke();
      });
      pen.globalAlpha = 1;
      drawFriends(time, [[72, 142], [112, 146], [208, 146], [248, 142]], { arms: "up", mouth: 2, hop: 5 });
      drawLeader(time, 160, 142, { arms: "mega", mouth: 3 });
      bubble("다시 모입시다!", 160, 98);
    },
  ],
};

// 마지막 사진 장면의 불꽃놀이 [쏘아 올리는 때, x, y]
const LAST_BURSTS = [[0, 70, 40], [0.25, 250, 36], [0.5, 160, 32], [1.05, 30, 52], [1.25, 290, 44], [1.5, 30, 100], [1.65, 290, 96], [1.85, 30, 40]];
// ===== 3스테이지: 어두운 도시에 촛불이 하나둘 켜지고, 마침내 가득 찹니다 =====
// 도심의 큰 전광판
function drawBigScreen(title, text, color) {
  round("#2b2636", 66, 14, 188, 82, 10);
  round(color, 72, 20, 176, 70, 6);
  label(title, 160, 48, 20, "#fffaf0", "#3a3044");
  label(text, 160, 76, 14, "#fffaf0");
  for (const x of [96, 220]) limb("#2b2636", 5, x, 94, x, 112);
}
// 지도자가 있는 건물의 창문. close는 커튼을 친 정도(0~1)입니다. 사람은 그림자로만 나옵니다.
function drawPalaceWindow(time, close, bright) {
  rect("#4a4478", 0, 0, 320, 180);
  for (let row = 0; row < 8; row++) {
    for (let i = 0; i < 9; i++) round("rgb(255 255 255 / 0.04)", i * 40 - (row % 2) * 20 + 2, row * 24 + 2, 36, 20, 2);
  }
  round("#d8cfe6", 74, 8, 172, 136, 8);
  rect(bright ? "#fff0b8" : "#c9a86a", 84, 18, 152, 116);
  pen.save();
  pen.beginPath();
  pen.rect(84, 18, 152, 116);
  pen.clip();
  if (!bright) {
    // 뒤돌아선 그림자
    circle("#4b3f55", 160, 80, 17);
    round("#4b3f55", 130, 98, 60, 50, 20);
  } else drawSunbeams(time, 160, 60, 0.9);
  const wide = 18 + close * 60;
  for (const [x, facing] of [[84, 1], [236, -1]]) {
    for (let i = 0; i < 5; i++) {
      const left = facing > 0 ? x + i * wide / 5 : x - (i + 1) * wide / 5;
      rect(i % 2 ? "#a03a52" : "#b8465f", left, 18, wide / 5 + 0.6, 116);
    }
  }
  pen.restore();
  limb("#fffaf0", 4, 160, 18, 160, 134);
  limb("#fffaf0", 4, 84, 74, 236, 74);
  round("#e6e1f2", 66, 134, 188, 11, 4);
}
// 첫 촛불에서 바깥으로 번져 가는 모습. first는 가운데 촛불, spread는 번진 정도입니다.
function drawCandleSpread(time, first, spread) {
  drawSky(time);
  drawStoryCrowd(time, { top: 134, rows: 4, scale: 0.8 });
  rect("rgb(18 14 42 / 0.68)", 0, 0, 320, 180);
  if (first) glow(160, 100, 70 * first, 0.55);
  drawCandleHolder(time, 160, 122, LOOKS[0], first > 0.5 || undefined, { headband: true });
  for (let row = 0; row < 4; row++) {
    for (let i = -13; i <= 13; i++) {
      const id = row * 90 + i + 45;
      if (Math.abs(i) / 13 * 0.75 + noise(id + 7) * 0.4 > spread * 1.15) continue;
      const x = 160 + (i * 17 + (row % 2) * 8.5) * 0.8;
      drawStoryCandle(x + 8, 134 + row * 10.4 - 9, time + id);
    }
  }
}
function drawBurst(age, i, x = 40 + noise(i + 2) * 240, y = 20 + noise(i + 21) * 42) {
  if (age < 0 || age > 1.5) return;
  const color = ["#ffd98a", "#ff8fa0", "#8fc9ff", "#b5ea8c", "#d3b3ff"][i % 5];
  if (age < 0.4) return limb(color, 2, x, 120 - (120 - y) * age / 0.4, x, 128 - (120 - y) * age / 0.4);
  const part = (age - 0.4) / 1.1;
  pen.globalAlpha = 1 - part;
  for (let k = 0; k < 28; k++) {
    const angle = k * Math.PI / 7;
    const reach = (k < 14 ? 34 : 20) * (1 - (1 - part) ** 3);
    circle(color, x + Math.cos(angle) * reach, y + Math.sin(angle) * reach + part * part * 12, 1.9);
  }
  pen.globalAlpha = 1;
}
// 촛불을 든 사람. lit이 true면 켜진 촛불, false면 꺼져서 나는 연기, 없으면 아직 켜지 않은 초입니다.
function drawCandleHolder(time, x, y, look, lit, options = {}) {
  drawCharacter(x, y, look, { time, ...options });
  const hand = x + 11;
  limb(look.shirt, 3.8, x + 6, y - 15, hand - 1, y - 12);
  round("#fffaf0", hand - 1.6, y - 20, 3.2, 10, 1.2);
  circle(SKIN, hand, y - 11, 2.3);
  if (lit) {
    glow(hand, y - 24, 26, 0.5);
    drawFlame(hand, y - 20, 0.8, time);
  } else if (lit === false) {
    const rise = (time * 0.8 + x) % 1;
    circle(`rgb(225 225 240 / ${0.5 * (1 - rise)})`, hand + rise * 8, y - 23 - rise * 14, 2 + rise * 2);
  }
}

const cityScenes = {
  opening: [
    (time) => {
      drawSky(time);
      drawBigScreen(sceneAge() % 0.8 < 0.55 ? "속보" : "", "비밀 계획서 발견!", "#e8485a");
      drawFriends(time, [[42, 138], [278, 138]], { mouth: 2 });
      drawStoryCrowd(time, { top: 158, rows: 2, shown: storyPart(0, 0.6) });
      if (sceneAge() > 1) for (const [x, text] of [[70, "정말?"], [250, "세상에!"]]) bubble(text, x, 116);
    },
    (time) => {
      drawPalaceWindow(time, storyPart(1, 2), false);
      if (sceneAge() > 0.3 && sceneAge() < 2) {
        label("진실을 밝혀라!", 60, 160 - storyPart(0.3, 2) * 40, 11, "#ffd98a", "#3a3044");
        label("대답하라!", 262, 150 - storyPart(0.5, 2) * 40, 11, "#ffd98a", "#3a3044");
      }
    },
    (time) => drawCandleSpread(time, storyPart(0.5, 1), 0),
    (time) => drawCandleSpread(time, 1, storyPart(0, 2.5)),
    (time) => {
      drawSky(time);
      const come = storyPart(0, 1.8);
      const step = come < 1 ? Math.sin(time * 10) * 2.4 : 0;
      [[-1, 40, 136], [1, 40, 136], [-1, 80, 144], [1, 80, 144], [-1, 118, 136], [1, 118, 136]].forEach(([side, gap, y], i) => {
        const x = 160 + side * (gap + (1 - come) * 170);
        drawCandleHolder(time + i, x, y, LOOKS[(i + 1) % 7 || 3], true, { step, mouth: come === 1 ? 2 : 0 });
      });
      drawLeader(time, 160, 142, { arms: "mega", mouth: 3 });
      if (come === 1) bubble("국민이 주인이다!", 160, 98);
    },
  ],
  clear: [
    (time) => drawVenue(time, 0.35 + storyPart(0, 2.5) * 0.65),
    (time) => {
      const open = storyPart(0.5, 1.8);
      drawPalaceWindow(time, 1 - open, true);
    },
    (time) => {
      drawSky(time);
      const hit = storyPart(0.4, 0.55);
      drawBigScreen(hit === 1 ? "가결!" : "투표 결과는...", hit === 1 ? "지도자 탄핵안" : "두근두근", hit === 1 ? "#5cb987" : "#5f5299");
      drawTeam(time, 142, 44, hit === 1 ? 7 : 0);
      drawStoryCrowd(time, { top: 168, rows: 2, jump: hit === 1 ? 8 : 0, candle: true });
    },
    (time) => {
      drawSky(time);
      for (let i = 0; i < 5; i++) drawBurst(sceneAge() - i * 0.45, i);
      glow(160, 120, 100, 0.4);
      drawTeam(time, 112, 34, 5);
      drawStoryCrowd(time, { top: 145, rows: 4, scale: 0.85, jump: 6, candle: true });
      drawConfetti(time, storyPart(0.4, 1.4));
    },
    (time) => {
      drawSky(time);
      const taken = sceneAge() > 1.2;
      const shrink = 1 - storyPart(1.3, 1.9) * 0.3;
      if (taken) rect("rgb(24 18 48 / 0.5)", 0, 0, 320, 180);
      // 사진과 얼굴을 가리지 않게 뒤에서, 사진을 찍은 뒤에는 양옆에서 터집니다.
      LAST_BURSTS.forEach(([at, x, y], i) => drawBurst(sceneAge() - at, i, x, y));
      pen.save();
      pen.translate(160, 80);
      pen.rotate(-0.05 * storyPart(1.3, 1.9));
      pen.scale(shrink, shrink);
      pen.translate(-160, -80);
      if (taken) {
        round("#fffaf0", 34, 8, 252, 150, 6);
        rect("#2f2c62", 42, 16, 236, 118);
        rect("#6d5a88", 42, 104, 236, 30);
        [[78, 46], [160, 40], [242, 46]].forEach(([x, y], i) => drawBurst(0.75, i, x, y));
        label("우리가 함께한 밤", 160, 150, 12, "#3a3044");
      }
      drawTeam(taken ? 0.35 : time, 130, 42, taken ? 2.5 : 1);
      pen.restore();
      if (taken && sceneAge() < 1.45) rect(`rgb(255 255 255 / ${(1.45 - sceneAge()) * 4})`, 0, 0, 320, 180);
      if (!taken) label(sceneAge() < 0.6 ? "하나, 둘..." : "찰칵!", 160, 60, 20, "#fffaf0", "#e8485a");
    },
  ],
  fail: [
    (time) => {
      drawVenue(time, 0.3);
      rect(`rgb(24 18 48 / ${0.45 * storyPart(0.3, 2)})`, 0, 0, 320, 180);
    },
    (time) => {
      drawSky(time);
      const come = storyPart(0, 0.8);
      drawFoeCar(236 + (1 - come) * 170, 140, time, come === 1);
      if (come === 1) drawWaves(time, 172, 100, -1, "#c39bff", 130);
      drawFoe(196 + (1 - come) * 170, 148, { time, angry: true, mouth: 2 });
      if (come === 1) bubble("모두 집으로 돌아가라!", 196, 78, "#54487e", "#fffaf0");
      drawFriends(time, [[34, 146], [68, 142], [102, 146]], { slump: true });
    },
    (time) => {
      drawSky(time);
      rect("rgb(18 14 42 / 0.4)", 0, 0, 320, 180);
      [40, 88, 136, 184, 232, 280].forEach((x, i) => drawCandleHolder(time + i, x, 144 - (i % 2) * 8, LOOKS[i % 6 + 1], sceneAge() < 0.6 + i * 0.3));
      for (let i = 0; i < 12; i++) {
        const x = (time * (150 + noise(i) * 120) + noise(i + 40) * 380) % 380 - 40;
        round("rgb(215 220 250 / 0.4)", x, 26 + noise(i + 80) * 110, 20 + noise(i + 9) * 26, 2, 1);
      }
    },
    (time) => {
      drawSky(time);
      rect("rgb(18 14 42 / 0.72)", 0, 0, 320, 180);
      const wind = 1 - storyPart(0.4, 1.6);
      glow(160, 96, 60 + Math.sin(time * 7) * 4 - wind * 20, 0.6);
      drawClose(1.8, 160, 140, () => {
        drawCandleHolder(time * (1 + wind), 160, 138, LOOKS[0], true, { headband: true, mouth: wind ? 0 : 1 });
      });
    },
    (time) => {
      drawCandleSpread(time, 1, storyPart(0.4, 2.4));
      bubble("아직 끝나지 않았어요!", 160, 80);
    },
  ],
};

// ===== 숨겨진 이야기: 200만 명이 모이면 위원장이 새 지도자로 취임합니다 =====
// 어깨띠를 두른 위원장. vow는 선서하느라 손을 든 정도(0~1)입니다.
function drawNewLeader(time, x, y, vow, mouth) {
  const { shirt } = LOOKS[0];
  drawLeader(time, x, y, { mouth, arms: "hold" });
  poly("#ffcf5c", [[x - 6.5, y - 17], [x - 3.5, y - 19], [x + 6.5, y - 8], [x + 4.5, y - 5.5]]);
  for (const [side, lift] of [[-1, 0], [1, vow]]) {
    const handX = x + side * (9 + lift * 6);
    const handY = y - 9 - lift * 17;
    limb(shirt, 3.8, x + side * 6, y - 15, handX, handY + 1);
    circle(SKIN, handX, handY, 2.4);
  }
}
const secretScenes = [
  (time) => {
    drawVenue(time, 1);
    [["위원장!", 52, 0, 60], ["위원장!", 268, 0.4, 50], ["새 지도자로!", 108, 0.8, 22], ["새 지도자로!", 218, 1.1, 14]].forEach(([text, x, at, up]) => {
      const rise = storyPart(at, at + 1.4);
      if (!rise) return;
      pen.globalAlpha = Math.min(1, rise * 4);
      label(text, x, 146 - rise * up, 14, "#ffd98a", "#e8485a");
      pen.globalAlpha = 1;
    });
  },
  (time) => {
    drawDaybreak(time, 1);
    rect("#8fcf9f", 0, 124, 320, 56);
    drawFriends(time, [[60, 146], [98, 142], [222, 142], [260, 146]], { mouth: 1 });
    // 투표용지가 투표함으로 들어갑니다.
    const drop = (sceneAge() / 1.2) % 1;
    round("#fffaf0", 152, 62 + drop * 34, 16, 20, 2);
    circle("#e8485a", 160, 72 + drop * 34, 3.4);
    round("#e6e1f2", 130, 98, 60, 50, 5);
    round("#fffaf0", 126, 94, 68, 9, 4);
    round("#3a3044", 146, 96.5, 28, 3, 1.5);
    label("투표함", 160, 130, 13, "#3a3044");
  },
  (time) => {
    drawSky(time);
    const hit = storyPart(0.4, 0.55) === 1;
    drawBigScreen(hit ? "당선!" : "개표 중...", hit ? "비상대책위원장" : "두근두근", hit ? "#5cb987" : "#5f5299");
    drawTeam(time, 142, 44, hit ? 7 : 0);
    drawStoryCrowd(time, { top: 168, rows: 2, jump: hit ? 8 : 0, candle: true });
    if (hit) drawConfetti(time, storyPart(0.5, 1.2));
  },
  (time) => {
    drawDaybreak(time, 1);
    drawSunbeams(time, 160, 40, 0.7);
    // 취임식 단상과 기둥
    round("#d8cfe6", 34, 14, 252, 14, 4);
    for (const x of [44, 82, 224, 262]) round("#fffaf0", x, 26, 14, 84, 3);
    round("#d8cfe6", 26, 106, 268, 12, 4);
    round("#e6e1f2", 14, 116, 292, 14, 4);
    poly("#c13347", [[142, 106], [178, 106], [190, 130], [130, 130]]);
    label("취임식", 160, 25, 10, "#e8485a");
    drawFriends(time, [[66, 108], [100, 108], [220, 108], [254, 108]], { hop: 3, arms: "up", mouth: 2 });
    drawClose(1.4, 160, 140, () => drawNewLeader(time, 160, 117, storyPart(0.3, 0.8), 1 + Math.abs(Math.sin(time * 8)) * 2));
    drawStoryCrowd(time, { top: 146, rows: 3, jump: 6 });
    drawConfetti(time, storyPart(0.8, 1.6));
  },
  (time) => {
    drawPalaceWindow(time, 1 - storyPart(0.2, 1.4), true);
    drawClose(1.5, 160, 140, () => drawNewLeader(time, 160, 140, 0, 0));
    // 책상 위에는 그날의 확성기가 놓여 있습니다.
    round("#a9704b", 206, 128, 92, 9, 3);
    rect("#8a5f45", 212, 136, 80, 30);
    poly("#ffb454", [[236, 122], [262, 112], [262, 128], [236, 126]]);
    round("#e8485a", 228, 120, 10, 8, 2.5);
    const grow = storyPart(1.2, 1.7);
    if (grow) label("새로운 아침", 160, 46, 30 * grow, "#ffd98a", "#e8485a");
  },
];

const STORY_SCENES = {
  opening: [hallScenes.opening, campusScenes.opening, cityScenes.opening],
  clear: [hallScenes.clear, campusScenes.clear, cityScenes.clear],
  fail: [hallScenes.fail, campusScenes.fail, cityScenes.fail],
  secret: [[], [], secretScenes],
};
