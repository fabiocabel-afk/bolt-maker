// Monta o app em dist/bolt-maker. Nome, versão e endereço ficam em config.json.
import { build } from 'esbuild'; import fs from 'fs';
const C = JSON.parse(fs.readFileSync('config.json', 'utf8')), V = process.env.V || C.versao, out = 'dist/bolt-maker', troca = s => s.replaceAll('__VERSAO__', V).replaceAll('__URL__', C.endereco).replaceAll('__NOME__', C.nome);
if (!/^\d+\.\d+\.\d+$/.test(V) || !/^https:\/\/.+\/$/.test(C.endereco)) throw new Error('config.json: versão no formato 1.2.3 e endereço https terminando em barra');
fs.rmSync('dist', { recursive: true, force: true }); fs.mkdirSync(out, { recursive: true });
await build({ entryPoints: ['src/main.js'], bundle: true, minify: true, format: 'iife', target: ['es2022'], outfile: out + '/app.js', loader: { '.wasm': 'binary', '.webp': 'dataurl' }, define: { 'import.meta.url': 'document.baseURI' }, external: ['node:module'], legalComments: 'none', logLevel: 'error', plugins: [{ name: 'versao', setup(b) { b.onLoad({ filter: /src\/main\.js$/ }, a => ({ contents: troca(fs.readFileSync(a.path, 'utf8')), loader: 'js' })); } }] });
for (const f of ['index.html', 'sw.js']) fs.writeFileSync(out + '/' + f, troca(fs.readFileSync('src/' + f, 'utf8')));
fs.writeFileSync(out + '/manifest.webmanifest', JSON.stringify({ id: './', name: C.nome, short_name: C.nome, description: 'Parafusos, porcas e arruelas em 3D para catálogo.', lang: 'pt-BR', start_url: './', scope: './', display: 'standalone', background_color: '#642a90', theme_color: '#642a90', icons: [{ src: 'icon-192.png', sizes: '192x192', type: 'image/png' }, { src: 'icon-512.png', sizes: '512x512', type: 'image/png' }, { src: 'icon-mask.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' }] }, null, 1));
fs.writeFileSync(out + '/versao.json', JSON.stringify({ versao: V }) + '\n'); fs.writeFileSync(out + '/.nojekyll', '');
for (const f of fs.readdirSync('pub')) fs.copyFileSync('pub/' + f, out + '/' + f);
console.log(C.nome, V, '|', (fs.statSync(out + '/app.js').size / 1048576).toFixed(2), 'MB');
