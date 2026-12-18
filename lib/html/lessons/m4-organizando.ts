import type { Lesson } from "../types";
import { code, daily, h, p, snippet, table, tip, ul, warn } from "../dsl";
import { atLeast, has, withText } from "../checks";

// CSS mínimo para as bordas das tabelas aparecerem nos exemplos.
const TABLE_CSS = `<style>
  /* CSS só para ver as bordas (você aprende CSS no bônus) */
  table, th, td { border: 1px solid #999; border-collapse: collapse; padding: 6px 10px; }
</style>`;

const listas: Lesson = {
  slug: "listas",
  title: "Listas",
  description: "Lista de compras, passo a passo de receita, ranking e glossário.",
  minutes: 9,
  goals: [
    "Criar listas com marcadores e numeradas",
    "Colocar uma lista dentro da outra",
    "Usar listas de definição",
  ],
  content: [
    h("Lista com marcadores: <ul>"),
    p('Quando a **ordem não importa**, use `<ul>` (*unordered list*). Cada item vai num `<li>` (*list item*):'),
    code(`<h3>Lista de compras</h3>
<ul>
  <li>Arroz</li>
  <li>Feijão</li>
  <li>Café</li>
</ul>`),
    h("Lista numerada: <ol>"),
    p('Quando a **ordem importa**, use `<ol>` (*ordered list*). O navegador numera sozinho:'),
    code(`<h3>Como fazer café</h3>
<ol>
  <li>Ferva a água.</li>
  <li>Coloque o pó no filtro.</li>
  <li>Despeje a água devagar.</li>
</ol>`),
    p('Se você tirar ou incluir um passo, a numeração se ajusta sozinha. Muito melhor do que digitar "1.", "2.", "3." na mão!'),
    p('O `<ol>` aceita alguns atributos:'),
    code(`<!-- Top 3 em contagem regressiva -->
<ol reversed>
  <li>Bronze</li>
  <li>Prata</li>
  <li>Ouro</li>
</ol>

<!-- Começa do 5 e usa letras -->
<ol start="5" type="A">
  <li>Quinta opção</li>
  <li>Sexta opção</li>
</ol>`),
    h("Lista dentro de lista"),
    p('Para criar subitens, coloque a nova lista **dentro do `<li>`**, antes de fechá-lo:'),
    code(`<ul>
  <li>Frutas
    <ul>
      <li>Banana</li>
      <li>Maçã</li>
    </ul>
  </li>
  <li>Limpeza
    <ul>
      <li>Detergente</li>
    </ul>
  </li>
</ul>`),
    warn('Dentro de `<ul>` e `<ol>` só pode ter `<li>`. A sublista vai **dentro de um `<li>`**, nunca solta entre dois itens.'),
    h("Lista de definições: <dl>"),
    p('Para pares de **termo e explicação** (glossário, perguntas frequentes, ficha técnica), use `<dl>`, com `<dt>` (termo) e `<dd>` (definição):'),
    code(`<dl>
  <dt>Prazo de entrega</dt>
  <dd>De 2 a 5 dias úteis.</dd>
  <dt>Troca</dt>
  <dd>Grátis em até 30 dias.</dd>
</dl>`),
    daily("Listas estão em todo lugar", 'O menu de um site? Uma lista de links. Os produtos de uma loja? Uma lista. Os comentários de um post? Uma lista. Quando você olhar um site agora, vai começar a enxergar listas por toda parte.'),
    snippet(`<!-- O menu de quase todo site é uma lista de links -->
<ul>
  <li><a href="index.html">Início</a></li>
  <li><a href="cardapio.html">Cardápio</a></li>
  <li><a href="contato.html">Contato</a></li>
</ul>`),
  ],
  recap: [
    '`<ul>` = sem ordem (marcadores); `<ol>` = com ordem (números).',
    'Todo item é um `<li>`, e só `<li>` vai direto dentro de `<ul>`/`<ol>`.',
    'Sublista: dentro do `<li>`.',
    '`<dl>` + `<dt>` + `<dd>` para termo e definição.',
  ],
  quiz: [
    {
      question: "Para os passos de uma receita, qual lista usar?",
      options: ["`<ul>`", "`<ol>`", "`<dl>`", "`<li>`"],
      answer: 1,
      explain: 'Os passos têm ordem, então `<ol>`: a lista numerada.',
      why: ['`<ul>` é para quando a ordem não importa, como uma lista de compras.', undefined, '`<dl>` é para termo + definição.', '`<li>` é o item, não a lista.'],
    },
    {
      question: "O que pode ficar diretamente dentro de um `<ul>`?",
      options: ["Qualquer tag", "Só `<li>`", "Só texto", "`<p>` e `<li>`"],
      answer: 1,
      explain: 'Os filhos diretos de `<ul>` e `<ol>` são sempre `<li>`. Dentro do `<li>` pode ter o que quiser.',
      why: ['Não: só `<li>`. Coloque as outras tags dentro dos `<li>`.', undefined, 'Texto vai dentro do `<li>`.', 'O `<p>` teria que ficar dentro de um `<li>`.'],
    },
    {
      question: "Onde fica uma sublista?",
      code: `<ul>
  <li>Frutas</li>
  <!-- ??? -->
</ul>`,
      options: [
        "Entre o `</li>` e o próximo `<li>`",
        "Dentro do `<li>` de Frutas, antes do `</li>`",
        "Depois do `</ul>`",
        "No `<head>`",
      ],
      answer: 1,
      explain: 'A sublista pertence ao item "Frutas", então fica dentro dele.',
      why: ['Ali ela ficaria solta dentro do `<ul>`, o que não é permitido.', undefined, 'Ficaria fora da lista, sem relação com "Frutas".', 'No `<head>` nada aparece na página.'],
    },
    {
      question: "Qual é a melhor tag para uma seção de perguntas frequentes (pergunta → resposta)?",
      options: ["`<ol>`", "`<dl>` com `<dt>` e `<dd>`", "`<table>`", "Vários `<br>`"],
      answer: 1,
      explain: 'Pares de termo e explicação são exatamente o caso da lista de definições.',
      why: ['As perguntas não precisam de número.', undefined, 'Tabelas são para dados em linhas e colunas.', 'Quebras de linha não dão estrutura nenhuma ao conteúdo.'],
    },
  ],
  exercise: {
    title: "Compras e receita",
    task: [
      'Crie uma lista de compras (`<ul>`) com pelo menos **3 itens**.',
      'Um dos itens deve ser **Frutas**, com uma sublista de pelo menos **2 frutas**.',
      'Crie uma lista numerada (`<ol>`) com pelo menos **3 passos** de alguma receita.',
    ],
    starter: `<h2>Lista de compras</h2>


<h2>Modo de preparo</h2>
`,
    checks: [
      { label: "Lista <ul> com 3+ itens", test: ({ doc }) => Array.from(doc.querySelectorAll("ul")).some((u) => u.querySelectorAll(":scope > li").length >= 3), fail: 'Sua `<ul>` precisa de pelo menos 3 `<li>` direto dentro dela.' },
      { label: 'Item "Frutas"', test: withText("li", /^frutas/i), fail: 'Crie um item que comece com o texto "Frutas": `<li>Frutas …</li>`.' },
      { label: "Sublista com 2+ frutas dentro de um <li>", test: atLeast("li > ul > li, li > ol > li", 2), fail: 'A sublista vai **dentro** do `<li>` de Frutas: `<li>Frutas <ul><li>Banana</li><li>Maçã</li></ul></li>`.' },
      { label: "Lista <ol> com 3+ passos", test: ({ doc }) => Array.from(doc.querySelectorAll("ol")).some((o) => o.querySelectorAll(":scope > li").length >= 3), fail: 'Crie uma `<ol>` com pelo menos 3 `<li>`.' },
      { label: "Nenhum <li> fora de lista", test: ({ doc }) => Array.from(doc.querySelectorAll("li")).every((li) => ["UL", "OL", "MENU"].includes(li.parentElement?.tagName ?? "")), fail: 'Tem `<li>` fora de `<ul>`/`<ol>`. Todo item precisa ficar dentro de uma lista.' },
    ],
    hints: [
      'Comece pela lista simples: `<ul><li>Arroz</li><li>Leite</li><li>Frutas</li></ul>`.',
      'Agora transforme o `<li>Frutas</li>` em: `<li>Frutas <ul><li>Banana</li><li>Maçã</li></ul></li>`.',
    ],
    solution: `<h2>Lista de compras</h2>
<ul>
  <li>Arroz</li>
  <li>Leite</li>
  <li>Frutas
    <ul>
      <li>Banana</li>
      <li>Maçã</li>
    </ul>
  </li>
</ul>

<h2>Modo de preparo</h2>
<ol>
  <li>Lave as frutas.</li>
  <li>Corte em pedaços.</li>
  <li>Bata no liquidificador com leite.</li>
</ol>`,
  },
};

const tabelas: Lesson = {
  slug: "tabelas",
  title: "Tabelas",
  description: "Horários, tabelas de preço e qualquer dado em linhas e colunas.",
  minutes: 12,
  goals: [
    "Montar tabelas com linhas, colunas e cabeçalho",
    "Usar <caption>, <thead>, <tbody> e <tfoot>",
    "Juntar células com colspan e rowspan",
  ],
  content: [
    p('Tabelas servem para **dados em linhas e colunas**, como uma planilha. As peças:'),
    table(
      ["Tag", "Significa"],
      ['`<table>`', 'A tabela inteira'],
      ['`<tr>`', 'Uma linha (*table row*)'],
      ['`<th>`', 'Uma célula de cabeçalho (*table header*), em negrito e centralizada'],
      ['`<td>`', 'Uma célula comum (*table data*)'],
      ['`<caption>`', 'O título da tabela'],
    ),
    p('A tabela é montada **linha por linha**: cada `<tr>` tem suas células dentro.'),
    code(`${TABLE_CSS}
<table>
  <caption>Cardápio de lanches</caption>
  <tr>
    <th>Lanche</th>
    <th>Preço</th>
  </tr>
  <tr>
    <td>X-burger</td>
    <td>R$ 18,00</td>
  </tr>
  <tr>
    <td>X-salada</td>
    <td>R$ 20,00</td>
  </tr>
</table>`),
    tip('Sem CSS, tabelas não têm bordas. Por isso os exemplos desta aula têm um pedacinho de `<style>` no topo. Não se preocupe com ele agora, você aprende no bônus de CSS.'),
    h("Cabeça, corpo e pé"),
    p('Em tabelas maiores, separe as partes com `<thead>` (cabeçalho), `<tbody>` (corpo) e `<tfoot>` (rodapé, para totais). Isso ajuda leitores de tela e permite, por exemplo, repetir o cabeçalho em cada página na impressão.'),
    daily("Extrato do mês", 'Um resumo de gastos é uma tabela clássica: cabeçalho com as colunas, corpo com cada gasto e rodapé com o total.'),
    code(`${TABLE_CSS}
<table>
  <caption>Gastos de março</caption>
  <thead>
    <tr><th>Data</th><th>Descrição</th><th>Valor</th></tr>
  </thead>
  <tbody>
    <tr><td>05/03</td><td>Mercado</td><td>R$ 320,00</td></tr>
    <tr><td>10/03</td><td>Conta de luz</td><td>R$ 145,90</td></tr>
    <tr><td>18/03</td><td>Farmácia</td><td>R$ 62,40</td></tr>
  </tbody>
  <tfoot>
    <tr><th colspan="2">Total</th><td>R$ 528,30</td></tr>
  </tfoot>
</table>`),
    h("Juntando células"),
    ul(
      '`colspan="2"`: a célula ocupa **2 colunas** (como o "Total" acima).',
      '`rowspan="2"`: a célula ocupa **2 linhas**.',
    ),
    code(`${TABLE_CSS}
<table>
  <caption>Horário de aulas</caption>
  <tr><th></th><th>Segunda</th><th>Terça</th></tr>
  <tr><th>7h</th><td rowspan="2">Matemática (aula dupla)</td><td>Português</td></tr>
  <tr><th>8h</th><td>História</td></tr>
  <tr><th>9h</th><td colspan="2">Educação Física (todas as turmas)</td></tr>
</table>`),
    warn('Antigamente usavam tabelas para montar o layout do site inteiro (colunas, menus…). **Não faça isso**: tabela é só para dados. Layout se faz com CSS.'),
    tip('`<th scope="col">` diz que o cabeçalho é da coluna; `scope="row"`, da linha. Ajuda muito quem usa leitor de tela em tabelas grandes.'),
  ],
  recap: [
    '`<table>` → `<tr>` (linhas) → `<th>` (cabeçalho) ou `<td>` (dado).',
    '`<caption>` dá título à tabela.',
    '`<thead>`, `<tbody>` e `<tfoot>` organizam as partes.',
    '`colspan` junta colunas; `rowspan` junta linhas.',
    'Tabela é para dados, não para layout.',
  ],
  quiz: [
    {
      question: "O que é um `<tr>`?",
      options: ["Uma coluna", "Uma linha", "Uma célula", "O título"],
      answer: 1,
      explain: '`tr` = *table row*, uma linha da tabela.',
      why: ['Não existe tag de coluna: as colunas surgem das células de cada linha.', undefined, 'Células são `<td>` e `<th>`.', 'O título é o `<caption>`.'],
    },
    {
      question: "Qual a diferença entre `<th>` e `<td>`?",
      options: [
        "Nenhuma",
        "`<th>` é célula de cabeçalho; `<td>` é célula de dado",
        "`<th>` é uma linha; `<td>` é uma coluna",
        "`<td>` é mais nova",
      ],
      answer: 1,
      explain: '`<th>` rotula a coluna ou linha; `<td>` guarda os dados.',
      why: ['Elas têm significados diferentes (e aparência padrão diferente).', undefined, 'As duas são células. A linha é o `<tr>`.', 'As duas existem desde sempre.'],
    },
    {
      question: 'Uma célula de "Total" deve ocupar o espaço de 3 colunas. Como?',
      options: ['`<td rowspan="3">`', '`<td colspan="3">`', '`<td width="3">`', '`<td span="3">`'],
      answer: 1,
      explain: '`colspan` estica a célula por várias colunas.',
      why: ['`rowspan` estica para baixo, por várias linhas.', undefined, '`width` seria a largura em pixels, não a quantidade de colunas.', 'Esse atributo não existe em `<td>`.'],
    },
    {
      question: "Quando usar uma tabela?",
      options: [
        "Para organizar o layout do site em colunas",
        "Para dados que fazem sentido em linhas e colunas",
        "Para centralizar uma imagem",
        "Sempre que tiver mais de um parágrafo",
      ],
      answer: 1,
      explain: 'Horários, preços, notas, extratos… Dados de planilha.',
      why: ['Isso era feito antigamente, mas hoje layout se faz com CSS.', undefined, 'Isso se faz com CSS.', 'Parágrafos não precisam de tabela.'],
    },
  ],
  exercise: {
    title: "Tabela de preços",
    task: [
      'Crie uma tabela com o título (`<caption>`) **Tabela de preços**.',
      'Um `<thead>` com uma linha de cabeçalho com pelo menos **2 colunas** (ex.: Produto e Preço).',
      'Um `<tbody>` com pelo menos **3 linhas** de produtos.',
    ],
    starter: `${TABLE_CSS}

`,
    checks: [
      { label: "Tem uma <table>", test: has("table"), fail: 'Comece com `<table>` e termine com `</table>`.' },
      { label: "Tem <caption> com texto", test: withText("table caption"), fail: 'Coloque `<caption>Tabela de preços</caption>` logo depois do `<table>`.' },
      { label: "<thead> com 2+ cabeçalhos <th>", test: atLeast("thead th", 2), fail: 'Dentro de `<thead>`, crie uma linha `<tr>` com pelo menos dois `<th>`.' },
      { label: "<tbody> com 3+ linhas", test: atLeast("tbody tr", 3), fail: 'Dentro de `<tbody>`, crie pelo menos três `<tr>`. Cada linha é um produto.' },
      {
        label: "Cada linha do corpo tem células <td>",
        test: ({ doc }) => {
          const rows = Array.from(doc.querySelectorAll("tbody tr"));
          return rows.length > 0 && rows.every((r) => r.querySelectorAll("td").length >= 1);
        },
        fail: 'Toda linha do `<tbody>` precisa de células `<td>`: `<tr><td>Pão</td><td>R$ 1,00</td></tr>`.',
      },
    ],
    hints: [
      'Ordem: `<table>` → `<caption>` → `<thead>` → `<tbody>` → `</table>`.',
      'Cabeçalho: `<thead><tr><th>Produto</th><th>Preço</th></tr></thead>`',
      'Uma linha do corpo: `<tr><td>Pão francês</td><td>R$ 0,90</td></tr>`',
    ],
    solution: `${TABLE_CSS}

<table>
  <caption>Tabela de preços</caption>
  <thead>
    <tr>
      <th>Produto</th>
      <th>Preço</th>
    </tr>
  </thead>
  <tbody>
    <tr><td>Pão francês</td><td>R$ 0,90</td></tr>
    <tr><td>Bolo de cenoura</td><td>R$ 25,00</td></tr>
    <tr><td>Café expresso</td><td>R$ 6,00</td></tr>
  </tbody>
</table>`,
  },
};

const divSpan: Lesson = {
  slug: "div-span-class-id",
  title: "Caixas: div, span, class e id",
  description: "Agrupe pedaços da página e dê nomes a eles para estilizar depois.",
  minutes: 10,
  goals: [
    "Entender elementos de bloco e de linha",
    "Agrupar conteúdo com <div> e <span>",
    "Dar nomes com class e id",
  ],
  content: [
    h("Bloco × linha"),
    p('Todo elemento do HTML se comporta de um destes dois jeitos:'),
    ul(
      '**Bloco** (*block*): ocupa a largura toda e começa numa linha nova. Ex.: `<h1>`, `<p>`, `<ul>`, `<div>`.',
      '**Linha** (*inline*): ocupa só o espaço do conteúdo e fica no meio do texto. Ex.: `<a>`, `<strong>`, `<img>`, `<span>`.',
    ),
    code(`<style>
  /* Bordas só para enxergar o tamanho de cada elemento */
  * { outline: 1px dashed #e67e22; }
</style>
<h2>Sou bloco: ocupo a linha toda</h2>
<p>Também sou bloco. Mas <strong>eu</strong> e <a href="#">eu</a> somos de linha.</p>`),
    h("<div>: a caixa genérica"),
    p('`<div>` (de *division*) é uma caixa de bloco **sem significado nenhum**. Serve só para agrupar coisas, geralmente para estilizar com CSS depois.'),
    code(`<div class="cartao">
  <h3>Bolo de pote</h3>
  <p>Ninho com Nutella</p>
  <p class="preco">R$ 14,00</p>
</div>`),
    h("<span>: o pedacinho genérico"),
    p('`<span>` é a mesma ideia, só que de linha: marca um pedacinho de texto sem mudar nada, para estilizar depois.'),
    code(`<p>Frete <span class="gratis">grátis</span> acima de R$ 99.</p>`),
    h("class e id: dando nomes"),
    table(
      ["", "class", "id"],
      ['**Pode repetir?**', 'Sim, em quantos elementos quiser', 'Não, é único na página'],
      ['**Vários por elemento?**', 'Sim: `class="cartao destaque"`', 'Não, só um'],
      ['**Uso típico**', 'Estilizar grupos de coisas iguais', 'Âncora de link (`#contato`) e elementos únicos'],
      ['**No CSS**', '`.cartao`', '`#contato`'],
    ),
    daily("Uniforme × CPF", 'A `class` é como o **uniforme** de uma escola: vários alunos usam o mesmo, e um aluno pode usar o da escola e o do time. O `id` é como o **CPF**: cada pessoa tem o seu e não pode repetir.'),
    code(`<style>
  .cartao { border: 1px solid #ccc; border-radius: 8px; padding: 8px 12px; margin: 8px 0; }
  .destaque { background: #fff7d6; }
</style>
<div class="cartao">Bolo de pote — R$ 14,00</div>
<div class="cartao destaque">Torta de limão — R$ 12,00 ⭐</div>
<div class="cartao">Brownie — R$ 9,00</div>`),
    tip('Nomes de classe: minúsculas, sem acento e com hífen no lugar do espaço: `preco-antigo`, `botao-comprar`. Escolha nomes que digam **o que é**, não como parece: `aviso` é melhor do que `texto-vermelho`.'),
    warn('Não saia colocando `<div>` em tudo. Se existe uma tag com significado (`<p>`, `<ul>`, `<nav>`…), use ela. A `<div>` é para quando nenhuma outra serve. Na aula de semântica você vai ver as opções.'),
  ],
  recap: [
    'Elementos de **bloco** ocupam a linha toda; de **linha** ficam no meio do texto.',
    '`<div>` agrupa blocos; `<span>` marca pedaços de texto. Nenhum dos dois tem significado.',
    '`class` pode repetir e combinar; `id` é único.',
  ],
  quiz: [
    {
      question: "Qual a diferença entre `<div>` e `<span>`?",
      options: [
        "`<div>` é de bloco; `<span>` é de linha",
        "`<span>` é mais nova",
        "`<div>` só pode ter texto",
        "Não há diferença",
      ],
      answer: 0,
      explain: 'Os dois são "genéricos", mas a `<div>` é uma caixa (bloco) e o `<span>` um trecho dentro do texto (linha).',
      why: [undefined, 'As duas existem há muito tempo.', 'A `<div>` pode ter qualquer coisa dentro.', 'Uma quebra a linha e a outra não.'],
    },
    {
      question: "Você quer estilizar 10 cartões de produto do mesmo jeito. O que usar?",
      options: ['`id="cartao"` em todos', '`class="cartao"` em todos', '`name="cartao"`', 'Uma `<table>`'],
      answer: 1,
      explain: 'Classes existem justamente para repetir.',
      why: ['Um `id` não pode se repetir na página.', undefined, '`name` é usado em formulários.', 'Cartões de produto não são dados de tabela.'],
    },
    {
      question: "Como dar duas classes para o mesmo elemento?",
      options: ['`class="cartao" class="destaque"`', '`class="cartao destaque"`', '`class="cartao, destaque"`', '`class="cartao+destaque"`'],
      answer: 1,
      explain: 'Basta separar por espaço dentro do mesmo atributo.',
      why: ['Repetir o atributo não funciona: o navegador usa só o primeiro.', undefined, 'Vírgula não separa classes.', 'O sinal de mais não separa classes.'],
    },
    {
      question: "Qual destes elementos é de **linha** (inline)?",
      options: ["`<p>`", "`<h2>`", "`<a>`", "`<ul>`"],
      answer: 2,
      explain: 'Links ficam no meio do texto, sem quebrar a linha.',
      why: ['Parágrafos são blocos.', 'Títulos são blocos.', undefined, 'Listas são blocos.'],
    },
  ],
  exercise: {
    title: "Cartões de produto",
    task: [
      'Crie **duas** `<div>` com a classe `cartao`.',
      'Cada cartão deve ter um `<h3>` com o nome do produto e um `<p>` com a classe `preco`.',
      'Em algum lugar, use um `<span>` com a classe `desconto` (ex.: "10% off").',
    ],
    starter: `<style>
  .cartao { border: 1px solid #ccc; border-radius: 8px; padding: 8px 12px; margin: 8px 0; }
  .preco { font-weight: bold; }
  .desconto { background: #d1fae5; color: #065f46; padding: 0 4px; border-radius: 4px; }
</style>

`,
    checks: [
      { label: "2 ou mais div.cartao", test: atLeast("div.cartao", 2), fail: 'Crie duas `<div class="cartao">…</div>`. Atenção: `class`, não `id`, e o nome é `cartao` (sem acento).' },
      { label: "Cada cartão tem um <h3>", test: ({ doc }) => { const c = Array.from(doc.querySelectorAll("div.cartao")); return c.length >= 2 && c.every((d) => d.querySelector("h3")); }, fail: 'Coloque um `<h3>` com o nome do produto **dentro** de cada cartão.' },
      { label: 'Cada cartão tem um <p class="preco">', test: ({ doc }) => { const c = Array.from(doc.querySelectorAll("div.cartao")); return c.length >= 2 && c.every((d) => d.querySelector("p.preco")); }, fail: 'Coloque um `<p class="preco">R$ …</p>` dentro de cada cartão.' },
      { label: 'Tem um <span class="desconto">', test: has("span.desconto"), fail: 'Use `<span class="desconto">10% off</span>` em algum texto.' },
    ],
    hints: [
      'Um cartão: `<div class="cartao"><h3>Brownie</h3><p class="preco">R$ 9,00</p></div>`',
      'O span pode ficar dentro do preço: `<p class="preco">R$ 9,00 <span class="desconto">10% off</span></p>`',
    ],
    solution: `<style>
  .cartao { border: 1px solid #ccc; border-radius: 8px; padding: 8px 12px; margin: 8px 0; }
  .preco { font-weight: bold; }
  .desconto { background: #d1fae5; color: #065f46; padding: 0 4px; border-radius: 4px; }
</style>

<div class="cartao">
  <h3>Brownie</h3>
  <p class="preco">R$ 9,00 <span class="desconto">10% off</span></p>
</div>

<div class="cartao">
  <h3>Bolo de pote</h3>
  <p class="preco">R$ 14,00</p>
</div>`,
  },
};

export const organizando: Lesson[] = [listas, tabelas, divSpan];
