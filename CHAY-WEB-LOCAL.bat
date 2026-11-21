@echo off
rem Bat web SKV tren may nhu website that: http://localhost:8090 (quan tri /admin). Can Docker Desktop dang chay.
rem Them tham so naplai de nap lai du lieu tu ban phat hanh moi nhat:  CHAY-WEB-LOCAL.bat naplai
set THAM=
if /i "%~1"=="naplai" set THAM=-NapLai
powershell -NoProfile -ExecutionPolicy Bypass -File "%~dp0docker\local\chay.ps1" %THAM%
if not errorlevel 1 start "" http://localhost:8090
pause
