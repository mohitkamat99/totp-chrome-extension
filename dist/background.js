// Background service worker for the Chrome extension
console.log("TOTP Extension background script loaded");

// Install event
chrome.runtime.onInstalled.addListener((details) => {
  console.log("Extension installed:", details.reason);

  if (details.reason === "install") {
    // Initialize default storage
    chrome.storage.local.set({
      totpAccounts: [],
    });
  }
});

// Message handling for content scripts
chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
  console.log("Background received message:", request);

  switch (request.action) {
    case "getTotpCodes":
      // Handle getting TOTP codes if needed
      sendResponse({ success: true });
      break;

    case "addAccount":
      // Handle adding new account if needed
      sendResponse({ success: true });
      break;

    default:
      sendResponse({ success: false, error: "Unknown action" });
  }

  return true; // Keep message channel open for async response
});

// Alarm for periodic updates (if needed)
chrome.alarms.onAlarm.addListener((alarm) => {
  if (alarm.name === "updateTotpCodes") {
    console.log("Updating TOTP codes...");
    // Trigger TOTP code updates if needed
  }
});

// Set up periodic alarm (optional)
chrome.alarms.create("updateTotpCodes", {
  delayInMinutes: 1,
  periodInMinutes: 1,
});
