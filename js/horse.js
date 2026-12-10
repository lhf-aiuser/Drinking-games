/* ========== 第 5 隻：跑馬仔 ========== */
const HORSE_SUITS = ["S", "H", "D", "C"];
const HORSE_SYM = { S: "♠", H: "♥", D: "♦", C: "♣" };
const HORSE_RANKS = ["2", "3", "4", "5", "6", "7", "8", "9", "10", "J", "Q", "K"];
const LAST_PLACE_DOUBLE = true;

let horsePlayers = 4;
let horseHurdles = 5;
let horseUnit = "啖";
let horseNames = [];
let horseBets = [];
let horseTimer = null;

function hEsc(s) {
  return String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
}

function hName(i) {
  const n = (horseNames[i] || "").trim();
  return hEsc(n || "玩家 " + (i + 1));
}

function hStopTimer() {
  if (horseTimer) {
    clearInterval(horseTimer);
    horseTimer = null;
  }
}

function hIsRed(s) {
  return s === "H" || s === "D";
}

function hCardText(c) {
  return HORSE_SYM[c.suit] + c.rank;
}

function hShuffle(arr) {
  for (let i = arr.length - 1; i > 0; i--) {
    const j = randomInt(i + 1);
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

function hStepper(parent, label, min, max, getVal, setVal) {
  const row = document.createElement("div");
  row.className = "row-line";

  const name = document.createElement("span");
  name.textContent = label;

  const minus = document.createElement("button");
  minus.textContent = "−";

  const val = document.createElement("input");
  val.type = "text";
  val.className = "num-input";
  val.setAttribute("inputmode", "numeric");
  val.setAttribute("pattern", "[0-9]*");
  val.value = getVal();

  const plus = document.createElement("button");
  plus.textContent = "+";

  function commit(v) {
    v = Number.isFinite(v) ? v : getVal();
    v = Math.max(min, Math.min(max, Math.floor(v)));
    setVal(v);
    val.value = v;
  }

  minus.onclick = () => commit(getVal() - 1);
  plus.onclick = () => commit(getVal() + 1);
  val.oninput = () => { val.value = val.value.replace(/[^0-9]/g, ""); };
  val.onfocus = () => val.select();
  val.onblur = () => commit(parseInt(val.value, 10));
  val.onkeydown = (e) => { if (e.key === "Enter") val.blur(); };

  row.append(name, minus, val, plus);
  parent.appendChild(row);
}

/* ---------- 設定畫面 ---------- */
function renderHorseSetup() {
  hStopTimer();
  removeReroll();
  removeOverlay();
  app.innerHTML = `
    <h2>🐎 跑馬仔</h2>
    <p class="hint">
      4 張 A 係馬仔，其餘牌洗勻。每翻一張牌，同花色馬仔前進一步；
      全部馬仔到達某格，就揭開該格障礙牌，同花色馬仔後退一步。最先衝線嘅馬仔勝出。
    </p>
    <div class="opts" id="horse-opts"></div>
  `;

  const opts = document.getElementById("horse-opts");
  const namesBox = document.createElement("div");
  namesBox.className = "names-box";

  function drawNames() {
    namesBox.innerHTML = "";
    const title = document.createElement("div");
    title.className = "names-title";
    title.textContent = "玩家名稱（可留空）";
    namesBox.appendChild(title);
    const grid = document.createElement("div");
    grid.className = "names";
    for (let i = 0; i < horsePlayers; i++) {
      const input = document.createElement("input");
      input.type = "text";
      input.maxLength = 12;
      input.placeholder = "玩家 " + (i + 1);
      input.value = horseNames[i] || "";
      input.oninput = () => { horseNames[i] = input.value; };
      grid.appendChild(input);
    }
    namesBox.appendChild(grid);
  }

  hStepper(opts, "玩家人數", 2, 12, () => horsePlayers, (v) => {
    horsePlayers = v;
    drawNames();
  });
  opts.appendChild(namesBox);
  drawNames();

  hStepper(opts, "障礙牌數", 3, 8, () => horseHurdles, (v) => { horseHurdles = v; });

  const unitBox = document.createElement("label");
  unitBox.className = "penalty-box";
  unitBox.textContent = "注額單位（例如：啖、shot、杯）";
  const unitInput = document.createElement("input");
  unitInput.type = "text";
  unitInput.maxLength = 6;
  unitInput.value = horseUnit;
  unitInput.oninput = () => { horseUnit = unitInput.value.trim() || "啖"; };
  unitBox.appendChild(unitInput);
  opts.appendChild(unitBox);

  app.appendChild(makeButton("落注 ➜", "", renderHorseBets));
  app.appendChild(makeButton("⬅ 返回選單", "secondary", showMenu));
}

/* ---------- 落注畫面 ---------- */
function renderHorseBets() {
  hStopTimer();
  removeReroll();
  removeOverlay();

  horseBets.length = horsePlayers;
  for (let i = 0; i < horsePlayers; i++) {
    if (!horseBets[i]) horseBets[i] = { suits: [], stake: 1 };
  }

  app.innerHTML = `
    <h2>🎯 落注</h2>
    <p class="hint">每人揀心水花色（可多選），再設定每注飲幾多${hEsc(horseUnit)}。</p>
  `;

  horseBets.forEach((bet, i) => {
    const card = document.createElement("div");
    card.className = "bet-card";
    card.innerHTML = `<div class="bet-name">${hName(i)}</div>`;

    const row = document.createElement("div");
    row.className = "suit-row";
    HORSE_SUITS.forEach((s) => {
      const b = document.createElement("button");
      b.className = "suit-btn" + (hIsRed(s) ? " red" : "") + (bet.suits.includes(s) ? " on" : "");
      b.textContent = HORSE_SYM[s];
      b.onclick = () => {
        const k = bet.suits.indexOf(s);
        if (k >= 0) bet.suits.splice(k, 1);
        else bet.suits.push(s);
        b.classList.toggle("on", bet.suits.includes(s));
      };
      row.appendChild(b);
    });
    card.appendChild(row);

    hStepper(card, `每注（${horseUnit}）`, 1, Infinity, () => bet.stake, (v) => { bet.stake = v; });
    app.appendChild(card);
  });

  app.appendChild(makeButton("🏇 開跑", "", () => {
    if (!horseBets.some((b) => b.suits.length > 0)) {
      alert("至少要有一位玩家落一注");
      return;
    }
    renderHorseRace();
  }));
  app.appendChild(makeButton("⬅ 返回設定", "secondary", renderHorseSetup));
}

/* ---------- 賽馬畫面 ---------- */
function renderHorseRace() {
  hStopTimer();
  removeReroll();
  removeOverlay();

  const N = horseHurdles;
  const unit = hEsc(horseUnit);

  let deck = [];
  HORSE_SUITS.forEach((s) => HORSE_RANKS.forEach((r) => deck.push({ suit: s, rank: r })));
  hShuffle(deck);
  const hurdles = deck.splice(0, N);
  let pile = deck;
  let discard = [];
  const pos = { S: 0, H: 0, D: 0, C: 0 };
  let revealed = 0;
  let last = null;
  let msg = "準備好，撳「翻牌」開跑！";
  let done = false;
  let winner = null;

  function flip() {
    if (done) return;
    const notes = [];
    if (pile.length === 0) {
      pile = hShuffle(discard);
      discard = [];
      notes.push("牌疊用晒，已重洗");
    }
    const card = pile.pop();
    discard.push(card);
    last = card;
    pos[card.suit]++;
    notes.push(`${HORSE_SYM[card.suit]} 前進一步`);

    if (pos[card.suit] >= N + 1) {
      done = true;
      winner = card.suit;
      notes.push(`🏁 ${HORSE_SYM[card.suit]} 衝線！`);
      hStopTimer();
    } else {
      const min = Math.min(pos.S, pos.H, pos.D, pos.C);
      if (revealed < N && min >= revealed + 1) {
        const h = hurdles[revealed];
        revealed++;
        if (pos[h.suit] > 0) pos[h.suit]--;
        notes.push(`🚧 障礙牌 ${hCardText(h)}：${HORSE_SYM[h.suit]} 後退一步`);
      }
    }
    msg = notes.join("<br>");
    draw();
  }

  function toggleAuto() {
    if (horseTimer) {
      hStopTimer();
    } else {
      horseTimer = setInterval(flip, 700);
    }
    draw();
  }

  function restart() {
    if (!done && !confirm("確定重新一場？今場進度會清除。")) return;
    renderHorseRace();
  }

  function toBets() {
    if (!done && !confirm("確定返回落注？今場進度會清除。")) return;
    renderHorseBets();
  }

  function toMenu() {
    if (!done && !confirm("確定返回選單？今場進度會清除。")) return;
    hStopTimer();
    showMenu();
  }

  function betSummary() {
    return horseBets
      .slice(0, horsePlayers)
      .map((b, i) => {
        if (!b.suits.length) return "";
        const suits = b.suits.map((s) => `<span class="${hIsRed(s) ? "rd" : ""}">${HORSE_SYM[s]}</span>`).join("");
        return `<div>${hName(i)}：${suits} × ${b.stake}${unit}</div>`;
      })
      .join("");
  }

  function resultHTML() {
    const minPos = Math.min(pos.S, pos.H, pos.D, pos.C);
    const rank = HORSE_SUITS.slice().sort((a, b) => pos[b] - pos[a]);
    const rankText = rank
      .map((s, k) => `${k + 1}. <span class="${hIsRed(s) ? "rd" : ""}">${HORSE_SYM[s]}</span>（${pos[s]}）`)
      .join("　");

    const rows = horseBets
      .slice(0, horsePlayers)
      .map((b, i) => {
        if (!b.suits.length) return "";
        let win = 0;
        let lose = 0;
        b.suits.forEach((s) => {
          if (s === winner) {
            win += b.stake;
          } else {
            const mult = LAST_PLACE_DOUBLE && pos[s] === minPos ? 2 : 1;
            lose += b.stake * mult;
          }
        });
        const suits = b.suits.map((s) => `<span class="${hIsRed(s) ? "rd" : ""}">${HORSE_SYM[s]}</span>`).join("");
        return `<div class="res-row"><b>${hName(i)}</b>（押 ${suits}）` +
          (win ? `<br>🎉 贏！可以指定其他人飲 ${win} ${unit}` : "") +
          (lose ? `<br>🍺 輸！自己飲 ${lose} ${unit}` : "") +
          `</div>`;
      })
      .join("");

    return `
      <h3>🏆 勝出：<span class="${hIsRed(winner) ? "rd" : ""}">${HORSE_SYM[winner]}</span></h3>
      <p class="hint">名次：${rankText}${LAST_PLACE_DOUBLE ? "<br>包尾（最後）嘅馬仔，押佢嘅人飲雙倍。" : ""}</p>
      ${rows}
    `;
  }

  function draw() {
    removeReroll();
    removeOverlay();

    let hr = `<div class="rcell"></div>`;
    for (let j = 1; j <= N; j++) {
      const c = hurdles[j - 1];
      hr += j <= revealed
        ? `<div class="rcell hcard ${hIsRed(c.suit) ? "rd" : ""}">${hCardText(c)}</div>`
        : `<div class="rcell hcard back">?</div>`;
    }
    hr += `<div class="rcell">🏁</div>`;

    const lanes = HORSE_SUITS.map((s) => {
      let row = "";
      for (let j = 0; j <= N + 1; j++) {
        const here = pos[s] === j;
        row += `<div class="rcell${j === N + 1 ? " finish" : ""}">` +
          (here ? `<div class="token ${hIsRed(s) ? "rd" : ""}">${HORSE_SYM[s]}</div>` : "") +
          `</div>`;
      }
      return `<div class="race-row" style="--cols:${N + 2}">${row}</div>`;
    }).join("");

    app.innerHTML = `
      <h2>🐎 跑馬仔</h2>
      <div class="hint">障礙牌 ${N} 張｜牌疊剩 ${pile.length} 張</div>
      <div class="race">
        <div class="race-row" style="--cols:${N + 2}">${hr}</div>
        ${lanes}
      </div>
      <div class="lastwrap">
        ${last ? `<div class="lastcard ${hIsRed(last.suit) ? "rd" : ""}">${hCardText(last)}</div>` : ""}
        <div class="msg">${msg}</div>
      </div>
      <div class="bet-sum">${betSummary()}</div>
    `;

    if (done) {
      const res = document.createElement("div");
      res.innerHTML = resultHTML();
      app.appendChild(res);
      app.appendChild(makeButton("🔁 再跑一場", "", renderHorseRace));
      app.appendChild(makeButton("🎯 改注", "secondary", renderHorseBets));
      app.appendChild(makeButton("⬅ 返回選單", "secondary", toMenu));
    } else {
      app.appendChild(makeButton("🃏 翻牌", "", flip));
      app.appendChild(makeButton(horseTimer ? "⏸ 暫停" : "▶ 自動", "secondary", toggleAuto));
      app.appendChild(makeButton("🔁 重新一場", "secondary", restart));
      app.appendChild(makeButton("🎯 改注", "secondary", toBets));
      app.appendChild(makeButton("⬅ 返回選單", "secondary", toMenu));
    }
  }

  draw();
}
