@echo off
setlocal
cd /d "%~dp0"

where node >nul 2>nul
if errorlevel 1 (
  echo [ERROR] Node.js not found in PATH. Please install Node.js first.
  pause
  exit /b 1
)

echo [1/2] Deploying api function...
call "node_modules\.bin\tcb.cmd" fn deploy api --force --install-dependency false
if errorlevel 1 (
  echo Deploy failed.
  pause
  exit /b 1
)

echo [2/2] Ensuring HTTP access service (route / -^> api)...
echo NOTE: Do NOT create a /api prefix route - it breaks all /api/* endpoints.
call "node_modules\.bin\tcb.cmd" service create -p / -f api
if errorlevel 1 (
  echo Route / may already exist. That is OK if it points to api.
)

echo Done.
pause
