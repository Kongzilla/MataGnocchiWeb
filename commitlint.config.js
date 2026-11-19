// Conventional Commits, checked on every commit by lefthook (commit-msg).
// Old history ("Milestone 4e: ...") is not rewritten; this applies from now on.
// Merge, revert and fixup!/squash! messages are ignored by commitlint's defaults.
export default {
  extends: ['@commitlint/config-conventional'],
  rules: {
    // The types listed in CLAUDE.md (config-conventional also allows ci, style, revert).
    'type-enum': [2, 'always', ['feat', 'fix', 'refactor', 'test', 'docs', 'chore', 'build', 'perf']],
    // Scope is optional, but if present it must be one of the code areas.
    'scope-enum': [2, 'always', ['sim', 'render', 'ui', 'app', 'gallery', 'spec', 'build', 'deps']],
    'header-max-length': [2, 'always', 72],
    // config-conventional caps body and footer lines at 100 chars; long lines
    // (URLs, quoted spec rules) are fine here.
    'body-max-line-length': [0],
    'footer-max-line-length': [0],
  },
};
