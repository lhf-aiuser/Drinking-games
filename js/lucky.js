function renderLuckySetup() {
  const title = "🍀 幸運骰";
  renderSetup(title, (n) =>
    renderCupGame({ title, n, mode: "pick", back: renderLuckySetup })
  );
}
