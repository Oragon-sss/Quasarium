[CmdletBinding()]
param()
$ErrorActionPreference = 'Stop'
Set-StrictMode -Version Latest
Push-Location (Split-Path -Parent $PSScriptRoot)
try {
    $branch = & git branch --show-current
    if ($branch -ne 'main') { throw 'Stage synchronization requires main; do not rewrite other branches.' }
    $remote = & git remote get-url origin
    if ($remote -notmatch '^https://github\.com/Oragon-sss/Quasarium(?:\.git)?$') { throw 'Unexpected GitHub remote.' }
    if (@(& git status --porcelain).Count -gt 0) { throw 'Commit the completed stage and its journal before synchronizing.' }
    & git push origin main
    if ($LASTEXITCODE -ne 0) { throw 'Source push failed.' }
    & git push origin --tags
    if ($LASTEXITCODE -ne 0) { throw 'Checkpoint tag push failed.' }
    $localSha = & git rev-parse HEAD
    # One read obtains HEAD and checkpoint tags together. Keep transport errors
    # distinct from actual hash differences; neither is a successful audit.
    $remoteRefs = @(& git ls-remote origin refs/heads/main 'refs/tags/cp/*')
    if ($LASTEXITCODE -ne 0) { throw 'Cannot read GitHub refs; synchronization is not verified.' }
    $remoteHead = @($remoteRefs | Where-Object { $_ -match '\srefs/heads/main$' })
    if ($remoteHead.Count -ne 1 -or ($remoteHead[0] -split '\s+')[0] -ne $localSha) { throw 'GitHub HEAD differs from the local stage.' }
    foreach ($tag in @(& git tag --list 'cp/*')) {
        $tagSha = & git rev-parse "refs/tags/$tag"
        if (-not ($remoteRefs | Where-Object { $_ -eq "$tagSha`trefs/tags/$tag" })) { throw "Missing or different checkpoint: $tag" }
    }
    Write-Output "Verified GitHub main: $localSha; all checkpoint tags match. Check GitHub Actions separately before accepting the stage."
}
finally { Pop-Location }
