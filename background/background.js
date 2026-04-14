// Initialize session state when the extension is installed or updated
chrome.runtime.onInstalled.addListener(async (details) => {
  if (details.reason === 'install') {
    await chrome.storage.local.set({ sessionState: 'idle' });
    console.log('Extension installed. State initialized to idle.');
  } 
  // Note: We do not force reset on update, so user state persists
});

// Optional: Listen for messages from popup if you want to trigger other actions later
chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
  if (request.action === 'getSessionState') {
    chrome.storage.local.get(['sessionState'], (result) => {
      sendResponse({ state: result.sessionState || 'idle' });
    });
    return true; // Indicates we will send a response asynchronously
  }
});