@echo off
title CarFrnd Platform Launcher
echo Starting CarFrnd API + Dashboard (5100 / 5174) and Customer Website (5175)...
start "CarFrnd API & Dashboard" cmd /k "cd /d C:\Users\PC\Desktop\carfrndwebsite-dashboard && npm start"
start "CarFrnd Customer Website" cmd /k "cd /d C:\Users\PC\Desktop\carfrndwebsite && npm run dev"
echo Launch windows opened!
echo Dashboard: http://localhost:5174
echo Customer QR Website: http://localhost:5175
