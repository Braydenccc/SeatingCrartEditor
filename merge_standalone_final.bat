@echo off
chcp 65001 >nul

echo ========================================
echo    座位表编辑器 - 自动合并脚本
echo ========================================
echo.

:: 检查必要文件
if not exist "ui.html" echo [错误] 找不到 ui.html 文件 && pause && exit /b 1
if not exist "ui.css" echo [错误] 找不到 ui.css 文件 && pause && exit /b 1
if not exist "editor.js" echo [错误] 找不到 editor.js 文件 && pause && exit /b 1

echo [信息] 开始处理文件...

:: 备份原有文件
if exist "ui-standalone.html" (
    echo [信息] 正在备份原有文件...
    for /f "tokens=2-4 delims=/ " %%a in ('date /t') do set mydate=%%c%%a%%b
    for /f "tokens=1-2 delims=: " %%a in ('time /t') do set mytime=%%a%%b
    set mytime=!mytime: =0!
    copy "ui-standalone.html" "ui-standalone-backup-!mydate!-!mytime!.html" >nul 2>&1
    if errorlevel 1 (
        echo [警告] 备份失败，继续执行
    ) else (
        echo [成功] 备份完成
    )
)

:: 创建临时PowerShell脚本
echo [信息] 正在创建合并脚本...
(
echo # 自动生成的合并脚本
echo Write-Host "[信息] 读取源文件..." -ForegroundColor Green
echo $htmlContent = Get-Content 'ui.html' -Encoding UTF8
echo $cssContent = Get-Content 'ui.css' -Encoding UTF8
echo $jsContent = Get-Content 'editor.js' -Encoding UTF8
echo $output = @(^)
echo.
echo Write-Host "[信息] 开始合并..." -ForegroundColor Green
echo foreach (^$line in ^$htmlContent^) {
echo     if (^$line -match 'href="\\./ui\\.css"'^) {
echo         Write-Host "[信息] 替换CSS链接" -ForegroundColor Yellow
echo         ^$output += '    ^<style^>'
echo         foreach (^$cssLine in ^$cssContent^) {
echo             ^$output += '        ' + ^$cssLine
echo         }
echo         ^$output += '    ^</style^>'
echo     }
echo     elseif (^$line -match 'src="\\./editor\\.js"'^) {
echo         Write-Host "[信息] 替换JS链接" -ForegroundColor Yellow
echo         ^$output += '    ^<script^>'
echo         foreach (^$jsLine in ^$jsContent^) {
echo             ^$output += '        ' + ^$jsLine
echo         }
echo         ^$output += '    ^</script^>'
echo     }
echo     else {
echo         ^$output += ^$line
echo     }
echo }
echo.
echo Write-Host "[信息] 写入文件..." -ForegroundColor Green
echo ^$output ^| Out-File 'ui-standalone.html' -Encoding UTF8
echo.
echo ^$size = (Get-Item 'ui-standalone.html'^).Length
echo Write-Host "[成功] 合并完成！文件大小: ^$([math]::Round(^$size/1KB, 1^)^) KB" -ForegroundColor Green
) > "temp_merge.ps1"

:: 执行PowerShell脚本
echo [信息] 执行合并操作...
powershell -ExecutionPolicy Bypass -File "temp_merge.ps1"

:: 检查结果
if not exist "ui-standalone.html" (
    echo [错误] 合并失败，未生成新文件
    del "temp_merge.ps1" 2>nul
    pause
    exit /b 1
)

:: 检查文件大小
for %%A in ("ui-standalone.html") do set "new_size=%%~zA"
if !new_size! LSS 20000 (
    echo [警告] 生成文件较小 (!new_size! 字节^)，请检查内容
) else (
    echo [成功] 文件大小正常 (!new_size! 字节^)
)

:: 清理临时文件
del "temp_merge.ps1" 2>nul

echo.
echo ========================================
echo           合并完成！
echo ========================================
echo.
for %%A in ("ui-standalone.html") do (
    echo 最终文件: ui-standalone.html
    echo 文件大小: %%~zA 字节 (约 !new_size:~0,-3! KB^)
)
echo.
echo 建议测试步骤:
echo 1. 在浏览器中打开 ui-standalone.html
echo 2. 测试Excel导入功能
echo 3. 测试座位分配功能
echo 4. 测试导出功能
echo 5. 检查打印模式切换
echo.

:: 询问是否测试
set /p "test_choice=是否在浏览器中打开测试？(y/n): "
if /i "!test_choice!" == "y" (
    echo [信息] 正在打开浏览器...
    powershell -Command "Start-Process 'ui-standalone.html'"
    echo [成功] 已在默认浏览器中打开
)

echo.
echo [完成] 脚本执行完毕！
echo 如有问题，可使用备份文件恢复。
pause
