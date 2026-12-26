# Design Document — NovaPag: Código em Produção (RPG 2D do Escritório)

**Data:** 2026-12-25
**Status:** Aprovado pelo usuário
**Evolução de:** `docs/superpowers/specs/2026-12-25-python-company-game-design.md`

---

## 1. Intenção e Experiência

Evoluir o **NovaPag Dev Sim** para um **RPG 2D top-down em pixel art** (*estilo Pokémon / Stardew Valley*), mantendo 100% do motor Python real embutido (Pyodide em Web Worker), todos os **18 desafios verificados (`NP-101`..`NP-404`)**, avaliação AST determinística, trava rígida entre capítulos e persistência local com backup JSON.

## 2. Tela Inicial e Criação de Personagem

- Título: **NovaPag: Código em Produção**
- Ações: `Continuar Campanha` (quando houver progresso salvo), `Novo Jogo` (nome do dev + escolha entre 4 avatares em pixel art) e `Backup JSON`.

## 3. Mundo 2D Explorável e Evolução por Capítulo

Mapa `24 × 15` tiles (`TILE_SIZE = 32`, `768 × 480`, `image-rendering: pixelated`) com 4 NPCs (Helena, Rafael, Camila, Diego) e estações interativas (PC do jogador, Terminal da Sala de Servidores, Máquina de Café, Quadro da Sprint e portas futuras para Cibersegurança e System Design):

- **Cap. 1 — O Primeiro Dia (`Estagiário`, dia):** Checkout & onboarding.
- **Cap. 2 — A Corrida da Conciliação (`Júnior`, dia):** Ala de QA & Financeiro iluminada + upgrade visual do PC.
- **Cap. 3 — O Coração Antifraude (`Pleno`, entardecer):** Laboratório de Engenharia ativo + monitor ultrawide.
- **Cap. 4 — Noite da Black Friday (`Sênior`, noite):** War Room com telão de métricas ao vivo.
- **Incidentes P0:** iluminação pulsa em vermelho, som discreto de alerta e produção cai visualmente para `42%` (sem cronômetro punitivo).

## 4. Loop de História e Apoio

1. Movimentação via `WASD`/Setas ou clique no chão; interação via `E`/`Espaço`/`Enter` ou clique direto. Botão **`Ir ⚡`** no HUD leva diretamente ao próximo objetivo para quem preferir ir direto à ação.
2. Caixa de diálogo estilo RPG com retratos pixel art (`16×16` SVG), efeito máquina de escrever e **8 escolhas ramificadas** (2 por capítulo) que alimentam **Confiança da Squad (`0–100`)** de forma idempotente, sem bloquear aprendizado.
3. Terminal de Missão (`MissionTerminalModal`) envolve o `TicketWorkspace` com faixa de reação ao vivo da squad (`Rodar Testes`, `Abrir PR`, `Merge & Deploy`, 3 dicas graduadas, **sem** revelar solução nem pular ticket).
4. **Tablet (`Tab` ou botão no HUD):** abre Quadro de Missões (para revisitar tarefas e conquistar `⭐ Código Limpo`), Diário da Squad, Carreira & Alas Futuras e Backup JSON.
5. **Áudio retrô opcional:** Web Audio API sintetizada localmente, com botão Mudo/Som.
6. **Persistência `schemaVersion: 2`:** migra automaticamente saves `schemaVersion: 1` preservando rascunhos, XP, dicas e entregas.

## 5. Restrições Preservadas

- 100% em `pt-BR`.
- Teclado do RPG completamente desabilitado enquanto qualquer modal, diálogo, Tablet ou editor estiver aberto.
- Soluções de referência permanecem fora de `src/` e `dist/`.
- `localStorage` corrompido ou de versão futura nunca é sobrescrito no carregamento inicial.
