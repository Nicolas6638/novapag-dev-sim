import type { ReviewRuleSpec, SprintDefinition, TicketDefinition } from '../../../types/domain';

const CLEAN_BASE_RULES: ReviewRuleSpec[] = [
  {
    id: 'type-hints',
    severity: 'suggestion',
    kind: 'require_type_hints',
    message: 'Helena: adicione type hints completos nos métodos/funções.',
  },
  {
    id: 'docstring',
    severity: 'suggestion',
    kind: 'require_docstring',
    message: 'Helena: inclua docstrings curtas explicando cada função ou método público.',
  },
  {
    id: 'no-bare-except',
    severity: 'suggestion',
    kind: 'no_bare_except',
    message: 'Helena: evite `except:` genérico.',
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
    message: 'Helena: evite valor padrão mutável.',
  },
];

export const SPRINT_3_DEFINITION: SprintDefinition = {
  number: 3,
  tier: 'Pleno',
  title: 'Sprint 3 — Domínio, Refatoração & Estruturas',
  planningMessage:
    'Como Dev Pleno, a autonomia aumenta: você vai modelar invariantes de domínio com POO, refatorar um monolito antifraude legado sem quebrar testes, implementar fila de prioridade de webhooks e resolver um incidente de deploy com grafo de dependências.',
  reviewMessage:
    'Entrega de alto nível! A carteira protege invariantes, o motor antifraude ficou modular e legível, os webhooks respeitam prioridade + FIFO e o deploy voltou ao normal sem ciclos.',
  promotionMessage:
    'Parabéns! Você foi promovido(a) para **Dev Sênior**. Na Sprint 4 entram decorators, generators lazy, otimização O(n) e Rate Limiter LRU em O(1).',
};

export const SPRINT_3_TICKETS: TicketDefinition[] = [
  {
    id: 'NP-301',
    trackId: 'python',
    sprintNumber: 3,
    tier: 'Pleno',
    challengeKind: 'code-python',
    type: 'feature',
    title: 'CarteiraDigital com invariantes e histórico protegido',
    topic: 'POO e encapsulamento',
    xp: 210,
    cleanCodeBonusXp: 40,
    businessContext:
      'Rafael (PM): Estamos lançando a carteira digital NovaPag. Saldo nunca pode ficar negativo e nenhum código externo pode alterar o histórico de movimentações diretamente.',
    techBrief:
      'Implemente a exceção `SaldoInsuficienteError(Exception)` e a classe `CarteiraDigital(titular, saldo_inicial=0.0)` com: propriedade `saldo` (somente leitura, arredondada em 2 casas); `depositar(valor)` (valor `<= 0` lança `ValueError`); `sacar(valor)` (valor `<= 0` lança `ValueError`; valor maior que saldo lança `SaldoInsuficienteError`); e propriedade/método `historico()` retornando **cópia** imutável (tupla de dicts copiados ou lista de cópias) com `{"tipo": "deposito" | "saque", "valor": float}`.',
    acceptanceCriteria: [
      'saldo_inicial negativo lança ValueError.',
      'depositar/sacar atualizam saldo usando centavos inteiros para evitar erro de float.',
      'sacar acima do saldo lança SaldoInsuficienteError sem alterar saldo ou histórico.',
      'Mutação na lista/dict retornado por historico() não pode afetar a carteira interna.',
    ],
    signature: 'class SaldoInsuficienteError(Exception): ... | class CarteiraDigital:',
    starterCode: `class SaldoInsuficienteError(Exception):
    """Lançada quando o saldo é insuficiente para o saque."""


class CarteiraDigital:
    """Carteira digital com proteção de invariantes e histórico."""

    def __init__(self, titular: str, saldo_inicial: float = 0.0) -> None:
        pass
`,
    publicTests: [
      {
        id: 'pub-1',
        label: 'Depósito e saque válidos',
        scenario: 'deposita 100 e saca 40',
        hidden: false,
        code: (
          'c = CarteiraDigital("Ana", 10.0)\n' +
          'c.depositar(100.0)\n' +
          'c.sacar(40.0)\n' +
          'assert_eq(c.saldo, 70.0)\n' +
          'assert_eq(len(c.historico()), 2)'
        ),
      },
      {
        id: 'pub-2',
        label: 'Saque acima do saldo lança SaldoInsuficienteError',
        scenario: 'saldo não muda quando falha',
        hidden: false,
        code: (
          'c = CarteiraDigital("Ana", 20.0)\n' +
          'assert_raises(SaldoInsuficienteError, c.sacar, 50.0)\n' +
          'assert_eq(c.saldo, 20.0)\n' +
          'assert_eq(len(c.historico()), 0)'
        ),
      },
    ],
    hiddenTests: [
      {
        id: 'qa-1',
        label: 'Histórico protegido contra mutação externa',
        scenario: 'alterar lista/dict retornado por historico() não corrompe estado interno',
        hidden: true,
        code: (
          'c = CarteiraDigital("Beto", 100.0)\n' +
          'c.depositar(50.0)\n' +
          'h = c.historico()\n' +
          'if isinstance(h, list):\n' +
          '    h.append({"tipo": "saque", "valor": 999.0})\n' +
          'if len(h) > 0:\n' +
          '    h[0]["valor"] = 0.0\n' +
          'assert_eq(len(c.historico()), 1)\n' +
          'assert_eq(c.historico()[0]["valor"], 50.0)'
        ),
      },
      {
        id: 'qa-2',
        label: 'Validações de valores negativos/zero e precisão',
        scenario: 'rejeita <=0 e evita erro de float 0.1 + 0.2',
        hidden: true,
        code: (
          'assert_raises(ValueError, CarteiraDigital, "Ana", -1.0)\n' +
          'c = CarteiraDigital("Ana", 0.1)\n' +
          'assert_raises(ValueError, c.depositar, 0.0)\n' +
          'assert_raises(ValueError, c.sacar, -5.0)\n' +
          'c.depositar(0.2)\n' +
          'assert_eq(c.saldo, 0.3)'
        ),
      },
      {
        id: 'qa-3',
        label: 'Propriedade saldo é somente leitura',
        scenario: 'atribuir c.saldo = 999 deve lançar AttributeError',
        hidden: true,
        code: (
          'c = CarteiraDigital("Ana", 10.0)\n' +
          'try:\n' +
          '    c.saldo = 999.0\n' +
          '    raise AssertionError("saldo não deve aceitar escrita direta")\n' +
          'except AttributeError:\n' +
          '    pass'
        ),
      },
    ],
    reviewRules: [
      { id: 'sym-err', severity: 'blocking', kind: 'require_symbol', target: 'SaldoInsuficienteError', message: 'Defina a exceção SaldoInsuficienteError.' },
      { id: 'sym-cls', severity: 'blocking', kind: 'require_symbol', target: 'CarteiraDigital', message: 'Defina a classe CarteiraDigital.' },
      ...CLEAN_BASE_RULES,
    ],
    hints: [
      'Armazene o saldo internamente em centavos inteiros (`self._saldo_centavos`) e exponha `@property def saldo(self) -> float:` sem setter.',
      'No método `historico()`, retorne `[dict(item) for item in self._historico]` (cópia rasa de cada registro) para impedir mutação externa.',
      'Pseudocódigo:\n- __init__: validar saldo_inicial >= 0, converter p/ centavos, iniciar _historico=[]\n- depositar(valor): validar > 0, somar centavos, registrar dict\n- sacar(valor): validar > 0, checar saldo >= centavos (senão SaldoInsuficienteError), subtrair, registrar dict\n- historico(): retornar cópias dos dicts',
    ],
  },
  {
    id: 'NP-302',
    trackId: 'python',
    sprintNumber: 3,
    tier: 'Pleno',
    challengeKind: 'code-python',
    type: 'refactor',
    title: 'Refatorar monolito do motor antifraude',
    topic: 'Refatoração e código limpo',
    xp: 220,
    cleanCodeBonusXp: 45,
    businessContext:
      'Helena (Tech Lead): O `motor_antifraude` atual está funcionando em produção, mas virou um bloco gigante cheio de `if` aninhado e ninguém consegue dar manutenção sem medo de quebrar.',
    techBrief:
      'Os testes já passam no código inicial — seu trabalho é **refatorar** sem mudar o comportamento! Extraia funções auxiliares coesas (mínimo **3** funções no arquivo, incluindo `motor_antifraude`), mantenha profundidade máxima de aninhamento **<= 2** e nenhuma função com mais de **25 linhas**.',
    acceptanceCriteria: [
      'Manter comportamento idêntico em todos os testes de regressão.',
      'Mínimo de 3 funções definidas (motor_antifraude + helpers).',
      'Profundidade máxima de aninhamento de blocos (if/for/while) <= 2.',
      'Cada função deve ter no máximo 25 linhas.',
    ],
    signature: 'def motor_antifraude(transacao: dict) -> dict[str, str | int]:',
    starterCode: `def motor_antifraude(transacao):
    score = 0
    motivos = []
    if transacao is not None:
        if "valor" in transacao:
            if transacao["valor"] > 10000:
                score += 60
                motivos.append("valor_muito_alto")
            else:
                if transacao["valor"] > 5000:
                    score += 30
                    motivos.append("valor_alto")
        if "pais" in transacao:
            if transacao["pais"] != "BR":
                if transacao.get("primeira_compra", False):
                    score += 45
                    motivos.append("internacional_nova_conta")
                else:
                    score += 20
                    motivos.append("compra_internacional")
        if "tentativas_1h" in transacao:
            if transacao["tentativas_1h"] >= 5:
                score += 50
                motivos.append("excesso_tentativas")
            else:
                if transacao["tentativas_1h"] >= 3:
                    score += 20
                    motivos.append("muitas_tentativas")
        if transacao.get("dispositivo_novo", False):
            score += 15
            motivos.append("dispositivo_novo")
    if score >= 80:
        decisao = "BLOQUEAR"
    else:
        if score >= 40:
            decisao = "REVISAR"
        else:
            decisao = "APROVAR"
    return {"decisao": decisao, "score": score, "motivos": motivos}
`,
    publicTests: [
      {
        id: 'pub-1',
        label: 'Transação baixa aprovada',
        scenario: 'compra nacional comum',
        hidden: false,
        code: 'assert_eq(motor_antifraude({"valor": 120, "pais": "BR", "tentativas_1h": 1}), {"decisao": "APROVAR", "score": 0, "motivos": []})',
      },
      {
        id: 'pub-2',
        label: 'Transação de alto risco bloqueada',
        scenario: 'valor > 10000 + internacional primeira compra',
        hidden: false,
        code: (
          'res = motor_antifraude({"valor": 12000, "pais": "US", "primeira_compra": True})\n' +
          'assert_eq(res["decisao"], "BLOQUEAR")\n' +
          'assert_eq(res["score"], 105)\n' +
          'assert_eq(res["motivos"], ["valor_muito_alto", "internacional_nova_conta"])'
        ),
      },
    ],
    hiddenTests: [
      {
        id: 'qa-1',
        label: 'Transação em revisão',
        scenario: 'valor > 5000 + dispositivo novo = 45 -> REVISAR',
        hidden: true,
        code: (
          'res = motor_antifraude({"valor": 6000, "pais": "BR", "dispositivo_novo": True})\n' +
          'assert_eq(res, {"decisao": "REVISAR", "score": 45, "motivos": ["valor_alto", "dispositivo_novo"]})'
        ),
      },
      {
        id: 'qa-2',
        label: 'Muitas tentativas e compra internacional recorrente',
        scenario: '3 tentativas + US recorrente = 40 -> REVISAR',
        hidden: true,
        code: (
          'res = motor_antifraude({"valor": 100, "pais": "US", "primeira_compra": False, "tentativas_1h": 3})\n' +
          'assert_eq(res, {"decisao": "REVISAR", "score": 40, "motivos": ["compra_internacional", "muitas_tentativas"]})'
        ),
      },
      {
        id: 'qa-3',
        label: 'Excesso de tentativas e entrada None',
        scenario: 'None aprova com score 0; >=5 tentativas soma 50',
        hidden: true,
        code: (
          'assert_eq(motor_antifraude(None), {"decisao": "APROVAR", "score": 0, "motivos": []})\n' +
          'res = motor_antifraude({"tentativas_1h": 6})\n' +
          'assert_eq(res, {"decisao": "REVISAR", "score": 50, "motivos": ["excesso_tentativas"]})'
        ),
      },
    ],
    reviewRules: [
      { id: 'sym', severity: 'blocking', kind: 'require_symbol', target: 'motor_antifraude', message: 'Mantenha a função motor_antifraude.' },
      { id: 'min-funcs', severity: 'blocking', kind: 'min_functions', value: 3, message: 'Extraia regras em funções auxiliares para quebrar o monolito' },
      { id: 'max-nest', severity: 'blocking', kind: 'max_nesting', value: 2, message: 'Reduza o aninhamento usando retornos antecipados (guard clauses)' },
      { id: 'max-lines', severity: 'blocking', kind: 'max_function_lines', value: 25, message: 'Divida funções longas em unidades menores' },
      ...CLEAN_BASE_RULES,
    ],
    hints: [
      'Use *guard clauses* (`if transacao is None: return ...`) para eliminar o `if transacao is not None:` que empurra todo o arquivo para a direita.',
      'Quebre cada critério de risco em um helper pequeno: `_avaliar_valor`, `_avaliar_origem`, `_avaliar_tentativas` e `_classificar_score`.',
      'Pseudocódigo:\n- cada regra retorna (pontos, motivo | None)\n- motor_antifraude retorna cedo se None\n- itera sobre lista de regras somando pontos/motivos\n- _classificar_score usa if/elif/return direto',
    ],
  },
  {
    id: 'NP-303',
    trackId: 'python',
    sprintNumber: 3,
    tier: 'Pleno',
    challengeKind: 'code-python',
    type: 'feature',
    title: 'Fila de prioridade para webhooks críticos',
    topic: 'Estruturas de dados (heapq)',
    xp: 220,
    cleanCodeBonusXp: 40,
    businessContext:
      'Rafael (PM): Alertas de estorno e antifraude precisam ser processados antes de notificações comuns de marketing. Dentro da mesma prioridade, vale ordem de chegada (FIFO).',
    techBrief:
      'Implemente `FilaPrioridadeEventos` usando `heapq`: `enfileirar(evento, prioridade)` (quanto **menor** o inteiro `prioridade`, mais urgente); `proximo()` (remove e retorna o próximo evento, ou `None` se vazia); `espiar()` (retorna o próximo sem remover, ou `None`); e `tamanho()` (retorna `int`).',
    acceptanceCriteria: [
      'Menor número de prioridade sai primeiro (ex.: 1 antes de 3).',
      'Empates de prioridade respeitam rigorosamente FIFO (ordem de inserção).',
      'Não lançar erro quando eventos forem dicts não comparáveis entre si.',
      'proximo() e espiar() retornam None quando a fila está vazia.',
    ],
    signature: 'class FilaPrioridadeEventos:',
    starterCode: `import heapq


class FilaPrioridadeEventos:
    """Fila de prioridade min-heap com desempate FIFO."""

    def __init__(self) -> None:
        pass
`,
    publicTests: [
      {
        id: 'pub-1',
        label: 'Ordena por prioridade e FIFO no empate',
        scenario: 'prioridades 3, 1, 2, 1',
        hidden: false,
        code: (
          'fila = FilaPrioridadeEventos()\n' +
          'fila.enfileirar({"id": "m1"}, 3)\n' +
          'fila.enfileirar({"id": "crit1"}, 1)\n' +
          'fila.enfileirar({"id": "med"}, 2)\n' +
          'fila.enfileirar({"id": "crit2"}, 1)\n' +
          'assert_eq(fila.tamanho(), 4)\n' +
          'assert_eq(fila.espiar(), {"id": "crit1"})\n' +
          'assert_eq(fila.proximo(), {"id": "crit1"})\n' +
          'assert_eq(fila.proximo(), {"id": "crit2"})\n' +
          'assert_eq(fila.proximo(), {"id": "med"})\n' +
          'assert_eq(fila.proximo(), {"id": "m1"})\n' +
          'assert_eq(fila.proximo(), None)'
        ),
      },
    ],
    hiddenTests: [
      {
        id: 'qa-1',
        label: 'Fila vazia e espiar sem remover',
        scenario: 'espiar não altera tamanho',
        hidden: true,
        code: (
          'fila = FilaPrioridadeEventos()\n' +
          'assert_eq(fila.tamanho(), 0)\n' +
          'assert_eq(fila.espiar(), None)\n' +
          'assert_eq(fila.proximo(), None)\n' +
          'fila.enfileirar("evt", 0)\n' +
          'assert_eq(fila.espiar(), "evt")\n' +
          'assert_eq(fila.tamanho(), 1)'
        ),
      },
      {
        id: 'qa-2',
        label: 'Prioridades negativas e inserções intercaladas',
        scenario: 'funciona com prioridades < 0',
        hidden: true,
        code: (
          'fila = FilaPrioridadeEventos()\n' +
          'fila.enfileirar("b", 5)\n' +
          'fila.enfileirar("a", -1)\n' +
          'assert_eq(fila.proximo(), "a")\n' +
          'fila.enfileirar("c", -1)\n' +
          'assert_eq(fila.proximo(), "c")\n' +
          'assert_eq(fila.proximo(), "b")'
        ),
      },
    ],
    reviewRules: [
      { id: 'sym', severity: 'blocking', kind: 'require_symbol', target: 'FilaPrioridadeEventos', message: 'Defina a classe FilaPrioridadeEventos.' },
      ...CLEAN_BASE_RULES,
    ],
    hints: [
      'Guarde tuplas `(prioridade, contador_seq, evento)` no heap. Como `contador_seq` é sempre único e crescente, Python nunca precisa comparar dois `dict`s.',
      'Use `heapq.heappush(self._heap, ...)` para inserir, `heapq.heappop(self._heap)` para remover e `self._heap[0][2]` para `espiar()`.',
      'Pseudocódigo:\n- __init__: _heap = [], _seq = 0\n- enfileirar: heappush((prioridade, _seq, evento)); _seq += 1\n- proximo: se vazio None; senão heappop()[2]\n- espiar: se vazio None; senão _heap[0][2]',
    ],
  },
  {
    id: 'NP-304',
    trackId: 'python',
    sprintNumber: 3,
    tier: 'Pleno',
    challengeKind: 'code-python',
    type: 'incident',
    title: 'Incidente: deploy travado por ciclo de dependências',
    topic: 'Grafos e ordenação topológica',
    xp: 260,
    cleanCodeBonusXp: 50,
    unlockAfterCompletedCount: 2,
    incidentAlert:
      'Diego (DevOps/SRE): ALERTA P0 no orquestrador de deploy! O pipeline subiu o `api-gateway` antes do `auth-service` e depois entrou em loop infinito quando adicionaram uma dependência circular.',
    stackTrace: `ERROR deploy/planner.py:12 — Loop infinito detectado no CI
Serviços: {"api": ["auth", "pagamentos"], "pagamentos": ["auth"], "auth": ["api"]}
Processo morto por watchdog após 60s.`,
    businessContext:
      'Precisamos determinar uma ordem segura de inicialização dos microsserviços da NovaPag onde toda dependência suba **antes** do serviço que depende dela — e detectar ciclos imediatamente.',
    techBrief:
      'Corrija `resolver_dependencias_deploy(servicos)`. Recebe um dict `{servico: [dependencias]}`. Retorne uma lista com ordem válida de deploy (todas as dependências vêm antes do serviço). Em caso de empate (múltiplos serviços prontos ao mesmo tempo), escolha em **ordem alfabética** para garantir resultado determinístico! Se houver ciclo ou dependência desconhecida, lance `ValueError`.',
    acceptanceCriteria: [
      'Toda dependência aparece antes de quem depende dela.',
      'Desempate alfabético entre serviços prontos (deterministic output).',
      'Detectar ciclos (inclusive auto-dependência) e lançar ValueError.',
      'Lançar ValueError se um serviço listar dependência ausente do mapa.',
    ],
    signature: 'def resolver_dependencias_deploy(servicos: dict[str, list[str]]) -> list[str]:',
    starterCode: `def resolver_dependencias_deploy(servicos: dict[str, list[str]]) -> list[str]:
    """Calcula ordem topológica de deploy dos serviços (ignora ciclos e ordem)."""
    ordem: list[str] = []
    for _ in range(len(servicos)):
        for nome, deps in servicos.items():
            if nome not in ordem and all(d in ordem for d in deps):
                ordem.append(nome)
    return ordem
`,
    publicTests: [
      {
        id: 'pub-1',
        label: 'Dependência em diamante com desempate alfabético',
        scenario: 'db -> auth/cache -> api',
        hidden: false,
        code: (
          'grafo = {"api": ["cache", "auth"], "cache": ["db"], "auth": ["db"], "db": []}\n' +
          'assert_eq(resolver_dependencias_deploy(grafo), ["db", "auth", "cache", "api"])'
        ),
      },
      {
        id: 'pub-2',
        label: 'Detecta ciclo circular',
        scenario: 'a -> b -> a lança ValueError',
        hidden: false,
        code: 'assert_raises(ValueError, resolver_dependencias_deploy, {"a": ["b"], "b": ["a"]})',
      },
    ],
    hiddenTests: [
      {
        id: 'qa-1',
        label: 'Auto-dependência e dependência desconhecida',
        scenario: 'ambas devem lançar ValueError',
        hidden: true,
        code: (
          'assert_raises(ValueError, resolver_dependencias_deploy, {"a": ["a"]})\n' +
          'assert_raises(ValueError, resolver_dependencias_deploy, {"api": ["inexistente"]})'
        ),
      },
      {
        id: 'qa-2',
        label: 'Dependências duplicadas na mesma lista',
        scenario: 'não deve contar grau de entrada duas vezes',
        hidden: true,
        code: (
          'grafo = {"api": ["db", "db"], "db": []}\n' +
          'assert_eq(resolver_dependencias_deploy(grafo), ["db", "api"])'
        ),
      },
      {
        id: 'qa-3',
        label: 'Grafo vazio e múltiplos nós raiz',
        scenario: 'vazios e desempate alfabético contínuo',
        hidden: true,
        code: (
          'assert_eq(resolver_dependencias_deploy({}), [])\n' +
          'assert_eq(resolver_dependencias_deploy({"c": [], "a": ["b"], "b": []}), ["b", "a", "c"])'
        ),
      },
    ],
    reviewRules: [
      { id: 'sym', severity: 'blocking', kind: 'require_symbol', target: 'resolver_dependencias_deploy', message: 'Mantenha a função resolver_dependencias_deploy.' },
      ...CLEAN_BASE_RULES,
    ],
    hints: [
      'Use o algoritmo de **Kahn** com `heapq` para manter sempre em ordem alfabética os serviços com grau de entrada 0.',
      'Converta cada lista `deps` com `set(deps)` para evitar contar dependência duplicada duas vezes e valide `dep in servicos`.',
      'Pseudocódigo:\n1. montar grau_entrada[s] = len(deps_unicas) e dependentes[dep].append(s)\n2. heap com serviços de grau_entrada == 0\n3. enquanto heap: pop menor, adicionar em ordem, decrementar dependentes e empurrar novos zeros\n4. se len(ordem) != len(servicos) -> raise ValueError("Ciclo detectado")',
    ],
  },
];
