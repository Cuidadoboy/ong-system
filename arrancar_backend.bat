@echo off
echo ============================================
echo  ONG System - Backend (FastAPI)
echo ============================================
cd /d "%~dp0backend"

echo Verificando ambiente virtual...
if not exist "venv" (
    echo Criando ambiente virtual...
    python -m venv venv
)

echo Activando ambiente virtual...
call venv\Scripts\activate.bat

echo Instalando dependencias...
pip install -r requirements.txt

echo.
echo Iniciando servidor Backend em http://localhost:8000
echo Documentacao API: http://localhost:8000/docs
echo.
uvicorn main:app --reload --host 0.0.0.0 --port 8001
pause
