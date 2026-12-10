/* ========== 第 4 隻：酒杯象棋 ========== */
const CHESS_SHOT_PER_CUP = 4;
const CHECKMATE_SHOTS = 4;
const CHESS_SHOTS = { P: 1, E: 1, A: 2, H: 2, C: 2, R: 3, K: 4 };
const CHESS_CHAR = {
  r: { K: "帥", A: "仕", E: "相", H: "馬", R: "車", C: "炮", P: "兵" },
  b: { K: "將", A: "士", E: "象", H: "馬", R: "車", C: "砲", P: "卒" },
};
const ORTH = [[1, 0], [-1, 0], [0, 1], [0, -1]];
const DIAG = [[1, 1], [1, -1], [-1, 1], [-1, -1]];
const HORSE = [[-2, -1], [-2, 1], [2, -1], [2, 1], [-1, -2], [1, -2], [-1, 2], [1, 2]];
let chessNames = { r: "", b: "" };

function chessEsc(s) {
  return String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
}

function chessName(s) {
  const n = (chessNames[s] || "").trim();
  return n || (s === "r" ? "紅方" : "黑方");
}

function shotsText(n) {
  if (n < CHESS_SHOT_PER_CUP) return n + " shot";
  const cups = Math.floor(n / CHESS_SHOT_PER_CUP);
  const rem = n % CHESS_SHOT_PER_CUP;
  return `${n} shot（${cups} 杯${rem ? " " + rem + " shot" : ""}）`;
}

/* ---------- 棋盤與走法 ---------- */
function chessInitBoard() {
  const b = Array.from({ length: 10 }, () => Array(9).fill(null));
  const back = ["R", "H", "E", "A", "K", "A", "E", "H", "R"];
  for (let c = 0; c < 9; c++) {
    b[0][c] = { t: back[c], s: "b" };
    b[9][c] = { t: back[c], s: "r" };
  }
  [1, 7].forEach((c) => {
    b[2][c] = { t: "C", s: "b" };
    b[7][c] = { t: "C", s: "r" };
  });
  [0, 2, 4, 6, 8].forEach((c) => {
    b[3][c] = { t: "P", s: "b" };
    b[6][c] = { t: "P", s: "r" };
  });
  return b;
}

function chessClone(b) {
  return b.map((row) => row.map((p) => (p ? { t: p.t, s: p.s } : null)));
}

function inB(r, c) {
  return r >= 0 && r < 10 && c >= 0 && c < 9;
}

function chessInPalace(r, c, s) {
  return c >= 3 && c <= 5 && (s === "b" ? r >= 0 && r <= 2 : r >= 7 && r <= 9);
}

function chessPseudo(b, r, c) {
  const p = b[r][c];
  const moves = [];
  if (!p) return moves;
  const s = p.s;
  const canLand = (nr, nc) => inB(nr, nc) && (!b[nr][nc] || b[nr][nc].s !== s);

  if (p.t === "K") {
    for (const [dr, dc] of ORTH) {
      const nr = r + dr, nc = c + dc;
      if (chessInPalace(nr, nc, s) && canLand(nr, nc)) moves.push([nr, nc]);
    }
  } else if (p.t === "A") {
    for (const [dr, dc] of DIAG) {
      const nr = r + dr, nc = c + dc;
      if (chessInPalace(nr, nc, s) && canLand(nr, nc)) moves.push([nr, nc]);
    }
  } else if (p.t === "E") {
    for (const [dr, dc] of DIAG) {
      const nr = r + 2 * dr, nc = c + 2 * dc;
      if (!inB(nr, nc)) continue;
      if ((s === "b" && nr > 4) || (s === "r" && nr < 5)) continue;
      if (b[r + dr][c + dc]) continue;
      if (canLand(nr, nc)) moves.push([nr, nc]);
    }
  } else if (p.t === "H") {
    for (const [dr, dc] of HORSE) {
      const lr = Math.abs(dr) === 2 ? r + dr / 2 : r;
      const lc = Math.abs(dr) === 2 ? c : c + dc / 2;
      const nr = r + dr, nc = c + dc;
      if (!inB(nr, nc)) continue;
      if (b[lr][lc]) continue;
      if (canLand(nr, nc)) moves.push([nr, nc]);
    }
  } else if (p.t === "R") {
    for (const [dr, dc] of ORTH) {
      let nr = r + dr, nc = c + dc;
      while (inB(nr, nc)) {
        if (!b[nr][nc]) {
          moves.push([nr, nc]);
        } else {
          if (b[nr][nc].s !== s) moves.push([nr, nc]);
          break;
        }
        nr += dr;
        nc += dc;
      }
    }
  } else if (p.t === "C") {
    for (const [dr, dc] of ORTH) {
      let nr = r + dr, nc = c + dc;
      while (inB(nr, nc) && !b[nr][nc]) {
        moves.push([nr, nc]);
        nr += dr;
        nc += dc;
      }
      nr += dr;
      nc += dc;
      while (inB(nr, nc) && !b[nr][nc]) {
        nr += dr;
        nc += dc;
      }
      if (inB(nr, nc) && b[nr][nc].s !== s) moves.push([nr, nc]);
    }
  } else if (p.t === "P") {
    const fwd = s === "r" ? -1 : 1;
    if (canLand(r + fwd, c)) moves.push([r + fwd, c]);
    const crossed = s === "r" ? r <= 4 : r >= 5;
    if (crossed) {
      if (canLand(r, c - 1)) moves.push([r, c - 1]);
      if (canLand(r, c + 1)) moves.push([r, c + 1]);
    }
  }
  return moves;
}

function chessFindK(b, s) {
  for (let r = 0; r < 10; r++) {
    for (let c = 0; c < 9; c++) {
      const p = b[r][c];
      if (p && p.t === "K" && p.s === s) return [r, c];
    }
  }
  return null;
}

function chessInCheck(b, s) {
  const k = chessFindK(b, s);
  if (!k) return true;
  const e = s === "r" ? "b" : "r";
  const ok = chessFindK(b, e);
  if (ok && ok[1] === k[1]) {
    let blocked = false;
    for (let r = Math.min(k[0], ok[0]) + 1; r < Math.max(k[0], ok[0]); r++) {
      if (b[r][k[1]]) { blocked = true; break; }
    }
    if (!blocked) return true;
  }
  for (let r = 0; r < 10; r++) {
    for (let c = 0; c < 9; c++) {
      const p = b[r][c];
      if (p && p.s === e) {
        for (const [nr, nc] of chessPseudo(b, r, c)) {
          if (nr === k[0] && nc === k[1]) return true;
        }
      }
    }
  }
  return false;
}

function chessLegal(b, r, c) {
  const p = b[r][c];
  return chessPseudo(b, r, c).filter(([nr, nc]) => {
    const t = chessClone(b);
    t[nr][nc] = t[r][c];
    t[r][c] = null;
    return !chessInCheck(t, p.s);
  });
}

function chessHasMove(b, s) {
  for (let r = 0; r < 10; r++) {
    for (let c = 0; c < 9; c++) {
      const p = b[r][c];
      if (p && p.s === s && chessLegal(b, r, c).length > 0) return true;
    }
  }
  return false;
}

/* ---------- SVG 小工具 ---------- */
const SVG_NS = "http://www.w3.org/2000/svg";
function svgEl(tag, attrs, parent) {
  const e = document.createElementNS(SVG_NS, tag);
  for (const k in attrs) e.setAttribute(k, attrs[k]);
  if (parent) parent.appendChild(e);
  return e;
}
const CX = (c) => 30 + c * 40;
const CY = (r) => 30 + r * 40;

/* ---------- 設定畫面 ---------- */
function renderChessSetup() {
  removeReroll();
  removeOverlay();
  app.innerHTML = `
    <h2>♟ 酒杯象棋</h2>
    <p class="hint">中國象棋規則，棋子被吃，被吃方就要飲。兩個人用同一部機輪流落子。</p>
    <div class="chess-rules">
      兵／卒／相／象：1 shot<br>
      馬／炮／砲／仕／士：2 shot<br>
      車：3 shot<br>
      帥／將：4 shot（被將死時飲）<br>
      4 shot = 1 杯
    </div>
    <div class="names-box">
      <div class="names-title">玩家名稱（可留空）</div>
      <div class="names" id="chess-names"></div>
    </div>
  `;

  const box = document.getElementById("chess-names");
  [["r", "紅方"], ["b", "黑方"]].forEach(([s, ph]) => {
    const input = document.createElement("input");
    input.type = "text";
    input.maxLength = 12;
    input.placeholder = ph;
    input.value = chessNames[s] || "";
    input.oninput = () => { chessNames[s] = input.value; };
    box.appendChild(input);
  });

  app.appendChild(makeButton("開始", "", renderChessGame));
  app.appendChild(makeButton("⬅ 返回選單", "secondary", showMenu));
}

/* ---------- 遊戲畫面 ---------- */
function renderChessGame() {
  const nm = (s) => chessEsc(chessName(s));

  let board = chessInitBoard();
  let turn = "r";
  let sel = null;
  let targets = [];
  let last = null;
  let drinks = { r: 0, b: 0 };
  let over = false;
  let banner = `${nm("r")} 先行`;
  const history = [];

  function snapshot() {
    return {
      board: chessClone(board),
      turn,
      last: last ? { from: last.from.slice(), to: last.to.slice() } : null,
      drinks: { r: drinks.r, b: drinks.b },
      over,
      banner,
    };
  }

  function doMove(fr, fc, tr, tc) {
    history.push(snapshot());
    const mover = board[fr][fc];
    const cap = board[tr][tc];
    board[tr][tc] = mover;
    board[fr][fc] = null;
    last = { from: [fr, fc], to: [tr, tc] };

    const opp = turn === "r" ? "b" : "r";
    let msg = "";
    if (cap) {
      const sh = CHESS_SHOTS[cap.t];
      drinks[cap.s] += sh;
      msg = `🍺 ${nm(cap.s)} 嘅「${CHESS_CHAR[cap.s][cap.t]}」被吃！${nm(cap.s)} 要飲 ${shotsText(sh)}`;
    }

    turn = opp;
    sel = null;
    targets = [];

    if (!chessHasMove(board, opp)) {
      over = true;
      drinks[opp] += CHECKMATE_SHOTS;
      msg += (msg ? "<br>" : "") +
        `🏁 將死！${nm(mover.s)} 獲勝，${nm(opp)} 要飲 ${shotsText(CHECKMATE_SHOTS)}`;
    } else if (chessInCheck(board, opp)) {
      msg += (msg ? "<br>" : "") + "⚠ 將軍！";
    }
    banner = msg || `輪到 ${nm(turn)}`;
    draw();
  }

  function onCell(r, c) {
    if (over) return;
    if (sel && targets.some((t) => t[0] === r && t[1] === c)) {
      doMove(sel[0], sel[1], r, c);
      return;
    }
    const p = board[r][c];
    if (p && p.s === turn) {
      sel = [r, c];
      targets = chessLegal(board, r, c);
    } else {
      sel = null;
      targets = [];
    }
    draw();
  }

  function undo() {
    if (history.length === 0) {
      alert("未有可以還原嘅步數");
      return;
    }
    if (!confirm("確定還原上一步？（飲酒紀錄亦會一併還原）")) return;
    const h = history.pop();
    board = h.board;
    turn = h.turn;
    last = h.last;
    drinks = h.drinks;
    over = h.over;
    sel = null;
    targets = [];
    banner = `↩ 已還原，輪到 ${nm(turn)}`;
    draw();
  }

  function restart() {
    if (confirm("確定重開一局？棋盤同飲酒紀錄會全部清除。")) renderChessGame();
  }

  function backToSetup() {
    if (confirm("確定返回設定？目前棋局會清除。")) renderChessSetup();
  }

  function drawBoard() {
    const svg = svgEl("svg", { viewBox: "0 0 380 420", class: "chess-svg" });
    svgEl("rect", { x: 0, y: 0, width: 380, height: 420, rx: 10, fill: "#e8c27a" }, svg);

    const line = (x1, y1, x2, y2, w) =>
      svgEl("line", { x1, y1, x2, y2, stroke: "#5a3a12", "stroke-width": w || 1.2 }, svg);

    for (let r = 0; r < 10; r++) line(CX(0), CY(r), CX(8), CY(r));
    line(CX(0), CY(0), CX(0), CY(9), 2);
    line(CX(8), CY(0), CX(8), CY(9), 2);
    for (let c = 1; c < 8; c++) {
      line(CX(c), CY(0), CX(c), CY(4));
      line(CX(c), CY(5), CX(c), CY(9));
    }
    line(CX(3), CY(0), CX(5), CY(2));
    line(CX(5), CY(0), CX(3), CY(2));
    line(CX(3), CY(7), CX(5), CY(9));
    line(CX(5), CY(7), CX(3), CY(9));

    [["楚 河", 2], ["漢 界", 6]].forEach(([txt, c]) => {
      const t = svgEl("text", {
        x: CX(c), y: CY(4.5), "text-anchor": "middle", dy: "0.35em",
        "font-size": 20, fill: "#5a3a12", opacity: 0.7,
      }, svg);
      t.textContent = txt;
    });

    if (last) {
      [last.from, last.to].forEach(([r, c]) => {
        svgEl("circle", {
          cx: CX(c), cy: CY(r), r: 20, fill: "none",
          stroke: "#1f8a4c", "stroke-width": 2, "stroke-dasharray": "4 3",
        }, svg);
      });
    }

    for (let r = 0; r < 10; r++) {
      for (let c = 0; c < 9; c++) {
        const p = board[r][c];
        if (!p) continue;
        const col = p.s === "r" ? "#c0262d" : "#1b1b1b";
        svgEl("circle", { cx: CX(c), cy: CY(r), r: 17, fill: "#fbeccb", stroke: col, "stroke-width": 2 }, svg);
        svgEl("circle", { cx: CX(c), cy: CY(r), r: 13.5, fill: "none", stroke: col, "stroke-width": 0.8 }, svg);
        const t = svgEl("text", {
          x: CX(c), y: CY(r), "text-anchor": "middle", dy: "0.35em",
          "font-size": 20, "font-weight": "bold", fill: col,
          "font-family": "KaiTi, 'Noto Serif TC', 'PMingLiU', serif",
        }, svg);
        t.textContent = CHESS_CHAR[p.s][p.t];
      }
    }

    if (sel) {
      svgEl("circle", {
        cx: CX(sel[1]), cy: CY(sel[0]), r: 20, fill: "none",
        stroke: "#ff4d8d", "stroke-width": 3,
      }, svg);
    }
    targets.forEach(([r, c]) => {
      if (board[r][c]) {
        svgEl("circle", {
          cx: CX(c), cy: CY(r), r: 20, fill: "none",
          stroke: "#e53935", "stroke-width": 3,
        }, svg);
      } else {
        svgEl("circle", { cx: CX(c), cy: CY(r), r: 7, fill: "rgba(31,138,76,.85)" }, svg);
      }
    });

    for (let r = 0; r < 10; r++) {
      for (let c = 0; c < 9; c++) {
        const hit = svgEl("circle", {
          cx: CX(c), cy: CY(r), r: 19, fill: "transparent", style: "cursor:pointer",
        }, svg);
        hit.addEventListener("click", () => onCell(r, c));
      }
    }
    return svg;
  }

  function draw() {
    removeReroll();
    removeOverlay();
    app.innerHTML = `
      <h2>♟ 酒杯象棋</h2>
      <div class="chess-top">
        <div class="chess-side ${turn === "b" && !over ? "active" : ""}">
          ⚫ ${nm("b")}<br><small>已飲 ${shotsText(drinks.b)}</small>
        </div>
        <div class="chess-side ${turn === "r" && !over ? "active" : ""}">
          🔴 ${nm("r")}<br><small>已飲 ${shotsText(drinks.r)}</small>
        </div>
      </div>
      <div class="chess-banner">${banner}</div>
    `;

    const holder = document.createElement("div");
    holder.className = "chess-board";
    holder.appendChild(drawBoard());
    app.appendChild(holder);

    const btns = document.createElement("div");
    btns.className = "chess-btns";
    btns.appendChild(makeButton("↩ 還原一步", "secondary", undo));
    btns.appendChild(makeButton("🔁 重開一局", "secondary", restart));
    btns.appendChild(makeButton("⬅ 返回設定", "secondary", backToSetup));
    app.appendChild(btns);
  }

  draw();
}
