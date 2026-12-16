// celebrations: a chime and a confetti burst when a goal reaches its target.
// goals that were already hit on an earlier visit stay quiet. the sound can be turned off.

const CELEBRATED_KEY = "celebrated-goals";
const SOUND_KEY = "celebrate-sound";

function loadHitIds() {
  try {
    return new Set(JSON.parse(localStorage.getItem(CELEBRATED_KEY) || "[]"));
  } catch (e) {
    return new Set();
  }
}

function saveHitIds(ids) {
  try {
    localStorage.setItem(CELEBRATED_KEY, JSON.stringify([...ids]));
  } catch (e) {
    // storage can be blocked; celebrations still work, they just may repeat
  }
}

function soundOn() {
  try {
    return localStorage.getItem(SOUND_KEY) !== "off";
  } catch (e) {
    return true;
  }
}

function setSoundOn(on) {
  try {
    localStorage.setItem(SOUND_KEY, on ? "on" : "off");
  } catch (e) {
    // ignore
  }
}

// hitGoals: [{ id, name }] for every goal at or over its target right now.
// the first time we see the page, the hit goals are just recorded.
// after that, any goal that was not hit last time gets celebrated.
function checkCelebrations(hitGoals) {
  const hadRecord = localStorage.getItem(CELEBRATED_KEY) !== null;
  const previous = loadHitIds();
  const current = new Set(hitGoals.map((g) => g.id));
  saveHitIds(current);

  if (!hadRecord) return;
  const fresh = hitGoals.filter((g) => !previous.has(g.id));
  if (fresh.length) celebrate(fresh[0].name);
}

function celebrate(name) {
  if (soundOn()) playChime();
  const reduceMotion = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  if (!reduceMotion) confetti();
}

// a short rising chime, made with the web audio api so no sound file is needed
function playChime() {
  try {
    const Ctx = window.AudioContext || window.webkitAudioContext;
    if (!Ctx) return;
    const ctx = new Ctx();
    const notes = [523.25, 659.25, 783.99, 1046.5]; // C5, E5, G5, C6
    notes.forEach((freq, i) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      const t = ctx.currentTime + i * 0.12;
      osc.type = "sine";
      osc.frequency.value = freq;
      gain.gain.setValueAtTime(0.0001, t);
      gain.gain.exponentialRampToValueAtTime(0.2, t + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.6);
      osc.connect(gain).connect(ctx.destination);
      osc.start(t);
      osc.stop(t + 0.65);
    });
    setTimeout(() => ctx.close(), 1500);
  } catch (e) {
    console.error(e);
  }
}

// a burst of falling colored pieces across the screen, removed after a few seconds
function confetti() {
  const colors = ["#b6ff3b", "#fbbf24", "#3ddc84", "#e8ece6", "#ff6b6b"];
  const layer = document.createElement("div");
  layer.className = "confetti-layer";
  for (let i = 0; i < 90; i++) {
    const piece = document.createElement("span");
    piece.className = "confetti-piece";
    piece.style.left = `${Math.random() * 100}%`;
    piece.style.background = colors[i % colors.length];
    piece.style.animationDelay = `${Math.random() * 0.4}s`;
    piece.style.animationDuration = `${2 + Math.random() * 1.5}s`;
    piece.style.setProperty("--drift", `${(Math.random() - 0.5) * 160}px`);
    piece.style.setProperty("--spin", `${Math.random() * 720 - 360}deg`);
    layer.appendChild(piece);
  }
  document.body.appendChild(layer);
  setTimeout(() => layer.remove(), 4000);
}

// a small button that turns the chime on or off, remembered on this device
function soundToggleButton() {
  const btn = document.createElement("button");
  btn.type = "button";
  btn.className = "link-button sound-toggle";
  const paint = () => {
    btn.textContent = soundOn() ? "sound: on" : "sound: off";
  };
  btn.addEventListener("click", () => {
    setSoundOn(!soundOn());
    paint();
  });
  paint();
  return btn;
}
