@echo off
echo Building TOTP Chrome Extension...

:: Create dist directory
if not exist "dist" mkdir dist
if not exist "dist\icons" mkdir dist\icons

:: Copy extension files
copy manifest.json dist\
copy popup.html dist\
copy popup.js dist\
copy background.js dist\
copy content.js dist\

:: Copy icons
xcopy icons dist\icons\ /Y /Q 2>nul

:: Create placeholder PNG icons if they don't exist
if not exist "dist\icons\icon16.png" (
    echo Creating placeholder icons...
    echo 16x16 icon placeholder > dist\icons\icon16.png
    echo 32x32 icon placeholder > dist\icons\icon32.png
    echo 48x48 icon placeholder > dist\icons\icon48.png
    echo 128x128 icon placeholder > dist\icons\icon128.png
)

echo.
echo Extension built successfully in dist\ folder
echo.
echo To install:
echo 1. Open Chrome and go to chrome://extensions/
echo 2. Enable 'Developer mode'
echo 3. Click 'Load unpacked' and select the dist\ folder
echo.
pause
