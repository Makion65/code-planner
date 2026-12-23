@echo off
if not "%minimized%"=="" goto :minimized
set minimized=true
start /min cmd /c "%~dpnx0"
goto :EOF
:minimized

npm start
