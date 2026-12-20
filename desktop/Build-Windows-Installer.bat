@echo off
title Build JARVIS AI Windows Installer (.exe)
cd /d "%~dp0"

where node >nul 2>nul
if %errorlevel% neq 0 (
  echo Node.js is required to build the Windows installer.
  echo Download Node.js 22 LTS from: https://nodejs.org/
  pause
  exit /b 1
)

echo [1/2] Installing Electron desktop dependencies...
call npm install
if %errorlevel% neq 0 (
  echo Failed to install dependencies.
  pause
  exit /b 1
)

echo [2/2] Building JARVIS AI Windows NSIS installer (.exe)...
call npm run build:win:x64
if %errorlevel% neq 0 (
  echo Installer build failed.
  pause
  exit /b 1
)

echo.
echo Done! Your installer is inside the "dist" folder.
if exist "dist" start "" "dist"
pause
