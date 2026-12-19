@echo off
cd /d "%~dp0"
node scripts\test-lab\run.cjs --open
pause
