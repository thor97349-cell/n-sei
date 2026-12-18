import type { Lesson } from "../types";
import { code, daily, h, ol, p, snippet, table, tip, ul, warn } from "../dsl";
import { atLeast, has, labelled, source, withAttr, withText } from "../checks";
import { diagnose } from "../diagnostics";

const semantica: Lesson = {
  slug: "html-semantico",
  title: "HTML semântico",
  description: "header, nav, main, article, footer: tags que dizem o que cada parte da página é.",
  minutes: 11,
  goals: [
    "Organizar a página com tags de significado",
    "Saber quando usar section, article e aside",
    "Entender por que isso importa para o Google e para a acessibilidade",
  ],
  content: [
    p('"Semântica" quer dizer **significado**. HTML semântico é usar a tag que diz o que aquela parte **é**, e não só uma `<div>` genérica para tudo.'),
    table(
      ["Só com div ❌", "Semântico ✅"],
      ['`<div class="topo">`', '`<header>`'],
      ['`<div class="menu">`', '`<nav>`'],
      ['`<div class="conteudo">`', '`<main>`'],
      ['`<div class="post">`', '`<article>`'],
      ['`<div class="rodape">`', '`<footer>`'],
    ),
    p('Na tela, as duas colunas ficam iguais. A diferença é que, com as tags semânticas, o navegador, o Google e o leitor de tela **entendem** a página. Quem usa leitor de tela pode, por exemplo, pular direto para o conteúdo principal ou para o menu.'),
    h("O mapa de uma página típica"),
    snippet(`<body>
  <header>      ← topo: logo, nome, menu
    <nav>…</nav> ← links de navegação
  </header>

  <main>        ← o conteúdo principal (um por página)
    <article>…</article> ← algo completo por si só: post, notícia, produto
    <section>…</section> ← uma seção temática, com título
    <aside>…</aside>     ← conteúdo extra: dicas, "veja também", anúncios
  </main>

  <footer>      ← rodapé: contato, redes sociais, direitos
  </footer>
</body>`),
    table(
      ["Tag", "Use para"],
      ['`<header>`', 'Cabeçalho da página (ou de um artigo).'],
      ['`<nav>`', 'Os blocos **principais** de links de navegação.'],
      ['`<main>`', 'O conteúdo principal. **Só um** por página.'],
      ['`<section>`', 'Uma parte temática da página, geralmente com um título (`<h2>`).'],
      ['`<article>`', 'Algo que faria sentido sozinho: um post, uma notícia, um comentário, um card de produto.'],
      ['`<aside>`', 'Conteúdo relacionado, mas secundário.'],
      ['`<footer>`', 'Rodapé da página (ou de um artigo).'],
    ),
    daily("Portal de notícias", 'Um portal de notícias é o exemplo perfeito:'),
    code(`<header>
  <h1>Jornal do Bairro</h1>
  <nav>
    <a href="#">Início</a> |
    <a href="#">Esportes</a> |
    <a href="#">Cultura</a>
  </nav>
</header>

<main>
  <article>
    <h2>Feira de domingo ganha 20 barracas novas</h2>
    <p>Publicado em <time datetime="2026-12-13">13 de dezembro</time>.</p>
    <p>A feira da praça central vai ter mais opções de comida e artesanato…</p>
  </article>

  <aside>
    <h3>Mais lidas</h3>
    <ol>
      <li>Obras na avenida terminam em janeiro</li>
      <li>Time local vence a final</li>
    </ol>
  </aside>
</main>

<footer>
  <p>&copy; 2026 Jornal do Bairro</p>
  <address>Rua da Matriz, 50 — contato@jornal.com</address>
</footer>`),
    ul(
      '`<time datetime="2026-12-13">` marca datas de um jeito que as máquinas entendem (o texto pode ser qualquer um).',
      '`<address>` marca informações de contato.',
    ),
    tip('Dúvida entre `<section>` e `<article>`? Pergunte: "Isso faria sentido sozinho, copiado para outro site?" Se sim, `<article>`. Se só faz sentido como parte desta página, `<section>`. Se não tem significado nenhum (só um agrupamento para o CSS), `<div>`.'),
  ],
  recap: [
    'Semântico = usar a tag que diz o que a parte **é**.',
    '`<header>`, `<nav>`, `<main>`, `<footer>` desenham o mapa da página.',
    '`<article>` faz sentido sozinho; `<section>` é uma parte da página; `<aside>` é extra.',
    '`<div>` só quando nenhuma tag com significado serve.',
  ],
  quiz: [
    {
      question: "Quantos `<main>` uma página deve ter?",
      options: ["Nenhum", "Um", "Um por seção", "Quantos quiser"],
      answer: 1,
      explain: 'O `<main>` é o conteúdo principal, então só existe um.',
      why: ['Toda página deveria ter o seu conteúdo principal marcado.', undefined, 'Seções usam `<section>`, não `<main>`.', 'Só pode haver um conteúdo principal visível.'],
    },
    {
      question: "Qual tag usar para cada post de um blog?",
      options: ["`<div>`", "`<aside>`", "`<article>`", "`<nav>`"],
      answer: 2,
      explain: 'Um post faz sentido sozinho, então é um `<article>`.',
      why: ['Funcionaria, mas sem significado nenhum.', '`<aside>` é para conteúdo secundário.', undefined, '`<nav>` é para menus de navegação.'],
    },
    {
      question: "Por que usar tags semânticas se a página fica igual na tela?",
      options: [
        "Porque carregam mais rápido",
        "Porque o Google e os leitores de tela entendem a estrutura",
        "Porque são obrigatórias",
        "Porque deixam o site mais bonito",
      ],
      answer: 1,
      explain: 'O significado ajuda máquinas e pessoas com deficiência a navegar e entender a página.',
      why: ['A velocidade é a mesma.', undefined, 'A página funciona sem elas, mas fica pior para muita gente.', 'Na tela não muda nada: a aparência é com CSS.'],
    },
    {
      question: 'Um quadro "Veja também" ao lado de uma notícia é um:',
      options: ["`<aside>`", "`<main>`", "`<header>`", "`<article>`"],
      answer: 0,
      explain: 'Relacionado, mas secundário: `<aside>`.',
      why: [undefined, 'O `<main>` é o conteúdo principal (a notícia).', '`<header>` é o topo.', 'Ele não faz sentido sozinho; é um complemento.'],
    },
  ],
  exercise: {
    title: "Estrutura de um blog",
    task: [
      'Monte o esqueleto semântico de um blog:',
      'Um `<header>` com o `<h1>` do blog e um `<nav>` com pelo menos **2 links**.',
      'Um `<main>` com um `<article>` que tenha um `<h2>` e um `<p>`.',
      'Um `<footer>` com um parágrafo.',
    ],
    starter: ``,
    checks: [
      { label: "<header> com <h1>", test: has("header h1"), fail: 'Crie `<header>` e coloque o `<h1>` dentro dele.' },
      { label: "<nav> com 2+ links", test: atLeast("nav a", 2), fail: 'Crie um `<nav>` com pelo menos dois `<a href="…">` dentro.' },
      { label: "Exatamente um <main>", test: ({ doc }) => doc.querySelectorAll("main").length === 1, fail: 'A página precisa de **um** `<main>`.' },
      { label: "<article> com <h2> e <p> dentro do <main>", test: (ctx) => has("main article h2")(ctx) && has("main article p")(ctx), fail: 'Dentro do `<main>`, crie um `<article>` com um `<h2>` e um `<p>`.' },
      { label: "<footer> com parágrafo", test: has("footer p"), fail: 'Crie um `<footer>` com um `<p>` dentro.' },
    ],
    hints: [
      'A ordem é: `<header>` → `<main>` → `<footer>`, um depois do outro.',
      'O `<nav>` pode ficar dentro do `<header>`.',
    ],
    solution: `<header>
  <h1>Blog da Cozinha</h1>
  <nav>
    <a href="#">Receitas</a>
    <a href="#">Sobre</a>
  </nav>
</header>

<main>
  <article>
    <h2>Como fazer pão de queijo</h2>
    <p>O segredo é escaldar o polvilho com leite quente.</p>
  </article>
</main>

<footer>
  <p>&copy; 2026 Blog da Cozinha</p>
</footer>`,
  },
};

const acessibilidade: Lesson = {
  slug: "acessibilidade",
  title: "Acessibilidade",
  description: "Sites que todo mundo consegue usar, inclusive quem não enxerga ou não usa mouse.",
  minutes: 12,
  goals: [
    "Entender quem depende de um site acessível",
    "Aplicar as regras de ouro no HTML",
    "Encontrar e corrigir problemas comuns",
  ],
  content: [
    p('Acessibilidade é fazer sites que **todas as pessoas** conseguem usar. No Brasil, mais de 18 milhões de pessoas têm alguma deficiência. E acessibilidade ajuda todo mundo em algum momento:'),
    table(
      ["Quem", "Como navega", "O que precisa do HTML"],
      ['Pessoas cegas', 'Leitor de tela (lê a página em voz alta)', '`alt` nas imagens, títulos organizados, labels'],
      ['Baixa visão', 'Zoom, alto contraste', 'Texto de verdade (não imagens de texto)'],
      ['Sem usar mouse', 'Só teclado (Tab, Enter)', 'Botões e links de verdade'],
      ['Idosos', 'Tudo maior e mais devagar', 'Alvos de clique grandes, textos claros'],
      ['Você, no sol forte', 'Tela difícil de ler', 'Bom contraste, estrutura clara'],
    ),
    h("Regras de ouro"),
    ol(
      '**Toda imagem tem `alt`.** Descritivo, ou vazio (`alt=""`) se for só enfeite.',
      '**Todo campo tem `<label>`.** Placeholder não conta.',
      '**Títulos em ordem.** Um `<h1>`, depois `<h2>`, `<h3>`… sem pular.',
      '**Botão é `<button>`, link é `<a>`.** Nunca uma `<div>` fingindo ser botão.',
      '**Links dizem para onde levam.** Nada de "clique aqui".',
      '**Idioma definido**: `<html lang="pt-BR">`, para o leitor de tela usar a pronúncia certa.',
      '**Não dependa só da cor.** "Os campos em vermelho são obrigatórios" não funciona para quem é daltônico. Use texto também.',
    ),
    h("A div que finge ser botão"),
    p('Esse é um dos erros mais comuns da internet:'),
    snippet(`<!-- ❌ Parece um botão, mas: não recebe foco com Tab,
     não funciona com Enter e o leitor de tela não sabe que é botão -->
<div class="botao" onclick="comprar()">Comprar</div>

<!-- ✅ Funciona com mouse, teclado e leitor de tela, de graça -->
<button type="button" onclick="comprar()">Comprar</button>`),
    h("Botões só com ícone"),
    p('Um botão com só um ícone (🔍, ❤️, ✖) não diz nada para o leitor de tela. Use `aria-label` para dar um nome:'),
    code(`<button type="button" aria-label="Fechar">✖</button>
<button type="button" aria-label="Adicionar aos favoritos">❤️</button>`),
    tip('O `aria-label` é um "rótulo invisível": não aparece na tela, mas é lido pelo leitor de tela. Use quando não houver texto visível.'),
    h("Teste você mesmo"),
    ul(
      '**Teste do Tab**: abra seu site e navegue só com a tecla Tab (e Enter). Consegue chegar em tudo? Dá para ver onde o foco está?',
      '**Teste sem imagens**: as informações continuam fazendo sentido só com os textos alternativos?',
      '**Leitor de tela**: o Windows tem o Narrador (`Ctrl + Win + Enter`), o Mac e o iPhone têm o VoiceOver e o Android tem o TalkBack. Experimente por 5 minutos: muda a forma como você enxerga a web.',
    ),
    daily("Lei Brasileira de Inclusão", 'Desde 2015, a Lei Brasileira de Inclusão (Lei 13.146) exige que sites de empresas e do governo sejam acessíveis. Ou seja: além de ser o certo, é obrigatório.'),
  ],
  recap: [
    '`alt` em toda imagem e `<label>` em todo campo.',
    'Títulos em ordem e `lang="pt-BR"` no `<html>`.',
    'Use `<button>` e `<a>` de verdade, nunca div clicável.',
    '`aria-label` dá nome a botões que só têm ícone.',
    'Teste navegando só com o teclado.',
  ],
  quiz: [
    {
      question: "Por que `<div onclick>` é ruim como botão?",
      options: [
        "Porque é mais feio",
        "Porque não funciona com teclado nem é reconhecido pelo leitor de tela",
        "Porque deixa o site lento",
        "Não tem problema nenhum",
      ],
      answer: 1,
      explain: 'O `<button>` vem com foco, teclado e significado prontos. A div não tem nada disso.',
      why: ['A aparência dá para ajustar com CSS. O problema é o funcionamento.', undefined, 'Não afeta a velocidade.', 'Tem sim: muita gente fica sem conseguir usar.'],
    },
    {
      question: "Um botão só com o ícone 🔍. Como torná-lo acessível?",
      options: ['`<button title="lupa">`', '`<button aria-label="Pesquisar">`', '`<button alt="Pesquisar">`', 'Trocar por uma imagem'],
      answer: 1,
      explain: 'O `aria-label` diz ao leitor de tela o que o botão **faz**.',
      why: ['O `title` não é lido de forma confiável, e "lupa" descreve o desenho, não a ação.', undefined, '`alt` é só para imagens.', 'Uma imagem precisaria de alt e continuaria não sendo um botão.'],
    },
    {
      question: '"Os campos em vermelho são obrigatórios." Qual o problema dessa frase?',
      options: [
        "Nenhum",
        "Quem não distingue cores não sabe quais são",
        "Vermelho é uma cor proibida",
        "Faltou o ponto de exclamação",
      ],
      answer: 1,
      explain: 'Nunca dependa só da cor. Use também um texto, como "(obrigatório)" ou um asterisco explicado.',
      why: ['Daltônicos e quem usa leitor de tela ficam de fora.', undefined, 'Não existe cor proibida.', 'Não é questão de pontuação.'],
    },
    {
      question: "Para que serve o `lang=\"pt-BR\"` no `<html>`?",
      options: [
        "Traduzir o site automaticamente",
        "Fazer o leitor de tela usar a pronúncia certa",
        "Mostrar a bandeira do Brasil",
        "Nada",
      ],
      answer: 1,
      explain: 'Sem ele, o leitor de tela pode ler o português com sotaque (e regras) de inglês!',
      why: ['Não traduz nada, só informa o idioma.', undefined, 'Não mostra nada na tela.', 'Faz diferença para leitores de tela, tradutores e para o Google.'],
    },
  ],
  exercise: {
    title: "Conserte a página",
    task: [
      'A página abaixo tem **5 problemas de acessibilidade**. Encontre e conserte todos:',
      'O idioma da página não foi definido.',
      'A imagem não tem texto alternativo.',
      'O link diz "clique aqui".',
      'O campo de e-mail não tem label.',
      'O "botão" é uma `<div>`.',
    ],
    starter: `<!DOCTYPE html>
<html>
<head>
  <meta charset="UTF-8">
  <title>Novidades da Padaria</title>
</head>
<body>
  <img src="imagens/padaria.svg" width="200">
  <h1>Receba nossas novidades</h1>
  <p>Para ver as promoções, <a href="https://example.com/promocoes">clique aqui</a>.</p>

  <form>
    <input type="email" name="email" placeholder="Seu e-mail">
    <div class="botao">Quero receber</div>
  </form>
</body>
</html>
`,
    checks: [
      { label: "Idioma definido no <html>", test: withAttr("html", "lang", /^pt/i), fail: 'Adicione o idioma: `<html lang="pt-BR">`.' },
      { label: "Imagem com alt descritivo", test: ({ doc }) => { const imgs = Array.from(doc.querySelectorAll("img")); return imgs.length > 0 && imgs.every((i) => (i.getAttribute("alt") ?? "").trim().length >= 3); }, fail: 'A `<img>` precisa de um `alt` que descreva a imagem, por exemplo `alt="Fachada da padaria"`.' },
      {
        label: 'Link com texto descritivo (sem "clique aqui")',
        test: ({ doc }) => { const a = Array.from(doc.querySelectorAll("a")); return a.length > 0 && a.every((el) => { const t = (el.textContent ?? "").trim().toLowerCase(); return t.length > 4 && !/^(clique|clica)?\s*aqui$/.test(t); }); },
        fail: 'Reescreva o link para dizer aonde ele leva. Ex.: `Veja as <a href="…">promoções da semana</a>.`',
      },
      { label: "Campo de e-mail com label", test: labelled('input[type="email"]'), fail: 'Ligue um `<label>` ao campo: `<label for="email">Seu e-mail</label>` e `id="email"` no input.' },
      { label: "Botão de verdade", test: (ctx) => (has("form button")(ctx) || has('form input[type="submit"]')(ctx)) && !ctx.doc.querySelector("div.botao"), fail: 'Troque a `<div class="botao">` por `<button type="submit">Quero receber</button>`.' },
    ],
    hints: [
      'Comece pelo topo: `<html>` vira `<html lang="pt-BR">`.',
      'O link pode ficar: `<p>Veja as <a href="…">promoções da semana</a>.</p>`',
      'Para o campo: `<label for="email">Seu e-mail</label>` e acrescente `id="email"` no `<input>`.',
    ],
    solution: `<!DOCTYPE html>
<html lang="pt-BR">
<head>
  <meta charset="UTF-8">
  <title>Novidades da Padaria</title>
</head>
<body>
  <img src="imagens/padaria.svg" width="200" alt="Fachada da Padaria Pão Quente">
  <h1>Receba nossas novidades</h1>
  <p>Veja as <a href="https://example.com/promocoes">promoções da semana</a>.</p>

  <form>
    <label for="email">Seu e-mail</label>
    <input type="email" id="email" name="email" placeholder="nome@exemplo.com">
    <button type="submit">Quero receber</button>
  </form>
</body>
</html>`,
  },
};

const seoHead: Lesson = {
  slug: "seo-e-head",
  title: "SEO e o <head>",
  description: "Apareça bem no Google e com um card bonito quando o link for compartilhado no WhatsApp.",
  minutes: 11,
  goals: [
    "Escrever bons títulos e descrições para o Google",
    "Configurar a prévia do link em redes sociais e WhatsApp",
    "Ligar favicon, CSS e JavaScript",
  ],
  content: [
    p('**SEO** (*Search Engine Optimization*) é o conjunto de cuidados para o seu site aparecer bem no Google. Muito disso começa no `<head>`, aquela parte que não aparece na página.'),
    h("Como você aparece no Google"),
    p('Um resultado de busca é montado assim:'),
    table(
      ["No Google", "Vem de"],
      ['O título azul, clicável', '`<title>`'],
      ['O textinho cinza embaixo', '`<meta name="description">`'],
    ),
    snippet(`<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Padaria Pão Quente — Pães artesanais em Belo Horizonte</title>
  <meta name="description" content="Pão francês a cada 30 minutos, bolos caseiros e café. Rua das Flores, 123, Centro. Peça pelo WhatsApp!">
</head>`),
    ul(
      '**Title**: até uns 60 caracteres. Coloque o que a pessoa procuraria: o nome **e** o que você faz e onde.',
      '**Description**: até uns 155 caracteres. Um "anúncio" convidando a clicar.',
      'Cada página do site deve ter o seu próprio title e description.',
    ),
    h("A prévia no WhatsApp: Open Graph"),
    daily("O link bonito", 'Sabe quando você manda um link no WhatsApp e aparece um card com foto, título e descrição? Isso vem das tags **Open Graph** (`og:`). Sem elas, aparece só o endereço feio, ou uma imagem aleatória do site.'),
    snippet(`<meta property="og:title" content="Padaria Pão Quente">
<meta property="og:description" content="Pão quentinho a cada 30 minutos. Peça pelo WhatsApp!">
<meta property="og:image" content="https://padariapaoquente.com.br/imagens/capa.jpg">
<meta property="og:url" content="https://padariapaoquente.com.br">
<meta property="og:type" content="website">`),
    warn('A `og:image` precisa ser um endereço **completo** (com `https://`) e de preferência uma imagem de 1200 × 630 pixels.'),
    h("Ícone da aba, CSS e JavaScript"),
    snippet(`<!-- Ícone que aparece na aba (favicon) -->
<link rel="icon" href="imagens/logo.svg">

<!-- Arquivo de CSS -->
<link rel="stylesheet" href="estilo.css">

<!-- Arquivo de JavaScript (defer = carrega sem travar a página) -->
<script src="app.js" defer></script>`),
    table(
      ["Tag", "Para que serve"],
      ['`<meta name="viewport" …>`', 'Faz o site se adaptar ao celular. Sem ela, o celular mostra a página "de computador" miniaturizada.'],
      ['`<link rel="icon">`', 'O ícone da aba e dos favoritos.'],
      ['`<link rel="stylesheet">`', 'Liga um arquivo CSS.'],
      ['`<script src defer>`', 'Liga um arquivo JavaScript.'],
    ),
    h("SEO além do head"),
    p('Tudo o que você aprendeu até aqui também é SEO:'),
    ul(
      'Um `<h1>` claro e títulos em ordem.',
      'HTML semântico (`<main>`, `<article>`…).',
      '`alt` nas imagens: o Google Imagens lê!',
      'Links com texto descritivo.',
      'Site rápido e que funciona bem no celular.',
      'E o principal: **conteúdo útil**, escrito para pessoas.',
    ),
    tip('Tem um negócio local? Cadastre no **Perfil da Empresa no Google** (antigo Google Meu Negócio). É grátis e faz você aparecer no Maps e nas buscas da região.'),
  ],
  recap: [
    '`<title>` e `<meta name="description">` viram o resultado no Google.',
    'Tags `og:` controlam a prévia no WhatsApp e redes sociais.',
    '`viewport` é essencial para o celular.',
    '`<link>` liga favicon e CSS; `<script>` liga JavaScript.',
  ],
  quiz: [
    {
      question: "De onde vem o texto cinza que aparece embaixo do título no Google?",
      options: ['`<meta name="description">`', "O primeiro `<p>` da página, sempre", "`<title>`", "`<h1>`"],
      answer: 0,
      explain: 'O Google costuma usar a meta description (às vezes escolhe outro trecho, mas ela é a sugestão principal).',
      why: [undefined, 'Pode acontecer se não houver description, mas você perde o controle do texto.', 'O `<title>` vira o título azul.', 'O `<h1>` aparece na página, não necessariamente no resultado.'],
    },
    {
      question: "O link do seu site aparece sem foto no WhatsApp. O que adicionar?",
      options: ['`<meta property="og:image" content="https://…">`', '`<img>` maior no body', '`<link rel="icon">`', '`<meta name="whatsapp">`'],
      answer: 0,
      explain: 'A `og:image` define a imagem da prévia.',
      why: [undefined, 'O WhatsApp não escolhe imagens do corpo da página de forma confiável.', 'O favicon é o iconezinho da aba.', 'Essa tag não existe.'],
    },
    {
      question: "O site aparece minúsculo no celular, como uma miniatura. O que falta?",
      options: ['`<meta charset="UTF-8">`', '`<meta name="viewport" content="width=device-width, initial-scale=1.0">`', "`<title>`", "Um CSS maior"],
      answer: 1,
      explain: 'Sem o viewport, o celular finge ser um computador e encolhe tudo.',
      why: ['O charset cuida dos acentos.', undefined, 'O title só nomeia a aba.', 'O CSS ajuda, mas sem o viewport o celular continua encolhendo a página.'],
    },
    {
      question: "Qual é o melhor `<title>` para a página inicial de uma barbearia?",
      options: ['"Home"', '"Bem-vindo ao nosso site!!!"', '"Barbearia do Léo — Corte e barba em Curitiba"', '"index.html"'],
      answer: 2,
      explain: 'Nome do negócio + o que faz + onde: exatamente o que alguém pesquisaria.',
      why: ['"Home" não diz nada a ninguém.', 'Não diz o nome, o serviço nem a cidade.', undefined, 'Nome de arquivo não ajuda ninguém.'],
    },
  ],
  exercise: {
    title: "Head completo",
    task: [
      'Complete o `<head>` desta página de uma barbearia com:',
      'A meta **viewport**.',
      'Uma **meta description** com pelo menos 50 caracteres.',
      'As tags **og:title**, **og:description** e **og:image** (endereço com `https://`).',
      'Um **favicon** com `imagens/logo.svg`.',
    ],
    starter: `<!DOCTYPE html>
<html lang="pt-BR">
<head>
  <meta charset="UTF-8">
  <title>Barbearia do Léo — Corte e barba em Curitiba</title>

</head>
<body>
  <h1>Barbearia do Léo</h1>
  <p>Corte, barba e sobrancelha. Agende pelo WhatsApp.</p>
</body>
</html>
`,
    checks: [
      { label: "Meta viewport", test: withAttr('meta[name="viewport"]', "content", /width=device-width/i), fail: 'Adicione `<meta name="viewport" content="width=device-width, initial-scale=1.0">`.' },
      { label: "Meta description com 50+ caracteres", test: withAttr('meta[name="description"]', "content", /^[\s\S]{50,}$/), fail: 'Adicione `<meta name="description" content="…">` com uma frase de pelo menos 50 caracteres sobre a barbearia.' },
      { label: "og:title", test: withAttr('meta[property="og:title"]', "content"), fail: 'Adicione `<meta property="og:title" content="Barbearia do Léo">`. Atenção: é `property`, não `name`.' },
      { label: "og:description", test: withAttr('meta[property="og:description"]', "content"), fail: 'Adicione `<meta property="og:description" content="…">`.' },
      { label: "og:image com https://", test: withAttr('meta[property="og:image"]', "content", /^https:\/\//i), fail: 'Adicione `<meta property="og:image" content="https://…">` com um endereço completo.' },
      { label: "Favicon", test: withAttr('link[rel~="icon"]', "href", /logo\.svg/i), fail: 'Adicione `<link rel="icon" href="imagens/logo.svg">`.' },
    ],
    hints: [
      'Tudo isso vai dentro do `<head>`, depois do `<title>`.',
      'Open Graph usa `property`: `<meta property="og:title" content="…">`',
    ],
    solution: `<!DOCTYPE html>
<html lang="pt-BR">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Barbearia do Léo — Corte e barba em Curitiba</title>
  <meta name="description" content="Corte masculino, barba e sobrancelha no centro de Curitiba. Agende seu horário pelo WhatsApp.">
  <meta property="og:title" content="Barbearia do Léo">
  <meta property="og:description" content="Corte e barba no centro de Curitiba. Agende pelo WhatsApp!">
  <meta property="og:image" content="https://barbeariadoleo.com.br/imagens/capa.jpg">
  <link rel="icon" href="imagens/logo.svg">
</head>
<body>
  <h1>Barbearia do Léo</h1>
  <p>Corte, barba e sobrancelha. Agende pelo WhatsApp.</p>
</body>
</html>`,
  },
};

const boasPraticas: Lesson = {
  slug: "boas-praticas-e-erros",
  title: "Boas práticas e caça aos erros",
  description: "Os erros mais comuns de quem está começando e como encontrar cada um.",
  minutes: 11,
  goals: [
    "Reconhecer os erros mais comuns de HTML",
    "Escrever código limpo e fácil de manter",
    "Usar ferramentas para encontrar erros",
  ],
  content: [
    p('O navegador **nunca** avisa quando seu HTML está errado: ele tenta adivinhar o que você quis dizer e segue em frente. Às vezes acerta, às vezes a página fica toda torta, e você não sabe por quê. Por isso vale conhecer os erros clássicos.'),
    h("Os 10 erros mais comuns"),
    table(
      ["Errado ❌", "Certo ✅", "O problema"],
      ['`<p>Texto`', '`<p>Texto</p>`', 'Tag não fechada'],
      ['`<p><strong>oi</p></strong>`', '`<p><strong>oi</strong></p>`', 'Ordem de fechamento'],
      ['`<titulo>`', '`<h1>`', 'Tags são em inglês'],
      ['`<a herf="…">`', '`<a href="…">`', 'Atributo digitado errado'],
      ['`<img src="a.jpg>`', '`<img src="a.jpg">`', 'Aspas não fechadas'],
      ['`<br></br>`', '`<br>`', 'Tag vazia com fechamento'],
      ['`<p><div>…</div></p>`', '`<div><p>…</p></div>`', 'Bloco dentro de parágrafo'],
      ['`<a><a>…</a></a>`', 'Dois links separados', 'Link dentro de link'],
      ['Dois `id="topo"`', 'Ids diferentes, ou `class`', 'Id repetido'],
      ['`href="www.site.com"`', '`href="https://www.site.com"`', 'Endereço sem https://'],
    ),
    tip('O editor deste curso tem um **corretor automático**: ele procura esses erros enquanto você digita e mostra a linha e a explicação. Fique de olho nele nos exercícios!'),
    h("Código limpo"),
    ul(
      '**Indente**: cada nível de tag, dois espaços para dentro.',
      '**Minúsculas** em tags e atributos.',
      '**Aspas duplas** em todos os valores de atributo.',
      '**Uma linha em branco** entre blocos grandes (header, main, cada section…).',
      '**Nomes claros** em class e id: `botao-comprar`, não `b1`.',
      '**Comentários** só quando ajudam a entender algo que não é óbvio.',
    ),
    h("Ferramentas para achar erros"),
    ol(
      '**Validador oficial do W3C** (`validator.w3.org`): cole seu código ou envie o arquivo, e ele lista todos os erros, com a linha.',
      '**Inspecionar (F12)**: mostra como o navegador **entendeu** seu HTML. Se uma tag aparece em um lugar diferente do que você escreveu, tem erro ali perto.',
      '**VS Code**: colore o código e marca tags sem par. Com a extensão "Prettier", ele até arruma a indentação sozinho ao salvar.',
    ),
    h("Método para caçar um erro"),
    daily("Como um detetive", 'A página ficou estranha a partir de certo ponto? O erro quase sempre está **logo antes** desse ponto. Uma tag que não fechou, uma aspa esquecida… Vá olhando de baixo para cima a partir do lugar onde a página "quebra".'),
    ol(
      'Olhe onde a página começa a ficar errada.',
      'Procure no código logo **antes** desse ponto.',
      'Confira: toda tag que abriu, fechou? Na ordem certa? Toda aspa tem par?',
      'Ainda não achou? Comente metade do código com `<!-- -->` e veja se o problema some. Vá dividindo até encontrar.',
    ),
    warn('Copiar código da internet é normal, até para profissionais! Mas **leia e entenda** antes de colar. Código copiado sem entender é a maior fonte de erros misteriosos.'),
  ],
  recap: [
    'O navegador não avisa erros: ele adivinha.',
    'Feche as tags na ordem certa e confira as aspas.',
    'Código limpo: indentado, minúsculo, com nomes claros.',
    'Validador do W3C e o F12 ajudam a achar erros.',
  ],
  quiz: [
    {
      question: "O que o navegador faz quando encontra um erro de HTML?",
      options: [
        "Mostra uma mensagem de erro",
        "Não abre a página",
        "Tenta adivinhar e continua",
        "Corrige o arquivo automaticamente",
      ],
      answer: 2,
      explain: 'Ele é "tolerante": tenta consertar sozinho na hora de mostrar. Por isso os erros passam despercebidos.',
      why: ['Nenhuma mensagem aparece para quem visita.', 'A página abre, às vezes torta.', undefined, 'O arquivo continua com o erro; o navegador só "remenda" na hora de mostrar.'],
    },
    {
      question: "O que está errado em `<img src=\"foto.jpg alt=\"Praia\">`?",
      options: ["Falta fechar com `</img>`", "Faltou fechar as aspas do `src`", "`alt` deveria vir antes", "Nada"],
      answer: 1,
      explain: 'Depois de `foto.jpg` faltou o `"`. O navegador fica confuso sobre onde termina o valor.',
      why: ['`<img>` é vazia: não tem fechamento.', undefined, 'A ordem dos atributos não importa.', 'Tem um erro sim: conte as aspas.'],
    },
    {
      question: "A partir da metade, sua página inteira ficou em negrito. Qual é o suspeito mais provável?",
      options: [
        "Um `<strong>` que não foi fechado",
        "Falta de `<!DOCTYPE html>`",
        "Uma imagem sem `alt`",
        "O navegador está com defeito",
      ],
      answer: 0,
      explain: 'Um `<strong>` sem `</strong>` faz tudo o que vem depois ficar em negrito.',
      why: [undefined, 'O DOCTYPE não causaria um efeito a partir da metade da página.', 'Isso é um problema de acessibilidade, mas não muda o negrito.', 'Quase nunca é o navegador.'],
    },
    {
      question: "Qual site valida o seu HTML oficialmente?",
      options: ["google.com", "validator.w3.org", "html.com.br", "w3schools.com"],
      answer: 1,
      explain: 'O W3C é o consórcio que cuida dos padrões da web, e o validador dele é a referência.',
      why: ['O Google não valida HTML.', undefined, 'Não é o validador oficial.', 'É um site de tutoriais, não o validador oficial.'],
    },
  ],
  exercise: {
    title: "Caça aos erros",
    task: [
      'Esta página da Lanchonete do Zé tem **6 erros**. O corretor embaixo do editor vai te ajudando: conserte até não sobrar nenhum erro vermelho.',
      'Dica: tem tag que não existe, tag fechada na ordem errada, tag sem fechamento, atributo escrito errado e uma tag vazia que foi fechada.',
    ],
    starter: `<!DOCTYPE html>
<html lang="pt-BR">
<head>
  <meta charset="UTF-8">
  <title>Lanchonete do Zé</title>
</head>
<body>
  <titulo>Lanchonete do Zé</titulo>
  <p>O melhor <strong>X-tudo</p></strong>
  <ul>
    <li>X-salada: R$ 18,00</li>
    <li>X-bacon: R$ 22,00
  </ul>
  <img scr="imagens/pao.svg" alt="Pão de hambúrguer artesanal">
  <a herf="https://wa.me/5511999990000">Peça pelo WhatsApp</a>
  <p>Aberto todos os dias<br></br>das 18h às 23h</p>
</body>
</html>
`,
    checks: [
      { label: "Nenhum erro no corretor", test: ({ src }) => diagnose(src).every((d) => d.severity !== "error"), fail: 'O corretor ainda encontra erros (em vermelho, embaixo do editor). Leia a mensagem: ela diz a linha e o que fazer.' },
      { label: 'Título <h1> "Lanchonete do Zé"', test: withText("h1", /lanchonete/i), fail: '`<titulo>` não existe. Use `<h1>Lanchonete do Zé</h1>`.' },
      { label: "Todos os <li> fechados", test: ({ src }) => (src.match(/<li[\s>]/gi) ?? []).length === (src.match(/<\/li>/gi) ?? []).length, fail: 'Algum `<li>` está sem `</li>`. Confira o item do X-bacon.' },
      { label: "Imagem com src", test: withAttr("img", "src", /pao\.svg/), fail: 'O atributo da imagem é `src` (de *source*), não `scr`.' },
      { label: "Link com href", test: withAttr("a", "href", /wa\.me/), fail: 'O atributo do link é `href`, não `herf`.' },
      { label: "Sem </br>", test: source(/^(?![\s\S]*<\/br\s*>)/i), fail: '`<br>` é uma tag vazia: apague o `</br>`.' },
    ],
    hints: [
      'Comece pelo primeiro erro que o corretor apontar e vá descendo.',
      'O parágrafo do X-tudo deve ficar: `<p>O melhor <strong>X-tudo</strong></p>`',
    ],
    solution: `<!DOCTYPE html>
<html lang="pt-BR">
<head>
  <meta charset="UTF-8">
  <title>Lanchonete do Zé</title>
</head>
<body>
  <h1>Lanchonete do Zé</h1>
  <p>O melhor <strong>X-tudo</strong></p>
  <ul>
    <li>X-salada: R$ 18,00</li>
    <li>X-bacon: R$ 22,00</li>
  </ul>
  <img src="imagens/pao.svg" alt="Pão de hambúrguer artesanal">
  <a href="https://wa.me/5511999990000">Peça pelo WhatsApp</a>
  <p>Aberto todos os dias<br>das 18h às 23h</p>
</body>
</html>`,
  },
};

export const profissional: Lesson[] = [semantica, acessibilidade, seoHead, boasPraticas];
