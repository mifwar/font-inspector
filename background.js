chrome.action.setBadgeBackgroundColor({ color: '#ffd479' });
chrome.action.setBadgeTextColor?.({ color: '#2b2b2d' });

chrome.action.onClicked.addListener((tab) =>
  chrome.scripting.executeScript({ target: { tabId: tab.id, allFrames: true }, files: ['inspect.js'] })
);

chrome.runtime.onMessage.addListener((msg, sender) => {
  const tabId = sender.tab?.id;
  if (tabId == null) return;
  // inspect.js reports on/off from the top frame.
  if (sender.frameId === 0 && 'fontInspector' in msg)
    chrome.action.setBadgeText({ tabId, text: msg.fontInspector ? 'ON' : '' });
  // Esc in any frame switches off all frames of the tab.
  if (msg.fontInspectorExit)
    chrome.scripting.executeScript({ target: { tabId, allFrames: true }, func: () => window.__fontInspectorOff?.() });
});

// Navigating away kills the injected script, so drop the badge too.
chrome.tabs.onUpdated.addListener((tabId, info) => {
  if (info.status === 'loading') chrome.action.setBadgeText({ tabId, text: '' });
});
