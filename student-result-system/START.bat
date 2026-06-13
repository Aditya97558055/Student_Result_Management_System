@echo off
title EduTrack — Starting Servers
color 0A

echo.
echo  ================================================
echo   EduTrack — Starting Development Servers
echo  ================================================
echo.

:: Check .env exists
IF NOT EXIST "backend\.env" (
    echo  ERROR: backend\.env not found!
    echo  Please run SETUP.bat first.
    pause
    exit /b 1
)

:: Check node_modules
IF NOT EXIST "backend\node_modules" (
    echo  ERROR: Backend packages not installed!
    echo  Please run SETUP.bat first.
    pause
    exit /b 1
)

IF NOT EXIST "frontend\node_modules" (
    echo  ERROR: Frontend packages not installed!
    echo  Please run SETUP.bat first.
    pause
    exit /b 1
)

echo  Starting Backend on http://localhost:5000 ...
start "EduTrack Backend" cmd /k "cd backend && npm run dev"

:: Small delay so backend starts first
timeout /t 3 /nobreak >nul

echo  Starting Frontend on http://localhost:3000 ...
start "EduTrack Frontend" cmd /k "cd frontend && npm run dev"

:: Wait for frontend to start
timeout /t 5 /nobreak >nul

echo  Opening Chrome...
start chrome http://localhost:3000

echo.
echo  Both servers are running!
echo  Backend:  http://localhost:5000
echo  Frontend: http://localhost:3000
echo.
echo  Login Credentials:
echo  Admin:   admin@school.com     / Admin@1234
echo  Teacher: priya.sharma@school.com / Teacher@1234
echo  Student: arjun.mehta@student.com / Student@1234
echo.
echo  Close the two server windows to stop.
echo.
pause
