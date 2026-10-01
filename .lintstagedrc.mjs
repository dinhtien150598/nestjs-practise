/**
 * lint-staged — run the repo's linters on staged files only (pre-commit hook).
 *
 * lint-staged globs match against staged paths, so this complements — never
 * replaces — the full-repo `pnpm lint` / `pnpm format:check` gates in CI.
 *
 * `oxlint --fix` auto-fixes safe issues; anything unfixed still fails the
 * hook, matching the zero-warning gate in FEATURES.md.
 */
export default {
  '*.{ts,tsx,mts,cts}': ['prettier --write', 'oxlint --type-aware --fix'],
  '*.{js,mjs,cjs}': ['prettier --write'],
  '*.{json,md,yml,yaml}': ['prettier --write'],
};
