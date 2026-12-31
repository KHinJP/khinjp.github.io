// 업적을 이루었는지 기록하고 알려 줍니다. 업적의 종류와 문구는 data.js의 ACHIEVEMENTS에 있습니다.
// 이룬 업적은 이 기기에만 저장합니다. 결전 연습에서는 기록하지 않습니다.

const ACHIEVEMENT_KEY = "studentAssembly.achievements";
const TOAST_SECONDS = 3;
const toast = document.getElementById("toast");
let earnedIds = null; // 저장이 막힌 브라우저에서도 같은 업적을 거듭 알리지 않게 들고 있습니다.
let toastQueue = [];

function earnedList() {
  if (!earnedIds) {
    const saved = readStorage(ACHIEVEMENT_KEY);
    earnedIds = Object.keys(ACHIEVEMENTS).filter((id) => Array.isArray(saved) && saved.includes(id));
  }
  return earnedIds;
}

function earn(id) {
  if (run.practice || earnedList().includes(id)) return;
  earnedIds.push(id);
  writeStorage(ACHIEVEMENT_KEY, earnedIds);
  toastQueue.push(id);
  if (toastQueue.length === 1) showToast();
}
function showToast() {
  toast.textContent = `업적 달성! ${ACHIEVEMENTS[toastQueue[0]].name}`;
  toast.hidden = false;
  toast.showPopover?.(); // 창이 열려 있어도 그 위에 보이게 합니다.
  playSound("pair");
  setTimeout(() => {
    toast.hidePopover?.();
    toast.hidden = true;
    toastQueue.shift();
    if (toastQueue.length) showToast();
  }, TOAST_SECONDS * 1000);
}

function openAchievements() {
  const list = Object.entries(ACHIEVEMENTS);
  openDialog({
    title: `업적 ${earnedList().length}/${list.length}`,
    text: list.map(([id, { name, text }]) => `${earnedList().includes(id) ? "★" : "☆"} ${name}: ${text}`).join("\n"),
    list: true,
    buttons: [{ label: "닫기" }],
    cancel() {},
  });
}
