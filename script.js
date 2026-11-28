/* ============================================================
   Ko Bancha Crorepati? — game logic
   ============================================================ */

// ---------- Data ----------
const QUESTIONS = [
  { q: "What is the capital city of Nepal?", options: ["Pokhara", "Kathmandu", "Chitwan", "Butwal"], answer: 1 },
  { q: "Which planet is known as the Red Planet?", options: ["Earth", "Venus", "Mars", "Jupiter"], answer: 2 },
  { q: "Which is the largest animal in the world?", options: ["Elephant", "Blue Whale", "Giraffe", "Shark"], answer: 1 },
  { q: "How many days are there in a leap year?", options: ["365", "364", "366", "360"], answer: 2 },
  { q: "Which is the largest ocean on Earth?", options: ["Atlantic Ocean", "Indian Ocean", "Pacific Ocean", "Arctic Ocean"], answer: 2 },
  { q: "Which gas do plants absorb from the air?", options: ["Oxygen", "Nitrogen", "Carbon Dioxide", "Hydrogen"], answer: 2 },
  { q: "How many continents are there on Earth?", options: ["5", "6", "7", "8"], answer: 2 },
  { q: "Which is the smallest planet in our solar system?", options: ["Mars", "Mercury", "Venus", "Pluto"], answer: 1 },
  { q: "What is the national bird of Nepal?", options: ["Peacock", "Himalayan Monal (Danphe)", "Crow", "Eagle"], answer: 1 },
  { q: "Which is the longest river in the world?", options: ["Amazon", "Nile", "Ganges", "Yangtze"], answer: 1 },
];

const LADDER = [1000, 5000, 10000, 25000, 50000, 100000, 200000, 500000, 1000000, 10000000];
const SAFE_LEVELS = [3, 6];        // index into LADDER
const QUESTION_TIME = 30;           // seconds
const KEYS = ["A", "B", "C", "D"];

function formatMoney(n) {
  if (n >= 10000000) return "Rs. 1 Crore";
  return "Rs. " + n.toLocaleString("en-IN");
}

// ---------- State ----------
let playerName = "";
let currentIndex = 0;
let bank = 0;
let selected = null;        // option index
let locked = false;
let timerInterval = null;
let timeLeft = QUESTION_TIME;
let lifelines = { fifty: false, audience: false, phone: false };

// ---------- DOM ----------
const $ = (id) => document.getElementById(id);
const screens = {
  start: $("start-screen"),
  game: $("game-screen"),
  result: $("result-screen"),
};
const qText = $("q-text");
const qNumber = $("q-number");
const optionsEl = $("options");
const ladderEl = $("ladder");
const timerEl = $("timer");
const timerNum = $("timer-num");
const bankLabel = $("bank-label");
const playerLabel = $("player-label");
const lockBar = $("lock-bar");

// ---------- Screen switching ----------
function showScreen(name) {
  Object.values(screens).forEach((s) => s.classList.remove("active"));
  screens[name].classList.add("active");
}

// ---------- Sound (Web Audio) ----------
let audioCtx = null;
function tone(freq, dur, type = "sine", gain = 0.12, when = 0) {
  try {
    audioCtx = audioCtx || new (window.AudioContext || window.webkitAudioContext)();
    const t = audioCtx.currentTime + when;
    const osc = audioCtx.createOscillator();
    const g = audioCtx.createGain();
    osc.type = type;
    osc.frequency.value = freq;
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(gain, t + 0.02);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    osc.connect(g).connect(audioCtx.destination);
    osc.start(t);
    osc.stop(t + dur + 0.05);
  } catch (e) { /* audio unavailable */ }
}
const sndTick = () => tone(880, 0.08, "square", 0.05);
const sndCorrect = () => { tone(523, 0.16); tone(659, 0.16, "sine", 0.12, 0.1); tone(784, 0.3, "sine", 0.12, 0.2); };
const sndWrong = () => { tone(220, 0.3, "sawtooth", 0.12); tone(160, 0.5, "sawtooth", 0.12, 0.18); };
const sndWin = () => { [523, 659, 784, 1047, 1319].forEach((f, i) => tone(f, 0.35, "sine", 0.12, i * 0.12)); };

// ---------- Start ----------
function init() {
  $("start-form").addEventListener("submit", (e) => {
    e.preventDefault();
    const name = $("player-name").value.trim().slice(0, 20);
    if (!name) { $("player-name").focus(); return; }
    startGame(name);
  });

  $("show-leaderboard").addEventListener("click", () => openLeaderboard());
  $("modal-close").addEventListener("click", closeLeaderboard);
  $("leaderboard-modal").addEventListener("click", (e) => { if (e.target.id === "leaderboard-modal") closeLeaderboard(); });

  $("play-again").addEventListener("click", () => { showScreen("start"); $("player-name").focus(); });
  $("home-btn").addEventListener("click", () => showScreen("start"));

  $("lock-yes").addEventListener("click", lockAnswer);
  $("lock-no").addEventListener("click", () => { selected = null; lockBar.classList.remove("show"); renderOptions(); });

  $("lf-fifty").addEventListener("click", useFifty);
  $("lf-audience").addEventListener("click", useAudience);
  $("lf-phone").addEventListener("click", usePhone);

  $("lifeline-close").addEventListener("click", closeLifelineModal);
  $("lifeline-modal").addEventListener("click", (e) => { if (e.target.id === "lifeline-modal") closeLifelineModal(); });

  $("ladder-toggle").addEventListener("click", () => ladderEl.classList.toggle("open"));
}

function startGame(name) {
  playerName = name;
  currentIndex = 0;
  bank = 0;
  lifelines = { fifty: false, audience: false, phone: false };
  playerLabel.textContent = name;
  updateBank();
  renderLadder();
  renderLifelines();
  showScreen("game");
  showQuestion();
}

// ---------- Ladder ----------
function renderLadder() {
  ladderEl.innerHTML = "";
  // show highest at top
  for (let i = LADDER.length - 1; i >= 0; i--) {
    const step = document.createElement("div");
    step.className = "ladder-step";
    if (SAFE_LEVELS.includes(i)) step.classList.add("safe");
    if (i === currentIndex) step.classList.add("current");
    if (i < currentIndex) step.classList.add("passed");
    step.innerHTML = `<span class="num">${i + 1}</span><span>${formatMoney(LADDER[i])}</span>`;
    ladderEl.appendChild(step);
  }
}

// ---------- Question ----------
function showQuestion() {
  locked = false;
  selected = null;
  lockBar.classList.remove("show");

  const q = QUESTIONS[currentIndex];
  qNumber.textContent = `Question ${currentIndex + 1} / ${QUESTIONS.length}`;
  qText.textContent = q.q;

  // re-animate card
  const card = $("question-card");
  card.style.animation = "none";
  void card.offsetWidth;
  card.style.animation = "pop 0.4s ease both";

  renderOptions();
  renderLadder();
  renderLifelines();
  startTimer();
}

function renderOptions() {
  const q = QUESTIONS[currentIndex];
  optionsEl.innerHTML = "";
  q.options.forEach((opt, i) => {
    const btn = document.createElement("button");
    btn.className = "option";
    btn.dataset.index = i;
    btn.innerHTML = `<span class="key">${KEYS[i]}</span><span>${opt}</span>`;
    if (locked) {
      if (i === q.answer) btn.classList.add("correct");
      if (i === selected && i !== q.answer) btn.classList.add("wrong");
      if (i !== q.answer && i !== selected) btn.classList.add("disabled");
    } else {
      if (i === selected) btn.classList.add("selected");
      btn.addEventListener("click", () => selectOption(i));
    }
    optionsEl.appendChild(btn);
  });
}

function selectOption(i) {
  if (locked) return;
  selected = i;
  renderOptions();
  lockBar.classList.add("show");
  tone(660, 0.08, "square", 0.06);
}

function lockAnswer() {
  if (locked || selected === null) return;
  locked = true;
  stopTimer();
  lockBar.classList.remove("show");

  const q = QUESTIONS[currentIndex];
  const correct = selected === q.answer;
  renderOptions();

  if (correct) {
    sndCorrect();
    bank = LADDER[currentIndex];
    updateBank();

    if (currentIndex === QUESTIONS.length - 1) {
      setTimeout(() => endGame(true), 1800);
    } else {
      setTimeout(() => { currentIndex++; showQuestion(); }, 1800);
    }
  } else {
    sndWrong();
    timerEl.classList.remove("danger");
    // drop to last safe level
    let safeIdx = -1;
    for (const s of SAFE_LEVELS) if (s < currentIndex) safeIdx = s;
    bank = safeIdx >= 0 ? LADDER[safeIdx] : 0;
    updateBank();
    setTimeout(() => endGame(false), 2000);
  }
}

// ---------- Timer ----------
function startTimer() {
  timeLeft = QUESTION_TIME;
  timerNum.textContent = timeLeft;
  timerEl.classList.remove("danger");
  updateTimerRing();
  stopTimer();
  timerInterval = setInterval(() => {
    timeLeft--;
    timerNum.textContent = timeLeft;
    updateTimerRing();
    if (timeLeft <= 5) { timerEl.classList.add("danger"); sndTick(); }
    if (timeLeft <= 0) {
      stopTimer();
      locked = true;
      const q = QUESTIONS[currentIndex];
      // mark correct, no selection
      optionsEl.querySelectorAll(".option").forEach((b) => {
        const i = +b.dataset.index;
        if (i === q.answer) b.classList.add("correct");
        else b.classList.add("disabled");
      });
      sndWrong();
      let safeIdx = -1;
      for (const s of SAFE_LEVELS) if (s < currentIndex) safeIdx = s;
      bank = safeIdx >= 0 ? LADDER[safeIdx] : 0;
      updateBank();
      setTimeout(() => endGame(false), 1800);
    }
  }, 1000);
}
function stopTimer() { if (timerInterval) { clearInterval(timerInterval); timerInterval = null; } }
function updateTimerRing() {
  const pct = Math.max(0, (timeLeft / QUESTION_TIME) * 100);
  timerEl.style.setProperty("--p", pct + "%");
}

// ---------- Bank ----------
function updateBank() {
  bankLabel.textContent = formatMoney(bank);
}

// ---------- Lifelines ----------
function renderLifelines() {
  $("lf-fifty").disabled = lifelines.fifty;
  $("lf-audience").disabled = lifelines.audience;
  $("lf-phone").disabled = lifelines.phone;
}

function useFifty() {
  if (locked || lifelines.fifty) return;
  lifelines.fifty = true;
  renderLifelines();
  const q = QUESTIONS[currentIndex];
  const wrong = q.options.map((_, i) => i).filter((i) => i !== q.answer);
  // remove two random wrong options
  const toHide = wrong.sort(() => Math.random() - 0.5).slice(0, 2);
  optionsEl.querySelectorAll(".option").forEach((b) => {
    if (toHide.includes(+b.dataset.index)) b.classList.add("faded");
  });
  tone(740, 0.1, "square", 0.06);
}

function useAudience() {
  if (locked || lifelines.audience) return;
  lifelines.audience = true;
  renderLifelines();

  const q = QUESTIONS[currentIndex];
  // bias audience toward the correct answer
  const base = q.options.map((_, i) => (i === q.answer ? 0 : 0));
  const shares = q.options.map((_, i) => {
    const r = Math.random();
    return i === q.answer ? 0.45 + r * 0.25 : r * 0.15;
  });
  const total = shares.reduce((a, b) => a + b, 0);
  const pcts = shares.map((s) => Math.round((s / total) * 100));
  // fix rounding drift
  const diff = 100 - pcts.reduce((a, b) => a + b, 0);
  pcts[q.answer] += diff;

  openLifelineModal("👥 Audience Poll");
  const body = $("lifeline-body");
  body.innerHTML = "";
  q.options.forEach((opt, i) => {
    const row = document.createElement("div");
    row.className = "poll-bar-row";
    row.innerHTML = `
      <span class="poll-key">${KEYS[i]}</span>
      <div class="poll-track"><div class="poll-fill" data-i="${i}"></div></div>
      <span class="poll-pct">${pcts[i]}%</span>`;
    body.appendChild(row);
  });
  // animate
  requestAnimationFrame(() => {
    setTimeout(() => {
      body.querySelectorAll(".poll-fill").forEach((f) => { f.style.width = pcts[+f.dataset.i] + "%"; });
    }, 60);
  });
}

function usePhone() {
  if (locked || lifelines.phone) return;
  lifelines.phone = true;
  renderLifelines();

  const q = QUESTIONS[currentIndex];
  const confidence = Math.floor(70 + Math.random() * 25);
  openLifelineModal("📞 Phone a Friend");
  $("lifeline-body").innerHTML = `
    <div class="phone-card">
      <div class="phone-avatar">🧑‍🎓</div>
      <div class="phone-msg">"I'm about <b>${confidence}% sure</b> it's<br>
        <b style="color:var(--gold)">${KEYS[q.answer]} — ${q.options[q.answer]}</b>."</div>
      <div class="phone-hint">(your friend is not always right!)</div>
    </div>`;
}

function openLifelineModal(title) {
  $("lifeline-title").textContent = title;
  $("lifeline-modal").classList.add("open");
}
function closeLifelineModal() { $("lifeline-modal").classList.remove("open"); }

// ---------- End ----------
function endGame(won) {
  stopTimer();
  timerEl.classList.remove("danger");
  if (won) sndWin();

  $("result-emoji").textContent = won ? "🏆" : "🙏";
  $("result-title").textContent = won ? "Crorpati! 🎉" : "Good try!";
  $("result-sub").textContent = won
    ? `You answered all ${QUESTIONS.length} questions correctly!`
    : `You reached Question ${currentIndex + 1} of ${QUESTIONS.length}.`;
  $("result-money").textContent = formatMoney(bank);
  $("result-save").textContent = "Saving your score…";
  $("result-leaderboard").innerHTML = '<div class="empty-note">Loading leaderboard…</div>';

  showScreen("result");
  if (won) confetti();

  saveScore(playerName, bank)
    .then((scores) => {
      $("result-save").textContent = "Your score is on the leaderboard! 🎯";
      $("result-leaderboard").innerHTML = leaderboardHTML(scores, playerName);
    })
    .catch(() => {
      $("result-save").textContent = "Could not save score (server offline).";
    });
}

// ---------- Leaderboard storage (multi-backend) ----------
const APP_CONFIG = window.APP_CONFIG || { leaderboard: "auto" };
const LOCAL_KEY = "kbc_leaderboard_v1";

function storageMode() {
  const m = APP_CONFIG.leaderboard;
  if (m === "firebase" && APP_CONFIG.firebase && APP_CONFIG.firebase.databaseURL) return "firebase";
  if (m === "local") return "local";
  return "auto";
}

function loadLocal() {
  try { return JSON.parse(localStorage.getItem(LOCAL_KEY) || "[]"); } catch { return []; }
}
function saveLocal(scores) {
  try { localStorage.setItem(LOCAL_KEY, JSON.stringify(scores)); } catch { /* storage full/blocked */ }
}
function normalizeScores(list) {
  return (Array.isArray(list) ? list : []).filter(
    (s) => s && typeof s.name === "string" && typeof s.score === "number"
  );
}
function sortScores(list) { return list.sort((a, b) => b.score - a.score); }

function fbBase() { return APP_CONFIG.firebase.databaseURL.replace(/\/+$/, ""); }
async function firebaseLoad() {
  const res = await fetch(fbBase() + "/scores.json");
  if (!res.ok) throw new Error("firebase load failed");
  const data = await res.json();
  const list = data && typeof data === "object" ? Object.values(data) : [];
  return sortScores(normalizeScores(list));
}
async function firebaseSave(entry) {
  const res = await fetch(fbBase() + "/scores.json", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(entry),
  });
  if (!res.ok) throw new Error("firebase save failed");
  return firebaseLoad();
}

async function serverLoad() {
  const res = await fetch("/api/scores");
  if (!res.ok) throw new Error("not server");
  const data = await res.json();
  if (!Array.isArray(data)) throw new Error("not server");
  return sortScores(normalizeScores(data));
}
async function serverSave(entry) {
  const res = await fetch("/api/scores", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(entry),
  });
  if (!res.ok) throw new Error("server save failed");
  return sortScores(normalizeScores(await res.json()));
}

// detect the local Node server once (short timeout, safe on GitHub Pages)
let serverAvailable = null;
async function detectServer() {
  if (serverAvailable !== null) return serverAvailable;
  try {
    const ctrl = new AbortController();
    const t = setTimeout(() => ctrl.abort(), 1500);
    const res = await fetch("/api/scores", { signal: ctrl.signal });
    clearTimeout(t);
    const data = await res.json();
    serverAvailable = Array.isArray(data);
  } catch {
    serverAvailable = false;
  }
  return serverAvailable;
}

function localUpsert(entry) {
  const list = loadLocal();
  list.push(entry);
  const trimmed = sortScores(normalizeScores(list)).slice(0, 200);
  saveLocal(trimmed);
  return trimmed;
}

async function loadScores() {
  const mode = storageMode();
  if (mode === "firebase") return firebaseLoad();
  if (mode === "local") return sortScores(normalizeScores(loadLocal()));
  // auto
  if (await detectServer()) return serverLoad();
  return sortScores(normalizeScores(loadLocal()));
}

async function saveScore(name, score) {
  const entry = { name, score, date: new Date().toISOString() };
  const mode = storageMode();
  if (mode === "firebase") return firebaseSave(entry);
  if (mode === "local") return localUpsert(entry);
  // auto
  if (await detectServer()) return serverSave(entry);
  return localUpsert(entry);
}

function leaderboardHTML(scores, highlightName) {
  if (!scores || !scores.length) return '<div class="empty-note">No one has played yet — be the first! 🎉</div>';
  const medals = ["🥇", "🥈", "🥉"];
  const rows = scores.slice(0, 20).map((s, i) => {
    const me = highlightName && s.name === highlightName ? " class='me'" : "";
    const medal = i < 3 ? `<span class="lb-medal">${medals[i]}</span> ` : "";
    return `<tr${me}>
      <td class="lb-rank">${medal}${i + 1}</td>
      <td>${escapeHTML(s.name)}</td>
      <td style="text-align:right;font-weight:700;color:var(--gold)">${formatMoney(s.score)}</td>
    </tr>`;
  }).join("");
  return `<table class="lb-table">
    <thead><tr><th>Rank</th><th>Player</th><th style="text-align:right">Winnings</th></tr></thead>
    <tbody>${rows}</tbody>
  </table>`;
}

function escapeHTML(str) {
  return String(str).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
}

async function openLeaderboard() {
  $("leaderboard-modal").classList.add("open");
  const body = $("modal-body");
  body.innerHTML = '<div class="empty-note">Loading…</div>';
  try {
    const scores = await loadScores();
    body.innerHTML = leaderboardHTML(scores, playerName);
  } catch {
    body.innerHTML = '<div class="empty-note">Could not reach the server.</div>';
  }
}
function closeLeaderboard() { $("leaderboard-modal").classList.remove("open"); }

// ---------- Confetti ----------
function confetti() {
  const canvas = $("confetti");
  const ctx = canvas.getContext("2d");
  canvas.width = window.innerWidth;
  canvas.height = window.innerHeight;
  const colors = ["#ffd35c", "#f7a71c", "#4f8cff", "#2fe08b", "#ff4d5e", "#b78bff", "#ffffff"];
  const pieces = [];
  for (let i = 0; i < 220; i++) {
    pieces.push({
      x: Math.random() * canvas.width,
      y: -20 - Math.random() * canvas.height,
      w: 6 + Math.random() * 8,
      h: 10 + Math.random() * 12,
      vy: 2 + Math.random() * 4,
      vx: -1.5 + Math.random() * 3,
      rot: Math.random() * Math.PI,
      vr: -0.15 + Math.random() * 0.3,
      color: colors[(Math.random() * colors.length) | 0],
    });
  }
  let frames = 0;
  function step() {
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    pieces.forEach((p) => {
      p.y += p.vy; p.x += p.vx; p.rot += p.vr;
      ctx.save();
      ctx.translate(p.x, p.y);
      ctx.rotate(p.rot);
      ctx.fillStyle = p.color;
      ctx.fillRect(-p.w / 2, -p.h / 2, p.w, p.h);
      ctx.restore();
    });
    frames++;
    if (frames < 320) requestAnimationFrame(step);
    else ctx.clearRect(0, 0, canvas.width, canvas.height);
  }
  requestAnimationFrame(step);
}

// ---------- Boot ----------
init();
