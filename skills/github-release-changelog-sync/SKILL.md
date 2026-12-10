---
name: github-release-changelog-sync
description: Enforce disciplined GitHub-only static Webapp releases with no backend/Supabase, mandatory SemVer updates, in-app changelog tracking (added, changed, fixed, removed), mandatory per-release bilingual PDF User Manual rebuild and sync, automatic README.md synchronization, automated test/build verification, and GitHub Pages CI/CD deployment. Use before committing or releasing any update to a GitHub-hosted Webapp project.
---

# GitHub Release, Changelog, User Manual & README Sync Workflow

Follow this mandatory release protocol for every update committed to GitHub. Never push a feature, optimization, fix, or removal without updating the version, structured changelog, bilingual User Manual PDF (when the project maintains one), and `README.md`.

## Single Source of Truth Architecture

Maintain version, release history, and documentation in synchronized files:
- `package.json` (`version`: SemVer `X.Y.Z`)
- `src/data/changelog.json` (array of release objects ordered newest-first; imported directly by the Webapp's Version Badge & Changelog Modal)
- `public/HKStructViz-User-Manual-v<X.Y.Z>.pdf` (rebuilt directly from `package.json`, `src/data/changelog.json`, and `src/data/workedExamples.snapshot.json` via `npm run build:manual`, with stale older-version PDFs removed)

Every entry in `src/data/changelog.json` MUST include: `version`, `releaseDate`, `copBaseline`, `calculationImpact`, `summary`, `added`, `changed`, `fixed`, and `removed` (use empty array `[]` when a category has no items).

## Mandatory 7-Step Pre-Commit Release Checklist

Execute in strict order for every update:

1. **Bump SemVer** in `package.json` (`PATCH` for fixes/tweaks, `MINOR` for new modules/features, `MAJOR` for breaking milestones).
2. **Prepend release entry** to `src/data/changelog.json`, explicitly documenting `added`, `changed`, `fixed`, and `removed` items plus `calculationImpact`.
3. **Rebuild & sync the Bilingual User Manual PDF** (required on EVERY version update):
   ```bash
   npm run build:manual
   ```
   This regenerates `src/data/workedExamples.snapshot.json` from the live solvers (updating `solverVersion` to match `package.json`), compiles the bilingual Traditional Chinese + English Typst manual to `public/HKStructViz-User-Manual-vX.Y.Z.pdf`, and deletes any stale older-version `HKStructViz-User-Manual-v*.pdf` files. Ensure the top-right header download button dynamically references `package.json`'s version so it never drifts.
4. **Run release sync validator & update `README.md`** using `scripts/sync_release.mjs`:
   ```bash
   node scripts/sync_release.mjs
   ```
   The script enforces:
   - `package.json` version matches `src/data/changelog.json[0].version`
   - `public/HKStructViz-User-Manual-vX.Y.Z.pdf` exists (> 10 KB) and no stale older manual PDFs remain in `public/`
   - `src/data/workedExamples.snapshot.json` `solverVersion` matches `X.Y.Z`
   - Bounded `<!-- AUTO-VERSION-START -->`, `<!-- AUTO-MANUAL-START -->`, and `<!-- AUTO-CHANGELOG-START -->` blocks in `README.md` are updated cleanly.
5. **Verify tests, startup budget, and static production build**:
   ```bash
   npm run test && npm run build
   ```
6. **Commit with Conventional Commits** (`feat(...)`, `fix(...)`, `refactor(...)`, `chore(release): vX.Y.Z`) and push to `main`.
7. **Tag the release** (`git tag -a vX.Y.Z -m "Release vX.Y.Z"` and `git push origin vX.Y.Z`) so GitHub Actions triggers static deployment to GitHub Pages, and verify the live manual PDF link returns HTTP 200.

## Bundled Resources

- `scripts/sync_release.mjs`: Validates version consistency between `package.json`, `src/data/changelog.json`, `src/data/workedExamples.snapshot.json`, and `public/HKStructViz-User-Manual-v<version>.pdf`, and updates `README.md` version badge, manual link, & recent changelog section cleanly.
- `templates/deploy-gh-pages.yml`: GitHub Actions workflow template for Vitest + Vite static build + GitHub Pages deployment (zero Supabase/backend).
