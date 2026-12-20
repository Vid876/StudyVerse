@echo off
setlocal
cd /d "%~dp0"
set "HOST=127.0.0.1"
set "PORT=3210"
node server.js --open
if errorlevel 1 pause
