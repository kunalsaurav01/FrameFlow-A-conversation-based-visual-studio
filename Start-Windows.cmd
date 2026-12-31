@echo off
cd /d "%~dp0"
node -e "if(Number(process.versions.node.split('.')[0]) < 22) process.exit(1)"
if errorlevel 1 (
  echo Install Node.js 24 LTS from https://nodejs.org/ and try again.
  pause
  exit /b 1
)
echo Leave this window open. Open the address printed below in your browser.
node --env-file-if-exists=.env server.js
pause
