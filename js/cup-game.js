/* ========== 骰盅遊戲（mode: all = 全部重擲, pick = 揀骰重擲） ========== */
function renderCupGame({ title, n, mode, back }) {
  const hint =
    mode === "pick"
      ? "按住骰盅蓋向上拉睇骰，放手後蓋會保持打開，可以向下拉返合上。只有重擲先會自動合上。想重擲，撳左下角「揀骰重擲」。"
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

  let dice = Array.from({ length: n }, () => newDie(randomInt(6) + 1));
  let locked = false;
  let pickerOpen = false;
  let currentY = 0;

  function renderCup() {
    layer.innerHTML = "";
    dice.forEach((d) => layer.appendChild(createDie(d)));
  }

  function closeLid(animate) {
    currentY = 0;
    lid.style.transition = animate ? "transform .25s ease-out" : "none";
    lid.style.transform = "translateY(0)";
  }

  /* 搖骰盅：搖完嗰一刻先即時產生新點數，只重擲指定嘅骰仔 */
  function shakeAndRoll(indices) {
    if (locked || indices.length === 0) return;
    locked = true;
    closeLid(false);
    wrap.classList.add("shaking");
    setTimeout(() => {
      let values;
      let tries = 0;
      do {
        values = indices.map(() => randomInt(6) + 1);
        tries++;
      } while (
        AVOID_REPEAT &&
        tries < 50 &&
        indices.every((idx, k) => dice[idx].v === values[k])
      );
      indices.forEach((idx, k) => { dice[idx] = newDie(values[k]); });
      renderCup();
      wrap.classList.remove("shaking");
      locked = false;
    }, 900);
  }

  const allIndices = () => dice.map((_, i) => i);

  /* ----- 揀骰面板（幸運骰） ----- */
  function openPicker() {
    if (locked || pickerOpen) return;
    pickerOpen = true;

    const selected = new Set();
    const overlay = document.createElement("div");
    overlay.className = "overlay";
    overlay.id = "overlay";
    overlay.innerHTML = `
      <div class="panel">
        <h3>🎯 揀要重擲嘅骰仔</h3>
        <p class="warn">⚠ 面板會顯示骰面，請遮住畫面，只畀自己睇。</p>
        <div class="pick-dice" id="pick-dice"></div>
        <div class="panel-actions" id="panel-actions"></div>
      </div>
    `;
    document.body.appendChild(overlay);

    const pickBox = overlay.querySelector("#pick-dice");
    const actions = overlay.querySelector("#panel-actions");

    function close() {
      overlay.remove();
      pickerOpen = false;
    }

    const rollBtn = makeButton("", "", () => {
      const picked = [...selected];
      close();
      shakeAndRoll(picked);
    });
    const allBtn = makeButton("全選", "secondary", () => {
      if (selected.size === dice.length) selected.clear();
      else dice.forEach((_, i) => selected.add(i));
      refresh();
    });
    const cancelBtn = makeButton("取消", "secondary", close);
    actions.append(rollBtn, allBtn, cancelBtn);

    function refresh() {
      pickBox.innerHTML = "";
      dice.forEach((d, i) => {
        const el = createDie(d);
        el.classList.toggle("selected", selected.has(i));
        el.onclick = () => {
          if (selected.has(i)) selected.delete(i);
          else selected.add(i);
          refresh();
        };
        pickBox.appendChild(el);
      });
      rollBtn.textContent = `🔄 重擲所選（${selected.size}）`;
      rollBtn.disabled = selected.size === 0;
      allBtn.textContent = selected.size === dice.length ? "取消全選" : "全選";
    }

    refresh();
  }

  /* ----- 拖拉骰盅蓋（滑鼠同觸控共用 pointer events） ----- */
  let startY = null;
  let startOffset = 0;
  let maxLift = 0;

  lid.addEventListener("pointerdown", (e) => {
    if (locked || pickerOpen) return;
    startY = e.clientY;
    startOffset = currentY;
    maxLift = wrap.offsetHeight * 0.9;
    lid.setPointerCapture(e.pointerId);
    lid.style.transition = "none";
    lid.style.cursor = "grabbing";
  });

  lid.addEventListener("pointermove", (e) => {
    if (startY === null) return;
    const dy = startOffset + (e.clientY - startY);
    currentY = Math.max(-maxLift, Math.min(0, dy));
    lid.style.transform = `translateY(${currentY}px)`;
  });

  function release() {
    if (startY === null) return;
    startY = null;
    lid.style.cursor = "grab";
    /* 大話骰：放手即合；幸運骰：保持打開，直至重擲 */
    if (mode === "all") closeLid(true);
  }

  lid.addEventListener("pointerup", release);
  lid.addEventListener("pointercancel", release);
  lid.addEventListener("lostpointercapture", release);
  lid.addEventListener("contextmenu", (e) => e.preventDefault());

  /* ----- 左下角重擲掣 ----- */
  removeReroll();
  removeOverlay();
  const label = mode === "pick" ? "🎯 揀骰重擲" : "🔄 重擲";
  const btn = makeButton(label, "reroll", () => {
    if (mode === "pick") {
      openPicker();
    } else if (!locked && confirm("確定要重擲所有骰仔？")) {
      shakeAndRoll(allIndices());
    }
  });
  btn.id = "reroll-btn";
  document.body.appendChild(btn);

  shakeAndRoll(allIndices());
}
