import type { Lesson } from "../types";
import { code, daily, h, ol, p, snippet, table, tip, ul, warn } from "../dsl";
import { atLeast, has, source, withAttr, withText } from "../checks";

const oQueEHtml: Lesson = {
  slug: "o-que-e-html",
  title: "O que é HTML?",
  description: "Entenda o que é um site por dentro e escreva sua primeira linha de código.",
  minutes: 8,
  goals: [
    "Entender o que HTML, CSS e JavaScript fazem",
    "Saber o que significa a sigla HTML",
    "Escrever sua primeira tag",
  ],
  content: [
    p('Todo site que você visita — o Instagram no navegador, a página do seu banco, o cardápio de um restaurante — é, no fundo, um **arquivo de texto**. O navegador (Chrome, Edge, Safari, Firefox) lê esse texto e transforma em uma página bonita, com títulos, fotos e botões.'),
    p('Esse texto é escrito principalmente em três linguagens, que trabalham juntas:'),
    table(
      ["Linguagem", "O que faz", "Numa casa, seria…"],
      ["**HTML**", "A estrutura e o conteúdo: títulos, textos, imagens, links", "As paredes, portas e cômodos"],
      ["**CSS**", "A aparência: cores, fontes, tamanhos, posições", "A pintura, o piso e os móveis"],
      ["**JavaScript**", "O comportamento: o que acontece quando você clica, digita, rola", "A parte elétrica: luz, campainha, portão automático"],
    ),
    p('Neste curso você vai dominar o **HTML**, que é a base de tudo. Sem paredes, não adianta ter tinta nem tomada. E no final tem um bônus de CSS para deixar suas páginas bonitas.'),
    h("O que significa HTML?"),
    p('HTML é a sigla de **HyperText Markup Language**, ou "Linguagem de Marcação de Hipertexto". Parece complicado, mas são duas ideias simples:'),
    ul(
      '**Hipertexto** é texto com links: você clica numa palavra e vai para outra página. Foi isso que criou a "teia" da internet (a *web*).',
      '**Marcação** quer dizer que você *marca* pedaços do texto dizendo o que cada um é: "isto é um título", "isto é um parágrafo", "isto é uma imagem".',
    ),
    daily("Como o marca-texto do caderno", 'Lembra de estudar com marca-texto? Amarelo para títulos, verde para o que é importante. O HTML faz a mesma coisa, só que em vez de cores você usa **tags**, umas palavrinhas entre `<` e `>`.'),
    h("Sua primeira tag"),
    p('Veja o código abaixo e, logo embaixo, o que o navegador mostra:'),
    code(`<h1>Olá, mundo!</h1>`),
    p('Repare nas três partes:'),
    ul(
      '`<h1>` **abre** a marcação. O `h1` vem de *heading 1*, o título principal.',
      '`Olá, mundo!` é o **conteúdo**, o que aparece na tela.',
      '`</h1>` **fecha** a marcação. É igual à abertura, mas com uma barra `/` antes do nome.',
    ),
    p('Agora juntando um título com um parágrafo (`<p>`, de *paragraph*):'),
    code(`<h1>Padaria Pão Quente</h1>
<p>Pão francês saindo do forno a cada 30 minutos.</p>`),
    h("Como o navegador lê o seu código"),
    ol(
      'Você escreve o código num arquivo terminado em `.html`.',
      'O navegador lê o arquivo **de cima para baixo**, linha por linha.',
      'Para cada tag, ele decide como desenhar: título grande, parágrafo normal, imagem…',
      'O resultado é a página que você vê.',
    ),
    warn('HTML **não é uma linguagem de programação**: ele não faz contas nem toma decisões, só descreve o conteúdo. Mas é o primeiro passo de todo mundo que trabalha com web, inclusive programadores.'),
    tip('Quer espiar o HTML de qualquer site? No computador, clique com o botão direito numa página e escolha **"Exibir código-fonte"** (ou aperte `Ctrl + U`). Vai parecer um monte de coisa agora, mas daqui a algumas aulas você vai reconhecer muita coisa ali.'),
  ],
  recap: [
    'HTML cuida da **estrutura**, CSS da **aparência** e JavaScript do **comportamento**.',
    'Tags ficam entre `<` e `>`. A de fechamento tem uma barra: `</h1>`.',
    '`<h1>` é o título principal e `<p>` é um parágrafo.',
  ],
  quiz: [
    {
      question: "Qual é o papel do HTML numa página?",
      options: [
        "Definir a estrutura e o conteúdo (títulos, textos, imagens)",
        "Deixar a página colorida e com fontes bonitas",
        "Fazer os botões reagirem quando alguém clica",
        "Guardar as senhas dos usuários",
      ],
      answer: 0,
      explain: 'Isso! O HTML diz **o que** é cada coisa na página. É o esqueleto.',
      why: [
        undefined,
        'Cores e fontes são trabalho do **CSS**, a "pintura" da casa.',
        'Reagir a cliques é trabalho do **JavaScript**, a "parte elétrica".',
        'Senhas são guardadas no servidor, por outras linguagens. O HTML só mostra o campo de senha na tela.',
      ],
    },
    {
      question: "Qual é a tag que **fecha** um `<h1>`?",
      options: ["`<h1/>`", "`</h1>`", "`<\\h1>`", "`<fim h1>`"],
      answer: 1,
      explain: 'A tag de fechamento é igual à de abertura, com uma barra `/` logo depois do `<`.',
      why: [
        'A barra vem **antes** do nome: `</h1>`, não depois.',
        undefined,
        'Cuidado: é a barra normal `/`, não a invertida `\\`.',
        'Não existe "fim". Basta a barra: `</h1>`.',
      ],
    },
    {
      question: "Na comparação com uma casa, o HTML seria…",
      options: ["A pintura das paredes", "A energia elétrica", "As paredes, portas e cômodos", "O endereço da casa"],
      answer: 2,
      explain: 'Exato: o HTML é a estrutura. CSS pinta e JavaScript dá vida.',
      why: [
        'A pintura é o **CSS**.',
        'A parte elétrica, que faz as coisas funcionarem, é o **JavaScript**.',
        undefined,
        'O endereço seria mais parecido com a URL do site (ex.: `www.padaria.com.br`).',
      ],
    },
  ],
  exercise: {
    title: "Seu primeiro código",
    task: [
      'Escreva um título principal (`<h1>`) com o texto **Olá, mundo!**',
      'Embaixo dele, escreva um parágrafo (`<p>`) se apresentando, por exemplo: "Meu nome é Ana e estou aprendendo HTML."',
    ],
    starter: `<!-- Escreva seu código abaixo desta linha -->
`,
    checks: [
      { label: "Tem um título <h1>", test: has("h1"), fail: 'Não encontrei nenhum `<h1>`. Comece com `<h1>` e termine com `</h1>`.' },
      {
        label: 'O título diz "Olá, mundo!"',
        test: withText("h1", /ol[aá],?\s*mundo/i),
        fail: 'O `<h1>` existe, mas o texto dentro dele não é "Olá, mundo!". Confira se o texto está **entre** `<h1>` e `</h1>`.',
      },
      { label: "Tem um parágrafo <p>", test: has("p"), fail: 'Falta o parágrafo. Escreva `<p>`, o seu texto e feche com `</p>`.' },
      { label: "O parágrafo tem texto", test: withText("p"), fail: 'Seu `<p>` está vazio. Escreva algo entre `<p>` e `</p>`.' },
    ],
    hints: [
      'O título fica assim: `<h1>Olá, mundo!</h1>`',
      'O parágrafo segue a mesma ideia, mas com `p`: `<p>Seu texto aqui</p>`',
    ],
    solution: `<h1>Olá, mundo!</h1>
<p>Meu nome é Ana e estou aprendendo HTML.</p>`,
  },
};

const tagsElementosAtributos: Lesson = {
  slug: "tags-elementos-atributos",
  title: "Tags, elementos e atributos",
  description: "As três peças que formam qualquer página, e a regra de ouro do aninhamento.",
  minutes: 10,
  goals: [
    "Diferenciar tag, elemento e atributo",
    "Colocar uma tag dentro da outra sem errar a ordem",
    "Reconhecer as tags que não têm fechamento",
  ],
  content: [
    h("Tag × elemento"),
    p('Na aula passada você viu que `<p>` abre e `</p>` fecha. Cada uma dessas é uma **tag**. Já o conjunto todo — abertura, conteúdo e fechamento — se chama **elemento**.'),
    snippet(`<p>Eu adoro pizza.</p>
<!--
<p>          → tag de abertura
Eu adoro…   → conteúdo
</p>         → tag de fechamento
Tudo junto  → elemento "parágrafo"
-->`),
    h("Atributos: informações extras"),
    p('Algumas tags precisam de mais informação para funcionar. Um link, por exemplo, precisa saber **para onde** levar. Essas informações são os **atributos**, escritos dentro da tag de abertura, no formato `nome="valor"`:'),
    code(`<a href="https://www.google.com">Pesquisar no Google</a>`),
    ul(
      '`a` é a tag de link (vem de *anchor*, âncora).',
      '`href` é o **nome** do atributo (o endereço de destino).',
      '`"https://www.google.com"` é o **valor**, sempre entre aspas.',
    ),
    p('Uma tag pode ter vários atributos, separados por espaço. Esta imagem tem dois:'),
    code(`<img src="imagens/gato.svg" alt="Gato laranja dormindo" width="200">`),
    tip('A ordem dos atributos não importa. O que importa é o formato `nome="valor"` e as aspas sempre fechadas.'),
    h("Aninhamento: uma tag dentro da outra"),
    p('Você pode colocar elementos dentro de outros. Para deixar uma palavra em negrito dentro de um parágrafo, use `<strong>`:'),
    code(`<p>Eu adoro <strong>pizza</strong> de calabresa.</p>`),
    p('A regra de ouro: **a última tag que abriu é a primeira que fecha**.'),
    table(
      ["Certo ✅", "Errado ❌"],
      ['`<p><strong>oi</strong></p>`', '`<p><strong>oi</p></strong>`'],
    ),
    daily("Como fazer uma mudança", 'Você coloca a caixa pequena dentro da caixa grande. Para fechar tudo, primeiro fecha a pequena, depois a grande. Se tentar fechar a grande antes, a pequena fica com a tampa aberta lá dentro. Com tags é igual.'),
    h("Tags vazias (sem fechamento)"),
    p('Algumas tags não têm conteúdo, então **não têm fechamento**. Elas são chamadas de *vazias*:'),
    table(
      ["Tag", "Para que serve"],
      ['`<br>`', 'Quebra de linha'],
      ['`<hr>`', 'Linha horizontal separando assuntos'],
      ['`<img>`', 'Imagem'],
      ['`<input>`', 'Campo de formulário'],
      ['`<meta>`', 'Informação sobre a página'],
    ),
    code(`<p>Rua das Flores, 123<br>Centro — São Paulo</p>
<hr>
<p>Aberto todos os dias.</p>`),
    warn('Nunca escreva `</br>` ou `</img>`. Essas tags não existem!'),
    tip('Escreva as tags sempre em **letras minúsculas**: `<p>`, não `<P>`. O navegador aceita os dois, mas minúsculo é o padrão que todo mundo usa.'),
  ],
  recap: [
    '**Tag** é a marcação (`<p>`); **elemento** é a tag + conteúdo + fechamento.',
    '**Atributos** ficam na tag de abertura: `nome="valor"`.',
    'Aninhamento: a última tag aberta é a primeira a ser fechada.',
    'Tags vazias como `<br>`, `<img>` e `<hr>` não têm fechamento.',
  ],
  quiz: [
    {
      question: 'Em `<img src="gato.jpg" alt="Gato">`, o que são `src` e `alt`?',
      options: ["Tags", "Atributos", "Conteúdo", "Comentários"],
      answer: 1,
      explain: 'São atributos: informações extras escritas dentro da tag de abertura.',
      why: [
        'A tag aqui é só a `img`. `src` e `alt` complementam ela.',
        undefined,
        'Conteúdo fica **entre** abertura e fechamento. A `<img>` nem tem conteúdo, porque é uma tag vazia.',
        'Comentários são escritos com `<!-- -->`.',
      ],
    },
    {
      question: "Qual destes está aninhado corretamente?",
      options: [
        "`<p><strong>oi</p></strong>`",
        "`<p><strong>oi</strong></p>`",
        "`<strong><p>oi</strong></p>`",
        "`<p><strong>oi</p>`",
      ],
      answer: 1,
      explain: '`<strong>` abriu por último, então fecha primeiro. Depois fecha o `<p>`.',
      why: [
        'Aqui o `<p>` fechou antes do `<strong>`, que estava dentro dele. A ordem está invertida.',
        undefined,
        'A ordem de fechamento está invertida: o `<p>` abriu por último, então deveria fechar primeiro.',
        'O `<strong>` nunca foi fechado.',
      ],
    },
    {
      question: "Qual destas tags **não** tem fechamento?",
      options: ["`<p>`", "`<h1>`", "`<br>`", "`<strong>`"],
      answer: 2,
      explain: '`<br>` só quebra a linha, não tem conteúdo. Por isso não tem `</br>`.',
      why: [
        '`<p>` tem conteúdo (o texto do parágrafo), então fecha com `</p>`.',
        '`<h1>` tem conteúdo (o texto do título), então fecha com `</h1>`.',
        undefined,
        '`<strong>` envolve um texto, então fecha com `</strong>`.',
      ],
    },
    {
      question: "Onde se escrevem os atributos?",
      options: [
        "Na tag de fechamento",
        "Entre a abertura e o fechamento",
        "Na tag de abertura",
        "Num arquivo separado",
      ],
      answer: 2,
      explain: 'Sempre na tag de abertura, depois do nome: `<a href="...">`.',
      why: [
        'A tag de fechamento nunca leva atributos: é só `</a>`.',
        'Entre abertura e fechamento fica o conteúdo, aquilo que aparece na tela.',
        undefined,
        'Atributos ficam junto da tag. (Arquivos separados existem para o CSS, mas isso é outra história.)',
      ],
    },
  ],
  exercise: {
    title: "Parágrafo com destaque e um link",
    task: [
      'Escreva um parágrafo com o texto **Eu adoro pizza de calabresa**, deixando a palavra **pizza** dentro de um `<strong>`.',
      'Embaixo, crie um link (`<a>`) com o texto **Pesquisar no Google** que leve para `https://www.google.com`.',
    ],
    starter: `<!-- Parágrafo com a palavra pizza em destaque -->


<!-- Link para o Google -->
`,
    checks: [
      { label: "Tem um parágrafo", test: has("p"), fail: 'Não encontrei o `<p>`. Abra com `<p>` e feche com `</p>`.' },
      {
        label: "Tem um <strong> dentro do parágrafo",
        test: has("p strong"),
        fail: 'O `<strong>` precisa estar **dentro** do `<p>`: abra o `<p>`, escreva o texto, e no meio coloque `<strong>pizza</strong>`.',
      },
      {
        label: 'O <strong> envolve a palavra "pizza"',
        test: withText("p strong", /pizza/i),
        fail: 'O `<strong>` existe, mas não está em volta da palavra **pizza**.',
      },
      { label: "Tem um link <a>", test: has("a"), fail: 'Falta o link. Ele começa com `<a href="...">` e termina com `</a>`.' },
      {
        label: "O link aponta para https://www.google.com",
        test: withAttr("a", "href", /^https:\/\/(www\.)?google\.com/i),
        fail: 'Confira o `href` do link: ele deve ser `"https://www.google.com"`, com aspas.',
      },
      { label: "O link tem um texto clicável", test: withText("a"), fail: 'Seu link não tem texto, então não aparece nada para clicar. Escreva o texto entre `<a ...>` e `</a>`.' },
    ],
    hints: [
      'O parágrafo fica: `<p>Eu adoro <strong>pizza</strong> de calabresa</p>`',
      'O link: `<a href="https://www.google.com">Pesquisar no Google</a>`',
    ],
    solution: `<p>Eu adoro <strong>pizza</strong> de calabresa</p>

<a href="https://www.google.com">Pesquisar no Google</a>`,
  },
};

const estruturaBasica: Lesson = {
  slug: "estrutura-basica",
  title: "A estrutura de uma página",
  description: "O esqueleto que toda página HTML de verdade precisa ter.",
  minutes: 10,
  goals: [
    "Montar o esqueleto completo de uma página",
    "Entender a diferença entre <head> e <body>",
    "Saber por que acentos às vezes aparecem estranhos",
  ],
  content: [
    p('Até agora você escreveu só pedacinhos de HTML. Funciona, porque o navegador é bonzinho e completa o que falta. Mas uma página de verdade tem um **esqueleto** padrão. Ele é sempre igual, então logo você vai escrever no automático:'),
    code(`<!DOCTYPE html>
<html lang="pt-BR">
  <head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Padaria Pão Quente</title>
  </head>
  <body>
    <h1>Padaria Pão Quente</h1>
    <p>O pão mais fresquinho do bairro.</p>
  </body>
</html>`),
    h("Linha por linha"),
    table(
      ["Código", "O que faz"],
      ['`<!DOCTYPE html>`', 'Avisa o navegador: "este arquivo é HTML moderno". Sempre a primeira linha.'],
      ['`<html lang="pt-BR">`', 'Embrulha a página inteira. O `lang` diz o idioma (ajuda o Google e quem usa leitor de tela).'],
      ['`<head>`', 'A "cabeça": informações **sobre** a página. Nada aqui aparece no corpo da página.'],
      ['`<meta charset="UTF-8">`', 'Faz os acentos e o ç aparecerem certinhos.'],
      ['`<meta name="viewport" …>`', 'Faz a página caber direito na tela do celular.'],
      ['`<title>`', 'O nome que aparece na **aba** do navegador e no resultado do Google.'],
      ['`<body>`', 'O "corpo": tudo o que aparece na tela fica aqui dentro.'],
    ),
    daily("Como um produto no mercado", 'Pense num pacote de biscoito. A **embalagem** traz informações: nome, peso, validade, código de barras. Isso é o `<head>`. Os **biscoitos** lá dentro, que é o que você quer de verdade, são o `<body>`.'),
    h("Por que o UTF-8 importa?"),
    p('Sem o `<meta charset="UTF-8">`, palavras como "Promoção" podem aparecer como **"PromoÃ§Ã£o"**. Isso acontece porque o computador não sabe qual "tabela de letras" usar. O UTF-8 tem todas as letras de todos os idiomas, e até emojis 🍕.'),
    h("Indentação: o recuo que organiza"),
    p('Repare que o código acima tem espaços no começo das linhas. Isso é a **indentação**: cada vez que uma tag fica dentro de outra, ela anda dois espaços para a direita. O navegador ignora esses espaços, mas para quem lê o código faz toda a diferença:'),
    snippet(`<!-- Difícil de ler -->
<body><h1>Oi</h1><p>Texto</p></body>

<!-- Fácil de ler -->
<body>
  <h1>Oi</h1>
  <p>Texto</p>
</body>`),
    tip('No editor VS Code, num arquivo `.html` vazio, digite `!` e aperte **Enter**: ele escreve o esqueleto inteiro para você. (No editor deste curso, a tecla **Tab** faz o recuo.)'),
  ],
  recap: [
    'Toda página começa com `<!DOCTYPE html>` e é embrulhada em `<html lang="pt-BR">`.',
    '`<head>` guarda informações sobre a página; `<body>` guarda o que aparece.',
    '`<meta charset="UTF-8">` evita acentos quebrados; `<title>` dá nome à aba.',
    'Indente o código: cada nível de tag anda dois espaços para a direita.',
  ],
  quiz: [
    {
      question: "Em qual parte fica o conteúdo que aparece na tela?",
      options: ["`<head>`", "`<body>`", "`<title>`", "`<meta>`"],
      answer: 1,
      explain: 'Tudo o que a pessoa vê na página fica dentro do `<body>`.',
      why: [
        'O `<head>` guarda informações **sobre** a página, que não aparecem no corpo dela.',
        undefined,
        'O `<title>` aparece só na aba do navegador, não na página.',
        '`<meta>` passa informações para o navegador e o Google, e não aparece na tela.',
      ],
    },
    {
      question: "Para que serve a tag `<title>`?",
      options: [
        "Mostrar um título grande no topo da página",
        "Dar o nome que aparece na aba do navegador",
        "Colocar legenda numa imagem",
        "Deixar o texto em negrito",
      ],
      answer: 1,
      explain: 'O `<title>` é o nome da aba (e do resultado no Google).',
      why: [
        'Esse é o trabalho do `<h1>`, dentro do `<body>`.',
        undefined,
        'Legendas de imagem usam `<figcaption>`, que você vai ver na aula de imagens.',
        'Negrito é com `<strong>`.',
      ],
    },
    {
      question: 'Sua página mostra "PromoÃ§Ã£o" em vez de "Promoção". O que provavelmente está faltando?',
      options: ['`<meta charset="UTF-8">`', '`<!DOCTYPE html>`', '`lang="pt-BR"`', 'O `<title>`'],
      answer: 0,
      explain: 'Sem o charset UTF-8 o navegador pode usar a "tabela de letras" errada e bagunçar os acentos.',
      why: [
        undefined,
        'O DOCTYPE avisa que é HTML moderno, mas não define a tabela de letras.',
        'O `lang` informa o idioma, mas não resolve a codificação dos caracteres.',
        'O `<title>` só dá nome à aba.',
      ],
    },
    {
      question: "Qual deve ser a primeira linha de um arquivo HTML?",
      options: ["`<html>`", "`<head>`", "`<!DOCTYPE html>`", "`<body>`"],
      answer: 2,
      explain: 'O `<!DOCTYPE html>` vem antes de tudo, avisando que o arquivo é HTML moderno.',
      why: [
        'O `<html>` vem logo depois do DOCTYPE.',
        'O `<head>` fica dentro do `<html>`.',
        undefined,
        'O `<body>` vem depois do `<head>`.',
      ],
    },
  ],
  exercise: {
    title: "Monte o esqueleto",
    task: [
      'Escreva uma página completa, com `<!DOCTYPE html>`, `<html lang="pt-BR">`, `<head>` e `<body>`.',
      'No `<head>`: `<meta charset="UTF-8">` e o título **Minha primeira página**.',
      'No `<body>`: um `<h1>` e um `<p>`, com o texto que você quiser.',
    ],
    starter: `<!-- Comece pelo <!DOCTYPE html> -->
`,
    checks: [
      { label: "Começa com <!DOCTYPE html>", test: source(/^\s*(<!--[\s\S]*?-->\s*)*<!doctype\s+html\s*>/i), fail: 'A primeira coisa do arquivo deve ser `<!DOCTYPE html>` (pode ter comentários antes, mas nenhuma tag).' },
      { label: 'Tem <html lang="pt-BR">', test: withAttr("html", "lang", /^pt/i), fail: 'Escreva a tag `<html lang="pt-BR">` envolvendo a página toda (e feche com `</html>` no final).' },
      { label: "Tem <head> e <body>", test: source(/<head[\s>][\s\S]*<\/head>[\s\S]*<body[\s>][\s\S]*<\/body>/i), fail: 'Precisa ter um `<head>...</head>` e, **depois** dele, um `<body>...</body>`.' },
      { label: 'Tem <meta charset="UTF-8">', test: withAttr("meta", "charset", /^utf-8$/i), fail: 'Dentro do `<head>`, coloque `<meta charset="UTF-8">`.' },
      { label: 'O título da aba é "Minha primeira página"', test: withText("title", /minha primeira p[aá]gina/i), fail: 'Coloque `<title>Minha primeira página</title>` dentro do `<head>`.' },
      { label: "O body tem um <h1> e um <p>", test: (ctx) => has("body h1")(ctx) && has("body p")(ctx), fail: 'Dentro do `<body>`, escreva um `<h1>` e um `<p>`.' },
    ],
    hints: [
      'A ordem é: `<!DOCTYPE html>`, `<html lang="pt-BR">`, `<head>…</head>`, `<body>…</body>`, `</html>`.',
      'Dentro do head: `<meta charset="UTF-8">` e `<title>Minha primeira página</title>`.',
      'Copie o exemplo do começo da aula e só troque os textos, se travar.',
    ],
    solution: `<!DOCTYPE html>
<html lang="pt-BR">
  <head>
    <meta charset="UTF-8">
    <title>Minha primeira página</title>
  </head>
  <body>
    <h1>Bem-vindo!</h1>
    <p>Esta é a minha primeira página completa.</p>
  </body>
</html>`,
  },
};

const noSeuComputador: Lesson = {
  slug: "no-seu-computador",
  title: "No seu computador + comentários",
  description: "Crie um arquivo .html de verdade, abra no navegador e deixe recados no código.",
  minutes: 9,
  goals: [
    "Criar e abrir um arquivo .html no seu computador",
    "Escrever comentários no código",
    "Usar o “Inspecionar” do navegador",
  ],
  content: [
    p('O editor deste curso é ótimo para treinar, mas sites de verdade são arquivos no computador. Vamos criar o seu:'),
    h("Passo a passo"),
    ol(
      'Instale o **VS Code** (gratuito, em code.visualstudio.com). Dá para usar o Bloco de Notas também, mas o VS Code colore o código e ajuda muito.',
      'Crie uma pasta chamada `meu-site` na sua Área de Trabalho.',
      'No VS Code, abra essa pasta (**Arquivo → Abrir pasta**) e crie um arquivo chamado `index.html`.',
      'Escreva (ou cole) o esqueleto da aula anterior e salve com `Ctrl + S`.',
      'Vá até a pasta e dê dois cliques no `index.html`: ele abre no navegador!',
      'Mudou alguma coisa? Salve no editor e aperte `F5` no navegador para atualizar.',
    ),
    tip('Por que `index.html`? É o nome que os servidores procuram primeiro. Quando você acessa `www.padaria.com.br`, o servidor entrega o `index.html` daquele site, a página inicial.'),
    warn('Usando o Bloco de Notas no Windows? Ao salvar, escolha **"Todos os arquivos"** no tipo, senão ele salva como `index.html.txt` e o navegador não abre como página.'),
    h("Nomes de arquivo"),
    table(
      ["Evite ❌", "Prefira ✅", "Por quê"],
      ['`Minha Página.html`', '`minha-pagina.html`', 'Espaços viram `%20` no endereço e acentos podem quebrar.'],
      ['`Contato.HTML`', '`contato.html`', 'Em servidores, maiúsculas e minúsculas fazem diferença.'],
      ['`pagina final2 (1).html`', '`sobre.html`', 'Nomes curtos e claros.'],
    ),
    p('Um site com algumas páginas fica organizado assim:'),
    snippet(`meu-site/
├── index.html      ← página inicial
├── sobre.html
├── contato.html
└── imagens/
    ├── logo.png
    └── fachada.jpg`),
    h("Comentários: recados no código"),
    p('Às vezes você quer deixar uma anotação no código, para você mesmo no futuro ou para outra pessoa. Para isso existem os **comentários**: tudo entre `<!--` e `-->` é ignorado pelo navegador.'),
    code(`<!-- Cabeçalho da loja -->
<h1>Loja da Maria</h1>

<!-- TODO: trocar o telefone quando o novo chip chegar -->
<p>Telefone: (11) 99999-0000</p>

<!-- <p>Promoção de Natal!</p> -->`),
    p('Repare que a última linha não aparece no resultado: ela foi "comentada". É um truque comum para esconder algo temporariamente sem apagar.'),
    daily("Como um post-it", 'Comentários são os post-its do código: "lembrar de trocar isso", "esta parte é o rodapé", "não mexer". Úteis, mas sem exagero.'),
    warn('Comentários não aparecem na página, mas **aparecem no código-fonte**, que qualquer um pode ver. Nunca coloque senhas ou informações secretas neles.'),
    h("Inspecionar: o raio-x do navegador"),
    p('Em qualquer site, clique com o botão direito em algo e escolha **"Inspecionar"** (ou aperte `F12`). Abre um painel mostrando o HTML daquele pedaço. Você pode até dar dois cliques num texto e mudá-lo!'),
    tip('Experimente mudar a manchete de um site de notícias pelo Inspecionar. Calma: a mudança acontece **só na sua tela** e some quando você atualiza a página. É ótimo para estudar como os sites são feitos.'),
  ],
  recap: [
    'Uma página é só um arquivo `.html`: crie, salve e abra no navegador.',
    'Use nomes de arquivo minúsculos, sem espaços nem acentos: `minha-pagina.html`.',
    'Comentários: `<!-- assim -->`. Não aparecem na página, mas aparecem no código-fonte.',
    '`F12` ou "Inspecionar" mostram o HTML de qualquer site.',
  ],
  quiz: [
    {
      question: "Qual é o melhor nome para um arquivo HTML?",
      options: ["`Minha Página.html`", "`minha-pagina.html`", "`minha página.HTML`", "`minhapagina.txt`"],
      answer: 1,
      explain: 'Minúsculas, sem espaço, sem acento e terminado em `.html`. Perfeito.',
      why: [
        'Tem espaço e acento, que viram códigos estranhos no endereço (`Minha%20P%C3%A1gina`).',
        undefined,
        'Tem espaço, acento e extensão em maiúsculas.',
        'A extensão `.txt` faz o navegador mostrar o código como texto puro, não como página.',
      ],
    },
    {
      question: "O que acontece com `<!-- Promoção de Natal -->` no código?",
      options: [
        "Aparece na página em letras pequenas",
        "Aparece só quando passa o mouse",
        "Não aparece na página",
        "Dá erro e a página não abre",
      ],
      answer: 2,
      explain: 'É um comentário: o navegador ignora. Só quem lê o código vê.',
      why: [
        'Comentários nunca aparecem na página, nem pequenos.',
        'Mostrar algo ao passar o mouse é coisa do atributo `title`, que você verá mais tarde.',
        undefined,
        'Comentários são totalmente válidos. Só dá problema se esquecer de fechar com `-->`.',
      ],
    },
    {
      question: "Você mudou o código e salvou, mas o navegador ainda mostra a versão antiga. O que fazer?",
      options: ["Reiniciar o computador", "Atualizar a página (F5)", "Renomear o arquivo", "Reinstalar o navegador"],
      answer: 1,
      explain: 'O navegador não recarrega sozinho: aperte `F5` para ele ler o arquivo de novo.',
      why: [
        'Não precisa de tanto! Basta atualizar a página.',
        undefined,
        'Renomear não ajuda: o navegador continuaria com a versão antiga aberta.',
        'Exagero. É só apertar `F5`.',
      ],
    },
    {
      question: "Se você mudar a manchete de um site de notícias pelo Inspecionar, o que acontece?",
      options: [
        "A notícia muda para todo mundo",
        "Muda só na sua tela, até atualizar a página",
        "O site sai do ar",
        "Você é bloqueado do site",
      ],
      answer: 1,
      explain: 'O Inspecionar mexe só na cópia da página que está no seu navegador.',
      why: [
        'Você não tem acesso ao servidor do site, só à cópia que chegou no seu computador.',
        undefined,
        'Nada acontece com o site. A mudança é só local.',
        'Inspecionar é uma ferramenta normal de todo navegador. Ninguém fica sabendo.',
      ],
    },
  ],
  exercise: {
    title: "Página “Sobre mim” comentada",
    task: [
      'Crie um `<h1>` com o texto **Sobre mim**.',
      'Escreva pelo menos **dois** parágrafos sobre você (pode inventar).',
      'Deixe pelo menos **um comentário** explicando alguma parte do código.',
    ],
    starter: ``,
    checks: [
      { label: "Tem um comentário <!-- -->", test: source(/<!--[\s\S]*?-->/), fail: 'Não achei nenhum comentário. Escreva algo como `<!-- Minha apresentação -->`.' },
      { label: 'Tem um <h1> "Sobre mim"', test: withText("h1", /sobre mim/i), fail: 'Crie o título `<h1>Sobre mim</h1>`.' },
      { label: "Tem pelo menos 2 parágrafos", test: atLeast("p", 2), fail: 'Escreva pelo menos dois `<p>…</p>`, um embaixo do outro.' },
    ],
    hints: [
      'Comentário: `<!-- Aqui começa a minha apresentação -->`',
      'Cada parágrafo tem sua própria tag: `<p>Primeiro</p>` e depois `<p>Segundo</p>`.',
    ],
    solution: `<!-- Título da página -->
<h1>Sobre mim</h1>

<!-- Apresentação -->
<p>Meu nome é Ana, tenho 17 anos e moro em Recife.</p>
<p>Estou aprendendo HTML para criar o site da loja da minha mãe.</p>`,
  },
};

export const primeirosPassos: Lesson[] = [oQueEHtml, tagsElementosAtributos, estruturaBasica, noSeuComputador];
