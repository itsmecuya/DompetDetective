# Panduan Terapkan Patch di Windows PowerShell 5.1 — FIX-LOCALE-GLOBAL-004

Panduan ini kompatibel penuh dengan **Windows PowerShell 5.1** (bawaan Windows 10/11).
> **Prasyarat**: Patch `FIX-UI-LOCALE-003` sudah diterapkan pada repository lokal (`C:\Users\SURYA ALFARIZKY\Documents\Dompet-Detective`).

---

## 1. Verifikasi SHA-256 Arsip Patch ZIP

Buka **Windows PowerShell** dan jalankan:

```powershell
$RepoRoot = "C:\Users\SURYA ALFARIZKY\Documents\Dompet-Detective"
$PatchZip = "$HOME\Downloads\FIX-LOCALE-GLOBAL-004-PATCH.zip"

Get-FileHash -Path $PatchZip -Algorithm SHA256
```

Cocokkan hasil hash SHA-256 dengan laporan ringkasan akhir `FIX-LOCALE-GLOBAL-004`.

---

## 2. Backup File Target Sebelum Patch (Opsional tapi Disarankan)

```powershell
$StageDir = Join-Path $env:TEMP "dompet-patch-004-stage"
$BackupDir = Join-Path $RepoRoot ("_backup_before_locale_004_" + (Get-Date -Format "yyyyMMdd_HHmmss"))

if (Test-Path $StageDir) { Remove-Item -Path $StageDir -Recurse -Force }
Expand-Archive -Path $PatchZip -DestinationPath $StageDir -Force

$Manifest = Get-Content -Path (Join-Path $StageDir "MANIFEST.json") -Raw | ConvertFrom-Json

foreach ($entry in $Manifest.files) {
    $destFile = Join-Path $RepoRoot ($entry.path -replace "/", "\")
    if (Test-Path $destFile) {
        $bakFile = Join-Path $BackupDir ($entry.path -replace "/", "\")
        $bakParent = Split-Path -Path $bakFile -Parent
        if (-not (Test-Path $bakParent)) {
            New-Item -Path $bakParent -ItemType Directory -Force | Out-Null
        }
        Copy-Item -Path $destFile -Destination $bakFile -Force
    }
}
Write-Host "Backup selesai di: $BackupDir"
```

---

## 3. Verifikasi Checksum Setiap File Hasil Ekstraksi & Terapkan ke Repo

```powershell
$AllOk = $true
foreach ($entry in $Manifest.files) {
    $srcFile = Join-Path $StageDir ($entry.path -replace "/", "\")
    if (-not (Test-Path $srcFile)) {
        Write-Error "File tidak ditemukan di stage: $($entry.path)"
        $AllOk = $false
        continue
    }
    $actualHash = (Get-FileHash -Path $srcFile -Algorithm SHA256).Hash.ToUpper()
    if ($actualHash -ne $entry.sha256.ToUpper()) {
        Write-Error "SHA-256 mismatch pada $($entry.path): actual=$actualHash expected=$($entry.sha256)"
        $AllOk = $false
        continue
    }
    $destFile = Join-Path $RepoRoot ($entry.path -replace "/", "\")
    $destParent = Split-Path -Path $destFile -Parent
    if (-not (Test-Path $destParent)) {
        New-Item -Path $destParent -ItemType Directory -Force | Out-Null
    }
    Copy-Item -Path $srcFile -Destination $destFile -Force
}

Copy-Item -Path (Join-Path $StageDir "MANIFEST.json") -Destination (Join-Path $RepoRoot "MANIFEST.json") -Force
Remove-Item -Path $StageDir -Recurse -Force

if ($AllOk) {
    Write-Host "Patch FIX-LOCALE-GLOBAL-004 berhasil diterapkan dan semua SHA-256 cocok!"
}
```

---

## 4. Uji Kompilasi, Unit Test, Lint & Build APK Lokal

```powershell
Set-Location (Join-Path $RepoRoot "android")
.\gradlew.bat testDebugUnitTest lintDebug assembleDebug
```

Hasil debug APK berada di:
`android\app\build\outputs\apk\debug\app-debug.apk`

---

## 5. Pastikan Aset QRIS Tetap Utuh Sebelum Install ke Redmi Note 8 Pro

```powershell
Get-FileHash -Path (Join-Path $RepoRoot "android\app\src\main\assets\qris\qris_papsky.jpg") -Algorithm SHA256
```

Nilai SHA-256 harus tetap `5B19EAFB5CA4277574BB4B8807A9D3E9BFE715D595831E39F18ED8D8DDDD4061`.
