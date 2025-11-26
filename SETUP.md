# 🚀 Setup Instructions for Sha1 Hulud Scanner

This guide shows how to set up the scanner as a standalone GitHub repository and use it in other projects.

## 📦 Creating the GitHub Repository

### 1. Create New Repository

```bash
# Create a new repository on GitHub
# Repository name: sha1-hulud-scanner
# Description: Security scanner for detecting Sha1 Hulud 2.0 compromised packages
```

### 2. Initialize and Push

```bash
# Navigate to the scanner directory
cd sha1-hulud-scanner

# Initialize git repository
git init

# Add all files
git add .

# Initial commit
git commit -m "Initial release: Sha1 Hulud 2.0 vulnerability scanner with monorepo support"

# Add remote origin (replace with your GitHub username)
git remote add origin https://github.com/yourusername/sha1-hulud-scanner.git

# Push to GitHub
git branch -M main
git push -u origin main
```

### 3. Update Repository URLs

Edit `package.json` and `README.md` to replace `yourusername` with your actual GitHub username:

```json
{
  "repository": {
    "type": "git",
    "url": "https://github.com/YOURUSERNAME/sha1-hulud-scanner.git"
  },
  "bugs": {
    "url": "https://github.com/YOURUSERNAME/sha1-hulud-scanner/issues"
  },
  "homepage": "https://github.com/YOURUSERNAME/sha1-hulud-scanner#readme"
}
```

## 🎯 Using in Other Projects

### Method 1: Install from GitHub (Recommended)

```bash
# Install globally
npm install -g https://github.com/yourusername/sha1-hulud-scanner.git

# Use anywhere
sha1-hulud-scan

# Or install as dev dependency in specific project
cd /path/to/your/project
npm install -D https://github.com/yourusername/sha1-hulud-scanner.git
```

### Method 2: Add to package.json

```json
{
  "scripts": {
    "security:scan": "sha1-hulud-scan"
  },
  "devDependencies": {
    "sha1-hulud-scanner": "github:yourusername/sha1-hulud-scanner"
  }
}
```

Then run:

```bash
npm install
npm run security:scan
```

### Method 3: Direct npx Usage

```bash
# Run directly without installing
npx github:yourusername/sha1-hulud-scanner

# Or with specific directory
npx github:yourusername/sha1-hulud-scanner /path/to/project
```

## 🧪 Testing the Installation

### Test 1: Global Installation

```bash
# Install globally
npm install -g https://github.com/yourusername/sha1-hulud-scanner.git

# Test CLI
sha1-hulud-scan --help
sha1-hulud-scan --version

# Test scan
cd /path/to/any/js/project
sha1-hulud-scan
```

### Test 2: Project Installation

```bash
# In any JavaScript project
npm install -D https://github.com/yourusername/sha1-hulud-scanner.git

# Add script to package.json
echo '"security:scan": "sha1-hulud-scan"' # Add to scripts section

# Run scan
npm run security:scan
```

### Test 3: Monorepo Testing

```bash
# Test with different monorepo types
sha1-hulud-scan /path/to/turborepo
sha1-hulud-scan /path/to/yarn-workspace
sha1-hulud-scan /path/to/lerna-monorepo
```

## 📋 Example Usage Scenarios

### Scenario 1: CI/CD Integration

```yaml
# .github/workflows/security.yml
name: Security Scan
on: [push, pull_request]
jobs:
  security:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v3
      - uses: actions/setup-node@v3
        with:
          node-version: '18'
      - run: npm ci
      - run: npx github:yourusername/sha1-hulud-scanner --json > security-results.json
      - uses: actions/upload-artifact@v3
        with:
          name: security-report
          path: security-results.json
```

### Scenario 2: Pre-commit Hook

```bash
# Install husky
npm install -D husky

# Add pre-commit hook
npx husky add .husky/pre-commit "npx github:yourusername/sha1-hulud-scanner --quiet"
```

### Scenario 3: Multiple Projects

```bash
# Create a security scanning script for multiple projects
#!/bin/bash
projects=(
  "/path/to/project1"
  "/path/to/project2"
  "/path/to/monorepo"
)

for project in "${projects[@]}"; do
  echo "Scanning $project..."
  sha1-hulud-scan "$project" --output "$project/security-report.json"
done
```

## 🔄 Updating the Scanner

### For Global Installation

```bash
npm update -g sha1-hulud-scanner
# or reinstall
npm uninstall -g sha1-hulud-scanner
npm install -g https://github.com/yourusername/sha1-hulud-scanner.git
```

### For Project Installation

```bash
npm update sha1-hulud-scanner
# or reinstall
npm uninstall sha1-hulud-scanner
npm install -D https://github.com/yourusername/sha1-hulud-scanner.git
```

## 📈 Publishing to npm (Optional)

If you want to publish to npm registry:

```bash
# Login to npm
npm login

# Publish
npm publish

# Then users can install with:
npm install -g sha1-hulud-scanner
```

## 🎉 Ready to Use!

Your scanner is now:

- ✅ **Portable**: Works in any JavaScript project
- ✅ **Installable**: Via GitHub URL or npm
- ✅ **Monorepo Ready**: Supports all major monorepo tools
- ✅ **CI/CD Friendly**: Easy integration into pipelines
- ✅ **Self-Contained**: Only needs Node.js + one dependency

The scanner will automatically detect and adapt to any project structure it encounters!
