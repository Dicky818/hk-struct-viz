---
name: github-release-changelog-sync
description: Enforce disciplined GitHub-only static Webapp releases with no backend/Supabase, mandatory SemVer updates, in-app changelog tracking (added, changed, fixed, removed), automatic README.md synchronization, automated test/build verification, and GitHub Pages CI/CD deployment. Use before committing or releasing any update to a GitHub-hosted Webapp project.
---

# GitHub Release, Changelog & README Sync Workflow

Follow this mandatory release protocol for every update committed to GitHub. Never push a feature, optimization, fix, or removal without updating the version, structured changelog, and `README.md` (when applicable).

## Single Source of Truth Architecture

Maintain version and release history in two synchronized files:
- `package.json` (`version`: SemVer `X.Y.Z`)
- `src/data/changelog.json` (array of release objects ordered newest-first; imported directly by the Webapp's Version Badge & Changelog Modal)

Every entry in `src/data/changelog.json` MUST include: `version`, `releaseDate`, `copBaseline`, `calculationImpact`, `summary`, `added`, `changed`, `fixed`, and `removed` (use empty array `[]` when a category has no items).

## Mandatory 6-Step Pre-Commit Release Checklist

Execute in strict order for every update:

1. **Bump SemVer** in `package.json` (`PATCH` for fixes/tweaks, `MINOR` for new modules/features, `MAJOR` for breaking milestones).
2. **Prepend release entry** to `src/data/changelog.json`, explicitly documenting `added`, `changed`, `fixed`, and `removed` items plus `calculationImpact`.
3. **Sync `README.md`** using the bundled script (copied into repo `scripts/sync_release.mjs`):
   ```bash
   node scripts/sync_release.mjs
   ```
   The script verifies `package.json` matches `changelog.json[0].version` and updates `<!-- AUTO-VERSION-START -->...<!-- AUTO-VERSION-END -->` and `<!-- AUTO-CHANGELOG-START -->...<!-- AUTO-CHANGELOG-END -->` in `README.md`.
4. **Verify tests and static production build**:
   ```bash
   npm run test && npm run build
   ```
5. **Commit with Conventional Commits** (`feat(...)`, `fix(...)`, `refactor(...)`, `chore(release): vX.Y.Z`) and push to `main`.
6. **Tag the release** (`git tag -a vX.Y.Z -m "Release vX.Y.Z"` and `git push origin vX.Y.Z`) so GitHub Actions triggers static deployment to GitHub Pages.

## Bundled Resources

- `scripts/sync_release.mjs`: Validates version consistency between `package.json` and `src/data/changelog.json`, and updates `README.md` version badge & recent changelog section cleanly.
- `templates/deploy-gh-pages.yml`: GitHub Actions workflow template for Vitest + Vite static build + GitHub Pages deployment (zero Supabase/backend).
