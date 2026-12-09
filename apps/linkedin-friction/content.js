(() => {
  // Edit wording and timings here.
  const GATE_SECONDS = 15;
  const CHECK_IN_EVERY_SECONDS = 60;
  const NEW_VISIT_AFTER_SECONDS = 30; // away longer than this = a fresh visit: countdown again, clock back to zero
  const TEXT = {
    gateTitle: 'Breathe.',
    gateBody: 'Notice where you are right now. The room, the voice in your ears, the person in front of you.',
    checkInTitle: 'Are you sure you want to stay here?',
    checkInBody: 'The present moment is off this screen. Come back to it.',
    minutesHere: (n) => `${n} minute${n === 1 ? '' : 's'} on LinkedIn`,
    leave: 'Leave',
    stay: 'Stay',
  };

  const KEY = 'lf-state';

  const CSS = `
    .wrap { position: fixed; inset: 0; display: flex; align-items: center; justify-content: center;
            background: #f4f1ea; color: #1d1d1f; font-family: -apple-system, system-ui, sans-serif; }
    .card { max-width: 460px; padding: 40px; text-align: center; }
    .count { font-size: 104px; font-weight: 200; line-height: 1; margin-bottom: 28px; font-variant-numeric: tabular-nums; }
    .meta { font-size: 13px; letter-spacing: 0.08em; text-transform: uppercase; color: #8a867e; margin: 0 0 16px; }
    h1 { font-size: 26px; font-weight: 500; margin: 0 0 12px; }
    p { font-size: 17px; line-height: 1.5; color: #55524c; margin: 0 0 32px; }
    button { font: inherit; font-size: 15px; padding: 10px 24px; margin: 0 6px; border-radius: 999px;
             border: 1px solid #1d1d1f; background: transparent; color: #1d1d1f; cursor: pointer; }
    button.primary { background: #1d1d1f; color: #f4f1ea; }
  `;

  // Per-tab state: { gatePassed, gateLeft, elapsed (visible seconds on LinkedIn), lastTick (ms) }.
  let state;
  let overlayEl = null;
  let gateCountEl = null;

  const now = () => Date.now();
  const isVisible = () => document.visibilityState === 'visible';
  const closeTab = () => chrome.runtime.sendMessage({ type: 'close-tab' });
  const save = () => sessionStorage.setItem(KEY, JSON.stringify(state));
  const load = () => {
    try {
      return JSON.parse(sessionStorage.getItem(KEY));
    } catch {
      return null;
    }
  };
  const isStale = () => !state?.lastTick || now() - state.lastTick > NEW_VISIT_AFTER_SECONDS * 1000;

  function show(innerHtml) {
    hide();
    const host = document.createElement('div');
    host.style.cssText = 'position:fixed;inset:0;z-index:2147483647;';
    const root = host.attachShadow({ mode: 'closed' });
    const sheet = new CSSStyleSheet();
    sheet.replaceSync(CSS);
    root.adoptedStyleSheets = [sheet];
    root.innerHTML = `<div class="wrap"><div class="card">${innerHtml}</div></div>`;
    root.querySelector('[data-leave]')?.addEventListener('click', closeTab);
    document.documentElement.appendChild(host);
    overlayEl = host;
    return root;
  }

  function hide() {
    overlayEl?.remove();
    overlayEl = null;
  }

  // Resumes where it was if LinkedIn redirects mid-countdown.
  function showGate() {
    const root = show(`
      <div class="count">${state.gateLeft}</div>
      <h1>${TEXT.gateTitle}</h1>
      <p>${TEXT.gateBody}</p>
      <button class="primary" data-leave>${TEXT.leave}</button>
    `);
    gateCountEl = root.querySelector('.count');
  }

  function showCheckIn(minutes) {
    const root = show(`
      <div class="meta">${TEXT.minutesHere(minutes)}</div>
      <h1>${TEXT.checkInTitle}</h1>
      <p>${TEXT.checkInBody}</p>
      <button class="primary" data-leave>${TEXT.leave}</button>
      <button data-stay>${TEXT.stay}</button>
    `);
    root.querySelector('[data-stay]').addEventListener('click', hide);
  }

  function startVisit() {
    state = { gatePassed: false, gateLeft: GATE_SECONDS, elapsed: 0, lastTick: now() };
    save();
    showGate();
  }

  // One clock. Runs only while the tab is visible; paused while a check-in is open.
  function tick() {
    if (!isVisible()) return;
    state.lastTick = now();
    if (!state.gatePassed) {
      state.gateLeft -= 1;
      if (state.gateLeft > 0) {
        gateCountEl.textContent = String(state.gateLeft);
      } else {
        state.gatePassed = true;
        hide();
      }
      save();
      return;
    }
    if (overlayEl) {
      save();
      return;
    }
    state.elapsed += 1;
    save();
    if (state.elapsed % CHECK_IN_EVERY_SECONDS === 0) {
      showCheckIn(Math.round(state.elapsed / 60));
    }
  }

  state = load();
  if (isStale() || state.gateLeft === undefined) startVisit();
  else if (!state.gatePassed) showGate();

  // Back/forward cache restore after leaving LinkedIn in this tab.
  window.addEventListener('pageshow', (e) => {
    if (e.persisted && isStale()) startVisit();
  });

  setInterval(tick, 1000);
})();
