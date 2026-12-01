@echo off
REM Arranca FOOTBALL ELITE 27 (compila si hace falta).
cd /d "%~dp0"
where node >nul 2>nul || (echo Instala Node.js 18+ desde https://nodejs.org & pause & exit /b 1)
if not exist dist\server.js (call npm install && call npm run build)
node dist\server.js
pause
