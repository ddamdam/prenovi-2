param([switch]$Interior,[switch]$NoDeck)
$ErrorActionPreference = 'Stop'
Set-Location $PSScriptRoot
$env:TEMP = "$PSScriptRoot\Temp"
$env:TMP = $env:TEMP
${env:UE-LocalDataCachePath} = "$PSScriptRoot\Cache"
${env:UE-ZenDataPath} = "$PSScriptRoot\Cache\Zen"
$scriptFile = if ($Interior) { 'rooms.py' } else { 'orbit.py' }
if ($NoDeck) { $env:PRENOVI_NO_DECK='1' }
$editor = Start-Process -FilePath 'E:\Epic Games\UE_5.8\Engine\Binaries\Win64\UnrealEditor-Cmd.exe' -WindowStyle Hidden -ArgumentList @("$PSScriptRoot\Prenovi.uproject",'-unattended','-nop4','-nosound','-NoSplash','-RenderOffscreen','-NoLiveCoding','-dx12',"-ZenDataPath=$PSScriptRoot\Cache\Zen","-ExecutePythonScript=$PSScriptRoot\$scriptFile") -PassThru
$editor.Id
$editor.WaitForExit()
exit $editor.ExitCode
