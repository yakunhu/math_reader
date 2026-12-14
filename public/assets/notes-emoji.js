// Keep both table commands in the layout while the emoji choices cover them.
function mountNotesEmoji(toolbar, copyText) {
  const doc = toolbar.ownerDocument;
  const insert = toolbar.querySelector("[data-insert]");
  const remove = toolbar.querySelector("[data-delete-all]");
  const tools = doc.createElement("div");
  tools.className = "notes-emoji-tools";
  tools.innerHTML = `
    <button type="button" class="subtle notes-emoji-toggle" aria-label="Copy emoji" title="Copy emoji" aria-haspopup="menu" aria-expanded="false">
      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" aria-hidden="true">
        <circle cx="12" cy="12" r="9.5"/><path d="M8 14a4.6 4.6 0 0 0 8 0"/>
        <path d="M9 9h.01M15 9h.01" stroke-width="2.8"/>
      </svg>
    </button>
    <div class="notes-emoji-slot">
      <div class="notes-table-tools"></div>
      <div class="notes-emoji-menu" role="menu" aria-label="Copy emoji" aria-orientation="horizontal" hidden>
        <button type="button" role="menuitem" tabindex="-1" aria-label="Green check mark">✅</button>
        <button type="button" role="menuitem" tabindex="-1" aria-label="Yellow circle">🟡</button>
      </div>
      <span class="notes-emoji-feedback" role="status"></span>
    </div>`;
  insert.before(tools);
  const toggle = tools.querySelector(".notes-emoji-toggle");
  const commands = tools.querySelector(".notes-table-tools");
  const menu = tools.querySelector(".notes-emoji-menu");
  const feedback = tools.querySelector(".notes-emoji-feedback");
  const items = [...menu.children];
  commands.append(insert,remove);
  let revision = 0;
  let feedbackTimer, feedbackAnimation;

  function clearFeedback() {
    clearTimeout(feedbackTimer);
    feedbackAnimation?.cancel();
    feedbackAnimation = null;
    feedback.textContent = "";
  }
  function showFeedback(message, center) {
    const duration = 1250;
    feedback.style.left = center+"px";
    feedback.textContent = message;
    // A host may disable CSS animations. Expire the text even if playback never finishes.
    feedbackTimer = setTimeout(clearFeedback,duration);
    const end = {opacity:0};
    if (!doc.defaultView.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      end.transform = "translate(-50%,-13px)";
    }
    feedbackAnimation = feedback.animate?.([{opacity:1},{opacity:1,offset:0.25},end],
      {duration,fill:"forwards"});
  }

  function outside(event) {
    if (!tools.contains(event.target)) close();
  }
  function escape(event) {
    if (event.key === "Escape") {
      event.preventDefault();
      event.stopPropagation();
      close();
    }
  }
  function close() {
    if (menu.hidden) return;
    if (menu.contains(doc.activeElement)) toggle.focus({preventScroll:true});
    menu.hidden = true;
    commands.inert = false;
    toggle.setAttribute("aria-expanded","false");
    doc.removeEventListener("pointerdown",outside,true);
    doc.removeEventListener("focusin",outside,true);
    doc.removeEventListener("keydown",escape,true);
  }
  function reset() {
    revision++;
    close();
    clearFeedback();
  }
  // A mouse click can copy a marker without blurring a Markdown editor or losing a table caret.
  const editing = () => doc.activeElement?.matches(".notes-body :is(textarea,input)");
  tools.addEventListener("mousedown",event=>{
    if (editing() && event.target.closest(".notes-emoji-toggle,.notes-emoji-menu")) event.preventDefault();
  });
  toggle.onclick = event => {
    if (!menu.hidden) return close();
    reset();
    commands.inert = true;
    menu.hidden = false;
    toggle.setAttribute("aria-expanded","true");
    if (!event.detail || !editing()) items[0].focus({preventScroll:true});
    doc.addEventListener("pointerdown",outside,true);
    doc.addEventListener("focusin",outside,true);
    doc.addEventListener("keydown",escape,true);
  };
  menu.onkeydown = event => {
    if (!["ArrowLeft","ArrowRight","Home","End"].includes(event.key)) return;
    event.preventDefault();
    const step = event.key === "ArrowLeft" ? -1 : 1;
    const next = (items.indexOf(doc.activeElement)+step+items.length)%items.length;
    items[event.key === "Home" ? 0 : event.key === "End" ? items.length-1 : next].focus();
  };
  for (const item of items) item.onclick = async () => {
    const current = ++revision;
    const center = item.offsetLeft + item.offsetWidth/2;
    close();
    let message;
    try {
      await copyText(item.textContent);
      message = "Copied";
    } catch {
      message = "Copy failed";
    }
    if (current !== revision) return;
    showFeedback(message,center);
  };
  return reset;
}
