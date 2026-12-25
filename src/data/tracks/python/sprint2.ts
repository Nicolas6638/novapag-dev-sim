import type { ReviewRuleSpec, SprintDefinition, TicketDefinition } from '../../../types/domain';

const CLEAN_BASE_RULES: ReviewRuleSpec[] = [
  {
    id: 'type-hints',
    severity: 'suggestion',
    kind: 'require_type_hints',
    message: 'Helena: adicione type hints nos parâmetros e no retorno.',
  },
  {
    id: 'docstring',
    severity: 'suggestion',
    kind: 'require_docstring',
    message: 'Helena: documente a função com uma docstring concisa.',
  },
  {
    id: 'no-bare-except',
    severity: 'suggestion',
    kind: 'no_bare_except',
    message: 'Helena: capture apenas exceções específicas em vez de `except:`.',
  },
  {
    id: 'no-builtin-shadow',
    severity: 'suggestion',
    kind: 'no_builtin_shadow',
    message: 'Helena: evite sombrear built-ins do Python',
  },
  {
    id: 'no-mutable-default',
    severity: 'suggestion',
    kind: 'no_mutable_default',
    message: 'Helena: não use argumento padrão mutável.',
  },
];

export const SPRINT_2_DEFINITION: SprintDefinition = {
  number: 2,
  tier: 'Júnior',
  title: 'Sprint 2 — Integridade & Conciliação',
  planningMessage:
    'Como Dev Júnior, agora você lida com payloads reais, logs corrompidos, conciliação bancária e bugs sutis de mutabilidade. Menos receita pronta e foco em casos de borda.',
  reviewMessage:
    'Ótimo trabalho na Sprint 2! Os pipelines de validação e conciliação estão seguros e o bug das faixas de taxa foi corrigido com testes de borda.',
  promotionMessage:
    'Promoção confirmada: **Dev Pleno**! Na Sprint 3 você entra em POO, refatoração de código legado, filas de prioridade e dependências de deploy.',
};

export const SPRINT_2_TICKETS: TicketDefinition[] = [
  {
    id: 'NP-201',
    trackId: 'python',
    sprintNumber: 2,
    tier: 'Júnior',
    challengeKind: 'code-python',
    type: 'feature',
    title: 'Validar lote de transações da API',
    topic: 'Comprehensions e validação',
    xp: 140,
    cleanCodeBonusXp: 30,
    businessContext:
      'Rafael (PM): Parceiros externos enviam lotes de transações para liquidação. Precisamos separar rapidamente o que pode seguir para o banco e o que volta com motivo claro.',
    techBrief:
      'Implemente `validar_transacoes(transacoes)` retornando `{"validas": [...], "rejeitadas": [...]}`. Cada transação válida precisa ter: `id` (string não vazia), `valor` (`int` ou `float`, não `bool`, `> 0`) e `moeda` em `{"BRL", "USD", "EUR"}`. Cada item rejeitado deve conter `{"id": item.get("id"), "motivo": "..."}`. Preserve a ordem e não mute os dicts originais.',
    acceptanceCriteria: [
      'Rejeitar id ausente, vazio ou só espaços.',
      'Rejeitar valor ausente, booleano, não numérico ou <= 0.',
      'Aceitar apenas moedas BRL, USD ou EUR (case-sensitive).',
      'Retornar listas validas (cópias ou dicts originais sem mutação) e rejeitadas.',
    ],
    signature: 'def validar_transacoes(transacoes: list[dict]) -> dict[str, list[dict]]:',
    starterCode: `def validar_transacoes(transacoes: list[dict]) -> dict[str, list[dict]]:
    """Separa transações válidas e rejeitadas com motivo."""
    pass
`,
    publicTests: [
      {
        id: 'pub-1',
        label: 'Separa válida e inválida',
        scenario: 'uma transação ok e uma com valor negativo',
        hidden: false,
        code: (
          'res = validar_transacoes([{"id": "t1", "valor": 100.0, "moeda": "BRL"}, {"id": "t2", "valor": -5, "moeda": "BRL"}])\n' +
          'assert_eq(len(res["validas"]), 1)\n' +
          'assert_eq(res["validas"][0]["id"], "t1")\n' +
          'assert_eq(len(res["rejeitadas"]), 1)\n' +
          'assert_eq(res["rejeitadas"][0]["id"], "t2")'
        ),
      },
      {
        id: 'pub-2',
        label: 'Rejeita moeda não suportada',
        scenario: 'moeda BTC não aceita',
        hidden: false,
        code: 'res = validar_transacoes([{"id": "t3", "valor": 10, "moeda": "BTC"}])\nassert_eq(len(res["validas"]), 0)\nassert_eq(len(res["rejeitadas"]), 1)',
      },
    ],
    hiddenTests: [
      {
        id: 'qa-1',
        label: 'Rejeita valor booleano True',
        scenario: 'em Python bool é subclasse de int',
        hidden: true,
        code: 'res = validar_transacoes([{"id": "t4", "valor": True, "moeda": "BRL"}])\nassert_eq(len(res["validas"]), 0)\nassert_eq(len(res["rejeitadas"]), 1)',
      },
      {
        id: 'qa-2',
        label: 'Rejeita id vazio ou só espaços',
        scenario: 'id="   " deve ser rejeitado',
        hidden: true,
        code: 'res = validar_transacoes([{"id": "   ", "valor": 50, "moeda": "USD"}])\nassert_eq(len(res["validas"]), 0)\nassert_eq(len(res["rejeitadas"]), 1)',
      },
      {
        id: 'qa-3',
        label: 'Lote vazio e sem mutação',
        scenario: 'preserva entrada',
        hidden: true,
        checkMutation: true,
        code: 'orig = [{"id": "t5", "valor": 20, "moeda": "EUR"}]\nsnap = deep_copy(orig)\nres = validar_transacoes(orig)\nassert_eq(len(res["validas"]), 1)\nassert_no_mutation(orig, snap)\nassert_eq(validar_transacoes([]), {"validas": [], "rejeitadas": []})',
      },
    ],
    reviewRules: [
      { id: 'sym', severity: 'blocking', kind: 'require_symbol', target: 'validar_transacoes', message: 'Defina a função validar_transacoes.' },
      ...CLEAN_BASE_RULES,
    ],
    hints: [
      'Cuidado em Python: `isinstance(True, (int, float))` é `True`! Cheque `not isinstance(valor, bool)`.',
      'Guarde as moedas aceitas em um `set` constante (`{"BRL", "USD", "EUR"}`) e cheque cada campo na ordem `id`, `valor`, `moeda`.',
      'Pseudocódigo:\n1. criar listas validas e rejeitadas\n2. para cada item:\n   - validar isinstance(id, str) e id.strip()\n   - validar valor numérico (não bool) e > 0\n   - validar moeda in MOEDAS\n   - adicionar em validas ou rejeitadas com motivo',
    ],
  },
  {
    id: 'NP-202',
    trackId: 'python',
    sprintNumber: 2,
    tier: 'Júnior',
    challengeKind: 'code-python',
    type: 'bugfix',
    title: 'Bug fantasma: cupom vazando entre clientes',
    topic: 'Mutabilidade e default args',
    xp: 150,
    cleanCodeBonusXp: 30,
    businessContext:
      'Rafael (PM): Suporte reportou algo bizarro: o histórico de cupons do Cliente A está aparecendo na compra do Cliente B, e os preços do carrinho original estão mudando mesmo quando a compra é cancelada.',
    techBrief:
      'Corrija os dois bugs clássicos em `aplicar_cupom(itens, percentual, historico=None)`: (1) nunca use lista mutável como valor padrão; (2) não mute `itens` nem os dicts internos ao aplicar o desconto — crie novas cópias com `preco` atualizado para 2 casas decimais e adicione a etiqueta `f"cupom_{percentual}%"` apenas em uma nova lista de histórico.',
    acceptanceCriteria: [
      'Duas chamadas consecutivas sem passar historico não podem compartilhar estado.',
      'Não mutar a lista itens, seus dicts nem uma lista historico passada pelo chamador.',
      'Retornar tupla (novos_itens, novo_historico).',
    ],
    signature:
      'def aplicar_cupom(itens: list[dict], percentual: float, historico: list[str] | None = None) -> tuple[list[dict], list[str]]:',
    starterCode: `def aplicar_cupom(itens, percentual, historico=[]):
    """Aplica percentual de desconto nos itens e registra no histórico."""
    for item in itens:
        item["preco"] = round(item["preco"] * (1 - percentual / 100), 2)
    historico.append(f"cupom_{percentual}%")
    return itens, historico
`,
    publicTests: [
      {
        id: 'pub-1',
        label: 'Aplica desconto corretamente',
        scenario: '10% sobre item de 100.0',
        hidden: false,
        code: 'novos, hist = aplicar_cupom([{"nome": "Teclado", "preco": 100.0}], 10)\nassert_eq(novos, [{"nome": "Teclado", "preco": 90.0}])\nassert_eq(hist, ["cupom_10%"])',
      },
      {
        id: 'pub-2',
        label: 'Chamadas independentes não compartilham histórico',
        scenario: 'segunda chamada sem historico começa vazia',
        hidden: false,
        code: '_, h1 = aplicar_cupom([{"nome": "A", "preco": 50.0}], 5)\n_, h2 = aplicar_cupom([{"nome": "B", "preco": 50.0}], 15)\nassert_eq(h1, ["cupom_5%"])\nassert_eq(h2, ["cupom_15%"])',
      },
    ],
    hiddenTests: [
      {
        id: 'qa-1',
        label: 'Não muta dicts de itens nem historico do chamador',
        scenario: 'preserva objetos de entrada intactos',
        hidden: true,
        checkMutation: true,
        code: (
          'itens = [{"nome": "Mouse", "preco": 80.0}]\n' +
          'hist = ["anterior"]\n' +
          'snap_i = deep_copy(itens)\n' +
          'snap_h = deep_copy(hist)\n' +
          'novos, novo_hist = aplicar_cupom(itens, 25, hist)\n' +
          'assert_eq(novos[0]["preco"], 60.0)\n' +
          'assert_eq(novo_hist, ["anterior", "cupom_25%"])\n' +
          'assert_no_mutation(itens, snap_i)\n' +
          'assert_no_mutation(hist, snap_h)'
        ),
      },
      {
        id: 'qa-2',
        label: 'Percentual inválido lança ValueError',
        scenario: 'percentual < 0 ou > 100 deve falhar',
        hidden: true,
        code: 'assert_raises(ValueError, aplicar_cupom, [], -10)\nassert_raises(ValueError, aplicar_cupom, [], 120)',
      },
    ],
    reviewRules: [
      { id: 'sym', severity: 'blocking', kind: 'require_symbol', target: 'aplicar_cupom', message: 'Mantenha a função aplicar_cupom.' },
      { id: 'mut-def', severity: 'blocking', kind: 'no_mutable_default', message: 'Remova o argumento padrão mutável `historico=[]`.' },
      ...CLEAN_BASE_RULES,
    ],
    hints: [
      'Troque `historico=[]` por `historico: list[str] | None = None` e crie uma nova lista com `list(historico) if historico is not None else []`.',
      'Para não mutar os dicts da lista `itens`, construa um novo dict `{**item, "preco": ...}` para cada item.',
      'Pseudocódigo:\n1. validar 0 <= percentual <= 100 -> senão raise ValueError\n2. novos_itens = [{**item, "preco": round(item["preco"] * (1 - percentual / 100), 2)} for item in itens]\n3. novo_hist = list(historico) se historico não for None senão []\n4. novo_hist.append(...)\n5. retornar (novos_itens, novo_hist)',
    ],
  },
  {
    id: 'NP-203',
    trackId: 'python',
    sprintNumber: 2,
    tier: 'Júnior',
    challengeKind: 'code-python',
    type: 'feature',
    title: 'Parser resiliente de logs de pagamento',
    topic: 'Parsing, datetime e try/except',
    xp: 150,
    cleanCodeBonusXp: 30,
    businessContext:
      'Camila (QA): O gateway manda arquivos de log texto no formato `ISO_DATETIME|TX_ID|VALOR|STATUS`. De vez em quando chegam linhas truncadas ou corrompidas e o script de fechamento morre.',
    techBrief:
      'Implemente `parsear_log_pagamento(linhas)` que processa linhas no formato `2026-12-01T10:30:00|tx_1|150.50|PAGO`. Valide: 4 campos separados por `|`, timestamp ISO válido (`datetime.fromisoformat`), `tx_id` não vazio, `valor` float `> 0` e `status` em `{"PAGO", "FALHOU", "ESTORNADO"}`. Ignore linhas vazias ou inválidas contabilizando-as em `ignoradas`. Retorne `{"eventos": [...], "ignoradas": int, "total_pago": float}` (com `total_pago` arredondado em 2 casas).',
    acceptanceCriteria: [
      'Cada evento em eventos deve ter keys: timestamp (str ISO original), tx_id (str), valor (float), status (str).',
      'Ignorar linhas vazias/corrompidas sem usar except genérico e somar em ignoradas.',
      'total_pago deve somar apenas eventos com status == "PAGO".',
    ],
    signature: 'def parsear_log_pagamento(linhas: list[str]) -> dict[str, list[dict] | int | float]:',
    starterCode: `from datetime import datetime

def parsear_log_pagamento(linhas: list[str]) -> dict[str, list[dict] | int | float]:
    """Extrai eventos válidos de logs pipe-delimited ignorando linhas inválidas."""
    pass
`,
    publicTests: [
      {
        id: 'pub-1',
        label: 'Lê linhas válidas e ignora corrompida',
        scenario: '2 válidas (1 PAGO, 1 FALHOU) + 1 malformada',
        hidden: false,
        code: (
          'linhas = [\n' +
          '    "2026-12-01T10:00:00|tx1|100.50|PAGO",\n' +
          '    "linha-quebrada",\n' +
          '    "2026-12-01T10:05:00|tx2|40.00|FALHOU",\n' +
          ']\n' +
          'res = parsear_log_pagamento(linhas)\n' +
          'assert_eq(len(res["eventos"]), 2)\n' +
          'assert_eq(res["ignoradas"], 1)\n' +
          'assert_eq(res["total_pago"], 100.5)'
        ),
      },
    ],
    hiddenTests: [
      {
        id: 'qa-1',
        label: 'Ignora data inválida, valor negativo e status desconhecido',
        scenario: 'todos contam como ignoradas',
        hidden: true,
        code: (
          'linhas = [\n' +
          '    "2026-99-01T10:00:00|tx1|10|PAGO",\n' +
          '    "2026-12-01T10:00:00|tx2|-5|PAGO",\n' +
          '    "2026-12-01T10:00:00|tx3|10|PENDENTE",\n' +
          '    "2026-12-01T10:00:00||10|PAGO",\n' +
          '    "   ",\n' +
          '    "2026-12-01T10:00:00|tx4|25.25|PAGO",\n' +
          ']\n' +
          'res = parsear_log_pagamento(linhas)\n' +
          'assert_eq(len(res["eventos"]), 1)\n' +
          'assert_eq(res["ignoradas"], 5)\n' +
          'assert_eq(res["total_pago"], 25.25)'
        ),
      },
      {
        id: 'qa-2',
        label: 'Lista vazia',
        scenario: 'retorna eventos=[], ignoradas=0, total_pago=0.0',
        hidden: true,
        code: 'assert_eq(parsear_log_pagamento([]), {"eventos": [], "ignoradas": 0, "total_pago": 0.0})',
      },
    ],
    reviewRules: [
      { id: 'sym', severity: 'blocking', kind: 'require_symbol', target: 'parsear_log_pagamento', message: 'Defina a função parsear_log_pagamento.' },
      ...CLEAN_BASE_RULES,
    ],
    hints: [
      'Faça `partes = linha.strip().split("|")` e confira `len(partes) == 4` antes de desempacotar.',
      'Use `try: datetime.fromisoformat(ts); valor = float(valor_str)` com `except ValueError:` específico.',
      'Pseudocódigo:\n1. para cada linha:\n   - se campos != 4 ou tx_id vazio ou status inválido -> ignoradas += 1; continue\n   - tentar converter timestamp e valor > 0 (except ValueError)\n   - adicionar evento e somar total_pago se status == "PAGO"',
    ],
  },
  {
    id: 'NP-204',
    trackId: 'python',
    sprintNumber: 2,
    tier: 'Júnior',
    challengeKind: 'code-python',
    type: 'feature',
    title: 'Conciliar extrato interno com banco',
    topic: 'Sets e operações de conjunto',
    xp: 160,
    cleanCodeBonusXp: 35,
    businessContext:
      'Rafael (PM): Toda manhã o financeiro compara o nosso ledger interno com o arquivo enviado pelo banco parceiro para achar pagamentos perdidos, duplicados ou com valor divergente.',
    techBrief:
      'Implemente `conciliar_extratos(interno, banco)`. Cada lista contém dicts `{"id": str, "valor": float}`. Retorne dict com listas **ordenadas**: `somente_interno` (IDs só no interno), `somente_banco` (IDs só no banco), `divergentes` (IDs presentes nos dois com valor diferente, arredondado em 2 casas) e `duplicados_interno` (IDs que aparecem mais de uma vez em `interno`). Para comparação de divergência no interno duplicado, use o primeiro valor encontrado.',
    acceptanceCriteria: [
      'Retornar todas as 4 listas ordenadas alfabeticamente (sorted).',
      'Usar conjuntos (set) para diferenciar IDs exclusivos e comuns.',
      'Comparar valores arredondados em 2 casas decimais.',
    ],
    signature: 'def conciliar_extratos(interno: list[dict], banco: list[dict]) -> dict[str, list[str]]:',
    starterCode: `def conciliar_extratos(interno: list[dict], banco: list[dict]) -> dict[str, list[str]]:
    """Compara lançamentos internos com o extrato bancário."""
    pass
`,
    publicTests: [
      {
        id: 'pub-1',
        label: 'Detecta faltantes, divergência e duplicata',
        scenario: 'cenário completo básico',
        hidden: false,
        code: (
          'interno = [{"id": "a", "valor": 10.0}, {"id": "b", "valor": 20.0}, {"id": "a", "valor": 10.0}, {"id": "c", "valor": 30.0}]\n' +
          'banco = [{"id": "a", "valor": 10.0}, {"id": "b", "valor": 25.0}, {"id": "d", "valor": 40.0}]\n' +
          'res = conciliar_extratos(interno, banco)\n' +
          'assert_eq(res, {"somente_interno": ["c"], "somente_banco": ["d"], "divergentes": ["b"], "duplicados_interno": ["a"]})'
        ),
      },
    ],
    hiddenTests: [
      {
        id: 'qa-1',
        label: 'Extratos vazios',
        scenario: 'retorna listas vazias',
        hidden: true,
        code: 'assert_eq(conciliar_extratos([], []), {"somente_interno": [], "somente_banco": [], "divergentes": [], "duplicados_interno": []})',
      },
      {
        id: 'qa-2',
        label: 'Ordenação e precisão decimal',
        scenario: '0.10 == 0.1 e saída ordenada',
        hidden: true,
        code: (
          'interno = [{"id": "z", "valor": 0.1}, {"id": "m", "valor": 1.0}]\n' +
          'banco = [{"id": "z", "valor": 0.1000001}, {"id": "a", "valor": 2.0}]\n' +
          'res = conciliar_extratos(interno, banco)\n' +
          'assert_eq(res, {"somente_interno": ["m"], "somente_banco": ["a"], "divergentes": [], "duplicados_interno": []})'
        ),
      },
    ],
    reviewRules: [
      { id: 'sym', severity: 'blocking', kind: 'require_symbol', target: 'conciliar_extratos', message: 'Defina a função conciliar_extratos.' },
      ...CLEAN_BASE_RULES,
    ],
    hints: [
      'Construa um dict `mapa_interno` guardando apenas o primeiro valor por `id` e um `set` `duplicados` quando o `id` já estiver no mapa.',
      'Com `ids_interno = set(mapa_interno)` e `ids_banco = set(mapa_banco)`, use diferença (`-`) e interseção (`&`).',
      'Pseudocódigo:\n1. percorrer interno preenchendo mapa_interno (setdefault ou if tx_id in mapa: add em duplicados)\n2. percorrer banco preenchendo mapa_banco\n3. calcular somente_interno, somente_banco, divergentes usando ops de set e round(..., 2)\n4. retornar cada lista com sorted(...)',
    ],
  },
  {
    id: 'NP-205',
    trackId: 'python',
    sprintNumber: 2,
    tier: 'Júnior',
    challengeKind: 'code-python',
    type: 'incident',
    title: 'Incidente: cobrança errada nas fronteiras da taxa progressiva',
    topic: 'Limites e off-by-one',
    xp: 200,
    cleanCodeBonusXp: 40,
    unlockAfterCompletedCount: 3,
    incidentAlert:
      'Diego (DevOps/SRE): ALERTA P0! Lojistas que vendem exatamente R$ 1.000,00 ou R$ 5.000,00 estão pagando taxa acima do contratado. O bug está no cálculo de faixas progressivas.',
    stackTrace: `ALERTA DE REGRA DE NEGÓCIO — faturamento/taxas.py
Payload: {"valor": 1000.0}
Esperado: R$ 50.00 (5% até R$ 1.000,00 inclusive)
Cobrado:  R$ 30.00 (caiu na 2ª faixa por erro de fronteira!)
Payload: {"valor": 5000.0}
Esperado: R$ 170.00 | Cobrado: R$ 75.00`,
    businessContext:
      'Contrato comercial (taxa progressiva por fatia, como imposto de renda): até R$ 1.000,00 (inclusive) cobra **5%**; da fatia entre R$ 1.000,00 e R$ 5.000,00 (inclusive) cobra **3%**; acima de R$ 5.000,00 cobra **1,5%**. Valor negativo deve lançar `ValueError`.',
    techBrief:
      'Corrija `calcular_taxa_progressiva(valor)` para calcular corretamente cada **fatia** do valor (não aplicar uma única alíquota sobre o total e sem erros de fronteira). Retorne `round(..., 2)`.',
    acceptanceCriteria: [
      '0.0 <= valor <= 1000.0: 5% sobre o valor.',
      '1000.0 < valor <= 5000.0: 5% dos primeiros 1000 + 3% do excedente.',
      'valor > 5000.0: 5% de 1000 + 3% de 4000 + 1.5% do que passar de 5000.',
      'Lançar ValueError para valor < 0.',
    ],
    signature: 'def calcular_taxa_progressiva(valor: float) -> float:',
    starterCode: `def calcular_taxa_progressiva(valor: float) -> float:
    """Calcula a taxa progressiva por fatias de faturamento."""
    if valor < 1000:
        return round(valor * 0.05, 2)
    elif valor < 5000:
        return round(valor * 0.03, 2)
    return round(valor * 0.015, 2)
`,
    publicTests: [
      {
        id: 'pub-1',
        label: 'Exatamente R$ 1.000,00',
        scenario: 'fronteira da 1ª faixa = 50.0',
        hidden: false,
        code: 'assert_eq(calcular_taxa_progressiva(1000.0), 50.0)',
      },
      {
        id: 'pub-2',
        label: 'R$ 2.000,00 (duas faixas)',
        scenario: '50.0 + 3% de 1000 = 80.0',
        hidden: false,
        code: 'assert_eq(calcular_taxa_progressiva(2000.0), 80.0)',
      },
    ],
    hiddenTests: [
      {
        id: 'qa-1',
        label: 'Exatamente R$ 5.000,00',
        scenario: '50.0 + 120.0 = 170.0',
        hidden: true,
        code: 'assert_eq(calcular_taxa_progressiva(5000.0), 170.0)',
      },
      {
        id: 'qa-2',
        label: 'R$ 7.000,00 (três faixas)',
        scenario: '50 + 120 + 1.5% de 2000 = 200.0',
        hidden: true,
        code: 'assert_eq(calcular_taxa_progressiva(7000.0), 200.0)',
      },
      {
        id: 'qa-3',
        label: 'Valor zero e negativo',
        scenario: 'zero retorna 0.0 e negativo lança ValueError',
        hidden: true,
        code: 'assert_eq(calcular_taxa_progressiva(0.0), 0.0)\nassert_raises(ValueError, calcular_taxa_progressiva, -10.0)',
      },
    ],
    reviewRules: [
      { id: 'sym', severity: 'blocking', kind: 'require_symbol', target: 'calcular_taxa_progressiva', message: 'Mantenha a função calcular_taxa_progressiva.' },
      ...CLEAN_BASE_RULES,
    ],
    hints: [
      'Taxa progressiva cobra cada alíquota apenas sobre a *fatia* dentro daquela faixa — a taxa nunca deve cair quando o cliente vende R$ 1 a mais.',
      'Defina as faixas como `[(1000.0, 0.05), (5000.0, 0.03), (float("inf"), 0.015)]` e acompanhe `limite_anterior = 0.0`.',
      'Pseudocódigo:\n1. se valor < 0 -> raise ValueError\n2. taxa = 0.0, anterior = 0.0\n3. para (teto, aliquota) em faixas:\n   - se valor <= anterior: break\n   - fatia = min(valor, teto) - anterior\n   - taxa += fatia * aliquota\n   - anterior = teto\n4. retornar round(taxa, 2)',
    ],
  },
];
