const isLinkedIn = (url) => {
  try {
    return /(^|\.)linkedin\.com$/.test(new URL(url).hostname);
  } catch {
    return false;
  }
};

// "Leave" button: close the tab the overlay lives in.
chrome.runtime.onMessage.addListener((msg, sender) => {
  if (msg?.type === 'close-tab' && sender.tab?.id !== undefined) {
    chrome.tabs.remove(sender.tab.id);
  }
});

// When no LinkedIn tab is left, wipe LinkedIn cookies and storage:
// signed out, and no remembered "Welcome back" profile next time.
async function signOutIfNoLinkedInTabs() {
  const tabs = await chrome.tabs.query({});
  if (tabs.some((t) => isLinkedIn(t.url) || isLinkedIn(t.pendingUrl))) return;
  await chrome.browsingData.remove(
    { origins: ['https://www.linkedin.com', 'https://linkedin.com'] },
    { cookies: true, localStorage: true, indexedDB: true, cacheStorage: true, serviceWorkers: true }
  );
}

// Tab close only, never on navigation: a sign-in that passes through another
// domain (Google, security check) must keep its cookies mid-flow.
chrome.tabs.onRemoved.addListener(() => setTimeout(signOutIfNoLinkedInTabs, 2000));
chrome.runtime.onStartup.addListener(() => signOutIfNoLinkedInTabs());
