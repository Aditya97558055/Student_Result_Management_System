@echo off
title EduTrack — Auto Setup
color 0A

echo.
echo  ================================================
echo   EduTrack — Student Result Management System
echo   Auto Setup Script
echo  ================================================
echo.

:: Check Node.js
echo [1/6] Checking Node.js...
node --version >nul 2>&1
IF %ERRORLEVEL% NEQ 0 (
    echo  ERROR: Node.js is NOT installed!
    echo  Please download it from: https://nodejs.org
    echo  Then run this script again.
    pause
    exit /b 1
)
FOR /F "tokens=*" %%i IN ('node --version') DO echo  Node.js %%i found
echo.

:: Install nodemon globally
echo [2/6] Installing nodemon globally...
call npm install -g nodemon --silent
IF %ERRORLEVEL% EQU 0 (
    echo  nodemon installed successfully
) ELSE (
    echo  nodemon install had issues, continuing...
)
echo.

:: Install backend dependencies
echo [3/6] Installing backend dependencies...
cd backend
call npm install
IF %ERRORLEVEL% NEQ 0 (
    echo  ERROR: Backend npm install failed!
    pause
    exit /b 1
)
echo  Backend packages installed
echo.

:: Create .env if it doesn't exist
echo [4/6] Setting up .env file...
IF NOT EXIST ".env" (
    copy .env.example .env >nul
    echo  .env file created from template
    echo.
    echo  *** IMPORTANT: Open backend\.env and fill in: ***
    echo      MONGO_URI=your_mongodb_atlas_connection_string
    echo      JWT_SECRET=any_random_32_character_string
    echo.
) ELSE (
    echo  .env already exists, skipping
)
echo.

:: Install frontend dependencies
echo [5/6] Installing frontend dependencies...
cd ../frontend
call npm install
IF %ERRORLEVEL% NEQ 0 (
    echo  ERROR: Frontend npm install failed!
    pause
    exit /b 1
)
echo  Frontend packages installed
echo.

cd ..

:: Done
echo [6/6] Setup Complete!
echo.
echo  ================================================
echo   SETUP FINISHED SUCCESSFULLY!
echo  ================================================
echo.
echo  NEXT STEPS:
echo.
echo  1. Open backend\.env and set your MONGO_URI
echo     (Get it free from: https://mongodb.com/atlas)
echo.
echo  2. Run the seeder (optional demo data):
echo     cd backend
echo     node utils/seed.js
echo.
echo  3. Start the project:
echo     Double-click  START.bat
echo.
echo  ================================================
echo.
pause
