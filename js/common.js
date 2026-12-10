const app = document.getElementById("app");

/* 設定：true = 每次重擲結果一定唔同上一次 */
const AVOID_REPEAT = true;

/* ========== 真亂數（即時產生） ========== */
function randomInt(max) {
  const limit = Math.floor(0x100000000 / max) * max;
  const buf = new Uint32Array(1);
  do {
    crypto.getRandomValues(buf);
  } while (buf[0] >= limit);
  return buf[0] % max;
}

/* ========== 共用工具 ========== */
function makeButton(text, cls, handler) {
  const b = document.createElement("button");
  b.className = "btn " + cls;
  b.textContent = text;
  b.onclick = handler;
  return b;
}

function removeReroll() {
  const old = document.getElementById("reroll-btn");
  if (old) old.remove();
}

function removeOverlay() {
  const old = document.getElementById("overlay");
  if (old) old.remove();
}

/* ========== 揀骰仔數量（大話骰、幸運骰共用） ========== */
let diceCount = 5;

function renderSetup(title, onStart) {
  removeReroll();
  removeOverlay();
  app.innerHTML = `
    <h2>${title}</h2>
    <p class="hint">請揀今局每人用幾多粒骰仔</p>
    <div class="stepper">
      <button id="minus">−</button>
      <div class="num" id="num">${diceCount}</div>
      <button id="plus">+</button>
    </div>
  `;

  const num = document.getElementById("num");
  document.getElementById("minus").onclick = () => {
    diceCount = Math.max(1, diceCount - 1);
    num.textContent = diceCount;
  };
  document.getElementById("plus").onclick = () => {
    diceCount = Math.min(12, diceCount + 1);
    num.textContent = diceCount;
  };

  app.appendChild(makeButton("開始", "", () => onStart(diceCount)));
  app.appendChild(makeButton("⬅ 返回選單", "secondary", showMenu));
}

/* ========== 骰仔外觀 ========== */
const PIPS = {
  1: [4],
  2: [0, 8],
  3: [0, 4, 8],
  4: [0, 2, 6, 8],
  5: [0, 2, 4, 6, 8],
  6: [0, 2, 3, 5, 6, 8],
};

function newDie(value) {
  return { v: value, rot: randomInt(40) - 20 };
}

function createDie(die) {
  const d = document.createElement("div");
  d.className = "die" + (die.v === 1 ? " one" : "");
  d.style.transform = `rotate(${die.rot}deg)`;
  for (let i = 0; i < 9; i++) {
    const pip = document.createElement("i");
    if (PIPS[die.v].includes(i)) pip.className = "on";
    d.appendChild(pip);
  }
  return d;
}
