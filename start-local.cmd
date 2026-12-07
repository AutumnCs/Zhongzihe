@echo off
setlocal
cd /d "%~dp0"
if not defined PORT set "PORT=4173"
node local-server.js
pause
