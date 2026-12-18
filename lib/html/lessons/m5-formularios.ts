import type { Lesson } from "../types";
import { code, daily, h, p, table, tip, ul, warn } from "../dsl";
import { atLeast, has, labelled, withAttr, withText } from "../checks";

const formulariosBasicos: Lesson = {
  slug: "formularios",
  title: "Formulários: o básico",
  description: "Login, busca e contato: como a página recebe informações das pessoas.",
  minutes: 12,
  goals: [
    "Montar um formulário com <form>, <input>, <label> e <button>",
    "Ligar cada campo ao seu rótulo",
    "Entender o name, o action e o method",
  ],
  content: [
    p('Formulários são como a página **conversa** com quem está do outro lado: login, cadastro, busca, pedido, pesquisa de satisfação… Tudo começa com a tag `<form>`:'),
    code(`<form>
  <label for="email">E-mail</label>
  <input type="email" id="email" name="email">

  <label for="senha">Senha</label>
  <input type="password" id="senha" name="senha">

  <button type="submit">Entrar</button>
</form>`),
    p('Experimente digitar e clicar em **Entrar** no resultado acima. Aqui no curso o envio é simulado: aparece um aviso mostrando os dados que seriam enviados.'),
    h("As peças"),
    table(
      ["Peça", "Para que serve"],
      ['`<form>`', 'Embrulha os campos. Quando enviado, junta tudo e manda para algum lugar.'],
      ['`<input>`', 'Um campo. O `type` define o tipo: texto, e-mail, senha… É uma tag vazia.'],
      ['`<label>`', 'O rótulo do campo, o texto que diz o que preencher.'],
      ['`<button type="submit">`', 'O botão que envia o formulário.'],
    ),
    h("Ligando o rótulo ao campo"),
    p('O `for` do `<label>` tem que ser **igual ao `id`** do `<input>`. Parece detalhe, mas faz duas coisas importantes:'),
    ul(
      'Clicar no texto do rótulo coloca o cursor no campo (no celular, isso ajuda muito, porque o alvo de toque fica maior).',
      'O leitor de tela anuncia "E-mail, campo de texto". Sem o rótulo, a pessoa cega ouve só "campo de texto" e não sabe o que digitar.',
    ),
    p('Outro jeito, sem `for`/`id`, é colocar o campo **dentro** do label:'),
    code(`<label>
  Nome completo
  <input type="text" name="nome">
</label>`),
    warn('O `placeholder` (aquele texto cinza dentro do campo) **não substitui** o `<label>`: ele some quando a pessoa começa a digitar, e aí ela esquece o que era para preencher.'),
    h("O atributo name"),
    p('O `name` é o "nome da gaveta" onde o valor vai ser guardado no envio. Sem `name`, o campo **não é enviado**! O servidor recebe algo como `email=ana@gmail.com&senha=123456`.'),
    h("Para onde vai? action e method"),
    ul(
      '`action`: o endereço que recebe os dados. Sem ele, os dados vão para a própria página.',
      '`method="get"`: os dados vão **no endereço** (`?q=pizza`). Bom para buscas, que dá para compartilhar o link.',
      '`method="post"`: os dados vão **escondidos** no corpo do envio. Use para senhas, cadastros e tudo que é pessoal.',
    ),
    daily("A busca do Google é um formulário", 'Olhe só: este formulário, num site de verdade, faria uma busca no Google. Quando você pesquisa algo lá, o endereço fica `google.com/search?q=sua+busca`. Esse `q` é o `name` do campo!'),
    code(`<form action="https://www.google.com/search" method="get">
  <label for="busca">Pesquisar</label>
  <input type="search" id="busca" name="q">
  <button type="submit">Buscar</button>
</form>`),
    tip('Para o formulário realmente **guardar** os dados (num banco de dados ou mandando um e-mail), precisa de um programa no servidor. Isso já é outra linguagem. Mas existem serviços prontos, como o **Formspree** e o **Google Forms**, que recebem os dados para você: basta colocar o endereço deles no `action`.'),
  ],
  recap: [
    '`<form>` embrulha os campos; `<button type="submit">` envia.',
    'Todo `<input>` precisa de um `<label>` ligado (`for` = `id`).',
    'Sem `name`, o campo não é enviado.',
    '`get` para buscas; `post` para dados pessoais e senhas.',
  ],
  quiz: [
    {
      question: 'Como ligar `<label>` a `<input id="cpf">`?',
      options: ['`<label name="cpf">`', '`<label for="cpf">`', '`<label id="cpf">`', '`<label href="#cpf">`'],
      answer: 1,
      explain: 'O `for` do label aponta para o `id` do campo.',
      why: ['`name` é para o envio dos dados, não liga o label.', undefined, 'Isso daria o mesmo id para dois elementos, e ids não se repetem.', 'Labels não usam `href`.'],
    },
    {
      question: "Um campo foi preenchido, mas o valor não chegou no envio. O que provavelmente faltou?",
      options: ["O `id`", "O `name`", "O `placeholder`", "O `<label>`"],
      answer: 1,
      explain: 'Só campos com `name` são enviados.',
      why: ['O `id` liga o label, mas não entra no envio.', undefined, 'O placeholder é só uma dica visual.', 'O label é importante, mas não afeta o envio.'],
    },
    {
      question: "Qual `type` esconde o que a pessoa digita com bolinhas?",
      options: ['`type="hidden"`', '`type="secret"`', '`type="password"`', '`type="private"`'],
      answer: 2,
      explain: '`password` mostra ••••• no lugar das letras.',
      why: ['`hidden` esconde o **campo inteiro**, que nem aparece.', 'Esse tipo não existe.', undefined, 'Esse tipo não existe.'],
    },
    {
      question: "Num formulário de login, qual `method` usar?",
      options: ["`get`", "`post`", "Tanto faz", "Nenhum"],
      answer: 1,
      explain: 'Com `post`, a senha não aparece no endereço (nem fica no histórico do navegador).',
      why: ['Com `get`, a senha apareceria no endereço: `?senha=123456`. Péssimo!', undefined, 'Faz diferença sim: com `get` os dados aparecem no endereço.', 'Sem `method`, o padrão é `get`, que expõe a senha.'],
    },
  ],
  exercise: {
    title: "Tela de login",
    task: [
      'Crie um `<form>` com `method="post"`.',
      'Um campo de **e-mail** (`type="email"`) e um de **senha** (`type="password"`), ambos com `name`.',
      'Cada campo com seu `<label>` ligado (use `for` igual ao `id`).',
      'Um botão de envio com o texto **Entrar**.',
    ],
    starter: `<h1>Entrar na conta</h1>
`,
    checks: [
      { label: 'Tem <form method="post">', test: withAttr("form", "method", /^post$/i), fail: 'Crie `<form method="post">…</form>` envolvendo os campos.' },
      { label: "Campo de e-mail com name", test: withAttr('form input[type="email"]', "name"), fail: 'Dentro do form, crie `<input type="email" id="email" name="email">`.' },
      { label: "Campo de senha com name", test: withAttr('form input[type="password"]', "name"), fail: 'Dentro do form, crie `<input type="password" id="senha" name="senha">`.' },
      {
        label: "Os dois campos têm <label> ligado",
        test: labelled('input[type="email"], input[type="password"]'),
        fail: 'Algum campo está sem label ligado. O `for` do label precisa ser **exatamente igual** ao `id` do input: `<label for="email">` + `<input id="email">`.',
      },
      { label: 'Botão "Entrar"', test: (ctx) => withText("form button", /entrar/i)(ctx) || withAttr('form input[type="submit"]', "value", /entrar/i)(ctx), fail: 'Crie `<button type="submit">Entrar</button>` dentro do form.' },
    ],
    hints: [
      'Campo + label: `<label for="email">E-mail</label>` e `<input type="email" id="email" name="email">`',
      'Confira se tudo está **entre** `<form method="post">` e `</form>`.',
    ],
    solution: `<h1>Entrar na conta</h1>

<form method="post">
  <label for="email">E-mail</label>
  <input type="email" id="email" name="email">

  <label for="senha">Senha</label>
  <input type="password" id="senha" name="senha">

  <button type="submit">Entrar</button>
</form>`,
  },
};

const tiposDeCampo: Lesson = {
  slug: "tipos-de-campo",
  title: "Tipos de campo",
  description: "Datas, números, caixas de seleção, opções, listas e textos longos.",
  minutes: 13,
  goals: [
    "Conhecer os principais tipos de <input>",
    "Usar radio, checkbox e select do jeito certo",
    "Agrupar campos com <fieldset>",
  ],
  content: [
    p('O `type` do `<input>` muda totalmente o campo. No celular, muda até o teclado que aparece! Teste cada um no resultado abaixo:'),
    code(`<p><label>Nome <input type="text" name="nome"></label></p>
<p><label>E-mail <input type="email" name="email"></label></p>
<p><label>Celular <input type="tel" name="celular"></label></p>
<p><label>Quantidade <input type="number" name="qtd" min="1" max="10"></label></p>
<p><label>Data <input type="date" name="data"></label></p>
<p><label>Horário <input type="time" name="hora"></label></p>
<p><label>Cor favorita <input type="color" name="cor"></label></p>
<p><label>Volume <input type="range" name="volume" min="0" max="100"></label></p>
<p><label>Foto <input type="file" name="foto" accept="image/*"></label></p>`),
    tip('No celular, `type="tel"` abre o teclado de números, `type="email"` mostra o @ no teclado e `type="date"` abre um calendário. Usar o tipo certo facilita muito a vida de quem preenche.'),
    h("Escolha uma: radio"),
    p('Para escolher **só uma** opção. O segredo: todos do grupo têm o **mesmo `name`**. É isso que faz marcar um desmarcar o outro. O `value` é o que será enviado.'),
    code(`<p>Tamanho:</p>
<label><input type="radio" name="tamanho" value="P"> Pequena</label>
<label><input type="radio" name="tamanho" value="M" checked> Média</label>
<label><input type="radio" name="tamanho" value="G"> Grande</label>`),
    h("Escolha várias: checkbox"),
    code(`<p>Adicionais:</p>
<label><input type="checkbox" name="extra" value="borda"> Borda recheada</label>
<label><input type="checkbox" name="extra" value="bacon"> Bacon</label>
<label><input type="checkbox" name="termos"> Li e aceito os termos</label>`),
    p('`checked` deixa a opção já marcada quando a página abre.'),
    h("Lista de opções: select"),
    code(`<label for="estado">Estado</label>
<select id="estado" name="estado">
  <option value="">Selecione…</option>
  <option value="BA">Bahia</option>
  <option value="MG">Minas Gerais</option>
  <option value="SP" selected>São Paulo</option>
</select>`),
    tip('Muitas opções (como os 27 estados)? Use `<select>`. Poucas (2 a 5) e todas visíveis ajudam a decidir? Use `radio`.'),
    h("Texto longo: textarea"),
    code(`<label for="obs">Observações</label><br>
<textarea id="obs" name="obs" rows="4" cols="30">Sem cebola, por favor.</textarea>`),
    p('Diferente do `<input>`, o `<textarea>` tem fechamento, e o texto entre as tags é o valor inicial.'),
    h("Agrupando: fieldset e legend"),
    p('`<fieldset>` agrupa campos relacionados e `<legend>` dá o título do grupo. É especialmente importante para radios e checkboxes: o leitor de tela anuncia "Tamanho, Pequena, botão de opção".'),
    daily("Pedido de pizza", 'Um formulário completo, como num app de delivery:'),
    code(`<form>
  <fieldset>
    <legend>Tamanho</legend>
    <label><input type="radio" name="tamanho" value="media" required> Média</label>
    <label><input type="radio" name="tamanho" value="grande"> Grande</label>
  </fieldset>

  <fieldset>
    <legend>Adicionais</legend>
    <label><input type="checkbox" name="extra" value="borda"> Borda recheada</label>
    <label><input type="checkbox" name="extra" value="catupiry"> Catupiry</label>
  </fieldset>

  <p>
    <label for="sabor">Sabor</label>
    <select id="sabor" name="sabor">
      <option>Calabresa</option>
      <option>Marguerita</option>
      <option>Frango com catupiry</option>
    </select>
  </p>

  <p>
    <label for="obs2">Observações</label><br>
    <textarea id="obs2" name="obs" rows="3"></textarea>
  </p>

  <button type="submit">Fazer pedido</button>
</form>`),
  ],
  recap: [
    'O `type` muda o campo e o teclado do celular: `email`, `tel`, `number`, `date`…',
    '`radio` = escolhe uma (mesmo `name`); `checkbox` = escolhe várias.',
    '`<select>` + `<option>` para listas; `<textarea>` para textos longos.',
    '`<fieldset>` + `<legend>` agrupam e dão título.',
  ],
  quiz: [
    {
      question: "Os botões de opção (radio) deixam marcar vários ao mesmo tempo. O que está errado?",
      options: [
        "Faltou o `checked`",
        "Eles estão com `name` diferentes",
        "Deveriam ser `checkbox`",
        "Faltou o `<fieldset>`",
      ],
      answer: 1,
      explain: 'Radios só funcionam como grupo quando compartilham o mesmo `name`.',
      why: ['`checked` só define qual começa marcado.', undefined, 'Checkbox permitiria marcar vários de propósito, o contrário do que queremos.', 'O fieldset ajuda na organização, mas não forma o grupo.'],
    },
    {
      question: 'Num formulário de "Quais assuntos te interessam?", com várias respostas possíveis, use:',
      options: ['`type="radio"`', '`type="checkbox"`', "`<select>` simples", '`type="text"`'],
      answer: 1,
      explain: 'Várias escolhas = checkbox.',
      why: ['Radio só deixa escolher uma.', undefined, 'O select simples só permite uma escolha.', 'A pessoa teria que digitar, e cada um escreveria de um jeito.'],
    },
    {
      question: "Qual campo usar para a pessoa escrever um comentário de vários parágrafos?",
      options: ['`<input type="text">`', "`<textarea>`", '`<input type="long">`', "`<p>`"],
      answer: 1,
      explain: '`<textarea>` aceita várias linhas.',
      why: ['O `input` de texto tem uma linha só.', undefined, 'Esse tipo não existe.', '`<p>` mostra texto, não deixa digitar.'],
    },
    {
      question: "Por que usar `type=\"tel\"` no campo de celular, e não `type=\"text\"`?",
      options: [
        "Para validar se o número existe",
        "Para abrir o teclado numérico no celular",
        "Para ligar automaticamente",
        "Não faz diferença",
      ],
      answer: 1,
      explain: 'O tipo certo traz o teclado certo e facilita o preenchimento.',
      why: ['O HTML não tem como saber se um número existe.', undefined, 'Não liga para ninguém, só muda o teclado.', 'No celular faz muita diferença.'],
    },
  ],
  exercise: {
    title: "Pedido de açaí",
    task: [
      'Monte um formulário de pedido com:',
      'Um `<fieldset>` com `<legend>` contendo pelo menos **2 radios** de tamanho, todos com o **mesmo name**.',
      'Pelo menos **2 checkboxes** de adicionais.',
      'Um `<select>` com pelo menos **2 opções** (ex.: forma de pagamento).',
      'Um `<textarea>` de observações e um botão de envio.',
    ],
    starter: `<h1>Monte seu açaí</h1>
<form>

</form>
`,
    checks: [
      { label: "<fieldset> com <legend>", test: withText("fieldset legend"), fail: 'Crie `<fieldset><legend>Tamanho</legend> … </fieldset>`.' },
      {
        label: "2+ radios com o mesmo name",
        test: ({ doc }) => {
          const counts = new Map<string, number>();
          doc.querySelectorAll('input[type="radio"]').forEach((r) => {
            const n = r.getAttribute("name") ?? "";
            if (n) counts.set(n, (counts.get(n) ?? 0) + 1);
          });
          return [...counts.values()].some((c) => c >= 2);
        },
        fail: 'Crie pelo menos dois `<input type="radio">` com o **mesmo** `name` (ex.: `name="tamanho"`) e `value` diferentes.',
      },
      { label: "2+ checkboxes", test: atLeast('input[type="checkbox"]', 2), fail: 'Crie pelo menos dois `<input type="checkbox">` para os adicionais.' },
      { label: "<select> com 2+ opções", test: atLeast("select option", 2), fail: 'Crie `<select name="pagamento">` com pelo menos dois `<option>` dentro.' },
      { label: "Tem <textarea>", test: has("textarea"), fail: 'Crie `<textarea name="obs"></textarea>` (lembre: ele tem fechamento!).' },
      { label: "Tem botão de envio", test: (ctx) => has("form button")(ctx) || has('form input[type="submit"]')(ctx), fail: 'Coloque um `<button type="submit">Pedir</button>` dentro do form.' },
    ],
    hints: [
      'Radios: `<label><input type="radio" name="tamanho" value="300"> 300 ml</label>`, e repita com outro value.',
      'Select: `<select name="pagamento"><option>Pix</option><option>Cartão</option></select>`',
    ],
    solution: `<h1>Monte seu açaí</h1>
<form>
  <fieldset>
    <legend>Tamanho</legend>
    <label><input type="radio" name="tamanho" value="300"> 300 ml</label>
    <label><input type="radio" name="tamanho" value="500"> 500 ml</label>
  </fieldset>

  <fieldset>
    <legend>Adicionais</legend>
    <label><input type="checkbox" name="extra" value="granola"> Granola</label>
    <label><input type="checkbox" name="extra" value="leite-ninho"> Leite Ninho</label>
    <label><input type="checkbox" name="extra" value="banana"> Banana</label>
  </fieldset>

  <p>
    <label for="pagamento">Pagamento</label>
    <select id="pagamento" name="pagamento">
      <option>Pix</option>
      <option>Cartão</option>
      <option>Dinheiro</option>
    </select>
  </p>

  <p>
    <label for="obs">Observações</label><br>
    <textarea id="obs" name="obs" rows="3"></textarea>
  </p>

  <button type="submit">Pedir</button>
</form>`,
  },
};

const validacao: Lesson = {
  slug: "validacao",
  title: "Validação de formulários",
  description: "Campos obrigatórios, tamanho mínimo, CEP, idade… sem uma linha de JavaScript.",
  minutes: 11,
  goals: [
    "Tornar campos obrigatórios",
    "Limitar tamanho, números e formatos",
    "Ajudar o preenchimento com autocomplete",
  ],
  content: [
    p('O HTML consegue conferir os dados **antes** do envio e mostrar um aviso para a pessoa corrigir. Tente enviar este formulário vazio no resultado:'),
    code(`<form>
  <label for="n">Nome</label>
  <input id="n" name="nome" required>
  <button>Enviar</button>
</form>`),
    h("Os atributos de validação"),
    table(
      ["Atributo", "Exemplo", "O que confere"],
      ['`required`', '`<input required>`', 'Não pode ficar vazio'],
      ['`minlength` / `maxlength`', '`minlength="8"`', 'Mínimo/máximo de caracteres'],
      ['`min` / `max`', '`<input type="number" min="18">`', 'Menor/maior número (ou data)'],
      ['`step`', '`step="0.01"`', 'De quanto em quanto (centavos!)'],
      ['`pattern`', '`pattern="\\d{5}-?\\d{3}"`', 'Um formato exato'],
      ['`type="email"`', '', 'Se parece com um e-mail'],
      ['`type="url"`', '', 'Se parece com um endereço de site'],
    ),
    daily("Cadastro de loja online", 'Um cadastro típico, com cada regra no seu lugar. Teste preencher errado!'),
    code(`<form>
  <p>
    <label for="nome">Nome completo</label><br>
    <input id="nome" name="nome" required autocomplete="name">
  </p>
  <p>
    <label for="email">E-mail</label><br>
    <input id="email" name="email" type="email" required autocomplete="email">
  </p>
  <p>
    <label for="senha">Senha (mínimo 8 caracteres)</label><br>
    <input id="senha" name="senha" type="password" minlength="8" required autocomplete="new-password">
  </p>
  <p>
    <label for="idade">Idade</label><br>
    <input id="idade" name="idade" type="number" min="18" max="120">
  </p>
  <p>
    <label for="cep">CEP</label><br>
    <input id="cep" name="cep" pattern="\\d{5}-?\\d{3}" title="Ex.: 01310-100" inputmode="numeric" autocomplete="postal-code">
  </p>
  <button type="submit">Criar conta</button>
</form>`),
    h("Entendendo o pattern"),
    p('O `pattern` usa **expressões regulares**, uma mini-linguagem para descrever formatos. Você não precisa dominar isso agora; estes já resolvem muita coisa:'),
    table(
      ["Formato", "pattern"],
      ['CEP (12345-678)', '`\\d{5}-?\\d{3}`'],
      ['Só números', '`\\d+`'],
      ['Placa (ABC1D23)', '`[A-Za-z]{3}\\d[A-Za-z0-9]\\d{2}`'],
      ['3 letras', '`[A-Za-z]{3}`'],
    ),
    p('Lendo o do CEP: `\\d` = um dígito; `{5}` = cinco vezes; `-?` = um traço opcional; `\\d{3}` = mais três dígitos. Use o `title` para explicar o formato esperado: ele aparece na mensagem de erro.'),
    h("Ajudando quem preenche"),
    ul(
      '`autocomplete="email"`, `"name"`, `"tel"`, `"postal-code"`: o navegador sugere os dados salvos e a pessoa preenche com um toque.',
      '`inputmode="numeric"`: teclado de números no celular, sem mudar o tipo do campo.',
      '`placeholder="Ex.: 01310-100"`: um exemplo do formato (lembre: não substitui o label).',
      '`disabled`: campo desativado (nem é enviado). `readonly`: dá para ver, não dá para mudar (e é enviado).',
    ),
    warn('A validação do HTML é para **ajudar quem preenche**, não é segurança. Qualquer pessoa com conhecimento consegue pular ela (pelo Inspecionar, por exemplo). Quem recebe os dados no servidor **sempre** precisa conferir de novo.'),
  ],
  recap: [
    '`required` = obrigatório; `minlength`/`maxlength` = tamanho do texto.',
    '`min`/`max` = limites de números e datas; `pattern` = formato exato.',
    '`autocomplete` e `inputmode` facilitam a vida de quem preenche.',
    'Validação no HTML ajuda, mas o servidor sempre deve validar de novo.',
  ],
  quiz: [
    {
      question: "Como deixar um campo obrigatório?",
      options: ['`obrigatorio="sim"`', "`required`", '`need="true"`', '`min="1"`'],
      answer: 1,
      explain: '`required` impede o envio com o campo vazio.',
      why: ['Os atributos são em inglês, e esse não existe.', undefined, 'Esse atributo não existe.', '`min` limita o valor de um número, mas o campo ainda poderia ficar vazio.'],
    },
    {
      question: "Senha com no mínimo 8 caracteres:",
      options: ['`min="8"`', '`minlength="8"`', '`size="8"`', '`maxlength="8"`'],
      answer: 1,
      explain: '`minlength` conta caracteres de texto.',
      why: ['`min` é para o **valor** de números e datas, não para quantidade de letras.', undefined, '`size` só muda a largura visual do campo.', '`maxlength` é o máximo, não o mínimo.'],
    },
    {
      question: "O site só aceita maiores de idade. Qual campo usar?",
      options: ['`<input type="number" min="18">`', '`<input type="text" minlength="18">`', '`<input type="number" max="18">`', '`<input type="age">`'],
      answer: 0,
      explain: 'Número com valor mínimo 18.',
      why: [undefined, 'Isso exigiria 18 **caracteres**, não idade 18.', 'Isso aceitaria **até** 18 anos, o contrário!', 'Esse tipo não existe.'],
    },
    {
      question: "A validação do HTML é suficiente para garantir que os dados estão certos?",
      options: [
        "Sim, ninguém consegue enviar dados errados",
        "Não, o servidor também precisa validar",
        "Sim, se usar `pattern`",
        "Só se o site tiver cadeado (https)",
      ],
      answer: 1,
      explain: 'Ela melhora a experiência, mas pode ser contornada. O servidor é a última barreira.',
      why: ['Dá para contornar, por exemplo, editando o HTML pelo Inspecionar.', undefined, 'O `pattern` também pode ser removido pelo Inspecionar.', 'O https protege os dados no caminho, mas não valida o que foi digitado.'],
    },
  ],
  exercise: {
    title: "Cadastro com regras",
    task: [
      'Crie um formulário de cadastro com:',
      'Nome **obrigatório**.',
      'E-mail (`type="email"`) **obrigatório**.',
      'Senha (`type="password"`) **obrigatória** com no mínimo **8** caracteres.',
      'Idade (`type="number"`) com mínimo **18**.',
      'Todos os campos com `<label>` ligado.',
    ],
    starter: `<h1>Criar conta</h1>
<form>

  <button type="submit">Cadastrar</button>
</form>
`,
    checks: [
      { label: "Nome obrigatório", test: ({ doc }) => Array.from(doc.querySelectorAll("input[required]")).some((i) => /nome/i.test((i.getAttribute("name") ?? "") + (i.getAttribute("id") ?? "")) && ["text", null, ""].includes(i.getAttribute("type"))), fail: 'Crie `<input id="nome" name="nome" required>`. O `name` ou o `id` deve conter "nome".' },
      { label: "E-mail obrigatório", test: has('input[type="email"][required]'), fail: 'O campo de e-mail precisa de `type="email"` **e** `required`.' },
      { label: "Senha obrigatória com minlength 8", test: ({ doc }) => Array.from(doc.querySelectorAll('input[type="password"][required]')).some((i) => Number(i.getAttribute("minlength")) >= 8), fail: 'A senha precisa de `type="password"`, `required` e `minlength="8"`.' },
      { label: "Idade com min 18", test: ({ doc }) => Array.from(doc.querySelectorAll('input[type="number"]')).some((i) => Number(i.getAttribute("min")) === 18), fail: 'Crie `<input type="number" min="18">` para a idade. (`min`, não `minlength`!)' },
      { label: "Todos os campos com label", test: labelled("form input"), fail: 'Algum campo está sem label ligado. Confira se cada `for` é igual ao `id` do campo correspondente.' },
    ],
    hints: [
      'Exemplo de campo: `<label for="email">E-mail</label> <input type="email" id="email" name="email" required>`',
      'Senha: `<input type="password" id="senha" name="senha" minlength="8" required>`',
      'Idade: `<input type="number" id="idade" name="idade" min="18">`',
    ],
    solution: `<h1>Criar conta</h1>
<form>
  <p>
    <label for="nome">Nome</label>
    <input id="nome" name="nome" required>
  </p>
  <p>
    <label for="email">E-mail</label>
    <input type="email" id="email" name="email" required>
  </p>
  <p>
    <label for="senha">Senha</label>
    <input type="password" id="senha" name="senha" minlength="8" required>
  </p>
  <p>
    <label for="idade">Idade</label>
    <input type="number" id="idade" name="idade" min="18">
  </p>
  <button type="submit">Cadastrar</button>
</form>`,
  },
};

export const formularios: Lesson[] = [formulariosBasicos, tiposDeCampo, validacao];
