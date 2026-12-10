/* ========== 第 3 隻：滿天星 ========== */
let starryPlayers = 4;
let starryDice = 20;
let starryPenalty = "飲一啖";

function addStepperRow(parent, label, min, max, getVal, setVal) {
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

function renderStarrySetup() {
  removeReroll();
  removeOverlay();
  app.innerHTML = `
    <h2>🌟 滿天星</h2>
    <p class="hint">
      輪流喊 1 至 6 一個數字，擲碗公。中咗就拎走該點數嘅骰仔，冇中就受罰，再喊再擲，直到擲中先換下一位。
      玩家一圈接一圈輪落去，局數不限，直到碗內骰仔拎晒為止。
    </p>
    <div class="opts" id="starry-opts"></div>
  `;

  const opts = document.getElementById("starry-opts");
  addStepperRow(opts, "玩家人數", 2, 12, () => starryPlayers, (v) => { starryPlayers = v; });
  addStepperRow(opts, "骰仔數量", 10, Infinity, () => starryDice, (v) => { starryDice = v; });

  const box = document.createElement("label");
  box.className = "penalty-box";
  box.textContent = "受罰內容";
  const input = document.createElement("input");
  input.type = "text";
  input.maxLength = 30;
  input.value = starryPenalty;
  input.oninput = () => { starryPenalty = input.value.trim() || "飲一啖"; };
  box.appendChild(input);
  opts.appendChild(box);

  app.appendChild(makeButton("開始", "", renderStarryGame));
  app.appendChild(makeButton("⬅ 返回選單", "secondary", showMenu));
}

function renderStarryGame() {
  const players = starryPlayers;
  const penalty = starryPenalty;
  const cell = Math.sqrt(40000 / Math.max(1, starryDice));
  const diceSize = Math.max(3, Math.min(34, Math.floor(cell - 3)));
  let bowl = Array.from({ length: starryDice }, () => newDie(randomInt(6) + 1));
  let cur = 0;
  let round = 1;
  let called = null;
  let phase = "call";
  let matched = [];
  let rolling = false;
  let endReason = "";
  const stats = Array.from({ length: players }, () => ({ taken: 0, penalty: 0 }));

  function drawDone() {
    const maxPen = Math.max(...stats.map((s) => s.penalty));
    const losers = stats
      .map((s, i) => ({ s, i }))
      .filter((x) => maxPen > 0 && x.s.penalty === maxPen)
      .map((x) => "玩家 " + (x.i + 1));

    app.innerHTML = `
      <h2>🏁 結算</h2>
      <p class="hint">${endReason}（共玩 ${round} 圈）</p>
      <table class="score">
        <tr><th>玩家</th><th>拎走骰仔</th><th>受罰次數</th></tr>
        ${stats
          .map((s, i) => `<tr><td>玩家 ${i + 1}</td><td>${s.taken}</td><td>${s.penalty}</td></tr>`)
          .join("")}
      </table>
      <div class="msg">${
        losers.length ? "😵 受罰最多：" + losers.join("、") : "🎉 今局冇人受罰！"
      }</div>
    `;
    app.appendChild(makeButton("🔁 重新一局", "", renderStarryGame));
    app.appendChild(makeButton("⚙ 返回設定", "secondary", renderStarrySetup));
  }

  function restartGame() {
    if (rolling) return;
    if (confirm("確定要重新一局？目前成績會清除。")) renderStarryGame();
  }

  function settleGame() {
    if (rolling) return;
    if (confirm("確定要結算？")) {
      endReason = "已手動結算";
      phase = "done";
      draw();
    }
  }

  function backToSetup() {
    if (rolling) return;
    renderStarrySetup();
  }

  function draw() {
    removeReroll();
    removeOverlay();
    if (phase === "done") return drawDone();

    app.innerHTML = `
      <h2>🌟 滿天星</h2>
      <div class="turn">第 ${round} 圈｜輪到：<b>玩家 ${cur + 1}</b> / ${players}</div>
      <div class="hint">碗內剩餘 ${bowl.length} 粒｜你已拎走 ${stats[cur].taken} 粒｜受罰 ${stats[cur].penalty} 次</div>
    `;

    const bowlEl = document.createElement("div");
    bowlEl.className = "bowl";
    const layer = document.createElement("div");
    layer.className = "bowl-dice";
    layer.style.setProperty("--ds", diceSize + "px");
    layer.style.gap = (diceSize < 12 ? 1 : 4) + "px";
    bowl.forEach((d, i) => {
      const el = createDie(d);
      if (phase === "hit" && matched.includes(i)) el.classList.add("match");
      layer.appendChild(el);
    });
    bowlEl.appendChild(layer);
    app.appendChild(bowlEl);

    const msg = document.createElement("div");
    msg.className = "msg";
    app.appendChild(msg);

    if (phase === "call") {
      msg.textContent = "請喊一個數字（1 至 6）";
      const grid = document.createElement("div");
      grid.className = "num-grid";
      for (let n = 1; n <= 6; n++) {
        grid.appendChild(makeButton(String(n), "", () => {
          called = n;
          phase = "ready";
          draw();
        }));
      }
      app.appendChild(grid);
    } else if (phase === "ready") {
      msg.textContent = `你喊咗「${called}」`;
      app.appendChild(makeButton("🥣 擲碗公", "", () => {
        if (rolling) return;
        rolling = true;
        bowlEl.classList.add("shaking");
        setTimeout(() => {
          bowl = bowl.map(() => newDie(randomInt(6) + 1));
          matched = [];
          bowl.forEach((d, i) => { if (d.v === called) matched.push(i); });
          if (matched.length > 0) {
            phase = "hit";
          } else {
            phase = "miss";
            stats[cur].penalty++;
          }
          rolling = false;
          draw();
        }, 900);
      }));
      app.appendChild(makeButton("改數字", "secondary", () => {
        if (rolling) return;
        called = null;
        phase = "call";
        draw();
      }));
    } else if (phase === "hit") {
      msg.textContent = `🎉 中咗 ${matched.length} 粒「${called}」！`;
      app.appendChild(makeButton("拎走骰仔，下一位 ➜", "", () => {
        stats[cur].taken += matched.length;
        bowl = bowl.filter((_, i) => !matched.includes(i));
        matched = [];
        called = null;
        if (bowl.length === 0) {
          endReason = "碗公入面嘅骰仔已經拎晒";
          phase = "done";
        } else {
          cur++;
          if (cur >= players) {
            cur = 0;
            round++;
          }
          phase = "call";
        }
        draw();
      }));
    } else if (phase === "miss") {
      msg.textContent = `💀 冇出現「${called}」！受罰：${penalty}`;
      app.appendChild(makeButton("受罰完，再喊數字", "", () => {
        called = null;
        phase = "call";
        draw();
      }));
    }

    app.appendChild(makeButton("🔁 重新一局", "secondary", restartGame));
    app.appendChild(makeButton("🏁 結算", "secondary", settleGame));
    app.appendChild(makeButton("⬅ 返回設定", "secondary", backToSetup));
  }

  draw();
  
  /* ----- 數字輸入同骰仔縮放 ----- */
.row-line .num-input {
  width: 90px; padding: 4px 0; text-align: center;
  font-size: 26px; font-weight: bold; color: #fff;
  background: transparent; border: none;
  border-bottom: 2px dashed #8a7bb8; border-radius: 0;
}
.row-line .num-input:focus { outline: none; border-bottom-color: #ff4d8d; }

.bowl { overflow: hidden; }
.bowl .die {
  width: var(--ds, 32px); height: var(--ds, 32px);
  padding: calc(var(--ds, 32px) * 0.125);
  border-radius: calc(var(--ds, 32px) * 0.18);
}
.bowl .die i {
  width: calc(var(--ds, 32px) * 0.19);
  height: calc(var(--ds, 32px) * 0.19);
}
.bowl .die.one i.on {
  width: calc(var(--ds, 32px) * 0.25);
  height: calc(var(--ds, 32px) * 0.25);
}
}
