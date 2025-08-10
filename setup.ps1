# Create virtual environment if it doesn't exist
if (!(Test-Path ".venv")) {
    python -m venv .venv
    Write-Host "✅ Virtual environment created."
}

# Activate the virtual environment
. .\.venv\Scripts\Activate.ps1
Write-Host "✅ Virtual environment activated."

# Install packages from requirements.txt
if (Test-Path "requirements.txt") {
    pip install -r requirements.txt
    Write-Host "📦 Packages installed from requirements.txt."
} else {
    Write-Host "⚠️ No requirements.txt found. You can create one with 'pip freeze > requirements.txt'"
}