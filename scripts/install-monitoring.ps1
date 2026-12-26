[CmdletBinding()]
param(
    [string]$Namespace = 'monitoring'
)

$ErrorActionPreference = 'Stop'
$repositoryRoot = Split-Path -Parent $PSScriptRoot
$secretDirectory = Join-Path $env:LOCALAPPDATA 'BlogReact'
$environmentFile = Join-Path $secretDirectory 'eks.env'
$temporaryPasswordFile = Join-Path $env:TEMP ('blogapp-grafana-' + [guid]::NewGuid().ToString('N') + '.txt')

function Invoke-CheckedNative {
    param(
        [Parameter(Mandatory = $true)]
        [string]$Command,
        [Parameter(Mandatory = $true)]
        [string[]]$Arguments
    )

    & $Command @Arguments
    if ($LASTEXITCODE -ne 0) {
        throw "$Command failed with exit code $LASTEXITCODE."
    }
}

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

if (-not (Test-Path $environmentFile)) {
    throw "Run scripts/deploy-eks.ps1 first to create the local EKS secret file."
}
if ((kubectl config current-context) -ne 'project04-blogapp-eks') {
    throw 'Refusing to install monitoring into an unexpected Kubernetes context.'
}

$secretValues = ConvertFrom-StringData (Get-Content $environmentFile -Raw)
if (-not $secretValues.ContainsKey('GRAFANA_ADMIN_PASSWORD')) {
    $grafanaPassword = New-RandomSecret
    Add-Content -Path $environmentFile -Value "GRAFANA_ADMIN_PASSWORD=$grafanaPassword" -Encoding ascii
    $secretValues = ConvertFrom-StringData (Get-Content $environmentFile -Raw)
}
$secretValues['GRAFANA_ADMIN_PASSWORD'] | Set-Content -Path $temporaryPasswordFile -Encoding ascii -NoNewline

try {
    kubectl create namespace $Namespace --dry-run=client --output yaml | kubectl apply -f -
    if ($LASTEXITCODE -ne 0) {
        throw 'Failed to create the monitoring namespace.'
    }

    kubectl create secret generic grafana-admin `
        --namespace $Namespace `
        --from-literal=admin-user=admin `
        "--from-file=admin-password=$temporaryPasswordFile" `
        --dry-run=client `
        --output yaml |
        kubectl apply -f -
    if ($LASTEXITCODE -ne 0) {
        throw 'Failed to create the Grafana admin Secret.'
    }

    Invoke-CheckedNative helm @(
        'repo', 'add', 'prometheus-community', 'https://prometheus-community.github.io/helm-charts', '--force-update'
    )
    Invoke-CheckedNative helm @('repo', 'update', 'prometheus-community')
    Invoke-CheckedNative helm @(
        'upgrade', '--install', 'project04-monitoring',
        'prometheus-community/kube-prometheus-stack',
        '--version', '96.9.5',
        '--namespace', $Namespace,
        '--create-namespace',
        '--set', 'alertmanager.enabled=false',
        '--set', 'kubeStateMetrics.enabled=false',
        '--set', 'nodeExporter.enabled=false',
        '--set', 'grafana.admin.existingSecret=grafana-admin',
        '--set', 'grafana.admin.userKey=admin-user',
        '--set', 'grafana.admin.passwordKey=admin-password',
        '--set', 'grafana.persistence.enabled=false',
        '--set-json', 'prometheus.prometheusSpec.storageSpec={}',
        '--set', 'prometheus.prometheusSpec.retention=24h',
        '--set', 'prometheus.prometheusSpec.serviceMonitorSelectorNilUsesHelmValues=false',
        '--set', 'prometheus.prometheusSpec.resources.requests.cpu=100m',
        '--set', 'prometheus.prometheusSpec.resources.requests.memory=128Mi',
        '--set', 'prometheus.prometheusSpec.resources.limits.cpu=500m',
        '--set', 'prometheus.prometheusSpec.resources.limits.memory=1Gi',
        '--set', 'grafana.resources.requests.cpu=50m',
        '--set', 'grafana.resources.requests.memory=128Mi',
        '--set', 'grafana.resources.limits.cpu=250m',
        '--set', 'grafana.resources.limits.memory=256Mi',
        '--wait',
        '--timeout', '15m'
    )

    Invoke-CheckedNative kubectl @(
        'rollout', 'status', 'deployment/project04-monitoring-kube-operator',
        '-n', $Namespace, '--timeout=10m'
    )
    Invoke-CheckedNative kubectl @(
        'rollout', 'status', 'deployment/project04-monitoring-grafana',
        '-n', $Namespace, '--timeout=10m'
    )
    Invoke-CheckedNative kubectl @(
        'rollout', 'status', 'statefulset/prometheus-project04-monitoring-kube-prometheus',
        '-n', $Namespace, '--timeout=10m'
    )
    Invoke-CheckedNative kubectl @('apply', '-f', (Join-Path $repositoryRoot 'kubernetes\monitoring.yaml'))
    Invoke-CheckedNative kubectl @('get', 'pods,services,servicemonitors', '-n', $Namespace)
}
finally {
    Remove-Item -LiteralPath $temporaryPasswordFile -ErrorAction SilentlyContinue
}
