# Design Document — NovaPag Dev Sim (Plataforma de Carreira Tech em Empresa Fictícia)

**Data:** 2026-12-25  
**Status:** Aguardando aprovação final do usuário  
**Destino no repositório:** `docs/superpowers/specs/2026-12-25-python-company-game-design.md`

---

## 1. Intenção e Por Quê

Construir um jogo **single-player** feito especificamente para o próprio usuário evoluir em **tecnologia** — começando por **Python** (do nível **fácil ao avançado**) e preparado para crescer em **múltiplas trilhas** (como **Cibersegurança**, **System Design / Arquitetura** e outras áreas de engenharia), sempre dentro da simulação realista de uma **empresa de tecnologia**.

Em vez de uma lista fria de exercícios isolados, a experiência reproduz o fluxo real de uma squad de engenharia: o **Tech Lead** traduz demandas de negócio em funções e tarefas (*tickets*), o dev implementa ou depura código real, abre **Pull Request (PR)**, passa por **CI/CD**, testes de **QA** (casos de borda), **Code Review** e deploy — além de lidar com **incidentes urgentes em produção** — evoluindo na carreira de **Estagiário → Júnior → Pleno → Sênior**.

---

## 2. Escopo em Fases (Uma Trilha por Vez)

Para manter profundidade e qualidade em vez de um produto raso, a arquitetura nasce pronta para várias trilhas/squads, mas **cada trilha é planejada e construída uma de cada vez**:

- **Fase 1 (este documento — escopo de implementação imediata):** Trilha **Engenharia Python** completa (**4 Sprints / 18 tickets**, do fácil ao avançado), mais toda a fundação reutilizável da empresa (Kanban, Chat da Squad, PR/CI/QA/Code Review, Incidentes P0, Carreira, Persistência versionada, Worker Pyodide e contratos extensíveis de trilha).
- **Fases futuras *(propostas para brainstorm individual depois da Fase 1 — não implementar na Fase 1)*:**
  - **Fase 2 — Cibersegurança (AppSec / Blue Team):** auditoria e correção de código vulnerável em Python (ex.: SQL Injection, path traversal, senhas/hash/timing attack, vazamento de segredos em logs, rate limit contra brute force, JWT fraco) com testes de exploração no QA.
  - **Fase 3 — System Design & Arquitetura:** decisões de arquitetura e trade-offs (cache, fila, idempotência, circuit breaker, load balancer, sharding, consistência vs disponibilidade) combinadas com simulação/implementação do núcleo lógico em Python.
  - **Fase 4+ — Outras frentes sugeridas:** Bancos de Dados & SQL (ex.: `sqlite3` no próprio Pyodide), Redes & APIs (HTTP/REST/status/retries), DevOps/Cloud & Observabilidade (logs, alertas, pipelines, YAML).

---

## 3. Objetivos, Não-Objetivos e Anti-Objetivos (Fase 1)

### Objetivos (Fase 1)
- Executar código **Python de verdade** diretamente no navegador (via **Pyodide** em um *Web Worker* isolado), sem exigir instalação local.
- Simular o ciclo realista de uma empresa de tecnologia: **Backlog/Sprint (Kanban)** → **Daily** → **Ticket do Tech Lead** → **Desenvolvimento/Testes locais** → **PR** → **CI + QA + Code Review** → **Staging/Produção** → **Incidente em Produção (hotfix)** → **Sprint Review & Promoção**.
- Cobrir progressão consistente em Python do básico ao avançado através de **4 Sprints / Cargos** (`Estagiário`, `Júnior`, `Pleno`, `Sênior`) com **18 tickets curados e conectados ao mesmo produto**.
- Preparar o **modelo de dados, estado persistido e interfaces de execução/visualização** para plugar novas trilhas (`trackId`, `challengeKind`, `schemaVersion`) sem precisar reescrever Kanban, Chat, PR, Carreira ou Persistência.
- Oferecer **dicas progressivas** (3 níveis por ticket, até pseudocódigo) e mensagens de erro claras para apoiar o raciocínio **sem nunca revelar a solução completa** nem permitir pular tickets.
- Salvar progresso automaticamente no navegador (`localStorage`), com opção de **exportar/importar backup em JSON** e reiniciar carreira.
- Garantir que **todos os 18 tickets** tenham solução de referência verificada automaticamente em tempo de build/testes contra seus próprios testes públicos, testes ocultos de QA e regras de revisão de código.
- Interface e conteúdo 100% em **português brasileiro (`pt-BR`)**.

### Não-Objetivos (Fase 1)
- **Não implementar ainda** os tickets, editores ou simuladores das trilhas futuras (Cibersegurança, System Design, SQL, Redes, DevOps) — na Fase 1 aparecem apenas no roadmap da tela de Trilhas/Carreira como `Em breve`.
- Sem multiplayer, contas, login, servidor backend, banco de dados na nuvem ou ranking online.
- Sem execução real de Git CLI, Docker, requisições HTTP externas, bancos SQL reais ou acesso ao sistema de arquivos do usuário.
- Sem uso de APIs externas de IA/LLM em tempo de execução — diálogos, revisão de código e checagens de QA são 100% determinísticos (testes unitários + análise estrutural via `ast` do próprio Python + medição de desempenho).
- Sem botão de revelar solução pronta ou pular ticket (decisão explícita do usuário: trava rígida).
- Sem mapa 2D com avatar andando pelo escritório (o foco é a estação de trabalho do dev).

### Anti-Objetivos (o que tornaria o jogo um fracasso)
- **Parecer um LeetCode fantasiado:** se os tickets não tiverem contexto coerente de produto, papéis de squad, fluxo de PR/CI/QA e incidentes, perde-se a proposta central.
- **Over-engineering das trilhas futuras:** construir abstrações pesadas ou UI cheia de botões desabilitados para conteúdo que ainda não existe; manter os contratos simples e reais, sem código morto.
- **Code Review frágil baseado em texto/regex:** rejeitar soluções Python válidas por exigir exatamente um jeito de escrever. A avaliação obrigatória deve se apoiar em execução real, testes comportamentais e regras AST objetivas/transparentes.
- **Travamento do navegador:** um `while True:` ou recursão infinita nunca pode congelar a aba; o *Worker* precisa interromper e se recuperar com mensagem clara.
- **Dicas inúteis ou spoilers:** se as 3 dicas não destravarem o raciocínio em uma trava rígida, ou se entregarem o código pronto, quebram a proposta de aprendizado.
- **Volume grande com qualidade baixa:** preferir 18 tickets bem escritos, realistas e testados a dezenas de exercícios rasos ou quebrados.

---

## 4. Restrições

- Execução no navegador moderno (desktop `>= 1024px` como alvo principal, responsivo para telas menores quando possível).
- **Build estático:** não depende de servidor backend em tempo de execução; Pyodide é carregado a partir de CDN na primeira abertura (com tela de carregamento, detecção de erro/offline e botão de tentar novamente; cacheado pelo navegador após o primeiro download).
- Código Python do jogador deve rodar exclusivamente dentro de um **Web Worker** dedicado, com timeout rígido (ex.: 4 segundos por execução de suíte) e limites seguros de entrada em testes de escala para evitar estouro de memória.
- Persistência em `localStorage` com `schemaVersion` (com backup JSON exportável/importável) sem exigir login.
- Deve funcionar sem chaves de API ou serviços pagos.

---

## 5. Abordagens Consideradas

| Abordagem | Como funciona | Prós | Contras | Decisão |
| :--- | :--- | :--- | :--- | :--- |
| **1. Web app no navegador com Python embutido (Pyodide)** | Interface completa de estação de trabalho da empresa (Kanban, chat, editor, PR, CI/CD, incidentes) com Python rodando em Web Worker no navegador. | Visual imersivo de empresa, zero instalação/configuração, fácil de abrir e jogar todo dia, extensível para Python, AppSec, System Design e até SQL (`sqlite3`) no mesmo app. | Download inicial do motor do Python (alguns segundos, exige internet na carga inicial); não simula BD/SO/rede externos reais. | **Escolhida pelo usuário** |
| **2. Projeto Python real no terminal + editor local (`pytest`)** | Arquivos `.py` reais + CLI simulando Tech Lead/Kanban/PR/incidentes + testes `pytest` locais. | Experiência técnica muito próxima da real (VS Code, debugger, Git real). | Sem interface visual rica; exige Python configurado na máquina; mais limitado para futuros desafios visuais de System Design. | Descartada |
| **3. Web app + servidor Python local (FastAPI/Flask)** | Frontend web completo conectado ao Python instalado na máquina. | Visual rico + Python nativo. | Mais complexo de configurar e exige iniciar um servidor local sempre que for jogar. | Descartada |

**Estratégia de expansão escolhida pelo usuário (Opção 1 do escopo):** arquitetura pronta para várias trilhas/squads, construindo **uma trilha por vez**, começando pela Fase 1 (**Engenharia Python — 18 tickets**).

---

## 6. Decisões de Produto e Design

### 6.1 O que o usuário definiu
- Jogo de programação para **ele mesmo** aprimorar conhecimento de tecnologia — começando por **Python**, do **fácil ao avançado**.
- Ambientação de **empresa de tecnologia**, com o **Tech Lead** passando funções e tarefas.
- Aplicação do ciclo real pesquisado: squad, sprints/Kanban, PR com code review, QA encontrando falhas/casos de borda, esteira CI/CD (staging/produção), incidentes urgentes e subida de cargo.
- **Abordagem técnica:** web app no navegador com Python real embutido (Pyodide).
- **Trava rígida de progressão:** a próxima sprint só é desbloqueada quando todos os tickets obrigatórios da sprint atual forem resolvidos pelo próprio jogador — **sem** botão de revelar solução pronta e **sem** opção de pular ticket.
- **Expansão multi-trilhas:** suporte arquitetural para futuras trilhas (incluindo **System Design** e **Cibersegurança**), construídas uma por vez após concluir a Fase 1 (Python).

### 6.2 Minhas propostas aplicadas ao design *(sujeitas à aprovação do usuário)*
- **Empresa fictícia:** **NovaPag** — plataforma brasileira de pagamentos, checkout e antifraude. Dá contexto real e contínuo para cada função e também casa perfeitamente com futuras trilhas de Cibersegurança (ataques a pagamentos/APIs) e System Design (escala de checkout, filas, idempotência, alta disponibilidade).
- **Squad da Trilha Python:**
  - **Helena (Tech Lead):** passa o contrato técnico da função, libera dicas graduadas, executa o Code Review e conduz promoções.
  - **Rafael (PM / PO):** escreve o contexto de negócio no ticket, abre o *Sprint Planning* e encerra a *Sprint Review*.
  - **Camila (QA):** executa os testes ocultos de casos de borda/regressão e reporta bugs encontrados em homologação.
  - **Diego (DevOps / SRE):** exibe o pipeline CI/CD, faz deploy/rollback e dispara alertas em `#incidentes`.
- **Progressão sem pressão artificial de relógio:** incidentes em produção trazem alerta visual e urgência narrativa, mas **sem cronômetro punitivo** que impeça aprender com calma.
- **Recompensa dupla:** aprovar o PR desbloqueia progresso/XP/cargo; atender também às sugestões não-bloqueantes de qualidade (`Código Limpo`) concede estrela bônus e XP extra, incentivando refatorar até depois de passar.
- **Visual:** estação de trabalho moderna em tema escuro de alto conforto visual (estilo editor + quadro de tarefas + chat de squad).
- **Motor de revisão determinístico:** `ast` + testes unitários + medição de tempo/complexidade (sem IA externa).
- **Soluções de referência fora do bundle do navegador:** como o jogo usa trava rígida sem revelação de código, as `referenceSolution` existem apenas em fixtures de verificação de build/testes automatizados e não são embarcadas no app enviado ao navegador.
- **Ordem sugerida para futuras trilhas:** Python (Fase 1) → Cibersegurança/AppSec (Fase 2) → System Design & Arquitetura (Fase 3) → SQL/Dados, Redes & APIs, DevOps/Cloud (Fase 4+).

### 6.3 Fluxo da Estação de Trabalho (Telas Principais)

1. **Barra Superior:** nome/logo **NovaPag**, trilha ativa (`Engenharia Python`), Sprint atual (`Sprint 1`–`4`), cargo atual, barra de XP/Reputação, indicador de incidente ativo (se houver), status do motor Python (`Carregando Pyodide...` / `Pronto` / `Erro`), botão de Backup (exportar/importar JSON) e Reiniciar.
2. **Quadro (Kanban da Sprint):** colunas `Backlog`, `A Fazer`, `Em Progresso`, `Em Review / CI`, `Em Produção`. Cada card mostra ID (ex.: `NP-101`), tipo (`Feature`, `Bugfix`, `Refatoração`, `Performance`, `Incidente P0`), tema e recompensa de XP. Clicar no ticket move para `Em Progresso` (se for novo) e abre o workspace. Tickets de sprints futuras ficam visíveis como bloqueados até concluir 100% da sprint atual.
3. **Chat da Squad:**
   - `#geral`: onboarding, *Sprint Planning*, *Daily* rápida (curta, não intrusiva, ao abrir sessão ou concluir ticket) e *Sprint Review / Promoção*.
   - `#dev-python`: briefing técnico da Helena ao iniciar cada ticket e histórico das dicas pedidas.
   - `#incidentes`: alertas do Diego com log/stack trace e payload real que falhou em produção.
4. **Workspace do Ticket (Estação de Código):**
   - *Painel esquerdo:* contexto de negócio (Rafael), especificação técnica (Helena: assinatura esperada, tipos, critérios de aceite), exemplos públicos e botão **Pedir dica** (3 níveis progressivos: 1ª aponta direção/conceito, 2ª sugere estrutura/caso de borda, 3ª entrega pseudocódigo — nunca o código Python completo).
   - *Painel direito:* editor Python (destaque de sintaxe, indentação de 4 espaços com Tab, atalho `Ctrl+Enter` / `Cmd+Enter` para rodar testes locais, botão restaurar código inicial, rascunho salvo automaticamente por ticket).
   - *Console inferior (abas):* `Testes Locais` (testes públicos + `print()` capturado em `stdout`), `Pull Request / Review` (pipeline CI de 4 etapas + QA da Camila + Code Review da Helena + botão `Merge & Deploy` quando aprovado) e `Dicas`.
5. **Carreira & Trilhas:** linha de carreira da trilha ativa (`Estagiário → Júnior → Pleno → Sênior`), mapa de tópicos dominados, histórico de sprints, métricas (tickets entregues, aprovações de 1ª tentativa, incidentes resolvidos, estrelas `Código Limpo`) e uma seção enxuta **Outras Trilhas da NovaPag (Em breve)** apresentando o roadmap (`Cibersegurança / AppSec`, `System Design & Arquitetura`, `SQL & Dados`, `Redes & APIs`, `DevOps & Observabilidade`).

### 6.4 Ciclo de um Ticket e Pipeline de PR

1. **Abertura:** jogador lê o ticket no Kanban/Chat e inicia o trabalho (`Em Progresso`).
2. **Iteração Local (`Rodar Testes`):** roda **apenas** os testes públicos de exemplo + exibe `stdout`.
3. **Envio (`Abrir PR`):** move o card para `Em Review / CI` e executa 4 etapas em sequência (animação rápida ~1,2s, pulável/sem atrasar reenvios):
   - **Lint / Estrutura (`ast`):** sintaxe válida, presença da função/classe exigida, checagem contra atalhos proibidos e métricas de `Refatoração` (ex.: profundidade máxima de aninhamento, tamanho máximo de função, uso de funções auxiliares).
   - **Testes Unitários (CI):** suíte pública.
   - **QA / Casos de Borda (Camila):** suíte oculta (vazios/`None`, limites, negativos, duplicados, mutação indevida de entrada). Em `Estagiário`/`Júnior`, o bug report mostra o input exato que quebrou; em `Pleno`/`Sênior`, descreve o *cenário* que falhou (e no máximo um contraexemplo resumido) para treinar diagnóstico.
   - **Code Review (Helena):** divide comentários em:
     - **Bloqueantes (`Alterações solicitadas`):** falhas de CI/QA, timeout, regra obrigatória de refatoração ou mutação inesperada — impedem merge.
     - **Sugestões (`Aprovado com comentários`):** dicas Pythonic não-bloqueantes (ex.: `dict.get()`, `enumerate()`, `Counter`, list comprehension, type hints, docstring, evitar `except:` genérico). Cumprir todas concede **⭐ Código Limpo**.
4. **Merge & Deploy:** quando não há bloqueantes, o botão **Merge & Deploy** simula `Staging → Produção`, move o card para `Em Produção`, soma XP, registra no histórico e atualiza o chat da squad.
5. **Incidente P0:** no meio de cada sprint (após concluir 2–3 tickets normais), Diego publica um alerta em `#incidentes` e destrava o card `Incidente P0` no topo do Kanban. O ticket traz stack trace/log simulado e pede um **hotfix** que respeite os testes de regressão antigos.
6. **Fechamento da Sprint (Trava Rígida):** somente ao entregar **todos** os tickets obrigatórios da sprint atual (incluindo o incidente), abre-se a **Sprint Review** (resumo de entregas, métricas, feedback do Rafael e da Helena) e o jogador é **promovido** para o próximo cargo, desbloqueando a próxima sprint. Não há opção de pular tickets nem de revelar o código pronto. Tickets anteriores permanecem acessíveis para melhorar o código e conquistar estrelas `Código Limpo`.

### 6.5 Trilha Técnica — Fase 1: Engenharia Python (18 Tickets)

Cada sprint aumenta o nível técnico **e** reduz o grau de "receita pronta":

#### Sprint 1 — Estagiário (Fundamentos)
- `NP-101` (`Feature`): `calcular_desconto` — variáveis, condicionais `if/elif/else`, piso zero e teto máximo.
- `NP-102` (`Feature`): `formatar_documento` — limpeza e formatação de strings (CPF/CNPJ, fatiamento, f-strings, validação de tamanho).
- `NP-103` (`Feature`): `resumo_vendas` — loops, acumuladores, listas (total, média, maior, menor, tratamento de lista vazia).
- `NP-104` (`Bugfix`): `agrupar_por_categoria` — dicionários; código inicial sobrescreve valores / dispara `KeyError`.
- `NP-105` (`Incidente P0`): `dividir_parcelas` — erro de divisão por zero e perda de centavos por arredondamento em produção; usar centavos inteiros e distribuir resto.

#### Sprint 2 — Júnior (Python Intermediário, Erros e Depuração)
- `NP-201` (`Feature`): `validar_transacoes` — comprehensions, filtros e validação de dicts/payloads.
- `NP-202` (`Bugfix`): `aplicar_cupom` — bug clássico de argumento padrão mutável e mutação acidental da entrada do cliente.
- `NP-203` (`Feature`): `parsear_log_pagamento` — parsing de linhas de log, `try/except` específico e `datetime`, ignorando entradas corrompidas com contagem.
- `NP-204` (`Feature`): `conciliar_extratos` — `set` / operações de conjunto para detectar faltantes, duplicatas e divergências de valor.
- `NP-205` (`Incidente P0`): `calcular_taxa_progressiva` — erro *off-by-one* em faixas de limite causando cobrança indevida em produção.

#### Sprint 3 — Pleno (POO, Refatoração e Estruturas de Dados)
- `NP-301` (`Feature`): `CarteiraDigital` — classe/`dataclass`, invariantes (saldo nunca negativo), exceção customizada (`SaldoInsuficienteError`), histórico sem expor lista interna mutável.
- `NP-302` (`Refatoração`): `motor_antifraude` — código legado passa nos testes, mas é um monolito profundamente aninhado com duplicação; refatorar em helpers coesos, type hints e menor aninhamento preservando comportamento.
- `NP-303` (`Feature`): `FilaPrioridadeEventos` — `heapq` para processar webhooks por prioridade e desempate FIFO.
- `NP-304` (`Incidente P0`): `resolver_dependencias_deploy` — ordenação topológica em grafo de serviços + detecção de ciclo causando loop/queda em deploy.

#### Sprint 4 — Sênior (Python Avançado, Performance e Arquitetura)
- `NP-401` (`Feature`): `retry_com_backoff` — decorator parametrizado (`functools.wraps`), filtro de exceções e função `sleep_fn` injetada (testável sem espera real).
- `NP-402` (`Feature`): `leitor_lotes_stream` — generators (`yield`) e processamento *lazy* de fluxos grandes em lotes sem materializar tudo em memória.
- `NP-403` (`Performance`): `detectar_fraude_duplicada` — solução inicial $O(n^2)$ estoura orçamento/tempo em entrada grande (ex.: 50.000 eventos); otimizar para $O(n)$ com `dict`/`set`/`deque`.
- `NP-404` (`Incidente P0`): `RateLimiterLRU` — `OrderedDict` / cache LRU com limite de capacidade e janela de taxa em $O(1)$ por operação sob pico de tráfego.

### 6.6 Arquitetura Extensível Multi-Trilhas e Motor Python

- **Modelo de Trilhas (`TrackDefinition`):**
  - Cada trilha possui: `id` (`"python"`, futuramente `"security"`, `"system-design"`, etc.), `title`, `squadName`, `status` (`"active"` | `"coming-soon"`), `channels` (ex.: `#dev-python` / `#appsec` / `#arquitetura`), `personas` e `sprints`.
  - Cada ticket carrega `trackId` e `challengeKind` (na Fase 1 apenas `"code-python"` está ativo e implementado; o registro de *challenge runners/views* mapeia `challengeKind` para o executor e o painel correspondentes, permitindo adicionar tipos futuros sem mexer no fluxo de Kanban, PR ou Carreira).
- **Persistência Versionada:**
  - `localStorage` e exportação/importação JSON usam `schemaVersion: 1`, `activeTrackId` e um mapa `tracks: Record<TrackId, TrackProgressState>`. Assim, quando novas trilhas forem adicionadas no futuro, o progresso salvo da Trilha Python permanece intacto.
- **Worker Isolado (`Pyodide`):**
  - Recebe mensagens estruturadas: `{ requestId, code, tests, mode, timeoutMs, reviewRules }`.
  - Redireciona `sys.stdout` e `sys.stderr` para `io.StringIO` em cada execução.
  - Compila e executa o código do jogador em um namespace limpo (`dict` novo com `__builtins__` padrão).
  - Roda os testes via runner Python embutido, retornando por teste: `{ id, label, passed, hidden, expected, actual, message, durationMs }`, além de `traceback` encurtado para linhas do código do jogador.
  - Em caso de timeout (`timeoutMs`), a thread principal chama `worker.terminate()`, instancia um novo Worker limpo (evitando travar a UI) e informa o timeout de forma amigável.
- **Analisador AST em Python:**
  - Verifica erros de sintaxe, presença das funções/classes exigidas e assinatura mínima.
  - Regras obrigatórias (`blocking`) para tickets de `Refatoração` (ex.: número mínimo de funções auxiliares, profundidade máxima de `if/for/while`, linhas máximas por função) ou tickets avançados (ex.: verificar presença de `yield` em `NP-402`, preservação de `__name__`/`__doc__` em `NP-401`, não hardcodar respostas).
  - Regras de sugestão (`suggestion`) para `Código Limpo` (docstrings, type hints, evitar `except:` nu, evitar sombreamento de builtins como `list`/`dict`/`sum`, etc.).
- **Separação das Soluções de Referência:**
  - Os dados embarcados no cliente (`src/data/tracks/python/`) contêm metadados, mensagens de squad, `starterCode`, `publicTests`, `hiddenTests`, `reviewRules`, `hints` (3 níveis), `xp`, `cleanCodeBonusXp`, `unlockAfter` e `stackTrace`.
  - As `referenceSolution` ficam em fixtures separadas (`verification/solutions/python/`), **nunca** importadas pelo bundle enviado ao navegador.
- **Verificação Obrigatória das Tarefas:**
  - Um script de validação automatizado (rodando em Python 3.12 local durante o build/testes) deve executar o mesmo runner/analisador contra **todas as 18 `referenceSolution`** e confirmar:
    - 100% passam testes públicos, testes ocultos de QA e regras bloqueantes (e atingem `Código Limpo`);
    - `starterCode` dos tickets `Bugfix`, `Refatoração`, `Performance` e `Incidente P0` se comporta como anunciado (ex.: falha nos testes ou na regra de refatoração/performance antes da correção).

---

## 7. O Que Fica a Cargo do Construtor

- Escolha exata da stack frontend/build estático (ex.: Vite + React + TypeScript + Tailwind, mantendo organização modular e testes) e do componente de editor de código (ex.: CodeMirror 6 com suporte a Python, tema escuro e atalhos).
- Versão estável pinada do Pyodide via CDN e estratégia de carregamento/retry.
- Detalhes visuais (paleta escura, tipografia monoespaçada e de interface, ícones, micro-animações do pipeline CI/CD e layout responsivo em telas menores).
- Redação completa dos diálogos em `pt-BR`, casos de teste exatos, limiares numéricos de AST (sem falsos negativos contra soluções Python legítimas) e tamanhos de entrada calibrados para `NP-403` e `NP-404` no Pyodide (para falhar $O(n^2)$ e passar $O(n)$ com folga segura no navegador).
- Estrutura interna de pastas e suíte de testes unitários para o estado do jogo (Kanban, trava rígida de sprint, `schemaVersion` e backup JSON) e para o runner Python dos 18 tickets.
