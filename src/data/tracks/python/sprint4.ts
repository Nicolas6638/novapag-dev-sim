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
    message: 'Helena: inclua docstrings claras no código público.',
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
    message: 'Helena: evite argumentos padrão mutáveis.',
  },
];

export const SPRINT_4_DEFINITION: SprintDefinition = {
  number: 4,
  tier: 'Sênior',
  title: 'Sprint 4 — Escala, Resiliência & Performance',
  planningMessage:
    'Reta final como Dev Sênior! Vamos lidar com decorators de retry testáveis, processamento lazy com generators, um gargalo O(n²) em produção e um Rate Limiter LRU em O(1) sob pico de tráfego.',
  reviewMessage:
    'Impressionante! Você concluiu toda a trilha de Engenharia Python da NovaPag — do básico de condicionais até algoritmos O(n) e estruturas O(1) em incidentes críticos.',
  promotionMessage:
    '🏆 Trilha **Engenharia Python** concluída com nível **Sênior**! Fique de olho no roadmap de **Carreira & Trilhas** para as próximas fases (Cibersegurança & System Design).',
};

export const SPRINT_4_TICKETS: TicketDefinition[] = [
  {
    id: 'NP-401',
    trackId: 'python',
    sprintNumber: 4,
    tier: 'Sênior',
    challengeKind: 'code-python',
    type: 'feature',
    title: 'Decorator retry_com_backoff resiliente',
    topic: 'Decorators e closures',
    xp: 260,
    cleanCodeBonusXp: 50,
    businessContext:
      'Rafael (PM): Chamadas para o banco parceiro sofrem oscilações rápidas. Precisamos de um decorator reutilizável de novas tentativas com espera exponencial — e que preserve metadados da função decorada.',
    techBrief:
      'Implemente `retry_com_backoff(tentativas=3, atraso_base=1.0, excecoes=(Exception,), sleep_fn=time.sleep)`. Deve retornar um decorator que: (1) usa `functools.wraps`; (2) executa a função até `tentativas` vezes no total; (3) só captura tipos em `excecoes`; (4) se falhar e ainda houver tentativa restante, chama `sleep_fn(atraso_base * (2 ** idx))` onde `idx` começa em `0`; (5) se esgotar, relança a última exceção sem chamar `sleep_fn` após a última falha. Lance `ValueError` se `tentativas < 1` ou `atraso_base < 0`.',
    acceptanceCriteria: [
      'Preservar __name__ e __doc__ da função decorada via functools.wraps.',
      'Chamar sleep_fn com atrasos exponenciais (base, 2*base, 4*base...) apenas entre tentativas.',
      'Não tentar novamente quando a exceção não estiver em excecoes.',
      'Lançar ValueError para tentativas < 1 ou atraso_base < 0.',
    ],
    signature:
      'def retry_com_backoff(tentativas: int = 3, atraso_base: float = 1.0, excecoes: tuple[type[BaseException], ...] = (Exception,), sleep_fn: Callable[[float], None] = time.sleep) -> Callable:',
    starterCode: `from collections.abc import Callable
from functools import wraps
import time


def retry_com_backoff(
    tentativas: int = 3,
    atraso_base: float = 1.0,
    excecoes: tuple[type[BaseException], ...] = (Exception,),
    sleep_fn: Callable[[float], None] = time.sleep,
) -> Callable:
    """Decorator parametrizado com retry e backoff exponencial."""
    pass
`,
    publicTests: [
      {
        id: 'pub-1',
        label: 'Recupera na 3ª tentativa com backoff exponencial',
        scenario: 'falha 2x e acerta na 3ª',
        hidden: false,
        code: (
          'atrasos = []\n' +
          'estado = {"n": 0}\n' +
          '@retry_com_backoff(tentativas=3, atraso_base=0.5, excecoes=(ConnectionError,), sleep_fn=atrasos.append)\n' +
          'def chamar_banco():\n' +
          '    """Chama gateway."""\n' +
          '    estado["n"] += 1\n' +
          '    if estado["n"] < 3:\n' +
          '        raise ConnectionError("instável")\n' +
          '    return "ok"\n' +
          'assert_eq(chamar_banco(), "ok")\n' +
          'assert_eq(atrasos, [0.5, 1.0])\n' +
          'assert_eq(chamar_banco.__name__, "chamar_banco")\n' +
          'assert_eq(chamar_banco.__doc__, "Chama gateway.")'
        ),
      },
    ],
    hiddenTests: [
      {
        id: 'qa-1',
        label: 'Não retry para exceção fora do filtro',
        scenario: 'ValueError não está em (ConnectionError,)',
        hidden: true,
        code: (
          'atrasos = []\n' +
          'cont = {"n": 0}\n' +
          '@retry_com_backoff(tentativas=4, atraso_base=1.0, excecoes=(ConnectionError,), sleep_fn=atrasos.append)\n' +
          'def fn():\n' +
          '    cont["n"] += 1\n' +
          '    raise ValueError("erro lógico")\n' +
          'assert_raises(ValueError, fn)\n' +
          'assert_eq(cont["n"], 1)\n' +
          'assert_eq(atrasos, [])'
        ),
      },
      {
        id: 'qa-2',
        label: 'Esgota tentativas e relança última exceção sem sleep extra',
        scenario: 'tentativas=3 deve dormir exatamente 2 vezes',
        hidden: true,
        code: (
          'atrasos = []\n' +
          '@retry_com_backoff(tentativas=3, atraso_base=2.0, excecoes=(TimeoutError,), sleep_fn=atrasos.append)\n' +
          'def sempre_falha():\n' +
          '    raise TimeoutError("caiu")\n' +
          'assert_raises(TimeoutError, sempre_falha)\n' +
          'assert_eq(atrasos, [2.0, 4.0])'
        ),
      },
      {
        id: 'qa-3',
        label: 'Valida parâmetros do decorator',
        scenario: 'tentativas < 1 ou atraso_base < 0 lança ValueError',
        hidden: true,
        code: (
          'assert_raises(ValueError, retry_com_backoff, 0)\n' +
          'assert_raises(ValueError, retry_com_backoff, 2, -0.5)'
        ),
      },
    ],
    reviewRules: [
      { id: 'sym', severity: 'blocking', kind: 'require_symbol', target: 'retry_com_backoff', message: 'Defina a função retry_com_backoff.' },
      ...CLEAN_BASE_RULES,
    ],
    hints: [
      'Um decorator parametrizado tem 3 níveis de função: `retry_com_backoff(...)` → `decorator(func)` → `wrapper(*args, **kwargs)`.',
      'Decore `wrapper` com `@wraps(func)` para preservar `__name__` e `__doc__`, e faça o loop `for tentativa in range(tentativas):`.',
      'Pseudocódigo:\n- validar tentativas >= 1 e atraso_base >= 0\n- no wrapper: loop de 0..tentativas-1\n  - try: return func(*args, **kwargs)\n  - except excecoes: se tentativa == tentativas - 1: raise; sleep_fn(atraso_base * (2 ** tentativa))',
    ],
  },
  {
    id: 'NP-402',
    trackId: 'python',
    sprintNumber: 4,
    tier: 'Sênior',
    challengeKind: 'code-python',
    type: 'feature',
    title: 'Streaming lazy de lotes com generators',
    topic: 'Generators e memória O(lote)',
    xp: 260,
    cleanCodeBonusXp: 50,
    businessContext:
      'Diego (DevOps/SRE): Nosso job de conciliação carregou 10 milhões de registros na memória com lista e tomou OOMKilled. Precisamos processar tudo sob demanda em lotes.',
    techBrief:
      'Implemente o generator `leitor_lotes_stream(itens, tamanho_lote, filtro=None)` usando `yield`. Ele deve consumir o iterável `itens` preguiçosamente (um item por vez), aplicar `filtro(item)` quando fornecido (mantendo apenas itens truthy), e emitir listas de até `tamanho_lote` elementos. Lance `ValueError` se `tamanho_lote <= 0`. Não converta `itens` em `list`!',
    acceptanceCriteria: [
      'Usar yield para processamento lazy (funciona inclusive com iterador infinito!).',
      'Aplicar filtro antes de montar os lotes.',
      'Emitir o último lote parcial se houver sobra.',
      'Lançar ValueError imediatamente ao iterar quando tamanho_lote <= 0.',
    ],
    signature:
      'def leitor_lotes_stream(itens: Iterable, tamanho_lote: int, filtro: Callable | None = None) -> Iterator[list]:',
    starterCode: `from collections.abc import Callable, Iterable, Iterator


def leitor_lotes_stream(
    itens: Iterable,
    tamanho_lote: int,
    filtro: Callable | None = None,
) -> Iterator[list]:
    """Emite lotes sob demanda a partir de qualquer iterável."""
    pass
`,
    publicTests: [
      {
        id: 'pub-1',
        label: 'Agrupa em lotes com filtro',
        scenario: 'números pares de 0..6 em lotes de 2',
        hidden: false,
        code: (
          'gen = leitor_lotes_stream(range(7), 2, filtro=lambda x: x % 2 == 0)\n' +
          'assert_eq(list(gen), [[0, 2], [4, 6]])'
        ),
      },
      {
        id: 'pub-2',
        label: 'Funciona com stream infinito (lazy)',
        scenario: 'consome apenas o primeiro lote sem travar',
        hidden: false,
        code: (
          'import itertools\n' +
          'gen = leitor_lotes_stream(itertools.count(1), 3, filtro=lambda x: x % 2 == 1)\n' +
          'assert_eq(next(gen), [1, 3, 5])\n' +
          'assert_eq(next(gen), [7, 9, 11])'
        ),
      },
    ],
    hiddenTests: [
      {
        id: 'qa-1',
        label: 'Lote final parcial e iterável vazio',
        scenario: 'sobra final e stream sem itens',
        hidden: true,
        code: (
          'assert_eq(list(leitor_lotes_stream([1, 2, 3, 4, 5], 2)), [[1, 2], [3, 4], [5]])\n' +
          'assert_eq(list(leitor_lotes_stream([], 3)), [])'
        ),
      },
      {
        id: 'qa-2',
        label: 'tamanho_lote inválido lança ValueError',
        scenario: '0 ou negativo deve falhar',
        hidden: true,
        code: 'assert_raises(ValueError, lambda: list(leitor_lotes_stream([1, 2], 0)))',
      },
    ],
    reviewRules: [
      { id: 'sym', severity: 'blocking', kind: 'require_symbol', target: 'leitor_lotes_stream', message: 'Defina a função leitor_lotes_stream.' },
      { id: 'must-yield', severity: 'blocking', kind: 'require_ast_node', target: 'Yield', message: 'Implemente leitor_lotes_stream como generator usando `yield`.' },
      ...CLEAN_BASE_RULES,
    ],
    hints: [
      'Atenção: para que `tamanho_lote <= 0` funcione tanto com `list(...)` quanto com `next(...)`, valide dentro do generator (com `yield` na função) ou retorne um generator interno.',
      'Mantenha uma lista `lote = []`; quando `len(lote) == tamanho_lote`, faça `yield lote` e reinicie `lote = []`.',
      'Pseudocódigo:\n1. validar tamanho_lote > 0\n2. lote = []\n3. para item em itens:\n   - se filtro e not filtro(item): continue\n   - lote.append(item)\n   - se len(lote) == tamanho_lote: yield lote; lote = []\n4. se lote: yield lote',
    ],
  },
  {
    id: 'NP-403',
    trackId: 'python',
    sprintNumber: 4,
    tier: 'Sênior',
    challengeKind: 'code-python',
    type: 'performance',
    title: 'Otimizar detector de fraude duplicada de O(n²) para O(n)',
    topic: 'Complexidade e hash map',
    xp: 280,
    cleanCodeBonusXp: 55,
    businessContext:
      'Diego (DevOps/SRE): Durante picos de pagamento, o detector de cobranças duplicadas está saturando 100% da CPU porque compara cada evento com todos os anteriores.',
    techBrief:
      'Cada evento é `{"id": str, "chave": str, "ts": int}` (não necessariamente ordenado por `ts`, podendo vir em qualquer ordem!). Retorne os `id`s (ordenados) de qualquer evento que compartilhe a mesma `chave` com outro evento cuja diferença absoluta de tempo `|ts1 - ts2| <= janela_segundos`. Considere apenas pares distintos; mantenha complexidade **O(n log n)** ou **O(n)** para passar no teste de escala.',
    acceptanceCriteria: [
      'Se dois eventos têm a mesma chave e |ts_a - ts_b| <= janela_segundos, ambos os IDs entram no resultado.',
      'Saída ordenada alfabeticamente e sem IDs duplicados.',
      'Passar no teste de escala com 9.000 eventos dentro do orçamento de tempo.',
    ],
    signature: 'def detectar_fraude_duplicada(eventos: list[dict], janela_segundos: int) -> list[str]:',
    starterCode: `def detectar_fraude_duplicada(eventos: list[dict], janela_segundos: int) -> list[str]:
    """Identifica IDs de eventos com chave repetida dentro da janela (versão lenta O(n²))."""
    suspeitos = set()
    n = len(eventos)
    for i in range(n):
        for j in range(i + 1, n):
            a = eventos[i]
            b = eventos[j]
            if a["chave"] == b["chave"] and abs(a["ts"] - b["ts"]) <= janela_segundos:
                suspeitos.add(a["id"])
                suspeitos.add(b["id"])
    return sorted(suspeitos)
`,
    publicTests: [
      {
        id: 'pub-1',
        label: 'Detecta par duplicado dentro da janela',
        scenario: 'mesma chave em ts=10 e ts=15 com janela=10',
        hidden: false,
        code: (
          'ev = [\n' +
          '    {"id": "e1", "chave": "c1", "ts": 10},\n' +
          '    {"id": "e2", "chave": "c2", "ts": 12},\n' +
          '    {"id": "e3", "chave": "c1", "ts": 15},\n' +
          '    {"id": "e4", "chave": "c1", "ts": 40},\n' +
          ']\n' +
          'assert_eq(detectar_fraude_duplicada(ev, 10), ["e1", "e3"])'
        ),
      },
    ],
    hiddenTests: [
      {
        id: 'qa-1',
        label: 'Eventos fora de ordem e exatamente no limite da janela',
        scenario: 'ts fora de ordem com |diff| == janela',
        hidden: true,
        code: (
          'ev = [\n' +
          '    {"id": "e3", "chave": "k", "ts": 100},\n' +
          '    {"id": "e1", "chave": "k", "ts": 90},\n' +
          '    {"id": "e2", "chave": "k", "ts": 120},\n' +
          ']\n' +
          'assert_eq(detectar_fraude_duplicada(ev, 10), ["e1", "e3"])'
        ),
      },
      {
        id: 'qa-2',
        label: 'Teste de escala (9.000 eventos)',
        scenario: 'algoritmo O(n²) excede orçamento de tempo',
        hidden: true,
        maxDurationMs: 450,
        code: (
          'eventos = [{"id": f"e{i}", "chave": f"k{i % 3000}", "ts": (i // 3000) * 100} for i in range(9000)]\n' +
          'res = detectar_fraude_duplicada(eventos, 10)\n' +
          'assert_eq(res, [])\n' +
          'eventos.append({"id": "dup_new", "chave": "k42", "ts": 105})\n' +
          'res2 = detectar_fraude_duplicada(eventos, 10)\n' +
          'assert_eq(res2, ["dup_new", "e3042"])'
        ),
      },
    ],
    reviewRules: [
      { id: 'sym', severity: 'blocking', kind: 'require_symbol', target: 'detectar_fraude_duplicada', message: 'Mantenha a função detectar_fraude_duplicada.' },
      ...CLEAN_BASE_RULES,
    ],
    hints: [
      'Agrupe os eventos por `chave` em um dicionário (`dict[str, list[dict]]`). Só faz sentido comparar eventos com a mesma chave!',
      'Dentro de cada chave, ordene por `ts` e compare apenas cada evento com o imediatamente anterior — se `atual["ts"] - anterior["ts"] <= janela_segundos`, marque ambos!',
      'Pseudocódigo:\n1. agrupar eventos em grupos[chave]\n2. para cada grupo com len >= 2:\n   - ordenar por ts\n   - percorrer pares adjacentes (i-1, i): se diff <= janela, adicionar ambos os ids em suspeitos\n3. retornar sorted(suspeitos)',
    ],
  },
  {
    id: 'NP-404',
    trackId: 'python',
    sprintNumber: 4,
    tier: 'Sênior',
    challengeKind: 'code-python',
    type: 'incident',
    title: 'Incidente: vazamento de memória e falso bloqueio no Rate Limiter',
    topic: 'OrderedDict, LRU e janela deslizante',
    xp: 320,
    cleanCodeBonusXp: 60,
    unlockAfterCompletedCount: 2,
    incidentAlert:
      'Diego (DevOps/SRE): ALERTA P0! Sob pico de tráfego, o `RateLimiterLRU` consumiu memória sem parar porque nunca despeja clientes inativos — e está bloqueando clientes antigos cujo intervalo já expirou.',
    stackTrace: `ALERTA P0 — gateway/rate_limit.py
Memória do pod: 98% (120.000 clientes no dict sem eviction)
Cliente 'cli_1' bloqueado em t=100 mesmo com limite=2 e janela=10s!`,
    businessContext:
      'Precisamos limitar requisições por cliente em uma janela deslizante `(timestamp - janela_segundos, timestamp]` (ou seja, eventos com `ts <= timestamp - janela_segundos` já expiraram), mantendo no máximo `capacidade_clientes` clientes em memória via política **LRU** (`OrderedDict`).',
    techBrief:
      'Corrija `RateLimiterLRU(limite_req, janela_segundos, capacidade_clientes)`. Em `permitir(cliente_id, timestamp)`: (1) se o cliente existe, mova-o para o fim (`move_to_end`) para marcar uso recente; (2) se é novo e `len == capacidade_clientes`, remova o **menos recentemente usado** (`popitem(last=False)`); (3) descarte timestamps expirados (`ts <= timestamp - janela_segundos`) com `deque.popleft()`; (4) se `len(fila) < limite_req`, registre `timestamp` e retorne `True`; caso contrário retorne `False`. Valide parâmetros `> 0` com `ValueError`.',
    acceptanceCriteria: [
      'Descartar requisições expiradas (ts <= timestamp - janela_segundos) antes de checar o limite.',
      'Manter no máximo capacidade_clientes registros usando eviction LRU.',
      'Permitir consulta de clientes ativos via método clientes_em_cache() -> int.',
      'Operação O(1) amortizado por chamada com OrderedDict e collections.deque.',
    ],
    signature: 'class RateLimiterLRU:',
    starterCode: `class RateLimiterLRU:
    """Rate limiter por cliente (versão quebrada: sem expiração nem LRU)."""

    def __init__(self, limite_req: int, janela_segundos: int, capacidade_clientes: int) -> None:
        self.limite_req = limite_req
        self.janela_segundos = janela_segundos
        self.capacidade_clientes = capacidade_clientes
        self._dados: dict[str, list[float]] = {}

    def permitir(self, cliente_id: str, timestamp: float) -> bool:
        reqs = self._dados.setdefault(cliente_id, [])
        if len(reqs) >= self.limite_req:
            return False
        reqs.append(timestamp)
        return True

    def clientes_em_cache(self) -> int:
        return len(self._dados)
`,
    publicTests: [
      {
        id: 'pub-1',
        label: 'Bloqueia rajada e libera após expirar janela',
        scenario: 'limite=2, janela=10s',
        hidden: false,
        code: (
          'rl = RateLimiterLRU(2, 10, 5)\n' +
          'assert_eq(rl.permitir("c1", 1), True)\n' +
          'assert_eq(rl.permitir("c1", 5), True)\n' +
          'assert_eq(rl.permitir("c1", 6), False)\n' +
          'assert_eq(rl.permitir("c1", 11), True)'
        ),
      },
      {
        id: 'pub-2',
        label: 'Eviction LRU preserva cliente mais recente',
        scenario: 'capacidade=2, acesso a c1 antes de inserir c3 despeja c2',
        hidden: false,
        code: (
          'rl = RateLimiterLRU(1, 10, 2)\n' +
          'assert_eq(rl.permitir("c1", 1), True)\n' +
          'assert_eq(rl.permitir("c2", 2), True)\n' +
          'assert_eq(rl.permitir("c1", 3), False)\n' +
          'assert_eq(rl.permitir("c3", 4), True)\n' +
          'assert_eq(rl.clientes_em_cache(), 2)\n' +
          'assert_eq(rl.permitir("c2", 5), True)'
        ),
      },
    ],
    hiddenTests: [
      {
        id: 'qa-1',
        label: 'Parâmetros inválidos lançam ValueError',
        scenario: 'limite, janela ou capacidade <= 0',
        hidden: true,
        code: (
          'assert_raises(ValueError, RateLimiterLRU, 0, 10, 5)\n' +
          'assert_raises(ValueError, RateLimiterLRU, 2, 0, 5)\n' +
          'assert_raises(ValueError, RateLimiterLRU, 2, 10, 0)'
        ),
      },
      {
        id: 'qa-2',
        label: 'Alta carga mantendo cache limitado em O(1) amortizado',
        scenario: '15.000 requisições com capacidade 100',
        hidden: true,
        maxDurationMs: 400,
        code: (
          'rl = RateLimiterLRU(3, 10, 100)\n' +
          'for i in range(15000):\n' +
          '    rl.permitir(f"u{i % 250}", i)\n' +
          'assert_eq(rl.clientes_em_cache(), 100)'
        ),
      },
    ],
    reviewRules: [
      { id: 'sym', severity: 'blocking', kind: 'require_symbol', target: 'RateLimiterLRU', message: 'Mantenha a classe RateLimiterLRU.' },
      ...CLEAN_BASE_RULES,
    ],
    hints: [
      'Combine `collections.OrderedDict` (controle de LRU em O(1)) com `collections.deque` (remoção de timestamps expirados pela esquerda em O(1)).',
      'Sempre chame `self._cache.move_to_end(cliente_id)` ao acessar um cliente existente — mesmo quando a requisição for negada!',
      'Pseudocódigo:\n- se cliente em _cache: move_to_end; fila = _cache[cliente]\n- senão: se len == capacidade: popitem(last=False); fila = deque(); _cache[cliente] = fila\n- while fila and fila[0] <= timestamp - janela: fila.popleft()\n- se len(fila) < limite: fila.append(timestamp); return True; else return False',
    ],
  },
];
