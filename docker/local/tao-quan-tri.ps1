# Tao tai khoan quan tri cho web SKV chay tren may (docker/local). Goi tu TAO-QUAN-TRI-LOCAL.bat.
# Mat khau ban go vao day, chi chuyen vao container qua bien moi truong cua tien trinh nay, khong luu ra tep.
$ErrorActionPreference = 'Stop'
Set-Location $PSScriptRoot
if (-not (Test-Path .env)) { Write-Host 'Chua bat web local. Chay CHAY-WEB-LOCAL.bat truoc.'; exit 1 }
$email = Read-Host 'Email dang nhap'
$ten = Read-Host 'Ho ten (bo trong cung duoc)'
$mk = Read-Host 'Mat khau (it nhat 12 ky tu)' -AsSecureString
$mk2 = Read-Host 'Go lai mat khau' -AsSecureString
function Ro($s) { [Runtime.InteropServices.Marshal]::PtrToStringBSTR([Runtime.InteropServices.Marshal]::SecureStringToBSTR($s)) }
if ((Ro $mk) -ne (Ro $mk2)) { Write-Host 'Hai lan go mat khau khong khop.'; exit 1 }
$env:QUAN_TRI_EMAIL = $email
$env:QUAN_TRI_TEN = $ten
$env:QUAN_TRI_MAT_KHAU = Ro $mk
try {
  docker compose --profile tools run --rm -e QUAN_TRI_EMAIL -e QUAN_TRI_TEN -e QUAN_TRI_MAT_KHAU migrate npx payload run scripts/tao-quan-tri.ts
  if ($LASTEXITCODE -ne 0) { Write-Host 'Tao tai khoan loi.'; exit 1 }
} finally {
  Remove-Item Env:QUAN_TRI_MAT_KHAU -ErrorAction SilentlyContinue
}
Write-Host 'Dang nhap tai http://localhost:8090/admin'
