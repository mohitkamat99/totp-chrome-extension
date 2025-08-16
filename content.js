// Content script for the TOTP Chrome extension
console.log("TOTP Extension content script loaded");

// Listen for messages from popup or background script
chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
  console.log("Content script received message:", request);

  switch (request.action) {
    case "detectTotpSetup":
      // Look for TOTP setup elements on the page
      const totpElements = detectTotpSetupElements();
      sendResponse({
        success: true,
        found: totpElements.length > 0,
        elements: totpElements,
      });
      break;

    case "extractSecret":
      // Try to extract TOTP secret from QR codes or text
      const secret = extractTotpSecret();
      sendResponse({
        success: true,
        secret: secret,
      });
      break;

    default:
      sendResponse({ success: false, error: "Unknown action" });
  }

  return true;
});

// Detect TOTP setup elements on the page
function detectTotpSetupElements() {
  const totpKeywords = [
    "authenticator",
    "totp",
    "2fa",
    "two-factor",
    "verification code",
    "google authenticator",
    "authy",
    "secret key",
    "qr code",
  ];

  const elements = [];

  // Look for QR codes
  const qrImages = document.querySelectorAll(
    'img[src*="qr"], img[alt*="qr"], canvas'
  );
  qrImages.forEach((img) => {
    const parent = img.closest("div, section, form");
    if (parent) {
      const text = parent.textContent.toLowerCase();
      if (totpKeywords.some((keyword) => text.includes(keyword))) {
        elements.push({
          type: "qr_code",
          element: img,
          context: text.substring(0, 200),
        });
      }
    }
  });

  // Look for secret keys in text
  const textNodes = document.evaluate(
    "//text()[contains(translate(., 'ABCDEFGHIJKLMNOPQRSTUVWXYZ', 'abcdefghijklmnopqrstuvwxyz'), 'secret') or contains(translate(., 'ABCDEFGHIJKLMNOPQRSTUVWXYZ', 'abcdefghijklmnopqrstuvwxyz'), 'key')]",
    document,
    null,
    XPathResult.UNORDERED_NODE_SNAPSHOT_TYPE,
    null
  );

  for (let i = 0; i < textNodes.snapshotLength; i++) {
    const node = textNodes.snapshotItem(i);
    const text = node.textContent;

    // Look for base32 patterns (TOTP secrets are usually base32)
    const base32Pattern = /[A-Z2-7]{16,}/g;
    const matches = text.match(base32Pattern);

    if (matches) {
      matches.forEach((match) => {
        elements.push({
          type: "secret_key",
          value: match,
          context: text.substring(0, 200),
        });
      });
    }
  }

  return elements;
}

// Extract TOTP secret from various sources
function extractTotpSecret() {
  let secret = null;

  // Try to find secret in input fields
  const inputs = document.querySelectorAll(
    'input[type="text"], input[type="password"]'
  );
  inputs.forEach((input) => {
    const value = input.value;
    const label = input.labels?.[0]?.textContent || input.placeholder || "";

    if (
      label.toLowerCase().includes("secret") ||
      label.toLowerCase().includes("key")
    ) {
      if (value && /^[A-Z2-7]{16,}$/.test(value)) {
        secret = value;
      }
    }
  });

  // Try to find secret in displayed text
  if (!secret) {
    const elements = detectTotpSetupElements();
    const secretElement = elements.find((el) => el.type === "secret_key");
    if (secretElement) {
      secret = secretElement.value;
    }
  }

  return secret;
}

// Auto-detect TOTP setup and offer to add account
function autoDetectTotpSetup() {
  const elements = detectTotpSetupElements();

  if (elements.length > 0) {
    console.log("TOTP setup detected on page:", elements);

    // Could show a notification or inject a helpful UI element
    // For now, just log the detection
    showTotpDetectionNotification();
  }
}

// Show notification when TOTP setup is detected
function showTotpDetectionNotification() {
  // Create a small notification element
  const notification = document.createElement("div");
  notification.style.cssText = `
        position: fixed;
        top: 20px;
        right: 20px;
        background: #2563eb;
        color: white;
        padding: 12px 16px;
        border-radius: 8px;
        font-family: system-ui, sans-serif;
        font-size: 14px;
        z-index: 10000;
        box-shadow: 0 4px 12px rgba(0,0,0,0.15);
        cursor: pointer;
        transition: all 0.3s ease;
    `;

  notification.textContent =
    "🔐 TOTP setup detected! Click to add to extension.";

  notification.addEventListener("click", () => {
    // Send message to popup to handle adding the account
    chrome.runtime.sendMessage({
      action: "addFromPage",
      url: window.location.href,
      secret: extractTotpSecret(),
    });

    notification.remove();
  });

  document.body.appendChild(notification);

  // Auto-remove after 10 seconds
  setTimeout(() => {
    if (notification.parentNode) {
      notification.remove();
    }
  }, 10000);
}

// Run detection when page loads
if (document.readyState === "loading") {
  document.addEventListener("DOMContentLoaded", autoDetectTotpSetup);
} else {
  autoDetectTotpSetup();
}

// Also run detection when page content changes (for SPAs)
const observer = new MutationObserver((mutations) => {
  let shouldCheck = false;

  mutations.forEach((mutation) => {
    if (mutation.type === "childList" && mutation.addedNodes.length > 0) {
      shouldCheck = true;
    }
  });

  if (shouldCheck) {
    setTimeout(autoDetectTotpSetup, 1000); // Debounce
  }
});

observer.observe(document.body, {
  childList: true,
  subtree: true,
});
