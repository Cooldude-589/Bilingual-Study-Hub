const questions = [
  { q: "Translate: 'The library'", opts: ["La biblioteca", "La librería", "El libro", "La escuela"], a: 0 },
  { q: "Solve: 3x + 5 = 20", opts: ["x = 3", "x = 5", "x = 15", "x = 4"], a: 1 },
  { q: "Translate: 'To learn'", opts: ["Enseñar", "Escribir", "Aprender", "Correr"], a: 2 },
  { q: "What is 15% of 200?", opts: ["15", "20", "30", "45"], a: 2 },
  { q: "Translate: 'Good morning'", opts: ["Buenas noches", "Buenas tardes", "Buenos días", "Hasta luego"], a: 2 },
  { q: "Solve: 2(x - 4) = 10", opts: ["x = 7", "x = 9", "x = 3", "x = 5"], a: 1 },
  { q: "Translate: 'Knowledge is power'", opts: ["El saber es poder", "El tiempo es oro", "La vida es bella", "Paso a paso"], a: 0 },
  { q: "Square root of 144?", opts: ["11", "12", "14", "16"], a: 1 }
];

let pHP = 100, eHP = 100, mana = 50, wins = 0;
let pX = 75, eX = 255, shake = 0, flashText = "";
let qIdx = 0;

const canvas = document.getElementById("arena");
const ctx = canvas.getContext("2d");
const logEl = document.getElementById("log");

chrome.storage.local.get(["amWins"], (res) => {
  if (typeof res.amWins === "number") wins = res.amWins;
  document.getElementById("wins-box").textContent = `K.O. Wins: ${wins}`;
});

function updateHUD() {
  document.getElementById("p-hp-txt").textContent = `${pHP} HP`;
  document.getElementById("p-hp-bar").style.width = `${pHP}%`;
  document.getElementById("p-mana-txt").textContent = `${mana}%`;
  document.getElementById("p-mana-bar").style.width = `${mana}%`;
  document.getElementById("e-hp-txt").textContent = `${eHP} HP`;
  document.getElementById("e-hp-bar").style.width = `${eHP}%`;
  document.getElementById("e-stat").textContent = eHP <= 25 && eHP > 0 ? "DANGER!" : eHP === 0 ? "K.O.!" : "READY";

  document.getElementById("atk-jab").disabled = mana < 25 || eHP <= 0 || pHP <= 0;
  document.getElementById("atk-upper").disabled = mana < 50 || eHP <= 0 || pHP <= 0;
  document.getElementById("atk-finish").disabled = mana < 100 || eHP <= 0 || pHP <= 0;
}

function drawFighter(x, color, isPlayer, isLow) {
  ctx.fillStyle = color;
  ctx.fillRect(x - 12, 62, 24, 38);
  ctx.beginPath();
  ctx.arc(x, 48, 12, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "#facc15";
  ctx.fillRect(isPlayer ? x - 14 : x - 12, 43, 26, 4);
  if (isLow) {
    ctx.strokeStyle = "#f43f5e";
    ctx.lineWidth = 2;
    ctx.strokeRect(x - 16, 32, 32, 72);
  }
}

function renderArena() {
  ctx.save();
  if (shake > 0) {
    ctx.translate((Math.random() - 0.5) * shake, (Math.random() - 0.5) * shake);
    shake = Math.max(0, shake - 1.5);
  }
  ctx.clearRect(0, 0, canvas.width, canvas.height);

  ctx.fillStyle = "#1e293b";
  ctx.fillRect(0, 102, canvas.width, 33);
  ctx.fillStyle = "#38bdf8";
  ctx.fillRect(0, 102, canvas.width, 2);

  drawFighter(pX, "#38bdf8", true, pHP <= 25 && pHP > 0);
  drawFighter(eX, "#f43f5e", false, eHP <= 25 && eHP > 0);

  if (flashText) {
    ctx.fillStyle = "#facc15";
    ctx.font = "900 18px sans-serif";
    ctx.textAlign = "center";
    ctx.fillText(flashText, canvas.width / 2, 30);
    ctx.textAlign = "left";
  }
  ctx.restore();
  requestAnimationFrame(renderArena);
}

function loadQuestion() {
  const item = questions[qIdx % questions.length];
  qIdx++;
  document.getElementById("q-prompt").textContent = item.q;
  const box = document.getElementById("opts-box");
  box.innerHTML = "";
  item.opts.forEach((opt, i) => {
    const btn = document.createElement("button");
    btn.textContent = opt;
    btn.addEventListener("click", () => {
      if (eHP <= 0 || pHP <= 0) {
        pHP = 100; eHP = 100; mana = 50; flashText = "";
        logEl.textContent = "ROUND 1 — FIGHT!";
        updateHUD();
        loadQuestion();
        return;
      }
      if (i === item.a) {
        mana = Math.min(100, mana + 35);
        logEl.textContent = "✨ CORRECT! +35 AETHER MANA!";
      } else {
        pHP = Math.max(0, pHP - 15);
        eX = 115; shake = 8;
        setTimeout(() => { eX = 255; }, 220);
        logEl.textContent = pHP === 0 ? "💀 DEFEATED! Tap any answer to rematch." : "❌ MISSED! Rival counter-attacks (-15 HP)!";
      }
      updateHUD();
      loadQuestion();
    });
    box.appendChild(btn);
  });
}

function performAttack(cost, dmg, label, isFinisher) {
  if (mana < cost || eHP <= 0 || pHP <= 0) return;
  mana -= cost;
  eHP = Math.max(0, eHP - dmg);
  pX = 215;
  shake = isFinisher ? 18 : 10;
  flashText = label;

  setTimeout(() => {
    pX = 75;
    if (eHP > 0) flashText = "";
  }, 350);

  if (eHP === 0) {
    wins++;
    chrome.storage.local.set({ amWins: wins });
    document.getElementById("wins-box").textContent = `K.O. Wins: ${wins}`;
    flashText = isFinisher ? "⚡ APEX FINISH! K.O.!" : "🏆 K.O.! VICTORY!";
    logEl.textContent = "YOU WIN! Tap any answer below for Next Round.";
  } else {
    logEl.textContent = `${label} (-${dmg} HP)! Answer to recharge Mana!`;
  }
  updateHUD();
}

document.getElementById("atk-jab").addEventListener("click", () => performAttack(25, 20, "JAB COMBO!", false));
document.getElementById("atk-upper").addEventListener("click", () => performAttack(50, 45, "SKY UPPERCUT!", false));
document.getElementById("atk-finish").addEventListener("click", () => performAttack(100, 100, "APEX FINISH!", true));

updateHUD();
loadQuestion();
renderArena();
