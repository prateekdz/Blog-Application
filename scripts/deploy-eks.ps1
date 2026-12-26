[CmdletBinding()]
param(
    [Parameter(Mandatory = $true)]
    [ValidatePattern('^[A-Za-z0-9_][A-Za-z0-9_.-]{0,127}$')]
    [string]$ImageTag,

    [string]$AwsProfile = 'project04',
    [string]$AwsRegion = 'ap-south-1'
)

$ErrorActionPreference = 'Stop'
$repositoryRoot = Split-Path -Parent $PSScriptRoot
$secretDirectory = Join-Path $env:LOCALAPPDATA 'BlogReact'
$secretPath = Join-Path $secretDirectory 'eks.env'
$kustomizationPath = Join-Path $repositoryRoot 'kubernetes'
$sqlPath = Join-Path $repositoryRoot 'database\init.sql'
$mysqlCaPath = Join-Path $env:TEMP ('blogapp-mysql-ca-' + [guid]::NewGuid().ToString('N') + '.pem')
$mysqlServerCertPath = Join-Path $env:TEMP ('blogapp-mysql-server-' + [guid]::NewGuid().ToString('N') + '.pem')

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

Push-Location $repositoryRoot
try {
    if (-not (Test-Path $secretDirectory)) {
        New-Item -ItemType Directory -Path $secretDirectory | Out-Null
    }
    if (-not (Test-Path $secretPath)) {
        @(
            "DB_PASSWORD=$(New-RandomSecret)"
            "MYSQL_ROOT_PASSWORD=$(New-RandomSecret)"
            "JWT_SECRET=$(New-RandomSecret)"
        ) | Set-Content -Path $secretPath -Encoding ascii
    }

    $secretKeys = Get-Content $secretPath |
        Where-Object { $_ -match '^[A-Z_]+=.' } |
        ForEach-Object { ($_ -split '=', 2)[0] }
    foreach ($key in @('DB_PASSWORD', 'MYSQL_ROOT_PASSWORD', 'JWT_SECRET')) {
        if ($key -notin $secretKeys) {
            throw "The secrets file must define $key."
        }
    }

    $account = aws sts get-caller-identity --profile $AwsProfile --query Account --output text
    if ($LASTEXITCODE -ne 0) {
        throw 'Unable to verify AWS credentials.'
    }
    if ($account -ne '088040913586') {
        throw "Refusing to deploy to unexpected AWS account $account."
    }

    foreach ($repository in @('blogapp-backend', 'blogapp-frontend')) {
        $imageDigest = aws ecr describe-images `
            --repository-name $repository `
            --image-ids "imageTag=$ImageTag" `
            --region $AwsRegion `
            --profile $AwsProfile `
            --query 'imageDetails[0].imageDigest' `
            --output text
        if ($LASTEXITCODE -ne 0 -or -not $imageDigest -or $imageDigest -eq 'None') {
            throw "The requested image tag $ImageTag is missing from $repository."
        }
    }

    Invoke-CheckedNative aws @(
        'eks', 'update-kubeconfig',
        '--name', 'blogapp-eks',
        '--region', $AwsRegion,
        '--profile', $AwsProfile,
        '--alias', 'project04-blogapp-eks'
    )
    $context = kubectl config current-context
    if ($LASTEXITCODE -ne 0 -or $context -ne 'project04-blogapp-eks') {
        throw 'Refusing to apply manifests to an unexpected Kubernetes context.'
    }

    Invoke-CheckedNative kubectl @('apply', '-f', (Join-Path $kustomizationPath 'namespace.yaml'))

    kubectl create secret generic blogapp-secrets `
        --namespace blogapp `
        "--from-env-file=$secretPath" `
        --dry-run=client `
        --output yaml |
        kubectl apply -f -
    if ($LASTEXITCODE -ne 0) {
        throw 'Failed to apply the Kubernetes Secret.'
    }

    kubectl create configmap mysql-init-script `
        --namespace blogapp `
        "--from-file=init.sql=$sqlPath" `
        --dry-run=client `
        --output yaml |
        kubectl apply -f -
    if ($LASTEXITCODE -ne 0) {
        throw 'Failed to apply the MySQL initialization ConfigMap.'
    }

    $registry = "$account.dkr.ecr.$AwsRegion.amazonaws.com"
    $backendImage = "$registry/blogapp-backend`:$ImageTag"
    $frontendImage = "$registry/blogapp-frontend`:$ImageTag"
    $rendered = kubectl kustomize $kustomizationPath
    if ($LASTEXITCODE -ne 0) {
        throw 'Kustomize failed to render the Kubernetes manifests.'
    }
    $rendered = $rendered -join [Environment]::NewLine
    $rendered = $rendered.Replace('<ECR_REGISTRY>/blogapp-backend:IMAGE_TAG', $backendImage)
    $rendered = $rendered.Replace('<ECR_REGISTRY>/blogapp-frontend:IMAGE_TAG', $frontendImage)
    $rendered | kubectl apply -f -
    if ($LASTEXITCODE -ne 0) {
        throw 'Failed to apply the Kubernetes workloads.'
    }

    Invoke-CheckedNative kubectl @('rollout', 'status', 'statefulset/mysql', '-n', 'blogapp', '--timeout=10m')
    $mysqlCa = kubectl exec mysql-0 -n blogapp -- cat /var/lib/mysql/ca.pem
    if ($LASTEXITCODE -ne 0 -or -not $mysqlCa) {
        throw 'Unable to read the MySQL CA certificate from the initialized database.'
    }
    $mysqlServerCert = kubectl exec mysql-0 -n blogapp -- cat /var/lib/mysql/server-cert.pem
    if ($LASTEXITCODE -ne 0 -or -not $mysqlServerCert) {
        throw 'Unable to read the MySQL server certificate from the initialized database.'
    }
    $mysqlCa | Set-Content -Path $mysqlCaPath -Encoding ascii
    $mysqlServerCert | Set-Content -Path $mysqlServerCertPath -Encoding ascii
    kubectl create configmap mysql-ca `
        --namespace blogapp `
        "--from-file=ca.pem=$mysqlCaPath" `
        "--from-file=server-cert.pem=$mysqlServerCertPath" `
        --dry-run=client `
        --output yaml |
        kubectl apply -f -
    if ($LASTEXITCODE -ne 0) {
        throw 'Failed to apply the MySQL TLS trust ConfigMap.'
    }

    Invoke-CheckedNative kubectl @('rollout', 'status', 'deployment/backend', '-n', 'blogapp', '--timeout=10m')
    Invoke-CheckedNative kubectl @('rollout', 'status', 'deployment/frontend', '-n', 'blogapp', '--timeout=10m')
    Invoke-CheckedNative kubectl @('get', 'pods,services,pvc,hpa', '-n', 'blogapp')
}
finally {
    Remove-Item -LiteralPath $mysqlCaPath, $mysqlServerCertPath -ErrorAction SilentlyContinue
    Pop-Location
}
