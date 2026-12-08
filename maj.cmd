@echo off
rem Met Sablier a jour depuis le dernier zip de Claude (voir maj.ps1). Exemple : maj.cmd -Simulation
powershell -NoProfile -ExecutionPolicy Bypass -File "%~dp0maj.ps1" %*
pause
