# Contributing to Canopy

Thanks for helping. Canopy is a React design system, so every change is judged by how it looks, how it reads to a screen reader, and whether it stays app-neutral.

## Before you start

- Open an issue for anything larger than a small fix, so we can agree on the shape before you build it.
- Read the [rules for building on Canopy](README.md#rules-for-building-on-canopy) and the [charter](docs/charter.md).

## Set up

You need Node 22 or later and pnpm (the version is pinned in `package.json`; `corepack enable` picks it up).

```sh
pnpm install
pnpm storybook   # every component, with brand, theme and density in the toolbar
pnpm test
pnpm typecheck
pnpm build && pnpm check:pack
```

Browser tests run in headless Chromium, capped at 2 workers by default. Raise the cap on a bigger CI runner with `VITEST_BROWSER_WORKERS=<n>`. If a shared host hits browser timeouts or worker-start errors, run one worker with no file parallelism:

```sh
VITEST_BROWSER_WORKERS=1 pnpm test
```

## Branches and pull requests

Canopy uses git-flow ([docs/branching.md](docs/branching.md)). Branch from `develop` and open your pull request against `develop`.

A pull request should:

- keep components app-neutral: no app names, copy or features;
- take every accent tint from `--cn-accent`, never a hard-coded color;
- keep `tokens.json` and `styles/tokens.css` in step (`test/tokens.test.ts` checks this);
- stay accessible as drawn: real buttons, links and inputs, labels on icon-only buttons, and 4.5:1 text contrast;
- update the component's story in `stories/`, and `README.md` when the catalog, rules or recipes change;
- pass `pnpm typecheck`, `pnpm test`, `pnpm build`, `pnpm check:pack` and `pnpm storybook:build`.
- add a new component's packed-export check as its own file in `scripts/pack-checks/` (see its README); do not edit `scripts/pack-check.mjs`.

## License

By contributing, you agree that your contribution is licensed under the [MIT License](LICENSE).
