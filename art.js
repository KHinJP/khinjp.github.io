// 그림에 관한 모든 것. 단상과 광장, 임원들의 활동, 모인 사람들, 시작 화면의 배경을 그립니다.
// 게임 그림의 좌표는 가로 320, 세로 180을 기준으로 합니다.
const SCENE_WIDTH = 320;
const SCENE_HEIGHT = 180;
const scene = document.getElementById("scene");
let pen = scene.getContext("2d"); // 군중 그림을 미리 만들 때만 잠깐 바뀝니다.
pen.scale(scene.width / SCENE_WIDTH, scene.height / SCENE_HEIGHT);

// ===== 기본 도구 =====
// 창 크기가 바뀌어도 같은 그림이 나오도록 번호로 만드는 난수입니다.
function noise(n) {
  const value = Math.sin(n * 127.1 + 11.7) * 43758.5453;
  return value - Math.floor(value);
}
function rect(color, x, y, w, h) {
  pen.fillStyle = color;
  pen.fillRect(x, y, w, h);
}
function round(color, x, y, w, h, radius = 4) {
  pen.fillStyle = color;
  pen.beginPath();
  pen.roundRect(x, y, w, h, radius);
  pen.fill();
}
function poly(color, points) {
  pen.fillStyle = color;
  pen.beginPath();
  points.forEach(([x, y]) => pen.lineTo(x, y));
  pen.fill();
}
function circle(color, x, y, radius) { oval(color, x, y, radius, radius); }
function oval(color, x, y, radiusX, radiusY) {
  pen.fillStyle = color;
  pen.beginPath();
  pen.ellipse(x, y, radiusX, radiusY, 0, 0, Math.PI * 2);
  pen.fill();
}
// 끝이 둥근 선. 팔과 다리, 기둥에 씁니다.
function limb(color, width, fromX, fromY, toX, toY) {
  pen.strokeStyle = color;
  pen.lineWidth = width;
  pen.lineCap = "round";
  pen.beginPath();
  pen.moveTo(fromX, fromY);
  pen.lineTo(toX, toY);
  pen.stroke();
}
function star(x, y, radius, color) {
  poly(color, Array.from({ length: 16 }, (_, i) => {
    const size = i % 2 ? radius * 0.45 : radius;
    return [x + Math.cos(i * Math.PI / 8) * size, y + Math.sin(i * Math.PI / 8) * size];
  }));
}
function glow(x, y, radius, alpha) {
  const light = pen.createRadialGradient(x, y, 0, x, y, radius);
  light.addColorStop(0, `rgb(255 190 110 / ${alpha})`);
  light.addColorStop(1, "rgb(255 160 80 / 0)");
  pen.fillStyle = light;
  pen.fillRect(x - radius, y - radius, radius * 2, radius * 2);
}
// (x, y)는 심지의 끝입니다.
function drawFlame(x, y, size, time) {
  const drop = (color, wide, tall, tip) => {
    pen.fillStyle = color;
    pen.beginPath();
    pen.moveTo(x + tip, y - tall * size);
    pen.quadraticCurveTo(x + wide * 1.5 * size, y - 1.5 * size, x, y);
    pen.quadraticCurveTo(x - wide * 1.5 * size, y - 1.5 * size, x + tip, y - tall * size);
    pen.fill();
  };
  const sway = Math.sin(time * 9) * size;
  drop("#ff9a3c", 3.4, 12, sway);
  drop("#fff0b8", 1.7, 7, sway * 0.5);
}
function setFont(size) { pen.font = `${size}px "Jua", "Malgun Gothic", sans-serif`; }
function label(text, x, y, size, color, outline, align = "center") {
  setFont(size);
  pen.textAlign = align;
  if (outline) {
    pen.strokeStyle = outline;
    pen.lineWidth = size / 4;
    pen.lineJoin = "round";
    pen.strokeText(text, x, y);
  }
  pen.fillStyle = color;
  pen.fillText(text, x, y);
}
// (x, y)는 말풍선 꼬리의 끝입니다. 그림 밖으로 나가지 않게 옆으로 밀어 줍니다.
function bubble(text, x, y, back = "#fffaf0", color = "#3a3347") {
  setFont(10);
  const width = pen.measureText(text).width + 16;
  const left = Math.max(3, Math.min(SCENE_WIDTH - width - 3, x - width / 2));
  round(back, left, y - 21, width, 17, 8.5);
  poly(back, [[x - 3.5, y - 5], [x + 3.5, y - 5], [x, y]]);
  label(text, left + width / 2, y - 9, 10, color);
}

// ===== 사람 =====
const SKIN = "#ffdcc0";
const LOOKS = [
  { hair: "#3a3044", shirt: "#e8485a", style: 0 }, { hair: "#7a4c33", shirt: "#4f9bd9", style: 1 },
  { hair: "#2f2d40", shirt: "#5cb987", style: 0 }, { hair: "#c98445", shirt: "#f2b04b", style: 2 },
  { hair: "#54407a", shirt: "#a98be0", style: 1 }, { hair: "#363c48", shirt: "#efe6d6", style: 0 },
  { hair: "#8a4242", shirt: "#7089c4", style: 2 },
];
const VILLAIN = { hair: "#2b2636", shirt: "#6a5f86", style: 0 };
// 0시의 결전 상대. 스테이지 순서대로 학생회장, 탄핵 추진단, 지도자 홍보단입니다.
const FOES = [
  { hair: "#2b2636", shirt: "#7b4fa3", style: 0, tie: "#ffcf5c", glasses: "#cfe0f5" },
  { hair: "#5a5468", shirt: "#33446e", style: 0, tie: "#c9d3ee", hat: "#27355a" },
  { hair: "#4a2f2f", shirt: "#2f2b3a", style: 0, tie: "#e8485a", glasses: "#17141f" },
];

// (x, y)는 두 발 사이의 바닥 위치입니다.
// arms: up(번쩍), mega(확성기), hold(앞으로 모음), 없으면 내린 팔
function drawCharacter(x, y, look, options = {}) {
  const { time = 0, step = 0, arms } = options;
  oval("rgb(20 16 40 / 0.22)", x, y, 9, 2.4);
  round("#4a4f74", x - 5, y - 8, 4.4, 7.5 - Math.max(0, step), 2);
  round("#4a4f74", x + 0.6, y - 8, 4.4, 7.5 - Math.max(0, -step), 2);
  oval("#fffaf0", x - 3.2, y - 1 - Math.max(0, step), 3.2, 1.7);
  oval("#fffaf0", x + 3.2, y - 1 - Math.max(0, -step), 3.2, 1.7);
  if (look.style === 1) round(look.hair, x - 10, y - 32, 20, 20, 8); // 긴 머리
  round(look.shirt, x - 7, y - 19, 14, 14, 5.5);
  if (arms === "up") {
    const wave = Math.sin(time * 10) * 1.5;
    limb(look.shirt, 4, x - 6, y - 15, x - 10, y - 20 + wave);
    limb(look.shirt, 4, x + 6, y - 15, x + 10, y - 20 - wave);
    circle(SKIN, x - 11.5, y - 24 + wave, 2.4);
    circle(SKIN, x + 11.5, y - 24 - wave, 2.4);
  } else if (!arms) {
    const swing = step * 0.8;
    limb(look.shirt, 3.6, x - 6.6, y - 15, x - 9, y - 11 + swing);
    limb(look.shirt, 3.6, x + 6.6, y - 15, x + 9, y - 11 - swing);
    circle(SKIN, x - 9.4, y - 9 + swing, 2);
    circle(SKIN, x + 9.4, y - 9 - swing, 2);
  }
  const head = y + (options.slump ? 2 : 0);
  if (look.style === 2) circle(look.hair, x, head - 38.5, 4.6); // 올린 머리
  round(look.hair, x - 10, head - 37, 20, 17, 9);
  round(SKIN, x - 8.6, head - 33, 17.2, 15.5, 7.4);
  // 앞머리
  pen.fillStyle = look.hair;
  pen.beginPath();
  pen.moveTo(x - 9, head - 27);
  pen.quadraticCurveTo(x - 9, head - 36, x, head - 36);
  pen.quadraticCurveTo(x + 9, head - 36, x + 9, head - 27);
  pen.quadraticCurveTo(x + 6, head - 31, x + 1, head - 31);
  pen.quadraticCurveTo(x - 6, head - 30.5, x - 9, head - 27);
  pen.fill();
  const blink = (time * 0.37 + x * 0.13) % 1 < 0.04;
  const eye = blink || options.slump ? 0.5 : 1.9;
  oval("#3a3044", x - 3.8, head - 25, 1.3, eye);
  oval("#3a3044", x + 3.8, head - 25, 1.3, eye);
  oval("rgb(255 130 120 / 0.45)", x - 6, head - 21.8, 1.8, 1.2);
  oval("rgb(255 130 120 / 0.45)", x + 6, head - 21.8, 1.8, 1.2);
  if (options.mouth) oval("#b5333f", x, head - 21, 1.9, 0.5 + options.mouth * 0.6);
  else if (options.angry) limb("#b5333f", 1, x - 1.5, head - 20.6, x + 1.5, head - 20.6);
  else {
    pen.strokeStyle = "#a35a50";
    pen.lineWidth = 0.9;
    pen.beginPath();
    pen.arc(x, head - 22.4, 1.7, 0.3, Math.PI - 0.3);
    pen.stroke();
  }
  if (options.angry) {
    limb("#3a3044", 1.2, x - 6, head - 29.4, x - 2.4, head - 27.8);
    limb("#3a3044", 1.2, x + 6, head - 29.4, x + 2.4, head - 27.8);
  }
  if (options.cap) {
    round("#453c5e", x - 10, head - 38.5, 20, 9, [8, 8, 2, 2]);
    round("#2f2842", x - 12, head - 31.5, 24, 2.8, 1.4);
  }
  if (options.headband) {
    round("#e8485a", x - 9.6, head - 32.4, 19.2, 3.6, 1.6);
    for (const side of [-3, 0, 3]) round("#fffaf0", x + side - 0.9, head - 31.5, 1.8, 1.8, 0.4); // 머리띠에 쓴 글씨
    limb("#e8485a", 1.8, x + 9.6, head - 30.6, x + 14, head - 29 + Math.sin(time * 6) * 1.4);
  }
  if (arms === "mega") {
    limb(look.shirt, 4, x + 6, y - 15, x + 10, y - 18);
    poly("#ffc45c", [[x + 10, y - 23], [x + 21, y - 28], [x + 21, y - 13], [x + 10, y - 18]]);
    oval("#e8485a", x + 21, y - 20.5, 2.2, 7.8);
    circle(SKIN, x + 11, y - 18.5, 2.4);
    const lift = Math.sin(time * 8);
    limb(look.shirt, 4, x - 6, y - 15, x - 10, y - 19 + lift);
    circle(SKIN, x - 11.5, y - 22.5 + lift, 2.4);
  } else if (arms === "hold") {
    limb(look.shirt, 3.8, x - 6, y - 15, x - 7, y - 11);
    limb(look.shirt, 3.8, x + 6, y - 15, x + 7, y - 11);
  }
}

// 결전 상대. follower이면 함께 온 사람이라 안경과 모자가 없습니다.
function drawFoe(x, y, options = {}, follower = false, stage = run.stage) {
  const look = FOES[stage - 1];
  drawCharacter(x, y, follower ? { ...look, hair: VILLAIN.hair } : look, options);
  const head = y + (options.slump ? 2 : 0);
  poly("#fffaf0", [[x - 3.6, y - 18.5], [x + 3.6, y - 18.5], [x, y - 11]]);
  poly(look.tie, [[x - 1.3, y - 18], [x + 1.3, y - 18], [x + 2, y - 10], [x, y - 7.5], [x - 2, y - 10]]);
  if (follower) return;
  if (look.glasses) {
    limb("#17141f", 1, x - 8, head - 25.5, x + 8, head - 25.5);
    for (const side of [-1, 1]) {
      round("#17141f", x + side * 4 - 3.4, head - 28, 6.8, 5.6, 2.2);
      if (stage === 1) round(look.glasses, x + side * 4 - 2.5, head - 27.1, 5, 3.8, 1.6);
      if (stage === 1) circle("#3a3044", x + side * 4, head - 25.2, 1);
      else limb("#8f8ab8", 0.8, x + side * 4 - 1.6, head - 26.6, x + side * 4 + 0.4, head - 26.6);
    }
  }
  if (look.hat) {
    round(look.hat, x - 9, head - 42, 18, 11, [7, 7, 2, 2]);
    rect(look.tie, x - 9, head - 34.5, 18, 2);
    round(look.hat, x - 14, head - 33, 28, 3, 1.5);
  }
}

// ===== 광장의 움직임 =====
const PODIUM = { x: 160, top: 90, half: 46 };
const HOMES = [[160, 90], [112, 117], [208, 117], [88, 121], [232, 121], [160, 122]]; // 쉬는 자리. 0번은 위원장
const ASIDE_X = 124; // 자유 발언대를 하는 동안 위원장이 비켜서는 자리
let zoom = 1; // 모인 인원이 많을수록 작아져서 멀리서 보는 것처럼 보입니다.
let shownRatio = 0; // 그림에 보이는 군중의 정도. 실제 비율을 부드럽게 따라갑니다.
let cheer = 0; // 군중이 들썩이는 정도. 사람이 몰려오면 1이 되고 서서히 줄어듭니다.
let pulse = 0; // 위원장이 방금 외친 정도
let chant = null; // 함성을 질렀을 때 크게 띄우는 말
let views = []; // 위원장과 임원들이 지금 서 있는 곳
let walkers = []; // 걸어와서 군중에 섞이는 사람들
let arriving = 0;
let afterglow = 0; // 야광봉을 모두 나눈 뒤 함께 흔드는 시간 (초)

function resetPlaza() {
  cheer = 0;
  pulse = 0;
  chant = null;
  views = [];
  walkers = [];
  afterglow = 0;
  shownRatio = crowdRatio();
}
function crowdRatio() { return Math.min(1, run.people / stageInfo().quorum); }

// 임원이 가야 할 곳. 게시판, 카메라 앞처럼 활동마다 다릅니다.
function memberPlace(index) {
  if (index === 0) return findJob("debate") ? [ASIDE_X, 90] : HOMES[0];
  const job = run.jobs.find((item) => item.member === index);
  if (!job) return HOMES[index];
  return {
    poster: [14 + (run.posters.length % 3) * 19.5, 112],
    fund: [160 + Math.sin(run.minute * 0.7) * 26, 121], // 뛰어오르는 군중에 모금함이 가리지 않는 자리
    live: [277, 113],
    debate: [168, 90],
    show: [222, 133],
    candle: [STICK_LINE.x + STICK_LINE.gap * Math.min(4, Math.floor(givenSticks())), 131],
  }[job.id];
}

// 새로 온 비율만큼 걸어오는 사람을 만듭니다.
function arrive(ratio) {
  arriving = Math.min(12, arriving + ratio * 130);
}

function updatePlaza(dt) {
  cheer = Math.max(0, cheer - dt * 0.6);
  pulse = Math.max(0, pulse - dt * 3);
  afterglow = Math.max(0, afterglow - dt);
  if (chant && (chant.age += dt) > 1.6) chant = null;
  shownRatio += (crowdRatio() - shownRatio) * Math.min(1, dt * 2);
  run.members.forEach((_, index) => {
    const [x, y] = memberPlace(index);
    const view = views[index] ||= { x, y, walking: false, up: 0 };
    // 게시판 윗줄은 발판에 올라가서 붙이고, 다 붙이면 내려온 뒤에 걸어갑니다.
    const high = !view.walking && run.posters.length < 3 && findJob("poster")?.member === index;
    if (!high && view.up) {
      view.up = Math.max(0, view.up - dt * 4);
      return;
    }
    if (high) view.up = Math.min(1, view.up + dt * 3);
    const distance = Math.hypot(x - view.x, y - view.y);
    const step = Math.min(distance, dt * 75);
    view.walking = distance > 1.5;
    if (distance) {
      view.x += (x - view.x) / distance * step;
      view.y += (y - view.y) / distance * step;
    }
  });
  while (arriving >= 1 && walkers.length < 14) {
    arriving -= 1;
    const side = Math.random() < 0.5 ? -1 : 1;
    walkers.push({
      x: side * (175 / zoom), to: side * randomInt(8, 40 + Math.round(shownRatio * 90)),
      row: randomInt(0, 2), sprite: randomInt(0, CROWD_LOOKS.length - 1), age: 0,
      stick: afterglow > 0,
    });
  }
  for (const walker of walkers) {
    const left = walker.to - walker.x;
    if (Math.abs(left) > 1) walker.x += Math.sign(left) * dt * 62;
    else walker.age += dt;
  }
  walkers = walkers.filter((walker) => walker.age < 0.5);
}

// 임원의 머리 위에 글자를 띄웁니다.
function popMember(index, text, color) {
  const [x, y] = views[index] ? [views[index].x, views[index].y] : HOMES[index];
  popups.push({
    x: PODIUM.x + (x - PODIUM.x) * zoom, y: PODIUM.top + (y - 42 - PODIUM.top) * zoom, text, color, size: 13, age: -0.6,
  });
}

// ===== 모인 사람들 =====
const CROWD_LOOKS = [
  ["#3a3044", "#8a6fc0"], ["#6b4630", "#4f86b8"], ["#2f2d40", "#4f9a78"], ["#a86c3a", "#c96a72"],
  ["#4a3a66", "#c99a55"], ["#363c48", "#8d94ad"], ["#7a3f3f", "#5f72ad"], ["#2b2636", "#b8788f"],
];
// 사람들이 손에 드는 촛불과 야광봉도 미리 그려 둡니다. (x, y)는 쥔 손의 자리입니다.
const STICK_COLORS = ["#ff7fb0", "#7fe0ff", "#b5f06a", "#ffd95c", "#c79bff"];
const LIGHT = { width: 20, height: 26, scale: 4 };
function makeLight(draw) {
  const main = pen;
  const sheet = document.createElement("canvas");
  sheet.width = LIGHT.width * LIGHT.scale;
  sheet.height = LIGHT.height * LIGHT.scale;
  pen = sheet.getContext("2d");
  pen.scale(LIGHT.scale, LIGHT.scale);
  pen.translate(10, 22);
  draw();
  pen = main;
  return sheet;
}
const candleLight = makeLight(() => {
  circle("rgb(255 180 90 / 0.2)", 0, -10, 8);
  round("#fffaf0", -1.2, -7, 2.6, 8, 1);
  oval("#ffb04a", 0.1, -10, 1.7, 3.2);
});
const stickLights = STICK_COLORS.map((color) => makeLight(() => {
  pen.globalAlpha = 0.22;
  oval(color, 0, -8, 7, 11);
  pen.globalAlpha = 1;
  limb(color, 3.4, 0, -1, 0, -14);
  limb("#ffffff", 1.2, 0, -2, 0, -13);
}));
function drawLight(sheet, x, y, tilt = 0, size = 1) {
  pen.save();
  pen.translate(x, y);
  pen.rotate(tilt);
  pen.scale(size, size);
  pen.drawImage(sheet, -10, -22, LIGHT.width, LIGHT.height);
  pen.restore();
}

// 뒷모습을 처음 쓸 때 한 번 그려 두고 되풀이해서 씁니다. 사람이 많아도 느려지지 않게 하기 위해서입니다.
// held는 손에 든 것: 0이면 없음, 1이면 촛불, 2부터는 야광봉. scale이 작으면 멀리서 볼 때 쓰는 작은 그림입니다.
const PERSON = { width: 36, height: 54 };
const crowdSheets = [];
function crowdSheet(sprite, up, held, scale) {
  const key = ((sprite * 8 + held) * 2 + (up ? 1 : 0)) * 8 + scale;
  if (crowdSheets[key]) return crowdSheets[key];
  const [hair, shirt] = CROWD_LOOKS[sprite];
  const main = pen;
  const sheet = document.createElement("canvas");
  sheet.width = PERSON.width * scale;
  sheet.height = PERSON.height * scale;
  pen = sheet.getContext("2d");
  pen.scale(scale, scale);
  pen.translate(15, 52);
  round("#3d4163", -5, -7, 4.4, 8, 2);
  round("#3d4163", 0.6, -7, 4.4, 8, 2);
  round(shirt, -7, -19, 14, 15, 6);
  const hand = up ? -26 : -9;
  for (const side of [-1, 1]) {
    limb(shirt, 3.6, side * 6.5, -15, side * 9.5, up ? -21 : -11.5);
    circle(SKIN, side * 10, hand, 2.1);
    circle(SKIN, side * 8.6, -26, 2);
  }
  circle(hair, 0, -28, 8.8);
  if (sprite % 4 === 1) round(hair, -8.8, -28, 17.6, 14, 6);
  if (sprite % 4 === 3) circle(hair, 0, -37.5, 4);
  oval("rgb(255 255 255 / 0.12)", -2, -32, 4, 2.2);
  if (held === 1) drawLight(candleLight, 10, hand - 2);
  if (held > 1) drawLight(stickLights[held - 2], 10, hand, held % 2 ? 0.25 : -0.2);
  pen = main;
  return crowdSheets[key] = sheet;
}

// 멀리 거리까지 이어진 사람들. 줄마다 한 장으로 그려 두고 마지막 스테이지에서 씁니다. 뒤에 있는 줄일수록 작습니다.
const FAR_ROW = { height: 16, scale: 4 };
const farRows = Array.from({ length: 8 }, (_, row) => {
  const main = pen;
  const sheet = document.createElement("canvas");
  sheet.width = SCENE_WIDTH * FAR_ROW.scale;
  sheet.height = FAR_ROW.height * FAR_ROW.scale;
  pen = sheet.getContext("2d");
  const size = 0.13 + row * 0.024;
  pen.scale(FAR_ROW.scale * size, FAR_ROW.scale * size);
  for (let i = 0; i * 14 * size < SCENE_WIDTH + 10; i++) {
    const id = 5000 + row * 300 + i;
    const y = FAR_ROW.height / size - 2 - noise(id) * 5;
    drawCrowdPerson(Math.floor(noise(id + 1) * CROWD_LOOKS.length), i * 14, y, false, noise(id + 2) < 0.8 ? 1 : 0);
  }
  pen = main;
  return sheet;
});
// far는 마지막 스테이지에서 광장이 찬 정도(0~1)입니다. 가까운 줄부터 나타납니다.
function drawFarCrowd(time, far, horizon) {
  farRows.forEach((sheet, row) => {
    const near = row / (farRows.length - 1);
    const shown = Math.max(0, Math.min(1, (far - 0.15 - (1 - near) * 0.6) / 0.15));
    if (!shown) return;
    pen.globalAlpha = shown;
    pen.drawImage(sheet, 0, horizon + 2 + near * (94 - horizon) - FAR_ROW.height + Math.sin(time * 3 + row * 1.7) * 0.5, SCENE_WIDTH, FAR_ROW.height);
  });
  pen.globalAlpha = 1;
}

function drawCrowdPerson(sprite, x, y, up, held = 0, scale = 4) {
  pen.drawImage(crowdSheet(sprite, up, held, scale), x - 15, y - 52, PERSON.width, PERSON.height);
}

// 단상 가까운 곳부터 바깥으로 채워집니다. 단상과 같은 배율 안에서 부릅니다.
function drawCrowd(time, ratio) {
  const last = run.stage === STAGES.length;
  const sticks = (run.sticks + givenSticks() / 5) * 0.08; // 나눠 준 야광봉이나 촛불을 든 사람의 비율
  const gapX = 17;
  const gapY = 13;
  const top = 78; // 단상 바닥에서 첫째 줄의 발까지
  const wide = PODIUM.x / zoom + 12;
  const rows = Math.ceil(((SCENE_HEIGHT - PODIUM.top) / zoom - top + 38) / gapY);
  const side = Math.ceil(wide / gapX);
  const fill = 0.13 + ratio * 0.94;
  const { candle } = stageInfo();
  // 마지막 스테이지에서는 단상 양옆까지 사람이 들어찹니다.
  for (let row = last ? -5 : 0; row < rows; row++) {
    const y = PODIUM.top + top + row * gapY;
    for (let i = -side; i <= side; i++) {
      const id = row * 100 + i + 50;
      if (row < 0 && Math.abs(i) < 10) continue;
      const x = i * gapX + (row % 2) * 8.5 + (noise(id + 11) - 0.5) * 5;
      const far = Math.hypot(x / wide * 0.9, row / rows * 0.5) * 0.75 + noise(id + 40) * 0.25;
      const shown = Math.min(1, (fill - far) * 80);
      if (shown <= 0) continue;
      // 파도타기: 왼쪽에서 오른쪽으로 차례로 들썩입니다. 함성이 터지면 더 높이 뜁니다.
      const wave = Math.max(0, Math.sin(time * 2.4 - x * 0.03)) * 3;
      const jump = Math.abs(Math.sin(time * (3 + cheer * 6) + noise(id) * 9)) * (1.2 + cheer * 6);
      const px = PODIUM.x + x;
      const py = y - wave - jump;
      const holds = noise(id + 90);
      // 마지막 스테이지에서는 촛불이 앞사람에게 가리지 않게 높이 든 사람이 많습니다.
      const up = cheer > 0.15 && noise(id + 5) < 0.75 || last && noise(id + 5) < 0.45;
      pen.globalAlpha = shown;
      const stick = noise(id + 400) < sticks;
      if (!stick && !up && holds >= candle && noise(id + 200) < 0.14) {
        limb("#b98a5c", 1.6, px + 10, py - 9, px + 10, py - 36);
        round("#fffaf0", px + 1, py - 47, 19, 12, 3.5);
        round("#e8485a", px + 4, py - 43.5, 13, 2, 1);
        round("#e8485a", px + 4, py - 39.8, 9, 2, 1);
      }
      const held = stick && !last ? 2 + Math.floor(noise(id + 410) * 5) : stick || holds < candle ? 1 : 0;
      drawCrowdPerson(Math.floor(noise(id + 300) * CROWD_LOOKS.length), px, py, up, held, zoom < 0.6 ? 2 : 4);
      pen.globalAlpha = 1;
    }
    for (const walker of walkers) {
      if (walker.row !== row) continue;
      pen.globalAlpha = 1 - walker.age * 2;
      const walkerY = y + 3 - Math.abs(Math.sin(time * 9 + walker.to)) * 3.5;
      drawCrowdPerson(walker.sprite, PODIUM.x + walker.x, walkerY, walker.stick, walker.stick ? (last ? 1 : 2 + walker.sprite % 5) : 0);
      pen.globalAlpha = 1;
    }
  }
}

// 임원을 고르는 화면과 소개에 쓰는 한 사람의 그림. foe는 결전 상대의 스테이지 번호입니다.
function drawPortrait(look, foe) {
  const main = pen;
  const sheet = document.createElement("canvas");
  sheet.width = 168;
  sheet.height = 192;
  pen = sheet.getContext("2d");
  pen.scale(4, 4);
  if (foe) drawFoe(21, 44, { time: 1 }, false, foe);
  else drawCharacter(21, 44, LOOKS[look], { time: 1, headband: look === 0 });
  pen = main;
  return sheet;
}

// 능력을 나누는 화면의 위원장. 나눈 점수만큼 별이 떠오르고, 다 나누면 만세를 합니다.
function drawStatScene(time) {
  const main = pen;
  const ready = statPoints() === 0;
  pen = statCanvas.getContext("2d");
  pen.setTransform(6, 0, 0, 6, 0, 0); // 그림의 크기는 160x70입니다.
  const night = pen.createLinearGradient(0, 0, 0, 70);
  night.addColorStop(0, "#2a2560");
  night.addColorStop(1, statPlan.growth ? "#d98a7a" : "#5b4a96");
  pen.fillStyle = night;
  pen.fillRect(0, 0, 160, 70);
  poly("rgb(255 236 170 / 0.2)", [[72, 0], [88, 0], [118, 70], [42, 70]]);
  round("#a9704b", 48, 58, 64, 14, 4);
  round("#c98f63", 48, 58, 64, 4, 2);
  const hop = ready || statPlan.growth ? Math.abs(Math.sin(time * 6)) * 3 : 0;
  drawCharacter(80, 59 - hop, LOOKS[0], { time, headband: true, arms: ready ? "up" : "mega", mouth: ready || statPlan.growth ? 2 : 1 });
  STATS.forEach((stat, row) => {
    for (let i = 0; i < Math.min(8, statPlan.added[stat]); i++) {
      const rise = (time * 0.35 + noise(row * 9 + i)) % 1;
      const x = [14, 124, 142][row] + noise(row * 5 + i + 40) * 14;
      pen.globalAlpha = 1 - rise;
      star(x, 64 - rise * 56, 3, STAT_COLORS[stat]);
    }
  });
  pen.globalAlpha = 1;
  pen = main;
}

// ===== 하늘과 단상 =====
// day이면 아침이 밝은 모습입니다. (2스테이지 클리어 애니메이션)
function drawSky(time, day = false) {
  const sky = pen.createLinearGradient(0, 0, 0, 96);
  sky.addColorStop(0, day ? "#79c3f0" : ["#2b3170", "#232c62", "#241f4d"][run.stage - 1]);
  sky.addColorStop(1, day ? "#ffe6b8" : ["#9a7bb5", "#6f79bd", "#c4727a"][run.stage - 1]);
  pen.fillStyle = sky;
  pen.fillRect(0, 0, SCENE_WIDTH, 100);
  for (let i = 0; i < 26 && !day; i++) {
    circle(`rgb(255 255 255 / ${0.35 + Math.sin(time * 2 + i * 3) * 0.25})`, noise(i) * 320, noise(i + 60) * 46, 0.7);
  }
  if (!day) {
    circle("rgb(255 244 210 / 0.15)", 286, 38, 14);
    circle("#fff1cc", 286, 38, 9);
  }
  for (let i = 0; i < 3; i++) {
    const x = (noise(i + 5) * 420 + time * (1.5 + i)) % 420 - 50;
    const y = 30 + i * 11;
    round("rgb(255 255 255 / 0.13)", x, y, 46, 9, 4.5);
    round("rgb(255 255 255 / 0.13)", x + 11, y - 6, 22, 12, 6);
  }
  if (run.stage === 1) {
    // 학교 건물
    round("#4c4788", 30, 40, 260, 60, 10);
    round("#575197", 128, 26, 64, 70, 12);
    for (let i = 0; i < 39; i++) {
      round(noise(i + 7) > 0.62 ? "#ffd98a" : "#6a64ab", 40 + (i % 13) * 19, 49 + Math.floor(i / 13) * 14, 9, 8, 3);
    }
  } else if (run.stage === 2) {
    // 시계탑이 있는 대학 본관
    round("#434a86", -10, 62, 72, 38, 10);
    round("#434a86", 258, 62, 72, 38, 10);
    rect("#8a5a7c", 66, 50, 188, 46);
    round("#5d4a80", 60, 43, 200, 9, 4);
    for (let i = 0; i < 20; i++) {
      const left = 73 + (i % 10) * 15 + (i % 10 > 4 ? 32 : 0);
      round(noise(i + 9) > 0.45 ? "#ffd98a" : "#6a4a78", left, 57 + Math.floor(i / 10) * 18, 8, 12, [4, 4, 1, 1]);
    }
    rect("#a06a88", 142, 22, 36, 74);
    poly("#5d4a80", [[137, 24], [160, 2], [183, 24]]);
    circle("#5d4a80", 160, 34, 9.5);
    circle("#fff1cc", 160, 34, 7.8);
    limb("#3a3044", 1.4, 160, 34, 160, 29);
    limb("#3a3044", 1.4, 160, 34, 163.5, 36);
    if (story) { // 게임 중에는 위원장에게 가려집니다.
      round("#fffaf0", 143.5, 47, 33, 10, 3);
      label("대학 본관", 160, 54.8, 7.5, "#3a3044");
    }
    round("#4a3560", 151, 70, 18, 28, [9, 9, 0, 0]);
  } else {
    // 불 켜진 도심
    for (let i = 0; i < 12; i++) {
      const tall = 34 + noise(i + 3) * 40;
      round(i % 2 ? "#3a3168" : "#463a78", i * 27 - 4, 92 - tall, 26, tall + 8, 6);
      for (let k = 0; k < 12; k++) {
        if (noise(i * 12 + k) > 0.45) round("#ffc97a", i * 27 + (k % 3) * 7, 97 - tall + Math.floor(k / 3) * 8, 4, 4.5, 1.5);
      }
    }
  }
  // 나무
  for (const [x, size] of [[14, 13], [306, 14], [268, 9], [52, 9]]) {
    round("#6b4f5e", x - 1.5, 84, 3, 10, 1.5);
    circle(["#4d8a78", "#46799a", "#5d6a94"][run.stage - 1], x, 84 - size * 0.4, size);
    circle("rgb(255 255 255 / 0.1)", x - size * 0.3, 80 - size * 0.4, size * 0.45);
  }
  const ground = pen.createLinearGradient(0, 88, 0, 180);
  ground.addColorStop(0, day ? "#d9c7b4" : ["#8a86b8", "#7f8bbb", "#8d7a9c"][run.stage - 1]);
  ground.addColorStop(1, day ? "#a79bb8" : ["#565386", "#4f5a8c", "#51436c"][run.stage - 1]);
  pen.fillStyle = ground;
  pen.fillRect(0, 90, SCENE_WIDTH, 90);
}

function drawPodium(time) {
  oval("rgb(255 240 200 / 0.16)", 160, 122, 120, 26);
  pen.fillStyle = "rgb(255 236 180 / 0.13)";
  pen.beginPath();
  pen.moveTo(148, 28);
  pen.lineTo(172, 28);
  pen.lineTo(214, 98);
  pen.lineTo(106, 98);
  pen.fill();
  // 현수막 기둥과 현수막
  limb("#d8cfe6", 2.4, 97, 5, 97, 104);
  limb("#d8cfe6", 2.4, 223, 5, 223, 104);
  const { goal } = stageInfo();
  const sway = Math.sin(time * 1.4) * 1.2;
  pen.fillStyle = "#fffaf0";
  pen.strokeStyle = "#e8485a";
  pen.lineWidth = 2;
  pen.beginPath();
  pen.moveTo(97, 4);
  pen.quadraticCurveTo(160, 8 + sway, 223, 4);
  pen.lineTo(223, 23);
  pen.quadraticCurveTo(160, 27 + sway, 97, 23);
  pen.closePath();
  pen.fill();
  pen.stroke();
  label(goal, 160, 21 + sway / 2, Math.min(16, 118 / goal.length), "#e8485a");
  // 스피커
  for (const x of [101, 208]) {
    round("#3a3560", x, 70, 13, 36, 5);
    circle("#7a74b0", x + 6.5, 78, 3.4);
    circle("#7a74b0", x + 6.5, 92, 4.6 + pulse);
    circle("#3a3560", x + 6.5, 92, 1.8);
  }
  round("#a9704b", PODIUM.x - PODIUM.half, PODIUM.top + 1, PODIUM.half * 2, 18, 6);
  round("#d99a66", PODIUM.x - PODIUM.half - 2, PODIUM.top - 2, PODIUM.half * 2 + 4, 7, 3.5);
  for (let i = 0; i < 5; i++) circle("#ffd98a", 124 + i * 18, PODIUM.top + 12, 1.8);
}

// 붙인 대자보가 하나씩 늘어나는 게시판
function drawBoard() {
  limb("#8a5f45", 3, 18, 60, 18, 107);
  limb("#8a5f45", 3, 74, 60, 74, 107);
  round("#a9704b", 12, 48, 68, 45, 7);
  round("#c98f63", 15, 51, 62, 39, 5);
  const job = findJob("poster");
  const count = run.posters.length + (job ? 1 : 0);
  for (let i = 0; i < count; i++) {
    const x = 18 + (i % 3) * 19.5;
    const y = 53 + Math.floor(i / 3) * 18.5;
    const part = i < run.posters.length ? 1 : 1 - job.left / job.total;
    pen.save();
    pen.translate(x + 8.5, y + 8);
    pen.rotate((noise(i + 3) - 0.5) * 0.14);
    round("#fffaf0", -8, -8, 16, 16.5, 2.5);
    round(["#e8485a", "#4f9bd9", "#f2b04b"][i % 3], -6, -6, 12 * Math.min(1, part * 2), 4, 1.5);
    for (let k = 0; k < 3; k++) {
      const long = Math.min(1, Math.max(0, part * 4 - 1 - k)) * (k === 2 ? 7 : 12);
      if (long) round("#b9adc6", -6, k * 3 - 0.5, long, 1.5, 0.7);
    }
    circle("#ffd98a", 0, -8, 1.4);
    pen.restore();
  }
}

// 생중계 화면. 단상 위의 모습을 그대로 작게 보여 줍니다.
// 자유 발언대를 하면 위원장이 비켜선 만큼 화면이 멀어져, 발언하는 학생도 함께 나옵니다.
function drawScreen(time) {
  limb("#d8cfe6", 2.4, 272, 60, 272, 106);
  round("#3a3560", 238, 34, 68, 44, 8);
  pen.save();
  pen.beginPath();
  pen.roundRect(241, 37, 62, 38, 6);
  pen.clip();
  rect("#6f79bd", 241, 37, 62, 38);
  rect("#d99a66", 241, 71, 62, 5);
  const aside = (PODIUM.x - (views[0]?.x ?? PODIUM.x)) / (PODIUM.x - ASIDE_X);
  pen.translate(272, 71);
  pen.scale(1 - aside * 0.2, 1 - aside * 0.2);
  pen.translate(-(PODIUM.x - aside * 11), -PODIUM.top);
  run.members.forEach((_, index) => {
    // 단상 위에 있는 사람만 비춥니다. (단상 앞에 선 사람은 더 아래에 있습니다)
    if (index === 0 || views[index]?.y < PODIUM.top + 12) drawMember(index, time, false);
  });
  pen.restore();
  round("#e8485a", 244, 29.5, 25, 9.5, 4.7);
  label("LIVE", 256.5, 37, 7.5, "#ffffff");
  for (let i = 0; i < 4; i++) {
    const rise = (time * 0.6 + i / 4) % 1;
    pen.globalAlpha = 1 - rise;
    label("♥", 296 + Math.sin(time * 4 + i * 2) * 3, 72 - rise * 32, 9, "#ff7d92");
    pen.globalAlpha = 1;
  }
}

function drawSpeaker(time, x) {
  const hop = Math.abs(Math.sin(time * 5)) * 1.6 + pulse * 4;
  drawCharacter(x, PODIUM.top - hop, LOOKS[0], {
    time, headband: true, arms: "mega", mouth: 1 + Math.abs(Math.sin(time * 9)) * 2 + pulse * 2,
  });
  // 확성기에서 퍼져 나가는 소리
  pen.lineCap = "round";
  for (let i = 0; i < 3; i++) {
    const part = (time * 1.3 + i / 3) % 1;
    pen.strokeStyle = `rgb(255 217 138 / ${(1 - part) * (0.45 + pulse * 0.55)})`;
    pen.lineWidth = 1.4 + pulse * 1.6;
    pen.beginPath();
    pen.arc(x + 20, PODIUM.top - 20 - hop, 5 + part * (16 + pulse * 12), -0.7, 0.7);
    pen.stroke();
  }
}

// ===== 임원들의 활동 =====
const BOX = 18; // 게시판 윗줄에 닿으려고 밟는 상자의 높이
function drawMember(index, time, rallying) {
  const member = run.members[index];
  const view = views[index] || { x: HOMES[index][0], y: HOMES[index][1] };
  const { x, walking, up = 0 } = view;
  if (index === 0) return drawSpeaker(time, x);
  const y = view.y - up * BOX - Math.sin(up * Math.PI) * 5;
  if (up) {
    round("#8a5f45", x - 10, view.y - BOX, 20, BOX, 2.5);
    round("#c98f63", x - 11, view.y - BOX, 22, 4.5, 2);
    round("#a9704b", x - 7, view.y - BOX + 7, 14, 7, 1.5);
  }
  const look = LOOKS[member.look];
  const job = run.jobs.find((item) => item.member === index);
  const tired = run.morale < 25;
  const own = time + index * 3;
  const step = walking ? Math.sin(own * 13) * 2.4 : 0;
  if (!job || walking && !["fund", "candle"].includes(job.id)) {
    const glad = rallying || cheer > 0.1;
    const hop = glad ? Math.abs(Math.sin(own * 8)) * 4 : 0;
    drawCharacter(x, y - hop, look, { time: own, step, slump: tired && !glad, arms: glad ? "up" : undefined, mouth: glad ? 2 : 0 });
    if (tired && !glad) circle("#a8dcff", x + 11, y - 32 + (own % 1) * 8, 1.6);
    if (walking && job?.id === "poster") round("#fffaf0", x + 7, y - 18, 6, 14, 3);
    return;
  }
  if (job.id === "poster") {
    // 붓을 들고 게시판에 글을 씁니다.
    drawCharacter(x, y, look, { time: own, arms: "hold" });
    const handX = x + 13 + Math.sin(own * 8) * 3;
    limb(look.shirt, 3.8, x + 6, y - 15, handX, y - 24);
    circle(SKIN, handX, y - 25, 2.3);
    limb("#8a5f45", 1.8, handX, y - 26, handX - 1, y - 33);
    circle("#3a3044", handX - 1, y - 34, 1.7);
  } else if (job.id === "fund") {
    drawCharacter(x, y, look, { time: own, step: Math.sin(own * 9) * 1.6, arms: "hold", mouth: 1 });
    round("#fffaf0", x - 11, y - 18, 22, 15, 4);
    round("#e8485a", x - 11, y - 18, 22, 4.5, [4, 4, 0, 0]);
    round("#3a3044", x - 5, y - 16.6, 10, 1.6, 0.8);
    label("모금", x, y - 5.5, 8, "#e8485a");
    for (let i = 0; i < 3; i++) {
      const fall = (own * 0.9 + i / 3) % 1;
      const coinX = x + (i - 1) * 5 * (1 - fall) + (i - 1) * 12 * (1 - fall);
      circle("#ffcf5c", coinX, y - 46 + fall * 28, 2.8);
      circle("#e8a02f", coinX, y - 46 + fall * 28, 1.3);
    }
  } else if (job.id === "live") {
    for (const foot of [-7, 0, 7]) limb("#4a4f74", 1.8, x - 22, y - 20, x - 22 + foot, y);
    round("#3a3044", x - 30, y - 30, 17, 12, 4);
    circle("#a8dcff", x - 31, y - 24, 4);
    circle("#3a3044", x - 31, y - 24, 1.8);
    if (time % 1 < 0.6) circle("#ff5c74", x - 17, y - 27, 1.5);
    drawCharacter(x, y, look, { time: own, arms: "hold" });
    limb(look.shirt, 3.8, x - 6, y - 15, x - 11, y - 20);
    circle(SKIN, x - 12, y - 21, 2.3);
  } else if (job.id === "debate") {
    drawCharacter(x, y - Math.abs(Math.sin(own * 4)), look, { time: own, arms: "hold", mouth: 1 + Math.abs(Math.sin(own * 8)) * 2 });
    const lift = Math.sin(own * 3) * 3;
    limb(look.shirt, 3.8, x + 6, y - 15, x + 11, y - 21 + lift);
    circle(SKIN, x + 12, y - 23 + lift, 2.4);
    limb("#4a4f74", 1.8, x - 11, y - 1, x - 7, y - 18);
    circle("#e6e1f2", x - 6.5, y - 19, 2.8);
  } else if (job.id === "show") {
    const beat = Math.abs(Math.sin(own * 7));
    drawCharacter(x + Math.sin(own * 3.5) * 5, y - beat * 6, look, { time: own, arms: "up", mouth: 2 });
    round("#e8485a", x + 17, y - 22, 15, 23, 5);
    circle("#fffaf0", x + 24.5, y - 7, 4 + beat);
    circle("#fffaf0", x + 24.5, y - 16, 2.4 + beat * 0.6);
    for (let i = 0; i < 3; i++) {
      const rise = (own * 0.6 + i / 3) % 1;
      pen.globalAlpha = 1 - rise;
      label(i % 2 ? "♪" : "♬", x - 22 + i * 22, y - 34 - rise * 18, 12, ["#ffd98a", "#ff9fb0", "#a8dcff"][i]);
      pen.globalAlpha = 1;
    }
  } else {
    // 야광봉이나 초가 든 상자를 안고 한 사람씩 찾아갑니다. 받는 사람은 drawGiveaway에서 그립니다.
    const last = run.stage === STAGES.length;
    drawCharacter(x, y, look, { time: own, step, arms: "hold", mouth: 1 });
    for (let i = 0; i < 4; i++) limb(last ? "#fffaf0" : STICK_COLORS[i], 2.4, x - 7 + i * 4.4, y - 10, x - 9 + i * 5.8, y - 18);
    round("#c98f63", x - 11, y - 12, 22, 9, 3);
  }
}

// ===== 야광봉이나 촛불 나누기 =====
// 단상 앞에 줄을 선 다섯 명에게 왼쪽부터 하나씩 건넵니다. 마지막 스테이지에서는 초를 건네고 불을 옮겨 붙입니다.
const STICK_LINE = { x: 78, gap: 12.5, y: 156 };
// 지금까지 건넨 개수 (0~5). 소수는 건네는 중인 정도입니다.
function givenSticks() {
  const job = findJob("candle");
  return job ? (1 - job.left / job.total) * 5 : 0;
}
function drawGiveaway(time) {
  const job = findJob("candle");
  if (!job && !afterglow) return;
  const given = job ? givenSticks() : 5;
  const giver = job && views[job.member];
  pen.globalAlpha = job ? Math.min(1, given * 4) : Math.min(1, afterglow * 2);
  const last = run.stage === STAGES.length;
  for (let i = 0; i < 5; i++) {
    const part = Math.max(0, Math.min(1, (given - i - (last ? 0.1 : 0.25)) / 0.35)); // 야광봉이 손에서 손으로 옮겨 간 정도
    const x = STICK_LINE.x + i * STICK_LINE.gap;
    const y = STICK_LINE.y - (part === 1 && !last ? Math.abs(Math.sin(time * 6 + i)) * (job ? 3 : 6) : 0);
    drawCrowdPerson((i * 3 + 1) % CROWD_LOOKS.length, x, y, given > i);
    if (last) {
      const flame = Math.max(0, Math.min(1, (given - i - 0.5) / 0.3)); // 불이 옮겨 가는 정도
      if (flame === 1) drawLight(candleLight, x + 10, y - 26, Math.sin(time * 2 + i) * 0.25, 1.5); // 천천히 흔듭니다.
      else if (part && giver) {
        const candleX = giver.x + (x + 10 - giver.x) * part;
        const candleY = giver.y - 8 + (y - 27 - giver.y) * part;
        round("#fffaf0", candleX - 1.9, candleY - 10, 3.8, 12, 1.5);
        if (flame) drawFlame(giver.x - 6 + (candleX - giver.x + 6) * flame, giver.y - 22 + (candleY + 12 - giver.y) * flame, 0.7, time);
      }
    } else if (part === 1) drawLight(stickLights[i], x + 10, y - 26, Math.sin(time * 6 + i) * 0.5, 1.4);
    else if (part && giver) {
      drawLight(stickLights[i], giver.x + (x + 10 - giver.x) * part, giver.y - 6 + (y - 20 - giver.y) * part);
    }
  }
  pen.globalAlpha = 1;
}

// 활동하는 임원의 발밑에 남은 정도를 보여 줍니다.
function drawJobBars() {
  for (const job of run.jobs) {
    const view = views[job.member];
    if (!view || view.walking && job.id !== "fund" && job.id !== "candle") continue;
    const y = view.y + 4;
    round("rgb(43 38 74 / 0.85)", view.x - 15, y, 30, 6, 3);
    round(job.paired ? "#ffd98a" : "#b5ea8c", view.x - 13.8, y + 1.2, Math.max(3.6, 27.6 * (1 - job.left / job.total)), 3.6, 1.8);
    if (job.paired) star(view.x - 19, y + 3, 4, "#ffd98a"); // 짝을 이룬 활동
  }
}

// ratio(0~1)만큼 광장이 찹니다.
function drawVenue(time, ratio, { speaker = true, rallying = true } = {}) {
  // 마지막 스테이지에서는 훨씬 멀어지고, 지평선이 올라가며 거리까지 찬 사람들이 보입니다.
  const far = run.stage === STAGES.length ? ratio : 0;
  const lift = far * 22;
  zoom = 1 - (far ? 0.5 : 0.3) * ratio;
  pen.save();
  pen.translate(0, -lift);
  drawSky(time);
  pen.restore();
  if (far) {
    rect("#51436c", 0, SCENE_HEIGHT - lift - 1, SCENE_WIDTH, lift + 1);
    drawFarCrowd(time, far, 90 - lift);
  }
  pen.save();
  pen.translate(PODIUM.x, PODIUM.top);
  pen.scale(zoom, zoom);
  pen.translate(-PODIUM.x, -PODIUM.top);
  drawPodium(time);
  drawBoard();
  if (findJob("live")) drawScreen(time);
  if (speaker) {
    const order = run.members.map((_, index) => index);
    order.sort((a, b) => (views[a]?.y ?? 0) - (views[b]?.y ?? 0));
    for (const index of order) drawMember(index, time, rallying);
    drawGiveaway(time);
    drawJobBars();
  }
  drawCrowd(time, ratio);
  pen.restore();
}

function drawPlaza(time) {
  drawVenue(time, shownRatio, { rallying: false });
  const lines = [...stageInfo().chants, ...SPEECHES];
  if (chant) {
    const grow = Math.min(1, chant.age * 6);
    pen.globalAlpha = Math.min(1, (1.6 - chant.age) * 3);
    label(chant.text, 160, 174, Math.min(26, 240 / chant.text.length) * grow, "#ffd98a", "#e8485a");
    pen.globalAlpha = 1;
  } else if (time % 3.2 < 2.2) {
    const speaking = findJob("debate") && !views[0]?.walking;
    const x = PODIUM.x + (speaking ? 8 : 0) * zoom;
    bubble(lines[Math.floor(time / 3.2) * 3 % lines.length], x, PODIUM.top - (zoom < 0.7 ? 87 : 38.5) * zoom); // 작아지면 현수막을 가리지 않게 그 위에 띄웁니다.
  }
  drawGauge(time);
}

// 왼쪽 위의 함성 게이지와 오른쪽 위의 모이는 빠르기
function drawGauge(time) {
  const resting = run.voiceRest > 0;
  round("rgb(43 38 74 / 0.82)", 5, 5, 84, 18, 9);
  label("함성", 13, 18, 10, "#fffaf0", null, "left");
  round("#565386", 36, 10, 47, 8, 4);
  const part = resting ? 1 - run.voiceRest / SETTINGS.shoutRest : voice;
  if (part > 0) round(resting ? "#8f8ab8" : "#ff8f6b", 36, 10, Math.max(8, 47 * part), 8, 4);
  const text = resting ? "목 쉬는 중" : "화면을 두드려요!";
  if (resting || voice > 0 || time % 1.2 < 0.85) label(text, 47, 34, 9.5, resting ? "#d9d4ee" : "#ffd98a", "#3a3560");
  const perMinute = peoplePerMinute();
  const speedText = `1분에 +${perMinute < 10 ? perMinute.toFixed(1) : toPeople(perMinute)}명`;
  setFont(10);
  const wide = pen.measureText(speedText).width + 16;
  round("rgb(43 38 74 / 0.82)", 315 - wide, 5, wide, 18, 9);
  label(speedText, 315 - wide / 2, 17.6, 10, findJob("live") ? "#ffd98a" : "#fffaf0");
}

// 0시에 결전 상대가 나타나는 장면. age는 나타나기 시작한 뒤 지난 시간(초)입니다.
const FOE_ENTER = 1.1;
function drawFoeEntrance(time, age) {
  const come = 1 - (1 - Math.min(1, age / 1.1)) ** 3;
  const away = (1 - come) * 190; // 오른쪽 바깥에서 들어옵니다.
  const landed = age > 1.1;
  rect(`rgb(24 18 48 / ${0.55 * Math.min(1, age * 3)})`, 0, 0, SCENE_WIDTH, SCENE_HEIGHT);
  if (landed) poly("rgb(255 236 180 / 0.2)", [[214, 0], [238, 0], [292, 176], [164, 176]]);
  pen.save();
  if (landed && age < 1.35) pen.translate(0, Math.sin(age * 90) * 2); // 쿵!
  if (run.stage === 1) round("#e8485a", 176 + away, 163, 200, 11, 5); // 빨간 양탄자
  else drawFoeCar(256 + away, 148, time, landed);
  [[276, 164, 1], [304, 168, 2], [228, 170, 0]].forEach(([x, y, i]) => {
    pen.save();
    pen.translate(x + away, y);
    pen.scale(-1.5, 1.5);
    const step = landed ? 0 : Math.sin(time * 13 + i) * 2.4;
    drawFoe(0, 0, { time: time + i, angry: true, step, arms: landed && !i ? "mega" : undefined, mouth: landed && !i ? 2 + Math.sin(time * 12) : 0 }, i > 0);
    pen.restore();
  });
  pen.restore();
  if (landed) bubble(stageInfo().foeLine, 226, run.stage === 2 ? 104 : 110, "#54487e", "#fffaf0");
  if (age > 0.3) label(`${stageInfo().foe} 등장!`, 160, 60, 24, "#c9b3ff", "#3a3044");
}
// 추진단의 검은 승합차와 홍보단의 확성기 트럭
function drawFoeCar(x, y, time, landed) {
  const bounce = landed ? 0 : Math.abs(Math.sin(time * 14)) * 1.5;
  oval("rgb(20 16 40 / 0.35)", x, y, 62, 5);
  if (run.stage === 2) {
    round("#1f2440", x - 58, y - 52 - bounce, 118, 46, [18, 8, 8, 8]);
    for (let i = 0; i < 3; i++) round("#5d6a94", x - 46 + i * 34, y - 45 - bounce, 28, 16, 5);
  } else {
    round("#4b3f78", x - 58, y - 36 - bounce, 34, 30, [10, 4, 4, 6]);
    round("#cfe0f5", x - 53, y - 31 - bounce, 18, 12, 4);
    round("#2f2842", x - 22, y - 14 - bounce, 82, 9, 3);
    for (const side of [0, 1]) {
      const left = x - 20 + side * 40;
      round("#3a3560", left, y - 62 - bounce, 38, 49, 7);
      circle("#7a74b0", left + 19, y - 49 - bounce, 7);
      circle("#7a74b0", left + 19, y - 28 - bounce, 11 + (landed ? Math.sin(time * 22) : 0));
      circle("#2b2636", left + 19, y - 28 - bounce, 4);
    }
  }
  circle("#ffe27a", x - 56, y - 13 - bounce, 3.4);
  for (const wheel of [-36, 36]) {
    circle("#17141f", x + wheel, y - 5, 9);
    circle("#8f8ab8", x + wheel, y - 5, 3.6);
  }
}

function drawRally(time) {
  const full = crowdRatio();
  if (rally.state === "arrive") {
    drawVenue(time, full);
    if (rally.age < FOE_ENTER) label("0시!", 160, 142, 42, "#ffd98a", "#e8485a");
    else drawFoeEntrance(time, rally.age - FOE_ENTER);
    return;
  }
  drawVenue(time, full);
  const part = Math.min(1, rally.age / 2.2);
  const count = run.people * (1 - (1 - part) ** 3);
  const passed = count >= stageInfo().quorum;
  round("rgb(43 38 74 / 0.88)", 60, 112, 200, 54, 16);
  label(`${toPeople(count)}명`, 160, 139, 25, passed ? "#ffd98a" : "#fffaf0", "#3a3560");
  label(`정족수 ${toPeople(stageInfo().quorum)}명`, 160, 156, 11, "#d9d4ee");
  if (!passed) return;
  for (let i = 0; i < 40; i++) {
    const fall = (time * (0.25 + noise(i) * 0.3) + noise(i + 30)) % 1;
    circle(["#ffd98a", "#ff7d92", "#8fc9ff", "#b5ea8c"][i % 4], noise(i + 90) * 320 + Math.sin(time * 3 + i) * 5, fall * 190 - 8, 2);
  }
}

function drawPopups() {
  for (const popup of popups) {
    pen.globalAlpha = Math.max(0, Math.min(1, (1.1 - popup.age) * 3));
    label(popup.text, popup.x, popup.y - Math.max(0, popup.age) * 14, popup.size || 10, popup.color, "#3a3044");
    pen.globalAlpha = 1;
  }
}

// ===== 배경: 밤의 캠퍼스와 촛불을 든 학생들 =====
const canvas = document.getElementById("backdrop");
const ctx = canvas.getContext("2d");
const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
let width = 0;
let height = 0;
let people = [];

function resizeBackdrop() {
  const ratio = Math.min(window.devicePixelRatio || 1, 2);
  width = window.innerWidth;
  height = window.innerHeight;
  canvas.width = width * ratio;
  canvas.height = height * ratio;
  ctx.setTransform(ratio, 0, 0, ratio, 0, 0);

  people = [];
  let id = 1;
  for (let row = 0; row < 3; row++) {
    const size = 9 + row * 4; // 앞줄일수록 크게
    const gap = SETTINGS.crowdSpacing * (0.8 + row * 0.35);
    for (let x = -gap; x < width + gap; x += gap) {
      people.push({
        row,
        size,
        x: x + (noise(id) - 0.5) * gap * 0.6,
        y: height * (0.86 + row * 0.055) + (noise(id + 500) - 0.5) * 12,
        candle: noise(id + 900) < SETTINGS.candleRatio,
        phase: noise(id + 1300) * 10,
      });
      id += 1;
    }
  }
  drawBackdrop(0);
}

function drawCampus() {
  const base = height * 0.9;
  const unit = Math.min(width, 1100) / 100;
  const center = width / 2;
  const box = (color, x, y, w, h, radius) => {
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.roundRect(x, y, w, h, radius);
    ctx.fill();
  };
  box("#3b3773", center - unit * 46, base - height * 0.17, unit * 92, height * 0.2, unit * 3);
  box("#454084", center - unit * 9, base - height * 0.32, unit * 18, height * 0.35, unit * 5);

  // 몇 군데만 불이 켜진 창문
  for (let floor = 0; floor < 3; floor++) {
    for (let i = 0; i < 20; i++) {
      const x = center - unit * 43 + i * unit * 4.4;
      if (Math.abs(x + unit - center) < unit * 11) continue;
      const color = noise(floor * 20 + i + 70) > 0.7 ? "#ffcf7d" : "#544e98";
      box(color, x, base - height * (0.15 - floor * 0.045), unit * 2.2, height * 0.024, unit * 0.7);
    }
  }
}

function drawPerson(person, time) {
  const { x, y, size, row } = person;
  ctx.fillStyle = ["#383363", "#2d2954", "#221f43"][row];
  ctx.beginPath();
  ctx.arc(x, y, size, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.ellipse(x, y + size * 3.1, size * 1.8, size * 2.2, 0, 0, Math.PI * 2);
  ctx.fill();
  if (!person.candle) return;

  const flicker = 1 + Math.sin(time * 5 + person.phase) * 0.1
    + Math.sin(time * 11 + person.phase * 3) * 0.06;
  const cx = x + size * 1.5;
  const cy = y + size * 0.4;
  const radius = size * 3 * flicker;
  const glow = ctx.createRadialGradient(cx, cy, 0, cx, cy, radius);
  glow.addColorStop(0, "rgb(255 184 92 / 0.5)");
  glow.addColorStop(1, "rgb(255 150 60 / 0)");
  ctx.fillStyle = glow;
  ctx.fillRect(cx - radius, cy - radius, radius * 2, radius * 2);
  ctx.fillStyle = "#efe6d2";
  ctx.beginPath();
  ctx.roundRect(cx - size * 0.2, cy + size * 0.3, size * 0.4, size * 1.1, size * 0.15);
  ctx.fill();
  ctx.fillStyle = "#ffe2a1";
  ctx.beginPath();
  ctx.ellipse(cx, cy, size * 0.2, size * 0.42 * flicker, 0, 0, Math.PI * 2);
  ctx.fill();
}

function drawBackdrop(time) {
  const sky = ctx.createLinearGradient(0, 0, 0, height);
  sky.addColorStop(0, "#232152");
  sky.addColorStop(0.65, "#5a4f92");
  sky.addColorStop(1, "#d98a80");
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, width, height);
  drawCampus();
  people.forEach((person) => drawPerson(person, time));
}

