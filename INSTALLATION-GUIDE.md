# Installation Troubleshooting Guide

## Common Issues and Solutions

### 1. Node.js Version Compatibility
Make sure you have Node.js 18+ installed:
```bash
node --version  # Should be v18.0.0 or higher
```

### 2. Clean Installation Steps

**Option A: Using npm (Recommended)**
```bash
# Navigate to project directory
cd NetBro-HIMS

# Clean everything
npm cache clean --force
rmdir /s node_modules 2>nul
del package-lock.json 2>nul

# Install with legacy peer deps flag
npm install --legacy-peer-deps
```

**Option B: Using PowerShell**
```powershell
# Navigate to project
Set-Location NetBro-HIMS

# Clean installation
npm cache clean --force
Remove-Item node_modules -Recurse -Force -ErrorAction SilentlyContinue
Remove-Item package-lock.json -ErrorAction SilentlyContinue

# Install dependencies
npm install --legacy-peer-deps --verbose
```

**Option C: Using Yarn (Alternative)**
```bash
# Install yarn if not installed
npm install -g yarn

# Clean and install
yarn cache clean
rm -rf node_modules yarn.lock
yarn install
```

### 3. Specific Dependency Issues

If you get Firebase errors:
```bash
npm install firebase@10.12.4 firebase-admin@12.1.1 --legacy-peer-deps
```

If you get React version conflicts:
```bash
npm install react@18.3.1 react-dom@18.3.1 --exact
```

### 4. Network Issues

If installation is slow or times out:
```bash
# Use different registry
npm config set registry https://registry.npmjs.org/
npm install --legacy-peer-deps --maxsockets 1
```

### 5. Permission Issues (Windows)

Run Command Prompt or PowerShell as Administrator:
```bash
# Clear npm cache globally
npm cache clean --force

# Install with increased timeout
npm install --legacy-peer-deps --fetch-timeout=300000
```

### 6. Alternative Installation Method

Install core dependencies first:
```bash
# Install Next.js and React first
npm install next@14.2.5 react@18.3.1 react-dom@18.3.1

# Then install Firebase
npm install firebase@10.12.4 firebase-admin@12.1.1

# Then install utilities
npm install jose@5.6.3 zod@3.23.8 uuid@10.0.0

# Finally dev dependencies
npm install --save-dev typescript@5.5.3 @types/node@20.14.10 @types/react@18.3.3
```

### 7. Quick Start Without All Dependencies

For testing purposes, you can run with minimal dependencies:
```bash
npm install next react react-dom typescript
npm run dev
```

### 8. Environment Setup

Make sure your `.env.local` file is properly configured:
```env
NEXT_PUBLIC_FIREBASE_API_KEY=your-key
NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN=your-domain
NEXT_PUBLIC_FIREBASE_PROJECT_ID=your-project-id
# ... other Firebase config
```

## After Successful Installation

1. Check if installation worked:
```bash
npm list --depth=0
```

2. Start development server:
```bash
npm run dev
```

3. Build for production:
```bash
npm run build
```

## Common Error Messages and Solutions

**Error: ERESOLVE unable to resolve dependency tree**
- Solution: Use `--legacy-peer-deps` flag

**Error: Firebase/app not found**
- Solution: Install Firebase separately: `npm install firebase`

**Error: Network timeout**
- Solution: Increase timeout: `npm install --fetch-timeout=300000`

**Error: Permission denied**
- Solution: Run as administrator or use `sudo` on Mac/Linux

**Error: Node Sass binding not found**
- Solution: Rebuild: `npm rebuild node-sass`