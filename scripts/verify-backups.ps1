<#
.SYNOPSIS
    Verifies integrity of every Quasarium backup archive.

.DESCRIPTION
    A backup nobody has ever verified is not a backup, it is a hope.
    This script checks, for each archive: that it opens, that the entry count
    matches its manifest, and that the SHA-256 checksum still matches.

    It also reports the age of the newest archive, because a perfectly intact
    archive from three weeks ago is its own kind of problem.

.PARAMETER Dest
    Backup storage directory. Default: <projectRoot>\backups

.PARAMETER MaxAgeHours
    Warn if the newest archive is older than this. Default: 24.

.PARAMETER SkipHash
    Skip SHA-256 verification (much faster on large archives, much weaker check).

.EXAMPLE
    powershell -ExecutionPolicy Bypass -File scripts/verify-backups.ps1
#>

[CmdletBinding()]
param(
    [string] $Dest = '',
    [int] $MaxAgeHours = 24,
    [switch] $SkipHash
)

$ErrorActionPreference = 'Stop'
Set-StrictMode -Version Latest

if ($Dest -eq '') { $Dest = Join-Path (Split-Path -Parent $PSScriptRoot) 'backups' }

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
    Write-Host "Backup directory does not exist: $Dest" -ForegroundColor Red
    Write-Host "No backups have ever been created. Run scripts/backup.ps1." -ForegroundColor Red
    exit 1
}

$archives = @(Get-ChildItem -LiteralPath $Dest -Filter '*.zip' -File | Sort-Object LastWriteTime -Descending)

if ($archives.Count -eq 0) {
    Write-Host "No archives found in $Dest" -ForegroundColor Red
    Write-Host "Run scripts/backup.ps1 to create one." -ForegroundColor Red
    exit 1
}

Write-Host "Verifying $($archives.Count) archive(s) in $Dest" -ForegroundColor Cyan
Write-Host ""

$ok = 0
$failed = 0
$warned = 0
$totalSize = 0

foreach ($archive in $archives) {
    $totalSize += $archive.Length
    $name = $archive.Name
    $problems = @()
    $notes = @()

    # --- open and count entries ---
    $entryCount = 0
    $zip = $null
    try {
        $zip = [System.IO.Compression.ZipFile]::OpenRead($archive.FullName)
        $entryCount = $zip.Entries.Count
    }
    catch {
        $problems += "cannot open: $($_.Exception.Message)"
    }
    finally {
        if ($null -ne $zip) { $zip.Dispose() }
    }

    # --- manifest cross-check ---
    $manifestPath = [System.IO.Path]::ChangeExtension($archive.FullName, $null) + 'manifest.json'
    if (-not (Test-Path -LiteralPath $manifestPath)) {
        $notes += 'no manifest'
    }
    elseif ($problems.Count -eq 0) {
        try {
            $manifest = Get-Content -LiteralPath $manifestPath -Raw -Encoding UTF8 | ConvertFrom-Json

            if ($manifest.fileCount -ne $entryCount) {
                $problems += "entry count mismatch: archive $entryCount, manifest $($manifest.fileCount)"
            }

            if (-not $SkipHash) {
                $hash = (Get-FileHash -LiteralPath $archive.FullName -Algorithm SHA256).Hash
                if ($hash -ne $manifest.sha256) {
                    $problems += 'SHA-256 mismatch: archive has been modified or is corrupted'
                }
            }

            if ($manifest.PSObject.Properties.Name -contains 'failedEntries' -and
                $manifest.failedEntries -and $manifest.failedEntries.Count -gt 0) {
                $notes += "$($manifest.failedEntries.Count) file(s) failed to archive at creation time"
            }

            if ($manifest.git -and $manifest.git.dirty -eq $true) {
                $notes += 'taken with uncommitted changes'
            }
        }
        catch {
            $problems += "manifest unreadable: $($_.Exception.Message)"
        }
    }

    # --- report ---
    $age = (Get-Date) - $archive.LastWriteTime
    $ageText = if ($age.TotalDays -ge 1) { '{0:N0}d ago' -f $age.TotalDays } else { '{0:N0}h ago' -f $age.TotalHours }

    if ($problems.Count -gt 0) {
        $failed++
        Write-Host ("  [FAIL] {0}" -f $name) -ForegroundColor Red
        foreach ($p in $problems) { Write-Host "         $p" -ForegroundColor Red }
    }
    elseif ($notes.Count -gt 0) {
        $warned++
        $ok++
        Write-Host ("  [ OK ] {0}  {1} files, {2}, {3}" -f $name, $entryCount, (Format-Size $archive.Length), $ageText) -ForegroundColor Green
        foreach ($n in $notes) { Write-Host "         note: $n" -ForegroundColor Yellow }
    }
    else {
        $ok++
        Write-Host ("  [ OK ] {0}  {1} files, {2}, {3}" -f $name, $entryCount, (Format-Size $archive.Length), $ageText) -ForegroundColor Green
    }
}

# ------------------------------------------------------------------ summary ---

$newest = $archives[0]
$newestAge = (Get-Date) - $newest.LastWriteTime

Write-Host ""
Write-Host "Summary" -ForegroundColor Cyan
Write-Host ("  archives : {0} total, {1} ok, {2} failed" -f $archives.Count, $ok, $failed)
Write-Host ("  storage  : {0}" -f (Format-Size $totalSize))
Write-Host ("  newest   : {0} ({1:N1} hours old)" -f $newest.Name, $newestAge.TotalHours)

$exitCode = 0

if ($failed -gt 0) {
    Write-Host ""
    Write-Host "ONE OR MORE ARCHIVES ARE DAMAGED." -ForegroundColor Red
    Write-Host "Create a fresh backup now, then investigate the storage medium." -ForegroundColor Red
    $exitCode = 1
}

if ($newestAge.TotalHours -gt $MaxAgeHours) {
    Write-Host ""
    Write-Host ("Newest backup is older than {0}h. If work happened since, it is unprotected." -f $MaxAgeHours) -ForegroundColor Yellow
    if ($exitCode -eq 0) { $exitCode = 2 }
}

if ($failed -eq 0 -and $newestAge.TotalHours -le $MaxAgeHours) {
    Write-Host ""
    Write-Host "All archives verified." -ForegroundColor Green
    Write-Host "Reminder: integrity is not the same as restorability." -ForegroundColor Gray
    Write-Host "Run scripts/restore.ps1 -Backup latest periodically and actually check the result." -ForegroundColor Gray
}

exit $exitCode
