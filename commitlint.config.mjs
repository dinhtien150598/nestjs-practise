/**
 * commitlint — enforce Conventional Commits on `git commit` (commit-msg hook).
 *
 * The repo's history is already conventional (`feat(p12): ...`), so this makes
 * the convention a contract instead of a habit.
 *
 * `body-max-line-length` is relaxed: commit bodies here paste prose and
 * Vietnamese text where a 100-column limit buys nothing.
 */
export default {
  extends: ['@commitlint/config-conventional'],
  rules: {
    'body-max-line-length': [0],
  },
};
