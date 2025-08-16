// QR Code Scanner functionality
class QRCodeScanner {
  constructor() {
    this.video = document.getElementById("qr-video");
    this.modal = document.getElementById("qr-modal");
    this.fileInput = document.getElementById("qr-file-input");
    this.resultDiv = document.getElementById("qr-result");
    this.fileSelectionInfo = document.getElementById("file-selection-info");
    this.selectedFileName = document.getElementById("selected-file-name");
    this.fileStatus = document.getElementById("file-status");
    this.stream = null;
    this.scanningInterval = null;
  }

  // Parse otpauth URL to extract TOTP parameters
  parseOtpAuthUrl(url) {
    try {
      const urlObj = new URL(url);

      if (urlObj.protocol !== "otpauth:" || urlObj.hostname !== "totp") {
        throw new Error("Invalid otpauth URL format");
      }

      // Extract account name and issuer from pathname
      const pathname = decodeURIComponent(urlObj.pathname.substring(1)); // Remove leading '/'
      const [issuer, account] = pathname.includes(":")
        ? pathname.split(":")
        : [pathname, ""];

      // Extract parameters from search params
      const params = urlObj.searchParams;
      const secret = params.get("secret");
      const algorithm = params.get("algorithm") || "SHA1";
      const digits = parseInt(params.get("digits")) || 6;
      const period = parseInt(params.get("period")) || 30;
      const issuerParam = params.get("issuer");

      if (!secret) {
        throw new Error("Secret parameter is required");
      }

      // Use issuer from parameter if available, otherwise from pathname
      const finalIssuer = issuerParam || issuer;
      const accountName = account || finalIssuer || "Unknown Account";

      return {
        account: accountName,
        issuer: finalIssuer,
        secret: secret.toUpperCase(),
        algorithm,
        digits,
        period,
        originalUrl: url,
      };
    } catch (error) {
      console.error("Error parsing otpauth URL:", error);
      throw new Error(`Invalid QR code format: ${error.message}`);
    }
  }

  // Start camera scanning
  async startCamera() {
    try {
      this.stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: "environment" },
      });
      this.video.srcObject = this.stream;
      this.video.play();

      this.video.addEventListener("loadedmetadata", () => {
        this.startScanning();
      });
    } catch (error) {
      console.error("Camera access denied:", error);
      alert("Camera access denied. Please upload an image instead.");
    }
  }

  // Start scanning for QR codes in video stream
  startScanning() {
    const canvas = document.createElement("canvas");
    const context = canvas.getContext("2d");

    this.scanningInterval = setInterval(() => {
      if (this.video.readyState === this.video.HAVE_ENOUGH_DATA) {
        canvas.height = this.video.videoHeight;
        canvas.width = this.video.videoWidth;
        context.drawImage(this.video, 0, 0, canvas.width, canvas.height);

        const imageData = context.getImageData(
          0,
          0,
          canvas.width,
          canvas.height
        );
        const code = jsQR(imageData.data, imageData.width, imageData.height);

        if (code) {
          this.handleQRCodeResult(code.data);
        }
      }
    }, 100);
  }

  // Handle QR code result
  handleQRCodeResult(data) {
    try {
      this.resultDiv.style.display = "block";
      this.resultDiv.textContent = `Found: ${data}`;

      if (data.startsWith("otpauth://totp/")) {
        const parsed = this.parseOtpAuthUrl(data);

        // Update file status to success
        if (this.fileStatus) {
          this.fileStatus.textContent = "✅ TOTP QR Code detected!";
          this.fileSelectionInfo.classList.add("file-processed");
        }

        // Extract email if present in account or issuer
        const emailMatch =
          parsed.account.match(
            /([a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,})/
          ) ||
          (parsed.issuer &&
            parsed.issuer.match(
              /([a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,})/
            ));
        const email = emailMatch ? emailMatch[1] : null;

        this.resultDiv.innerHTML = `
              <strong>✅ Valid TOTP QR Code Found!</strong><br>
              <div style="margin: 10px 0; padding: 8px; background: rgba(16, 185, 129, 0.1); border-radius: 4px; text-align: left;">
                <strong>📧 Account:</strong> ${parsed.account}<br>
                ${email ? `<strong>✉️ Email:</strong> ${email}<br>` : ""}
                <strong>🏢 Issuer:</strong> ${parsed.issuer || "N/A"}<br>
                <strong>🔑 Secret:</strong> ${parsed.secret.substring(
                  0,
                  8
                )}...<br>
                <strong>⚙️ Algorithm:</strong> ${parsed.algorithm}<br>
                <strong>🔢 Digits:</strong> ${parsed.digits}<br>
                <strong>⏱️ Period:</strong> ${parsed.period}s
              </div>
              <button onclick="qrScanner.addParsedAccount('${
                parsed.account
              }', '${parsed.secret}', '${parsed.issuer || ""}')" 
                      style="margin-top: 10px; padding: 10px 16px; background: #10b981; color: white; border: none; border-radius: 6px; cursor: pointer; font-weight: 600; width: 100%;">
                ➕ Add Account
              </button>
            `;
      } else {
        // Update file status to invalid QR
        if (this.fileStatus) {
          this.fileStatus.textContent = "⚠️ Not a TOTP QR code";
          this.fileSelectionInfo.classList.add("file-error");
        }

        this.resultDiv.innerHTML = `
              <strong>⚠️ Not a TOTP QR Code</strong><br>
              Found: ${data.substring(0, 50)}...
            `;
      }
    } catch (error) {
      // Update file status to error
      if (this.fileStatus) {
        this.fileStatus.textContent = "❌ Processing error";
        this.fileSelectionInfo.classList.add("file-error");
      }

      this.resultDiv.style.display = "block";
      this.resultDiv.innerHTML = `<strong>❌ Error:</strong><br>${error.message}`;
    }
  }

  // Add parsed account to TOTP generator
  async addParsedAccount(accountName, secret, issuer = null) {
    try {
      await totpGenerator.addAccount(accountName, secret, issuer);
      await renderTOTPCodes();
      this.closeModal();
      alert(`Account "${issuer || accountName}" added successfully!`);
    } catch (error) {
      console.error("Error adding parsed account:", error);
      alert(`Error adding account: ${error.message}`);
    }
  }

  // Handle file upload
  async handleFileUpload(file) {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = (e) => {
        const img = new Image();
        img.onload = () => {
          const canvas = document.createElement("canvas");
          const context = canvas.getContext("2d");
          canvas.width = img.width;
          canvas.height = img.height;
          context.drawImage(img, 0, 0);

          const imageData = context.getImageData(
            0,
            0,
            canvas.width,
            canvas.height
          );
          const code = jsQR(imageData.data, imageData.width, imageData.height);

          if (code) {
            this.handleQRCodeResult(code.data);
            resolve(code.data);
          } else {
            // Update file status to no QR found
            if (this.fileStatus) {
              this.fileStatus.textContent = "❌ No QR code found in image";
              this.fileSelectionInfo.classList.add("file-error");
            }

            this.resultDiv.style.display = "block";
            this.resultDiv.innerHTML =
              "<strong>❌ No QR code found in image</strong>";
            reject(new Error("No QR code found"));
          }
        };
        img.src = e.target.result;
      };
      reader.readAsDataURL(file);
    });
  }

  // Show selected file name
  showFileSelected(fileName) {
    if (this.fileSelectionInfo && this.selectedFileName && this.fileStatus) {
      this.fileSelectionInfo.style.display = "flex";
      this.fileSelectionInfo.classList.add("file-selected");
      this.selectedFileName.textContent = fileName;
      this.fileStatus.textContent = "🔍 Processing QR code...";
    }

    // Also show in result div as fallback
    this.resultDiv.style.display = "block";
    this.resultDiv.innerHTML = `
      <div style="color: #10b981; margin-bottom: 10px;">
        <strong>📁 File Selected:</strong><br>
        <span style="font-family: monospace; font-size: 12px; word-break: break-all;">${fileName}</span>
      </div>
      <div style="color: #6b7280; font-size: 12px;">
        🔍 Processing QR code...
      </div>
    `;
    this.resultDiv.style.borderLeft = "4px solid #10b981";
  }

  // Open QR scanner modal
  openModal() {
    this.modal.style.display = "flex";
    this.resultDiv.style.display = "none";

    // Show file selection info
    if (this.fileSelectionInfo && this.selectedFileName && this.fileStatus) {
      this.fileSelectionInfo.style.display = "flex";
      this.fileSelectionInfo.classList.remove("file-selected");
      this.selectedFileName.textContent = "No file selected";
      this.fileStatus.textContent =
        "Click 'Choose File' to select a QR code image";
    }

    this.startCamera();
    console.log("QR Scanner modal opened");
  }

  // Close QR scanner modal
  closeModal() {
    this.modal.style.display = "none";
    if (this.stream) {
      this.stream.getTracks().forEach((track) => track.stop());
      this.stream = null;
    }
    if (this.scanningInterval) {
      clearInterval(this.scanningInterval);
      this.scanningInterval = null;
    }

    // Reset file selection UI
    if (this.fileSelectionInfo) {
      this.fileSelectionInfo.style.display = "none";
      this.fileSelectionInfo.classList.remove(
        "file-selected",
        "file-processed",
        "file-error"
      );
    }

    // Clear file input
    if (this.fileInput) {
      this.fileInput.value = "";
    }
  }
}

// Initialize QR scanner
const qrScanner = new QRCodeScanner();

// TOTP Generation utility - Standalone version
class TOTPGenerator {
  constructor() {
    this.accounts = [];
    this.encryptionKey = null;
    this.initialized = false;
  }

  // Initialize the generator (loads accounts and migrates if needed)
  async init() {
    if (!this.initialized) {
      await this.loadAccounts();
      this.initialized = true;
    }
  }

  // Generate or retrieve encryption key
  async getEncryptionKey() {
    if (this.encryptionKey) return this.encryptionKey;

    // Try to load existing key
    const keyData = localStorage.getItem("totpEncryptionKey");
    if (keyData) {
      const keyArray = new Uint8Array(JSON.parse(keyData));
      this.encryptionKey = await crypto.subtle.importKey(
        "raw",
        keyArray,
        "AES-GCM",
        false,
        ["encrypt", "decrypt"]
      );
    } else {
      // Generate new key
      this.encryptionKey = await crypto.subtle.generateKey(
        { name: "AES-GCM", length: 256 },
        true,
        ["encrypt", "decrypt"]
      );

      // Store key
      const keyArray = await crypto.subtle.exportKey("raw", this.encryptionKey);
      localStorage.setItem(
        "totpEncryptionKey",
        JSON.stringify(Array.from(new Uint8Array(keyArray)))
      );
    }

    return this.encryptionKey;
  }

  // Encrypt secret
  async encryptSecret(secret) {
    const key = await this.getEncryptionKey();
    const iv = crypto.getRandomValues(new Uint8Array(12));
    const encoder = new TextEncoder();
    const data = encoder.encode(secret);

    const encrypted = await crypto.subtle.encrypt(
      { name: "AES-GCM", iv: iv },
      key,
      data
    );

    return {
      encrypted: Array.from(new Uint8Array(encrypted)),
      iv: Array.from(iv),
    };
  }

  // Decrypt secret
  async decryptSecret(encryptedData) {
    const key = await this.getEncryptionKey();
    const iv = new Uint8Array(encryptedData.iv);
    const encrypted = new Uint8Array(encryptedData.encrypted);

    const decrypted = await crypto.subtle.decrypt(
      { name: "AES-GCM", iv: iv },
      key,
      encrypted
    );

    const decoder = new TextDecoder();
    return decoder.decode(decrypted);
  }

  // Generate TOTP code using HMAC-SHA1
  async generateTOTP(secret, timeStep = 30) {
    const epoch = Math.floor(Date.now() / 1000);
    const counter = Math.floor(epoch / timeStep);

    // Convert base32 secret to bytes
    const secretBytes = this.base32ToBytes(secret);

    // Convert counter to 8-byte big-endian array (RFC 6238)
    const counterBytes = new ArrayBuffer(8);
    const counterView = new DataView(counterBytes);
    // Write as big-endian (network byte order) - this is crucial!
    counterView.setUint32(0, 0, false); // High 32 bits (always 0 for now)
    counterView.setUint32(4, counter, false); // Low 32 bits

    // Generate HMAC-SHA1
    const key = await crypto.subtle.importKey(
      "raw",
      secretBytes,
      { name: "HMAC", hash: "SHA-1" },
      false,
      ["sign"]
    );

    const signature = await crypto.subtle.sign("HMAC", key, counterBytes);
    const signatureArray = new Uint8Array(signature);

    // Extract 4-byte dynamic binary code (RFC 4226)
    const offset = signatureArray[signatureArray.length - 1] & 0x0f;
    const code =
      (((signatureArray[offset] & 0x7f) << 24) |
        ((signatureArray[offset + 1] & 0xff) << 16) |
        ((signatureArray[offset + 2] & 0xff) << 8) |
        (signatureArray[offset + 3] & 0xff)) %
      1000000; // Use 1000000 instead of Math.pow(10, 6)

    return code.toString().padStart(6, "0");
  }

  // Convert base32 string to bytes
  base32ToBytes(base32) {
    const alphabet = "ABCDEFGHIJKLMNOPQRSTUVWXYZ234567";
    const cleanInput = base32.replace(/[=\s]/g, "").toUpperCase();

    const bytes = [];
    let bits = 0;
    let value = 0;

    for (let i = 0; i < cleanInput.length; i++) {
      const char = cleanInput[i];
      const index = alphabet.indexOf(char);

      if (index === -1) continue;

      value = (value << 5) | index;
      bits += 5;

      if (bits >= 8) {
        bytes.push((value >>> (bits - 8)) & 255);
        bits -= 8;
      }
    }

    return new Uint8Array(bytes);
  }

  // Save accounts to Chrome storage
  async saveAccounts() {
    if (
      typeof chrome !== "undefined" &&
      chrome.storage &&
      chrome.storage.local
    ) {
      await chrome.storage.local.set({ totpAccounts: this.accounts });
    } else {
      // Fallback to localStorage for testing
      localStorage.setItem("totpAccounts", JSON.stringify(this.accounts));
    }
  }

  // Load accounts from Chrome storage
  async loadAccounts() {
    if (
      typeof chrome !== "undefined" &&
      chrome.storage &&
      chrome.storage.local
    ) {
      const result = await chrome.storage.local.get(["totpAccounts"]);
      this.accounts = result.totpAccounts || [];
    } else {
      // Fallback to localStorage for testing
      const stored = localStorage.getItem("totpAccounts");
      this.accounts = stored ? JSON.parse(stored) : [];
    }

    // Migrate existing unencrypted accounts
    await this.migrateAccounts();
  }

  // Migrate existing unencrypted accounts to encrypted format
  async migrateAccounts() {
    let needsMigration = false;
    const migratedAccounts = [];

    for (const account of this.accounts) {
      if (!account.isEncrypted && typeof account.secret === "string") {
        try {
          console.log("Migrating account:", account.name);
          const encryptedSecret = await this.encryptSecret(account.secret);

          // Extract issuer if not present
          let issuer = account.issuer;
          if (!issuer) {
            const emailMatch = account.name.match(
              /([a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,})/
            );
            const email = emailMatch ? emailMatch[1] : null;

            if (account.name.includes(":")) {
              issuer = account.name.split(":")[0].trim();
            } else if (account.name.includes("(") && email) {
              issuer = account.name.split("(")[0].trim();
            } else if (email) {
              issuer = account.name
                .replace(email, "")
                .replace(/[:\s\(\)]+/g, "")
                .trim();
            }

            if (!issuer || issuer === email) {
              issuer = account.name;
            }
          }

          migratedAccounts.push({
            name: account.name,
            secret: encryptedSecret,
            issuer: issuer,
            isEncrypted: true,
          });
          needsMigration = true;
        } catch (error) {
          console.error("Error migrating account:", account.name, error);
          // Keep original account if migration fails
          migratedAccounts.push(account);
        }
      } else {
        migratedAccounts.push(account);
      }
    }

    if (needsMigration) {
      this.accounts = migratedAccounts;
      await this.saveAccounts();
      console.log("Account migration completed");
    }
  }

  // Add new account
  async addAccount(name, secret, issuer = null) {
    try {
      // Ensure we're initialized
      await this.init();

      const encryptedSecret = await this.encryptSecret(secret);

      // Extract issuer if not provided
      if (!issuer) {
        const emailMatch = name.match(
          /([a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,})/
        );
        const email = emailMatch ? emailMatch[1] : null;

        if (name.includes(":")) {
          issuer = name.split(":")[0].trim();
        } else if (name.includes("(") && email) {
          issuer = name.split("(")[0].trim();
        } else if (email) {
          issuer = name
            .replace(email, "")
            .replace(/[:\s\(\)]+/g, "")
            .trim();
        }

        if (!issuer || issuer === email) {
          issuer = name;
        }
      }

      this.accounts.push({
        name,
        secret: encryptedSecret,
        issuer: issuer || name,
        isEncrypted: true,
      });
      await this.saveAccounts();
    } catch (error) {
      console.error("Error adding account:", error);
      throw error;
    }
  }

  // Get all accounts with current TOTP codes
  async getAllCodes() {
    // Ensure we're initialized
    await this.init();

    const codes = [];
    for (const account of this.accounts) {
      try {
        // Decrypt secret if encrypted
        let secretKey = account.secret;
        if (account.isEncrypted && typeof account.secret === "object") {
          secretKey = await this.decryptSecret(account.secret);
        }

        const currentCode = await this.generateTOTP(secretKey);
        const previousCode = await this.generateTOTPAtTime(secretKey, -30);
        const nextCode = await this.generateTOTPAtTime(secretKey, 30);

        codes.push({
          name: account.name,
          issuer: account.issuer || account.name,
          secret: secretKey, // Decrypted for display purposes only
          current: currentCode,
          previous: previousCode,
          next: nextCode,
        });
      } catch (error) {
        console.error("Error generating TOTP for", account.name, error);
        codes.push({
          name: account.name,
          issuer: account.issuer || account.name,
          secret: account.secret,
          current: "ERROR",
          previous: "ERROR",
          next: "ERROR",
        });
      }
    }
    return codes;
  }

  // Generate TOTP at specific time offset
  async generateTOTPAtTime(secret, offsetSeconds, timeStep = 30) {
    const epoch = Math.floor((Date.now() + offsetSeconds * 1000) / 1000);
    const counter = Math.floor(epoch / timeStep);

    const secretBytes = this.base32ToBytes(secret);
    const counterBytes = new ArrayBuffer(8);
    const counterView = new DataView(counterBytes);
    counterView.setUint32(0, 0, false);
    counterView.setUint32(4, counter, false);

    const key = await crypto.subtle.importKey(
      "raw",
      secretBytes,
      { name: "HMAC", hash: "SHA-1" },
      false,
      ["sign"]
    );

    const signature = await crypto.subtle.sign("HMAC", key, counterBytes);
    const signatureArray = new Uint8Array(signature);

    const offset = signatureArray[signatureArray.length - 1] & 0x0f;
    const code =
      (((signatureArray[offset] & 0x7f) << 24) |
        ((signatureArray[offset + 1] & 0xff) << 16) |
        ((signatureArray[offset + 2] & 0xff) << 8) |
        (signatureArray[offset + 3] & 0xff)) %
      1000000;

    return code.toString().padStart(6, "0");
  }
}

// Initialize TOTP generator
const totpGenerator = new TOTPGenerator();

// Update timer progress bar
function updateTimer() {
  // Only update if there are accounts
  if (totpGenerator.accounts.length === 0) return;

  const now = Math.floor(Date.now() / 1000);
  const timeStep = 30;
  const progress = ((now % timeStep) / timeStep) * 100;

  const progressBar = document.getElementById("timer-progress");
  if (progressBar) {
    progressBar.style.width = progress + "%";
  }

  // Update debug info if it exists
  const debugInfo = document.getElementById("debug-info");
  if (debugInfo) {
    const timeRemaining = timeStep - (now % timeStep);
    debugInfo.textContent = `Timer: ${timeRemaining}s remaining • Next refresh in ${timeRemaining}s`;
  }
}

// Copy to clipboard with feedback
async function copyToClipboard(text, type = "current") {
  // Don't allow copying previous codes
  if (type === "previous") {
    return;
  }

  try {
    await navigator.clipboard.writeText(text);
    console.log("Copied to clipboard:", text);

    // Show a brief visual feedback
    const feedback = document.createElement("div");
    feedback.style.cssText = `
      position: fixed; top: 50%; left: 50%; transform: translate(-50%, -50%);
      background: #10b981; color: white; padding: 8px 16px; border-radius: 4px;
      font-size: 12px; z-index: 2000; pointer-events: none;
    `;
    feedback.textContent = `Copied: ${text}`;
    document.body.appendChild(feedback);

    setTimeout(() => feedback.remove(), 1500);
  } catch (error) {
    console.error("Failed to copy to clipboard:", error);

    // Fallback for older browsers
    const textArea = document.createElement("textarea");
    textArea.value = text;
    document.body.appendChild(textArea);
    textArea.select();
    document.execCommand("copy");
    document.body.removeChild(textArea);
  }
}

// Render TOTP codes
async function renderTOTPCodes() {
  const totpList = document.getElementById("totp-list");
  const timerBar = document.querySelector(".timer-bar");
  const debugInfo = document.getElementById("debug-info");
  const codes = await totpGenerator.getAllCodes();

  if (codes.length === 0) {
    totpList.innerHTML = `
      <div class="empty-state">
        <p>No TOTP codes yet.</p>
        <p>Click "Add Account" to get started.</p>
      </div>
    `;

    // Hide timer and debug info when no accounts
    if (timerBar) timerBar.style.display = "none";
    if (debugInfo) debugInfo.style.display = "none";
    return;
  }

  // Show timer and debug info when accounts exist
  if (timerBar) timerBar.style.display = "block";
  if (debugInfo) debugInfo.style.display = "block";

  totpList.innerHTML = codes
    .map((account) => {
      // Extract email if present in account name
      const emailMatch = account.name.match(
        /([a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,})/
      );
      const email = emailMatch ? emailMatch[1] : null;

      // Use stored issuer or extract from name
      let issuer = account.issuer || account.name;

      return `
    <div class="totp-container">
      <div class="totp-item">
        <div class="totp-label">
          <div class="account-name">${issuer}</div>
          ${email ? `<div class="account-email">${email}</div>` : ""}
        </div>
        <div class="totp-codes-container">
          <div class="totp-code-row">
            <div class="totp-code-label">Previous</div>
            <div class="totp-code previous" onclick="copyToClipboard('${
              account.previous
            }', 'previous')" title="Previous code (cannot copy)">
              ${account.previous}
            </div>
          </div>
          <div class="totp-code-row">
            <div class="totp-code-label">Current</div>
            <div class="totp-code current" onclick="copyToClipboard('${
              account.current
            }', 'current')" title="Click to copy current code">
              ${account.current}
            </div>
          </div>
          <div class="totp-code-row">
            <div class="totp-code-label">Next</div>
            <div class="totp-code next" onclick="copyToClipboard('${
              account.next
            }', 'next')" title="Click to copy next code">
              ${account.next}
            </div>
          </div>
        </div>
      </div>
    </div>
  `;
    })
    .join("");
}

// Add account dialog
async function showAddAccountDialog() {
  const name = prompt(
    "Enter account name (e.g., Google:user@gmail.com, GitHub (user@company.com)):"
  );
  if (!name) return;

  const secret = prompt("Enter the secret key (base32):");
  if (!secret) return;

  const issuer = prompt(
    "Enter issuer name (optional, will be extracted from account name if empty):"
  );

  try {
    await totpGenerator.addAccount(name, secret, issuer);
    await renderTOTPCodes();
    alert(`Account "${issuer || name}" added successfully!`);
  } catch (error) {
    console.error("Error adding account:", error);
    alert("Error adding account. Please check the secret key format.");
  }
}

// Initialize popup
document.addEventListener("DOMContentLoaded", async () => {
  // Initialize theme from parent or system preference
  initTheme();

  // Initialize TOTP generator and render
  await totpGenerator.init();
  await renderTOTPCodes();

  // Update codes every second
  setInterval(() => {
    updateTimer();
  }, 1000);

  // Add account button
  document
    .getElementById("add-account")
    .addEventListener("click", showAddAccountDialog);

  // QR Scanner event listeners
  document.getElementById("scan-qr").addEventListener("click", () => {
    qrScanner.openModal();
  });

  document.getElementById("qr-close").addEventListener("click", () => {
    qrScanner.closeModal();
  });

  document.getElementById("qr-upload").addEventListener("click", () => {
    document.getElementById("qr-file-input").click();
  });

  document.getElementById("qr-file-input").addEventListener("change", (e) => {
    const file = e.target.files[0];
    if (file) {
      // Show selected file name
      qrScanner.showFileSelected(file.name);
      // Process the file
      qrScanner.handleFileUpload(file);
    }
  });

  // Close modal when clicking outside
  document.getElementById("qr-modal").addEventListener("click", (e) => {
    if (e.target === document.getElementById("qr-modal")) {
      qrScanner.closeModal();
    }
  });

  // Initial timer update
  updateTimer();
});

// Theme management
function toggleTheme() {
  const body = document.body;
  const themeIcon = document.querySelector(".theme-icon");
  const themeText = document.querySelector(".theme-text");

  const currentTheme = body.getAttribute("data-theme");
  const newTheme = currentTheme === "dark" ? "light" : "dark";

  body.setAttribute("data-theme", newTheme);

  if (newTheme === "dark") {
    themeIcon.textContent = "☀️";
    themeText.textContent = "Light";
  } else {
    themeIcon.textContent = "🌙";
    themeText.textContent = "Dark";
  }

  // Save theme preference
  if (typeof chrome !== "undefined" && chrome.storage && chrome.storage.local) {
    chrome.storage.local.set({ theme: newTheme });
  } else {
    localStorage.setItem("theme", newTheme);
  }
}

function initTheme() {
  // Check if parent window has a theme preference
  if (typeof chrome !== "undefined" && chrome.storage && chrome.storage.local) {
    chrome.storage.local.get(["theme"], (result) => {
      const prefersDark = window.matchMedia(
        "(prefers-color-scheme: dark)"
      ).matches;
      const theme = result.theme || (prefersDark ? "dark" : "light");

      document.body.setAttribute("data-theme", theme);

      const themeIcon = document.querySelector(".theme-icon");
      const themeText = document.querySelector(".theme-text");

      if (themeIcon && themeText) {
        if (theme === "dark") {
          themeIcon.textContent = "☀️";
          themeText.textContent = "Light";
        } else {
          themeIcon.textContent = "🌙";
          themeText.textContent = "Dark";
        }
      }
    });
  } else {
    // Fallback to localStorage
    const prefersDark = window.matchMedia(
      "(prefers-color-scheme: dark)"
    ).matches;
    const theme =
      localStorage.getItem("theme") || (prefersDark ? "dark" : "light");

    document.body.setAttribute("data-theme", theme);

    const themeIcon = document.querySelector(".theme-icon");
    const themeText = document.querySelector(".theme-text");

    if (themeIcon && themeText) {
      if (theme === "dark") {
        themeIcon.textContent = "☀️";
        themeText.textContent = "Light";
      } else {
        themeIcon.textContent = "🌙";
        themeText.textContent = "Dark";
      }
    }
  }
}

// Listen for storage changes
if (
  typeof chrome !== "undefined" &&
  chrome.storage &&
  chrome.storage.onChanged
) {
  chrome.storage.onChanged.addListener(async (changes, namespace) => {
    if (namespace === "local" && changes.totpAccounts) {
      await totpGenerator.loadAccounts();
      await renderTOTPCodes();
    }
  });
}

// Listen for system theme changes
window
  .matchMedia("(prefers-color-scheme: dark)")
  .addEventListener("change", () => {
    if (
      typeof chrome !== "undefined" &&
      chrome.storage &&
      chrome.storage.local
    ) {
      chrome.storage.local.get(["theme"], (result) => {
        if (!result.theme) {
          initTheme();
        }
      });
    } else {
      if (!localStorage.getItem("theme")) {
        initTheme();
      }
    }
  });

// Debug function
window.debugTOTP = async function (secret = "JBSWY3DPEHPK3PXP") {
  const currentTime = Math.floor(Date.now() / 1000);
  const timeStep = Math.floor(currentTime / 30);

  console.group("TOTP Debug");
  console.log("Secret:", secret);
  console.log("Current Unix time:", currentTime);
  console.log("Time step (T):", timeStep);
  console.log("Time remaining:", 30 - (currentTime % 30));

  try {
    const code = await totpGenerator.generateTOTP(secret);
    console.log("Generated code:", code);
    console.groupEnd();
    return code;
  } catch (error) {
    console.error("Error:", error);
    console.groupEnd();
    return null;
  }
};

// Make functions available globally
window.copyToClipboard = copyToClipboard;
window.totpGenerator = totpGenerator;
window.toggleTheme = toggleTheme;
