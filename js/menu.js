const games = [
  { name: "🎲 大話骰", render: renderLiarSetup },
  { name: "🍀 幸運骰", render: renderLuckySetup },
  { name: "🌟 滿天星", render: renderStarrySetup },
   { name: "♟ 酒杯象棋", render: renderChessSetup },
    { name: "🐎 跑馬仔", render: renderHorseSetup },
];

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

showMenu();
