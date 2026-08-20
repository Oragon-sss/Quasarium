<#
.SYNOPSIS
    Restores a Quasarium backup archive into a NEW directory. Never overwrites the working copy.

.DESCRIPTION
    Restoring on top of a working directory can destroy work that git reflog could
    still have recovered. This script therefore always extracts into a fresh folder
    and leaves the decision of what to take from it to a human.

    Before using this at all, try: git reflog. It solves most "I lost my work"
    situations in ten seconds.

.PARAMETER Backup
    Archive name, a fragment of it, or "latest". Default: latest.

.PARAMETER To
    Target directory. Default: <projectRoot>\restores\<timestamp>
    Restores live inside the project folder but are excluded from git and from
    future archives, so a restored copy never ends up inside the next backup.

.PARAMETER Dest
    Backup storage directory. Default: <projectRoot>\backups

.PARAMETER List
    Only list available archives and exit.

.EXAMPLE
    powershell -ExecutionPolicy Bypass -File scripts/restore.ps1 -List
    powershell -ExecutionPolicy Bypass -File scripts/restore.ps1 -Backup latest
    powershell -ExecutionPolicy Bypass -File scripts/restore.ps1 -Backup "phase-01"
#>

[CmdletBinding()]
param(
    [string] $Backup = 'latest',
    [string] $To = '',
    [string] $Dest = '',
    [switch] $List
)

$ErrorActionPreference = 'Stop'
Set-StrictMode -Version Latest

$projectRoot = Split-Path -Parent $PSScriptRoot
if ($Dest -eq '') { $Dest = Join-Path $projectRoot 'backups' }

Add-Type -AssemblyName System.IO.Compression.FileSystem
Add-Type -AssemblyName System.IO.Compression

function Format-Size {
    param([long] $Bytes)
    if ($Bytes -ge 1GB) { return ('{0:N2} GB' -f ($Bytes / 1GB)) }
    if ($Bytes -ge 1MB) { return ('{0:N2} MB' -f ($Bytes / 1MB)) }
    if ($Bytes -ge 1KB) { return ('{0:N2} KB' -f ($Bytes / 1KB)) }
    return "$Bytes B"
}

if (-not (Test-Path -LiteralPath $Dest)) {
    throw "Backup directory does not exist: $Dest"
}

$archives = @(Get-ChildItem -LiteralPath $Dest -Filter '*.zip' -File | Sort-Object LastWriteTime -Descending)

if ($archives.Count -eq 0) {
    throw "No archives found in $Dest"
}

# --------------------------------------------------------------------- list ---

if ($List) {
    Write-Host "Available archives in $Dest" -ForegroundColor Cyan
    Write-Host ""
    $index = 1
    foreach ($a in $archives) {
        $manifestPath = [System.IO.Path]::ChangeExtension($a.FullName, $null) + 'manifest.json'
        $gitInfo = ''
        if (Test-Path -LiteralPath $manifestPath) {
            try {
                $m = Get-Content -LiteralPath $manifestPath -Raw -Encoding UTF8 | ConvertFrom-Json
                if ($m.git -and $m.git.commit) {
                    $dirty = if ($m.git.dirty) { '*' } else { '' }
                    $gitInfo = "  git $($m.git.branch)@$($m.git.commit)$dirty"
                }
            }
            catch { }
        }
        Write-Host ("  {0,2}. {1}" -f $index, $a.Name)
        Write-Host ("      {0}  {1}{2}" -f $a.LastWriteTime.ToString('yyyy-MM-dd HH:mm'), (Format-Size $a.Length), $gitInfo) -ForegroundColor Gray
        $index++
    }
    exit 0
}

# ------------------------------------------------------------------- select ---

$selected = $null

if ($Backup -eq 'latest') {
    $selected = $archives[0]
}
else {
    # Not named $matches: that is an automatic variable in PowerShell.
    $candidates = @($archives | Where-Object { $_.Name -like "*$Backup*" })
    if ($candidates.Count -eq 0) {
        throw "No archive matches '$Backup'. Run with -List to see what exists."
    }
    if ($candidates.Count -gt 1) {
        Write-Host "Multiple archives match '$Backup':" -ForegroundColor Yellow
        $candidates | ForEach-Object { Write-Host "  $($_.Name)" -ForegroundColor Yellow }
        Write-Host "Using the newest one." -ForegroundColor Yellow
        Write-Host ""
    }
    $selected = $candidates | Sort-Object LastWriteTime -Descending | Select-Object -First 1
}

# ------------------------------------------------------------------- verify ---

Write-Host "Restoring from: $($selected.Name)" -ForegroundColor Cyan

$manifestPath = [System.IO.Path]::ChangeExtension($selected.FullName, $null) + 'manifest.json'
$manifest = $null
if (Test-Path -LiteralPath $manifestPath) {
    $manifest = Get-Content -LiteralPath $manifestPath -Raw -Encoding UTF8 | ConvertFrom-Json

    Write-Host "  created  : $($manifest.createdAt)"
    Write-Host "  mode     : $($manifest.mode)"
    if ($manifest.label) { Write-Host "  label    : $($manifest.label)" }
    if ($manifest.git -and $manifest.git.commit) {
        Write-Host "  git      : $($manifest.git.branch)@$($manifest.git.commit)$(if ($manifest.git.dirty) { ' (dirty)' })"
    }
    Write-Host "  files    : $($manifest.fileCount)"

    Write-Host "Verifying checksum..." -ForegroundColor Cyan
    $hash = (Get-FileHash -LiteralPath $selected.FullName -Algorithm SHA256).Hash
    if ($hash -ne $manifest.sha256) {
        throw "SHA-256 mismatch. This archive is corrupted or was modified. Refusing to restore from it."
    }
    Write-Host "  checksum : ok" -ForegroundColor Green
}
else {
    Write-Host "  WARNING  : no manifest, cannot verify integrity before extracting" -ForegroundColor Yellow
}

# ------------------------------------------------------------------ extract ---

if ($To -eq '') {
    $To = Join-Path $projectRoot ("restores\restore-$(Get-Date -Format 'yyyyMMdd-HHmmss')")
}

if (Test-Path -LiteralPath $To) {
    $existing = Get-ChildItem -LiteralPath $To -Force -ErrorAction SilentlyContinue
    if ($existing -and $existing.Count -gt 0) {
        throw "Target directory is not empty: $To. Refusing to overwrite. Choose a different -To."
    }
}
else {
    New-Item -ItemType Directory -Path $To -Force | Out-Null
}

Write-Host ""
Write-Host "Extracting to: $To" -ForegroundColor Cyan

[System.IO.Compression.ZipFile]::ExtractToDirectory($selected.FullName, $To)

$restoredCount = (Get-ChildItem -LiteralPath $To -Recurse -Force -File).Count

Write-Host ""
Write-Host "Restore complete" -ForegroundColor Green
Write-Host "  location : $To"
Write-Host "  files    : $restoredCount"
Write-Host ""
Write-Host "The working directory was NOT touched." -ForegroundColor Green
Write-Host ""
Write-Host "Next steps:" -ForegroundColor Gray
Write-Host "  1. cd `"$To`"" -ForegroundColor Gray
Write-Host "  2. git log -1              - check the history is readable" -ForegroundColor Gray
Write-Host "  3. git status              - see what state was captured" -ForegroundColor Gray
Write-Host "  4. compare with the working copy and move over only what you need" -ForegroundColor Gray
Write-Host ""
Write-Host "If this was a scheduled restore drill, record the result in CHECKPOINTS.md." -ForegroundColor Gray
