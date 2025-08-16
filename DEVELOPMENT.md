# Development Guide

## Chrome Extension Development

### Project Structure

This project combines a Next.js web application with a Chrome extension. The extension files are in the root directory:

- `manifest.json` - Extension configuration
- `popup.html` - Popup UI
- `popup.js` - Popup functionality and TOTP generation
- `background.js` - Background service worker
- `content.js` - Content script for webpage interaction
- `icons/` - Extension icons

### Building the Extension

```bash
# Build extension files to dist/ folder
npm run build:extension

# Or use the build script directly
bash build-extension.sh
# Windows: build-extension.bat
```

### Testing

1. **Local Testing**: Open `test-popup.html` in your browser to preview the UI
2. **Extension Testing**: Load the `dist` folder as an unpacked extension in Chrome

### Development Workflow

1. Make changes to extension files
2. Run `npm run build:extension`
3. Reload the extension in Chrome (`chrome://extensions/`)
4. Test functionality

### TOTP Implementation Details

The extension implements RFC 6238 TOTP standard:

- **Algorithm**: HMAC-SHA1
- **Time Step**: 30 seconds
- **Code Length**: 6 digits
- **Secret Format**: Base32

### Key Features

1. **TOTP Generation**: Uses Web Crypto API for secure HMAC generation
2. **Local Storage**: Accounts stored using Chrome storage API
3. **Auto-detection**: Content script detects 2FA setup pages
4. **Real-time Updates**: Codes refresh every second with countdown timer

### Security Considerations

- Secrets never leave the browser
- Uses Chrome's secure storage API
- No network requests for code generation
- Content script has minimal permissions

### Browser APIs Used

- `chrome.storage.local` - Storing account data
- `chrome.runtime` - Message passing
- `chrome.alarms` - Periodic updates
- Web Crypto API - HMAC generation

### Common Issues

1. **Manifest V3**: Ensure service worker instead of background page
2. **CORS**: Extension has no CORS restrictions
3. **CSP**: Content Security Policy may affect injected scripts
4. **Permissions**: Only request necessary permissions

### Testing with Real Accounts

For testing, you can use these test secrets:

1. **Google Test Account**:

   - Secret: `JBSWY3DPEHPK3PXP`
   - Expected code changes every 30 seconds

2. **Manual Verification**:
   - Use Google Authenticator with the same secret
   - Codes should match exactly

### Debugging

1. **Extension Console**: Right-click extension icon → Inspect popup
2. **Background Script**: Go to `chrome://extensions/` → Extension details → Service worker
3. **Content Script**: Use browser DevTools on any webpage

### Publishing to Chrome Web Store

1. Create a ZIP file: `npm run zip`
2. Go to Chrome Web Store Developer Dashboard
3. Upload the ZIP file
4. Fill out store listing details
5. Submit for review

### Code Quality

The extension follows these practices:

- ESLint configuration for code quality
- Modern JavaScript (ES2020+)
- Async/await for better readability
- Error handling for all operations
- Clean separation of concerns

### Performance

- Minimal background processing
- Efficient DOM manipulation
- Lazy loading of features
- Optimized icon sizes
