@echo off
title Mining Digital Twin - Backend

cd /d "D:\AGSRT Project\mining-digital-twin\backend"

echo.
echo Setting Rasterio PROJ environment...

for /f "delims=" %%i in ('python -c "import rasterio, os; print(os.path.join(os.path.dirname(rasterio.__file__), 'proj_data'))"') do set "PROJ_DATA=%%i"

set "PROJ_LIB=%PROJ_DATA%"

echo PROJ_DATA=%PROJ_DATA%
echo.
echo Starting FastAPI backend...
echo.

python -m uvicorn main:app --reload --host 127.0.0.1 --port 8001

pause