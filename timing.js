// 확성기 대결에 쓰는 타이밍 막대를 관리합니다.
// 흰 막대가 좌우로 움직이고, 초록 칸에 왔을 때 누르면 성공, 가운데 노란 칸이면 완벽입니다.
// 위치와 폭은 모두 전체 길이를 1로 본 값입니다.

const TIMING = {
  // 값은 duel이면 스테이지, final이면 단계의 순서입니다. seconds: 막대가 끝에서 끝까지 가는 시간 (초), zone: 초록 칸의 폭, push: 상대가 1초에 미는 힘
  duel: { seconds: [1.2, 1.1, 1], zone: [0.195, 0.17, 0.146], push: [5, 6.8, 8.5] }, // 게임 중간의 확성기 대결
  final: { seconds: [1.15, 1.05, 0.95], zone: [0.178, 0.162, 0.146], push: [3.6, 4.4, 5.3] }, // 1스테이지 0시의 결전
  perfect: 1 / 3,         // 초록 칸 가운데 노란 칸의 비율. 양쪽에 같은 크기의 초록이 남습니다.
  perfectBonus: 1.5,      // 노란 칸에 맞혔을 때 효과 배율
  lock: 0.5,              // 빗나간 뒤 다시 누를 수 없는 시간 (초)
};

const TIMING_RESULTS = {
  perfect: { text: "완벽!", color: "#ffe14d" },
  hit: { text: "좋아!", color: "#a6e07a" },
  miss: { text: "빗나감", color: "#ff8397" },
};

function timingRule({ seconds, zone, push }, index) { return { seconds: seconds[index], zone: zone[index], push: push[index] }; }
function createTiming(final) {
  const timing = {
    rule: final ? timingRule(TIMING.final, 0) : timingRule(TIMING.duel, run.stage - 1),
    position: 0,
    direction: 1,
    zone: 0,       // 초록 칸의 가운데
    lock: 0,       // 빗나간 뒤 다시 누를 수 있을 때까지 남은 시간 (초)
    result: null,  // 방금 누른 결과
    resultAge: 0,
  };
  moveZone(timing);
  return timing;
}

function timingSpeed({ rule }) { return 1 / rule.seconds; }
function zoneWidth({ rule }) { return rule.zone * (1 + skillValue("reflex") / 100); }
function perfectWidth(timing) { return zoneWidth(timing) * TIMING.perfect; }

// 연달아 누르는 것만으로 맞지 않도록, 초록 칸을 막대에서 떨어진 곳으로 옮깁니다.
function moveZone(timing) {
  const edge = zoneWidth(timing) / 2 + 0.04;
  do {
    timing.zone = edge + Math.random() * (1 - edge * 2);
  } while (Math.abs(timing.zone - timing.position) < 0.3);
}

function updateTiming(timing, dt) {
  timing.lock = Math.max(0, timing.lock - dt);
  timing.resultAge += dt;
  timing.position += timing.direction * timingSpeed(timing) * dt;
  if (timing.position >= 1) {
    timing.position = 2 - timing.position;
    timing.direction = -1;
  } else if (timing.position <= 0) {
    timing.position = -timing.position;
    timing.direction = 1;
  }
}

// 누른 결과(perfect, hit, miss)를 돌려줍니다. 빗나간 직후라 누를 수 없으면 null입니다.
function pressTiming(timing) {
  if (timing.lock > 0) return null;
  const distance = Math.abs(timing.position - timing.zone);
  let result = "miss";
  if (distance <= perfectWidth(timing) / 2) result = "perfect";
  else if (distance <= zoneWidth(timing) / 2) result = "hit";
  timing.result = result;
  timing.resultAge = 0;
  if (result === "miss") timing.lock = TIMING.lock;
  else moveZone(timing);
  return result;
}

// 맞혔을 때의 효과 배율. 완벽하면 더 큽니다.
function timingPower(result) { return result === "perfect" ? TIMING.perfectBonus : 1; }

// (x, y)는 막대 상자의 왼쪽 위, (textX, textY)는 누른 결과를 띄울 곳입니다.
function drawTiming(timing, x, y, w, h, textX, textY) {
  if (timing.result === "miss" && timing.resultAge < 0.35) x += Math.sin(timing.resultAge * 60) * (0.35 - timing.resultAge) * 14; // 빗나가면 막대가 흔들립니다.
  round("#fffaf0", x - 3, y - 3, w + 6, h + 6, h / 2 + 3);
  round("#3a3560", x, y, w, h, h / 2);
  const zone = (size, color) => round(color, x + (timing.zone - size / 2) * w, y, size * w, h, 5);
  zone(zoneWidth(timing), "#5cb987");
  zone(perfectWidth(timing), "#ffe27a");
  const markerX = x + timing.position * w;
  round("#3a3044", markerX - 3.5, y - 5, 7, h + 10, 3.5);
  round(timing.lock > 0 ? "#a39cc4" : "#ffffff", markerX - 2.2, y - 3.7, 4.4, h + 7.4, 2.2);
  if (!timing.result || timing.resultAge > 0.6) return;
  const { text, color } = TIMING_RESULTS[timing.result];
  label(text, textX, textY - timing.resultAge * 6, 13, color, "#3a3044");
}
