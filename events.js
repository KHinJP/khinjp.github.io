// 선택 사건이 찾아왔을 때, 고르는 창이 뜨기 전에 보여 주는 짧은 장면입니다.
// 사건의 문구는 data.js의 EVENTS에, 고르는 창은 troubles.js의 openEvent에 있습니다.
// 장면은 story.js의 storyPart(from, to)와 그림을 함께 씁니다.

const EVENT_SECONDS = 2;
let incident = null; // 보여 주는 중인 사건 { id, age }

// 사건마다 [시작하고 몇 초 뒤, 소리]
const EVENT_SOUNDS = {
  hall: [[0.3, "clunk"], [0.8, "lose"]],
  tempt: [[0.2, "villain"]],
  warning: [[0.1, "alarm"], [1, "clunk"]],
  server: [[0.2, "tap"], [0.7, "bad"], [1.1, "bad"]],
  square: [[0.5, "clunk"], [1, "bad"]],
  coffee: [[0.1, "good"], [1, "pair"]],
  rain: [[0.1, "thunder"], [0.6, "wind"]],
  exam: [[0.3, "alarm"], [1.1, "bad"]],
  mic: [[0.4, "squeal"], [1.4, "clunk"]],
  bus: [[0.1, "alarm"], [0.9, "wind"]],
  interview: [[0.7, "clunk"], [1.2, "bad"]],
  papers: [[0.8, "clunk"], [1.4, "lose"]],
  network: [[0.3, "tap"], [0.6, "tap"], [0.9, "tap"], [1.2, "bad"]],
  cold: [[0.1, "wind"], [1, "wind"]],
  toilet: [[0.2, "alarm"], [1.1, "bad"]],
  riceball: [[0.1, "good"], [1, "pair"]],
  puppy: [[0.2, "good"], [0.9, "good"], [1.2, "pair"]],
  alumni: [[0.2, "good"], [1, "coin"], [1.2, "coin"]],
  busking: [[0.3, "word0"], [0.6, "word2"], [0.9, "word3"], [1.2, "pair"]],
  viral: [[0.3, "coin"], [0.7, "coin"], [1.1, "pair"]],
  visitors: [[0.2, "wind"], [1, "cheer"]],
  meteor: [[0.3, "fly"], [1.2, "pair"]],
};

function showEvent(id) {
  incident = { id, age: 0 };
  setMessage(EVENTS[id].title);
  window.scrollTo(0, 0);
  renderGame();
  padButton.focus();
}
function endIncident() {
  const { id } = incident;
  incident = null;
  renderGame();
  openEvent(id);
}
function updateIncident(dt) {
  for (const [at, name] of EVENT_SOUNDS[incident.id]) if (incident.age < at && incident.age + dt >= at) playSound(name);
  incident.age += dt;
  if (incident.age >= EVENT_SECONDS) endIncident();
}

function drawIncident(time) {
  EVENT_SCENES[incident.id](time);
  const dark = 1 - storyPart(0, 0.2);
  if (dark) rect(`rgb(24 18 48 / ${dark * 0.8})`, 0, 0, SCENE_WIDTH, SCENE_HEIGHT);
  drawCaption(`${EVENTS[incident.id].title}!`);
}

// ===== 함께 쓰는 그림 =====
// 크게 그린 휴대폰. 화면 안은 draw가 그립니다. (0, 0)이 화면의 가운데입니다.
function drawPhone(x, y, draw) {
  pen.save();
  pen.translate(x, y);
  round("#2b2636", -34, -56, 68, 112, 11);
  round("#e9f1fb", -29, -48, 58, 94, 5);
  circle("#6a64ab", 0, 51, 2.4);
  draw();
  pen.restore();
}
function drawSteam(time, x, y) {
  for (let i = 0; i < 3; i++) {
    const rise = (time * 0.8 + i / 3) % 1;
    circle(`rgb(255 255 255 / ${0.45 * (1 - rise)})`, x + Math.sin(time * 3 + i * 2) * 3, y - rise * 16, 2 + rise * 2.5);
  }
}
function drawWheel(x, y) {
  circle("#3a3044", x, y, 7);
  circle("#d8cfe6", x, y, 2.8);
}
function drawPuppy(time, x, y) {
  const wag = Math.sin(time * 22) * 3;
  oval("rgb(20 16 40 / 0.22)", x - 2, 146, 13, 2.4);
  limb("#d99a5b", 3, x - 11, y - 11, x - 16, y - 18 + wag);
  for (const leg of [-9, -4, 3, 7]) limb("#d99a5b", 3, x + leg, y - 6, x + leg, y - 1);
  round("#e8b070", x - 13, y - 15, 23, 11, 5.5);
  round("#e8485a", x + 4, y - 17, 8, 3, 1.5); // 목줄
  circle("#e8b070", x + 10, y - 21, 7.6);
  oval("#c98448", x + 4, y - 20, 2.7, 5.4);
  oval("#c98448", x + 16.4, y - 20, 2.7, 5.4);
  oval("#fffaf0", x + 11, y - 18.4, 4, 3);
  circle("#3a3044", x + 7.6, y - 22.5, 1.1);
  circle("#3a3044", x + 13.4, y - 22.5, 1.1);
  oval("#3a3044", x + 11, y - 19.6, 1.5, 1.1);
  oval("#ff8fa0", x + 11, y - 15.6, 1.4, 1.8); // 혀
}
// 놀라거나 신난 학생들
function drawReaction(time, places, happy) {
  drawFriends(time, places, happy ? { arms: "up", mouth: 2, hop: 5 } : { mouth: 2 });
}

const EVENT_SCENES = {
  // 조명이 깜빡이다가 뚝 꺼지고, 군중 속에서 휴대폰 불빛이 켜집니다.
  hall(time) {
    drawVenue(time, shownRatio);
    const age = sceneAge();
    const off = age > 0.8;
    if (off || age > 0.3 && Math.sin(age * 45) > 0) rect(`rgb(12 9 30 / ${off ? 0.82 : 0.5})`, 0, 0, 320, 180);
    if (!off) return;
    if (age < 1.3) label("뚝!", 160, 62, 30, "#ffd98a", "#3a3044");
    for (let i = 0; i < 12 * storyPart(1.1, 1.8); i++) {
      const x = 24 + i * 25;
      const y = 126 + noise(i + 5) * 22;
      circle("rgb(210 230 255 / 0.2)", x, y, 13);
      round("#eaf4ff", x - 2.5, y - 4, 5, 8, 1.5);
    }
  },
  // 상대편이 금빛 의자를 내밀며 손짓합니다.
  tempt(time) {
    drawSky(time);
    const push = storyPart(0.3, 1.1);
    drawClose(1.7, 160, 138, () => {
      const x = 118 + push * 40;
      if (push === 1) glow(x, 122, 30, 0.7);
      round("#ffcf5c", x - 9, 108, 18, 20, 5);
      round("#e8485a", x - 6.5, 111, 13, 13, 3);
      round("#ffcf5c", x - 11, 124, 22, 5, 2);
      for (const side of [-8, 8]) limb("#c99a3a", 2.4, x + side, 128, x + side, 137);
      drawFoe(104, 138, { time, mouth: 1, arms: "hold" });
      drawCharacter(208, 138, LOOKS[run.members[1].look], { time, mouth: push === 1 ? 2 : 0 });
    });
    if (push === 1) {
      bubble("좋은 자리 줄게~", 84, 62, "#54487e", "#fffaf0");
      label("?!", 242, 66, 20, "#ffd98a", "#3a3044");
    }
  },
  // 커다란 봉투가 날아와 경고장이 튀어나옵니다.
  warning(time) {
    drawSky(time);
    drawReaction(time, [[44, 142], [80, 148], [240, 148], [276, 142]]);
    const land = storyPart(0, 0.5);
    const out = storyPart(0.6, 1);
    pen.save();
    pen.translate(160 + (1 - land) * 200, 104 - (1 - land) * 80);
    pen.rotate((1 - land) * 4);
    round("#e6d8c8", -48, -22, 96, 62, 5);
    if (out) {
      round("#fffaf0", -38, -8 - out * 66, 76, 74, 4);
      label("경고장", 0, 14 - out * 66, 17, "#3a3044");
      for (let i = 0; i < 3; i++) round("#d5cbd9", -27, 22 + i * 7 - out * 66, 54 - i * 9, 2.6, 1.3);
    }
    poly("#fffaf0", [[-48, 2], [0, 28], [48, 2], [48, 40], [-48, 40]]);
    pen.restore();
    if (out === 1) {
      const stamp = 1 + (1 - storyPart(1, 1.2)) * 1.5;
      pen.save();
      pen.translate(184, 74);
      pen.rotate(-0.25);
      pen.scale(stamp, stamp);
      circle("#e8485a", 0, 0, 14);
      circle("#fffaf0", 0, 0, 11.5);
      label("징계", 0, 4, 10, "#e8485a");
      pen.restore();
    }
  },
  // 생중계 화면이 지직거리다가 멈춥니다.
  server(time) {
    drawSky(time);
    const down = sceneAge() > 0.7;
    drawBigScreen(down ? "접속 마비" : "LIVE", down ? "잠시 뒤에 다시 시도하세요" : "전국 생중계 중", down ? "#3a3044" : "#e8485a");
    if (down) {
      for (let i = 0; i < 9; i++) {
        const on = noise(Math.floor(time * 14) + i * 7);
        rect(`rgb(${i % 2 ? "143 201 255" : "255 143 160"} / 0.35)`, 72 + on * 60, 22 + i * 7.4, 40 + on * 76, 2.4);
      }
    }
    drawReaction(time, [[60, 146], [110, 150], [210, 150], [260, 146]]);
    if (down) for (const x of [60, 110, 210, 260]) label("!", x, 107, 15, "#ff7d92", "#3a3044");
  },
  // 울타리가 광장을 막고 팻말이 떨어집니다.
  square(time) {
    drawSky(time);
    drawFriends(time, [[60, 122], [106, 118], [214, 118], [260, 122]], { mouth: 2, angry: sceneAge() > 1 });
    drawLeader(time, 160, 120, { mouth: 2, angry: sceneAge() > 1 });
    const shut = storyPart(0.1, 0.6);
    for (const side of [-1, 1]) {
      const x = 160 + side * (1 - shut) * 180;
      const left = side < 0 ? x - 164 : x;
      for (let i = 0; i < 6; i++) {
        round("#fffaf0", left + 6 + i * 27, 116, 5, 42, 2);
        poly(i % 2 ? "#ffc45c" : "#e8485a", [[left + i * 27.3, 124], [left + i * 27.3 + 27.3, 124], [left + i * 27.3 + 27.3, 134], [left + i * 27.3, 134]]);
      }
      round("#d8cfe6", left, 144, 164, 5, 2);
    }
    const fall = storyPart(0.7, 1);
    if (fall) {
      pen.save();
      pen.translate(160, 116 - (1 - fall) * 120);
      pen.rotate(Math.sin(sceneAge() * 18) * 0.08 * (1 - storyPart(1, 1.8)));
      round("#e8485a", -46, -20, 92, 36, 7);
      round("#fffaf0", -43, -17, 86, 30, 5);
      label("사용 금지", 0, 4, 16, "#e8485a");
      pen.restore();
    }
  },
  // 커피차가 들어와 멈추고 모두 뛰며 반깁니다.
  coffee(time) {
    drawSky(time);
    const come = storyPart(0, 0.9);
    const x = 160 + (1 - come) * 230;
    const bounce = come < 1 ? Math.abs(Math.sin(time * 14)) * 1.5 : 0;
    oval("rgb(20 16 40 / 0.25)", x, 142, 62, 5);
    round("#c98f63", x - 56, 78 - bounce, 112, 58, 9);
    round("#fffaf0", x - 42, 92 - bounce, 66, 25, 4);
    for (let i = 0; i < 7; i++) round(i % 2 ? "#fffaf0" : "#e8485a", x - 48 + i * 11.2, 84 - bounce, 11.2, 11, [0, 0, 5, 5]);
    round("#cfe0f5", x - 54 + 86, 88 - bounce, 20, 18, 4);
    round("#fffaf0", x - 24, 60 - bounce, 48, 17, 7);
    label("커피차", x, 72.6 - bounce, 12, "#8a5f45");
    for (let i = 0; i < 4; i++) {
      round("#a9704b", x - 34 + i * 15, 104 - bounce, 8, 11, 2);
      round("#fffaf0", x - 35 + i * 15, 102 - bounce, 10, 3, 1.5);
      drawSteam(time + i, x - 30 + i * 15, 99);
    }
    for (const wheel of [-32, 32]) drawWheel(x + wheel, 137);
    drawReaction(time, [[36, 146], [70, 152], [250, 152], [286, 146]], come === 1);
    if (come === 1) for (const [heart, y] of [[36, 96], [286, 96]]) label("♥", heart, y - (time * 12) % 9, 14, "#ff7d92");
  },
  // 먹구름이 몰려와 비가 쏟아집니다.
  rain(time) {
    drawVenue(time, shownRatio);
    drawClouds(time, storyPart(0, 0.7));
    drawRain(time, 1.6 * storyPart(0.4, 1));
    if (sceneAge() > 0.1 && sceneAge() < 0.25) drawBolt();
    for (let i = 0; i < 10 && sceneAge() > 0.9; i++) {
      const drop = (time * 2 + noise(i)) % 1;
      pen.strokeStyle = `rgb(200 220 255 / ${1 - drop})`;
      pen.lineWidth = 1.2;
      pen.beginPath();
      pen.ellipse(20 + i * 31, 134 + noise(i + 4) * 18, drop * 9, drop * 3, 0, 0, Math.PI * 2);
      pen.stroke();
    }
  },
  // 휴대폰에 시험 공지가 뜨고 모두 책을 떠올립니다.
  exam(time) {
    drawSky(time);
    const rise = storyPart(0, 0.4);
    const shake = sceneAge() > 0.3 && sceneAge() < 0.8 ? Math.sin(time * 60) * 2 : 0;
    drawReaction(time, [[48, 144], [88, 150], [232, 150], [272, 144]]);
    drawPhone(160 + shake, 86 + (1 - rise) * 150, () => {
      const pop = storyPart(0.4, 0.7);
      round("#5f72ad", -29, -48, 58, 13, [5, 5, 0, 0]);
      label("공지", 0, -38.4, 9, "#fffaf0");
      if (!pop) return;
      pen.scale(pop, pop);
      round("#fffaf0", -25, -28, 50, 62, 4);
      label("내일 1교시", 0, -13, 9, "#3a3044");
      label("쪽지", 0, 7, 16, "#e8485a");
      label("시험", 0, 25, 16, "#e8485a");
    });
    if (sceneAge() > 1) for (const x of [48, 88, 232, 272]) {
      round("#5cb987", x - 9, 88, 18, 13, 2);
      round("#fffaf0", x - 7.5, 89.5, 7, 10, 1);
      round("#fffaf0", x + 0.5, 89.5, 7, 10, 1);
    }
  },
  // 마이크에서 삐 소리가 나고 연기가 피어오릅니다.
  mic(time) {
    drawSky(time);
    const broken = sceneAge() > 0.4;
    drawClose(1.8, 160, 140, () => {
      drawLeader(time, 146, 140, { mouth: broken ? 0 : 3, angry: broken });
      limb("#4a4f74", 2.4, 172, 140, 172, 115);
      limb("#4a4f74", 2.4, 164, 140, 180, 140);
      limb("#e6e1f2", 5, 172, 115, 166, 108);
      circle("#3a3560", 165, 107, 5.4);
      if (!broken) return;
      for (let i = 0; i < 4; i++) {
        const go = (time * 1.4 + i / 4) % 1;
        circle(`rgb(90 84 110 / ${0.7 * (1 - go)})`, 166 + Math.sin(time * 4 + i) * 3, 102 - go * 24, 3 + go * 5);
      }
      if (Math.sin(time * 30) > 0) star(165, 107, 6.5, "#ffe27a");
    });
    if (!broken) return;
    pen.strokeStyle = "#ff8fa0";
    pen.lineWidth = 3;
    pen.lineJoin = "round";
    for (const side of [-1, 1]) {
      pen.beginPath();
      for (let i = 0; i < 9; i++) pen.lineTo(172 + side * (50 + i * 9), 42 + (i % 2 ? 9 : -9) * Math.sin(time * 40 + i));
      pen.stroke();
    }
    label("삐이이이-", 172, 48, 20, "#ff8fa0", "#3a3044");
  },
  // 막차가 떠나고 학생들이 뒤쫓습니다.
  bus(time) {
    drawSky(time);
    limb("#d8cfe6", 3, 62, 142, 62, 84);
    round("#5f72ad", 44, 72, 36, 17, 5);
    label("막차", 62, 84.6, 11, "#fffaf0");
    const go = storyPart(0.6, 2);
    drawBus(150 + go * 210, 138, "#5cb987", "막차", 1, time);
    for (let i = 0; i < 4 && go; i++) {
      const puff = (time * 1.6 + i / 4) % 1;
      circle(`rgb(230 230 245 / ${0.5 * (1 - puff)})`, 108 + go * 210 - puff * 26, 132 - puff * 8, 3 + puff * 5);
    }
    const run2 = storyPart(0.7, 2) * 120;
    const step = go ? Math.sin(time * 16) * 2.6 : 0;
    drawFriends(time, [[96 + run2, 148], [66 + run2 * 0.9, 152], [34 + run2 * 0.8, 146]], { arms: go ? "up" : undefined, step, mouth: 2 });
    if (go > 0.1) bubble("잠깐만요!", 96 + run2, 104);
  },
  // 인터뷰 필름이 가위에 싹둑 잘려 나갑니다.
  interview(time) {
    drawSky(time);
    rect("rgb(24 18 48 / 0.45)", 0, 0, 320, 180);
    const cut = storyPart(0.7, 1.1);
    for (const [index, line] of ["우리는", "싸우지 말고", "함께하자"].entries()) {
      const middle = index === 1;
      pen.save();
      pen.translate(160 + (index - 1) * (92 + cut * 5), 84 + (middle ? cut * 14 + storyPart(1.1, 2) * 130 : 0));
      pen.rotate(middle ? cut * 0.5 : (index - 1) * cut * 0.06);
      rect("#2b2636", -46, -38, 92, 76);
      for (let i = 0; i < 7; i++) for (const y of [-35, 30]) round("#fffaf0", -42 + i * 13, y, 7, 5, 1.5);
      rect("#6f79bd", -41, -26, 82, 52);
      pen.save();
      pen.beginPath();
      pen.rect(-41, -26, 82, 52);
      pen.clip();
      drawLeader(time, 0, 30, { mouth: 2 });
      pen.restore();
      label(line, 0, -13, 11, "#fffaf0", "#3a3044");
      pen.restore();
    }
    // 가위
    const snip = sceneAge() < 1.1 ? Math.abs(Math.sin(sceneAge() * 9)) * 0.5 : 0.15;
    for (const [x, delay] of [[114, 0], [206, 0.1]]) {
      const y = 170 - storyPart(delay, 0.6 + delay) * 60 + storyPart(1.2, 1.7) * 90;
      for (const side of [-1, 1]) {
        pen.save();
        pen.translate(x, y);
        pen.rotate(side * snip);
        poly("#e6e1f2", [[-2.5, 0], [2.5, 0], [0, -46]]);
        pen.strokeStyle = "#e8485a";
        pen.lineWidth = 3.4;
        pen.beginPath();
        pen.arc(side * -5, 11, 6, 0, Math.PI * 2);
        pen.stroke();
        pen.restore();
      }
    }
    if (cut) label("싹둑!", 160, 36, 22, "#ffd98a", "#3a3044");
  },
  // 검은 그림자가 서명지 상자를 들고 달아납니다.
  papers(time) {
    drawSky(time);
    rect("rgb(18 14 42 / 0.45)", 0, 0, 320, 180);
    poly("rgb(255 236 180 / 0.25)", [[146, 0], [174, 0], [216, 148], [104, 148]]);
    const come = storyPart(0, 0.7);
    const leave = storyPart(1, 1.9);
    const x = 350 - come * 154 + leave * 170;
    round("#a9704b", 118, 124, 84, 7, 3);
    for (const leg of [126, 194]) limb("#8a5f45", 4, leg, 130, leg, 148);
    const box = (boxX, boxY) => {
      round("#c98f63", boxX - 21, boxY - 24, 42, 24, 3);
      round("#fffaf0", boxX - 16, boxY - 29, 32, 9, 1.5);
      label("서명지", boxX, boxY - 7, 10, "#fffaf0");
    };
    drawCharacter(x, 148, VILLAIN, { time, cap: true, angry: true, arms: "hold", step: come < 1 || leave ? Math.sin(time * 16) * 2.6 : 0 });
    if (sceneAge() > 0.9) box(x - 4, 140);
    else box(160, 124);
    if (sceneAge() > 1.1) {
      drawPapers(time, x - 20, 124, 0.6);
      drawFriends(time, [[52, 148]], { mouth: 2, arms: "up" });
      bubble("앗, 서명지!", 56, 102);
    }
  },
  // 휴대폰의 신호 막대가 하나씩 꺼집니다.
  network(time) {
    drawSky(time);
    drawFriends(time, [[42, 142], [82, 150], [238, 150], [278, 142]], { arms: "up", mouth: 2 });
    drawPhone(160, 82, () => {
      const left = 4 - Math.floor(Math.max(0, sceneAge()) / 0.3);
      for (let i = 0; i < 4; i++) round(i < left ? "#5cb987" : "#cfd6e4", -22 + i * 11.5, 10 - i * 11, 9, 12 + i * 11, 2);
      if (left > 0) return;
      limb("#e8485a", 6, -15, -20, 15, 12);
      limb("#e8485a", 6, 15, -20, -15, 12);
      label("신호 없음", 0, 38, 11, "#e8485a");
    });
    if (sceneAge() > 1.2) for (const x of [42, 82, 238, 278]) label("?", x, 98, 17, "#ffd98a", "#3a3044");
  },
  // 온도계가 뚝 떨어지고 눈보라에 모두 떱니다.
  cold(time) {
    drawSky(time);
    const chill = storyPart(0.1, 1.2);
    const shiver = Math.sin(time * 55) * 1.3 * chill;
    [[52, 144], [96, 150], [140, 144], [184, 150]].forEach(([x, y], i) => {
      drawCandleHolder(time + i, x + shiver * (i % 2 ? 1 : -1), y, LOOKS[i + 1], true, { slump: chill > 0.6 });
      if (chill > 0.6) drawSteam(time + i, x - 8, y - 22);
    });
    rect(`rgb(120 180 255 / ${0.28 * chill})`, 0, 0, 320, 180);
    round("#fffaf0", 244, 30, 24, 96, 12);
    circle("#fffaf0", 256, 126, 18);
    circle(chill > 0.6 ? "#5b9be0" : "#e8485a", 256, 126, 12);
    const high = 66 - chill * 56;
    round(chill > 0.6 ? "#5b9be0" : "#e8485a", 251, 118 - high, 10, high + 6, 5);
    label(`${Math.round(6 - chill * 18)}도`, 256, 24, 15, "#fffaf0", "#3a3560");
    for (let i = 0; i < 60 * chill; i++) {
      const fall = (time * (0.7 + noise(i) * 0.6) + noise(i + 30)) % 1;
      circle("rgb(255 255 255 / 0.85)", (noise(i + 90) * 420 - fall * 100 + 320) % 340 - 10, fall * 190 - 5, 1 + noise(i + 8) * 1.4);
    }
  },
  // 화장실 앞에 줄이 끝없이 늘어나고 모두 발을 동동 구릅니다.
  toilet(time) {
    drawSky(time);
    round("#5b9be0", 20, 70, 44, 72, 5);
    round("#8fc9ff", 25, 82, 34, 60, 3);
    round("#fffaf0", 22, 62, 40, 13, 4);
    label("화장실", 42, 72, 9.5, "#3a3560");
    circle("#e8485a", 53, 112, 3);
    round("#e8485a", 32, 90, 20, 9, 3);
    label("사용 중", 42, 96.8, 5.6, "#fffaf0");
    const count = Math.ceil(11 * storyPart(0.1, 1.5));
    for (let i = count - 1; i >= 0; i--) {
      const back = i >= 6; // 줄이 꺾여 뒤로 이어집니다.
      const x = back ? 262 - (i - 6) * 34 : 88 + i * 35;
      const y = back ? 112 : 148;
      const fidget = Math.sin(time * 18 + i);
      drawCharacter(x + fidget * 1.2, y, LOOKS[i % 6 + 1], { time: time + i, step: fidget * 2.4, slump: i % 3 === 0, angry: i % 3 === 1, arms: "hold" });
    }
    if (sceneAge() > 1) bubble("급해요!", 88, 104);
  },
  // 시장 상인이 주먹밥 수레를 밀고 옵니다.
  riceball(time) {
    drawSky(time);
    const come = storyPart(0, 0.9);
    const x = 160 - (1 - come) * 240;
    const step = come < 1 ? Math.sin(time * 12) * 2.4 : 0;
    drawCharacter(x - 58, 144, LOOKS[5], { time, step, mouth: 2 });
    round("#5cb987", x - 65, 127, 14, 14, 3); // 앞치마
    round("#fffaf0", x - 68, 104, 20, 5, 2); // 머릿수건
    round("#a9704b", x - 46, 116, 92, 20, 4);
    limb("#8a5f45", 3, x - 46, 120, x - 54, 126);
    for (const wheel of [-28, 28]) drawWheel(x + wheel, 140);
    for (let i = 0; i < 9; i++) {
      const upper = i >= 5;
      const ballX = x - 34 + (upper ? (i - 5) * 17 + 8 : i * 17);
      const ballY = upper ? 101 : 114;
      pen.lineJoin = "round";
      circle("#fffaf0", ballX, ballY - 5, 7);
      round("#fffaf0", ballX - 9, ballY - 7, 18, 10, 5);
      round("#3a3044", ballX - 4, ballY - 4, 8, 7, 1);
    }
    for (let i = 0; i < 3; i++) drawSteam(time + i, x - 26 + i * 26, 88);
    drawReaction(time, [[250, 150], [286, 144]], come === 1);
    if (come === 1) label("♥", 268, 96 - (time * 12) % 9, 15, "#ff7d92");
  },
  // 강아지가 뛰어와 꼬리를 흔듭니다.
  puppy(time) {
    drawSky(time);
    const come = storyPart(0, 1);
    drawFriends(time, [[44, 140], [84, 148], [238, 148], [278, 140]], come === 1 ? { arms: "up", mouth: 2, hop: 4 } : { mouth: 2 });
    drawClose(2, 160, 146, () => drawPuppy(time, 160 - (1 - come) * 130, 146 - Math.abs(Math.sin(time * 12)) * (come < 1 ? 5 : 1)));
    if (come < 1) return;
    bubble("멍멍!", 160, 66);
    for (const [x, y] of [[112, 80], [212, 76]]) label("♥", x, y - (time * 12) % 9, 15, "#ff7d92");
  },
  // 선배가 걸어와 두툼한 봉투를 건넵니다.
  alumni(time) {
    drawSky(time);
    const come = storyPart(0, 0.8);
    const give = storyPart(0.8, 1.2);
    drawClose(1.8, 160, 142, () => {
      drawCharacter(118 - (1 - come) * 90, 142, LOOKS[3], { time, mouth: 1, arms: "hold", step: come < 1 ? Math.sin(time * 12) * 2.4 : 0 });
      drawLeader(time, 200, 142, give === 1 ? { arms: "up", mouth: 2 } : { mouth: 1 });
      if (come < 1) return;
      const x = 134 + give * 32;
      round("#fffaf0", x - 13, 118, 26, 16, 2.5);
      poly("#e6d8c8", [[x - 12, 119], [x + 12, 119], [x, 127]]);
      circle("#e8485a", x, 127, 2.6);
      if (give === 1) for (let i = 0; i < 4; i++) star(x - 21 + i * 14, 110 - Math.sin(time * 5 + i * 2) * 4, 3, "#ffe27a");
    });
    if (come === 1) bubble("후배님들, 힘내요!", 86, 48);
  },
  // 거리 악사가 조명 아래에서 기타를 칩니다.
  busking(time) {
    drawSky(time);
    const on = storyPart(0, 0.4);
    poly(`rgb(255 236 180 / ${0.28 * on})`, [[146, 0], [174, 0], [222, 150], [98, 150]]);
    drawReaction(time, [[40, 144], [78, 150], [242, 150], [280, 144]], sceneAge() > 0.8);
    drawClose(1.9, 160, 146, () => {
      drawCharacter(160, 146, LOOKS[4], { time, arms: "hold", mouth: 1 + Math.abs(Math.sin(time * 6)) * 1.5 });
      pen.save();
      pen.translate(159, 134);
      pen.rotate(-0.35);
      limb("#8a5f45", 2.6, 4, 0, 24, 0);
      round("#5a3d2e", 22, -2.4, 6, 4.8, 1.2);
      circle("#e0a15c", -4, 0, 6.4);
      circle("#e0a15c", 3, 0, 5);
      circle("#5a3d2e", -0.5, 0, 2.1);
      pen.restore();
      circle(SKIN, 157 + Math.sin(time * 16) * 1.4, 134, 2.3); // 줄을 튕기는 손
    });
    for (let i = 0; i < 5; i++) {
      const rise = (time * 0.6 + i / 5) % 1;
      label("♪", 100 + i * 30 + Math.sin(time * 3 + i) * 5, 92 - rise * 54, 15, `rgb(255 217 138 / ${1 - rise})`);
    }
  },
  // 휴대폰 속 영상의 조회수가 빠르게 올라갑니다.
  viral(time) {
    drawSky(time);
    const up = storyPart(0.2, 1.4);
    drawReaction(time, [[46, 144], [86, 150], [234, 150], [274, 144]], up === 1);
    drawPhone(160, 84, () => {
      rect("#5f72ad", -29, -48, 58, 56);
      pen.save();
      pen.beginPath();
      pen.rect(-29, -48, 58, 56);
      pen.clip();
      drawLeader(time, 0, 10, { arms: "mega", mouth: 2 });
      pen.restore();
      label("조회수", 0, 21, 8.5, "#6a64ab");
      label(`${Math.floor(up * up * 100)}만`, 0, 38, 16, "#e8485a");
    });
    for (let i = 0; i < 8 * up; i++) {
      const rise = (time * 0.7 + noise(i)) % 1;
      label("♥", 206 + noise(i + 9) * 44, 120 - rise * 96, 11 + noise(i + 3) * 7, `rgb(255 125 146 / ${1 - rise})`);
    }
  },
  // 버스 두 대가 들어오고 모두 반깁니다.
  visitors(time) {
    drawSky(time);
    const come = storyPart(0, 1);
    drawBus(226 + (1 - come) * 240, 116, "#5b9be0", "함께", -1, come < 1 ? time : 0);
    drawBus(126 + (1 - come) * 300, 124, "#5cb987", "응원", -1, come < 1 ? time : 0);
    drawReaction(time, [[36, 150], [76, 156], [118, 158], [202, 158], [244, 156], [284, 150]], come === 1);
    if (come === 1) bubble("우리도 왔어요!", 160, 56);
  },
  // 별똥별이 쏟아지고 모두 하늘을 봅니다.
  meteor(time) {
    drawSky(time);
    for (let i = 0; i < 9; i++) {
      const fall = (sceneAge() * 0.9 + noise(i + 3)) % 1;
      const x = 60 + noise(i + 11) * 290 - fall * 130;
      const y = fall * 92 - 6;
      limb(`rgb(255 240 190 / ${0.55 * (1 - fall)})`, 1.8, x + 26, y - 18, x, y);
      star(x, y, 4.2 * (1 - fall * 0.5), "#fff3c4");
    }
    drawFriends(time, [[52, 146], [100, 152], [220, 152], [268, 146]], { arms: "up", mouth: 2 });
    drawLeader(time, 160, 150, { arms: "up", mouth: 2 });
    if (sceneAge() > 1) for (const x of [52, 268]) label("와아!", x, 98, 14, "#ffd98a", "#3a3044");
  },
};
