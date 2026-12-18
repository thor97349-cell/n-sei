import type { Lesson } from "../types";
import { code, daily, h, ol, p, snippet, table, tip, ul, warn } from "../dsl";
import { atLeast, cssRule, has, labelled, source, withAttr, withText } from "../checks";
import { diagnose } from "../diagnostics";

const cssPrimeirosPassos: Lesson = {
  slug: "css-primeiros-passos",
  title: "Bônus: primeiros passos em CSS",
  description: "Cores, fontes e tamanhos: dê cara ao seu HTML.",
  minutes: 13,
  goals: [
    "Entender a sintaxe do CSS",
    "Selecionar elementos por tag, classe e id",
    "Mudar cores, fontes e tamanhos",
  ],
  content: [
    p('Você já tem as paredes da casa (HTML). Agora vamos pintar! **CSS** (*Cascading Style Sheets*, "folhas de estilo em cascata") é a linguagem que define a aparência da página.'),
    h("A sintaxe"),
    snippet(`seletor {
  propriedade: valor;
  outra-propriedade: valor;
}

/* Exemplo: todos os <h1> ficam vermelhos e centralizados */
h1 {
  color: red;
  text-align: center;
}`),
    ul(
      '**Seletor**: quem vai ser estilizado (`h1`, `.cartao`, `#topo`).',
      '**Propriedade**: o que muda (`color`, `font-size`…).',
      '**Valor**: como fica (`red`, `20px`…).',
      'Cada linha termina com **ponto e vírgula** e tudo fica entre **chaves**.',
      'Comentários em CSS são `/* assim */`.',
    ),
    h("Onde escrever o CSS"),
    table(
      ["Jeito", "Exemplo", "Quando usar"],
      ['Arquivo separado', '`<link rel="stylesheet" href="estilo.css">`', '**O melhor**: um CSS para o site todo.'],
      ['Tag `<style>` no head', '`<style> h1 { color: red; } </style>`', 'Página única, testes, exercícios.'],
      ['Atributo `style`', '`<p style="color: red">`', 'Evite: mistura estilo com conteúdo.'],
    ),
    h("Seletores básicos"),
    code(`<style>
  p { color: #555; }              /* toda tag <p> */
  .destaque { color: #c0392b; }   /* todo elemento com class="destaque" */
  #aviso { font-weight: bold; }   /* o elemento com id="aviso" */
</style>

<p>Parágrafo normal.</p>
<p class="destaque">Parágrafo com a classe destaque.</p>
<p id="aviso">Parágrafo com o id aviso.</p>`),
    p('Ponto `.` para classe, cerquilha `#` para id, nada para tag. Lembra da aula de div e span? É aqui que `class` e `id` ganham vida.'),
    h("Cores"),
    p('Você pode escrever cores de alguns jeitos:'),
    code(`<style>
  .nome  { color: tomato; }               /* nome em inglês */
  .hexa  { color: #2e86de; }              /* hexadecimal */
  .rgb   { color: rgb(39, 174, 96); }     /* vermelho, verde, azul (0 a 255) */
  .fundo { background-color: #fff3cd; padding: 4px; }
</style>
<p class="nome">Cor pelo nome</p>
<p class="hexa">Cor em hexadecimal</p>
<p class="rgb">Cor em RGB</p>
<p class="fundo">Fundo amarelinho</p>`),
    tip('Para escolher cores, pesquise "color picker" no Google: aparece um seletor que dá o código hexadecimal na hora.'),
    h("Texto e fontes"),
    table(
      ["Propriedade", "Exemplo", "O que faz"],
      ['`font-family`', '`Arial, sans-serif`', 'A fonte (com alternativas)'],
      ['`font-size`', '`18px` ou `1.2rem`', 'Tamanho'],
      ['`font-weight`', '`bold` ou `700`', 'Grossura'],
      ['`text-align`', '`center`', 'Alinhamento'],
      ['`line-height`', '`1.6`', 'Espaço entre as linhas'],
      ['`text-decoration`', '`none`', 'Tira o sublinhado dos links'],
    ),
    daily("Dando cara à padaria", 'Com poucas linhas, a página da padaria ganha identidade:'),
    code(`<style>
  body {
    font-family: Georgia, serif;
    background-color: #fdf6ec;
    color: #4a3520;
    line-height: 1.6;
  }
  h1 { color: #c0392b; text-align: center; }
  .preco { color: #27ae60; font-weight: bold; }
  a { color: #c0392b; }
</style>

<h1>Padaria Pão Quente</h1>
<p>Pão francês: <span class="preco">R$ 0,90</span> a unidade.</p>
<p><a href="#">Peça pelo WhatsApp</a></p>`),
    h("Por que “cascata”?"),
    p('Quando duas regras mexem na mesma coisa, ganha a **mais específica** (id ganha de classe, que ganha de tag) e, empatando, a que vem **por último**. E muitas propriedades (como cor e fonte) são **herdadas**: definiu no `body`, vale para tudo dentro dele.'),
    warn('Esqueceu um `;` ou uma `}`? O CSS ignora a regra quebrada **em silêncio**, igual ao HTML. Se um estilo não funcionou, confira a pontuação.'),
  ],
  recap: [
    '`seletor { propriedade: valor; }`',
    'Tag: `p`; classe: `.nome`; id: `#nome`.',
    '`color`, `background-color`, `font-family`, `font-size`, `text-align`.',
    'O melhor lugar para o CSS é um arquivo separado ligado com `<link>`.',
  ],
  quiz: [
    {
      question: 'Como selecionar no CSS todos os elementos com `class="botao"`?',
      options: ["`botao { }`", "`.botao { }`", "`#botao { }`", "`class=botao { }`"],
      answer: 1,
      explain: 'O ponto indica classe.',
      why: ['Sem nada na frente, o CSS procuraria uma tag `<botao>`, que nem existe.', undefined, '`#` é para id.', 'Não é assim que se escreve um seletor.'],
    },
    {
      question: "Qual propriedade muda a cor do **texto**?",
      options: ["`background-color`", "`font-color`", "`color`", "`text-color`"],
      answer: 2,
      explain: 'É só `color`.',
      why: ['Essa muda a cor do **fundo**.', 'Parece lógico, mas não existe.', undefined, 'Também não existe.'],
    },
    {
      question: "Qual é o melhor lugar para o CSS de um site com várias páginas?",
      options: [
        "No atributo `style` de cada tag",
        "Numa tag `<style>` em cada página",
        "Num arquivo `.css` ligado com `<link>` em todas as páginas",
        "Dentro do `<title>`",
      ],
      answer: 2,
      explain: 'Um arquivo só: muda uma vez, muda o site todo.',
      why: ['Teria que repetir os estilos em cada tag. Um pesadelo para manter.', 'Teria que copiar o mesmo CSS em cada página.', undefined, 'O `<title>` é só o nome da aba.'],
    },
    {
      question: "O que está errado em `h1 { color: red font-size: 30px; }`?",
      options: ["Faltou `;` depois de `red`", "`red` deveria estar entre aspas", "Faltou o `#` antes do h1", "Nada"],
      answer: 0,
      explain: 'Cada declaração termina com `;`. Sem ele, o navegador lê "red font-size: 30px" como um valor só, e ignora.',
      why: [undefined, 'Nomes de cor não levam aspas.', '`#` é para id; para tag, não vai nada.', 'Tem um erro de pontuação aí.'],
    },
  ],
  exercise: {
    title: "Pinte a página",
    task: [
      'Na tag `<style>`, escreva regras para:',
      '`body`: uma `font-family` e uma `background-color`.',
      '`h1`: uma `color`.',
      '`.destaque` (classe): uma `background-color`.',
      'E use `class="destaque"` em algum elemento do HTML.',
    ],
    starter: `<style>

</style>

<h1>Sorveteria Gelato</h1>
<p>Mais de 30 sabores artesanais.</p>
<p>Sabor do mês: pistache com chocolate branco!</p>
`,
    checks: [
      { label: "body com font-family", test: cssRule(/^body$/i, "font-family"), fail: 'Escreva `body { font-family: Arial, sans-serif; }` dentro do `<style>`.' },
      { label: "body com background-color", test: cssRule(/^body$/i, "background-color"), fail: 'No `body`, adicione `background-color: #fef6e4;` (ou outra cor).' },
      { label: "h1 com color", test: cssRule(/^h1$/i, "color"), fail: 'Crie `h1 { color: #e84393; }`.' },
      { label: ".destaque com background-color", test: cssRule(/^\.destaque$/i, "background-color"), fail: 'Crie `.destaque { background-color: #ffeaa7; }`. Não esqueça do ponto antes do nome!' },
      { label: 'Algum elemento com class="destaque"', test: has(".destaque"), fail: 'Coloque `class="destaque"` em algum elemento, por exemplo no último `<p>`.' },
    ],
    hints: [
      'Cada regra: `seletor { propriedade: valor; }`',
      'Para usar a classe: `<p class="destaque">Sabor do mês…</p>`',
    ],
    solution: `<style>
  body {
    font-family: Arial, sans-serif;
    background-color: #fef6e4;
  }
  h1 { color: #e84393; }
  .destaque { background-color: #ffeaa7; padding: 4px; }
</style>

<h1>Sorveteria Gelato</h1>
<p>Mais de 30 sabores artesanais.</p>
<p class="destaque">Sabor do mês: pistache com chocolate branco!</p>`,
  },
};

const cssCaixas: Lesson = {
  slug: "css-caixas-e-flexbox",
  title: "Bônus: caixas e flexbox",
  description: "Espaçamento, bordas, cantos arredondados e elementos lado a lado.",
  minutes: 14,
  goals: [
    "Entender o modelo de caixa (margin, border, padding)",
    "Fazer cartões com bordas e sombras",
    "Colocar elementos lado a lado com flexbox",
  ],
  content: [
    h("Tudo é uma caixa"),
    p('Para o CSS, todo elemento é uma caixa com quatro camadas:'),
    daily("Um quadro na parede", 'A **foto** é o conteúdo. O **paspatur** (aquela borda de papel em volta da foto) é o `padding`. A **moldura** é a `border`. E o **espaço até o próximo quadro** na parede é a `margin`.'),
    code(`<style>
  .caixa {
    background-color: #dbeafe;  /* fundo: vai até a borda */
    padding: 20px;              /* espaço DENTRO, entre o texto e a borda */
    border: 4px solid #1e40af;  /* a moldura: grossura, estilo, cor */
    margin: 24px;               /* espaço FORA, até os vizinhos */
  }
</style>
<div class="caixa">Conteúdo</div>
<div class="caixa">Outra caixa</div>`),
    table(
      ["Propriedade", "Exemplo", "O que faz"],
      ['`padding`', '`16px`', 'Espaço interno'],
      ['`border`', '`1px solid #ccc`', 'Borda: grossura, estilo (`solid`, `dashed`, `dotted`) e cor'],
      ['`margin`', '`16px`', 'Espaço externo'],
      ['`border-radius`', '`12px`', 'Cantos arredondados (`50%` vira círculo)'],
      ['`box-shadow`', '`0 2px 8px rgba(0,0,0,.15)`', 'Sombra'],
      ['`width` / `max-width`', '`300px` / `100%`', 'Largura / largura máxima'],
    ),
    tip('Valores com 2, 3 ou 4 números: `padding: 10px 20px` = 10 em cima e embaixo, 20 nas laterais. `margin: 0 auto` = centraliza um bloco que tem largura definida.'),
    h("Lado a lado: flexbox"),
    p('Blocos ficam um embaixo do outro. Para colocá-los **lado a lado**, use `display: flex` no elemento **pai**:'),
    code(`<style>
  .linha {
    display: flex;      /* os filhos ficam lado a lado */
    gap: 12px;          /* espaço entre eles */
  }
  .linha div { background: #fde68a; padding: 12px; border-radius: 8px; }
</style>
<div class="linha">
  <div>Um</div>
  <div>Dois</div>
  <div>Três</div>
</div>`),
    table(
      ["Propriedade (no pai)", "O que faz"],
      ['`display: flex`', 'Liga o flexbox: filhos lado a lado'],
      ['`gap: 12px`', 'Espaço entre os filhos'],
      ['`justify-content`', 'Distribui na horizontal: `center`, `space-between`, `flex-end`'],
      ['`align-items`', 'Alinha na vertical: `center`, `flex-start`, `stretch`'],
      ['`flex-wrap: wrap`', 'Quebra para a linha de baixo quando não cabe (essencial no celular!)'],
    ),
    h("Juntando tudo: menu e cartões"),
    code(`<style>
  body { font-family: sans-serif; margin: 0; background: #f8fafc; }
  nav {
    display: flex;
    justify-content: space-between;
    align-items: center;
    padding: 12px 20px;
    background: #1e293b;
  }
  nav a { color: white; text-decoration: none; margin-left: 16px; }
  .logo { color: #fbbf24; font-weight: bold; margin: 0; }
  .cartoes { display: flex; flex-wrap: wrap; gap: 16px; padding: 20px; }
  .cartao {
    flex: 1 1 140px;          /* cresce, encolhe, largura base 140px */
    background: white;
    padding: 16px;
    border-radius: 12px;
    box-shadow: 0 2px 8px rgba(0, 0, 0, 0.1);
  }
</style>

<nav>
  <p class="logo">Café&amp;Cia</p>
  <div><a href="#">Cardápio</a><a href="#">Contato</a></div>
</nav>
<div class="cartoes">
  <div class="cartao"><h3>Expresso</h3><p>R$ 6,00</p></div>
  <div class="cartao"><h3>Cappuccino</h3><p>R$ 9,00</p></div>
  <div class="cartao"><h3>Pão de queijo</h3><p>R$ 5,00</p></div>
</div>`),
    p('Com `flex-wrap: wrap`, os cartões descem para a linha de baixo quando a tela é estreita, como num celular. Experimente diminuir a largura da janela!'),
    h("Para onde ir agora"),
    ul(
      '**Mais CSS**: Grid (layouts em grade), media queries (estilos diferentes por tamanho de tela), animações.',
      '**JavaScript**: para dar comportamento, como abrir um menu, validar um CPF ou buscar dados.',
      '**Pratique**: refaça sites que você usa, como o cardápio do seu restaurante favorito.',
    ),
    warn('Não tente decorar todas as propriedades do CSS: ninguém sabe todas de cabeça! Profissionais pesquisam o tempo todo. O site **MDN Web Docs** (em português) é a melhor referência.'),
  ],
  recap: [
    'Caixa: conteúdo → `padding` → `border` → `margin`.',
    '`border-radius` arredonda; `box-shadow` dá sombra.',
    '`display: flex` no pai coloca os filhos lado a lado; `gap` dá espaço.',
    '`flex-wrap: wrap` deixa quebrar linha no celular.',
  ],
  quiz: [
    {
      question: "Qual propriedade dá espaço **entre o texto e a borda** de uma caixa?",
      options: ["`margin`", "`padding`", "`gap`", "`border`"],
      answer: 1,
      explain: '`padding` é o espaço interno, o paspatur do quadro.',
      why: ['`margin` é o espaço **fora** da borda.', undefined, '`gap` é o espaço entre os filhos de um flex.', '`border` é a própria borda.'],
    },
    {
      question: "Como deixar três `<div>` lado a lado?",
      options: [
        "`display: flex` em cada uma",
        "`display: flex` na `<div>` pai que contém as três",
        "`float: side`",
        "Colocar todas na mesma linha do código",
      ],
      answer: 1,
      explain: 'O flex vai no **pai**: ele organiza os filhos.',
      why: ['O flex nos filhos organizaria o que tem **dentro** de cada um.', undefined, 'Esse valor não existe.', 'O navegador ignora a quebra de linha do código; os blocos continuam um embaixo do outro.'],
    },
    {
      question: "Como fazer uma imagem de perfil redonda?",
      options: ["`border-radius: 50%`", "`border: round`", "`shape: circle`", "`radius: 100`"],
      answer: 0,
      explain: 'Com `border-radius: 50%`, uma imagem quadrada vira um círculo.',
      why: [undefined, 'Esse valor não existe.', 'Essa propriedade não existe.', 'Essa propriedade não existe.'],
    },
    {
      question: "Os cartões ficam espremidos numa linha só no celular. O que adicionar no pai?",
      options: ["`flex-wrap: wrap`", "`gap: 0`", "`display: block`", "`margin: auto`"],
      answer: 0,
      explain: 'Com `wrap`, o que não cabe desce para a próxima linha.',
      why: [undefined, 'Tirar o espaço deixa ainda mais espremido.', 'Isso desliga o flex: tudo fica um embaixo do outro, sempre, inclusive no computador.', 'Não resolve a quebra de linha.'],
    },
  ],
  exercise: {
    title: "Vitrine em cartões",
    task: [
      'Estilize a vitrine:',
      '`.cartoes`: `display: flex` e um `gap`.',
      '`.cartao`: `padding`, `border-radius` e uma `border` **ou** `box-shadow`.',
      'Adicione um **terceiro** cartão no HTML.',
    ],
    starter: `<style>
  body { font-family: sans-serif; background: #f1f5f9; }

</style>

<div class="cartoes">
  <div class="cartao">
    <h3>Camiseta</h3>
    <p>R$ 49,90</p>
  </div>
  <div class="cartao">
    <h3>Boné</h3>
    <p>R$ 39,90</p>
  </div>
</div>
`,
    checks: [
      { label: ".cartoes com display: flex", test: cssRule(/^\.cartoes$/i, "display", /^flex$/i), fail: 'Escreva `.cartoes { display: flex; }`.' },
      { label: ".cartoes com gap", test: cssRule(/^\.cartoes$/i, "gap"), fail: 'Adicione `gap: 16px;` na regra `.cartoes`.' },
      { label: ".cartao com padding", test: cssRule(/^\.cartao$/i, "padding"), fail: 'Crie `.cartao { padding: 16px; }`.' },
      { label: ".cartao com border-radius", test: cssRule(/^\.cartao$/i, "border-radius"), fail: 'Adicione `border-radius: 12px;` em `.cartao`.' },
      { label: ".cartao com border ou box-shadow", test: (ctx) => cssRule(/^\.cartao$/i, "border")(ctx) || cssRule(/^\.cartao$/i, "box-shadow")(ctx), fail: 'Adicione `border: 1px solid #ccc;` ou `box-shadow: 0 2px 8px rgba(0,0,0,.1);` em `.cartao`.' },
      { label: "3 cartões", test: atLeast(".cartoes > .cartao", 3), fail: 'Copie um dos `<div class="cartao">…</div>` e cole logo depois, **dentro** do `.cartoes`.' },
    ],
    hints: [
      'Regras: `.cartoes { display: flex; gap: 16px; }` e `.cartao { padding: 16px; border-radius: 12px; … }`',
      'Atenção à diferença: `.cartoes` (o pai, plural) e `.cartao` (cada um).',
    ],
    solution: `<style>
  body { font-family: sans-serif; background: #f1f5f9; }
  .cartoes { display: flex; flex-wrap: wrap; gap: 16px; }
  .cartao {
    background: white;
    padding: 16px;
    border-radius: 12px;
    box-shadow: 0 2px 8px rgba(0, 0, 0, 0.1);
  }
</style>

<div class="cartoes">
  <div class="cartao">
    <h3>Camiseta</h3>
    <p>R$ 49,90</p>
  </div>
  <div class="cartao">
    <h3>Boné</h3>
    <p>R$ 39,90</p>
  </div>
  <div class="cartao">
    <h3>Caneca</h3>
    <p>R$ 29,90</p>
  </div>
</div>`,
  },
};

const projetoFinal: Lesson = {
  slug: "projeto-final",
  title: "Projeto final: o site de um pequeno negócio",
  description: "Junte tudo o que aprendeu e construa uma página completa, do zero.",
  minutes: 40,
  goals: [
    "Planejar uma página antes de escrever",
    "Usar estrutura, texto, links, imagens, listas, tabela e formulário juntos",
    "Publicar o seu site de graça",
  ],
  content: [
    p('Chegou a hora! Você vai criar a página de um pequeno negócio: pode ser a padaria do bairro, a barbearia de um amigo, o brechó da sua tia, ou um negócio inventado. Esse projeto já pode ir para o seu **portfólio**.'),
    h("1. Planeje antes de codar"),
    ol(
      '**Escolha o negócio** e invente os detalhes: nome, endereço, horários, produtos.',
      '**Rascunhe no papel**: o que vai no topo, no meio e no rodapé.',
      '**Escreva o conteúdo** (textos, preços) antes do código. É mais fácil marcar um texto pronto.',
      '**Só então** abra o editor.',
    ),
    h("2. O que a página precisa ter"),
    table(
      ["Parte", "O que usar", "Aula"],
      ['Esqueleto', '`<!DOCTYPE>`, `lang`, `charset`, `viewport`', 'Estrutura'],
      ['Head', '`<title>` + meta description', 'SEO'],
      ['Topo', '`<header>` com `<h1>` e `<nav>` com links para as seções', 'Semântica e links'],
      ['Sobre', '`<section>` com texto e uma imagem com `alt`', 'Imagens'],
      ['Produtos', 'Uma lista (`<ul>` ou `<ol>`)', 'Listas'],
      ['Horários', 'Uma `<table>` com cabeçalho', 'Tabelas'],
      ['Contato', 'Um formulário com labels e botão', 'Formulários'],
      ['Rodapé', '`<footer>` com © e link de WhatsApp ou telefone', 'Links'],
    ),
    h("3. Um esqueleto para começar"),
    snippet(`<header>
  <h1>Nome do negócio</h1>
  <nav>
    <a href="#sobre">Sobre</a>
    <a href="#produtos">Produtos</a>
    <a href="#horarios">Horários</a>
    <a href="#contato">Contato</a>
  </nav>
</header>

<main>
  <section id="sobre">…</section>
  <section id="produtos">…</section>
  <section id="horarios">…</section>
  <section id="contato">…</section>
</main>

<footer>…</footer>`),
    tip('Faça uma parte de cada vez e olhe o resultado. Não tente escrever tudo de uma vez e só testar no final: os erros se acumulam.'),
    h("4. Publicando de graça"),
    p('Quando terminar, monte a pasta no seu computador (com o `index.html` e a pasta `imagens/`) e coloque na internet:'),
    ul(
      '**Netlify Drop** (`app.netlify.com/drop`): arraste a pasta para a página e pronto, ganha um endereço na hora.',
      '**GitHub Pages**: crie uma conta no GitHub, um repositório, envie os arquivos e ative o Pages nas configurações. É o mais usado por quem está aprendendo a programar.',
      '**Domínio próprio** (`.com.br`): registre no Registro.br (cerca de R$ 40 por ano) e aponte para o Netlify ou GitHub Pages.',
    ),
    daily("Seu primeiro cliente", 'Muito negócio pequeno ainda não tem site, só Instagram. Com o que você aprendeu aqui (e mais um pouco de CSS), dá para fazer uma página simples e bonita para eles. É assim que muita gente começa a carreira!'),
  ],
  recap: [
    'Planeje e escreva o conteúdo antes do código.',
    'Use cada tag pelo seu significado.',
    'Teste aos poucos, parte por parte.',
    'Netlify Drop e GitHub Pages publicam de graça.',
  ],
  quiz: [
    {
      question: "Revisão: qual estrutura está correta para o topo de um site?",
      options: [
        "`<head><h1>Loja</h1><nav>…</nav></head>`",
        "`<header><h1>Loja</h1><nav>…</nav></header>`",
        "`<top><h1>Loja</h1></top>`",
        "`<title><h1>Loja</h1></title>`",
      ],
      answer: 1,
      explain: '`<header>` é o topo visível; `<head>` é a parte invisível com informações.',
      why: ['Cuidado: `<head>` (invisível) não é `<header>` (topo da página)!', undefined, '`<top>` não existe.', 'O `<title>` só aceita texto e aparece na aba.'],
    },
    {
      question: "Revisão: o que falta em `<img src=\"loja.jpg\">`?",
      options: ["`</img>`", "`alt`", "`href`", "Nada"],
      answer: 1,
      explain: 'Toda imagem precisa de texto alternativo.',
      why: ['`<img>` não tem fechamento.', undefined, '`href` é de link.', 'Falta o `alt`!'],
    },
    {
      question: "Revisão: um link no menu que leva até a seção `<section id=\"contato\">`:",
      options: ['`<a href="contato">`', '`<a href="#contato">`', '`<a id="#contato">`', '`<a href="contato.html#">`'],
      answer: 1,
      explain: '`#` + o id da seção.',
      why: ['Sem `#`, o navegador procura um arquivo chamado "contato".', undefined, 'O `id` não leva a lugar nenhum; o destino vai no `href`.', 'Isso procuraria outro arquivo.'],
    },
    {
      question: "Revisão: horário de funcionamento por dia da semana fica melhor em:",
      options: ["Uma `<table>`", "Vários `<br>`", "Um `<pre>`", "Uma `<nav>`"],
      answer: 0,
      explain: 'Dia × horário é um dado de linhas e colunas.',
      why: [undefined, 'Funcionaria visualmente, mas sem estrutura.', 'O `<pre>` só mantém espaços, não dá estrutura.', 'A `<nav>` é para links de navegação.'],
    },
    {
      question: "Revisão: o que deixa um formulário acessível?",
      options: [
        "Placeholder em todos os campos",
        "Um `<label>` ligado a cada campo",
        "Campos coloridos",
        "Muitos campos obrigatórios",
      ],
      answer: 1,
      explain: 'O label diz ao leitor de tela o que é cada campo, e aumenta a área de clique.',
      why: ['Placeholder some ao digitar e não substitui o label.', undefined, 'Cores ajudam, mas não informam o que é o campo.', 'Isso não tem a ver com acessibilidade.'],
    },
  ],
  exercise: {
    title: "A página completa",
    task: [
      'Construa a página do seu negócio. A correção confere cada requisito da tabela da aula:',
      'Esqueleto completo com `lang`, `charset`, `viewport`, `<title>` e meta description.',
      '`<header>` com `<h1>` e `<nav>` com pelo menos 3 links para seções da página (`#…`).',
      '`<main>` com pelo menos 3 `<section>`, e os ids batendo com os links do menu.',
      'Uma imagem com `alt`, uma lista com 3+ itens e uma tabela com cabeçalho.',
      'Um formulário com label em todos os campos e um botão.',
      '`<footer>` com © e um link de WhatsApp (`wa.me`) ou telefone (`tel:`).',
      'E nenhum erro no corretor!',
    ],
    starter: `<!DOCTYPE html>
<html lang="pt-BR">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title></title>
</head>
<body>

</body>
</html>
`,
    checks: [
      { label: "Esqueleto: DOCTYPE, lang, charset e viewport", test: (ctx) => source(/<!doctype html>/i)(ctx) && withAttr("html", "lang")(ctx) && has("meta[charset]")(ctx) && has('meta[name="viewport"]')(ctx), fail: 'Confira o esqueleto: `<!DOCTYPE html>`, `<html lang="pt-BR">`, `<meta charset="UTF-8">` e a meta viewport.' },
      { label: "Title e meta description", test: (ctx) => withText("title")(ctx) && withAttr('meta[name="description"]', "content")(ctx), fail: 'Preencha o `<title>` e adicione `<meta name="description" content="…">`.' },
      { label: "<header> com <h1>", test: has("header h1"), fail: 'Coloque o `<h1>` dentro de um `<header>`.' },
      { label: "<nav> com 3+ links internos (#)", test: atLeast('nav a[href^="#"]', 3), fail: 'O `<nav>` precisa de pelo menos 3 links como `<a href="#sobre">Sobre</a>`.' },
      {
        label: "Todo link do menu leva a um id que existe",
        test: ({ doc }) => {
          const links = Array.from(doc.querySelectorAll('nav a[href^="#"]'));
          return links.length >= 3 && links.every((a) => {
            const id = decodeURIComponent((a.getAttribute("href") ?? "").slice(1));
            return id === "" || doc.getElementById(id) !== null;
          });
        },
        fail: 'Algum link do menu aponta para um id que não existe. Se o link é `#produtos`, precisa existir `id="produtos"` (por exemplo, numa `<section>`).',
      },
      { label: "<main> com 3+ <section>", test: atLeast("main section", 3), fail: 'Dentro do `<main>`, crie pelo menos três `<section>`.' },
      { label: "Imagem com alt", test: ({ doc }) => { const i = Array.from(doc.querySelectorAll("img")); return i.length > 0 && i.every((img) => (img.getAttribute("alt") ?? "").trim() !== "" && img.getAttribute("src")); }, fail: 'Coloque pelo menos uma `<img src="…" alt="…">`, e toda imagem precisa de `alt`. Pode usar `imagens/padaria.svg`, `imagens/pao.svg` ou `imagens/logo.svg`.' },
      { label: "Lista com 3+ itens", test: atLeast("ul > li, ol > li", 3), fail: 'Crie uma lista (`<ul>` ou `<ol>`) com pelo menos três `<li>`, como os produtos ou serviços.' },
      { label: "Tabela com cabeçalho <th>", test: (ctx) => has("table th")(ctx) && has("table td")(ctx), fail: 'Crie uma tabela (por exemplo, dos horários) com `<th>` no cabeçalho e `<td>` nos dados.' },
      { label: "Formulário com labels e botão", test: (ctx) => labelled("form input:not([type=submit]):not([type=hidden]), form textarea, form select")(ctx) && (has("form button")(ctx) || has("form input[type=submit]")(ctx)), fail: 'Crie um `<form>` com campos, cada um com seu `<label>` ligado, e um `<button>`.' },
      { label: "<footer> com © e WhatsApp ou telefone", test: (ctx) => withText("footer", /©/)(ctx) && has('footer a[href*="wa.me"], footer a[href^="tel:"]')(ctx), fail: 'No `<footer>`, coloque `&copy;` e um link `https://wa.me/55…` ou `tel:…`.' },
      { label: "Nenhum erro no corretor", test: ({ src }) => diagnose(src).every((d) => d.severity !== "error"), fail: 'O corretor encontrou erros (em vermelho, embaixo do editor). Conserte-os para concluir.' },
    ],
    hints: [
      'Use o esqueleto da aula: header → main com as sections → footer. Depois vá preenchendo cada section.',
      'Os ids das sections precisam ser iguais aos links do menu, sem o `#`: `href="#horarios"` ↔ `id="horarios"`.',
      'Trave numa parte? Volte na aula daquele assunto: está tudo lá.',
    ],
    solution: `<!DOCTYPE html>
<html lang="pt-BR">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Padaria Pão Quente — Pães artesanais em Belo Horizonte</title>
  <meta name="description" content="Pão francês a cada 30 minutos, bolos caseiros e café. Rua das Flores, 123, Centro de BH.">
  <style>
    body { font-family: Georgia, serif; margin: 0; background: #fdf6ec; color: #4a3520; line-height: 1.6; }
    header { background: #c0392b; color: #fff; padding: 16px 24px; }
    header h1 { margin: 0; }
    nav a { color: #fbe3b2; margin-right: 16px; }
    main { max-width: 720px; margin: 0 auto; padding: 0 16px; }
    table, th, td { border: 1px solid #d6c3a5; border-collapse: collapse; padding: 6px 12px; }
    footer { text-align: center; padding: 24px; background: #4a3520; color: #fbe3b2; }
    footer a { color: #fff; }
  </style>
</head>
<body>
  <header>
    <h1>Padaria Pão Quente</h1>
    <nav>
      <a href="#sobre">Sobre</a>
      <a href="#produtos">Produtos</a>
      <a href="#horarios">Horários</a>
      <a href="#contato">Contato</a>
    </nav>
  </header>

  <main>
    <section id="sobre">
      <h2>Sobre nós</h2>
      <img src="imagens/padaria.svg" alt="Fachada da padaria com toldo listrado vermelho e branco" width="240">
      <p>Desde 1998 fazendo pão quentinho para o bairro, com receitas da família.</p>
    </section>

    <section id="produtos">
      <h2>Produtos</h2>
      <ul>
        <li>Pão francês — R$ 0,90</li>
        <li>Bolo de cenoura — R$ 25,00</li>
        <li>Pão de queijo — R$ 3,50</li>
      </ul>
    </section>

    <section id="horarios">
      <h2>Horários</h2>
      <table>
        <thead>
          <tr><th>Dia</th><th>Horário</th></tr>
        </thead>
        <tbody>
          <tr><td>Segunda a sexta</td><td>6h às 20h</td></tr>
          <tr><td>Sábado</td><td>6h às 14h</td></tr>
          <tr><td>Domingo</td><td>Fechado</td></tr>
        </tbody>
      </table>
    </section>

    <section id="contato">
      <h2>Encomendas</h2>
      <form>
        <p>
          <label for="nome">Nome</label><br>
          <input id="nome" name="nome" required>
        </p>
        <p>
          <label for="pedido">O que você quer encomendar?</label><br>
          <textarea id="pedido" name="pedido" rows="3" required></textarea>
        </p>
        <button type="submit">Enviar encomenda</button>
      </form>
    </section>
  </main>

  <footer>
    <p><a href="https://wa.me/5531999990000">Peça pelo WhatsApp</a></p>
    <p>&copy; 2026 Padaria Pão Quente — Rua das Flores, 123, Centro, Belo Horizonte</p>
  </footer>
</body>
</html>`,
  },
};

export const cssBonus: Lesson[] = [cssPrimeirosPassos, cssCaixas];
export const projeto: Lesson[] = [projetoFinal];
