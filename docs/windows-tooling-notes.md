# Windows Tooling Notes

## apply_patch Access Denied

If `apply_patch` fails with `Access is denied`, check the shim:

```powershell
Get-Command apply_patch -All | Select-Object -First 3 CommandType,Source,Definition
Get-Content -Raw (Get-Command apply_patch).Source
```

Bad shape usually points to `C:\Program Files\WindowsApps\OpenAI.Codex_*\app\resources\codex.exe`.

Preferred target on this host:

```text
%LOCALAPPDATA%\OpenAI\Codex\bin\codex.exe
```

Working direct invocation pattern:

```powershell
$patch = "*** Begin Patch`n*** Update File: sample.txt`n@@`n-before`n+after`n*** End Patch"
& "$env:LOCALAPPDATA\OpenAI\Codex\bin\codex.exe" --codex-run-as-apply-patch $patch
```

Do not treat this as a repo code problem. It is a host shim/tooling issue.
