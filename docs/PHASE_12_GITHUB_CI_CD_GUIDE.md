# Phase 12 — GitHub CI/CD & Release Workflow Guide

## Automated Workflow Created (`.github/workflows/ci.yml`)
- **Mobile CI Job:** Runs `npm ci`, `npm run typecheck`, `npm run lint`, `npm test`, and `npx expo config --type public` on every push/PR to `main` or `develop`.
- **Backend CI Job:** Installs Python dependencies and runs `pytest -v`.
- **Zero Secrets in YAML:** No credentials or keys exist in `.github/workflows/ci.yml`.

## Owner Setup Checklist (No Auto-Push Performed)
1. Initialize Git (if not yet initialized) and push to your private/organization GitHub repository:
   ```powershell
   cd c:\Users\USER\Desktop\sdg
   git init
   git add .
   git commit -m "Salone PriceWatch Phases 1-12 complete"
   git branch -M main
   git remote add origin https://github.com/<your-org>/<your-repo>.git
   git push -u origin main
   ```
2. Add repository secrets under **GitHub -> Settings -> Secrets and variables -> Actions**:
   - `EXPO_TOKEN` (for future EAS Build automation)
3. Verify `.gitignore` excludes `mobile/.env`, `backend/.venv`, and signing keystores.
