@echo off
echo Cleaning npm cache and reinstalling dependencies...

REM Navigate to project directory
cd /d "c:\Users\Kushal\Desktop\HIMS2\NetBro-HIMS"

REM Clean npm cache
npm cache clean --force

REM Remove existing node_modules and lock file
if exist node_modules rmdir /s /q node_modules
if exist package-lock.json del package-lock.json

REM Install dependencies with verbose logging
npm install --verbose

echo Installation complete!
pause