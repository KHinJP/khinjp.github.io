// 원스토어 앱 안에서 열렸을 때만 하는 일: 시작 알리기, 일시정지, 뒤로 가기, 전면 광고
// 원스토어는 게임을 iframe으로 엽니다. 웹사이트로 바로 들어오면 SDK를 받지 않으므로 광고도 없습니다.
// 광고 ID는 data.js의 SETTINGS.adPlacement에 있습니다. 비어 있으면 광고 없이 넘어갑니다.

const STORE_SDK = "https://h5sdk.onestore.net/lib/v1.2.0/onestore-h5-sdk.min.js";
const AD_TIMEOUT = 90000; // 광고가 끝났다는 답이 오지 않으면 이만큼 기다린 뒤 게임을 잇습니다. (밀리초)
let store = null;         // 원스토어와 연결되면 SDK가 들어갑니다.
let storePaused = false;  // 앱을 내리거나 광고가 나오는 동안 게임과 소리를 멈춥니다.

async function connectStore() {
  if (window.parent === window) return;
  try {
    const sdk = (await import(STORE_SDK)).createSDK();
    sdk.on("pause", () => holdGame(true));
    sdk.on("resume", ({ ringerSilent } = {}) => {
      holdGame(false);
      if (typeof ringerSilent === "boolean") applyRinger(ringerSilent);
    });
    sdk.onBackPressed(goBack);
    const info = await sdk.initializeAsync();
    if (info.err) return;
    store = sdk;
    applyRinger(info.ringerSilent);
    for (const side of ["top", "right", "bottom", "left"]) {
      document.body.style.setProperty(`--safe-${side}`, `${info.safeArea?.[side] || 0}px`);
    }
    if (currentScreen === "title") showScreen("title"); // 웹사이트용 소개를 숨깁니다.
    if (SETTINGS.adPlacement) sdk.ads.loadInterstitial({ placementId: SETTINGS.adPlacement });
    sdk.setLoadingProgress(100);
    await sdk.startGameAsync();
  } catch (error) {
    console.warn("원스토어에 연결하지 못했습니다.", error.reason, error.message);
  }
}

function holdGame(hold) {
  storePaused = hold;
  if (hold) audio?.suspend().catch(() => {});
  else audio?.resume().catch(() => {});
}
// 휴대폰이 무음이면 소리를 끄고, 아니면 전에 고른 대로 합니다. 게임의 소리 버튼으로 다시 바꿀 수 있습니다.
function applyRinger(silent) { applyMute(Boolean(silent) || readStorage(MUTE_KEY) === true); }

// 광고를 보여 주고 next로 이어 갑니다. 광고가 없거나 실패해도 게임은 이어집니다.
function showAd(next) {
  if (!store || !SETTINGS.adPlacement || !store.ads.isSupported("interstitial")) return next();
  for (const button of dialog.querySelectorAll("button")) button.disabled = true; // 기다리는 동안 다른 버튼을 누르지 못하게 합니다.
  store.ads.showInterstitialAsync({ placementId: SETTINGS.adPlacement, timeoutMs: AD_TIMEOUT })
    .catch(() => {})
    .then(() => {
      store.ads.loadInterstitial({ placementId: SETTINGS.adPlacement });
      next();
    });
}

window.addEventListener("load", connectStore);
