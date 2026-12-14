<#
Mining Digital Twin: copy the server's newest backup off the server.

  1. Laptop:       newest database dump + server config archive, checksum
                   verified, newest 14 of each kept.
  2. Google Drive: the same database dump, encrypted with 7-Zip (AES-256),
                   newest 4 kept. The config archive never goes to Drive,
                   because it contains the database password.

Step 2 runs only when 7-Zip, the "My Drive" folder and the password file all
exist; otherwise it is skipped with a log line.

  powershell -ExecutionPolicy Bypass -File deploy\pull_backups.ps1
  powershell -ExecutionPolicy Bypass -File deploy\pull_backups.ps1 -SetPassword
  powershell -ExecutionPolicy Bypass -File deploy\pull_backups.ps1 -RegisterTask

Exit codes: 0 OK, 1 laptop copy failed, 2 laptop copy OK but Drive copy failed.
#>
param(
    [switch]$SetPassword,
    [switch]$RegisterTask,
    [string]$Server = 'ubuntu@52.65.13.198',
    [string]$KeyFile = (Join-Path $env:USERPROFILE '.minetwin\server-key.pem'),
    [string]$BackupDir = 'D:\AGSRT Project\minetwin_offsite_backups',
    [string]$DriveDir = '',
    [string]$PasswordFile = (Join-Path $env:USERPROFILE '.minetwin\backup_pw.xml')
)

$ErrorActionPreference = 'Stop'
$TaskName = 'MineTwin Offsite Backup'
$RemoteDir = '/home/ubuntu/minetwin_backups'
$KeepLocal = 14
$KeepDrive = 4

function Write-Log([string]$Message) {
    $line = '{0} {1}' -f (Get-Date -Format 'yyyy-MM-dd HH:mm:ss'), $Message
    Write-Host $line
    Add-Content -Path (Join-Path $BackupDir 'pull.log') -Value $line -Encoding UTF8
}

function ConvertTo-PlainText([securestring]$Secure) {
    $ptr = [Runtime.InteropServices.Marshal]::SecureStringToBSTR($Secure)
    try { [Runtime.InteropServices.Marshal]::PtrToStringBSTR($ptr) }
    finally { [Runtime.InteropServices.Marshal]::ZeroFreeBSTR($ptr) }
}

# ---------------------------------------------------------------- SetPassword
if ($SetPassword) {
    Write-Host 'Choose a password for the encrypted Google Drive backups.'
    Write-Host 'Save it in a password manager too: without it those backups cannot be opened.'
    $first = Read-Host 'Password (at least 12 characters)' -AsSecureString
    $second = Read-Host 'Type it again' -AsSecureString
    $plain = ConvertTo-PlainText $first
    if ($plain -cne (ConvertTo-PlainText $second)) { Write-Host 'The passwords do not match. Nothing saved.'; exit 1 }
    if ($plain -notmatch '^[\x21-\x7E]{12,}$') {
        Write-Host 'Use at least 12 letters, digits or symbols, without spaces. Nothing saved.'; exit 1
    }
    $plain = $null
    New-Item -ItemType Directory -Force (Split-Path $PasswordFile) | Out-Null
    # Export-Clixml encrypts it with DPAPI: only this Windows user can read it.
    $first | Export-Clixml -Path $PasswordFile
    Write-Host "Saved to $PasswordFile"
    exit 0
}

# --------------------------------------------------------------- RegisterTask
if ($RegisterTask) {
    $action = New-ScheduledTaskAction -Execute 'powershell.exe' -Argument (
        '-NoProfile -ExecutionPolicy Bypass -WindowStyle Hidden -File "{0}"' -f $PSCommandPath)
    $trigger = New-ScheduledTaskTrigger -Daily -At '09:00'
    # Interactive: runs only while this user is logged on, which DPAPI needs.
    $principal = New-ScheduledTaskPrincipal -UserId "$env:USERDOMAIN\$env:USERNAME" -LogonType Interactive
    $settings = New-ScheduledTaskSettingsSet -StartWhenAvailable -AllowStartIfOnBatteries `
        -DontStopIfGoingOnBatteries -ExecutionTimeLimit (New-TimeSpan -Hours 2)
    Register-ScheduledTask -TaskName $TaskName -Action $action -Trigger $trigger `
        -Principal $principal -Settings $settings -Force | Out-Null
    Write-Host "Scheduled '$TaskName' daily at 09:00."
    exit 0
}

# ------------------------------------------------------------------- Helpers
# Runs ssh.exe or scp.exe; returns its output lines and sets $script:NativeExit.
function Invoke-Native([string]$Exe, [string[]]$Arguments) {
    $old = $ErrorActionPreference
    $ErrorActionPreference = 'Continue'   # stderr text must not stop the script
    try {
        $output = & $Exe @Arguments 2>&1 | ForEach-Object { "$_" }
        $script:NativeExit = $LASTEXITCODE
    }
    finally { $ErrorActionPreference = $old }
    return $output
}

$SshOptions = @('-i', $KeyFile, '-o', 'BatchMode=yes', '-o', 'ConnectTimeout=20', '-o', 'ServerAliveInterval=15')

function Copy-FromServer([string]$RemotePath, [string]$LocalPath) {
    $out = Invoke-Native 'scp.exe' ($SshOptions + @('-q', "${Server}:$RemotePath", $LocalPath))
    if ($script:NativeExit -ne 0) { throw "copying $RemotePath failed: $($out -join ' ')" }
}

function Remove-OldFiles([string]$Folder, [string]$Pattern, [int]$Keep) {
    Get-ChildItem -LiteralPath $Folder -File | Where-Object { $_.Name -match $Pattern } |
        Sort-Object Name -Descending | Select-Object -Skip $Keep | ForEach-Object {
            Write-Log "removing old copy $($_.Name)"
            Remove-Item -LiteralPath $_.FullName
            if (Test-Path -LiteralPath "$($_.FullName).sha256") { Remove-Item -LiteralPath "$($_.FullName).sha256" }
        }
}

# The password goes to 7-Zip over stdin, so it never shows in the process list.
function Invoke-SevenZip([string]$Exe, [string]$Arguments, [string]$StdinText) {
    $info = New-Object Diagnostics.ProcessStartInfo
    $info.FileName = $Exe
    $info.Arguments = $Arguments
    $info.UseShellExecute = $false
    $info.CreateNoWindow = $true
    $info.RedirectStandardInput = $true
    $info.RedirectStandardOutput = $true
    $info.RedirectStandardError = $true
    # With a UTF-8 console, .NET would send a byte-order mark ahead of the
    # password. The archive would then not open with the password as typed.
    [Console]::InputEncoding = [Text.Encoding]::ASCII
    if ([Console]::InputEncoding.GetPreamble().Length -ne 0) {
        throw 'cannot pass the password to 7-Zip safely from this console'
    }
    $process = [Diagnostics.Process]::Start($info)
    $stdout = $process.StandardOutput.ReadToEndAsync()
    $stderr = $process.StandardError.ReadToEndAsync()
    $bytes = [Text.Encoding]::ASCII.GetBytes($StdinText)
    try {
        $process.StandardInput.BaseStream.Write($bytes, 0, $bytes.Length)
        $process.StandardInput.BaseStream.Flush()
        $process.StandardInput.Close()
    }
    catch [IO.IOException] { }   # 7-Zip already exited; its exit code tells why
    $process.WaitForExit()
    [void]$stdout.Result
    [pscustomobject]@{ ExitCode = $process.ExitCode; ErrorText = $stderr.Result.Trim() }
}

# ---------------------------------------------------------------- Main: folder
if (-not (Test-Path -LiteralPath $BackupDir)) {
    New-Item -ItemType Directory $BackupDir | Out-Null
    # The config archive holds the database password: this user, SYSTEM and
    # Administrators only.
    $sid = [Security.Principal.WindowsIdentity]::GetCurrent().User.Value
    icacls.exe $BackupDir /inheritance:r /grant:r "*${sid}:(OI)(CI)F" '*S-1-5-18:(OI)(CI)F' '*S-1-5-32-544:(OI)(CI)F' /q | Out-Null
    if ($LASTEXITCODE -ne 0) { throw "could not restrict access to $BackupDir" }
}
$dbDir = Join-Path $BackupDir 'db'
$configDir = Join-Path $BackupDir 'config'
New-Item -ItemType Directory -Force $dbDir, $configDir | Out-Null

# --------------------------------------------------------------- 1. Laptop copy
try {
    if (-not (Test-Path -LiteralPath $KeyFile)) { throw "SSH key not found: $KeyFile" }

    $list = "ls -1 $RemoteDir/db $RemoteDir/config"
    foreach ($attempt in 1..3) {
        $names = Invoke-Native 'ssh.exe' ($SshOptions + @($Server, $list))
        if ($script:NativeExit -eq 0 -or "$names" -match 'Permission denied|bad permissions') { break }
        if ($attempt -lt 3) { Start-Sleep -Seconds 30 }   # e.g. Wi-Fi still connecting
    }
    if ($script:NativeExit -eq 255 -and "$names" -match 'Permission denied|bad permissions') {
        throw "the server refused the SSH key, or Windows refused to use it. Details: $($names -join ' ')"
    }
    if ($script:NativeExit -eq 255) {
        throw ("cannot reach the server over SSH. If the website works, this laptop's IP address has " +
            "probably changed: allow the new one (checkip.amazonaws.com) for port 22 in the AWS security " +
            "group. Details: $($names -join ' ')")
    }
    if ($script:NativeExit -ne 0) { throw "listing the server backups failed: $($names -join ' ')" }

    $dumpName = $names | Where-Object { $_ -match '^minetwin-\d{4}-\d\d-\d\d\.dump$' } | Sort-Object | Select-Object -Last 1
    $configName = $names | Where-Object { $_ -match '^config-\d{4}-\d\d-\d\d\.tgz$' } | Sort-Object | Select-Object -Last 1
    if (-not $dumpName) { throw 'no database dump found on the server' }
    if (-not $configName) { throw 'no config archive found on the server' }

    # Copied under a temporary name and renamed only after the checksum matches.
    $dump = Join-Path $dbDir $dumpName
    Copy-FromServer "$RemoteDir/db/$dumpName.sha256" "$dump.sha256.partial"
    $expected = ((Get-Content -LiteralPath "$dump.sha256.partial" -Raw) -split '\s+')[0]
    if ($expected -notmatch '^[0-9a-fA-F]{64}$') { throw "unreadable checksum file for $dumpName" }

    if ((Test-Path -LiteralPath $dump) -and (Get-FileHash -LiteralPath $dump -Algorithm SHA256).Hash -eq $expected) {
        Write-Log "database: $dumpName is already here, checksum OK"
    }
    else {
        Copy-FromServer "$RemoteDir/db/$dumpName" "$dump.partial"
        if ((Get-FileHash -LiteralPath "$dump.partial" -Algorithm SHA256).Hash -ne $expected) {
            throw "checksum mismatch for $dumpName; the copy was not kept"
        }
        Move-Item -LiteralPath "$dump.partial" $dump -Force
        Write-Log ('database: copied {0} ({1:N0} MB), checksum OK' -f $dumpName, ((Get-Item -LiteralPath $dump).Length / 1MB))
    }
    Move-Item -LiteralPath "$dump.sha256.partial" "$dump.sha256" -Force

    $config = Join-Path $configDir $configName
    Copy-FromServer "$RemoteDir/config/$configName" "$config.partial"
    Move-Item -LiteralPath "$config.partial" $config -Force
    Write-Log "config: copied $configName"

    $dumpDate = [datetime]::ParseExact($dumpName.Substring(9, 10), 'yyyy-MM-dd', [Globalization.CultureInfo]::InvariantCulture)
    if ($dumpDate -lt (Get-Date).Date.AddDays(-2)) {
        Write-Log "WARNING: the newest server backup is from $($dumpName.Substring(9, 10)); check minetwin-backup on the server"
    }

    Remove-OldFiles $dbDir '^minetwin-\d{4}-\d\d-\d\d\.dump$' $KeepLocal
    Remove-OldFiles $configDir '^config-\d{4}-\d\d-\d\d\.tgz$' $KeepLocal
}
catch {
    Write-Log "ERROR: laptop copy failed: $($_.Exception.Message)"
    exit 1
}
finally {
    Get-ChildItem -LiteralPath $dbDir, $configDir -Filter '*.partial' -File | Remove-Item
}

# --------------------------------------------------------- 2. Google Drive copy
$staged = Join-Path $BackupDir 'upload.7z'
try {
    $sevenZip = @("$env:ProgramFiles\7-Zip\7z.exe", "${env:ProgramFiles(x86)}\7-Zip\7z.exe") |
        Where-Object { Test-Path -LiteralPath $_ } | Select-Object -First 1
    if (-not $DriveDir) {
        $roots = @((Get-PSDrive -PSProvider FileSystem).Root) + $env:USERPROFILE
        $DriveDir = $roots | ForEach-Object { Join-Path $_ 'My Drive' } |
            Where-Object { Test-Path -LiteralPath $_ } | Select-Object -First 1
    }
    $missing = @()
    if (-not $sevenZip) { $missing += '7-Zip' }
    if (-not $DriveDir) { $missing += 'Google Drive "My Drive" folder' }
    if (-not (Test-Path -LiteralPath $PasswordFile)) { $missing += 'backup password (run with -SetPassword)' }
    if ($missing) {
        Write-Log "Google Drive copy skipped, missing: $($missing -join ', ')"
        exit 0
    }

    $target = Join-Path $DriveDir 'MineTwin_Backups'
    New-Item -ItemType Directory -Force $target | Out-Null
    $archive = Join-Path $target ($dumpName -replace '\.dump$', '.7z')
    if ((Test-Path -LiteralPath $archive) -and
        (Get-Item -LiteralPath $archive).LastWriteTime -ge (Get-Item -LiteralPath $dump).LastWriteTime) {
        Write-Log "Google Drive: $(Split-Path $archive -Leaf) is already there"
        exit 0
    }

    $password = ConvertTo-PlainText (Import-Clixml -Path $PasswordFile)
    if (Test-Path -LiteralPath $staged) { Remove-Item -LiteralPath $staged }
    # -mx=1: the dump is already compressed
    $made = Invoke-SevenZip $sevenZip "a -t7z -mhe=on -mx=1 -p -- `"$staged`" `"$dump`"" "$password`n$password`n"
    if ($made.ExitCode -ne 0) { throw "7-Zip failed ($($made.ExitCode)): $($made.ErrorText)" }

    # Must open with the password, and must not open with a wrong one.
    $good = Invoke-SevenZip $sevenZip "t -- `"$staged`"" "$password`n"
    $bad = Invoke-SevenZip $sevenZip "t -- `"$staged`"" "wrong-$([guid]::NewGuid())`n"
    $password = $null
    if ($good.ExitCode -ne 0) { throw 'the new archive does not open with the saved password' }
    if ($bad.ExitCode -eq 0) { throw 'the new archive is not encrypted; it was not copied to Google Drive' }

    Copy-Item -LiteralPath $staged $archive -Force
    (Get-Item -LiteralPath $archive).LastWriteTime = Get-Date
    Write-Log "Google Drive: wrote encrypted $(Split-Path $archive -Leaf)"
    Remove-OldFiles $target '^minetwin-\d{4}-\d\d-\d\d\.7z$' $KeepDrive
}
catch {
    Write-Log "ERROR: Google Drive copy failed: $($_.Exception.Message)"
    exit 2
}
finally {
    if (Test-Path -LiteralPath $staged) { Remove-Item -LiteralPath $staged }
}
exit 0
