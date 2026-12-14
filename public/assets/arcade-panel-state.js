function rememberArcadePanels(storageKey, capture, restore, activeGame = () => "") {
  const snapshots = new Map();
  const keyFor = game => game ? storageKey + "|" + game : storageKey;
  function readStored(key) {
    try { return JSON.parse(sessionStorage.getItem(key)); }
    catch { return null; }
  }
  function read(game = activeGame()) {
    return snapshots.get(game) ?? readStored(keyFor(game));
  }
  function save() {
    const snapshot = capture();
    if (!snapshot) return;
    const game = activeGame();
    snapshots.set(game, snapshot);
    try { sessionStorage.setItem(keyFor(game), JSON.stringify(snapshot)); }
    catch { /* Refresh still works if browser storage is unavailable. */ }
  }
  window.addEventListener("pagehide", save);
  if (performance.getEntriesByType("navigation")[0]?.type === "reload") {
    const saved = read() ?? readStored(storageKey);
    if (saved) restore(saved);
  }
  return {read, save};
}
