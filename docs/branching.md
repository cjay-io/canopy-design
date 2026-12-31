# Branching

Canopy uses git-flow.

- `main` holds released versions. Each release is a tag `vX.Y.Z` on `main`. Apps pin to these tags.
- `develop` holds the next release.
- Work happens on `feature/<ticket>-<short-name>` branches from `develop`, merged back by pull request.
- A release is a pull request from `develop` to `main` that bumps `version` in `package.json`. Merging it publishes that version to npm and tags the merge commit `vX.Y.Z` (`.github/workflows/publish.yml`).
- An urgent fix is a `hotfix/<short-name>` branch from `main`, merged into both `main` and `develop`.
- Only admins and the Aidelix release app can push or delete `main`, `develop`, `release/*` and release tags (repository rulesets). Everyone else works through pull requests. npm publishing runs only in the `npm-publish` environment, which admits `main`, `release/*` and release tags.
