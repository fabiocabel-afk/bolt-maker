# BoltMaker: nota do projeto

Leia este arquivo inteiro antes de mexer em qualquer coisa. Ele existe para uma conversa nova com o Claude entender o projeto sem depender da anterior.

## O que é

Aplicativo web (PWA) em português que cria **parafusos, porcas e arruelas em 3D** pelas medidas de norma e gera as **imagens para catálogo**: vários ângulos, desenho com medidas e ficha do produto. A pessoa não modela nada: escolhe modelo, medida e acabamento.

Nasceu do ProductMaker (modelador 3D do mesmo dono, repositório `fabiocabel-afk/product-maker`), que segue em outra conversa. Os dois são **independentes**: o motor foi copiado, e mudar um não muda o outro. Não altere o repositório do ProductMaker a partir daqui.

Versão atual: 1.14.0 (02/01/2027). "BoltMaker" é um nome provisório: para trocar, edite `config.json`.

## O que o dono pediu, nas palavras do pedido

- Um aplicativo exclusivo para criar parafusos, arruelas e porcas do começo ao fim, e gerar imagens em ângulos.
- Ele já tem outro app de catálogo de parafusos, feito com o Gemini, em que criar cada item é muito difícil. **Vai compartilhar esse catálogo** (onde preenche informações e medidas) para ser corrigido ou integrado.
- Bancada de almoxarifado bem envelhecida como cenário. Mandou 13 imagens de referência (a maioria parece feita por IA): madeira gasta, cavacos, prateleiras desfocadas, metal com linhas de torno, "STEEL 8.8" gravado.
- O app precisa criar **qualquer tipo de parafuso**: medida, altura, cabeça, pescoço, conexão, ponta; com ficha técnica no fim.
- Os exemplos ficam sempre presentes. Quem altera um exemplo salva como projeto novo.
- Quer o **catálogo em PDF** (escolher itens e ordem, bem estilizado) e o **material técnico para enviar à produção**. O app antigo só guarda 3 fotos e medidas digitadas à mão, e exporta o PDF.
- O cunhado trabalha na fábrica dessas peças. Duas são pretas e sem nome certo: uma esfera com sextavado e rosca (parece pino esférico) e uma esfera oca com haste (parece o soquete dela). Nome, medidas e tratamento a confirmar com ele.

## O que falta, na ordem provável

1. Feito na 1.1.0 e na 1.3.0: nove ambientes em foto (imagens de IA que ele mandou), superfícies que combinam, fundo infinito com qualquer superfície, balcão de vidro e folha de projeto com o desenho da peça. Ideias deixadas de fora: lápis, caneta e objetos em volta; quinas gastas; trocar por fotos reais.
2. Feito na 1.2.0: **montagem por trechos** (aba Especiais). Falta trocar as medidas provisórias do pino esférico, do soquete e da haste pelas reais. Ainda não há peças dobradas (gancho, grampo em U), ponta de broca nos trechos, nem raio de concordância entre trechos.
3. Feito na 1.5.0: exemplos fixos e projetos, botão Novo modelo, nome sugerido pelas escolhas e nome próprio para acabamento.
   Feito na 1.7.0: construção por etapas com a grade; cavidades, furos e gravação livre em qualquer peça. Falta: gravação em cabeça abaulada, esférica ou na lateral (a letra precisa seguir a curva); raio de concordância entre trechos.
4. Desenho técnico em PDF: **feito na 1.9.0** (`src/tecnico.js`). O dono pediu visual bem moderno, nada de moldura e legenda antigas: não voltar a isso. Tolerâncias: quem define é a fábrica.
5. Catálogo em PDF: **feito na 1.9.0** (`src/catalogo.js`), com escolha, ordem e três tamanhos de página. Falta ver o app antigo dele para comparar.
6. **Receber o catálogo antigo**: ver o formato, decidir entre importar os itens ou integrar. O caminho de entrada de dados é `limpa()` em `src/main.js`; cada item precisa pelo menos de `mod`, `bit` e `p.l`.
7. Ideias ainda não pedidas: gerar as imagens de várias peças de uma vez, vídeo girando (o ProductMaker já tem), rosca fina, quinas gastas.

Regras da 1.7.0:
- **Foto de outra peça nos PDFs**: `fotoPdf()` troca `q` e devolve na mesma volta do código, sem `await` no meio. Não pôr `await` ali: o salvamento automático poderia gravar a peça errada. As fotos dos PDFs saem sem marcas de uso e com a luz Estúdio claro, para o catálogo ficar parelho.
- **Dados da empresa** ficam em `localStorage` (`boltmaker-empresa`) e vão junto no arquivo do catálogo. Ordem e escolha do PDF: `boltmaker-catpdf`.
- **Catálogo montado pela pessoa** (1.14.0): três lugares: Exemplos, Meus projetos e Catálogo (abas da tela Peças). `src/cat.js` guarda em `localStorage['boltmaker-catalogo']` `{ v, atual, L: [{ itens: [{ k: 'p'+id | 'e'+exemplo, cod, cen }], lay, med, sel, cen, titulo, frase }] }`, pronto para vários catálogos. Só referência: o PDF usa sempre a última versão SALVA. Toda mudança passa por `mudaC()` (relê, grava, confere). Começa vazio. Exemplo ganha ID no catálogo. A cópia de segurança leva `catalogo` e `chaves` (ids antigos, para religar). Onde a seção de baixo fala em `cp`, `cp.cen` e `cp.cens`, hoje é `CT`.
- **Páginas do PDF** (1.14.0): `src/paginas.js`, cinco modelos (`LAY`): ficha 2, compacta 5, grade 12, mini 25, tabela 12. `medidasCat()` decide as medidas (principais, todas, escolho). Miniaturas em `pub/paginas.webp`, refeitas por `testes/paginas.mjs`. Sem empresa configurada sai a marca do app, roxo e verde; nunca inventar empresa, nem em exemplos.
- **Imprimir** (1.14.0): no computador imprime o próprio PDF; no celular, uma imagem por folha (`imprime()`).
- **Catálogo com 3 fotos e cenário** (1.13.0): `TRES` em `montar.js` diz os três ângulos de cada tipo (três faces, lado, topo). No topo, parafuso e peça especial ficam EM PÉ (`cabeca`, apoio `cima`): deitados, a vista de cima mostra o lado outra vez. O ângulo antigo `cima` da peça especial saiu. `catalogo.js`: 2 por página é a ficha técnica (painel escuro com as fotos à esquerda), inspirada no catálogo antigo dele. `tira()` faz a foto (com `cen` sai com o cenário; sem, transparente) e `sobreCor()` monta. Cenário em `cp.cen` (todas) e `cp.cens` (por peça); não muda o cenário salvo nas peças.
- **Cores da empresa** (1.13.0): `src/paleta.js` tira as cores do logo; `emp.cor` principal, `emp.cor2` destaque, `emp.cor3` painel (vazias = automáticas), `emp.pal` cores do logo, `emp.mao` = a pessoa escolheu à mão (logo novo não troca). `previa()` usa o mesmo código do PDF, com as fotos guardadas.
- **Catálogo antigo** (`fabiocabel-afk/catalogo-tecnico`): fotos e medidas eram de demonstração, feitas por IA. Não são dados reais; não importar.
- **Exemplos** (1.12.0): `src/exemplos.js` tem 84, cada um com medida, comprimento e acabamento próprios; `MOD` ficou só como modelo de medidas. Um exemplo nunca herda nada da peça aberta, só o cenário (o dono reclamou de todos ficarem com o material da última peça). Proporção pedida: porcas = 2 × arruelas, parafusos = 2 × porcas. Ao mexer na lista, refazer as miniaturas: `node build.mjs && node testes/artes.mjs modelos && node build.mjs`.
- **Ver, editar e salvar** (1.11.0, pedido do dono: o salvamento automático dava a impressão de não estar trabalhando em um projeto). `meta.ed` = modo editar. No modo ver só existem Modelo, Ficha, Cenário e Imagens. Editar escreve num rascunho (`DB.ras`, outro banco, `boltmaker-rascunhos`), nunca na peça salva; só `efetiva()` grava a peça, relê, confere e então apaga o rascunho. Antes de trocar de peça por um toque da pessoa, chamar `larga()`; `troca()` sozinha não pergunta, mas o rascunho fica em Não terminadas. Cenário, posição e giro não contam como mudança. Não soltar nenhuma dessas regras: perder trabalho é o pior erro possível aqui.
- **ID das peças** (1.11.0): `src/codigo.js`. Começo por tipo, letra do formato, medida opcional e número em sequência por começo; a empresa muda tudo em Padrão dos IDs, ou copia de um ID que já usa. Guardado em `boltmaker-ids` e no arquivo do catálogo. ID já dado nunca muda sozinho.
- **Ordem das partes** (1.10.0): cabeça sempre no topo, ponta sempre no fim, pescoço nunca passa do corpo (`podeTrocar()`). O dono reclamou de o pescoço subir e a peça ficar "sem cabeça": não soltar isso.
- **Ligação** (1.10.0): papel `lig`, entre a cabeça e o pescoço. A forma `lig` adapta começo e final aos vizinhos (`adapta()`, `passagem()`); o resultado pronto vem em `medir()[i].t`, nunca ler `t.d` direto quando está em automático. No parafuso comum a distância é `hl` e a grossura `hd`.
- **Texto gravado** (1.10.0): `contaGrav()` é a única conta de tamanho; a tela e o sólido usam a mesma. Regra do dono: o número manda, letra maior no número é letra maior na peça, e a barra para no que cabe.
- **Medidas abre na lista das partes** (refeito na 1.8.0, o dono não gostou das etapas em faixa): `partesL()`, `lista()`, `navega()` em `main.js`. Cada linha tem o nome e, pequeno, em uma linha só com reticências, o que já foi escolhido; parte que ainda não existe aparece tracejada com um mais. O voltar do celular volta para a lista.
- **O papel de cada parte** (cabeça, flange, pescoço, corpo, rosca, ponta) vem de `papeis()` em `trechos.js`: o que está no topo é a cabeça. Parte nova entra por `lugar()`, sempre na ordem da cabeça para a ponta, nunca no fim da fila; `pa` guarda o que a pessoa disse que ela é. Parafuso comum vira peça por partes quando ganha uma parte a mais (`poeParte()`).
- **Novo modelo nasce sextavado, com corpo liso e rosca, em cor de metal**, sem herdar o acabamento da peça anterior.
- **Área de construção** (`obra`, `poeObra()`): Medidas abre numa grade, sem cenário (`S.setCena(null)`), e dá para olhar por baixo. O botão no título troca para o cenário e o app lembra. Nas outras abas, o cenário volta.
- **Furos** ficam em `q.p.fu` em qualquer tipo de peça (`FUR`, `corta()`, `fura()` em `trechos.js`); `corpoDe()` dá o contorno da peça comum. A chave só existe quando há furo.
- **Gravação** em `q.marca` (`limpaGrav()`, `letras()` em `pecas.js`): arco, círculo, linha ou cruz, cavada ou em relevo. `vao()` diz o raio já aberto no topo; o texto fica em volta.

Regras da 1.5.0: o app é para **qualquer empresa**, não só a do cunhado, e deve deixar criar peças que ainda não existem. Os exemplos moram no código (`src/exemplos.js`), nunca no banco: `meta.ex` marca um exemplo aberto e `meta.exk` diz qual. Tudo o que está no banco é projeto da pessoa. `gPf`, `gPc`, `gAr` e `tZero` são as peças simples de Novo modelo; `gPf`/`gPc`/`gAr` ficam no fim de `MOD` e fora das miniaturas. `nomeAuto()` monta o nome; `sugere()` evita dois iguais.

Regras da 1.4.1: o desfoque é gosto da pessoa (`desf` em `main.js`): com "Abrir no desfoque sugerido" marcado, cada ambiente traz o seu; mexer na barra desmarca e o número passa a valer em todos. `q.gira` (-180 a 180) gira a peça em volta dela mesma, sem levantar da mesa, e vale em todos os ângulos.

## Como o dono trabalha

- Fala português do Brasil, muitas vezes por ditado, e usa um Samsung S24. Respostas em português simples, sem jargão. Ele não é da área de mecânica.
- Quer entregas completas e **testadas antes de publicar**. Erro de salvamento é gravíssimo.
- Ideia nova: responder com orientação e uma pergunta de aprovação; aprovado, construir, testar, publicar, conferir no ar e explicar, com os limites ditos com honestidade.
- Padrões de todos os apps dele: roxo `#642a90` como cor principal; ícones próprios e sólidos, sem emoji; cartões compridos, um por linha; o botão voltar do celular fecha uma etapa por vez e só no fim pergunta se quer sair; aviso de versão nova com "Atualizar agora" e versão visível embaixo; imagem de prévia ao compartilhar o link (Open Graph).
- Em 31/12/2026 ele pediu para editar dentro deste repositório e autorizou a 1.1.0. Cada etapa nova: propor, ele aprova, construir, testar e publicar.

## Pastas

Na raiz do repositório fica o **site pronto** (o que o GitHub Pages mostra). O código que se edita fica em `projeto/`.

| Onde | O que é |
|---|---|
| `config.json` | nome, versão e endereço do site |
| `src/tabelas.js` | medidas por norma. Corrigir uma medida é só aqui |
| `src/pecas.js` | os 35 modelos de norma e os 7 especiais (`MOD`), os campos de cada aba (`ABAS`) e as formas extras (flange, broca, porcas e arruelas especiais) |
| `src/trechos.js` | peças por trechos: tipos de trecho (`TRE`), furos e encaixes (`FUR`), exemplos (`ESP`), formas, apoio na mesa, tabela e a conversão de um parafuso comum (`deParafuso`) |
| `src/montar.js` | acabamentos (`ACAB`), posições (`POSES`), ângulos do catálogo (`ANG`), acompanhantes e apoio na mesa |
| `src/desenho.js` | desenho com medidas, ficha, nome automático e zip |
| `src/main.js` | a tela, o histórico, o salvamento, as imagens e a atualização |
| `src/guarda.js` | catálogo no aparelho (IndexedDB `boltmaker`, tabela `pecas`) |
| `src/motor/` | cópia do motor do ProductMaker 1.22.0. As mudanças feitas aqui estão marcadas com "BoltMaker" |
| `src/motor/fundo.js` e `pub/amb-*.webp` | os ambientes (`AMB`), o desfoque e as cores de dia, tarde e noite (`DIA`). Fotos em resolução cheia, sem mesa e sem peça. O dono quer o lugar **reconhecível** por padrão: `d` é o desfoque de partida (0 a 100) de cada ambiente, e a barra fica na aba Ambiente. Ambiente novo: arquivo em `pub/`, linha em `AMB` e nome na lista de `src/sw.js` |
| `src/folha.js` | folha de projeto em tamanho de verdade (A4; A3 ou maior em peça comprida), uma só, com a ponta levantada. Nunca encolhe: em base pequena não aparece (`mede()` em `cena.js`) |
| `src/pdf.js` | gerador de PDF próprio, sem biblioteca: folha em mm com texto, traço e foto, que vira arquivo (`pdf()`) ou prévia (`tela()`). A fonte vai dentro (`pub/barlow-*.ttf`, tirada das woff2; se trocar uma, trocar a outra) |
| `src/tecnico.js` | desenho técnico em PDF, A4 ou A3: foto, medidas, vista de lado com cotas, cabeça, corte, rosca de perto, dados para preencher. Escalas só as de `ESC`. O que não cabe vai para a folha 2 |
| `src/catalogo.js` | catálogo em PDF: capa, índice com links, páginas por tipo, contracapa |
| `src/motor/vitrine.js` | balcão de vidro: peças simples em 3D embaixo, espelho da peça no vidro. Em base redonda ou retangular vira só uma placa de vidro |
| `pub/` | ícones, fontes, prévia e `modelos.webp` (miniaturas dos exemplos, na ordem de `EX`) |

## Como a peça é guardada

`{ t, mod, bit, p, ac, mat, us, marca, kit, pose, cen, nome, meu, cod, ficha }`: tipo, modelo, medida, medidas em **milímetros**, acabamento, material, acompanhantes, posição, cenário, nome, se o nome foi escolhido pela pessoa, código e dados da ficha. Peça especial (`t: 'especial'`): `p = { tr: [...], fu: [...] }`, sem medida de norma (`bit` vazio); `limpaTr()` confere tudo, e campo novo precisa estar em `p:` e em `f:` do tipo. Topo em z = 0 e uma face do sextavado virada para +X. O comprimento da esfera depende dos vizinhos (`medir`). Parafuso: eixo Z, apoio da cabeça em z = 0 e ponta em z = -l; na cabeça escareada, o topo é z = 0. `us` = marcas de uso (0 a 100); `marca` = letras da cabeça, `a` em cima e `b` embaixo; `cen.am` = ambiente (`inf` = fundo infinito, `calc` = luzes desfocadas), `cen.b` = superfície, `cen.fp` = folha de projeto na mesa, `cen.cv` = sujeira. Cenário sem `am` é de versão antiga e `limpaCen()` completa sem mudar a aparência. Peça da 1.0.0 abre com `us` 0 e sem letras. Tudo o que vem de arquivo passa por `limpa()`. **Campos novos precisam entrar em `limpa()`**, senão somem ao reabrir.

## Montar, testar e publicar

```
cd projeto
npm install
node build.mjs            # gera dist/bolt-maker
bash testes/tudo.sh       # precisa do Chrome (variável CHROME para outro caminho)
```

1. Aumente `versao` em `config.json` a cada publicação: é ela que dispara o aviso de atualização.
2. Se `MOD` mudou, rode `node testes/artes.mjs` e monte de novo. A ordem das miniaturas segue a ordem de `MOD`.
3. Copie o conteúdo de `dist/bolt-maker` para a raiz do repositório e o projeto para `projeto/` (sem `node_modules` e `dist`).
4. Confira `versao.json` no ar.

`bash testes/pacote.sh` monta o zip com a mesma organização do repositório. `node testes/desenhos.mjs` gera o desenho com medidas dos 35 modelos em `/tmp/des`, para conferir a olho. Não rode dois testes de tela ao mesmo tempo: usam a mesma porta (8124).

`node testes/olho.mjs pasta lista.json` gera imagens de conferência (peça, ângulo, cenário).

Testado na 1.14.0: 411 verificações na tela, 45 em salvar.mjs e 27 em catalogo.mjs. Na 1.12.0: 432 combinações de modelo e medida mais 622 montagens por trechos (3580 verificações), 396 verificações na tela e 45 em `testes/salvar.mjs` de tela em 360 x 780, atualização de versão e abertura sem internet. **Não testado no S24 real.**

## Medidas: o que foi conferido

Conferidas no todo ou em parte em fontes da internet (Böllhoff, fasten.it, McMaster, Fabory, Westfield): DIN 934, ISO 4032, DIN 985, DIN 6923, DIN 6921, DIN 1587, DIN 935, DIN 315, DIN 571, DIN 127, DIN 9021, DIN 7981 e DIN 7504-K.

**Ainda sem conferência externa**, escritas de conhecimento geral: DIN 933/931 (altura da cabeça), DIN 912, ISO 7380, DIN 7991, DIN 7985, DIN 965, DIN 84, DIN 603, DIN 913, DIN 439, DIN 557, DIN 6334, DIN 125, DIN 6797, DIN 6796, DIN 436, DIN 7982, DIN 7505 (madeira) e as medidas em polegada (ASME). Conferir com o catálogo do dono ou do fornecedor antes de publicar como dado oficial.

Aproximações de propósito: tamanho do Phillips, perfil da rosca de chapa e madeira, canais da broca, curva da calota e das asas da borboleta. M10, M12 e M14 têm chave diferente na DIN (17, 19, 22) e na ISO (16, 18, 21): por isso há dois modelos.

## Cuidados

- Desenho pesado do 3D só acontece quando algo muda (`desenha`). `aoVivo` usa qualidade de rascunho enquanto a pessoa arrasta.
- Com fundo em foto, a mesa e as prateleiras giram junto com o ângulo da foto (`ang`), para a borda da mesa sair sempre reta. A placa do fundo é desenhada por último, só onde a mesa não cobre.
- Textura nova precisa funcionar nos dois desenhos: ao vivo (`procedural`) e calculado (`TEXGL`). É a mesma fórmula, mas confira as duas imagens.
- A cabeça entra 0,02 mm no corpo, para nunca sobrar um vão invisível que quebraria o STL.
- As imagens trocam a posição da peça só durante a foto (`poseT`) e devolvem no fim, inclusive em erro.
- Os endereços da imagem de prévia são absolutos: se o repositório não se chamar `bolt-maker`, mude `endereco` em `config.json`, monte de novo e publique.
