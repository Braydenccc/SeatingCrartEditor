# Test merge script
Write-Host "Starting merge process..." -ForegroundColor Green

# Read source files
$htmlContent = Get-Content 'ui.html' -Encoding UTF8
$cssContent = Get-Content 'ui.css' -Encoding UTF8
$jsContent = Get-Content 'editor.js' -Encoding UTF8

$output = @()

foreach ($line in $htmlContent) {
    if ($line -match 'href="\.\/ui\.css"') {
        Write-Host "Replacing CSS link..." -ForegroundColor Yellow
        $output += '    <style>'
        foreach ($cssLine in $cssContent) {
            $output += '        ' + $cssLine
        }
        $output += '    </style>'
    }
    elseif ($line -match 'src="\.\/editor\.js"') {
        Write-Host "Replacing JS link..." -ForegroundColor Yellow
        $output += '    <script>'
        foreach ($jsLine in $jsContent) {
            $output += '        ' + $jsLine
        }
        $output += '    </script>'
    }
    else {
        $output += $line
    }
}

# Write output
$output | Out-File 'ui-standalone.html' -Encoding UTF8

$fileSize = (Get-Item 'ui-standalone.html').Length
Write-Host "Merge completed! File size: $([math]::Round($fileSize/1KB, 1)) KB" -ForegroundColor Green
