# CONTINUATION

Start here if picking this up.

1. Read PRD.md, then PROGRESS.md.
2. `git fetch origin && git checkout feat/december-exe-overlord-release` (branch: feat/december-exe-overlord-release).
3. Set identity locally (see CLAUDE.md) before any commit.
4. Open a PR manually at https://github.com/nitishdotdev/december-exe/pull/new/feat/december-exe-overlord-release (automated PR creation returned 403).
5. Priority order: licensed music embeds (P0), artwork refinement (P0), greeting creator (P1), midnight cinematics (P1), Preview Magic (P1), attendance backend (P2).
6. For each milestone: verify in a headless browser, commit, push, update PROGRESS.md and CHANGELOG.md.
7. Preview deploys: use Vercel create_deployment with gitSource (org nitishdotdev, repo december-exe, ref branch, sha). Decide with the owner whether to disable Vercel Authentication on previews before sharing.
