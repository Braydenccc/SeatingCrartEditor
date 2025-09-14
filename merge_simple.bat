@echo off
chcp 65001 >nul

echo ========================================
echo    座位表编辑器 - 自动合并脚本
echo ========================================
echo.

:: 检查文件
if not exist "ui.html" echo [错误] 找不到 ui.html && pause && exit /b 1
if not exist "ui.css" echo [错误] 找不到 ui.css && pause && exit /b 1
if not exist "editor.js" echo [错误] 找不到 editor.js && pause && exit /b 1

echo [信息] 正在合并文件...

:: 备份
if exist "ui-standalone.html" (
    echo [信息] 备份原文件...
    copy "ui-standalone.html" "ui-standalone-backup.html" >nul
)

:: 使用PowerShell合并
powershell -ExecutionPolicy Bypass -File "test_merge.ps1"

:: 检查结果
if exist "ui-standalone.html" (
    for %%A in ("ui-standalone.html") do echo [成功] 合并完成！文件大小: %%~zA 字节
) else (
    echo [错误] 合并失败
    pause
    exit /b 1
)

echo.
set /p "test=是否在浏览器中测试？(y/n): "
if /i "%test%" == "y" powershell -Command "Start-Process 'ui-standalone.html'"

echo [完成] 脚本执行完毕！
pause
