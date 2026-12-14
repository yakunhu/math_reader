function createArcadeScrollGuard(shell, panes) {
  const document = shell.ownerDocument;
  const view = document.defaultView;
  let pending = null;

  const regions = [document.scrollingElement, ...panes].map(element => {
    const page = element === document.scrollingElement;
    const spacer = document.createElement('div');
    spacer.className = 'arcade-scroll-space';
    spacer.setAttribute('aria-hidden', 'true');
    (page ? document.body : element).append(spacer);
    return {element, spacer, page, heldTop: 0};
  });

  function restore(region, top) {
    const {element, spacer, page} = region;
    if (!element.clientHeight || (!page && !element.getClientRects().length)) return;

    // Keep just enough trailing space when a button replaces long content with
    // a shorter view. Otherwise the browser clamps the old scroll position.
    const viewportTop = page ? 0 : element.getBoundingClientRect().top + element.clientTop;
    const padding = page ? 0 : parseFloat(view.getComputedStyle(element).paddingBottom) || 0;
    const naturalEnd = spacer.getBoundingClientRect().top - viewportTop + element.scrollTop + padding;
    const room = top > 0 ? Math.max(0, Math.ceil(top + element.clientHeight - naturalEnd)) : 0;
    spacer.style.height = room ? room + 'px' : '';
    region.heldTop = room ? top : 0;
    if (element.scrollTop !== top) element.scrollTop = top;
  }

  function preserve() {
    if (pending) return;
    const positions = regions.map(({element}) => element.getClientRects().length ? element.scrollTop : null);
    pending = positions;
    view.requestAnimationFrame(() => {
      if (pending !== positions) return;
      pending = null;
      regions.forEach((region, index) => {
        if (positions[index] !== null) restore(region, positions[index]);
      });
    });
  }

  function onControl(event) {
    const target = event.target.closest?.('button, summary, select, [role="button"]');
    if (target) preserve();
    else if (event.target.closest?.('a[href^="#"]')) pending = null;
  }

  for (const event of ['pointerdown', 'click', 'change']) shell.addEventListener(event, onControl, true);
  for (const event of ['wheel', 'touchmove']) document.addEventListener(event, () => { pending = null; }, {passive: true, capture: true});
  document.addEventListener('scroll', event => {
    if (pending) return;
    const target = event.target === document ? document.scrollingElement : event.target;
    const region = regions.find(({element}) => element === target);
    if (region?.heldTop && target.scrollTop < region.heldTop) restore(region, target.scrollTop);
  }, true);
  preserve.reset = () => {
    pending = null;
    for (const region of regions) {
      region.heldTop = 0;
      region.spacer.style.height = '';
      region.element.scrollTop = 0;
    }
  };
  return preserve;
}
