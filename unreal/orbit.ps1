param([switch]$Interior,[switch]$NoDeck)
$ErrorActionPreference = 'Stop'
Set-Location $PSScriptRoot
$env:TEMP = "$PSScriptRoot\Temp"
$env:TMP = $env:TEMP
${env:UE-LocalDataCachePath} = "$PSScriptRoot\Cache"
${env:UE-ZenDataPath} = "$PSScriptRoot\Cache\Zen"
$scriptFile = if ($Interior) { 'rooms.py' } else { 'orbit.py' }
if ($NoDeck) { $env:PRENOVI_NO_DECK='1' }
$options = @("$PSScriptRoot\Prenovi.uproject",'-unattended','-nop4','-nosound','-NoSplash','-RenderOffscreen','-NoLiveCoding','-dx12')
if ($Interior) {
    # Keep path tracing accumulation stable on slow frames. The capture job sets the final image size.
    $options += @('-benchmark','-FPS=30','-ResX=360','-ResY=360','-ini:Engine:[/Script/Engine.Engine]:bUseFixedFrameRate=True,FixedFrameRate=30.0')
}
$options += @("-ZenDataPath=$PSScriptRoot\Cache\Zen","-ExecutePythonScript=$PSScriptRoot\$scriptFile")
$editor = Start-Process -FilePath 'E:\Epic Games\UE_5.8\Engine\Binaries\Win64\UnrealEditor-Cmd.exe' -WindowStyle Hidden -ArgumentList $options -PassThru
$editor.Id
$editor.WaitForExit()
exit $editor.ExitCode
