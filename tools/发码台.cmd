@echo off
chcp 65001 >nul
title Ledgerbook 发码台
cd /d "%~dp0"
node "%~dp0license-gui.mjs"
if errorlevel 1 (
	echo.
	echo 启动失败。看上面的报错；常见原因：没装 Node、私钥不在 ~\.ledgerbook\private.key。
	pause
)
