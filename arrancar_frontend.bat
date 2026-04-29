@echo off
echo ============================================
echo  ONG System - Frontend (React)
echo ============================================
cd /d "%~dp0frontend"

echo Instalando dependencias (primeira vez pode demorar)...
npm install

echo.
echo Iniciando servidor Frontend em http://localhost:3000
echo.
npm start
pause
