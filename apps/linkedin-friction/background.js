const LINKEDIN_TABS = '*://*.linkedin.com/*';

// "Leave" button: close the tab the overlay lives in.
chrome.runtime.onMessage.addListener((msg, sender) => {
  if (msg?.type === 'close-tab' && sender.tab?.id !== undefined) {
    chrome.tabs.remove(sender.tab.id);
  }
});

// When no LinkedIn tab is left, wipe LinkedIn cookies and storage:
// signed out, and no remembered "Welcome back" profile next time.
async function signOutIfNoLinkedInTabs() {
  const tabs = await chrome.tabs.query({ url: LINKEDIN_TABS });
  if (tabs.length > 0) return;
  await chrome.browsingData.remove(
    { origins: ['https://www.linkedin.com', 'https://linkedin.com'] },
    { cookies: true, localStorage: true, indexedDB: true, cacheStorage: true, serviceWorkers: true }
  );
}

chrome.tabs.onRemoved.addListener(() => signOutIfNoLinkedInTabs());
chrome.tabs.onUpdated.addListener((_tabId, info) => {
  if (info.url) signOutIfNoLinkedInTabs();
});
chrome.runtime.onStartup.addListener(() => signOutIfNoLinkedInTabs());
