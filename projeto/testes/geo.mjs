import Module from 'manifold-3d';import fs from 'fs';import * as G from '../src/motor/geo.js';import * as P from '../src/pecas.js';
G.initGeo(await Module());P.registra();let ok=0,bad=0;const T=(n,c,x)=>{c?ok++:(bad++,console.log('FALHA',n,JSON.stringify(x)))};let mx=0,cont=0;
for(const m in P.MOD)for(const x of P.bitolas(m)){const M=P.MOD[m],p=P.medidas(m,x.b),t={parafuso:'pf',porca:'pc',arruela:'ar'}[M.t],n={id:'a',t,p,pos:[0,0,0],rot:[0,0,0]},t0=performance.now();let e;try{e=G.evalNode(n,1)}catch(q){T(m+x.b,0,String(q.stack).slice(0,300));continue}const ms=performance.now()-t0;mx=Math.max(mx,ms);cont++;const b=e.m.boundingBox(),s=b.max.map((v,i)=>v-b.min[i]),pecas=G.pedacosDe(e.m);
 T(m+' '+x.b+' avisos',!e.warn.length,[e.warn,p]);T(m+' '+x.b+' inteiro',e.m.volume()>0&&pecas===1,pecas);T(m+x.b+' números',Object.values(p).every(v=>typeof v!=='number'||Number.isFinite(v)),p);
 const q=(a,c,t=.12)=>Math.abs(a-c)<t;if(M.t==='parafuso'){const esc=p.cab==='esc',L=-b.min[2];T(m+x.b+' comprimento',q(L,p.l),[L,p.l]);if(p.cab!=='nenhuma'&&!esc)T(m+x.b+' cabeça',q(b.max[2],p.hk+(p.pes!=='nao'?p.ph:0),.2),[b.max[2],p.hk]);T(m+x.b+' largura',q(s[0],Math.max(p.cab==='nenhuma'?0:p.hs,p.fd,p.d),.15),[s,p.hs,p.fd])}
 if(M.t==='porca'&&p.mp!=='borb'){T(m+x.b+' altura',q(s[2],p.z),[s,p.z]);T(m+x.b+' largura',q(s[0],Math.max(p.s,p.fd),.15),[s,p.s])}if(p.mp==='borb')T(m+x.b+' asas',q(s[0],p.la,.2)&&q(s[2],p.ha,.2),[s,p.la,p.ha]);
 if(M.t==='arruela'){T(m+x.b+' fora',q(s[0],p.de,.15),[s,p.de]);const f=G.scoped(()=>e.m.volume());T(m+x.b+' furo aberto',e.m.genus()===(p.ma==='pressao'?0:1),e.m.genus())}
}
// passagem entre peças da mesma medida
for(const b of['M6','M10','M16']){const p=P.medidas('sextDIN',b),n=P.medidas('p934',b),a=P.medidas('a125',b);T('furo da arruela passa '+b,a.di>p.d);T('porca maior que o parafuso '+b,n.d+n.fg>p.d)}
T('DIN x ISO M10',P.medidas('sextDIN','M10').hs===17&&P.medidas('sextISO','M10').hs===16);T('DIN x ISO M12',P.medidas('p934','M12').s===19&&P.medidas('p4032','M12').s===18);
// gravação na cabeça: sai uma peça só, com menos metal e sem passar da altura
for(const[m,b]of[['sextDIN','M4'],['sextDIN','M12'],['sextPar','M24'],['sextDIN','1/2"'],['flange','M10']]){const p=P.medidas(m,b),f=q=>G.evalNode({id:'g',t:'pf',p:q,pos:[0,0,0],rot:[0,0,0]},1),a=f(p).m,va=a.volume(),za=a.boundingBox().max[2],t0=performance.now(),e=f({...p,gv:['QWERTY-9','A2-70']});T('grava '+m+b,e.m.volume()<va&&va-e.m.volume()<va*.02&&!e.warn.length&&G.pedacosDe(e.m)===1&&Math.abs(e.m.boundingBox().max[2]-za)<.001,[va,e.m.volume(),e.warn]);mx=Math.max(mx,performance.now()-t0)}
T('todas as letras',[...'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789.-'].every(c=>P.limpaMarca(c)===c));T('letra estranha sai',P.limpaMarca('<b>8.8ç')==='B8.8'&&P.limpaMarca(5)===''&&P.limpaMarca('constructor')==='CONSTRUCTO');
console.log(cont,'peças;',ok,'ok',bad,'falhas; mais lenta',Math.round(mx),'ms');
