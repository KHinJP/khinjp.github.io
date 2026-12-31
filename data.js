// 게임의 숫자와 문구를 모아 둔 파일입니다. 난이도와 이야기는 대부분 여기서 바꿀 수 있습니다.
// 실제 인물이나 단체를 떠올리게 하는 이름은 쓰지 않습니다.

const GAME_URL = "https://khinjp.github.io/"; // 결과를 공유할 때 함께 보내는 주소

const SETTINGS = {
  adPlacement: "", // 원스토어 전면 광고 ID. ONEconsole에서 발급받아 넣습니다. 비어 있으면 광고가 나오지 않습니다.

  // 시간. 저녁 8시에 시작해 0시에 끝납니다.
  startHour: 20,
  stageMinutes: 240,    // 한 스테이지의 길이 (게임 속 분)
  secondsPerMinute: 1,  // 게임 속 1분이 지나가는 실제 시간 (초)
  tickMinutes: 0.25,    // 한 번에 계산하는 시간 (게임 속 분)

  // 자금은 모두 만원 단위. 임원의 가격(STAGES의 recruitCost)을 뺀 가격은 스테이지의 price를 곱합니다.
  startFunds: 12,
  maxMembers: 6,        // 위원장을 포함한 최대 인원
  trainCost: 5,         // 위원장의 능력을 올리는 가격
  trainCostStep: 2,     // 올릴 때마다 비싸지는 가격
  trainGain: 2,         // 한 번에 오르는 능력 (스테이지 번호를 곱함)
  shoutsPerGrowth: 3,   // 함성을 이만큼 지를 때마다 위원장의 홍보가 1 오름
  leaderStat: 4,        // 처음에 위원장의 세 능력
  growthPoints: 9,      // 스테이지를 성공했을 때 위원장의 능력에 나누는 점수

  // 모이는 사람. 비율은 모두 정족수에 대한 값입니다.
  speechPeople: 0.68,   // 연설만으로 한 스테이지 동안 모이는 비율
  posterBonus: 0.025,   // 대자보 한 장마다 빨라지는 정도
  maxPosters: 6,
  statCurve: 0.5,       // 능력이 높을 때 효과가 커지는 정도 (1이면 능력에 비례)
  liveBonus: 0.25,      // 생중계하는 동안 빨라지는 정도
  debatePeople: 0.012,  // 자유 발언대가 끝나면 모이는 비율
  candlePeople: 0.02,   // 야광봉을 나누면 늘어나는 비율 (지금 인원에 대한 비율, 정족수까지만 계산)
  showMorale: 35,       // 응원 공연으로 회복하는 사기

  // 함성: 화면을 두드려 게이지를 채우면 크게 외칩니다.
  tapsPerSecond: 3,     // 1초에 인정하는 최대 터치
  shoutTaps: 6,         // 게이지를 채우는 터치 수
  shoutDecay: 0.15,     // 두드리지 않으면 1초에 줄어드는 게이지 (전체가 1)
  shoutPeople: 0.02,    // 함성 한 번에 모이는 비율
  shoutRest: 24,        // 함성 뒤 목을 쉬는 시간 (게임 속 분)

  // 모금함. 기본 모금액과 터치 추가 모금액을 더합니다.
  fundsPerMinute: 0.45, // 기본 모금액. 정족수만큼 모였을 때 1분에 모이는 돈
  fundsPeople: [0.45, 1], // 기본 모금액을 계산할 때 인원 비율(인원 ÷ 정족수)의 한계
  fundsPerTap: 0.1,     // 터치 추가 모금액. 위원장의 세 능력이 모두 par일 때 한 번에 받는 돈
  fundsTapRange: [0.768, 1.206], // 터치 추가 모금액에 두드릴 때마다 곱하는 값의 범위. 100원 밑은 버립니다.

  // 사기
  moralePerMinute: 0.15, // 저절로 깎이는 사기
  moralePerJob: 0.15,    // 활동 하나마다 더 깎이는 사기
  moraleUnity: [0.65, 1.25], // 모두의 결속이 높거나 낮을 때 사기가 깎이는 빠르기의 한계
  moraleMinRate: 0.55,   // 사기가 바닥일 때의 효과
  moraleMaxRate: 1.15,   // 사기가 가득할 때의 효과

  // 방해
  troubleMinutes: [70, 96], // 방해 미니게임이 찾아오는 간격의 범위 (게임 속 분). 첫 번째는 절반 만에 옵니다.
  eventMinutes: [52, 68], // 선택 사건이 찾아오는 간격의 범위
  goodEventChance: 0.3, // 선택 사건이 좋은 사건일 확률
  troubleRest: 10,       // 방해와 사건이 바로 이어지지 않게 두는 시간
  troubleSafeMinutes: 18, // 0시 직전 이 시간에는 찾아오지 않음
  troubleSeconds: 14,   // 미니게임에서 버티는 시간 (실제 초)
  troubleLives: 3,      // 이만큼 놓치면 실패
  troubleWinPeople: 0.04, // 막았을 때 모이는 인원 (정족수에 대한 비율)
  troubleWinFunds: 4,
  troubleLosePeople: 0.08, // 못 막았을 때 떠나는 인원 (지금 인원에 대한 비율)
  troubleLoseMorale: 15,
  finalPeople: 0.08,    // 0시 결전에서 이기면 늘어나는 인원의 비율. 지면 그 자리에서 실패합니다.

  // 확성기 대결. 막대의 빠르기와 상대의 힘은 timing.js의 TIMING에, 0시의 결전은 final.js의 FINAL에 있습니다.
  duelSeconds: 16,
  duelHit: 15.5,
  duelMiss: 6,

  // 시작 화면 배경
  crowdSpacing: 34,
  candleRatio: 0.55,
};

const STATS = ["promo", "logic", "unity"];
const STAT_NAMES = { promo: "홍보", logic: "논리", unity: "결속" };
const STAT_USES = { promo: "생중계", logic: "대자보, 발언대", unity: "모금, 공연, 나누기, 사기 유지" };
// 위원장의 능력을 올리는 화면에서, 모든 능력에 공통인 효과 말고 더 좋아지는 것
const LEADER_USES = { promo: " (함성도)", logic: "", unity: " (사기 유지도)" };
// 능력을 나누는 화면의 설명
const LEADER_GUIDE = { promo: "함성을 듣고 더 많이 모임", logic: "논리로 푸는 사건에 유리함", unity: "사기가 천천히 떨어짐" };
const STAT_COLORS = { promo: "#ffb454", logic: "#6bbcff", unity: "#ff8397" };

// ===== 시작할 때 찍는 스킬 =====
// value: 1레벨마다 오르는 값. 설명의 {value} 자리에도 들어갑니다.
const SKILL_MAX = 3;
// 난이도. default가 있는 난이도가 처음에 골라져 있습니다.
// points: 처음에 받는 스킬 포인트, stats: 처음에 위원장의 능력에 나누는 점수, people: 사람이 모이는 정도, gap: 방해가 찾아오는 간격의 배율
// foe: 0시의 결전에서 상대가 미는 힘의 배율, words: 외울 구호의 길이에 더하는 값
const DIFFICULTIES = {
  easy: { name: "쉬움", points: 8, stats: 14, people: 1.05, gap: 1.3, foe: 0.75, words: -1, text: "사람이 잘 모이고 방해가 뜸합니다." },
  normal: { name: "보통", points: 6, stats: 10, people: 0.95, gap: 1, foe: 1, words: 0, text: "알맞게 모이고 알맞게 방해합니다.", default: true },
  hard: { name: "어려움", points: 4, stats: 6, people: 0.71, gap: 0.7, foe: 1.1, words: 0, text: "사람이 더디게 모이고 방해가 잦습니다." },
};
const SKILLS = {
  promo: { name: "홍보 감각", value: 10, text: "생중계와 함성 효과 +{value}%" },
  logic: { name: "말솜씨", value: 10, text: "대자보와 자유 발언대 효과 +{value}%" },
  unity: { name: "친화력", value: 10, text: "모금, 공연, 야광봉 효과 +{value}%" },
  charisma: { name: "카리스마", value: 5, text: "연설로 모이는 인원 +{value}%" },
  speed: { name: "추진력", value: 5, text: "활동이 {value}% 빨리 끝남" },
  funds: { name: "살림꾼", value: 6, text: "시작 자금 +{value}만원, 모금 +{value}%" },
  mental: { name: "강철 멘탈", value: 10, text: "사기가 {value}% 덜 깎임" },
  reflex: { name: "순발력", value: 8, text: "방해를 막을 때 여유가 {value}% 늘어남" },
};

// 짝이 되는 활동. 동시에 하면 두 활동의 효과가 커집니다. 같은 짝을 연달아 하면 커지지 않습니다.
const PAIR_BONUS = 1.5;
const PAIRS = [
  { jobs: ["live", "debate"], name: "생방송 연설" },
  { jobs: ["fund", "show"], name: "모금 콘서트" },
  { jobs: ["poster", "candle"], name: "빛나는 게시판" },
];

// ===== 처음에 함께할 임원 후보 =====
// look은 art.js의 LOOKS 번호입니다.
const STARTERS = [
  { name: "사진 동아리장", look: 3, promo: 10, logic: 5, unity: 5, text: "SNS 생중계가 특기" },
  { name: "철학과 토론왕", look: 2, promo: 5, logic: 10, unity: 5, text: "대자보와 자유 발언대가 특기" },
  { name: "체육과 응원단장", look: 6, promo: 5, logic: 5, unity: 10, text: "모금, 공연, 야광봉이 특기" },
  { name: "도서관 지킴이", look: 1, promo: 7, logic: 7, unity: 7, text: "무엇이든 골고루 잘함" },
];

// ===== 활동 =====
// minutes: 걸리는 시간 (게임 속 분), stat: 이 능력이 높은 임원이 맡고, 높을수록 효과가 큼
// rest: 끝난 뒤 다시 할 때까지 쉬는 시간, opens: 스테이지를 시작하고 이만큼 지나야 할 수 있음 (게임 속 분)
// 효과의 크기는 위의 SETTINGS에, 끝났을 때 하는 일은 activities.js의 finishJob에 있습니다.
const ACTIVITIES = {
  poster: { name: "대자보 붙이기", minutes: 14, cost: 4, rest: 5, stat: "logic", text: "계속 빨리 모임" },
  fund: { name: "모금함 돌리기", minutes: 15, cost: 0, rest: 15, stat: "unity", text: "인원만큼 + 터치" },
  live: { name: "SNS 생중계", minutes: 14, cost: 5, rest: 6, stat: "promo", text: "잠깐 빨리 모임" },
  debate: { name: "자유 발언대", minutes: 12, cost: 4, rest: 6, opens: 90, stat: "logic", text: "한꺼번에 모임" },
  show: { name: "응원 공연", minutes: 12, cost: 6, rest: 6, opens: 60, stat: "unity", text: "사기 회복" },
  candle: { name: "야광봉 나누기", minutes: 14, cost: 6, rest: 6, opens: 120, stat: "unity", text: "친구를 데려옴" },
};

// ===== 스테이지 =====
// par: 이 스테이지에서 보통으로 치는 능력. 능력이 이보다 높으면 효과가 커집니다.
// final: 0시 결전의 방식(final.js)과 하는 방법
// gift: 나누기 활동에서 나눠 주는 것
// recruit: 영입하는 임원의 능력을 모두 더한 값의 범위
// recruitCost: 능력의 합이 가장 낮은 임원과 가장 높은 임원의 가격
// chants: 단상에서 외치는 말, opening과 clear와 fail: 시작, 성공, 실패 애니메이션의 자막 (장면마다 하나씩 다섯 줄)
const STAGES = [
  {
    name: "학생총회", goal: "학생회장 탄핵", quorum: 500, par: 6, recruit: [26, 32], recruitCost: [27, 33], price: 1, bonus: 0,
    crowd: "학생", candle: 0.12, gift: "야광봉",
    intro: "학생회장이 학생회비 사용처를 숨기고, 총회까지 열지 못하게 막고 있습니다.\n단상에 올라 오늘 밤 0시까지 학생 500명을 모으세요!",
    opening: [
      "모두가 조금씩 낸 학생회비가 모였습니다.",
      "그날 밤, 학생회장이 회비를 들고 나옵니다...",
      "화단에 땅을 파고 몰래 묻어 버렸습니다!",
      "따지러 오자 총회장 문까지 잠급니다!",
      "이대로 있을 수 없습니다. 단상에 오를 때입니다!",
    ],
    clear: [
      "0시, 학생들이 총회장 앞을 가득 메웠습니다.",
      "잠긴 문이 활짝 열렸습니다!",
      "화단에서는 숨겨 둔 회비가 나왔습니다!",
      "총회에서 학생회장 탄핵안이 가결됐습니다!",
      "그때, 다른 학교에서 전화가 걸려 옵니다...",
    ],
    fail: [
      "0시가 됐지만 빈자리가 너무 많았습니다.",
      "학생회장이 웃으며 문을 다시 잠급니다.",
      "회비는 아직 화단 속에 있습니다...",
      "하지만 남은 친구들이 다가옵니다.",
      "다시 외치면 더 많이 모일 거예요!",
    ],
    win: "학생 총회가 성사되어 학생회장 탄핵안이 가결되었습니다!\n소문을 들은 다른 학교 학생들이 연락해 옵니다.",
    final: { type: "duel", title: "확성기 대결", hint: "흰 막대가 초록 칸에 올 때 누르세요!" },
    foe: "학생회장", foeLine: "총회는 무효입니다!",
    chants: ["학생회장 탄핵!", "회비를 공개하라!", "총회를 열자!"],
    troubles: ["ripper", "loud"],
    events: ["hall", "tempt", "rain", "exam", "mic", "coffee", "puppy", "alumni", "busking"],
  },
  {
    name: "전국 학생총회", goal: "이사장 탄핵반대", quorum: 10000, par: 10.4, recruit: [32, 38], recruitCost: [30, 36], price: 2, bonus: 60,
    crowd: "학생", candle: 0.35, gift: "야광봉",
    intro: "이번에는 늘 학생 편에 서 온 대학 이사장을 부당하게 몰아내려 합니다.\n0시까지 전국의 학생 10,000명을 모아 탄핵 반대의 뜻을 보여 주세요!",
    opening: [
      "다른 학교 학생이 급한 소식을 가져왔습니다.",
      "대학에 먹구름이 몰려오고 있었습니다...",
      "추진단이 이사장을 몰아내려 합니다!",
      "전국의 학생들이 버스를 타고 모입니다!",
      "대학 본관 앞에 새 단상이 세워졌습니다!",
    ],
    clear: [
      "전국에서 온 함성이 대학을 감쌉니다.",
      "먹구름이 걷히고 있습니다!",
      "추진단이 서류를 흘리며 달아납니다!",
      "학생들이 이사장과 대학을 지켜 냈습니다!",
      "떨어진 서류에 뜻밖의 이름이 있습니다...",
    ],
    fail: [
      "모인 사람이 조금 모자랐습니다.",
      "먹구름이 짙어지고 비가 쏟아집니다...",
      "추진단이 대학 본관을 막아섭니다.",
      "우산 하나에 친구들이 모여듭니다.",
      "비가 그치면 다시 외칩시다!",
    ],
    win: "전국 학생총회가 성사되어 이사장 탄핵 시도가 멈췄습니다!\n하지만 그 뒤에 나라의 지도자가 있었다는 사실이 드러납니다.",
    final: { type: "echo", title: "구호 따라 외치기", hint: "위원장이 외친 구호를 순서대로 누르세요!" },
    foe: "탄핵 추진단", foeLine: "학생들은 돌아가라!",
    chants: ["탄핵 반대!", "대학의 독립!", "대학을 지키자!"],
    troubles: ["rumor", "ripper", "loud"],
    events: ["warning", "server", "bus", "interview", "papers", "coffee", "viral", "alumni", "visitors"],
  },
  {
    name: "국민 촛불집회", goal: "지도자 탄핵", quorum: 1000000, par: 14, recruit: [42, 48], recruitCost: [70, 86], price: 4, bonus: 60,
    crowd: "시민", candle: 0.9, gift: "촛불",
    intro: "학생들의 외침이 온 나라로 번졌습니다. 이제 시민들이 함께합니다.\n0시까지 광장에 촛불 1,000,000개를 밝혀 지도자를 탄핵시키세요!",
    opening: [
      "서류의 진실이 온 나라에 알려졌습니다.",
      "지도자는 커튼을 치고 듣지 않습니다.",
      "어두운 도시에 촛불 하나가 켜졌습니다...",
      "하나둘, 촛불이 번져 갑니다!",
      "이제 시민들도 함께 광장으로 나섭니다!",
    ],
    clear: [
      "끝없는 촛불이 광장을 채웠습니다.",
      "굳게 닫힌 커튼이 마침내 열립니다.",
      "지도자 탄핵안이 가결되었습니다!",
      "국민이 이겼습니다!",
      "우리의 밤은 역사가 되었습니다.",
    ],
    fail: [
      "광장의 촛불이 조금 모자랐습니다.",
      "홍보단의 확성기 소리가 거리를 덮습니다.",
      "찬바람에 촛불이 하나둘 꺼집니다...",
      "그래도 마지막 촛불 하나가 남았습니다.",
      "불씨를 나눠 다시 밝혀 봅시다!",
    ],
    // 이만큼 모아서 이기면 볼 수 있는 숨겨진 이야기
    secretPeople: 2000000,
    secret: [
      "200만 촛불이 한목소리로 외칩니다.",
      "그리고 새 지도자를 뽑는 날이 왔습니다.",
      "국민은 광장의 위원장을 선택했습니다!",
      "언제나 국민의 목소리를 듣겠습니다.",
      "그날 이후, 커튼은 다시 닫히지 않았습니다.",
    ],
    win: "광장을 가득 메운 촛불 앞에서 지도자 탄핵안이 가결되었습니다!",
    final: { type: "guard", title: "촛불 지키기", hint: "꺼진 촛불을 켜고, 바람이 멈추면 함성!" },
    foe: "지도자 홍보단", foeLine: "촛불은 곧 꺼진다!",
    chants: ["지도자 탄핵!", "촛불은 안 꺼진다!", "국민이 주인이다!"],
    troubles: ["wind", "rumor", "loud"],
    events: ["square", "network", "cold", "toilet", "riceball", "meteor", "viral", "visitors"],
  },
];

// ===== 방해: 미니게임 =====
// type: spots(여섯 자리 중 문제가 생긴 곳 누르기), lanes(떨어지는 소문 골라내기), duel(타이밍 맞추기)
const TROUBLES = {
  ripper: { name: "대자보 철거반", type: "spots", hint: "모자 쓴 철거반만 누르세요! 구경하는 친구는 두세요." },
  wind: { name: "촛불을 끄는 강풍", type: "spots", hint: "꺼진 촛불을 눌러 다시 밝히세요!" },
  rumor: { name: "가짜뉴스 유포단", type: "lanes", hint: "가짜 소문만 누르세요! 사실은 그냥 보내세요." },
  loud: { name: "맞불 확성기단", type: "duel", hint: "흰 막대가 초록 칸에 올 때 누르세요!" },
};
const RUMORS = {
  fake: ["집회 취소됐대", "돈 받고 온대", "벌써 끝났대", "가면 퇴학이래", "아무도 안 간대", "장소 바뀌었대"],
  real: ["예정대로 열려요", "누구나 와도 돼요", "질서를 지켜요", "간식도 나눠줘요", "함께 청소해요"],
};

// ===== 방해: 선택 사건 =====
// cost: 돈으로 해결, stat과 need: 모든 임원의 능력 합이 모자라지 않아야 고를 수 있음
// people: 떠나는 인원의 비율, morale: 사기 변화
// good: 반가운 사건. join: 모이는 인원 (정족수에 대한 비율), funds: 받는 자금
// wish: 위원장의 능력 하나가 오르는 범위. 어떤 능력이 얼마나 오를지는 랜덤입니다.
// 처음 하는 사람에게 1스테이지에서 차례로 보여 주는 안내. 끝내는 조건은 game.js의 GUIDE_DONE에 있습니다.
const GUIDE = {
  shout: "그림을 톡톡 두드려(스페이스) 함성을 질러요!",
  poster: "대자보를 붙이면 사람이 더 빨리 모입니다!",
  fund: "쉬는 임원이 있으면 모금함을 돌려 보세요!",
  recruit: "자금이 모이면 임원을 더 영입해 보세요!",
};

// 같은 스테이지에 같은 사건은 두 번 나오지 않습니다. 등장 장면은 events.js에 있습니다.
const EVENTS = {
  hall: {
    title: "갑자기 꺼진 조명", text: "학생회장이 손을 써서 총회장의 전기가 끊겼습니다!",
    options: [
      { label: "발전기를 빌린다", cost: 6, done: "전보다 더 환해졌습니다!" },
      { label: "학칙을 들고 따진다", stat: "logic", need: 23, done: "담당자가 진땀을 흘리며 전기를 다시 켰습니다!" },
      { label: "휴대폰 불빛으로 버틴다", people: 0.1, done: "어두워서 몇 명이 집으로 돌아갔습니다." },
    ],
  },
  tempt: {
    title: "솔깃한 제안", text: "상대편이 우리 임원에게 좋은 자리를 줄 테니 그만두라고 합니다!",
    options: [
      { label: "밥을 사 주며 다독인다", cost: 5, morale: 10, done: "배가 부르니 마음도 든든해졌습니다!" },
      { label: "밤새 이야기를 나눈다", stat: "unity", need: 23, done: "서로를 더 믿게 되었습니다!" },
      { label: "모른 척한다", morale: -22, done: "분위기가 어색해졌습니다..." },
    ],
  },
  warning: {
    title: "징계 경고장", text: "집회를 그만두지 않으면 징계하겠다는 경고장이 날아왔습니다!",
    options: [
      { label: "법률 상담을 받는다", cost: 7, done: "근거 없는 경고라는 답을 받았습니다!" },
      { label: "공개 반박문을 쓴다", stat: "logic", need: 39, done: "반박문이 화제가 되어 경고가 철회됐습니다!" },
      { label: "무시하고 버틴다", morale: -22, done: "다들 얼굴이 불안해 보입니다..." },
    ],
  },
  server: {
    title: "누리집 접속 마비", text: "누군가 생중계 누리집에 한꺼번에 접속해 멈추게 했습니다!",
    options: [
      { label: "서버를 늘린다", cost: 7, done: "이제 끄떡없습니다!" },
      { label: "직접 전화로 알린다", stat: "unity", need: 39, done: "목소리를 들으니 더 믿음이 간다고 합니다!" },
      { label: "풀릴 때까지 기다린다", people: 0.1, done: "소식을 못 본 사람들이 돌아갔습니다." },
    ],
  },
  square: {
    title: "광장 사용 불허", text: "광장을 쓸 수 없다는 통보가 왔습니다!",
    options: [
      { label: "옆 도로까지 빌린다", cost: 8, done: "오히려 자리가 더 넓어졌습니다!" },
      { label: "법원에 이의를 신청한다", stat: "logic", need: 57, done: "집회의 자유가 인정됐습니다!" },
      { label: "흩어져서 모인다", people: 0.1, done: "길을 찾지 못한 사람들이 돌아갔습니다." },
    ],
  },
  coffee: {
    good: true, title: "커피차 등장", text: "이름을 밝히지 않은 분이 커피차를 보내 주셨습니다!",
    options: [{ label: "감사히 마신다", morale: 35, done: "모두 힘이 솟습니다!" }],
  },
  rain: {
    title: "갑자기 내린 비", text: "맑던 하늘에서 비가 쏟아집니다! 사람들이 지붕을 찾아 두리번거립니다.",
    options: [
      { label: "우비를 나눠 준다", cost: 5, done: "알록달록한 우비로 광장이 환해졌습니다!" },
      { label: "다 함께 노래를 부른다", stat: "unity", need: 17, done: "비를 맞으며 부른 노래가 더 크게 울렸습니다!" },
      { label: "그칠 때까지 버틴다", people: 0.1, done: "옷이 젖은 사람들이 집으로 돌아갔습니다." },
    ],
  },
  exam: {
    title: "내일 아침 쪽지 시험", text: "하필 오늘 밤, 내일 아침에 시험을 본다는 공지가 올라왔습니다!",
    options: [
      { label: "광장에 공부 천막을 친다", cost: 5, done: "공부하며 자리를 지키는 학생이 늘었습니다!" },
      { label: "요약본을 만들어 돌린다", stat: "logic", need: 17, done: "시험에 나올 것만 쏙쏙 뽑았다고 소문이 났습니다!" },
      { label: "각자 알아서 한다", people: 0.1, done: "몇 명이 도서관으로 떠났습니다." },
    ],
  },
  mic: {
    title: "고장 난 마이크", text: "마이크에서 삐 소리만 납니다. 뒤쪽까지 목소리가 들리지 않습니다!",
    options: [
      { label: "새 마이크를 빌린다", cost: 5, done: "목소리가 운동장 끝까지 들립니다!" },
      { label: "릴레이로 말을 전한다", stat: "promo", need: 17, done: "앞줄부터 뒷줄까지 말이 파도처럼 전해졌습니다!" },
      { label: "목으로 버틴다", morale: -22, done: "모두 목이 쉬어 버렸습니다..." },
    ],
  },
  bus: {
    title: "끊기는 막차", text: "멀리서 온 학생들이 막차 시간 때문에 발을 구릅니다!",
    options: [
      { label: "돌아갈 버스를 빌린다", cost: 7, done: "마음 놓고 끝까지 함께하기로 했습니다!" },
      { label: "재워 줄 친구를 찾는다", stat: "unity", need: 31, done: "학교가 달라도 모두 친구가 되었습니다!" },
      { label: "잘 가라고 인사한다", people: 0.1, done: "아쉬워하며 막차를 타러 떠났습니다." },
    ],
  },
  interview: {
    title: "잘려 나간 인터뷰", text: "우리가 한 말이 앞뒤가 잘린 채 방송에 나갔습니다!",
    options: [
      { label: "전체 영상을 광고로 낸다", cost: 7, done: "진짜 내용을 본 사람들이 우리 편이 되었습니다!" },
      { label: "해명 영상을 찍는다", stat: "promo", need: 31, done: "재치 있는 해명이 더 큰 화제가 되었습니다!" },
      { label: "대응하지 않는다", people: 0.1, done: "오해한 사람들이 자리를 떠났습니다." },
    ],
  },
  papers: {
    title: "사라진 서명지", text: "밤새 받은 서명지 상자가 감쪽같이 사라졌습니다!",
    options: [
      { label: "온라인 서명판을 만든다", cost: 7, done: "잃어버린 것보다 더 많이 모였습니다!" },
      { label: "기록을 뒤져 되살린다", stat: "logic", need: 31, done: "꼼꼼히 남긴 기록 덕분에 모두 되찾았습니다!" },
      { label: "처음부터 다시 받는다", morale: -22, done: "맥이 풀리지만 다시 펜을 들었습니다..." },
    ],
  },
  network: {
    title: "먹통이 된 휴대폰", text: "사람이 너무 많아 광장에서 휴대폰이 터지지 않습니다!",
    options: [
      { label: "이동 기지국을 부른다", cost: 8, done: "현장 소식이 다시 퍼져 나갑니다!" },
      { label: "손팻말로 소식을 전한다", stat: "promo", need: 45, done: "손에서 손으로 소식이 퍼졌습니다!" },
      { label: "풀릴 때까지 기다린다", people: 0.1, done: "일행을 놓친 사람들이 돌아갔습니다." },
    ],
  },
  cold: {
    title: "매서운 한파", text: "기온이 뚝 떨어졌습니다. 촛불을 든 손이 꽁꽁 얼었습니다!",
    options: [
      { label: "손난로를 나눠 준다", cost: 8, done: "손도 마음도 따뜻해졌습니다!" },
      { label: "어깨동무하고 뛴다", stat: "unity", need: 45, done: "땀이 날 만큼 후끈해졌습니다!" },
      { label: "이를 악물고 버틴다", morale: -22, done: "모두 덜덜 떨고 있습니다..." },
    ],
  },
  toilet: {
    title: "화장실 대란", text: "화장실 줄이 광장을 한 바퀴 돌았습니다!",
    options: [
      { label: "이동식 화장실을 빌린다", cost: 8, done: "모두의 얼굴이 편안해졌습니다!" },
      { label: "빈 곳을 찾아 지도를 만든다", stat: "logic", need: 45, done: "지도 한 장으로 줄이 사라졌습니다!" },
      { label: "참아 보자고 한다", people: 0.1, done: "급한 사람들이 먼저 떠났습니다." },
    ],
  },
  riceball: {
    good: true, title: "시장에서 온 주먹밥", text: "시장 상인들이 밤새 만든 주먹밥을 한가득 가져오셨습니다!",
    options: [{ label: "맛있게 나눠 먹는다", morale: 35, done: "든든하게 먹고 다시 일어섰습니다!" }],
  },
  puppy: {
    good: true, title: "광장에 온 강아지", text: "산책하던 강아지가 단상 앞까지 달려와 꼬리를 흔듭니다!",
    options: [
      { label: "다 함께 쓰다듬는다", morale: 35, done: "모두의 얼굴에 웃음꽃이 피었습니다!" },
      { label: "마스코트로 임명한다", join: 0.05, done: "강아지를 보러 온 사람들이 자리를 잡았습니다!" },
    ],
  },
  alumni: {
    good: true, title: "졸업한 선배의 봉투", text: "졸업한 선배가 힘내라며 두툼한 봉투를 건넸습니다!",
    options: [
      { label: "활동비로 쓴다", funds: 8, done: "덕분에 할 수 있는 일이 늘었습니다!" },
      { label: "모두에게 간식을 산다", morale: 35, done: "따뜻한 간식에 모두 힘이 났습니다!" },
    ],
  },
  busking: {
    good: true, title: "깜짝 거리 공연", text: "지나가던 거리 악사가 우리를 위해 한 곡 연주하겠다고 합니다!",
    options: [
      { label: "단상을 내어 준다", join: 0.05, done: "노랫소리를 듣고 사람들이 모여들었습니다!" },
      { label: "다 함께 따라 부른다", morale: 35, done: "한목소리로 부르니 힘이 솟습니다!" },
    ],
  },
  viral: {
    good: true, title: "영상이 화제", text: "누군가 찍은 우리 영상이 순식간에 화제가 되었습니다!",
    options: [
      { label: "다음 영상을 올린다", join: 0.05, done: "영상을 본 사람들이 직접 찾아왔습니다!" },
      { label: "후원 계좌를 알린다", funds: 8, done: "곳곳에서 응원의 후원금이 들어왔습니다!" },
    ],
  },
  visitors: {
    good: true, title: "멀리서 온 버스", text: "먼 도시에서 함께하겠다며 버스를 빌려 타고 왔습니다!",
    options: [
      { label: "앞자리를 내어 준다", join: 0.05, done: "박수를 받으며 자리를 채웠습니다!" },
      { label: "단상에서 소개한다", morale: 35, done: "멀리서 온 응원에 모두 가슴이 뜨거워졌습니다!" },
    ],
  },
  meteor: {
    good: true, title: "밤하늘의 별똥별", text: "광장 위로 별똥별이 쏟아집니다! 모두 하늘을 올려다봅니다.",
    options: [{ label: "다 함께 소원을 빈다", wish: [2, 5], done: "소원이 이루어졌습니다!" }],
  },
};

const RECRUIT_TITLES = [
  "국문과 새내기", "컴공과 복학생", "체육과 응원단장", "미대 졸업반", "경영학과 총무",
  "철학과 토론왕", "방송부 아나운서", "사진 동아리장", "밴드부 보컬", "도서관 지킴이",
  "통계학과 조교", "연극부 연출",
];
const TRAININGS = { promo: "발성 연습", logic: "원고 다듬기", unity: "구호 맞추기" };
// 단상에서 외치는 말. 스테이지의 chants와 번갈아 나옵니다.
const SPEECHES = ["함께해 주십시오!", "우리 목소리를 냅시다!", "0시까지 함께합시다!", "앞으로 모여 주세요!"];

// 업적. 이루는 조건은 저마다 그 일이 일어나는 곳에서 earn("이름")으로 부릅니다.
const ACHIEVEMENTS = {
  shout: { name: "첫 함성", text: "함성 게이지를 채워 크게 외치기" },
  stage1: { name: "회비를 지킨 밤", text: "1스테이지 성공하기" },
  stage2: { name: "학생의 편에 서서", text: "2스테이지 성공하기" },
  ending: { name: "백만 개의 촛불", text: "3스테이지까지 모두 성공하기" },
  team: { name: "여섯이서 한마음", text: "임원을 최대 인원까지 모으기" },
  flawless: { name: "철벽 방어", text: "방해 미니게임을 한 번도 놓치지 않고 막기 (확성기 대결 제외)" },
  pairs: { name: "환상의 짝꿍", text: "한 게임에서 세 가지 짝을 모두 이루기" },
  lucky: { name: "복이 굴러온 날", text: "한 게임에서 좋은 사건을 네 번 만나기" },
  double: { name: "발 디딜 틈 없는 광장", text: "정족수의 두 배를 모아 스테이지 성공하기" },
  unbroken: { name: "꺾이지 않는 마음", text: "한 번도 실패하지 않고 3스테이지까지 성공하기" },
  hard: { name: "가시밭길 위원장", text: "어려움 난이도로 3스테이지까지 성공하기" },
  secret: { name: "커튼 너머의 아침", text: "상상보다 훨씬 많은 촛불이 모인 밤, 그 뒤의 이야기 보기" },
  gradeS: { name: "전설의 촛불", text: "최종 등급 S 받기" },
};

// 마지막에 받는 등급. 세 스테이지의 (모인 인원 ÷ 정족수) 평균이 rate 이상이면 받습니다.
// 난이도마다 모이는 정도(people)가 다르므로 그만큼 나누어 견줍니다.
const GRADES = [
  { rate: 1.8, name: "S", text: "역사 교과서에 실릴 전설의 촛불" },
  { rate: 1.5, name: "A", text: "온 나라를 움직인 촛불" },
  { rate: 1.2, name: "B", text: "모두의 기억에 남을 촛불" },
  { rate: 0, name: "C", text: "간신히 지켜 낸 소중한 촛불" },
];
