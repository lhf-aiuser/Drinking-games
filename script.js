const app = document.getElementById("app");

/* ========== 遊戲清單 ========== */
const games = [
  { name: "🎲 大話骰", render: renderLiarSetup },
  { name: "🍀 幸運骰", render: renderLuckySetup },
];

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

function showMenu() {
  removeReroll();
  removeOverlay();
  app.innerHTML = "";
  const menu = document.createElement("div");
  menu.className = "menu";

  games.forEach((g) => {
    const b = document.createElement("button");
    b.className = "btn" + (g.render ? "" : " pending");
    b.textContent = g.name;
    b.onclick = g.render ? g.render : () => alert("呢個遊戲仲未做，敬請期待！");
    menu.appendChild(b);
  });

  app.appendChild(menu);
}

/* ========== 揀骰仔數量（兩隻遊戲共用） ========== */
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

function renderLiarSetup() {
  const title = "🎲 大話骰";
  renderSetup(title, (n) =>
    renderCupGame({ title, n, mode: "all", back: renderLiarSetup })
  );
}

function renderLuckySetup() {
  const title = "🍀 幸運骰";
  renderSetup(title, (n) =>
    renderCupGame({ title, n, mode: "pick", back: renderLuckySetup })
  );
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

function randomDie() {
  return {
    v: Math.floor(Math.random() * 6) + 1,
    rot: Math.floor(Math.random() * 40) - 20,
  };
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

/* ========== 骰盅遊戲（mode: all = 全部重擲, pick = 揀骰重擲） ========== */
function renderCupGame({ title, n, mode, back }) {
  const hint =
    mode === "pick"
      ? "按住骰盅蓋向上拉睇骰，放手即蓋返。想重擲，撳左下角「揀骰重擲」，自己揀邊幾粒。"
      : "用手指按住骰盅蓋向上拉，慢慢睇骰。一放手就會自動蓋返。";

  app.innerHTML = `
    <h2>${title}（${n} 粒）</h2>
    <p class="hint">${hint}</p>
    <div class="cup-wrap" id="cup-wrap">
      <div class="cup">
        <div class="dice-layer" id="dice-layer"></div>
      </div>
      <div class="lid" id="lid">
        <div class="knob"></div>
        <div class="tip">👆 向上拉開</div>
      </div>
    </div>
  `;
  app.appendChild(makeButton("⬅ 返回", "secondary", back));

  const wrap = document.getElementById("cup-wrap");
  const layer = document.getElementById("dice-layer");
  const lid = document.getElementById("lid");

  let dice = Array.from({ length: n }, randomDie);
  let locked = false;
  let pickerOpen =
