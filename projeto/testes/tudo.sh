# Roda tudo. Uso: bash testes/tudo.sh   (uns 5 minutos; precisa do Chrome)
set -e; cd "$(dirname "$0")/.."; node build.mjs; node --check dist/bolt-maker/app.js; bash testes/geo.sh; node testes/tela.mjs; node testes/salvar.mjs; node testes/atualiza.mjs
