<#
.SYNOPSIS
    Creates a full checkpoint: commit + annotated tag + verified ZIP backup + journal entry.

.DESCRIPTION
    This is the main safety command of the project (see docs/11-backup-checkpoints.md).
    Run it BEFORE anything risky (deleting directories, git reset --hard, stack changes,
    rewriting many files, accepting a large visual package) and AFTER anything finished
    (end of a phase, accepted work, approval, release).

.PARAMETER Name
    Short checkpoint name, used for the git tag and the backup label.
    Example: phase-01-bootstrap, pre-data-sync, before-engine-refactor

.PARAMETER Message
    What state is being captured. Ends up in the tag and in CHECKPOINTS.md.

.PARAMETER NoBackup
    Skip the ZIP snapshot (git commit and tag still happen). Use only when the
    backup was just taken moments ago.

.PARAMETER NoCommit
    Do not commit pending changes; tag whatever HEAD currently is.

.EXAMPLE
    powershell -ExecutionPolicy Bypass -File scripts/checkpoint.ps1 -Name "phase-01-bootstrap" -Message "Repository foundation complete"
#>

[CmdletBinding()]
param(
    [Parameter(Mandatory = $true)]
    [ValidateNotNullOrEmpty()]
    [string] $Name,

    [string] $Message = '',

    [switch] $NoBackup,

    [switch] $NoCommit,

    [string] $Dest = ''
)

$ErrorActionPreference = 'Stop'
Set-StrictMode -Version Latest

try { [Console]::OutputEncoding = [System.Text.Encoding]::UTF8 } catch { }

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

$projectRoot    = Split-Path -Parent $PSScriptRoot
if ($Dest -eq '') { $Dest = Join-Path $projectRoot 'backups' }
$checkpointsLog = Join-Path $projectRoot 'CHECKPOINTS.md'
$safeName       = ($Name -replace '[^A-Za-z0-9._-]', '-').Trim('-')
$timestamp      = Get-Date -Format 'yyyyMMdd-HHmm'
$tagName        = "cp/$timestamp-$safeName"

if ($Message -eq '') { $Message = "Checkpoint: $safeName" }

Write-Host "Quasarium checkpoint" -ForegroundColor Cyan
Write-Host "  name    : $safeName"
Write-Host "  tag     : $tagName"
Write-Host ""

Push-Location $projectRoot
try {
    # ------------------------------------------------------------ git repo ---

    # Native git writes to stderr for ordinary things; keep that from becoming
    # a terminating error while probing repository state.
    $previousEap = $ErrorActionPreference
    $ErrorActionPreference = 'SilentlyContinue'
    try {
        $null = & git rev-parse --is-inside-work-tree
        $insideRepo = ($LASTEXITCODE -eq 0)

        $branch = (& git rev-parse --abbrev-ref HEAD)

        $null = & git rev-parse HEAD
        $hasCommits = ($LASTEXITCODE -eq 0)

        $status = @(& git status --porcelain)
    }
    finally {
        $ErrorActionPreference = $previousEap
    }

    if (-not $insideRepo) {
        throw "Not a git repository: $projectRoot. Run 'git init' first."
    }

    # -------------------------------------------------------------- commit ---

    $isDirty = -not [string]::IsNullOrWhiteSpace(($status -join ''))
    $committed = $false

    if ($isDirty -and -not $NoCommit) {
        $changeCount = @($status | Where-Object { $_ -ne '' }).Count
        Write-Host "Committing $changeCount changed path(s)..." -ForegroundColor Cyan

        & git add -A
        if ($LASTEXITCODE -ne 0) { throw "git add failed." }

        & git commit -m "chore(checkpoint): $safeName" -m $Message
        if ($LASTEXITCODE -ne 0) { throw "git commit failed." }

        $committed = $true
        $hasCommits = $true
    }
    elseif ($isDirty -and $NoCommit) {
        Write-Host "Working tree is dirty; -NoCommit given, tagging current HEAD." -ForegroundColor Yellow
    }
    else {
        Write-Host "Nothing to commit; tagging current HEAD." -ForegroundColor Gray
    }

    if (-not $hasCommits) {
        throw "Repository has no commits yet and nothing to commit. Nothing to tag."
    }

    $commit = (& git rev-parse --short HEAD)

    # -------------------------------------------------------------- backup ---
    # Backup runs BEFORE tagging on purpose: a tag that promises a checkpoint
    # with no archive behind it is worse than no tag at all.

    $archivePath = $null
    if (-not $NoBackup) {
        Write-Host ""
        $backupScript = Join-Path $PSScriptRoot 'backup.ps1'
        if (-not (Test-Path -LiteralPath $backupScript)) {
            throw "backup.ps1 not found next to checkpoint.ps1."
        }

        $archivePath = & $backupScript -Mode full -Label $safeName -Dest $Dest
        if ($null -eq $archivePath -or -not (Test-Path -LiteralPath $archivePath)) {
            throw "Backup step failed. No tag was created; the commit is intact. Fix the backup and re-run."
        }
        Write-Host ""
    }
    else {
        Write-Host "Backup skipped (-NoBackup)." -ForegroundColor Yellow
    }

    # ----------------------------------------------------------------- tag ---

    $existing = & git tag --list $tagName
    if (-not [string]::IsNullOrWhiteSpace(($existing -join ''))) {
        $tagName = "$tagName-$(Get-Date -Format 'ss')"
        Write-Host "Tag already existed, using $tagName instead." -ForegroundColor Yellow
    }

    & git tag -a $tagName -m $Message
    if ($LASTEXITCODE -ne 0) { throw "git tag failed." }

    Write-Host "Tagged $tagName at $commit" -ForegroundColor Green

    # ------------------------------------------------------------- journal ---

    if (-not (Test-Path -LiteralPath $checkpointsLog)) {
        $header = @"
# CHECKPOINTS

Journal of project checkpoints. Each entry is a state the project can be returned to.
Maintained automatically by ``scripts/checkpoint.ps1``; manual notes are welcome.

See docs/11-backup-checkpoints.md for the policy.

---

"@
        Write-Utf8 -Path $checkpointsLog -Text $header
    }

    $archiveName = if ($archivePath) { Split-Path -Leaf $archivePath } else { 'not created' }

    $entry = @"

## $tagName

| | |
|---|---|
| Date | $(Get-Date -Format 'yyyy-MM-dd HH:mm') |
| Branch | $branch |
| Commit | $commit |
| Committed now | $(if ($committed) { 'yes' } else { 'no, tagged existing HEAD' }) |
| Archive | $archiveName |

$Message

"@

    Write-Utf8 -Path $checkpointsLog -Text $entry -Append

    # ------------------------------------------------------------- summary ---

    Write-Host ""
    Write-Host "Checkpoint complete" -ForegroundColor Green
    Write-Host "  tag      : $tagName"
    Write-Host "  commit   : $commit ($branch)"
    Write-Host "  archive  : $archiveName"
    Write-Host "  journal  : CHECKPOINTS.md"
    Write-Host ""
    Write-Host "To return to this state later:" -ForegroundColor Gray
    Write-Host "  git checkout $tagName" -ForegroundColor Gray

    $statusFile = Join-Path $projectRoot 'STATUS.md'
    if (Test-Path -LiteralPath $statusFile) {
        $statusAge = (Get-Date) - (Get-Item -LiteralPath $statusFile).LastWriteTime
        if ($statusAge.TotalHours -gt 1) {
            Write-Host ""
            Write-Host ("REMINDER: STATUS.md was last updated {0:N0}h ago." -f $statusAge.TotalHours) -ForegroundColor Yellow
            Write-Host "          It is the page the Product Director reads. Update it." -ForegroundColor Yellow
        }
    }
}
finally {
    Pop-Location
}
