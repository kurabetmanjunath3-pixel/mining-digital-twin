@echo off
REM Commit everything in this folder and push it to GitHub.
REM The AWS server picks up the new commit within about 2 minutes.
cd /d "%~dp0"
git status --short
echo.
set /p MSG=Describe this change (commit message): 
if "%MSG%"=="" set MSG=Update project
git add -A
git commit -m "%MSG%"
git push origin main
echo.
echo Pushed. Production updates in about 2 minutes: https://minetwinenvironment.duckdns.org
pause
