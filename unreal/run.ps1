$ErrorActionPreference = 'Stop'
Set-Location $PSScriptRoot
New-Item -ItemType Directory -Force -Path Content,Temp,Cache | Out-Null
New-Item -ItemType Directory -Force -Path ..\audyt | Out-Null
node .\export.cjs
if ($LASTEXITCODE -ne 0) { exit $LASTEXITCODE }
$env:TEMP = "$PSScriptRoot\Temp"
$env:TMP = $env:TEMP
${env:UE-LocalDataCachePath} = "$PSScriptRoot\Cache"
${env:UE-ZenDataPath} = "$PSScriptRoot\Cache\Zen"
$editor = Start-Process -FilePath 'E:\Epic Games\UE_5.8\Engine\Binaries\Win64\UnrealEditor-Cmd.exe' -WindowStyle Hidden -ArgumentList @("$PSScriptRoot\Prenovi.uproject",'-unattended','-nop4','-nosound','-NoSplash','-RenderOffscreen','-NoLiveCoding','-dx12',"-ZenDataPath=$PSScriptRoot\Cache\Zen","-ExecutePythonScript=$PSScriptRoot\bootstrap.py") -PassThru
$editor.Id
$editor.WaitForExit()
exit $editor.ExitCode
