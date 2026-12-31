# Capítulo 0 — Academia de Lógica de Programação (Design Spec)

## Intent & Why
O jogador está há bastante tempo sem programar e travou na lógica exigida logo no início do Capítulo 1 (Estagiário), onde a primeira missão (`NP-101`) já combina múltiplos conceitos (variáveis, condicionais, strings, `None`, dicionários, funções) e o fluxo completo de PR com testes ocultos.

Este design adiciona o **Capítulo 0 — Academia de Lógica** (`Trainee`), com uma **Barra de Lógica de Programação (`X/6`)** persistente e 6 fases progressivas que destravam o raciocínio **antes** da entrada nos PRs de Estagiário.

## Approaches Considered
1. **Mix "Entender → Codar" sem PR (Escolhida):** cada fase trabalha 1 conceito isolado em dois degraus — primeiro um desafio interativo de raciocínio (`predict_output` ou `spot_bug`) com feedback por alternativa, depois um mini-exercício de 3–6 linhas em Python validado em tempo real no Pyodide, sem burocracia de PR.
   - *Por quê:* o jogador reforça o raciocínio lógico antes de digitar sintaxe, reduzindo travamentos na transição para os PRs.
2. **Só mini-exercícios em Python:** mais rápido, porém exige escrever sintaxe desde o primeiro clique sem treinar leitura/depuração lógica antes.
3. **Só desafios de raciocínio (sem código):** zero atrito de sintaxe, porém mantém um salto grande até o Estagiário (`NP-101`).

## Approved Design
- **Barra de Lógica de Programação (`Lógica X/6`):** sempre visível e clicável no `GameHud` (e no cabeçalho do Tablet e em `Carreira & Alas`), permitindo acompanhar o progresso e revisar fases a qualquer momento.
- **6 Fases Progressivas (`25 XP` cada, total `150 XP`):**
  1. `L0-1` — Variáveis & Contas (`calcular_total`)
  2. `L0-2` — Comparações & `if/else` (`classificar_frete`)
  3. `L0-3` — Textos & `None` (`normalizar_codigo`)
  4. `L0-4` — Listas & Laço `for` (`contar_maiores`)
  5. `L0-5` — Dicionários & `.get()` (`buscar_taxa`)
  6. `L0-6` — Juntando Tudo · Ponte pro PR (`aplicar_desconto_simples`)
- **Fluxo de cada fase:**
  - Cartão de conceito curto + exemplo.
  - **Etapa 1 — Desafio de Raciocínio:** `predict_output` ou `spot_bug` com 3–4 alternativas e feedback explicativo em cada opção. Acertar desbloqueia a Etapa 2.
  - **Etapa 2 — Mini-Código Python:** editor CodeMirror reutilizado com botão **Verificar Código** (Pyodide local, `reviewRules: []`, `hints: [string, string]`). Sem PR nem testes ocultos.
- **Gating & Compatibilidade:**
  - Em jogos novos, concluir as 6 fases libera automaticamente o **Capítulo 1 (Estagiário)**. Também existe opção discreta **Pular para Estagiário** para quem quiser ir direto aos PRs.
  - Saves legados v1/v2 com progresso existente migram sem perda com `logic.skippedToInternship = true` e `logic.introSeen = true`, mantendo o acesso aos tickets já em andamento e a barra `Lógica 0/6` clicável para aquecimento.
  - `schemaVersion` permanece `2`.

## Non-Goals / Constraints
- Todo texto em Português do Brasil (`pt-BR`), respeitando a estética **Cozy Pixel** (`cp-*`).
- Zero vazamento de soluções de referência em `src/` ou `dist/` (soluções ficam apenas em `verification/solutions/logic/`).
- Não alterar nenhum dos 18 tickets Python existentes (`NP-101`..`NP-404`).
