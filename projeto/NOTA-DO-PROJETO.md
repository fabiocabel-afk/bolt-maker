# BoltMaker: nota do projeto

Leia este arquivo inteiro antes de mexer em qualquer coisa. Ele existe para uma conversa nova com o Claude entender o projeto sem depender da anterior.

## O que é

Aplicativo web (PWA) em português que cria **parafusos, porcas e arruelas em 3D** pelas medidas de norma e gera as **imagens para catálogo**: vários ângulos, desenho com medidas e ficha do produto. A pessoa não modela nada: escolhe modelo, medida e acabamento.

Nasceu do ProductMaker (modelador 3D do mesmo dono, repositório `fabiocabel-afk/product-maker`), que segue em outra conversa. Os dois são **independentes**: o motor foi copiado, e mudar um não muda o outro. Não altere o repositório do ProductMaker a partir daqui.

Versão atual: 1.0.0 (31/12/2026). "BoltMaker" é um nome provisório: para trocar, edite `config.json`.

## O que o dono pediu, nas palavras do pedido

- Um aplicativo exclusivo para criar parafusos, arruelas e porcas do começo ao fim, e gerar imagens em ângulos.
- Ele já tem outro app de catálogo de parafusos, feito com o Gemini, em que criar cada item é muito difícil. **Vai compartilhar esse catálogo** (onde preenche informações e medidas) para ser corrigido ou integrado.
- **Vai mandar a foto da bancada**: um almoxarifado bem envelhecido, que deve ser o cenário das imagens.

## O que falta, na ordem provável

1. **Bancada do almoxarifado envelhecido**, a partir da foto. Hoje existe uma provisória ("Almoxarifado", chapa de aço), em `src/motor/cena.js` (`BENCH`, `LIGHT`, `room`) com textura em `src/motor/tex.js`.
2. **Receber o catálogo antigo**: ver o formato, decidir entre importar os itens ou integrar. O caminho de entrada de dados é `limpa()` em `src/main.js`; cada item precisa pelo menos de `mod`, `bit` e `p.l`.
3. Ideias ainda não pedidas: gerar as imagens de várias peças de uma vez, folha com várias peças, vídeo girando (o ProductMaker já tem), mais modelos, marcação na cabeça (8.8), rosca fina.

## Como o dono trabalha

- Fala português do Brasil, muitas vezes por ditado, e usa um Samsung S24. Respostas em português simples, sem jargão. Ele não é da área de mecânica.
- Quer entregas completas e **testadas antes de publicar**. Erro de salvamento é gravíssimo.
- Ideia nova: responder com orientação e uma pergunta de aprovação; aprovado, construir, testar, publicar, conferir no ar e explicar, com os limites ditos com honestidade.
- Padrões de todos os apps dele: roxo `#642a90` como cor principal; ícones próprios e sólidos, sem emoji; cartões compridos, um por linha; o botão voltar do celular fecha uma etapa por vez e só no fim pergunta se quer sair; aviso de versão nova com "Atualizar agora" e versão visível embaixo; imagem de prévia ao compartilhar o link (Open Graph).
- Publicar no GitHub só com autorização dele para este repositório. A permissão dada ao ProductMaker não vale automaticamente aqui.

## Pastas

Na raiz do repositório fica o **site pronto** (o que o GitHub Pages mostra). O código que se edita fica em `projeto/`.

| Onde | O que é |
|---|---|
| `config.json` | nome, versão e endereço do site |
| `src/tabelas.js` | medidas por norma. Corrigir uma medida é só aqui |
| `src/pecas.js` | os 35 modelos (`MOD`), os campos de cada aba (`ABAS`) e as formas extras (flange, broca, porcas e arruelas especiais) |
| `src/montar.js` | acabamentos (`ACAB`), posições (`POSES`), ângulos do catálogo (`ANG`), acompanhantes e apoio na mesa |
| `src/desenho.js` | desenho com medidas, ficha, nome automático e zip |
| `src/main.js` | a tela, o histórico, o salvamento, as imagens e a atualização |
| `src/guarda.js` | catálogo no aparelho (IndexedDB `boltmaker`, tabela `pecas`) |
| `src/motor/` | cópia do motor do ProductMaker 1.22.0. As mudanças feitas aqui estão marcadas com "BoltMaker" |
| `pub/` | ícones, fontes, prévia e `modelos.webp` (miniaturas dos modelos, na ordem de `MOD`) |

## Como a peça é guardada

`{ t, mod, bit, p, ac, mat, kit, pose, cen, nome, meu, cod, ficha }`: tipo, modelo, medida, medidas em **milímetros**, acabamento, material, acompanhantes, posição, cenário, nome, se o nome foi escolhido pela pessoa, código e dados da ficha. Parafuso: eixo Z, apoio da cabeça em z = 0 e ponta em z = -l; na cabeça escareada, o topo é z = 0. Tudo o que vem de arquivo passa por `limpa()`. **Campos novos precisam entrar em `limpa()`**, senão somem ao reabrir.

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

Testado na entrega: 378 combinações de modelo e medida (2014 verificações), 69 verificações de tela em 360 x 780, atualização de versão e abertura sem internet. **Não testado no S24 real.**

## Medidas: o que foi conferido

Conferidas no todo ou em parte em fontes da internet (Böllhoff, fasten.it, McMaster, Fabory, Westfield): DIN 934, ISO 4032, DIN 985, DIN 6923, DIN 6921, DIN 1587, DIN 935, DIN 315, DIN 571, DIN 127, DIN 9021, DIN 7981 e DIN 7504-K.

**Ainda sem conferência externa**, escritas de conhecimento geral: DIN 933/931 (altura da cabeça), DIN 912, ISO 7380, DIN 7991, DIN 7985, DIN 965, DIN 84, DIN 603, DIN 913, DIN 439, DIN 557, DIN 6334, DIN 125, DIN 6797, DIN 6796, DIN 436, DIN 7982, DIN 7505 (madeira) e as medidas em polegada (ASME). Conferir com o catálogo do dono ou do fornecedor antes de publicar como dado oficial.

Aproximações de propósito: tamanho do Phillips, perfil da rosca de chapa e madeira, canais da broca, curva da calota e das asas da borboleta. M10, M12 e M14 têm chave diferente na DIN (17, 19, 22) e na ISO (16, 18, 21): por isso há dois modelos.

## Cuidados

- Desenho pesado do 3D só acontece quando algo muda (`desenha`). `aoVivo` usa qualidade de rascunho enquanto a pessoa arrasta.
- A cabeça entra 0,02 mm no corpo, para nunca sobrar um vão invisível que quebraria o STL.
- As imagens trocam a posição da peça só durante a foto (`poseT`) e devolvem no fim, inclusive em erro.
- Os endereços da imagem de prévia são absolutos: se o repositório não se chamar `bolt-maker`, mude `endereco` em `config.json`, monte de novo e publique.
