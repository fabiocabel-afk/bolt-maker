// Servidor local e navegador para os testes. Precisa do Chrome em /usr/bin/google-chrome (ou variável CHROME).
import p from 'puppeteer-core';import http from 'http';import fs from 'fs';
const T={html:'text/html',js:'text/javascript',png:'image/png',webp:'image/webp',woff2:'font/woff2',json:'application/json',webmanifest:'application/manifest+json'};
export const srv=http.createServer((q,r)=>{let f=decodeURIComponent(q.url.split('?')[0]);if(f.endsWith('/'))f+='index.html';const a='dist'+f;if(!fs.existsSync(a)){r.writeHead(404);return r.end()}r.writeHead(200,{'content-type':T[a.split('.').pop()]||'text/plain','cache-control':'no-store'});r.end(fs.readFileSync(a))}).listen(8124);
export const URL_='http://localhost:8124/bolt-maker/';
export const br=await p.launch({executablePath:process.env.CHROME||'/usr/bin/google-chrome',args:['--no-sandbox','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist'],protocolTimeout:400000});
export const errs=[],wait=ms=>new Promise(r=>setTimeout(r,ms));
export const pronto=g=>g.waitForSelector('body.ready',{timeout:60000,polling:200});
export async function page(w=360,h=780,mob=true){const g=await br.newPage();await g.setViewport({width:w,height:h,isMobile:mob,hasTouch:mob,deviceScaleFactor:1});g.on('pageerror',e=>errs.push('ERRO '+e.message));g.on('console',m=>{if(m.type()==='error')errs.push('console '+m.text())});await g.evaluateOnNewDocument(()=>{window.__TESTE=1});await g.goto(URL_);await pronto(g);return g}
export const fim=async(b=0)=>{await br.close();srv.close();process.exit(b?1:0)};
