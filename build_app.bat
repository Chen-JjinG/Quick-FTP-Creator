@echo off
echo ======================================================
echo   QuickFTP - Build Application (Admin Required)
echo ======================================================
echo.

:: Check for Administrator privileges
net session >nul 2>&1
if %errorLevel% == 0 (
    echo [OK] Running with Administrator privileges.
) else (
    echo [ERROR] This script must be run as Administrator.
    echo Please right-click this file and select "Run as administrator".
    pause
    exit /b 1
)

:: Set working directory to script location
cd /d "%~dp0"

echo [1/3] Installing dependencies (if needed)...
call npm install

echo [2/3] Compiling and building frontend...
call npm run build

if %errorLevel% == 0 (
    echo.
    echo ======================================================
    echo   [SUCCESS] Build completed!
    echo   Check the "release" folder for your EXE files.
    echo ======================================================
) else (
    echo.
    echo [FAILED] Build failed. Please check the errors above.
)

pause