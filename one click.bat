@echo off
setlocal
chcp 65001 >nul
cd /d "%~dp0"
title FRESORA

rem ------------------------------------------------------------------
rem  FRESORA launcher - double-click to open the website.
rem  * With Node.js installed: installs dependencies on the first run,
rem    starts the development server and opens the browser.
rem  * Without Node.js: opens the prebuilt site from the dist folder.
rem ------------------------------------------------------------------

where node >nul 2>nul
if errorlevel 1 goto offline

if not exist "node_modules\" (
  echo [FRESORA] First launch: installing dependencies, please wait...
  call npm install
  if errorlevel 1 goto offline
)

echo.
echo [FRESORA] Starting the site at http://localhost:5173
echo [FRESORA] Keep this window open while you use the site. Close it to stop the server.
echo.
call npm run dev -- --open
goto end

:offline
if exist "dist\index.html" (
  echo [FRESORA] Node.js is not available - opening the prebuilt site.
  start "" "%~dp0dist\index.html"
  goto end
)
echo [FRESORA] Node.js is required. Install it from https://nodejs.org and run this file again.
pause

:end
endlocal
