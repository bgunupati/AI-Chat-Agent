@echo off
echo =====================================
echo   AI Agent App - Quick Start
echo =====================================
echo.

echo [1/4] Installing backend dependencies...
cd backend
call npm install
if %errorlevel% neq 0 (echo ERROR: Backend npm install failed && pause && exit /b 1)
cd ..

echo [2/4] Installing frontend dependencies...
cd frontend
call npm install
if %errorlevel% neq 0 (echo ERROR: Frontend npm install failed && pause && exit /b 1)
cd ..

echo [3/4] Starting backend server...
start "AI Agent Backend" cmd /k "cd backend && npm run dev"

echo [4/4] Starting frontend...
timeout /t 3 /nobreak >nul
start "AI Agent Frontend" cmd /k "cd frontend && npm start"

echo.
echo =====================================
echo   Application starting...
echo   Backend:  http://localhost:3001
echo   Frontend: http://localhost:3000
echo   Health:   http://localhost:3001/api/health/model
echo =====================================
echo.
echo Make sure the Docker Desktop model is running:
echo   docker model run llama3.2:3B-Q4_0
echo.
pause
