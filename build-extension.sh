#!/bin/bash

# Build script for Chrome extension

echo "Building TOTP Chrome Extension..."

# Create dist directory
mkdir -p dist
mkdir -p dist/icons

# Copy extension files
echo "Copying extension files..."
cp manifest.json dist/
cp popup.html dist/
cp popup.js dist/
cp background.js dist/
cp content.js dist/

# Copy additional HTML files if they exist
cp popup-standalone.html dist/ 2>/dev/null || echo "popup-standalone.html not found, skipping"
cp test-popup.html dist/ 2>/dev/null || echo "test-popup.html not found, skipping"

# Copy external libraries
echo "Copying external libraries..."
cp jsqr.js dist/ 2>/dev/null || echo "jsqr.js not found, extension will use CDN version"

# Copy icons (you'll need to convert SVG to PNG manually or use a tool)
cp icons/* dist/icons/ 2>/dev/null || echo "No icon files found, creating placeholder"

# Create placeholder PNG icons if they don't exist
if [ ! -f "dist/icons/icon16.png" ]; then
    echo "Creating placeholder icons..."
    # Note: In a real setup, you'd use ImageMagick or similar to convert SVG to PNG
    # For now, we'll create simple text files as placeholders
    echo "16x16 icon placeholder" > dist/icons/icon16.png
    echo "32x32 icon placeholder" > dist/icons/icon32.png
    echo "48x48 icon placeholder" > dist/icons/icon48.png
    echo "128x128 icon placeholder" > dist/icons/icon128.png
fi

echo "Extension built successfully in dist/ folder"
echo ""
echo "Verifying copied files:"
echo "- manifest.json: $([ -f dist/manifest.json ] && echo "✓" || echo "✗")"
echo "- popup.html: $([ -f dist/popup.html ] && echo "✓" || echo "✗")"
echo "- popup.js: $([ -f dist/popup.js ] && echo "✓" || echo "✗")"
echo "- background.js: $([ -f dist/background.js ] && echo "✓" || echo "✗")"
echo "- content.js: $([ -f dist/content.js ] && echo "✓" || echo "✗")"
echo ""
echo "To install:"
echo "1. Open Chrome and go to chrome://extensions/"
echo "2. Enable 'Developer mode'"
echo "3. Click 'Load unpacked' and select the dist/ folder"
