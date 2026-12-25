@echo off
cd /d "%~dp0"
start "" /b powershell -NoProfile -Command "Start-Sleep -Seconds 2; Start-Process 'http://localhost:8000'"
python server.py
pause
