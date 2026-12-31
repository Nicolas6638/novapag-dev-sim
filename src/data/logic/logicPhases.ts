import type { LogicPhaseDefinition } from '../../types/logic';
import type { ChapterConfig } from '../../types/rpg';

export const LOGIC_CHAPTER_CONFIG: ChapterConfig = {
  number: 0,
  codeName: 'CAPÍTULO 0',
  title: 'Academia de Lógica',
  subtitle: 'Trainee • Aquecimento antes dos PRs',
  themeMode: 'day',
  openingLines: [
    {
      speaker: 'narrator',
      mood: 'happy',
      text: 'Antes de abrir seu primeiro Pull Request em produção, a NovaPag reserva um espaço calmo para destravar a lógica de programação passo a passo.',
    },
    {
      speaker: 'helena',
      mood: 'happy',
      text: 'Ficar um tempo sem programar é super normal! Preparei 6 fases curtinhas: em cada uma, primeiro treinamos o raciocínio e depois escrevemos poucas linhas em Python.',
    },
    {
      speaker: 'helena',
      mood: 'neutral',
      text: 'Sem PR e sem testes escondidos por aqui — errou, eu te explico na hora. Completou as 6, você já entra voando no Capítulo 1 (Estagiário)!',
    },
  ],
};

export const LOGIC_PHASES: LogicPhaseDefinition[] = [
  {
    id: 'L0-1',
    order: 1,
    title: 'Variáveis & Contas',
    topic: 'Aritmética e ordem de operações',
    xp: 25,
    conceptTitle: 'Guardar valores e calcular com segurança',
    conceptSummary:
      'Variáveis guardam dados com nomes claros (como preco e quantidade). Em Python, multiplicação (*) acontece antes de soma (+), e round(valor, 2) arredonda para centavos.',
    conceptExample: `preco = 25.0
quantidade = 2
subtotal = preco * quantidade  # 50.0
total = round(subtotal + 5.0, 2)  # 55.0`,
    reasoning: {
      kind: 'predict_output',
      prompt: 'Sem rodar no editor, qual valor fica guardado em `total` no final?',
      codeSnippet: `preco = 50
qtd = 3
taxa = 10
total = preco * qtd + taxa`,
      options: [
        {
          id: 'a',
          label: '160',
          feedback: 'Exato! Primeiro multiplica 50 * 3 = 150, depois soma a taxa (+ 10) = 160.',
        },
        {
          id: 'b',
          label: '650',
          feedback: 'Cuidado com a ordem das operações: em Python, * vem antes de +. Não soma 3 + 10 antes de multiplicar.',
        },
        {
          id: 'c',
          label: '150',
          feedback: 'Quase! 50 * 3 dá 150, mas faltou somar a variável `taxa` (10).',
        },
        {
          id: 'd',
          label: '63',
          feedback: 'Aqui `preco * qtd` é multiplicação (50 vezes 3), não soma.',
        },
      ],
      correctOptionId: 'a',
      takeaway: 'Sempre leia uma conta respeitando a precedência: parênteses → * e / → + e -.',
    },
    codeChallenge: {
      prompt:
        'Implemente `calcular_total(preco, quantidade)`: se `quantidade <= 0`, retorne `0.0`. Caso contrário, multiplique `preco * quantidade` e retorne arredondado em 2 casas decimais (`float`).',
      signature: 'def calcular_total(preco: float, quantidade: int) -> float:',
      starterCode: `def calcular_total(preco: float, quantidade: int) -> float:
    """Retorna o total do item ou 0.0 se a quantidade for inválida."""
    # Escreva sua lógica aqui
    pass
`,
      tests: [
        {
          id: 'l01-1',
          label: 'Compra simples (3 itens de R$ 10,50)',
          scenario: 'preco=10.5, quantidade=3',
          hidden: false,
          code: 'assert_eq(calcular_total(10.5, 3), 31.5)',
        },
        {
          id: 'l01-2',
          label: 'Arredondamento de centavos',
          scenario: 'preco=19.99, quantidade=3',
          hidden: false,
          code: 'assert_eq(calcular_total(19.99, 3), 59.97)',
        },
        {
          id: 'l01-3',
          label: 'Quantidade zero ou negativa retorna 0.0',
          scenario: 'quantidade=0 ou quantidade=-2',
          hidden: false,
          code: 'assert_eq(calcular_total(50.0, 0), 0.0)\nassert_eq(calcular_total(50.0, -2), 0.0)',
        },
      ],
      hints: [
        'Comece protegendo o caso inválido: `if quantidade <= 0: return 0.0`.',
        'Depois calcule `round(float(preco * quantidade), 2)` e devolva com `return`.',
      ],
    },
  },
  {
    id: 'L0-2',
    order: 2,
    title: 'Comparações & if/else',
    topic: 'Condicionais e operadores',
    xp: 25,
    conceptTitle: 'Tomar decisões sem cair em armadilhas de sinal',
    conceptSummary:
      'Use >= para "maior ou igual" (nunca =>, que dá erro em Python), == para comparar igualdade e > para "estritamente maior". Cada detalhe no sinal muda o resultado nos valores de fronteira.',
    conceptExample: `if idade >= 18:
    return "maior"
else:
    return "menor"`,
    reasoning: {
      kind: 'spot_bug',
      prompt:
        'A regra diz: "frete grátis a partir de R$ 100". Mas para `valor = 100`, o código abaixo devolve `"pago"`. Qual é o erro?',
      codeSnippet: `def classificar_frete(valor):
    if valor > 100:
        return "gratis"
    else:
        return "pago"`,
      options: [
        {
          id: 'a',
          label: 'Deveria usar `>=` no lugar de `>`',
          feedback: 'Perfeito! "A partir de 100" inclui o próprio 100. Com `>`, o 100 fica de fora.',
        },
        {
          id: 'b',
          label: 'Deveria usar `=>` no lugar de `>`',
          feedback: 'Boa pegadinha: em Python `=>` é SyntaxError! O operador certo é `>=`.',
        },
        {
          id: 'c',
          label: 'Deveria usar `==` no lugar de `>`',
          feedback: 'Se usasse `==`, só quem comprasse exatamente R$ 100 ganharia frete grátis (R$ 150 pagaria!).',
        },
        {
          id: 'd',
          label: 'O `else` deveria ser removido',
          feedback: 'Sem o `else` (ou um `return` abaixo), a função devolveria `None` para compras menores que 100.',
        },
      ],
      correctOptionId: 'a',
      takeaway: 'Sempre teste o valor exato da fronteira (aqui, 100) para saber se a regra pede `>` ou `>=`.',
    },
    codeChallenge: {
      prompt:
        'Implemente `classificar_frete(valor)`: retorne `"gratis"` se `valor >= 100`, senão retorne `"pago"`.',
      signature: 'def classificar_frete(valor: float) -> str:',
      starterCode: `def classificar_frete(valor: float) -> str:
    """Retorna 'gratis' para compras a partir de 100, senão 'pago'."""
    # Escreva sua condição aqui
    pass
`,
      tests: [
        {
          id: 'l02-1',
          label: 'Fronteira exata de R$ 100',
          scenario: 'valor=100.0',
          hidden: false,
          code: 'assert_eq(classificar_frete(100.0), "gratis")',
        },
        {
          id: 'l02-2',
          label: 'Compra acima de R$ 100',
          scenario: 'valor=250.5',
          hidden: false,
          code: 'assert_eq(classificar_frete(250.5), "gratis")',
        },
        {
          id: 'l02-3',
          label: 'Compra abaixo de R$ 100',
          scenario: 'valor=99.99 e valor=0.0',
          hidden: false,
          code: 'assert_eq(classificar_frete(99.99), "pago")\nassert_eq(classificar_frete(0.0), "pago")',
        },
      ],
      hints: [
        'Use `if valor >= 100:` (primeiro `>`, depois `=`).',
        'No bloco do `if` devolva `"gratis"` e no `else` devolva `"pago"`.',
      ],
    },
  },
  {
    id: 'L0-3',
    order: 3,
    title: 'Textos & None',
    topic: 'Strings e ausência de valor',
    xp: 25,
    conceptTitle: 'Limpar texto só depois de checar se ele existe',
    conceptSummary:
      'Usuários digitam espaços sobrando e letras minúsculas. `.strip()` tira espaços das pontas e `.upper()` deixa tudo maiúsculo — mas se a variável for `None`, chamar esses métodos quebra o programa.',
    conceptExample: `if texto is not None:
    limpo = texto.strip().upper()
else:
    limpo = ""`,
    reasoning: {
      kind: 'predict_output',
      prompt: 'O que acontece quando o Python executa essas duas linhas?',
      codeSnippet: `cupom = None
codigo = cupom.upper()`,
      options: [
        {
          id: 'a',
          label: 'Retorna string vazia `""`',
          feedback: 'Não — `None` não vira texto vazio sozinho em Python.',
        },
        {
          id: 'b',
          label: 'Retorna `"NONE"`',
          feedback: '`None` não é a palavra `"None"`; é um tipo especial que representa ausência de valor.',
        },
        {
          id: 'c',
          label: 'Lança erro (`AttributeError`)',
          feedback: 'Isso mesmo! `None` não tem o método `.upper()`. Por isso sempre checamos `if cupom is not None:` antes.',
        },
        {
          id: 'd',
          label: 'Guarda `None` em `codigo`',
          feedback: 'Python não ignora `.upper()` silenciosamente — ele interrompe com erro.',
        },
      ],
      correctOptionId: 'c',
      takeaway: 'Sempre verifique `if variavel is None:` (ou `is not None`) antes de chamar métodos de string.',
    },
    codeChallenge: {
      prompt:
        'Implemente `normalizar_codigo(texto)`: se `texto` for `None`, retorne `""`. Caso contrário, remova espaços das pontas e devolva em MAIÚSCULAS.',
      signature: 'def normalizar_codigo(texto: str | None) -> str:',
      starterCode: `def normalizar_codigo(texto: str | None) -> str:
    """Devolve o código limpo em maiúsculas ou '' quando for None."""
    # Proteja contra None antes de limpar
    pass
`,
      tests: [
        {
          id: 'l03-1',
          label: 'Remove espaços e transforma em maiúsculas',
          scenario: 'texto="  vip20  "',
          hidden: false,
          code: 'assert_eq(normalizar_codigo("  vip20  "), "VIP20")',
        },
        {
          id: 'l03-2',
          label: 'Texto None devolve string vazia',
          scenario: 'texto=None',
          hidden: false,
          code: 'assert_eq(normalizar_codigo(None), "")',
        },
        {
          id: 'l03-3',
          label: 'Só espaços devolve string vazia',
          scenario: 'texto="   "',
          hidden: false,
          code: 'assert_eq(normalizar_codigo("   "), "")',
        },
      ],
      hints: [
        'Trate `None` primeiro: `if texto is None: return ""`.',
        'Depois encadeie `texto.strip().upper()` e retorne o resultado.',
      ],
    },
  },
  {
    id: 'L0-4',
    order: 4,
    title: 'Listas & Laço for',
    topic: 'Percorrer coleções e contar',
    xp: 25,
    conceptTitle: 'Repetir a mesma verificação para cada item',
    conceptSummary:
      'Quando temos vários valores em uma lista, usamos `for item in lista:` para passar por um de cada vez. Um contador começa em `0` **antes** do `for` e soma `+1` sempre que a condição for verdadeira.',
    conceptExample: `contador = 0
for item in [10, 50, 80]:
    if item >= 50:
        contador += 1
# contador vale 2`,
    reasoning: {
      kind: 'predict_output',
      prompt: 'Qual é o valor final de `contador` ao terminar o laço `for`?',
      codeSnippet: `valores = [20, 80, 150, 100]
contador = 0
for v in valores:
    if v >= 100:
        contador += 1`,
      options: [
        {
          id: 'a',
          label: '1',
          feedback: 'Você contou só o `150`, mas o sinal é `>=`, então o `100` também entra!',
        },
        {
          id: 'b',
          label: '2',
          feedback: 'Na mosca! `20` (não), `80` (não), `150` (sim → 1), `100` (sim → 2). Total: 2.',
        },
        {
          id: 'c',
          label: '3',
          feedback: '`80` é menor que `100`, então só `150` e `100` satisfazem `v >= 100`.',
        },
        {
          id: 'd',
          label: '4',
          feedback: 'O `if` filtra apenas os itens >= 100; não soma todos os itens da lista.',
        },
      ],
      correctOptionId: 'b',
      takeaway: 'Sempre comece o acumulador/contador (`0`) **fora** do `for` para ele não zerar a cada volta.',
    },
    codeChallenge: {
      prompt:
        'Implemente `contar_maiores(numeros, limite)`: conte e retorne quantos números da lista são maiores ou iguais (`>=`) a `limite`. Lista vazia retorna `0`.',
      signature: 'def contar_maiores(numeros: list[float], limite: float) -> int:',
      starterCode: `def contar_maiores(numeros: list[float], limite: float) -> int:
    """Conta quantos valores da lista são >= ao limite."""
    # Inicialize um contador e percorra a lista
    pass
`,
      tests: [
        {
          id: 'l04-1',
          label: 'Lista com valores abaixo, na fronteira e acima',
          scenario: '[20, 80, 150, 100], limite=100',
          hidden: false,
          code: 'assert_eq(contar_maiores([20, 80, 150, 100], 100), 2)',
        },
        {
          id: 'l04-2',
          label: 'Lista vazia retorna 0',
          scenario: '[], limite=10',
          hidden: false,
          code: 'assert_eq(contar_maiores([], 10), 0)',
        },
        {
          id: 'l04-3',
          label: 'Nenhum número atinge o limite',
          scenario: '[1, 2, 3], limite=5',
          hidden: false,
          code: 'assert_eq(contar_maiores([1, 2, 3], 5), 0)',
        },
      ],
      hints: [
        'Crie `contador = 0` antes de `for n in numeros:`.',
        'Dentro do laço: `if n >= limite: contador += 1`. No final, `return contador`.',
      ],
    },
  },
  {
    id: 'L0-5',
    order: 5,
    title: 'Dicionários & .get()',
    topic: 'Busca segura por chave',
    xp: 25,
    conceptTitle: 'Consultar tabelas sem travar com KeyError',
    conceptSummary:
      'Dicionários ligam uma chave a um valor (como `{"pix": 0.0}`). Se você acessar `tabela["chave_que_nao_existe"]`, o Python quebra com `KeyError`. Já `tabela.get(chave, padrao)` devolve o valor padrão com segurança.',
    conceptExample: `precos = {"cafe": 5.0, "cha": 4.0}
precos.get("cafe", 0.0)   # 5.0
precos.get("suco", 0.0)   # 0.0 (sem erro!)`,
    reasoning: {
      kind: 'predict_output',
      prompt: 'Qual é o resultado de `taxas.get("boleto", 0.05)` neste dicionário?',
      codeSnippet: `taxas = {"pix": 0.0, "credito": 0.03}
resultado = taxas.get("boleto", 0.05)`,
      options: [
        {
          id: 'a',
          label: 'Lança `KeyError`',
          feedback: 'Quem lança `KeyError` é `taxas["boleto"]`. O método `.get()` foi feito justamente para evitar esse erro.',
        },
        {
          id: 'b',
          label: 'Retorna `None`',
          feedback: 'Só retornaria `None` se você não tivesse passado o segundo argumento (`0.05`).',
        },
        {
          id: 'c',
          label: 'Retorna `0.05`',
          feedback: 'Certíssimo! Como `"boleto"` não está nas chaves, `.get()` devolve o valor padrão `0.05`.',
        },
        {
          id: 'd',
          label: 'Retorna `0.0`',
          feedback: '`0.0` é a taxa do `"pix"`, não o valor padrão passado para `"boleto"`.',
        },
      ],
      correctOptionId: 'c',
      takeaway: 'Sempre que a chave puder não existir (input do usuário, cupom, método), prefira `.get(chave, padrao)`.',
    },
    codeChallenge: {
      prompt:
        'Implemente `buscar_taxa(metodo)`: normalize `metodo` (sem espaços e em minúsculas), procure na tabela `{"pix": 0.0, "debito": 0.01, "credito": 0.03}` e retorne `0.05` se o método não existir.',
      signature: 'def buscar_taxa(metodo: str) -> float:',
      starterCode: `def buscar_taxa(metodo: str) -> float:
    """Retorna a taxa do método de pagamento ou 0.05 se desconhecido."""
    taxas = {
        "pix": 0.0,
        "debito": 0.01,
        "credito": 0.03,
    }
    # Normalize o texto e use .get()
    pass
`,
      tests: [
        {
          id: 'l05-1',
          label: 'PIX com espaços e maiúsculas',
          scenario: 'metodo="  PIX  "',
          hidden: false,
          code: 'assert_eq(buscar_taxa("  PIX  "), 0.0)',
        },
        {
          id: 'l05-2',
          label: 'Crédito e débito conhecidos',
          scenario: '"credito" e "Debito"',
          hidden: false,
          code: 'assert_eq(buscar_taxa("credito"), 0.03)\nassert_eq(buscar_taxa("Debito"), 0.01)',
        },
        {
          id: 'l05-3',
          label: 'Método desconhecido usa padrão 0.05',
          scenario: 'metodo="boleto"',
          hidden: false,
          code: 'assert_eq(buscar_taxa("boleto"), 0.05)',
        },
      ],
      hints: [
        'Use `chave = metodo.strip().lower()` para limpar e deixar em minúsculas.',
        'Retorne `taxas.get(chave, 0.05)`.',
      ],
    },
  },
  {
    id: 'L0-6',
    order: 6,
    title: 'Juntando Tudo · Ponte pro PR',
    topic: 'Funções, teto e return',
    xp: 25,
    conceptTitle: 'Revisar cada variável antes do return',
    conceptSummary:
      'No primeiro PR de Estagiário (`NP-101`), você junta proteção inicial, comparação de limite (teto) e cálculo final. Um erro muito comum é testar a variável errada no `if` — sempre leia o nome de cada variável com calma!',
    conceptExample: `if percentual > 0.30:
    percentual = 0.30
valor_final = valor * (1 - percentual)
return round(valor_final, 2)`,
    reasoning: {
      kind: 'spot_bug',
      prompt:
        'Para `valor = 200.0` e `desconto = 0.10` (10%), este código aplicou 30% de desconto! Qual é o bug?',
      codeSnippet: `valor = 200.0
desconto = 0.10
if valor > 0.30:
    desconto = 0.30
final = valor * (1 - desconto)`,
      options: [
        {
          id: 'a',
          label: 'O `if` está checando `valor` em vez de `desconto`',
          feedback: 'Acertou em cheio! `valor` é R$ 200,00 (muito maior que 0.30), então sempre ativava o teto. Quem deve ser checado é `desconto`!',
        },
        {
          id: 'b',
          label: 'Faltou multiplicar por 100',
          feedback: 'O desconto já está em decimal (`0.10` = 10%, `0.30` = 30%), então `1 - desconto` já funciona certinho.',
        },
        {
          id: 'c',
          label: 'A fórmula deveria ser `valor * (1 + desconto)`',
          feedback: 'Somar `1 + desconto` aumentaria o preço (juros) em vez de aplicar desconto.',
        },
        {
          id: 'd',
          label: 'O sinal deveria ser `<` em vez de `>`',
          feedback: 'Trocar o sinal não conserta o bug: ainda estaria comparando o preço da compra com `0.30`!',
        },
      ],
      correctOptionId: 'a',
      takeaway: 'Sempre confira se a variável do `if` representa a mesma grandeza do limite (preço com preço, taxa com taxa).',
    },
    codeChallenge: {
      prompt:
        'Implemente `aplicar_desconto_simples(valor, percentual)`: se `valor <= 0`, retorne `0.0`. Trave `percentual` entre `0.0` e `0.30` (mínimo 0%, máximo 30%). Retorne `valor * (1 - percentual)` arredondado para 2 casas decimais.',
      signature: 'def aplicar_desconto_simples(valor: float, percentual: float) -> float:',
      starterCode: `def aplicar_desconto_simples(valor: float, percentual: float) -> float:
    """Aplica percentual de desconto limitado entre 0% e 30%."""
    # Proteja valor <= 0, limite o percentual e retorne o preço final
    pass
`,
      tests: [
        {
          id: 'l06-1',
          label: 'Desconto normal de 10%',
          scenario: 'valor=200.0, percentual=0.10',
          hidden: false,
          code: 'assert_eq(aplicar_desconto_simples(200.0, 0.10), 180.0)',
        },
        {
          id: 'l06-2',
          label: 'Teto máximo de 30%',
          scenario: 'valor=100.0, percentual=0.50 -> aplica 0.30',
          hidden: false,
          code: 'assert_eq(aplicar_desconto_simples(100.0, 0.50), 70.0)',
        },
        {
          id: 'l06-3',
          label: 'Percentual negativo vira 0% e valor <= 0 retorna 0.0',
          scenario: '(100.0, -0.20) e (0.0, 0.10)',
          hidden: false,
          code: 'assert_eq(aplicar_desconto_simples(100.0, -0.20), 100.0)\nassert_eq(aplicar_desconto_simples(0.0, 0.10), 0.0)\nassert_eq(aplicar_desconto_simples(-50.0, 0.10), 0.0)',
        },
      ],
      hints: [
        'Primeiro: `if valor <= 0: return 0.0`. Depois garanta `if percentual < 0.0: percentual = 0.0` e `if percentual > 0.30: percentual = 0.30`.',
        'Por fim: `return round(float(valor * (1 - percentual)), 2)`.',
      ],
    },
  },
];
