import type { Lesson } from "../types";
import { code, daily, h, p, snippet, table, tip, ul, warn } from "../dsl";
import { has, withAttr, withText } from "../checks";

const VIDEO = "https://interactive-examples.mdn.mozilla.net/media/cc0-videos/flower.mp4";
const AUDIO = "https://interactive-examples.mdn.mozilla.net/media/cc0-audio/t-rex-roar.mp3";

const links: Lesson = {
  slug: "links",
  title: "Links",
  description: "Leve as pessoas para outras páginas, para o WhatsApp, para o e-mail e para o telefone.",
  minutes: 12,
  goals: [
    "Criar links para outros sites e para outras páginas suas",
    "Abrir o WhatsApp, o e-mail e o telefone com um clique",
    "Pular para uma parte da mesma página",
  ],
  content: [
    p('Links são o que transforma páginas soltas numa **teia**. A tag é `<a>` e o destino vai no atributo `href`:'),
    code(`<a href="https://www.wikipedia.org">Abrir a Wikipédia</a>`),
    h("Endereço completo × endereço relativo"),
    table(
      ["Tipo", "Exemplo", "Quando usar"],
      ['**Absoluto**', '`https://www.ibge.gov.br`', 'Para outro site. Sempre começa com `https://`.'],
      ['**Relativo**', '`contato.html`', 'Para uma página do **seu** site, na mesma pasta.'],
      ['**Relativo em pasta**', '`produtos/bolos.html`', 'Página dentro de uma pasta do seu site.'],
      ['**Subir uma pasta**', '`../index.html`', '`..` quer dizer "a pasta de cima".'],
    ),
    snippet(`<!-- Menu de um site com várias páginas -->
<a href="index.html">Início</a>
<a href="sobre.html">Sobre nós</a>
<a href="produtos/bolos.html">Bolos</a>`),
    warn('Esquecer o `https://` é um erro clássico: `href="www.google.com"` é tratado como um arquivo chamado "www.google.com" dentro do seu site, e o link quebra.'),
    h("Abrir em outra aba"),
    p('Para não tirar a pessoa do seu site, use `target="_blank"`. Junto, coloque `rel="noopener"` por segurança: isso impede a outra página de mexer na aba do seu site.'),
    code(`<a href="https://www.instagram.com" target="_blank" rel="noopener">Siga a gente no Instagram</a>`),
    h("Links do dia a dia"),
    daily("O site da loja do bairro", 'Os links mais úteis para um pequeno negócio nem levam a outra página: eles abrem apps do celular.'),
    code(`<!-- Abre conversa no WhatsApp com mensagem pronta -->
<a href="https://wa.me/5511999990000?text=Oi!%20Quero%20fazer%20um%20pedido">Pedir pelo WhatsApp</a>

<!-- Abre o discador do celular -->
<a href="tel:+5511999990000">Ligar: (11) 99999-0000</a>

<!-- Abre o app de e-mail -->
<a href="mailto:contato@padaria.com.br">contato@padaria.com.br</a>`),
    ul(
      '**WhatsApp**: `https://wa.me/` + código do país (55) + DDD + número, tudo junto, sem espaço nem traço. O `?text=` já deixa uma mensagem escrita (espaços viram `%20`).',
      '**Telefone**: `tel:` + o número. No celular, abre a ligação.',
      '**E-mail**: `mailto:` + o endereço.',
    ),
    h("Pular para uma parte da página"),
    p('Dê um `id` para qualquer elemento e aponte o link para ele com `#`. É assim que funcionam os menus de páginas longas e o "voltar ao topo":'),
    code(`<a href="#horarios">Ver horários</a>

<p>(imagine muito conteúdo aqui…)</p>
<p style="height: 300px">↓ role para baixo</p>

<h2 id="horarios">Horários</h2>
<p>Segunda a sábado, das 7h às 20h.</p>
<a href="#">Voltar ao topo</a>`),
    h("Texto de link bom"),
    table(
      ["Ruim ❌", "Bom ✅"],
      ['Para ver o cardápio, `clique aqui`.', 'Veja o `cardápio completo`.'],
      ['`Saiba mais`', '`Saiba mais sobre a entrega`'],
    ),
    tip('Quem usa leitor de tela costuma ouvir **só a lista de links** da página. Uma lista com dez "clique aqui" não ajuda ninguém. O texto do link deve dizer para onde ele leva.'),
  ],
  recap: [
    'Link: `<a href="destino">texto</a>`.',
    'Outro site: `https://…` completo. Seu site: caminho relativo (`sobre.html`).',
    '`target="_blank" rel="noopener"` abre em nova aba.',
    '`https://wa.me/55…`, `tel:` e `mailto:` abrem WhatsApp, telefone e e-mail.',
    '`href="#id"` pula para o elemento com aquele `id`.',
  ],
  quiz: [
    {
      question: "Qual atributo faz um link abrir em uma nova aba?",
      options: ['`href="_blank"`', '`target="_blank"`', '`new="tab"`', '`open="new"`'],
      answer: 1,
      explain: '`target="_blank"` abre numa nova aba (e combine com `rel="noopener"`).',
      why: ['O `href` é o destino. Com `_blank` ali, o link tentaria abrir um arquivo chamado "_blank".', undefined, 'Esse atributo não existe.', 'Esse atributo não existe.'],
    },
    {
      question: "Qual link abre o discador do celular?",
      options: ['`<a href="phone:11999990000">`', '`<a href="tel:+5511999990000">`', '`<a href="call:11999990000">`', '`<a href="whatsapp:11999990000">`'],
      answer: 1,
      explain: 'O prefixo é `tel:`.',
      why: ['O prefixo certo é `tel:`, não `phone:`.', undefined, '`call:` não existe.', 'Para WhatsApp, use `https://wa.me/55…`.'],
    },
    {
      question: 'Como criar um link que leva até `<h2 id="contato">` na mesma página?',
      options: ['`<a href="contato">`', '`<a href="#contato">`', '`<a id="contato">`', '`<a href="id=contato">`'],
      answer: 1,
      explain: 'O `#` antes do nome indica "um id nesta página".',
      why: ['Sem o `#`, o navegador procura um **arquivo** chamado "contato".', undefined, 'Isso só daria um id ao próprio link, sem levar a lugar nenhum.', 'O formato é só `#contato`.'],
    },
    {
      question: "Qual o melhor texto para um link?",
      options: ['"Clique aqui"', '"Aqui"', '"Veja o cardápio completo"', '"Link"'],
      answer: 2,
      explain: 'O texto diz para onde o link leva, mesmo lido fora do contexto.',
      why: ['Fora do contexto, não diz nada sobre o destino.', 'Fora do contexto, não diz nada sobre o destino.', undefined, 'Não diz para onde leva.'],
    },
  ],
  exercise: {
    title: "Página de contato da loja",
    task: [
      'Crie uma página de contato com:',
      'Um link para o **WhatsApp** (`https://wa.me/55…`).',
      'Um link de **telefone** (`tel:`) e um de **e-mail** (`mailto:`).',
      'Um link para o **Instagram** (`https://www.instagram.com`) que abra em **nova aba**.',
      'Um link **"Ver horários"** que pule para um título com `id="horarios"`, mais abaixo na página.',
    ],
    starter: `<h1>Fale com a gente</h1>

<!-- Seus links aqui -->


<h2>Horários</h2>
<p>Segunda a sábado, das 8h às 18h.</p>
`,
    checks: [
      { label: "Link do WhatsApp", test: withAttr("a", "href", /^https:\/\/(wa\.me|api\.whatsapp\.com)\//i), fail: 'Crie um link com `href="https://wa.me/5511999990000"` (troque pelo número que quiser, só números).' },
      { label: "Link de telefone", test: withAttr("a", "href", /^tel:\+?\d/i), fail: 'Falta o link de telefone: `href="tel:+5511999990000"`.' },
      { label: "Link de e-mail", test: withAttr("a", "href", /^mailto:\S+@\S+/i), fail: 'Falta o link de e-mail: `href="mailto:contato@loja.com"`.' },
      {
        label: "Link do Instagram abrindo em nova aba",
        test: ({ doc }) => Array.from(doc.querySelectorAll("a[href*='instagram.com']")).some((a) => a.getAttribute("target") === "_blank"),
        fail: 'O link do Instagram precisa de `target="_blank"` para abrir em nova aba (e é bom ter `rel="noopener"` junto).',
      },
      { label: 'Link para "#horarios"', test: has('a[href="#horarios"]'), fail: 'Crie `<a href="#horarios">Ver horários</a>`.' },
      { label: 'Elemento com id="horarios"', test: has("#horarios"), fail: 'O link aponta para `#horarios`, mas nenhum elemento tem `id="horarios"`. Coloque no título: `<h2 id="horarios">`.' },
    ],
    hints: [
      'WhatsApp: `<a href="https://wa.me/5511999990000">Chamar no WhatsApp</a>`',
      'Instagram: `<a href="https://www.instagram.com" target="_blank" rel="noopener">Instagram</a>`',
      'O id vai no título lá de baixo: `<h2 id="horarios">Horários</h2>`',
    ],
    solution: `<h1>Fale com a gente</h1>

<p><a href="#horarios">Ver horários</a></p>
<p><a href="https://wa.me/5511999990000?text=Oi!">Chamar no WhatsApp</a></p>
<p><a href="tel:+5511999990000">Ligar: (11) 99999-0000</a></p>
<p><a href="mailto:contato@loja.com.br">contato@loja.com.br</a></p>
<p><a href="https://www.instagram.com" target="_blank" rel="noopener">Siga no Instagram</a></p>

<h2 id="horarios">Horários</h2>
<p>Segunda a sábado, das 8h às 18h.</p>`,
  },
};

const imagens: Lesson = {
  slug: "imagens",
  title: "Imagens",
  description: "Coloque fotos e ilustrações, escreva bons textos alternativos e adicione legendas.",
  minutes: 11,
  goals: [
    "Inserir imagens com <img>",
    "Escrever um bom texto alternativo (alt)",
    "Escolher o formato certo e adicionar legenda",
  ],
  content: [
    p('A tag `<img>` é vazia (não tem fechamento) e precisa de dois atributos:'),
    ul(
      '`src` (*source*, fonte): o endereço da imagem.',
      '`alt` (*alternative*): uma descrição em texto da imagem.',
    ),
    code(`<img src="imagens/gato.svg" alt="Gato laranja dormindo enrolado">`),
    p('O `src` segue as mesmas regras dos links: pode ser um caminho no seu site (`imagens/gato.svg`) ou um endereço completo (`https://…`).'),
    h("O texto alternativo (alt)"),
    p('O `alt` é lido em voz alta para pessoas cegas, aparece quando a imagem não carrega (internet ruim!) e ajuda o Google a entender a foto. Descreva o que importa na imagem:'),
    table(
      ["Ruim ❌", "Bom ✅"],
      ['`alt="imagem"`', '`alt="Bolo de chocolate com morangos por cima"`'],
      ['`alt="foto1.jpg"`', '`alt="Fachada da padaria com toldo vermelho"`'],
      ['`alt="logo"`', '`alt="Padaria Pão Quente"` (o nome escrito no logo)'],
    ),
    tip('Imagem só de enfeite, que não acrescenta nada (um risquinho decorativo, por exemplo)? Use `alt=""` vazio. Assim o leitor de tela pula ela. Mas **nunca deixe sem o atributo alt**.'),
    h("Tamanho"),
    p('Use `width` (largura) e `height` (altura), em pixels, **sem** o "px":'),
    code(`<img src="imagens/pizza.svg" alt="Pizza de calabresa" width="160" height="120">`),
    p('Informar o tamanho evita que a página "pule" enquanto a imagem carrega, porque o navegador já reserva o espaço.'),
    h("Qual formato usar?"),
    table(
      ["Formato", "Bom para"],
      ['**JPG**', 'Fotos'],
      ['**PNG**', 'Imagens com fundo transparente, prints de tela'],
      ['**WebP / AVIF**', 'Fotos bem mais leves (formatos modernos)'],
      ['**SVG**', 'Logos e ícones: nunca perdem a qualidade, em qualquer tamanho'],
      ['**GIF**', 'Animações curtinhas'],
    ),
    h("Imagem com legenda"),
    p('Para uma imagem com legenda, como numa revista, use `<figure>` e `<figcaption>`:'),
    code(`<figure>
  <img src="imagens/padaria.svg" alt="Fachada da padaria com toldo listrado" width="240">
  <figcaption>Nossa loja no centro, desde 1998.</figcaption>
</figure>`),
    h("Imagem que é um link"),
    p('Coloque a `<img>` dentro de um `<a>`: a imagem inteira fica clicável.'),
    code(`<a href="https://www.google.com/maps" target="_blank" rel="noopener">
  <img src="imagens/mapa.svg" alt="Ver como chegar no Google Maps" width="200">
</a>`),
    daily("Fotos de produtos", 'Numa loja online, o `alt` de cada produto deveria ser o nome dele: `alt="Tênis de corrida azul, tamanho 40"`. Quem não enxerga a foto entende o que está comprando.'),
    tip('Página longa com muitas fotos? Adicione `loading="lazy"` nas imagens lá de baixo: elas só carregam quando a pessoa rola até perto delas, e o site abre mais rápido.'),
    warn('Não pegue qualquer imagem do Google: quase todas têm dono. Use as suas próprias fotos ou bancos gratuitos, como Unsplash e Pexels.'),
  ],
  recap: [
    '`<img src="…" alt="…">`: não tem fechamento.',
    'Todo `<img>` precisa de `alt`. Decorativa? `alt=""`.',
    '`width` e `height` evitam que a página pule.',
    '`<figure>` + `<figcaption>` para imagem com legenda.',
  ],
  quiz: [
    {
      question: "Qual atributo diz **qual** imagem mostrar?",
      options: ["`alt`", "`src`", "`href`", "`img`"],
      answer: 1,
      explain: '`src` (source) é o endereço do arquivo da imagem.',
      why: ['O `alt` é a descrição em texto, não o arquivo.', undefined, '`href` é dos links (`<a>`).', '`img` é o nome da tag, não um atributo.'],
    },
    {
      question: "Qual destes é o melhor `alt` para a foto de um produto?",
      options: ['`alt="foto"`', '`alt="IMG_2034.jpg"`', '`alt="Caneca branca com estampa de gato, 300 ml"`', 'Sem alt'],
      answer: 2,
      explain: 'Descreve o que importa: o que é, como é, e um detalhe útil.',
      why: ['"foto" não descreve nada.', 'O nome do arquivo não ajuda ninguém.', undefined, 'Sem `alt`, o leitor de tela pode ler o nome do arquivo, ou pular a imagem.'],
    },
    {
      question: "Qual formato é melhor para um logo?",
      options: ["JPG", "SVG", "GIF", "Tanto faz"],
      answer: 1,
      explain: 'SVG é desenhado com formas, então fica nítido em qualquer tamanho e costuma ser bem leve.',
      why: ['JPG é ótimo para fotos, mas logos ficam borrados nas bordas.', undefined, 'GIF serve para animações simples.', 'Faz diferença na qualidade e no peso do arquivo.'],
    },
    {
      question: "Como colocar uma legenda embaixo da imagem do jeito certo?",
      options: [
        "`<img>` seguido de um `<p>`",
        "`<figure>` com `<img>` e `<figcaption>`",
        "O atributo `caption` na `<img>`",
        "O atributo `title` na `<img>`",
      ],
      answer: 1,
      explain: '`<figure>` agrupa a imagem e a `<figcaption>`, ligando uma à outra.',
      why: ['Funciona visualmente, mas nada diz que o parágrafo é a legenda daquela imagem.', undefined, 'Esse atributo não existe.', 'O `title` só aparece ao passar o mouse, e não funciona no celular.'],
    },
  ],
  exercise: {
    title: "Vitrine com legenda",
    task: [
      'Crie um `<figure>` com a imagem `imagens/pizza.svg`.',
      'Dê para a imagem um `alt` descritivo (pelo menos 3 palavras) e `width="200"`.',
      'Adicione uma `<figcaption>` com o nome e o preço da pizza.',
      'Bônus (opcional): uma segunda imagem, `imagens/gato.svg`, que seja um link.',
    ],
    starter: `<h1>Pizzaria Forno a Lenha</h1>
`,
    checks: [
      { label: "Tem um <figure>", test: has("figure"), fail: 'Crie um `<figure>…</figure>` para agrupar imagem e legenda.' },
      { label: "Tem uma imagem dentro do <figure>", test: has("figure img"), fail: 'Coloque a `<img>` **dentro** do `<figure>`.' },
      { label: "A imagem usa imagens/pizza.svg", test: withAttr("figure img", "src", /pizza\.svg$/i), fail: 'O `src` deve ser `"imagens/pizza.svg"`. Confira se não escreveu `scr` ou esqueceu as aspas.' },
      {
        label: "O alt tem pelo menos 3 palavras",
        test: withAttr("figure img", "alt", /^\s*\S+\s+\S+\s+\S+/),
        fail: 'Escreva um `alt` que descreva a imagem com pelo menos 3 palavras, por exemplo `alt="Pizza de calabresa com azeitonas"`.',
      },
      { label: 'A imagem tem width="200"', test: withAttr("figure img", "width", /^200$/), fail: 'Adicione `width="200"` na `<img>` (só o número, sem "px").' },
      { label: "Tem uma <figcaption> com texto", test: withText("figure figcaption"), fail: 'Coloque `<figcaption>Nome da pizza — R$ 50</figcaption>` dentro do `<figure>`, depois da imagem.' },
    ],
    hints: [
      'Estrutura: `<figure>` → `<img …>` → `<figcaption>…</figcaption>` → `</figure>`.',
      'A imagem: `<img src="imagens/pizza.svg" alt="Pizza de calabresa com azeitonas" width="200">`',
    ],
    solution: `<h1>Pizzaria Forno a Lenha</h1>

<figure>
  <img src="imagens/pizza.svg" alt="Pizza de calabresa com azeitonas" width="200">
  <figcaption>Calabresa grande — R$ 52,00</figcaption>
</figure>

<a href="https://www.instagram.com" target="_blank" rel="noopener">
  <img src="imagens/gato.svg" alt="Conheça o Tom, o gato da pizzaria" width="120">
</a>`,
  },
};

const midia: Lesson = {
  slug: "video-audio-e-mapas",
  title: "Vídeo, áudio e conteúdo incorporado",
  description: "Coloque vídeos, músicas, vídeos do YouTube e mapas do Google na sua página.",
  minutes: 10,
  goals: [
    "Usar <video> e <audio> com controles",
    "Incorporar YouTube e Google Maps com <iframe>",
    "Entender as regras do autoplay",
  ],
  content: [
    h("Vídeo"),
    code(`<video src="${VIDEO}" controls width="320"></video>`),
    p('Diferente da `<img>`, o `<video>` tem fechamento. Atributos úteis:'),
    table(
      ["Atributo", "O que faz"],
      ['`controls`', 'Mostra play, volume, tela cheia. **Quase sempre você quer isso.**'],
      ['`poster="capa.jpg"`', 'Imagem mostrada antes de dar o play.'],
      ['`muted`', 'Começa sem som.'],
      ['`autoplay`', 'Começa sozinho. Só funciona junto com `muted`.'],
      ['`loop`', 'Repete sem parar.'],
      ['`playsinline`', 'No iPhone, toca dentro da página em vez de abrir em tela cheia.'],
    ),
    tip('Atributos como `controls` e `muted` são **booleanos**: só de escrever, já estão ligados. Não precisa de `="true"`.'),
    daily("Fundo animado de um site", 'Sabe aqueles sites com um vídeo rodando de fundo, sem som? É isto: `<video src="praia.mp4" autoplay muted loop playsinline></video>`.'),
    warn('Os navegadores **bloqueiam** vídeos que começam sozinhos com som (seria muito irritante, né?). Se quiser `autoplay`, coloque `muted` junto.'),
    h("Áudio"),
    code(`<audio src="${AUDIO}" controls></audio>`),
    p('Funciona igual ao vídeo, mas sem imagem. Ótimo para podcasts, músicas e mensagens.'),
    h("Vários formatos com <source>"),
    p('Nem todo navegador toca todo formato. Com `<source>` você oferece opções e o navegador escolhe a primeira que consegue tocar. O texto no final só aparece se nenhuma funcionar:'),
    snippet(`<video controls width="320">
  <source src="receita.webm" type="video/webm">
  <source src="receita.mp4" type="video/mp4">
  Seu navegador não consegue tocar este vídeo.
</video>`),
    h("YouTube e Google Maps: o <iframe>"),
    p('O `<iframe>` abre **uma página dentro da sua página**. É assim que se coloca vídeo do YouTube e mapa do Google:'),
    ul(
      '**YouTube**: no vídeo, clique em **Compartilhar → Incorporar** e copie o código.',
      '**Google Maps**: procure o endereço, clique em **Compartilhar → Incorporar um mapa** e copie o código.',
    ),
    snippet(`<iframe
  src="https://www.youtube.com/embed/CODIGO_DO_VIDEO"
  title="Como fazer pão caseiro"
  width="560" height="315"
  allowfullscreen>
</iframe>

<iframe
  src="https://www.google.com/maps/embed?pb=..."
  title="Mapa até a padaria"
  width="400" height="300"
  loading="lazy">
</iframe>`),
    tip('Sempre coloque um `title` no `<iframe>` descrevendo o que tem nele. É o que o leitor de tela anuncia.'),
    daily("O site do restaurante", 'Quase todo site de restaurante tem: um vídeo do prato no topo, o mapa no rodapé e o link do WhatsApp. Agora você já sabe fazer os três!'),
  ],
  recap: [
    '`<video>` e `<audio>` precisam de `controls` para mostrar os botões.',
    '`autoplay` só funciona com `muted`.',
    '`<source>` oferece vários formatos.',
    '`<iframe>` incorpora YouTube, Google Maps e outros sites. Sempre com `title`.',
  ],
  quiz: [
    {
      question: "Seu vídeo apareceu, mas sem botão de play. O que faltou?",
      options: ["`autoplay`", "`controls`", "`play`", "`buttons`"],
      answer: 1,
      explain: '`controls` mostra os controles: play, volume, tela cheia.',
      why: ['`autoplay` tenta iniciar sozinho, mas não mostra botões.', undefined, 'Esse atributo não existe.', 'Esse atributo não existe.'],
    },
    {
      question: "Você colocou `autoplay` e o vídeo não começa sozinho. Por quê?",
      options: [
        "Faltou o `muted`",
        "Faltou o `loop`",
        "`autoplay` não existe",
        "Vídeos precisam estar no YouTube",
      ],
      answer: 0,
      explain: 'Navegadores só deixam começar sozinho se estiver sem som.',
      why: [undefined, '`loop` só faz repetir.', 'Existe, mas tem essa regra do `muted`.', 'Vídeos podem estar no seu próprio site.'],
    },
    {
      question: "Como colocar um vídeo do YouTube na sua página?",
      options: [
        '`<video src="https://youtube.com/watch?v=…">`',
        "Com um `<iframe>` copiado de Compartilhar → Incorporar",
        '`<a href="youtube">`',
        "Não é possível",
      ],
      answer: 1,
      explain: 'O YouTube gera o código do `<iframe>` pronto para você.',
      why: ['O endereço do YouTube é uma página, não um arquivo de vídeo. O `<video>` não consegue tocar.', undefined, 'Isso só cria um link para o YouTube.', 'É possível sim, com `<iframe>`.'],
    },
    {
      question: "O que o `<iframe>` faz?",
      options: [
        "Coloca uma moldura em volta da imagem",
        "Mostra outra página dentro da sua página",
        "Cria um formulário",
        "Divide a página em colunas",
      ],
      answer: 1,
      explain: 'É uma "janela" para outro conteúdo: vídeo, mapa, formulário do Google etc.',
      why: ['Molduras se fazem com CSS (`border`).', undefined, 'Formulários são com `<form>`.', 'Colunas se fazem com CSS.'],
    },
  ],
  exercise: {
    title: "Página multimídia",
    task: [
      `Crie um \`<video>\` com \`controls\` e o vídeo \`${VIDEO}\`.`,
      `Crie um \`<audio>\` com \`controls\` e o áudio \`${AUDIO}\`.`,
      'Crie um `<iframe>` com qualquer `src` e um `title` descrevendo o conteúdo.',
    ],
    starter: `<h1>Minha página multimídia</h1>
`,
    checks: [
      { label: "Tem um <video> com controls", test: has("video[controls]"), fail: 'Crie um `<video>` com o atributo `controls`.' },
      {
        label: "O vídeo tem um arquivo (src)",
        test: ({ doc }) => Array.from(doc.querySelectorAll("video")).some((v) => v.getAttribute("src") || v.querySelector("source[src]")),
        fail: 'Seu `<video>` não tem `src`. Coloque o endereço do vídeo: `<video src="…" controls></video>`.',
      },
      { label: "Tem um <audio> com controls e src", test: (ctx) => has("audio[controls]")(ctx) && (withAttr("audio", "src")(ctx) || has("audio source[src]")(ctx)), fail: 'Crie `<audio src="…" controls></audio>`.' },
      { label: "Tem um <iframe> com src", test: withAttr("iframe", "src"), fail: 'Crie um `<iframe src="…"></iframe>`. Pode ser qualquer endereço, como `https://www.youtube.com/embed/…`.' },
      { label: "O <iframe> tem title", test: withAttr("iframe", "title"), fail: 'Adicione um `title` no `<iframe>` dizendo o que tem nele. Ex.: `title="Mapa da loja"`.' },
    ],
    hints: [
      `Vídeo: \`<video src="${VIDEO}" controls width="320"></video>\``,
      'Iframe: `<iframe src="https://www.youtube.com/embed/dQw4w9WgXcQ" title="Vídeo de exemplo"></iframe>`',
    ],
    solution: `<h1>Minha página multimídia</h1>

<video src="${VIDEO}" controls width="320"></video>

<audio src="${AUDIO}" controls></audio>

<iframe
  src="https://www.youtube.com/embed/dQw4w9WgXcQ"
  title="Vídeo de exemplo do YouTube"
  width="320" height="180">
</iframe>`,
  },
};

export const linksEMidia: Lesson[] = [links, imagens, midia];
