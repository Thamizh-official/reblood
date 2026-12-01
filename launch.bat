@echo off
title ReBlood - Smart Blood and Organ Emergency Finder
color 0C
cd /d "%~dp0"

echo ==========================================================
echo       REBLOOD: SMART EMERGENCY FINDER PLATFORM
echo ==========================================================
echo.

set "NODE_EXE="

:: 1. Check embedded node.exe
if exist "%~dp0node.exe" (
    set "NODE_EXE=%~dp0node.exe"
    echo [OK] Using Embedded Node.js...
    goto :START_SERVER
)

:: 2. Check parent PortableTools
if exist "%~dp0..\PortableTools\node.exe" (
    set "NODE_EXE=%~dp0..\PortableTools\node.exe"
    echo [OK] Using PortableTools Node.js...
    goto :START_SERVER
)

:: 3. Check system node
where node >nul 2>nul
if %errorlevel% equ 0 (
    set "NODE_EXE=node"
    echo [OK] Using System Node.js...
    goto :START_SERVER
)

echo [ERROR] Node.js not found!
echo Please make sure 'node.exe' is inside this folder.
echo.
pause
exit /b 1

:START_SERVER
echo [OK] Starting ReBlood Server on Port 5050...
echo [OK] Opening Web Browser at http://localhost:5050 ...
echo.
echo ==========================================================
echo  NOTE: DO NOT CLOSE THIS WINDOW WHILE USING THE APP!
echo ==========================================================
echo.

"%NODE_EXE%" server.js

if %errorlevel% neq 0 (
    echo.
    echo [ERROR] Server stopped with error code %errorlevel%.
    pause
)
