param([string]$Email = 'master@assetflow.local')

# 마스터 비밀번호를 파일·명령 이력에 남기지 않고 현재 BE 프로세스에만 전달한다.
$ErrorActionPreference = 'Stop'
if ([string]::IsNullOrWhiteSpace($env:JWT_SECRET)) {
    throw '기존 로컬 실행 설정에 따라 JWT_SECRET 및 DB 환경변수를 먼저 설정해 주세요.'
}
$previousEnabled = $env:MASTER_ENABLED
$previousEmail = $env:MASTER_EMAIL
$previousPassword = $env:MASTER_PASSWORD
$securePassword = Read-Host '마스터 비밀번호 (12자 이상, UTF-8 72바이트 이하)' -AsSecureString
$passwordPointer = [Runtime.InteropServices.Marshal]::SecureStringToBSTR($securePassword)
try {
    $env:MASTER_ENABLED = 'true'
    $env:MASTER_EMAIL = $Email
    $env:MASTER_PASSWORD = [Runtime.InteropServices.Marshal]::PtrToStringBSTR($passwordPointer)
    Push-Location -LiteralPath (Join-Path $PSScriptRoot '..\backend')
    try {
        & .\gradlew.bat bootRun
        if ($LASTEXITCODE -ne 0) { throw "백엔드 실행에 실패했습니다 (종료 코드 $LASTEXITCODE)." }
    } finally { Pop-Location }
} finally {
    [Runtime.InteropServices.Marshal]::ZeroFreeBSTR($passwordPointer)
    $securePassword.Dispose()
    $env:MASTER_ENABLED = $previousEnabled
    $env:MASTER_EMAIL = $previousEmail
    $env:MASTER_PASSWORD = $previousPassword
}
