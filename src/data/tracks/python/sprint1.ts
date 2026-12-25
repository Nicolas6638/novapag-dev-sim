import type { ReviewRuleSpec, SprintDefinition, TicketDefinition } from '../../../types/domain';

const CLEAN_BASE_RULES: ReviewRuleSpec[] = [
  {
    id: 'type-hints',
    severity: 'suggestion',
    kind: 'require_type_hints',
    message: 'Helena: adicione type hints nos parâmetros e no retorno para facilitar leitura e manutenção.',
  },
  {
    id: 'docstring',
    severity: 'suggestion',
    kind: 'require_docstring',
    message: 'Helena: inclua uma docstring curta explicando o contrato da função.',
  },
  {
    id: 'no-bare-except',
    severity: 'suggestion',
    kind: 'no_bare_except',
    message: 'Helena: evite `except:` genérico; capture apenas exceções específicas.',
  },
  {
    id: 'no-builtin-shadow',
    severity: 'suggestion',
    kind: 'no_builtin_shadow',
    message: 'Helena: evite usar nomes de funções nativas do Python como variável',
  },
  {
    id: 'no-mutable-default',
    severity: 'suggestion',
    kind: 'no_mutable_default',
    message: 'Helena: evite listas/dicts/sets como valor padrão de parâmetro.',
  },
];

export const SPRINT_1_DEFINITION: SprintDefinition = {
  number: 1,
  tier: 'Estagiário',
  title: 'Sprint 1 — Onboarding no Checkout',
  planningMessage:
    'Nosso foco nesta primeira sprint é estabilizar as funções base do checkout da NovaPag: descontos, documentos, resumos de vendas e parcelamento. São tarefas bem especificadas para você pegar o ritmo do time.',
  reviewMessage:
    'Excelente primeira sprint! O fluxo de checkout está mais confiável, o agrupamento de categorias parou de perder dados e o incidente de centavos nas parcelas foi contido sem regressões.',
  promotionMessage:
    'Parabéns pela entrega completa da Sprint 1! Você foi promovido(a) para **Dev Júnior**. Na Sprint 2, os requisitos vêm com menos receita pronta e o QA vai cobrar mais casos de borda.',
};

export const SPRINT_1_TICKETS: TicketDefinition[] = [
  {
    id: 'NP-101',
    trackId: 'python',
    sprintNumber: 1,
    tier: 'Estagiário',
    challengeKind: 'code-python',
    type: 'feature',
    title: 'Calcular desconto do checkout',
    topic: 'Variáveis e condicionais',
    xp: 100,
    cleanCodeBonusXp: 25,
    businessContext:
      'Rafael (PM): O time comercial liberou cupons promocionais para a Black Friday da NovaPag. Precisamos calcular o valor final da compra aplicando regras simples de desconto sem nunca gerar valor negativo.',
    techBrief:
      'Implemente `calcular_desconto(valor, cupom=None)` seguindo as regras: `BEMVINDO10` dá 10%; `VIP20` dá 20%; `SUPER40` dá 40%. Compras a partir de R$ 500,00 ganham +5% extras, mas o desconto total nunca pode ultrapassar 40%. Se `cupom` for `None` ou desconhecido, aplique apenas a regra de valor. Se `valor <= 0`, retorne `0.0`. Arredonde o resultado com `round(..., 2)`.',
    acceptanceCriteria: [
      'Retornar 0.0 quando valor for menor ou igual a zero.',
      'Ignorar espaços extras e maiúsculas/minúsculas no cupom (ex.: "  vip20 ").',
      'Somar +5% quando valor >= 500.0, respeitando teto máximo de 40%.',
      'Arredondar para 2 casas decimais e retornar float.',
    ],
    signature: 'def calcular_desconto(valor: float, cupom: str | None = None) -> float:',
    starterCode: `def calcular_desconto(valor: float, cupom: str | None = None) -> float:
    """Calcula o valor final da compra aplicando cupom e teto de 40%."""
    # Implemente as regras aqui
    pass
`,
    publicTests: [
      {
        id: 'pub-1',
        label: 'Cupom BEMVINDO10 em compra simples',
        scenario: 'valor=100, cupom="BEMVINDO10"',
        hidden: false,
        code: 'assert_eq(calcular_desconto(100.0, "BEMVINDO10"), 90.0)',
      },
      {
        id: 'pub-2',
        label: 'Compra >= 500 com cupom VIP20',
        scenario: 'soma 20% + 5% = 25%',
        hidden: false,
        code: 'assert_eq(calcular_desconto(600.0, "VIP20"), 450.0)',
      },
      {
        id: 'pub-3',
        label: 'Teto máximo de 40%',
        scenario: 'SUPER40 em compra >= 500 não passa de 40%',
        hidden: false,
        code: 'assert_eq(calcular_desconto(1000.0, "SUPER40"), 600.0)',
      },
    ],
    hiddenTests: [
      {
        id: 'qa-1',
        label: 'Valor zero ou negativo',
        scenario: 'valor=0 ou valor=-50 deve retornar 0.0',
        hidden: true,
        code: 'assert_eq(calcular_desconto(0.0, "VIP20"), 0.0)\nassert_eq(calcular_desconto(-50.0, "BEMVINDO10"), 0.0)',
      },
      {
        id: 'qa-2',
        label: 'Cupom com espaços e minúsculas',
        scenario: 'cupom="  vip20  " deve ser reconhecido como VIP20',
        hidden: true,
        code: 'assert_eq(calcular_desconto(200.0, "  vip20  "), 160.0)',
      },
      {
        id: 'qa-3',
        label: 'Cupom desconhecido em compra alta',
        scenario: 'cupom="INVALIDO" com valor=500 aplica apenas os 5% da faixa',
        hidden: true,
        code: 'assert_eq(calcular_desconto(500.0, "INVALIDO"), 475.0)',
      },
      {
        id: 'qa-4',
        label: 'Sem cupom e valor abaixo de 500',
        scenario: 'cupom=None e valor=199.99 retorna 199.99',
        hidden: true,
        code: 'assert_eq(calcular_desconto(199.99), 199.99)',
      },
    ],
    reviewRules: [
      { id: 'sym', severity: 'blocking', kind: 'require_symbol', target: 'calcular_desconto', message: 'Defina a função calcular_desconto.' },
      ...CLEAN_BASE_RULES,
    ],
    hints: [
      'Trate primeiro o caso de borda `valor <= 0` e normalize o cupom usando `.strip().upper()` quando não for `None`.',
      'Um dicionário mapeando código do cupom para percentual evita vários `if/elif` repetidos. Depois some `0.05` se `valor >= 500` e use `min(percentual, 0.40)`.',
      'Pseudocódigo:\n1. se valor <= 0 -> retorna 0.0\n2. percentual = tabela.get(cupom_normalizado, 0.0)\n3. se valor >= 500 -> percentual += 0.05\n4. percentual = min(percentual, 0.40)\n5. retorna round(float(valor * (1 - percentual)), 2)',
    ],
  },
  {
    id: 'NP-102',
    trackId: 'python',
    sprintNumber: 1,
    tier: 'Estagiário',
    challengeKind: 'code-python',
    type: 'feature',
    title: 'Formatar CPF e CNPJ no cadastro',
    topic: 'Strings e validação',
    xp: 110,
    cleanCodeBonusXp: 25,
    businessContext:
      'Rafael (PM): Clientes digitam CPF e CNPJ de todo jeito no checkout (com pontos, espaços ou só números). Precisamos padronizar antes de enviar para o antifraude.',
    techBrief:
      'Implemente `formatar_documento(doc)` que mantém apenas dígitos. Se sobrarem 11 dígitos, retorne no formato CPF (`000.000.000-00`). Se sobrarem 14 dígitos, retorne no formato CNPJ (`00.000.000/0000-00`). Caso o tamanho seja diferente ou todos os dígitos sejam iguais (ex.: `"11111111111"`), lance `ValueError`.',
    acceptanceCriteria: [
      'Ignorar qualquer caractere não numérico (pontos, traços, barras, espaços).',
      'Formatar 11 dígitos como CPF e 14 dígitos como CNPJ.',
      'Lançar ValueError se tiver tamanho inválido ou todos os dígitos repetidos.',
    ],
    signature: 'def formatar_documento(doc: str) -> str:',
    starterCode: `def formatar_documento(doc: str) -> str:
    """Limpa e formata CPF (11 dígitos) ou CNPJ (14 dígitos)."""
    pass
`,
    publicTests: [
      {
        id: 'pub-1',
        label: 'Formatar CPF cru',
        scenario: '11 dígitos sem pontuação',
        hidden: false,
        code: 'assert_eq(formatar_documento("12345678901"), "123.456.789-01")',
      },
      {
        id: 'pub-2',
        label: 'Formatar CNPJ com espaços',
        scenario: '14 dígitos com lixo de entrada',
        hidden: false,
        code: 'assert_eq(formatar_documento(" 12.345.678/0001-95 "), "12.345.678/0001-95")',
      },
      {
        id: 'pub-3',
        label: 'Documento curto lança ValueError',
        scenario: 'menos de 11 dígitos',
        hidden: false,
        code: 'assert_raises(ValueError, formatar_documento, "12345")',
      },
    ],
    hiddenTests: [
      {
        id: 'qa-1',
        label: 'Rejeita CPF com todos dígitos iguais',
        scenario: '"111.111.111-11" deve lançar ValueError',
        hidden: true,
        code: 'assert_raises(ValueError, formatar_documento, "111.111.111-11")',
      },
      {
        id: 'qa-2',
        label: 'Rejeita CNPJ com todos dígitos iguais',
        scenario: '"00000000000000" deve lançar ValueError',
        hidden: true,
        code: 'assert_raises(ValueError, formatar_documento, "00000000000000")',
      },
      {
        id: 'qa-3',
        label: 'Rejeita string vazia ou só letras',
        scenario: '"abc-def" deve lançar ValueError',
        hidden: true,
        code: 'assert_raises(ValueError, formatar_documento, "abc-def")',
      },
    ],
    reviewRules: [
      { id: 'sym', severity: 'blocking', kind: 'require_symbol', target: 'formatar_documento', message: 'Defina a função formatar_documento.' },
      ...CLEAN_BASE_RULES,
    ],
    hints: [
      'Filtre apenas os caracteres numéricos usando `ch.isdigit()` (ou `str.isascii()` junto, se quiser evitar dígitos Unicode).',
      'Para checar se todos os dígitos são iguais de forma enxuta em Python, compare `len(set(digitos)) == 1`.',
      'Pseudocódigo:\n1. digitos = juntar apenas caracteres numéricos de doc\n2. se len(digitos) não estiver em (11, 14) ou len(set(digitos)) == 1 -> raise ValueError(...)\n3. se 11 -> fatiar 3.3.3-2 com f-string\n4. senão -> fatiar 2.3.3/4-2 com f-string',
    ],
  },
  {
    id: 'NP-103',
    trackId: 'python',
    sprintNumber: 1,
    tier: 'Estagiário',
    challengeKind: 'code-python',
    type: 'feature',
    title: 'Resumo diário de vendas',
    topic: 'Listas e laços',
    xp: 110,
    cleanCodeBonusXp: 25,
    businessContext:
      'Rafael (PM): Todo fim de dia a diretoria recebe um card com total vendido, ticket médio, maior e menor venda. Em dias sem movimento o painel estava quebrando.',
    techBrief:
      'Implemente `resumo_vendas(valores)` que recebe uma lista de números e retorna um dict com as chaves `quantidade`, `total`, `media`, `maior` e `menor`. Arredonde `total` e `media` para 2 casas decimais. Se a lista estiver vazia, retorne `quantidade: 0`, `total: 0.0`, `media: 0.0`, `maior: None` e `menor: None`.',
    acceptanceCriteria: [
      'Tratar lista vazia sem lançar exceção (maior e menor devem ser None).',
      'Calcular quantidade (int), total (float arredondado), media (float arredondado), maior e menor.',
      'Não alterar a lista recebida por parâmetro.',
    ],
    signature: 'def resumo_vendas(valores: list[float]) -> dict[str, int | float | None]:',
    starterCode: `def resumo_vendas(valores: list[float]) -> dict[str, int | float | None]:
    """Gera estatísticas básicas de uma lista diária de vendas."""
    pass
`,
    publicTests: [
      {
        id: 'pub-1',
        label: 'Lista com três vendas',
        scenario: '[100.0, 200.0, 300.0]',
        hidden: false,
        code: 'assert_eq(resumo_vendas([100.0, 200.0, 300.0]), {"quantidade": 3, "total": 600.0, "media": 200.0, "maior": 300.0, "menor": 100.0})',
      },
      {
        id: 'pub-2',
        label: 'Lista vazia',
        scenario: '[] retorna zeros e None',
        hidden: false,
        code: 'assert_eq(resumo_vendas([]), {"quantidade": 0, "total": 0.0, "media": 0.0, "maior": None, "menor": None})',
      },
    ],
    hiddenTests: [
      {
        id: 'qa-1',
        label: 'Apenas uma venda',
        scenario: '[42.5] tem maior == menor == 42.5',
        hidden: true,
        code: 'assert_eq(resumo_vendas([42.5]), {"quantidade": 1, "total": 42.5, "media": 42.5, "maior": 42.5, "menor": 42.5})',
      },
      {
        id: 'qa-2',
        label: 'Arredondamento de dízima',
        scenario: '[10.0, 10.0, 10.01] gera média 10.0',
        hidden: true,
        code: 'assert_eq(resumo_vendas([10.0, 10.0, 10.01]), {"quantidade": 3, "total": 30.01, "media": 10.0, "maior": 10.01, "menor": 10.0})',
      },
      {
        id: 'qa-3',
        label: 'Não muta a lista de entrada',
        scenario: 'entrada original permanece intacta',
        hidden: true,
        checkMutation: true,
        code: 'orig = [30.0, 10.0, 20.0]\nsnap = deep_copy(orig)\nresumo_vendas(orig)\nassert_no_mutation(orig, snap)',
      },
    ],
    reviewRules: [
      { id: 'sym', severity: 'blocking', kind: 'require_symbol', target: 'resumo_vendas', message: 'Defina a função resumo_vendas.' },
      ...CLEAN_BASE_RULES,
    ],
    hints: [
      'Verifique `if not valores:` antes de chamar `min`, `max` ou dividir pela quantidade.',
      'Você pode usar `sum()`, `len()`, `min()` e `max()` direto na lista, ou acumular em um único laço `for`.',
      'Pseudocódigo:\n1. se valores vazio -> retorna dict zerado com maior/menor None\n2. total = sum(valores), qtd = len(valores)\n3. media = total / qtd\n4. retorna dict com total/media arredondados em 2 casas',
    ],
  },
  {
    id: 'NP-104',
    trackId: 'python',
    sprintNumber: 1,
    tier: 'Estagiário',
    challengeKind: 'code-python',
    type: 'bugfix',
    title: 'Corrigir soma por categoria no relatório',
    topic: 'Dicionários e KeyError',
    xp: 120,
    cleanCodeBonusXp: 25,
    businessContext:
      'Rafael (PM): O financeiro avisou que o relatório por categoria só está mostrando o valor da *última* venda de cada categoria — e quando falta a chave `valor`, o job inteiro quebra.',
    techBrief:
      'O código legado em `agrupar_por_categoria(vendas)` está com bug: ele usa atribuição direta (`=`) em vez de acumular, e assume que toda venda traz `categoria` e `valor`. Corrija para somar todos os valores por categoria, ignorando registros sem `valor` válido (ou `None`), usando `"sem_categoria"` quando `categoria` estiver ausente ou vazia, e arredondando cada total para 2 casas.',
    acceptanceCriteria: [
      'Acumular (somar) os valores de vendas da mesma categoria em vez de sobrescrever.',
      'Usar "sem_categoria" se a chave categoria faltar ou for vazia/None.',
      'Ignorar itens onde valor for None ou ausente.',
      'Arredondar cada total final para 2 casas decimais.',
    ],
    signature: 'def agrupar_por_categoria(vendas: list[dict]) -> dict[str, float]:',
    starterCode: `def agrupar_por_categoria(vendas: list[dict]) -> dict[str, float]:
    """Soma o total de vendas agrupado por categoria."""
    totais = {}
    for venda in vendas:
        categoria = venda["categoria"]
        valor = venda["valor"]
        totais[categoria] = valor
    return totais
`,
    publicTests: [
      {
        id: 'pub-1',
        label: 'Soma múltiplas vendas da mesma categoria',
        scenario: 'eletronicos aparece duas vezes',
        hidden: false,
        code: 'assert_eq(agrupar_por_categoria([{"categoria": "eletronicos", "valor": 100.0}, {"categoria": "livros", "valor": 50.0}, {"categoria": "eletronicos", "valor": 25.5}]), {"eletronicos": 125.5, "livros": 50.0})',
      },
      {
        id: 'pub-2',
        label: 'Categoria ausente cai em sem_categoria',
        scenario: 'registro sem chave categoria',
        hidden: false,
        code: 'assert_eq(agrupar_por_categoria([{"valor": 30.0}]), {"sem_categoria": 30.0})',
      },
    ],
    hiddenTests: [
      {
        id: 'qa-1',
        label: 'Ignora venda com valor ausente ou None',
        scenario: 'não deve lançar KeyError nem TypeError',
        hidden: true,
        code: 'assert_eq(agrupar_por_categoria([{"categoria": "moda", "valor": None}, {"categoria": "moda"}, {"categoria": "moda", "valor": 19.9}]), {"moda": 19.9})',
      },
      {
        id: 'qa-2',
        label: 'Lista vazia',
        scenario: 'retorna dicionário vazio',
        hidden: true,
        code: 'assert_eq(agrupar_por_categoria([]), {})',
      },
      {
        id: 'qa-3',
        label: 'Precisão de ponto flutuante',
        scenario: '0.1 + 0.2 deve virar 0.3',
        hidden: true,
        code: 'assert_eq(agrupar_por_categoria([{"categoria": "cafeteria", "valor": 0.1}, {"categoria": "cafeteria", "valor": 0.2}]), {"cafeteria": 0.3})',
      },
    ],
    reviewRules: [
      { id: 'sym', severity: 'blocking', kind: 'require_symbol', target: 'agrupar_por_categoria', message: 'Mantenha a função agrupar_por_categoria.' },
      ...CLEAN_BASE_RULES,
    ],
    hints: [
      'Use `venda.get("valor")` e pule o item com `continue` se for `None`. Para categoria, use `venda.get("categoria") or "sem_categoria"`.',
      'Em vez de `totais[categoria] = valor`, some com `totais.get(categoria, 0.0) + valor`.',
      'Pseudocódigo:\n1. criar dict totais vazio\n2. para cada venda:\n   - valor = venda.get("valor"); se None -> continue\n   - cat = venda.get("categoria") or "sem_categoria"\n   - totais[cat] = totais.get(cat, 0.0) + float(valor)\n3. retornar dict com round(v, 2) em cada categoria',
    ],
  },
  {
    id: 'NP-105',
    trackId: 'python',
    sprintNumber: 1,
    tier: 'Estagiário',
    challengeKind: 'code-python',
    type: 'incident',
    title: 'Incidente: centavos perdidos e divisão por zero nas parcelas',
    topic: 'Erros e aritmética exata',
    xp: 160,
    cleanCodeBonusXp: 35,
    unlockAfterCompletedCount: 3,
    incidentAlert:
      'Diego (DevOps/SRE): ALERTA P0 no serviço de parcelamento! Clientes estão recebendo cobrança de R$ 99,99 em vez de R$ 100,00 em 3x, e pedidos com `parcelas=0` estão derrubando o endpoint com 500.',
    stackTrace: `Traceback (most recent call last):
  File "checkout/parcelas.py", line 18, in criar_cobranca
    valores = dividir_parcelas(payload["total"], payload["parcelas"])
  File "checkout/parcelas.py", line 4, in dividir_parcelas
    base = round(total_reais / parcelas, 2)
ZeroDivisionError: float division by zero`,
    businessContext:
      'Urgente (Produção): Toda soma de parcelas precisa bater exatamente com o total do pedido em centavos, sem perder nem criar R$ 0,01. Além disso, entradas inválidas precisam levantar `ValueError` para a API responder HTTP 400.',
    techBrief:
      'Corrija `dividir_parcelas(total_reais, parcelas)` para: (1) lançar `ValueError` se `parcelas <= 0` ou `total_reais < 0`; (2) converter o total para centavos inteiros (`round(total_reais * 100)`); (3) usar divisão inteira (`divmod`) para calcular a base e o resto; (4) distribuir os centavos extras nas primeiras parcelas (da esquerda para a direita); (5) retornar uma lista de `float` em reais com 2 casas.',
    acceptanceCriteria: [
      'Lançar ValueError quando parcelas <= 0 ou total_reais < 0.',
      'A soma das parcelas deve equivaler exatamente ao total original em centavos.',
      'Distribuir os centavos de resto nas primeiras parcelas.',
    ],
    signature: 'def dividir_parcelas(total_reais: float, parcelas: int) -> list[float]:',
    starterCode: `def dividir_parcelas(total_reais: float, parcelas: int) -> list[float]:
    """Divide o valor total em parcelas exatas em centavos."""
    base = round(total_reais / parcelas, 2)
    return [base for _ in range(parcelas)]
`,
    publicTests: [
      {
        id: 'pub-1',
        label: 'R$ 100,00 em 3x',
        scenario: 'distribui 1 centavo na primeira parcela',
        hidden: false,
        code: 'assert_eq(dividir_parcelas(100.0, 3), [33.34, 33.33, 33.33])',
      },
      {
        id: 'pub-2',
        label: 'parcelas=0 lança ValueError',
        scenario: 'evita ZeroDivisionError em produção',
        hidden: false,
        code: 'assert_raises(ValueError, dividir_parcelas, 100.0, 0)',
      },
    ],
    hiddenTests: [
      {
        id: 'qa-1',
        label: 'Resto maior que 1 centavo',
        scenario: 'R$ 10,00 em 6x -> [1.67, 1.67, 1.67, 1.67, 1.66, 1.66]',
        hidden: true,
        code: 'assert_eq(dividir_parcelas(10.0, 6), [1.67, 1.67, 1.67, 1.67, 1.66, 1.66])',
      },
      {
        id: 'qa-2',
        label: 'Total negativo ou parcelas negativas',
        scenario: 'ambos devem lançar ValueError',
        hidden: true,
        code: 'assert_raises(ValueError, dividir_parcelas, -1.0, 2)\nassert_raises(ValueError, dividir_parcelas, 50.0, -3)',
      },
      {
        id: 'qa-3',
        label: 'Total zerado em 2x',
        scenario: 'retorna [0.0, 0.0]',
        hidden: true,
        code: 'assert_eq(dividir_parcelas(0.0, 2), [0.0, 0.0])',
      },
    ],
    reviewRules: [
      { id: 'sym', severity: 'blocking', kind: 'require_symbol', target: 'dividir_parcelas', message: 'Mantenha a função dividir_parcelas.' },
      ...CLEAN_BASE_RULES,
    ],
    hints: [
      'Nunca divida floats diretamente para dinheiro — converta para centavos inteiros com `int(round(total_reais * 100))`.',
      'Use `base, resto = divmod(total_centavos, parcelas)`. As parcelas com índice `< resto` recebem `base + 1`.',
      'Pseudocódigo:\n1. validar parcelas <= 0 ou total_reais < 0 -> raise ValueError\n2. centavos = int(round(total_reais * 100))\n3. base, resto = divmod(centavos, parcelas)\n4. gerar lista dividindo (base + (1 se i < resto senão 0)) por 100',
    ],
  },
];
