cd "$(dirname "$0")/.." && npx esbuild testes/geo.mjs --bundle --platform=node --format=esm --outfile=testes/_g.mjs --external:manifold-3d --log-level=error && node testes/_g.mjs
