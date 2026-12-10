@echo off
rem Windows: double-click to start JobFit. Installs dependencies the first time.
cd /d "%~dp0"
where node >nul 2>nul || (echo Install Node.js 22 or later from https://nodejs.org, then try again. & pause & exit /b 1)
if not exist node_modules (call npm install || (pause & exit /b 1))
node server.js --open
pause
