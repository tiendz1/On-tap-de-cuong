---
name: release-version
description: >-
  Use this skill whenever bumping the version, updating the changelog, or
  preparing a new release commit/deploy for the Ôn Đề Cương web app.
---

# Release & Versioning Workflow (Ôn Đề Cương)

Follow these steps whenever shipping a new feature, UI update, or bugfix release.

## 1. Classify the SemVer Bump
- **Patch (`x.y.Z`)**: Bug fixes, CSS tweaks, copy/typo fixes, performance polish.
- **Minor (`x.Y.0`)**: New user-facing features, new settings/controls, notable UI improvements, mobile parity upgrades.
- **Major (`X.0.0`)**: Full visual/architectural redesign or breaking storage/route changes.

## 2. Bump `package.json` Version
Run the matching npm script (updates `package.json` and `package-lock.json` without creating stray git tags):
- `npm run version:patch`
- `npm run version:minor`
- `npm run version:major`

## 3. Update `src/version.ts`
1. Update the fallback string in `APP_VERSION` to match the new `package.json` version.
2. Prepend a new entry to the top of `APP_CHANGELOG` with:
   - `version`: exact `'X.Y.Z'` string
   - `date`: current date in `'YYYY-MM-DD'` format
   - `title`: concise Vietnamese summary of the release
   - `highlights`: 2–4 concrete bullet points of user-visible changes
3. Verify `APP_CREDITS` remains intact.

## 4. Sync Service Worker Cache (Only When Static Shell/Assets Changed)
- If icons, `manifest.webmanifest`, `index.html`, or offline caching logic changed, bump the cache name constant in `public/sw.js` (e.g., `v4` → `v5`) so installed PWAs refresh cleanly.

## 5. Verify Build & UI
1. Run `npm run build` (`tsc -b && vite build`) and confirm 0 TypeScript/Vite errors.
2. Confirm the footer badge and `Cài đặt → Giới thiệu` display the exact new `vX.Y.Z`, build date, commit hash, and changelog entry.
3. If the user asks to commit/push, use a clean versioned commit message such as `release: vX.Y.Z - <short summary>`.
