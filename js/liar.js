function renderLiarSetup() {
  const title = "🎲 大話骰";
  renderSetup(title, (n) =>
    renderCupGame({ title, n, mode: "all", back: renderLiarSetup })
  );
}
