# Bat web SKV tren may nhu website that (docker/local). Goi tu CHAY-WEB-LOCAL.bat.
# Lan dau: tao .env (mat khau ngau nhien), nap DB phat hanh moi nhat (du-lieu/phat-hanh/*.dump), chay migration.
# Cac lan sau: chi bat lai. Them -NapLai de xoa DB local va nap lai ban phat hanh moi nhat.
param([switch]$NapLai)
$ErrorActionPreference = 'Stop'
Set-Location $PSScriptRoot

function Viet($s) { Write-Host $s }

docker info *> $null
if ($LASTEXITCODE -ne 0) { Viet 'Docker Desktop chua chay. Mo Docker Desktop, doi bieu tuong hien "running", roi chay lai.'; exit 1 }

# Anh moi nhat co duoi -local (scripts/dong-anh-docker.sh local)
$tag = docker images skv/web-gd2 --format '{{.Tag}}' | Where-Object { $_ -like '*-local' } | Select-Object -First 1
if (-not $tag) { Viet 'Chua co anh Docker ban local. Nho Claude chay: bash scripts/dong-anh-docker.sh local'; exit 1 }

function NgauNhien() {
  $b = New-Object byte[] 24
  [System.Security.Cryptography.RandomNumberGenerator]::Create().GetBytes($b)
  return (($b | ForEach-Object { $_.ToString('x2') }) -join '')
}

$moi = $false
if (-not (Test-Path .env)) {
  $mk = NgauNhien
  @(
    "WEB_TAG=$tag",
    "POSTGRES_PASSWORD=$mk",
    "DATABASE_URL=postgres://skv:$mk@postgres:5432/skv",
    "PAYLOAD_SECRET=$(NgauNhien)",
    "SITE_ENV=thu",
    "TAT_QUET_EMAIL=1"
  ) | Set-Content -Encoding ascii .env
  $moi = $true
} else {
  # Cap nhat WEB_TAG theo anh moi nhat (giu mat khau)
  (Get-Content .env) -replace '^WEB_TAG=.*', "WEB_TAG=$tag" | Set-Content -Encoding ascii .env
}
New-Item -ItemType Directory -Force media | Out-Null

if ($NapLai) {
  Viet 'Xoa DB local de nap lai...'
  docker compose down -v
  $moi = $true
}

docker compose up -d --wait postgres
if ($LASTEXITCODE -ne 0) { Viet 'Postgres khong khoi dong duoc.'; exit 1 }

$coBang = docker compose exec -T postgres psql -U skv -d skv -tAc "select count(*) from information_schema.tables where table_name = 'san_pham'"
if ($moi -or ($coBang.Trim() -eq '0')) {
  $dump = Get-ChildItem ..\..\du-lieu\phat-hanh\*.dump -ErrorAction SilentlyContinue | Sort-Object LastWriteTime -Descending | Select-Object -First 1
  if (-not $dump) { Viet 'Khong thay ban DB phat hanh (du-lieu\phat-hanh\*.dump). Nho Claude chay scripts/dung-db-phat-hanh.sh'; exit 1 }
  Viet "Nap du lieu: $($dump.Name)"
  docker compose cp $dump.FullName postgres:/tmp/phat-hanh.dump
  docker compose exec -T postgres sh -c 'pg_restore -U skv -d skv --no-owner --single-transaction --exit-on-error /tmp/phat-hanh.dump && rm /tmp/phat-hanh.dump'
  if ($LASTEXITCODE -ne 0) { Viet 'Nap du lieu loi.'; exit 1 }
}

Viet 'Chay migration...'
docker compose --profile tools run --rm migrate
if ($LASTEXITCODE -ne 0) { Viet 'Migration loi.'; exit 1 }

docker compose up -d web caddy
for ($i = 0; $i -lt 90; $i++) {
  try { $r = Invoke-WebRequest -UseBasicParsing -TimeoutSec 3 http://localhost:8090/robots.txt; if ($r.StatusCode -eq 200) { break } } catch { }
  Start-Sleep -Seconds 1
}
$soNguoi = docker compose exec -T postgres psql -U skv -d skv -tAc "select count(*) from nguoi_dung"
Viet ''
Viet '  Web SKV dang chay:   http://localhost:8090'
Viet '  Trang quan tri:      http://localhost:8090/admin'
if ($soNguoi.Trim() -eq '0') { Viet '  Chua co tai khoan quan tri: chay TAO-QUAN-TRI-LOCAL.bat' }
Viet '  Tat: TAT-WEB-LOCAL.bat'
