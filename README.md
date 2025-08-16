# SecureCode – OTP Manager

A beautiful and secure Chrome extension for generating Time-based One-Time Passwords (TOTP) for two-factor authentication.

## Features

- 🔐 Generate TOTP codes for multiple accounts
- ⏰ Real-time countdown timer
- 📋 Click to copy codes to clipboard
- 🔍 Auto-detect TOTP setup on websites
- 💾 Secure local storage of account data
- 🎨 Clean, modern UI

## Installation

### For Development

1. Clone this repository
2. Run `npm install` to install dependencies
3. Run `npm run build:extension` to build the extension files
4. Open Chrome and go to `chrome://extensions/`
5. Enable "Developer mode" in the top right
6. Click "Load unpacked" and select the `dist` folder

### For Production

1. Download the latest release
2. Open Chrome and go to `chrome://extensions/`
3. Enable "Developer mode" in the top right
4. Click "Load unpacked" and select the extension folder

## Usage

### Adding Accounts

1. Click the extension icon in your browser toolbar
2. Click "Add Account"
3. Enter the account name (e.g., "Google", "GitHub")
4. Enter the secret key (base32 format) from your 2FA setup

### Getting TOTP Codes

1. Click the extension icon to open the popup
2. Your TOTP codes will be displayed with a countdown timer
3. Click any code to copy it to your clipboard

### Auto-Detection

The extension can automatically detect when you're setting up 2FA on websites and offer to add the account for you.

## Project Structure

```
├── manifest.json       # Chrome extension manifest
├── popup.html          # Extension popup UI
├── popup.js            # Popup logic and TOTP generation
├── background.js       # Background service worker
├── content.js          # Content script for page detection
├── icons/              # Extension icons
├── src/                # Next.js application (optional)
└── dist/               # Built extension files
```

## Development

This project combines a Next.js web application with a Chrome extension. You can develop both simultaneously:

### Chrome Extension Development

```bash
# Build extension files
npm run build:extension

# Create zip for Chrome Web Store
npm run zip
```

### Next.js Development

```bash
# Start development server
npm run dev

# Build for production
npm run build
```

## TOTP Implementation

The extension implements TOTP according to RFC 6238 using:

- HMAC-SHA1 algorithm
- 30-second time step
- 6-digit codes
- Base32 secret decoding

## Security

- Secrets are stored locally using Chrome's storage API
- No data is transmitted to external servers
- Uses Web Crypto API for secure HMAC generation

## Browser Compatibility

- Chrome (Manifest V3)
- Other Chromium-based browsers (Edge, Brave, etc.)

## Contributing

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Test the extension thoroughly
5. Submit a pull request

## License

MIT License - see LICENSE file for details
