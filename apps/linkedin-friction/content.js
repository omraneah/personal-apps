(() => {
  // Edit wording and timings here.
  const GATE_SECONDS = 15;
  const CHECK_IN_SECONDS = 10;
  const TEXT = {
    gateTitle: 'Breathe.',
    gateBody: 'Notice where you are right now. The room, the voice in your ears, the person in front of you.',
    checkInTitle: 'Are you sure you want to stay here?',
    checkInBody: 'The present moment is off this screen. Come back to it.',
    leave: 'Leave',
    stay: 'Stay',
  };

  const KEY_GATE = 'lf-gate-passed';
  const KEY_ELAPSED = 'lf-elapsed';
  const KEY_CHECKED = 'lf-checked-in';

  const CSS = `
    .wrap { position: fixed; inset: 0; display: flex; align-items: center; justify-content: center;
            background: #f4f1ea; color: #1d1d1f; font-family: -apple-system, system-ui, sans-serif; }
    .card { max-width: 460px; padding: 40px; text-align: center; }
    .count { font-size: 104px; font-weight: 200; line-height: 1; margin-bottom: 28px; font-variant-numeric: tabular-nums; }
    h1 { font-size: 26px; font-weight: 500; margin: 0 0 12px; }
    p { font-size: 17px; line-height: 1.5; color: #55524c; margin: 0 0 32px; }
    button { font: inherit; font-size: 15px; padding: 10px 24px; margin: 0 6px; border-radius: 999px;
             border: 1px solid #1d1d1f; background: transparent; color: #1d1d1f; cursor: pointer; }
    button.primary { background: #1d1d1f; color: #f4f1ea; }
  `;

  const isVisible = () => document.visibilityState === 'visible';
  const closeTab = () => chrome.runtime.sendMessage({ type: 'close-tab' });

  function overlay(innerHtml) {
    const host = document.createElement('div');
    host.style.cssText = 'position:fixed;inset:0;z-index:2147483647;';
    const root = host.attachShadow({ mode: 'closed' });
    const sheet = new CSSStyleSheet();
    sheet.replaceSync(CSS);
    root.adoptedStyleSheets = [sheet];
    root.innerHTML = `<div class="wrap"><div class="card">${innerHtml}</div></div>`;
    root.querySelector('[data-leave]').addEventListener('click', closeTab);
    document.documentElement.appendChild(host);
    return { host, root };
  }

  // Countdown before the page shows. Ticks only while the tab is visible. Once per tab.
  function gate() {
    if (sessionStorage.getItem(KEY_GATE)) return Promise.resolve();
    return new Promise((resolve) => {
      const { host, root } = overlay(`
        <div class="count">${GATE_SECONDS}</div>
        <h1>${TEXT.gateTitle}</h1>
        <p>${TEXT.gateBody}</p>
        <button class="primary" data-leave>${TEXT.leave}</button>
      `);
      const countEl = root.querySelector('.count');
      let left = GATE_SECONDS;
      const timer = setInterval(() => {
        if (!isVisible()) return;
        left -= 1;
        if (left > 0) {
          countEl.textContent = String(left);
          return;
        }
        clearInterval(timer);
        sessionStorage.setItem(KEY_GATE, '1');
        host.remove();
        resolve();
      }, 1000);
    });
  }

  // Check-in after CHECK_IN_SECONDS of visible time on LinkedIn. Once per tab.
  function checkIn() {
    if (sessionStorage.getItem(KEY_CHECKED)) return;
    let elapsed = Number(sessionStorage.getItem(KEY_ELAPSED) || 0);
    const timer = setInterval(() => {
      if (!isVisible()) return;
      elapsed += 1;
      sessionStorage.setItem(KEY_ELAPSED, String(elapsed));
      if (elapsed < CHECK_IN_SECONDS) return;
      clearInterval(timer);
      sessionStorage.setItem(KEY_CHECKED, '1');
      const { host, root } = overlay(`
        <h1>${TEXT.checkInTitle}</h1>
        <p>${TEXT.checkInBody}</p>
        <button class="primary" data-leave>${TEXT.leave}</button>
        <button data-stay>${TEXT.stay}</button>
      `);
      root.querySelector('[data-stay]').addEventListener('click', () => host.remove());
    }, 1000);
  }

  gate().then(checkIn);
})();
