@echo off
rem Tao tai khoan quan tri cho web SKV chay tren may. Mat khau go an, khong luu ra tep.
powershell -NoProfile -ExecutionPolicy Bypass -File "%~dp0docker\local\tao-quan-tri.ps1"
pause
