@echo off
setlocal
cd /d "%~dp0"
if not exist ".venv\Scripts\python.exe" goto missing
if not exist "frontend\node_modules" goto missing
set "APP_ENV=development"
set "EMBEDDING_RUNTIME=onnx"
set "OMP_NUM_THREADS=1"
set "OPENBLAS_NUM_THREADS=1"
set "MKL_NUM_THREADS=1"
set "TOKENIZERS_PARALLELISM=false"
set "VITE_API_URL=http://127.0.0.1:8000"
set "VITE_DEMO_PROTECTED=false"
start "AI Interviewer Backend" cmd /k .venv\Scripts\python.exe -m uvicorn backend.main:app --host 127.0.0.1 --port 8000 --workers 1
start "AI Interviewer Frontend" /d "%~dp0frontend" cmd /k npm run dev -- --host 127.0.0.1 --port 5173 --strictPort
echo Wait until both terminals show that the servers are ready.
echo Then open http://127.0.0.1:5173
pause
exit /b 0
:missing
echo Missing local dependencies. Place this file in the project root and verify installation.
pause
exit /b 1
