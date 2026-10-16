# Branching

Canopy uses git-flow.

- `main` holds released versions. Each release is a tag `vX.Y.Z` on `main`, and the tag publishes the package.
- `develop` holds the next release.
- Work happens on `feature/<ticket>-<short-name>` branches from `develop`, merged back by pull request.
- A release is a pull request from `develop` to `main` that bumps `version` in `package.json`. Tag the merge commit.
- An urgent fix is a `hotfix/<short-name>` branch from `main`, merged into both `main` and `develop`.
