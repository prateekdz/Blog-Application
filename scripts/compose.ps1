[CmdletBinding()]
param(
    [Parameter(Position = 0)]
    [ValidateSet('up', 'ps', 'logs', 'down', 'stop', 'restart', 'pull', 'build', 'start')]
    [string]$Action = 'up',

    [switch]$NoBuild
)

$ErrorActionPreference = 'Stop'
$repositoryRoot = Split-Path -Parent $PSScriptRoot
$secretDirectory = Join-Path $env:LOCALAPPDATA 'BlogReact'
$environmentFile = Join-Path $secretDirectory 'dev.env'

function New-RandomSecret {
    $random = [System.Security.Cryptography.RandomNumberGenerator]::Create()
    $bytes = New-Object byte[] 48
    try {
        $random.GetBytes($bytes)
        return [Convert]::ToBase64String($bytes).TrimEnd('=').Replace('+', '-').Replace('/', '_')
    }
    finally {
        $random.Dispose()
    }
}

if (-not (Test-Path $secretDirectory)) {
    New-Item -ItemType Directory -Path $secretDirectory | Out-Null
}
if (-not (Test-Path $environmentFile)) {
    @(
        "MYSQL_PASSWORD=$(New-RandomSecret)"
        "MYSQL_ROOT_PASSWORD=$(New-RandomSecret)"
        "JWT_SECRET=$(New-RandomSecret)"
    ) | Set-Content -Path $environmentFile -Encoding ascii
}
$composeArgs = @($Action)
if ($Action -eq 'up') {
    if (-not $NoBuild) {
        $composeArgs += '--build'
    }
    $composeArgs += '--detach'
}

Push-Location $repositoryRoot
try {
    & docker compose --project-directory $repositoryRoot --env-file $environmentFile @composeArgs
    exit $LASTEXITCODE
}
finally {
    Pop-Location
}
