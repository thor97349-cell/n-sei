import type { Lesson } from "../types";
import { code, daily, h, p, table, tip, ul, warn } from "../dsl";
import { atLeast, bodyText, has, withText } from "../checks";

const titulosParagrafos: Lesson = {
  slug: "titulos-e-paragrafos",
  title: "Títulos e parágrafos",
  description: "Organize o texto como um jornal: manchete, subtítulos e parágrafos.",
  minutes: 9,
  goals: [
    "Usar os seis níveis de título na ordem certa",
    "Saber quando usar <br> e <hr>",
    "Entender por que espaços extras somem",
  ],
  content: [
    h("Seis níveis de título"),
    p('O HTML tem seis tags de título, de `<h1>` (o mais importante) até `<h6>` (o menos importante):'),
    code(`<h1>Título 1</h1>
<h2>Título 2</h2>
<h3>Título 3</h3>
<h4>Título 4</h4>
<h5>Título 5</h5>
<h6>Título 6</h6>`),
    p('Eles funcionam como o **índice de um livro**: o `<h1>` é o nome do livro, os `<h2>` são os capítulos, os `<h3>` são as seções dentro de cada capítulo, e assim por diante.'),
    daily("Uma receita de bolo", 'Repare como uma receita já tem essa hierarquia naturalmente:'),
    code(`<h1>Bolo de cenoura</h1>
<p>Fofinho, rende 12 fatias e fica pronto em 50 minutos.</p>

<h2>Ingredientes</h2>
<h3>Massa</h3>
<p>3 cenouras, 4 ovos, 1 xícara de óleo, 2 xícaras de açúcar e 2 de farinha.</p>
<h3>Cobertura</h3>
<p>4 colheres de chocolate em pó, 1 de manteiga e 1 xícara de açúcar.</p>

<h2>Modo de preparo</h2>
<p>Bata a cenoura, os ovos e o óleo no liquidificador…</p>`),
    h("Regras dos títulos"),
    ul(
      'Use **um único `<h1>`** por página: o assunto principal.',
      '**Não pule níveis**: depois de um `<h2>`, o próximo nível é `<h3>`, não `<h5>`.',
      '**Não escolha o título pelo tamanho.** Se o `<h2>` está grande demais, mude o tamanho com CSS depois. O número indica importância, não aparência.',
    ),
    tip('O Google e os leitores de tela (programas que leem a página em voz alta para pessoas cegas) usam os títulos para entender e navegar pela página. Títulos bem organizados = site mais fácil de achar e de usar.'),
    h("Parágrafos e espaços"),
    p('Cada bloco de texto vai num `<p>`. E aqui vem uma surpresa: o navegador **ignora espaços e Enters extras** no código. Vários espaços viram um só:'),
    code(`<p>Este      texto    tem
muitos      espaços

e Enters, mas aparece numa linha só.</p>`),
    p('Para quebrar a linha **dentro** de um parágrafo, use `<br>`. É perfeito para endereços e poemas, onde a quebra faz parte do conteúdo:'),
    code(`<p>
  Padaria Pão Quente<br>
  Rua das Flores, 123<br>
  Centro — Belo Horizonte/MG
</p>`),
    warn('Não use vários `<br><br><br>` para dar espaço entre as coisas. Para separar assuntos, use parágrafos diferentes; para espaço visual, CSS.'),
    h("Linha divisória"),
    p('A tag `<hr>` (de *horizontal rule*) desenha uma linha que indica **mudança de assunto**:'),
    code(`<p>Fim da parte sobre pães.</p>
<hr>
<p>Agora, os bolos!</p>`),
  ],
  recap: [
    'Títulos vão de `<h1>` a `<h6>`, em ordem de importância.',
    'Um `<h1>` por página e nada de pular níveis.',
    'Espaços e Enters extras no código são ignorados; use `<br>` para quebrar linha.',
    '`<hr>` separa assuntos.',
  ],
  quiz: [
    {
      question: "Quantos níveis de título existem no HTML?",
      options: ["3", "5", "6", "Quantos você quiser"],
      answer: 2,
      explain: 'De `<h1>` até `<h6>`. Não existe `<h7>`.',
      why: ['Existem mais: vão até o `<h6>`.', 'Quase! Vão até o `<h6>`.', undefined, 'Só existem seis. Um `<h7>` seria tratado como uma tag desconhecida.'],
    },
    {
      question: 'Você está escrevendo a seção "Ingredientes" (logo abaixo do `<h1>`), mas acha o `<h2>` grande demais. O que fazer?',
      options: [
        "Usar `<h4>`, que é menor",
        "Usar `<h2>` e mudar o tamanho com CSS",
        "Usar `<p>` com tudo em maiúsculas",
        "Usar `<h1>` mesmo",
      ],
      answer: 1,
      explain: 'O nível do título diz a importância. A aparência se ajusta com CSS.',
      why: [
        'Pularia níveis (de h1 direto para h4) e bagunçaria o "índice" da página.',
        undefined,
        'Assim o Google e os leitores de tela nem saberiam que aquilo é um título.',
        'Teríamos dois `<h1>`. O ideal é um só por página.',
      ],
    },
    {
      question: "Você escreveu três Enters entre duas palavras no código. O que aparece na página?",
      options: ["Três linhas em branco", "Uma linha em branco", "Só um espaço entre as palavras", "Um erro"],
      answer: 2,
      explain: 'O navegador junta todos os espaços e Enters seguidos num espaço só.',
      why: [
        'Enters no código não viram linhas na página. Para isso existe o `<br>`.',
        'Nem uma linha: os Enters viram um único espaço.',
        undefined,
        'Não dá erro, o navegador simplesmente ignora o excesso.',
      ],
    },
    {
      question: "Qual é o melhor uso para `<br>`?",
      options: [
        "Separar dois parágrafos",
        "Quebrar as linhas de um endereço",
        "Criar um espaço grande entre seções",
        "Deixar o texto em negrito",
      ],
      answer: 1,
      explain: 'Num endereço (ou num poema) a quebra de linha faz parte do conteúdo. Esse é o lugar do `<br>`.',
      why: [
        'Parágrafos diferentes devem ser `<p>` diferentes.',
        undefined,
        'Espaço visual é com CSS (`margin`), que você vê no bônus.',
        'Negrito é com `<strong>`.',
      ],
    },
  ],
  exercise: {
    title: "Sua receita favorita",
    task: [
      'Escreva uma receita (de verdade ou inventada) com:',
      'Um único `<h1>` com o nome da receita.',
      'Pelo menos dois `<h2>`: um "Ingredientes" e um "Modo de preparo".',
      'Pelo menos dois parágrafos `<p>`.',
    ],
    starter: `<h1></h1>
`,
    checks: [
      { label: "Tem exatamente um <h1> com texto", test: (ctx) => ctx.doc.querySelectorAll("h1").length === 1 && withText("h1")(ctx), fail: 'A página deve ter **um** `<h1>` (nem zero, nem dois), com o nome da receita dentro.' },
      { label: "Tem pelo menos dois <h2>", test: atLeast("h2", 2), fail: 'Crie pelo menos dois subtítulos `<h2>`, por exemplo `<h2>Ingredientes</h2>` e `<h2>Modo de preparo</h2>`.' },
      { label: 'Tem um <h2> "Ingredientes"', test: withText("h2", /ingrediente/i), fail: 'Um dos `<h2>` deve ser "Ingredientes".' },
      { label: 'Tem um <h2> "Modo de preparo"', test: withText("h2", /preparo/i), fail: 'Um dos `<h2>` deve ser "Modo de preparo".' },
      { label: "Tem pelo menos dois parágrafos", test: atLeast("p", 2), fail: 'Escreva pelo menos dois `<p>`: um com os ingredientes e outro com o preparo.' },
    ],
    hints: [
      'Estrutura: `<h1>` → `<h2>Ingredientes</h2>` → `<p>` → `<h2>Modo de preparo</h2>` → `<p>`.',
      'Lembre de fechar cada título com a tag certa: `<h2>…</h2>`, não `<h2>…</h1>`.',
    ],
    solution: `<h1>Brigadeiro</h1>

<h2>Ingredientes</h2>
<p>1 lata de leite condensado, 1 colher de manteiga e 3 colheres de chocolate em pó.</p>

<h2>Modo de preparo</h2>
<p>Misture tudo numa panela em fogo baixo, mexendo até desgrudar do fundo.</p>
<p>Espere esfriar, enrole as bolinhas e passe no granulado.</p>`,
  },
};

const formatacao: Lesson = {
  slug: "formatacao-de-texto",
  title: "Formatando o texto",
  description: "Negrito, itálico, preço riscado, H₂O, m² e outros detalhes do dia a dia.",
  minutes: 10,
  goals: [
    "Destacar textos com significado (<strong>, <em>, <mark>)",
    "Riscar preços e escrever fórmulas e unidades",
    "Citar falas e explicar siglas",
  ],
  content: [
    p('Dentro de um parágrafo, você pode marcar palavras com significados especiais. Cada tag tem um propósito:'),
    table(
      ["Tag", "Significado", "Exemplo"],
      ['`<strong>`', 'Importante, urgente', '**Atenção:** loja fechada'],
      ['`<em>`', 'Ênfase (muda o sentido da frase)', 'Eu *não* disse isso'],
      ['`<mark>`', 'Destacado, como marca-texto', 'Resultado da busca'],
      ['`<small>`', 'Letras miúdas, avisos legais', 'Imagens ilustrativas'],
      ['`<del>` / `<ins>`', 'Removido / inserido', 'Preço antigo / novo'],
      ['`<sub>` / `<sup>`', 'Subscrito / sobrescrito', 'H₂O / m²'],
      ['`<code>` / `<kbd>`', 'Código / tecla', '`Ctrl + C`'],
      ['`<abbr>`', 'Abreviação ou sigla', 'CPF'],
    ),
    h("Ofertas do supermercado"),
    daily("Panfleto de promoção", 'Todo panfleto tem preço riscado, preço novo em destaque e letras miúdas no rodapé. Em HTML:'),
    code(`<h2>Oferta da semana</h2>
<p>Café 500 g: de <del>R$ 24,90</del> por <strong>R$ 17,90</strong></p>
<p><mark>Só até domingo!</mark></p>
<p><small>Imagens ilustrativas. Limite de 3 unidades por cliente.</small></p>`),
    h("Fórmulas, unidades e ordinais"),
    code(`<p>A água é H<sub>2</sub>O.</p>
<p>Apartamento de 65 m<sup>2</sup>, no 3<sup>o</sup> andar.</p>
<p>Para copiar, aperte <kbd>Ctrl</kbd> + <kbd>C</kbd>.</p>`),
    h("strong × b, em × i"),
    p('Talvez você veja por aí `<b>` (negrito) e `<i>` (itálico). Eles ainda funcionam, mas são só **visuais**. Já `<strong>` e `<em>` têm **significado**: um leitor de tela muda o tom de voz ao ler um `<strong>`. Prefira sempre os com significado.'),
    tip('Na dúvida: "é importante?" → `<strong>`. "Muda o sentido da frase se eu enfatizar?" → `<em>`. "É só um destaque visual?" → isso é trabalho do CSS.'),
    h("Citações e siglas"),
    code(`<blockquote>
  <p>“O sucesso é a soma de pequenos esforços repetidos dia após dia.”</p>
</blockquote>
<p>Como diz o ditado, <q>quem não é visto não é lembrado</q>.</p>
<p>Informe seu <abbr title="Cadastro de Pessoas Físicas">CPF</abbr>.</p>`),
    ul(
      '`<blockquote>` é uma citação longa, em bloco separado (o navegador recua a margem).',
      '`<q>` é uma citação curta no meio da frase (o navegador põe as aspas sozinho).',
      '`<abbr title="…">` mostra o significado da sigla quando passa o mouse por cima. Experimente no resultado acima!',
    ),
    warn('Não use `<strong>` em tudo. Se metade do texto está em negrito, nada se destaca.'),
  ],
  recap: [
    '`<strong>` = importante; `<em>` = ênfase; `<mark>` = destaque.',
    '`<del>` risca (preço antigo); `<sub>` e `<sup>` para H₂O e m².',
    '`<blockquote>` e `<q>` para citações; `<abbr title>` para siglas.',
    'Prefira tags com significado (`strong`, `em`) às só visuais (`b`, `i`).',
  ],
  quiz: [
    {
      question: "Qual tag usar para mostrar o preço antigo riscado?",
      options: ["`<small>`", "`<del>`", "`<sub>`", "`<mark>`"],
      answer: 1,
      explain: '`<del>` indica texto removido, e o navegador desenha riscado.',
      why: ['`<small>` é para letras miúdas, não risca nada.', undefined, '`<sub>` deixa o texto pequeno e mais baixo, como o 2 de H₂O.', '`<mark>` pinta o fundo como marca-texto.'],
    },
    {
      question: "Como escrever a fórmula da água, H₂O?",
      options: ["`H<sup>2</sup>O`", "`H<small>2</small>O`", "`H<sub>2</sub>O`", "`H<em>2</em>O`"],
      answer: 2,
      explain: '`<sub>` (subscrito) coloca o 2 pequeno e mais baixo.',
      why: ['`<sup>` coloca o número **em cima**, como em m².', '`<small>` diminui, mas não desce o número.', undefined, '`<em>` é ênfase, deixaria o 2 em itálico.'],
    },
    {
      question: "Qual a diferença entre `<strong>` e `<b>`?",
      options: [
        "Nenhuma, são iguais",
        "`<strong>` indica importância; `<b>` é só visual",
        "`<b>` é mais novo e recomendado",
        "`<strong>` deixa o texto maior",
      ],
      answer: 1,
      explain: 'Os dois aparecem em negrito, mas só o `<strong>` diz "isto é importante" para o Google e leitores de tela.',
      why: ['Na tela parecem iguais, mas o significado é diferente.', undefined, 'É o contrário: `<strong>` é o recomendado.', 'Nenhum dos dois muda o tamanho.'],
    },
    {
      question: 'O que acontece em `<abbr title="Imposto de Renda">IR</abbr>`?',
      options: [
        'Aparece "Imposto de Renda" no lugar de "IR"',
        'Aparece "IR", e o significado surge ao passar o mouse',
        "O texto fica sublinhado de vermelho como erro",
        "Nada, `title` não faz nada",
      ],
      answer: 1,
      explain: 'O `title` vira uma dica que aparece ao passar o mouse.',
      why: ['O conteúdo continua sendo "IR". O `title` é só a dica.', undefined, 'Alguns navegadores sublinham com pontinhos, mas não é sinal de erro.', 'O `title` mostra a dica ao passar o mouse, e leitores de tela podem ler.'],
    },
  ],
  exercise: {
    title: "Panfleto de promoção",
    task: [
      'Crie um `<h1>` **Promoção da semana**.',
      'Um parágrafo com um preço antigo riscado (`<del>`) e o preço novo em `<strong>`.',
      'Um parágrafo com **Só hoje!** marcado com `<mark>`.',
      'Um parágrafo anunciando um apartamento de **50 m²**, usando `<sup>` no 2.',
    ],
    starter: `<h1>Promoção da semana</h1>
`,
    checks: [
      { label: "Tem o título <h1>", test: withText("h1"), fail: 'Falta o `<h1>Promoção da semana</h1>`.' },
      { label: "Tem um preço riscado com <del>", test: withText("del", /\d/), fail: 'Coloque o preço antigo dentro de `<del>`, por exemplo `<del>R$ 20,00</del>`.' },
      { label: "Tem o preço novo em <strong>", test: withText("strong", /\d/), fail: 'Coloque o preço novo dentro de `<strong>`, por exemplo `<strong>R$ 15,00</strong>`.' },
      { label: "Tem um <mark>", test: withText("mark"), fail: 'Use `<mark>Só hoje!</mark>` dentro de um parágrafo.' },
      { label: "Tem m² usando <sup>", test: withText("sup", /^2$/), fail: 'Escreva `m<sup>2</sup>`: só o número 2 vai dentro do `<sup>`.' },
    ],
    hints: [
      'Preço: `<p>De <del>R$ 20,00</del> por <strong>R$ 15,00</strong></p>`',
      'Metro quadrado: `<p>Apartamento de 50 m<sup>2</sup></p>`',
    ],
    solution: `<h1>Promoção da semana</h1>
<p>Sabão em pó 1 kg: de <del>R$ 19,90</del> por <strong>R$ 12,90</strong></p>
<p><mark>Só hoje!</mark></p>
<p>Aluga-se apartamento de 50 m<sup>2</sup> perto do centro.</p>`,
  },
};

const entidades: Lesson = {
  slug: "caracteres-especiais",
  title: "Caracteres especiais e texto pré-formatado",
  description: "Como mostrar <, ©, espaços que não quebram e textos com o layout exato.",
  minutes: 8,
  goals: [
    "Mostrar símbolos como < e > na página",
    "Usar entidades como &copy; e &nbsp;",
    "Manter espaços e quebras com <pre>",
  ],
  content: [
    p('Se o `<` abre tags, como mostrar o texto "<p>" numa página, por exemplo num tutorial? Se você escrever direto, o navegador acha que é uma tag de verdade e ela some!'),
    p('A solução são as **entidades**: códigos que começam com `&` e terminam com `;`.'),
    table(
      ["Você escreve", "Aparece", "Quando usar"],
      ['`&lt;`', '<', 'Sinal de menor (*less than*)'],
      ['`&gt;`', '>', 'Sinal de maior (*greater than*)'],
      ['`&amp;`', '&', 'O próprio "e comercial"'],
      ['`&quot;`', '"', 'Aspas dentro de um atributo'],
      ['`&copy;`', '©', 'Direitos autorais no rodapé'],
      ['`&nbsp;`', '(espaço)', 'Espaço que não deixa a linha quebrar'],
      ['`&rarr;`', '→', 'Setinha'],
    ),
    code(`<p>Para fazer um parágrafo, use a tag &lt;p&gt;.</p>
<p>Pão &amp; Cia — Padaria e Confeitaria</p>
<p>&copy; 2026 Padaria Pão Quente. Todos os direitos reservados.</p>`),
    daily("Preço que não quebra", 'Já viu um site com "R$" no fim de uma linha e "10,00" na linha de baixo? Feio, né? Com `&nbsp;` (*non-breaking space*) o "R$" e o valor ficam sempre juntos: `R$&nbsp;10,00`.'),
    tip('Com `<meta charset="UTF-8">`, acentos, ç e emojis 😀 podem ser digitados direto. Você só **precisa** de entidades para `<`, `>` e `&`.'),
    h("Texto pré-formatado: <pre>"),
    p('Lembra que o navegador junta todos os espaços e Enters? A tag `<pre>` desliga isso: o texto aparece **exatamente** como você digitou, com uma fonte de largura fixa (todas as letras ocupam o mesmo espaço).'),
    code(`<pre>
   /\\_/\\
  ( o.o )   Miau!
   > ^ <
</pre>`),
    p('Ela é muito usada para mostrar código num site, junto com `<code>`:'),
    code(`<pre><code>&lt;h1&gt;Olá!&lt;/h1&gt;
&lt;p&gt;Meu primeiro site.&lt;/p&gt;</code></pre>`),
    warn('Dentro do `<pre>` as tags continuam funcionando! Para mostrar uma tag como texto, ainda precisa usar `&lt;` e `&gt;`.'),
  ],
  recap: [
    'Entidades começam com `&` e terminam com `;`.',
    '`&lt;` e `&gt;` mostram `<` e `>`; `&amp;` mostra `&`.',
    '`&copy;` = ©; `&nbsp;` = espaço que não quebra a linha.',
    '`<pre>` mantém espaços e quebras exatamente como digitados.',
  ],
  quiz: [
    {
      question: 'Como mostrar o texto "<p>" na página, sem virar uma tag?',
      options: ["`<p>`", "`&lt;p&gt;`", "`\"<p>\"`", "`<pre><p></pre>`"],
      answer: 1,
      explain: '`&lt;` vira `<` e `&gt;` vira `>`, e o navegador não confunde com uma tag.',
      why: ['Isso cria um parágrafo de verdade (invisível), não mostra o texto.', undefined, 'Aspas não impedem o navegador de ler como tag.', 'Dentro do `<pre>` as tags continuam funcionando.'],
    },
    {
      question: "O que `&copy;` mostra?",
      options: ["Um botão de copiar", "©", "O texto “copy”", "Nada"],
      answer: 1,
      explain: 'É o símbolo de copyright, muito usado em rodapés.',
      why: ['Entidades só mostram caracteres, não criam botões.', undefined, 'Com o `&` e o `;`, vira o símbolo ©.', 'Mostra sim: o ©.'],
    },
    {
      question: "Para que serve a tag `<pre>`?",
      options: [
        "Mostrar uma prévia da página",
        "Manter espaços e quebras de linha exatamente como digitados",
        "Carregar a página mais rápido",
        "Deixar o texto em itálico",
      ],
      answer: 1,
      explain: '`<pre>` = pré-formatado. O navegador respeita cada espaço e cada Enter.',
      why: ['Não tem nada a ver com prévia.', undefined, 'Não afeta a velocidade.', 'Itálico é com `<em>`. O `<pre>` usa uma fonte de largura fixa.'],
    },
    {
      question: "Por que usar `R$&nbsp;10,00` em vez de `R$ 10,00`?",
      options: [
        "Para o valor ficar em negrito",
        "Para o R$ e o valor nunca ficarem em linhas diferentes",
        "Porque o espaço normal não funciona em HTML",
        "Para o Google entender que é dinheiro",
      ],
      answer: 1,
      explain: '`&nbsp;` é um espaço "colado": a linha nunca quebra nele.',
      why: ['Não muda a aparência do texto.', undefined, 'O espaço normal funciona, só que a linha pode quebrar nele.', 'Não é para isso.'],
    },
  ],
  exercise: {
    title: "Mini tutorial",
    task: [
      'Escreva um parágrafo que mostre na tela o texto: **Use a tag <strong> para destacar** (a tag tem que aparecer como texto!).',
      'Escreva um rodapé (um `<p>`) com o símbolo **©**, usando `&copy;`.',
      'Crie um `<pre>` com um desenho ou poema de pelo menos **3 linhas**.',
    ],
    starter: ``,
    checks: [
      {
        label: 'Aparece "<strong>" como texto num parágrafo',
        test: withText("p", /<strong>/i),
        fail: 'O texto "<strong>" precisa **aparecer** na página. Se você escreveu `<strong>` direto, o navegador criou uma tag de verdade. Use `&lt;strong&gt;`.',
      },
      { label: "Tem o símbolo ©", test: ({ doc }) => bodyText(doc).includes("©"), fail: 'Escreva `&copy;` em algum parágrafo, por exemplo `<p>&copy; 2026 Meu Site</p>`.' },
      { label: "Tem um <pre>", test: has("pre"), fail: 'Crie um bloco `<pre>…</pre>`.' },
      {
        label: "O <pre> tem pelo menos 3 linhas",
        test: ({ doc }) => Array.from(doc.querySelectorAll("pre")).some((el) => (el.textContent ?? "").trim().split("\n").length >= 3),
        fail: 'Escreva pelo menos três linhas dentro do `<pre>`, dando Enter entre elas.',
      },
    ],
    hints: [
      'O parágrafo fica: `<p>Use a tag &lt;strong&gt; para destacar</p>`',
      'Rodapé: `<p>&copy; 2026 Meu primeiro site</p>`',
    ],
    solution: `<p>Use a tag &lt;strong&gt; para destacar</p>

<pre>
Batatinha quando nasce
se esparrama pelo chão,
menininha quando dorme
põe a mão no coração.
</pre>

<p>&copy; 2026 Meu primeiro site</p>`,
  },
};

export const texto: Lesson[] = [titulosParagrafos, formatacao, entidades];
