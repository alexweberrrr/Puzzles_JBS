#!/bin/sh
# Roda um script TypeScript do projeto direto no Node.
export NODE_OPTIONS="--experimental-strip-types --no-warnings --import $(pwd)/scripts/resolver.mjs"
exec node "$@"
