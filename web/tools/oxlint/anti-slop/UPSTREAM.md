# Anti-Slop Vendored Oxlint Plugin Provenance

- **Source repository:** Unknown (copied from local `install-anti-slop` skill bundle; upstream git metadata was not present in the installed skill directory)
- **Source commit / revision:** Unknown (recorded as unknown rather than guessing)
- **Copied on:** 2026-12-16 via `install-anti-slop/scripts/install.mjs`
- **Installed entry point:** `web/tools/oxlint/anti-slop/index.ts`
- **Installed paths:**
  - `web/tools/oxlint/anti-slop/index.ts`
  - `web/tools/oxlint/anti-slop/rules/`
  - `web/tools/oxlint/anti-slop/shared/`
  - `web/tools/oxlint/anti-slop/effect/` (copied by installer; not registered because `effect` is not a dependency of `web`)
  - `web/tools/oxlint/anti-slop/vendor/eslint-stylistic/` (`LICENSE` and `UPSTREAM.md` preserved verbatim)
- **Oxlint versions pinned in `web/package.json`:** `oxlint@1.98.0` and `@oxlint/plugins@1.98.0`
- **Intentional deviations:** None — copied assets are unmodified. Generic plugin configured in `web/oxlint.config.ts` with `dist/**` added to `ignorePatterns`.
