# Runs once, as administrator, inside windows-vm. It gives agents a local
# "agent" account with SSH access from the host. @SSH_KEY@ is filled in by the host.
$ErrorActionPreference = 'Stop'
Start-Transcript C:\windows-vm-setup.log

$media = Split-Path -Parent $MyInvocation.MyCommand.Path

Write-Host 'Installing virtio drivers and the QEMU guest agent...'
$p = Start-Process "$media\virtio-win-guest-tools.exe" '/install /quiet /norestart' -Wait -PassThru
if ($p.ExitCode -notin 0, 3010) { throw "Driver install failed: $($p.ExitCode)" }

Write-Host 'Waiting for the network...'
$deadline = (Get-Date).AddMinutes(3)
while (-not (Test-NetConnection www.microsoft.com -Port 443 -InformationLevel Quiet -WarningAction SilentlyContinue)) {
    if ((Get-Date) -gt $deadline) { throw 'No internet connection after 3 minutes.' }
    Start-Sleep 3
}

Write-Host 'Installing the SSH server (this can take several minutes)...'
if ((Get-WindowsCapability -Online -Name 'OpenSSH.Server*').State -ne 'Installed') {
    Get-WindowsCapability -Online -Name 'OpenSSH.Server*' | Add-WindowsCapability -Online | Out-Null
}
$keys = 'C:\ProgramData\ssh\administrators_authorized_keys'
New-Item -ItemType Directory -Force C:\ProgramData\ssh | Out-Null
Set-Content -Encoding ascii $keys '@SSH_KEY@'
icacls $keys /inheritance:r /grant '*S-1-5-32-544:F' /grant '*S-1-5-18:F' | Out-Null
New-Item -Force HKLM:\SOFTWARE\OpenSSH | Out-Null
Set-ItemProperty HKLM:\SOFTWARE\OpenSSH DefaultShell 'C:\Windows\System32\WindowsPowerShell\v1.0\powershell.exe'
Set-Service sshd -StartupType Automatic
Start-Service sshd
Get-NetFirewallRule -Name 'OpenSSH-Server*' -ErrorAction SilentlyContinue | Remove-NetFirewallRule
New-NetFirewallRule -Name ssh-from-host -DisplayName 'SSH from the VM host' -Direction Inbound -Protocol TCP -LocalPort 22 -RemoteAddress 192.168.122.1 -Action Allow | Out-Null

Write-Host 'Creating the agent account...'
$bytes = New-Object byte[] 24
[Security.Cryptography.RandomNumberGenerator]::Create().GetBytes($bytes)
$plain = [Convert]::ToBase64String($bytes) + 'aA1!'
$secure = ConvertTo-SecureString $plain -AsPlainText -Force
if (Get-LocalUser agent -ErrorAction SilentlyContinue) { Set-LocalUser agent -Password $secure }
else { New-LocalUser agent -Password $secure -PasswordNeverExpires | Out-Null }
if (-not (Get-LocalGroupMember -SID S-1-5-32-544 | Where-Object Name -like '*\agent')) {
    Add-LocalGroupMember -SID S-1-5-32-544 -Member agent
}

# Sign in automatically so agents always find a desktop to test on.
$winlogon = 'HKLM:\SOFTWARE\Microsoft\Windows NT\CurrentVersion\Winlogon'
Set-ItemProperty $winlogon AutoAdminLogon '1'
Set-ItemProperty $winlogon DefaultUserName 'agent'
Set-ItemProperty $winlogon DefaultDomainName $env:COMPUTERNAME
Set-ItemProperty $winlogon DefaultPassword $plain
$passwordless = 'HKLM:\SOFTWARE\Microsoft\Windows NT\CurrentVersion\PasswordLess\Device'
if (-not (Test-Path $passwordless)) { New-Item -Force $passwordless | Out-Null }
Set-ItemProperty $passwordless DevicePasswordLessBuildVersion 0
$oobe = 'HKLM:\SOFTWARE\Policies\Microsoft\Windows\OOBE'
New-Item -Force $oobe | Out-Null
Set-ItemProperty $oobe DisablePrivacyExperience 1
# Nobody is there to click a UAC prompt.
Set-ItemProperty HKLM:\SOFTWARE\Microsoft\Windows\CurrentVersion\Policies\System ConsentPromptBehaviorAdmin 0

powercfg /change monitor-timeout-ac 0
powercfg /change standby-timeout-ac 0
powercfg /hibernate off

# The virtual hardware changes next, which would trigger BitLocker recovery.
if ((Get-BitLockerVolume C:).VolumeStatus -ne 'FullyDecrypted') { Disable-BitLocker C: | Out-Null }

Rename-Computer windows-vm -Force -WarningAction SilentlyContinue
Stop-Transcript
Write-Host "`nDone. You can close this window; the host takes over from here." -ForegroundColor Green
