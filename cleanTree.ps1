param(
    [string]$Path = ".",
    [int]$MaxDepth = 5,
    [string[]]$Exclude = @(
        "node_modules",
        ".next",
        ".git",
        "dist",
        "build",
        "coverage",
        "out",
        "certificates",
        "storage",
        ".husky"
    )
)

function Show-CleanTree {
    param(
        [string]$CurrentPath,
        [string]$Prefix,
        [int]$Depth
    )

    if ($Depth -gt $MaxDepth) {
        return
    }

    $items = Get-ChildItem -LiteralPath $CurrentPath -Force |
        Where-Object { $Exclude -notcontains $_.Name } |
        Sort-Object @{ Expression = { -not $_.PSIsContainer } }, Name

    for ($i = 0; $i -lt $items.Count; $i++) {
        $item = $items[$i]
        $isLast = ($i -eq $items.Count - 1)
        $connector = if ($isLast) { "└── " } else { "├── " }
        $childPrefix = if ($isLast) { "    " } else { "│   " }

        Write-Host "$Prefix$connector$($item.Name)"

        if ($item.PSIsContainer) {
            Show-CleanTree -CurrentPath $item.FullName -Prefix "$Prefix$childPrefix" -Depth ($Depth + 1)
        }
    }
}

$resolvedPath = Resolve-Path -LiteralPath $Path
Write-Host (Split-Path -Leaf $resolvedPath)
Show-CleanTree -CurrentPath $resolvedPath -Prefix "" -Depth 1
