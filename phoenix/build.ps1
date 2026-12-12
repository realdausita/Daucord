# Daucord Phoenix Setup build script
# Compiles DaucordPhoenix-Setup.exe (unofficial Discord Phoenix installer) with the C# compiler
# that ships with Windows (.NET Framework). The brotli-tar unpacker binary is built separately
# from phoenix/unpacker (cargo build --release) and embedded as a resource.
#   pwsh -File phoenix/build.ps1 [-Unpacker <path>] [-Out <path>]

param(
    [string]$Unpacker,
    [string]$Out = "dist\Installer\DaucordPhoenix-Setup.exe"
)

$ErrorActionPreference = "Stop"
$here = Split-Path -Parent $MyInvocation.MyCommand.Path
$root = Split-Path -Parent $here

if (-not $Unpacker) {
    $candidates = @()
    if ($env:CARGO_TARGET_DIR) { $candidates += Join-Path $env:CARGO_TARGET_DIR "release\daucord-phoenix-unpack.exe" }
    $candidates += Join-Path $here "unpacker\target\release\daucord-phoenix-unpack.exe"
    foreach ($candidate in $candidates) {
        if (Test-Path $candidate) { $Unpacker = $candidate; break }
    }
}
if (-not $Unpacker -or -not (Test-Path $Unpacker)) {
    throw "Unpacker not found. Build it first: cargo build --release --manifest-path phoenix/unpacker/Cargo.toml"
}
$Unpacker = (Get-Item $Unpacker).FullName

$pin = Get-Content (Join-Path $here "pin.json") -Raw | ConvertFrom-Json
if (-not $pin.url -or -not $pin.sha256 -or -not $pin.size -or -not $pin.version) { throw "phoenix/pin.json is incomplete" }
if ($pin.url -notmatch '^https://[a-z0-9.-]+\.dl2\.discordapp\.net/') { throw "The Discord Phoenix pin isn't on Discord's servers: $($pin.url)" }
if ($pin.sha256 -notmatch '^[0-9a-f]{64}$') { throw "The Discord Phoenix pin SHA-256 is malformed" }
if ([long]$pin.size -le 0) { throw "The Discord Phoenix pin size is malformed" }

$version = (Get-Content (Join-Path $root "package.json") -Raw | ConvertFrom-Json).version
$parts = @(($version -split '[-+]')[0].Split('.') | ForEach-Object { [int]$_ })
while ($parts.Count -lt 4) { $parts += 0 }
$number = ($parts[0..3] -join '.')

$csc = Join-Path $env:WINDIR "Microsoft.NET\Framework64\v4.0.30319\csc.exe"
if (-not (Test-Path $csc)) { $csc = Join-Path $env:WINDIR "Microsoft.NET\Framework\v4.0.30319\csc.exe" }
if (-not (Test-Path $csc)) { throw "csc.exe not found (Windows .NET Framework required)." }

$icon = Join-Path $root "branding\daucord.ico"
if (-not (Test-Path $icon)) { throw "branding\daucord.ico not found." }

function Resolve-Out([string]$path) {
    $full = if ([IO.Path]::IsPathRooted($path)) { $path } else { Join-Path $root $path }
    New-Item -ItemType Directory -Force -Path (Split-Path -Parent $full) | Out-Null
    return $full
}

$work = Join-Path ([IO.Path]::GetTempPath()) ("daucord-phoenix-installer-" + [Guid]::NewGuid().ToString("N"))
New-Item -ItemType Directory -Force $work | Out-Null

try {
    $source = Get-Content (Join-Path $here "installer\DaucordPhoenixInstaller.cs") -Raw
    $source = $source.Replace("DAUCORD_VERSION_NUMBER", $number)
    $source = $source.Replace("PHOENIX_SHA256", $pin.sha256)
    $source = $source.Replace("PHOENIX_VERSION", $pin.version)
    $source = $source.Replace("PHOENIX_URL", $pin.url)
    $source = $source.Replace("PHOENIX_SIZE", [string][long]$pin.size)
    $expanded = Join-Path $work "DaucordPhoenixInstaller.cs"
    [IO.File]::WriteAllText($expanded, $source)

    $outPath = Resolve-Out $Out
    & $csc /nologo /optimize+ /platform:anycpu "/win32icon:$icon" "/out:$outPath" `
        "/resource:$Unpacker,unpacker.exe" `
        "/r:System.dll" "/r:System.Core.dll" "/r:System.Drawing.dll" "/r:System.Windows.Forms.dll" `
        $expanded
    if ($LASTEXITCODE -ne 0) { throw "Phoenix setup derlemesi basarisiz." }
    Write-Host "Built $outPath (Daucord $version, Discord Phoenix $($pin.version))"
}
finally {
    Remove-Item -Recurse -Force $work -ErrorAction SilentlyContinue
}
