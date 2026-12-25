@echo off
rem Double-click to install (first time) and start the traffic prototype.
cd /d "%~dp0"
set PY=
set CHECK=-c "import sys; sys.exit(sys.version_info[:2] in [(3, n) for n in range(10)])"
py -3 %CHECK% >nul 2>nul && set PY=py -3
if not defined PY python %CHECK% >nul 2>nul && set PY=python
if not defined PY (
  echo Python 3.10 or newer is needed. Get it from https://www.python.org/downloads/
  pause
  exit /b 1
)
set VENV=%LOCALAPPDATA%\traffic-venv
echo Checking the libraries. The first time, this downloads them and can take several minutes.
if not exist "%VENV%\Scripts\python.exe" %PY% -m venv "%VENV%"
"%VENV%\Scripts\python.exe" -m pip install --disable-pip-version-check -r requirements.txt || (pause & exit /b 1)
echo Starting. Your browser will open by itself. Keep this window open, and close it to stop the app.
start "" cmd /c "timeout /t 12 >nul & start http://localhost:8000"
"%VENV%\Scripts\python.exe" -m uvicorn backend.app.main:app --port 8000
pause
