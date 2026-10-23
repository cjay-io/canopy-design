#!/usr/bin/env bash
# Installs and tests canopy-design. Safe to run more than once.
set -euo pipefail

cd "$(dirname "${BASH_SOURCE[0]}")/.."

# The repo requires Node >=22 (package.json engines) and pnpm 11.3.0 (packageManager).
NEEDED_NODE_MAJOR=22
CURRENT_NODE_MAJOR="$(node -e 'console.log(process.versions.node.split(".")[0])' 2>/dev/null || echo 0)"

if [ "${CURRENT_NODE_MAJOR}" -lt "${NEEDED_NODE_MAJOR}" ]; then
  echo "Node ${CURRENT_NODE_MAJOR} found, need >=${NEEDED_NODE_MAJOR}. Installing Node 22 with n..."
  npm install -g n@11.0.0
  export N_PREFIX="${N_PREFIX:-$HOME/.n}"
  export PATH="${N_PREFIX}/bin:${PATH}"
  n 22
  hash -r
fi

echo "Node: $(node --version)"

corepack enable
corepack prepare pnpm@11.3.0 --activate

pnpm install --frozen-lockfile

pnpm typecheck
pnpm test
pnpm build
