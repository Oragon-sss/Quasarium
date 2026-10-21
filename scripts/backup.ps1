<#
.SYNOPSIS
    Creates a verified ZIP snapshot of the Quasarium project outside the repository.

.DESCRIPTION
    Level L3 of the project's work-protection strategy (see docs/11-backup-checkpoints.md).
    Produces a ZIP archive plus a JSON manifest containing git state, file count,
    sizes and a SHA-256 checksum, then rotates old unlabeled archives.

    Build artifacts and dependencies are never archived. The .git directory IS archived:
    commit history is the most valuable part of the project.

.PARAMETER Mode
    full  - everything except build artifacts and dependencies (default)
    light - same, but without assets/source/** (faster, for frequent snapshots)

.PARAMETER Label
    Optional label. Labeled archives are NEVER auto-deleted by rotation.

.PARAMETER Dest
    Backup storage directory. Default: <projectRoot>\backups
    It lives inside the project folder but is excluded from git (.gitignore) and
    from the archive itself (excludedDirs), so archives never nest or get committed.

.PARAMETER Keep
    How many UNLABELED archives to keep. Default: 30.

.EXAMPLE
    powershell -ExecutionPolicy Bypass -File scripts/backup.ps1
    powershell -ExecutionPolicy Bypass -File scripts/backup.ps1 -Label "before-refactor"
    powershell -ExecutionPolicy Bypass -File scripts/backup.ps1 -Mode light
#>

[CmdletBinding()]
param(
    [ValidateSet('full', 'light')]
    [string] $Mode = 'full',

    [string] $Label = '',

    [string] $Dest = '',

    [ValidateRange(1, 1000)]
    [int] $Keep = 30,

    [switch] $Quiet
)

$ErrorActionPreference = 'Stop'
Set-StrictMode -Version Latest

# ---------------------------------------------------------------- helpers ---

function Write-Step {
    param([string] $Text, [string] $Color = 'Cyan')
    if (-not $Quiet) { Write-Host $Text -ForegroundColor $Color }
}

function Write-Utf8 {
    param([string] $Path, [string] $Text, [switch] $Append)
    $encoding = New-Object System.Text.UTF8Encoding($false)
    if ($Append -and (Test-Path -LiteralPath $Path)) {
        [System.IO.File]::AppendAllText($Path, $Text, $encoding)
    }
    else {
        [System.IO.File]::WriteAllText($Path, $Text, $encoding)
    }
}

function Format-Size {
    param([long] $Bytes)
    if ($Bytes -ge 1GB) { return ('{0:N2} GB' -f ($Bytes / 1GB)) }
    if ($Bytes -ge 1MB) { return ('{0:N2} MB' -f ($Bytes / 1MB)) }
    if ($Bytes -ge 1KB) { return ('{0:N2} KB' -f ($Bytes / 1KB)) }
    return "$Bytes B"
}

# ------------------------------------------------------------ preparation ---

Add-Type -AssemblyName System.IO.Compression.FileSystem
Add-Type -AssemblyName System.IO.Compression

$projectRoot = Split-Path -Parent $PSScriptRoot
$projectName = 'quasarium'

if (-not (Test-Path -LiteralPath $projectRoot)) {
    throw "Project root not found: $projectRoot"
}

if ($Dest -eq '') { $Dest = Join-Path $projectRoot 'backups' }

# Directories that must never end up inside an archive.
# 'backups' and 'restores' live inside the project, so excluding them is what
# keeps archives from nesting inside each other.
$excludedDirs = @(
    '.sites-runtime',
    'outputs',
    'node_modules',
    'dist',
    'build',
    'coverage',
    '.vite',
    '.turbo',
    '.pnpm-store',
    'test-results',
    'playwright-report',
    'blob-report',
    'backups',
    'restores'
)

if ($Mode -eq 'light') {
    $excludedDirs += 'assets\source'
}

$timestamp = Get-Date -Format 'yyyyMMdd-HHmmss'
$safeLabel = ''
if ($Label -ne '') {
    $safeLabel = ($Label -replace '[^A-Za-z0-9._-]', '-').Trim('-')
}

$baseName = if ($safeLabel -ne '') {
    "${projectName}_${Mode}_${timestamp}_${safeLabel}"
} else {
    "${projectName}_${Mode}_${timestamp}"
}

$zipPath      = Join-Path $Dest "$baseName.zip"
$manifestPath = Join-Path $Dest "$baseName.manifest.json"
$logPath      = Join-Path $Dest 'BACKUP-LOG.md'

if (-not (Test-Path -LiteralPath $Dest)) {
    New-Item -ItemType Directory -Path $Dest -Force | Out-Null
    Write-Step "Created backup directory: $Dest" 'Yellow'
}

Write-Step "Quasarium backup"
Write-Step "  source : $projectRoot"
Write-Step "  mode   : $Mode"
Write-Step "  target : $zipPath"

# --------------------------------------------------------------- git state ---

$gitState = [ordered]@{
    branch = $null
    commit = $null
    tag    = $null
    dirty  = $null
}

# Native commands write progress to stderr; under ErrorActionPreference='Stop'
# that turns into a terminating error. Relax it only for this block.
Push-Location $projectRoot
$previousEap = $ErrorActionPreference
$ErrorActionPreference = 'SilentlyContinue'
try {
    $null = & git rev-parse --is-inside-work-tree
    if ($LASTEXITCODE -eq 0) {
        $gitState.branch = (& git rev-parse --abbrev-ref HEAD)
        $gitState.commit = (& git rev-parse --short HEAD)

        # HEAD usually has no tag; that is normal, so keep the noise off the console.
        $tagOutput = & git describe --tags --exact-match HEAD 2>$null
        if ($LASTEXITCODE -eq 0) { $gitState.tag = $tagOutput }

        $status = & git status --porcelain
        $gitState.dirty = -not [string]::IsNullOrWhiteSpace(($status -join ''))
    }
}
finally {
    $ErrorActionPreference = $previousEap
    Pop-Location
}

if ($null -eq $gitState.commit) {
    Write-Step "  git    : no repository metadata, continuing without it" 'Yellow'
}

# ------------------------------------------------------------- file survey ---

Write-Step "Collecting files..."

$rootPrefix = $projectRoot.TrimEnd('\') + '\'
$files = @()
$skipped = 0

Get-ChildItem -LiteralPath $projectRoot -Recurse -Force -File -ErrorAction SilentlyContinue |
    ForEach-Object {
        $relative = $_.FullName
        if ($relative.StartsWith($rootPrefix, [System.StringComparison]::OrdinalIgnoreCase)) {
            $relative = $relative.Substring($rootPrefix.Length)
        }

        $isExcluded = $false
        foreach ($dir in $excludedDirs) {
            if ($relative -eq $dir -or
                $relative.StartsWith("$dir\", [System.StringComparison]::OrdinalIgnoreCase) -or
                $relative -like "*\$dir\*") {
                $isExcluded = $true
                break
            }
        }

        if ($isExcluded) {
            $skipped++
        }
        else {
            $files += [PSCustomObject]@{
                FullName = $_.FullName
                Relative = $relative
                Length   = $_.Length
            }
        }
    }

if ($files.Count -eq 0) {
    throw "No files to archive. Aborting so an empty archive is never written."
}

$uncompressed = ($files | Measure-Object -Property Length -Sum).Sum
Write-Step ("  files  : {0} ({1}), skipped {2}" -f $files.Count, (Format-Size $uncompressed), $skipped)

# ----------------------------------------------------------------- archive ---

Write-Step "Writing archive..."

$failedEntries = @()
$zip = $null

try {
    $zip = [System.IO.Compression.ZipFile]::Open($zipPath, [System.IO.Compression.ZipArchiveMode]::Create)
    $level = [System.IO.Compression.CompressionLevel]::Optimal

    foreach ($file in $files) {
        try {
            $entryName = $file.Relative -replace '\\', '/'
            [System.IO.Compression.ZipFileExtensions]::CreateEntryFromFile(
                $zip, $file.FullName, $entryName, $level) | Out-Null
        }
        catch {
            $failedEntries += $file.Relative
        }
    }
}
finally {
    if ($null -ne $zip) { $zip.Dispose() }
}

if (-not (Test-Path -LiteralPath $zipPath)) {
    throw "Archive was not created: $zipPath"
}

# ------------------------------------------------------------- verification ---

Write-Step "Verifying archive..."

$entryCount = 0
$verifyZip = $null
try {
    $verifyZip = [System.IO.Compression.ZipFile]::OpenRead($zipPath)
    $entryCount = $verifyZip.Entries.Count
}
catch {
    throw "Archive is unreadable right after creation: $($_.Exception.Message)"
}
finally {
    if ($null -ne $verifyZip) { $verifyZip.Dispose() }
}

$expected = $files.Count - $failedEntries.Count
if ($entryCount -ne $expected) {
    throw "Entry count mismatch: archive has $entryCount, expected $expected."
}

$zipInfo = Get-Item -LiteralPath $zipPath
$hash = (Get-FileHash -LiteralPath $zipPath -Algorithm SHA256).Hash

# ---------------------------------------------------------------- manifest ---

$manifest = [ordered]@{
    createdAt         = (Get-Date -Format 'o')
    project           = $projectName
    mode              = $Mode
    label             = $safeLabel
    sourcePath        = $projectRoot
    git               = $gitState
    fileCount         = $entryCount
    skippedCount      = $skipped
    failedEntries     = $failedEntries
    uncompressedBytes = $uncompressed
    zipBytes          = $zipInfo.Length
    sha256            = $hash
    excludedDirs      = $excludedDirs
}

Write-Utf8 -Path $manifestPath -Text ($manifest | ConvertTo-Json -Depth 5)

# ---------------------------------------------------------------- rotation ---

$deleted = @()

if ($Keep -gt 0) {
    $unlabeled = @(Get-ChildItem -LiteralPath $Dest -Filter "$projectName`_*.zip" -File |
        Where-Object { $_.Name -match "^$projectName`_(full|light)_\d{8}-\d{6}\.zip$" } |
        Sort-Object LastWriteTime -Descending)

    if ($unlabeled.Count -gt $Keep) {
        foreach ($old in $unlabeled | Select-Object -Skip $Keep) {
            # Never touch the archive just created.
            if ($old.FullName -eq $zipInfo.FullName) { continue }

            $oldManifest = [System.IO.Path]::ChangeExtension($old.FullName, $null) + 'manifest.json'
            Remove-Item -LiteralPath $old.FullName -Force
            if (Test-Path -LiteralPath $oldManifest) {
                Remove-Item -LiteralPath $oldManifest -Force
            }
            $deleted += $old.Name
        }
    }
}

# --------------------------------------------------------------- log entry ---

if (-not (Test-Path -LiteralPath $logPath)) {
    Write-Utf8 -Path $logPath -Text "# Quasarium backup log`r`n`r`n| Created | Mode | Label | Files | Size | Git | SHA-256 (short) |`r`n|---|---|---|---:|---:|---|---|`r`n"
}

$gitSummary = if ($gitState.commit) {
    $dirtyMark = if ($gitState.dirty) { '*' } else { '' }
    "$($gitState.branch)@$($gitState.commit)$dirtyMark"
} else { 'n/a' }

$labelCell = if ($safeLabel -ne '') { $safeLabel } else { '-' }
$logLine = "| {0} | {1} | {2} | {3} | {4} | {5} | {6} |`r`n" -f `
    (Get-Date -Format 'yyyy-MM-dd HH:mm'), $Mode, $labelCell, $entryCount,
    (Format-Size $zipInfo.Length), $gitSummary, $hash.Substring(0, 12)

Write-Utf8 -Path $logPath -Text $logLine -Append

# ----------------------------------------------------------------- summary ---

if (-not $Quiet) {
    Write-Host ""
    Write-Host "Backup complete" -ForegroundColor Green
    Write-Host ("  archive  : {0}" -f $zipPath)
    Write-Host ("  files    : {0}" -f $entryCount)
    Write-Host ("  size     : {0} (from {1})" -f (Format-Size $zipInfo.Length), (Format-Size $uncompressed))
    Write-Host ("  git      : {0}" -f $gitSummary)
    Write-Host ("  sha256   : {0}" -f $hash)

    if ($failedEntries.Count -gt 0) {
        Write-Host ("  WARNING  : {0} file(s) could not be archived:" -f $failedEntries.Count) -ForegroundColor Yellow
        $failedEntries | Select-Object -First 10 | ForEach-Object { Write-Host "             $_" -ForegroundColor Yellow }
    }
    if ($deleted.Count -gt 0) {
        Write-Host ("  rotated  : removed {0} old unlabeled archive(s)" -f $deleted.Count)
    }
    if ($gitState.dirty) {
        Write-Host "  NOTE     : working tree has uncommitted changes (they ARE in this archive)" -ForegroundColor Yellow
    }
}

# Return the archive path so other scripts can consume it.
$zipPath
