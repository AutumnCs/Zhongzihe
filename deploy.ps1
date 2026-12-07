$ErrorActionPreference = 'Stop'

# 自动探测 node：优先 PATH，再回退常见安装位置；避免写死某一台机器的路径
$nodeCmd = Get-Command node -ErrorAction SilentlyContinue
if ($nodeCmd) {
  $node = $nodeCmd.Source
} else {
  $candidates = @(
    "$env:ProgramFiles\nodejs\node.exe",
    "${env:ProgramFiles(x86)}\nodejs\node.exe",
    "$env:LOCALAPPDATA\Programs\Nodejs\node.exe",
    "$env:USERPROFILE\.trae-cn\sdks\versions\node\current\node.exe"
  )
  $node = $candidates | Where-Object { Test-Path $_ } | Select-Object -First 1
}
if (-not $node -or -not (Test-Path $node)) {
  Write-Error '未找到 node.exe，请先安装 Node.js 或将其加入 PATH。'
  exit 1
}
Write-Host "Using node: $node"

$cli = Join-Path $PSScriptRoot 'node_modules\@cloudbase\cli\bin\tcb'
Set-Location $PSScriptRoot

Write-Host '[1/2] Deploying api function...'
& $node $cli fn deploy api --force --install-dependency false
if ($LASTEXITCODE -ne 0) {
  Write-Host 'Deploy failed. Please copy the error above.'
  Read-Host 'Press Enter to close'
  exit 1
}

Write-Host '[2/2] Ensuring HTTP access service (route / -> api)...'
# 路由 / 只需创建一次；已存在时 create 会报错，属正常情况，忽略即可。
# 注意：切勿创建 /api 前缀路由——该路由转发时会剥离 /api 前缀，导致函数收不到 /api/* 请求，后端登录与接口全部失效。
& $node $cli service create -p / -f api

Write-Host 'Done. Please copy the default domain above.'
Read-Host 'Press Enter to close'
