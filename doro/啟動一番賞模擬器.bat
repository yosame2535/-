@echo off
cd /d "%~dp0"
echo ==================================================
echo   Ichiban Kuji 3D Simulator
echo   Close this window to stop the server.
echo ==================================================
where python >nul 2>nul
if %errorlevel%==0 (
  python server.py --port 8080 --open-browser
  goto :done
)
where py >nul 2>nul
if %errorlevel%==0 (
  py -3 server.py --port 8080 --open-browser
  goto :done
)
echo [ERROR] Python 3 not found. Please install Python 3.10+.
pause
exit /b 1
:done
if errorlevel 1 pause
