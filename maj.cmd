@echo off
rem Met Sablier a jour depuis le dernier zip de Claude (voir maj.ps1). Exemple : maj.cmd -Simulation
rem Tout tient sur la ligne suivante : cmd la lit en entier avant de l executer, donc remplacer ce fichier pendant la mise a jour est sans risque.
powershell -NoProfile -ExecutionPolicy Bypass -File "%~dp0maj.ps1" %* & pause & exit /b
