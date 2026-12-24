@echo off
cd /d "%~dp0"
py -3 --version >nul 2>nul && (py -3 serve.py & goto end)
python --version >nul 2>nul && (python serve.py & goto end)
node --version >nul 2>nul && (start "" http://localhost:8123/ & node serve.js & goto end)
echo Install Python from python.org, then double-click this file again.
pause
:end
