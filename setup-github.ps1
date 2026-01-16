# Cronify - GitHub Pages Deployment Setup Script
# Run this script to set up your repository for the first time

Write-Host "🚀 Cronify GitHub Pages Setup" -ForegroundColor Cyan
Write-Host "================================`n" -ForegroundColor Cyan

# Get GitHub username
$username = Read-Host "Enter your GitHub username"

if ([string]::IsNullOrWhiteSpace($username)) {
    Write-Host "❌ Username cannot be empty!" -ForegroundColor Red
    exit 1
}

Write-Host "`n📝 Setting up Git repository..." -ForegroundColor Yellow

# Initialize git if not already done
if (-not (Test-Path ".git")) {
    git init
    Write-Host "✅ Git repository initialized" -ForegroundColor Green
} else {
    Write-Host "ℹ️  Git repository already exists" -ForegroundColor Blue
}

# Update package.json with username
Write-Host "`n📦 Updating package.json with your GitHub username..." -ForegroundColor Yellow
$packageJson = Get-Content "package.json" -Raw
$packageJson = $packageJson -replace 'YOUR_USERNAME', $username
$packageJson | Set-Content "package.json"
Write-Host "✅ package.json updated" -ForegroundColor Green

# Add files to git
Write-Host "`n➕ Adding files to git..." -ForegroundColor Yellow
git add .

# Create initial commit
Write-Host "`n💾 Creating initial commit..." -ForegroundColor Yellow
git commit -m "Initial commit: Cronify static website"
Write-Host "✅ Initial commit created" -ForegroundColor Green

# Set main branch
Write-Host "`n🌿 Setting up main branch..." -ForegroundColor Yellow
git branch -M main
Write-Host "✅ Branch set to main" -ForegroundColor Green

# Ask for authentication method
Write-Host "`n🔐 Choose your authentication method:" -ForegroundColor Cyan
Write-Host "1. HTTPS (recommended for beginners)"
Write-Host "2. SSH (if you have SSH keys set up)"
$authChoice = Read-Host "Enter choice (1 or 2)"

if ($authChoice -eq "2") {
    $remoteUrl = "git@github.com:$username/Cronify.git"
} else {
    $remoteUrl = "https://github.com/$username/Cronify.git"
}

# Add remote
Write-Host "`n🔗 Adding remote repository..." -ForegroundColor Yellow
try {
    git remote add origin $remoteUrl
    Write-Host "✅ Remote added: $remoteUrl" -ForegroundColor Green
} catch {
    Write-Host "ℹ️  Remote 'origin' already exists. Updating..." -ForegroundColor Blue
    git remote set-url origin $remoteUrl
    Write-Host "✅ Remote updated: $remoteUrl" -ForegroundColor Green
}

Write-Host "`n" -NoNewline
Write-Host "═══════════════════════════════════════" -ForegroundColor Cyan
Write-Host "✅ Setup Complete!" -ForegroundColor Green
Write-Host "═══════════════════════════════════════" -ForegroundColor Cyan

Write-Host "`n📋 Next Steps:" -ForegroundColor Yellow
Write-Host "1. Go to https://github.com/new" -ForegroundColor White
Write-Host "2. Create a new repository named 'Cronify'" -ForegroundColor White
Write-Host "   - Make it Public" -ForegroundColor Gray
Write-Host "   - DON'T initialize with README" -ForegroundColor Gray
Write-Host "3. Run: git push -u origin main" -ForegroundColor White
Write-Host "4. Run: npm run deploy" -ForegroundColor White
Write-Host "5. Go to GitHub Settings > Pages" -ForegroundColor White
Write-Host "   - Set source to 'gh-pages' branch" -ForegroundColor Gray
Write-Host "`n🌐 Your site will be at: https://$username.github.io/Cronify/" -ForegroundColor Cyan

Write-Host "`n💡 Tip: Run 'npm run deploy' after each update to redeploy!" -ForegroundColor Yellow
