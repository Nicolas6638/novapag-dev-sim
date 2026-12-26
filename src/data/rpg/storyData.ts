import type { PersonaId } from '../../types/domain';
import type {
  ChapterConfig,
  DialogueLine,
  MissionStoryConfig,
  StationId,
} from '../../types/rpg';

export const CHAPTER_CONFIGS: Record<1 | 2 | 3 | 4, ChapterConfig> = {
  1: {
    number: 1,
    codeName: 'CAPÍTULO 1',
    title: 'O Primeiro Dia',
    subtitle: 'Estagiário • Checkout & Onboarding',
    themeMode: 'day',
    openingLines: [
      {
        speaker: 'narrator',
        mood: 'neutral',
        text: '09:00 — Sede da NovaPag, São Paulo. Faltam poucos dias para a maior Black Friday da história da empresa.',
      },
      {
        speaker: 'helena',
        mood: 'happy',
        text: 'E aí! Que bom que você chegou. Aqui cada linha de código mexe com dinheiro de verdade — mas relaxa, eu vou te guiar em cada revisão.',
      },
      {
        speaker: 'rafael',
        mood: 'neutral',
        text: 'Nosso foco hoje é estabilizar o Checkout. Quando quiser começar, fale com quem estiver com o ícone (!) sobre a cabeça — ou clique em "Ir ⚡" no topo.',
      },
    ],
  },
  2: {
    number: 2,
    codeName: 'CAPÍTULO 2',
    title: 'A Corrida da Conciliação',
    subtitle: 'Júnior • Ala de QA & Financeiro Aberta',
    themeMode: 'day',
    openingLines: [
      {
        speaker: 'narrator',
        mood: 'happy',
        text: 'Segunda semana na NovaPag! Seu crachá agora diz Dev Júnior, e a Ala de QA & Financeiro acabou de acender as luzes.',
      },
      {
        speaker: 'camila',
        mood: 'happy',
        text: 'Bem-vindo à minha ala! Meu trabalho é tentar quebrar o seu código antes dos clientes conseguirem. Nada pessoal!',
      },
      {
        speaker: 'rafael',
        mood: 'neutral',
        text: 'Os bancos parceiros aumentaram o volume de transações. Prepare-se para payloads sujos, logs corrompidos e bugs traiçoeiros.',
      },
    ],
  },
  3: {
    number: 3,
    codeName: 'CAPÍTULO 3',
    title: 'O Coração Antifraude',
    subtitle: 'Pleno • Laboratório de Engenharia Aberto',
    themeMode: 'dusk',
    openingLines: [
      {
        speaker: 'narrator',
        mood: 'thinking',
        text: '17:45 — Fim de tarde na NovaPag. As luzes âmbar iluminam o novo Laboratório de Engenharia do nível Pleno.',
      },
      {
        speaker: 'helena',
        mood: 'thinking',
        text: 'Agora você tem autonomia total. Menos receita pronta, código legado para refatorar e estruturas de dados que sustentam o núcleo do negócio.',
      },
      {
        speaker: 'diego',
        mood: 'neutral',
        text: 'E se o pipeline de deploy ficar vermelho, já sabe: corre pra Sala de Servidores.',
      },
    ],
  },
  4: {
    number: 4,
    codeName: 'CAPÍTULO 4',
    title: 'Noite da Black Friday',
    subtitle: 'Sênior • Sala de Guerra Aberta',
    themeMode: 'night',
    openingLines: [
      {
        speaker: 'narrator',
        mood: 'alert',
        text: '23:52 — Noite de Black Friday. Os telões da Sala de Guerra brilham no escuro enquanto as requisições por segundo disparam.',
      },
      {
        speaker: 'diego',
        mood: 'alert',
        text: 'O tráfego vai triplicar à meia-noite! Algoritmos O(n²) não vão sobreviver ao pico — precisamos de engenharia Sênior agora.',
      },
      {
        speaker: 'helena',
        mood: 'happy',
        text: 'Você saiu do onboarding e chegou até aqui. Bora segurar essa virada juntos!',
      },
    ],
  },
};

export const MISSION_STORIES: Record<string, MissionStoryConfig> = {
  'NP-101': {
    ticketId: 'NP-101',
    giver: 'helena',
    station: 'player_pc',
    objectiveBeforeAccept: 'Fale com Helena (!)',
    objectiveAfterAccept: 'Sente no seu PC (NP-101)',
    acceptedReminder: 'Seu PC fica logo abaixo. Quando terminar, roda os testes locais e abre o PR pra eu revisar!',
    introLines: [
      {
        speaker: 'helena',
        mood: 'neutral',
        text: 'Primeira missão oficial: o comercial soltou os cupons da Black Friday (`BEMVINDO10`, `VIP20`, `SUPER40`), mas o checkout ainda não calcula o desconto final.',
      },
      {
        speaker: 'helena',
        mood: 'thinking',
        text: 'Regra de ouro: compras >= R$ 500 ganham +5%, nunca passamos de 40% de teto, e valor zerado/negativo volta 0.0. Como quer encarar sua primeira entrega?',
        choiceKey: 'ch1_first_pr',
        choices: [
          {
            id: 'clean_careful',
            label: 'Vou cobrir os casos de borda e já caprichar nas docstrings!',
            trustDelta: 5,
            responseSpeaker: 'helena',
            responseMood: 'happy',
            responseText: 'Esse é o espírito! Código limpo logo na primeira sprint já ganha estrela no Code Review.',
          },
          {
            id: 'fast_mvp',
            label: 'Vou fazer funcionar rápido e depois ajusto o resto se der tempo.',
            trustDelta: -2,
            responseSpeaker: 'helena',
            responseMood: 'thinking',
            responseText: 'Funcionar é o passo 1, mas lembra: em pagamentos, um edge case esquecido custa caro. Fica de olho no QA da Camila!',
          },
        ],
      },
      {
        speaker: 'helena',
        mood: 'happy',
        text: 'Senta no seu PC ali do lado e manda bala no `calcular_desconto`.',
      },
    ],
    outroLines: [
      {
        speaker: 'rafael',
        mood: 'happy',
        text: 'Descontos rodando liso no checkout! O time comercial acabou de comemorar no #geral.',
      },
      {
        speaker: 'helena',
        mood: 'happy',
        text: 'Mandou bem na estreia! Bora pro próximo ticket antes que o volume suba.',
      },
    ],
  },
  'NP-102': {
    ticketId: 'NP-102',
    giver: 'rafael',
    station: 'player_pc',
    objectiveBeforeAccept: 'Fale com Rafael (!)',
    objectiveAfterAccept: 'Sente no seu PC (NP-102)',
    acceptedReminder: 'Limpe pontos, barras e espaços — e não deixa passar CPF de dígitos repetidos!',
    introLines: [
      {
        speaker: 'rafael',
        mood: 'neutral',
        text: 'Clientes estão digitando CPF com espaço, sem traço, CNPJ colado do Excel... o antifraude pediu tudo formatado certinho antes de aprovar.',
      },
      {
        speaker: 'rafael',
        mood: 'thinking',
        text: 'Implementa `formatar_documento`: 11 dígitos vira CPF, 14 vira CNPJ, e tamanho errado ou tudo repetido dispara `ValueError`. Pode puxar?',
      },
    ],
    outroLines: [
      {
        speaker: 'rafael',
        mood: 'happy',
        text: 'As recusas bobas por máscara errada caíram quase a zero! O suporte agradeceu muito.',
      },
    ],
  },
  'NP-103': {
    ticketId: 'NP-103',
    giver: 'camila',
    station: 'player_pc',
    objectiveBeforeAccept: 'Fale com Camila (!)',
    objectiveAfterAccept: 'Sente no seu PC (NP-103)',
    acceptedReminder: 'Cuidado com lista vazia e não altere a lista original recebida!',
    introLines: [
      {
        speaker: 'camila',
        mood: 'alert',
        text: 'Achei um bug bobo mas chato no painel da diretoria: quando uma loja não vende nada no dia, o resumo diário explode tentando calcular média e maior valor!',
      },
      {
        speaker: 'camila',
        mood: 'neutral',
        text: 'Assume o `resumo_vendas`? Preciso de total, média, maior, menor e tratamento seguro pra lista vazia.',
      },
    ],
    outroLines: [
      {
        speaker: 'camila',
        mood: 'happy',
        text: 'Testei dia zerado, venda única e dízima — passou em tudo! Ótima atenção aos detalhes.',
      },
    ],
  },
  'NP-104': {
    ticketId: 'NP-104',
    giver: 'helena',
    station: 'player_pc',
    objectiveBeforeAccept: 'Fale com Helena (!)',
    objectiveAfterAccept: 'Sente no seu PC (NP-104)',
    acceptedReminder: 'Dica rápida: dá uma olhada se o código antigo está usando `=` em vez de somar.',
    introLines: [
      {
        speaker: 'helena',
        mood: 'alert',
        text: 'Primeiro bugfix legado! O relatório por categoria só está mostrando a *última* venda de cada categoria — e explode com `KeyError` quando falta o campo `valor`.',
      },
      {
        speaker: 'helena',
        mood: 'neutral',
        text: 'Abre o `agrupar_por_categoria` no seu PC, encontra o bug no código existente e blinda os campos ausentes.',
      },
    ],
    outroLines: [
      {
        speaker: 'rafael',
        mood: 'happy',
        text: 'O financeiro olhou os números novos e respirou aliviado! Nenhuma venda está sumindo mais.',
      },
    ],
  },
  'NP-105': {
    ticketId: 'NP-105',
    giver: 'diego',
    station: 'server_terminal',
    objectiveBeforeAccept: 'ALERTA P0! Fale com Diego (!!)',
    objectiveAfterAccept: 'Corra ao Terminal de Servidores (NP-105)',
    acceptedReminder: 'Use o Terminal da Sala de Servidores no canto superior esquerdo para aplicar o hotfix!',
    introLines: [
      {
        speaker: 'diego',
        mood: 'alert',
        text: 'ALERTA P0! A luz vermelha não é enfeite: o serviço de parcelamento está perdendo centavos em 3x e caindo com `ZeroDivisionError` quando alguém manda `parcelas=0`!',
      },
      {
        speaker: 'diego',
        mood: 'thinking',
        text: 'O pessoal do atendimento já está recebendo print de cobrança de R$ 99,99 num pedido de R$ 100,00. Qual é a sua prioridade agora?',
        choiceKey: 'ch1_p0_response',
        choices: [
          {
            id: 'int_cents',
            label: 'Trabalhar em centavos inteiros e validar entrada antes de dividir.',
            trustDelta: 5,
            responseSpeaker: 'diego',
            responseMood: 'happy',
            responseText: 'Perfeito! Float em dinheiro é armadilha clássica. O terminal de servidores está liberado pra você.',
          },
          {
            id: 'just_try_except',
            label: 'Só colocar um try/except pra parar o erro 500 primeiro.',
            trustDelta: -3,
            responseSpeaker: 'diego',
            responseMood: 'alert',
            responseText: 'Esconder a exceção não devolve os centavos perdidos! Corrige a causa raiz com `divmod` em centavos.',
          },
        ],
      },
      {
        speaker: 'diego',
        mood: 'alert',
        text: 'Vai direto no Terminal da Sala de Servidores e publica esse hotfix!',
      },
    ],
    outroLines: [
      {
        speaker: 'diego',
        mood: 'happy',
        text: 'Alarme desligado! Erros 500 zerados e a soma das parcelas bate até o último centavo.',
      },
      {
        speaker: 'helena',
        mood: 'happy',
        text: 'Você segurou seu primeiro P0 em produção como gente grande! Vamos fechar a Sprint 1!',
      },
    ],
  },
  'NP-201': {
    ticketId: 'NP-201',
    giver: 'rafael',
    station: 'player_pc',
    objectiveBeforeAccept: 'Fale com Rafael (!)',
    objectiveAfterAccept: 'Sente no seu PC (NP-201)',
    acceptedReminder: 'Valide id, valor numérico (sem aceitar bool!) e moeda em BRL/USD/EUR.',
    introLines: [
      {
        speaker: 'rafael',
        mood: 'neutral',
        text: 'Agora que você virou Dev Júnior, os parceiros externos começaram a mandar lotes grandes direto pra nossa API — e vem muita coisa suja no meio.',
      },
      {
        speaker: 'rafael',
        mood: 'thinking',
        text: 'Precisamos da `validar_transacoes` separando `validas` e `rejeitadas` com motivo claro, sem mutar os payloads originais.',
      },
    ],
    outroLines: [
      {
        speaker: 'camila',
        mood: 'happy',
        text: 'Joguei até `valor: True` no teste oculto e você barrou direitinho. A API agradece!',
      },
    ],
  },
  'NP-202': {
    ticketId: 'NP-202',
    giver: 'camila',
    station: 'player_pc',
    objectiveBeforeAccept: 'Fale com Camila (!)',
    objectiveAfterAccept: 'Sente no seu PC (NP-202)',
    acceptedReminder: 'Lembre da regra de ouro do Python: nunca use lista ou dict como argumento padrão.',
    introLines: [
      {
        speaker: 'camila',
        mood: 'alert',
        text: 'Tenho um bug fantasma bizarro pra você: o cupom do Cliente A está aparecendo no histórico do Cliente B, e os preços do carrinho mudam mesmo após cancelamento!',
      },
      {
        speaker: 'camila',
        mood: 'thinking',
        text: 'Como você costuma investigar um bug assim?',
        choiceKey: 'ch2_mutable_bug',
        choices: [
          {
            id: 'check_mutation',
            label: 'Checo referências compartilhadas, default args e mutação in-place.',
            trustDelta: 5,
            responseSpeaker: 'camila',
            responseMood: 'happy',
            responseText: 'Na mosca! Olha a assinatura de `aplicar_cupom` e o loop que altera `item["preco"]`.',
          },
          {
            id: 'blame_cache',
            label: 'Chuto que é cache do navegador e peço pro cliente atualizar a página.',
            trustDelta: -3,
            responseSpeaker: 'camila',
            responseMood: 'thinking',
            responseText: 'Haha, dessa vez o culpado está bem no backend em Python mesmo: `historico=[]`!',
          },
        ],
      },
    ],
    outroLines: [
      {
        speaker: 'helena',
        mood: 'happy',
        text: 'Clássico do Python eliminado! Esse bug derruba até gente experiente quando passa batido no review.',
      },
    ],
  },
  'NP-203': {
    ticketId: 'NP-203',
    giver: 'diego',
    station: 'player_pc',
    objectiveBeforeAccept: 'Fale com Diego (!)',
    objectiveAfterAccept: 'Sente no seu PC (NP-203)',
    acceptedReminder: 'Capture apenas `ValueError` no parsing e contabilize as linhas ignoradas.',
    introLines: [
      {
        speaker: 'diego',
        mood: 'neutral',
        text: 'O gateway manda logs pipe-delimited todo fim de hora. Basta uma linha truncada pra derrubar nosso job de fechamento.',
      },
      {
        speaker: 'diego',
        mood: 'neutral',
        text: 'Implementa `parsear_log_pagamento` validando data ISO, valor positivo e status — contando as linhas ruins em `ignoradas`.',
      },
    ],
    outroLines: [
      {
        speaker: 'diego',
        mood: 'happy',
        text: 'Job rodando firme na madrugada sem me acordar! Obrigado mesmo.',
      },
    ],
  },
  'NP-204': {
    ticketId: 'NP-204',
    giver: 'rafael',
    station: 'player_pc',
    objectiveBeforeAccept: 'Fale com Rafael (!)',
    objectiveAfterAccept: 'Sente no seu PC (NP-204)',
    acceptedReminder: 'Operações de `set` deixam a conciliação simples, rápida e legível.',
    introLines: [
      {
        speaker: 'rafael',
        mood: 'thinking',
        text: 'A auditoria bateu na porta: precisamos comparar o ledger interno com o extrato do banco parceiro e apontar faltantes, duplicatas e divergências.',
      },
      {
        speaker: 'rafael',
        mood: 'neutral',
        text: 'Entrega o `conciliar_extratos` com todas as 4 listas ordenadas.',
      },
    ],
    outroLines: [
      {
        speaker: 'rafael',
        mood: 'happy',
        text: 'Auditoria aprovada sem ressalvas! Nosso financeiro está virando fã da sua squad.',
      },
    ],
  },
  'NP-205': {
    ticketId: 'NP-205',
    giver: 'diego',
    station: 'server_terminal',
    objectiveBeforeAccept: 'ALERTA P0! Fale com Diego (!!)',
    objectiveAfterAccept: 'Corra ao Terminal de Servidores (NP-205)',
    acceptedReminder: 'Lembre: taxa progressiva é cobrada por FATIA, e atenção às fronteiras <= 1000 e <= 5000.',
    introLines: [
      {
        speaker: 'diego',
        mood: 'alert',
        text: 'ALERTA P0 de faturamento! Lojistas que bateram exatamente R$ 1.000,00 ou R$ 5.000,00 receberam fatura completamente errada!',
      },
      {
        speaker: 'diego',
        mood: 'alert',
        text: 'Erro de fronteira *off-by-one* e cálculo de faixa quebrado. O que dizemos pro time de suporte enquanto você corrige?',
        choiceKey: 'ch2_p0_comms',
        choices: [
          {
            id: 'transparent_status',
            label: 'Comunicar com transparência que já identificamos o erro de fronteira e vamos recalcular.',
            trustDelta: 5,
            responseSpeaker: 'rafael',
            responseMood: 'happy',
            responseText: 'Excelente comunicação! Isso segura a confiança dos lojistas enquanto você sobe o fix.',
          },
          {
            id: 'silent_fix',
            label: 'Não falar nada e torcer pra ninguém reparar antes do deploy.',
            trustDelta: -3,
            responseSpeaker: 'rafael',
            responseMood: 'thinking',
            responseText: 'Em fintech, silêncio vira crise de confiança. Sempre avise produto e suporte com clareza.',
          },
        ],
      },
    ],
    outroLines: [
      {
        speaker: 'diego',
        mood: 'happy',
        text: 'Faturas recalculadas e nenhum lojista cobrado fora do contrato!',
      },
      {
        speaker: 'helena',
        mood: 'happy',
        text: 'Sprint 2 inteira em produção! Hora de subir de nível mais uma vez.',
      },
    ],
  },
  'NP-301': {
    ticketId: 'NP-301',
    giver: 'rafael',
    station: 'player_pc',
    objectiveBeforeAccept: 'Fale com Rafael (!)',
    objectiveAfterAccept: 'Sente no seu PC (NP-301)',
    acceptedReminder: 'Proteja o saldo em centavos inteiros e devolva cópias em `historico()`.',
    introLines: [
      {
        speaker: 'rafael',
        mood: 'happy',
        text: 'Bem-vindo ao nível Pleno! Nosso grande lançamento do trimestre é a `CarteiraDigital` da NovaPag.',
      },
      {
        speaker: 'rafael',
        mood: 'neutral',
        text: 'Você projeta a classe, a exceção `SaldoInsuficienteError` e garante que ninguém fora da classe consiga alterar saldo ou histórico na marra.',
      },
    ],
    outroLines: [
      {
        speaker: 'camila',
        mood: 'happy',
        text: 'Tentei mutar até dicionário dentro de tupla no histórico e a carteira segurou firme! Impecável.',
      },
    ],
  },
  'NP-302': {
    ticketId: 'NP-302',
    giver: 'helena',
    station: 'player_pc',
    objectiveBeforeAccept: 'Fale com Helena (!)',
    objectiveAfterAccept: 'Sente no seu PC (NP-302)',
    acceptedReminder: 'Quebre em >= 3 funções, aninhamento <= 2 e no máximo 25 linhas por função.',
    introLines: [
      {
        speaker: 'helena',
        mood: 'thinking',
        text: 'O `motor_antifraude` funciona e passa em todos os testes — mas virou um monolito cheio de `if` aninhado que ninguém ousa tocar.',
      },
      {
        speaker: 'helena',
        mood: 'thinking',
        text: 'Refatorar código que já funciona assusta no começo. Qual a sua estratégia?',
        choiceKey: 'ch3_refactor_mindset',
        choices: [
          {
            id: 'small_helpers',
            label: 'Usar guard clauses e quebrar cada regra em funções pequenas mantendo os testes verdes.',
            trustDelta: 5,
            responseSpeaker: 'helena',
            responseMood: 'happy',
            responseText: 'Pensamento de Pleno de verdade! Clareza e segurança sem mudar o contrato.',
          },
          {
            id: 'just_shorten',
            label: 'Compactar tudo em one-liners pra diminuir linhas.',
            trustDelta: -2,
            responseSpeaker: 'helena',
            responseMood: 'thinking',
            responseText: 'Um código espremido não é código limpo. Extraia funções legíveis com nomes que contam a história.',
          },
        ],
      },
    ],
    outroLines: [
      {
        speaker: 'helena',
        mood: 'happy',
        text: 'Dá gosto ler esse motor antifraude agora! Passou nas métricas AST e em toda a regressão.',
      },
    ],
  },
  'NP-303': {
    ticketId: 'NP-303',
    giver: 'camila',
    station: 'player_pc',
    objectiveBeforeAccept: 'Fale com Camila (!)',
    objectiveAfterAccept: 'Sente no seu PC (NP-303)',
    acceptedReminder: 'Use `heapq` com tupla `(prioridade, seq, evento)` para desempate FIFO seguro.',
    introLines: [
      {
        speaker: 'camila',
        mood: 'neutral',
        text: 'Quando chega uma rajada de webhooks, alertas de fraude estão ficando atrás de e-mails de marketing na fila.',
      },
      {
        speaker: 'camila',
        mood: 'neutral',
        text: 'Constrói a `FilaPrioridadeEventos` com `heapq` e desempate FIFO sem quebrar quando dois eventos são dicts.',
      },
    ],
    outroLines: [
      {
        speaker: 'camila',
        mood: 'happy',
        text: 'Alertas críticos agora furam a fila legalmente e respeitam a ordem de chegada!',
      },
    ],
  },
  'NP-304': {
    ticketId: 'NP-304',
    giver: 'diego',
    station: 'server_terminal',
    objectiveBeforeAccept: 'ALERTA P0! Fale com Diego (!!)',
    objectiveAfterAccept: 'Corra ao Terminal de Servidores (NP-304)',
    acceptedReminder: 'Algoritmo de Kahn com `heapq` resolve ordem determinística e detecta ciclos.',
    introLines: [
      {
        speaker: 'diego',
        mood: 'alert',
        text: 'ALERTA P0! O deploy dos microsserviços travou! Subiram serviço antes da dependência e uma dependência circular derrubou o pipeline.',
      },
      {
        speaker: 'diego',
        mood: 'thinking',
        text: 'Vamos ter que congelar o deploy até o fix entrar. Como alinhamos?',
        choiceKey: 'ch3_deploy_freeze',
        choices: [
          {
            id: 'kahn_freeze',
            label: 'Validar o grafo com ordenação topológica determinística e barrar ciclos explicitamente.',
            trustDelta: 5,
            responseSpeaker: 'diego',
            responseMood: 'happy',
            responseText: 'Isso evita que esse incidente volte a acontecer na Black Friday. Corre pro terminal!',
          },
          {
            id: 'manual_order',
            label: 'Deixar a ordem hardcoded pra subir logo.',
            trustDelta: -3,
            responseSpeaker: 'diego',
            responseMood: 'alert',
            responseText: 'Hardcode quebra no próximo microsserviço criado. Precisamos de Kahn de verdade.',
          },
        ],
      },
    ],
    outroLines: [
      {
        speaker: 'diego',
        mood: 'happy',
        text: 'Todos os microsserviços subiram em ordem cirúrgica! Ciclo agora é pego em milissegundos.',
      },
      {
        speaker: 'helena',
        mood: 'happy',
        text: 'Incrível! Você está pronto para liderar a Noite da Black Friday como Dev Sênior.',
      },
    ],
  },
  'NP-401': {
    ticketId: 'NP-401',
    giver: 'helena',
    station: 'player_pc',
    objectiveBeforeAccept: 'Fale com Helena (!)',
    objectiveAfterAccept: 'Sente no seu PC (NP-401)',
    acceptedReminder: 'Não esqueça `@wraps(func)` e de injetar `sleep_fn` sem dormir na última falha.',
    introLines: [
      {
        speaker: 'helena',
        mood: 'neutral',
        text: 'A rede externa já começou a oscilar antes da meia-noite. Precisamos de um decorator `retry_com_backoff` testável e elegante.',
      },
      {
        speaker: 'helena',
        mood: 'neutral',
        text: 'Preserva `__name__` e `__doc__`, filtra exceções e só chama `sleep_fn` entre tentativas.',
      },
    ],
    outroLines: [
      {
        speaker: 'helena',
        mood: 'happy',
        text: 'Resiliência aplicada nos clientes bancários com zero código repetido. Trabalho limpo!',
      },
    ],
  },
  'NP-402': {
    ticketId: 'NP-402',
    giver: 'diego',
    station: 'player_pc',
    objectiveBeforeAccept: 'Fale com Diego (!)',
    objectiveAfterAccept: 'Sente no seu PC (NP-402)',
    acceptedReminder: 'Use `yield` e nunca converta o iterável inteiro em `list`.',
    introLines: [
      {
        speaker: 'diego',
        mood: 'alert',
        text: 'O job de conciliação noturna tentou carregar milhões de linhas numa lista só e levou `OOMKilled`!',
      },
      {
        speaker: 'diego',
        mood: 'neutral',
        text: 'Constrói o generator `leitor_lotes_stream` com `yield` para manter o consumo de memória constante no tamanho do lote.',
      },
    ],
    outroLines: [
      {
        speaker: 'diego',
        mood: 'happy',
        text: 'Memória plana que nem uma régua mesmo em stream infinito! Pod salvo.',
      },
    ],
  },
  'NP-403': {
    ticketId: 'NP-403',
    giver: 'camila',
    station: 'player_pc',
    objectiveBeforeAccept: 'Fale com Camila (!)',
    objectiveAfterAccept: 'Sente no seu PC (NP-403)',
    acceptedReminder: 'Agrupe por `chave`, ordene por `ts` e compare vizinhos adjacentes!',
    introLines: [
      {
        speaker: 'camila',
        mood: 'alert',
        text: 'Faltam minutos pro pico! O detector de fraude duplicada está comparando todos contra todos em O(n²) — a CPU bateu 100% no teste de carga.',
      },
      {
        speaker: 'camila',
        mood: 'thinking',
        text: 'Qual caminho você segue para derrubar esse tempo de execução?',
        choiceKey: 'ch4_perf_approach',
        choices: [
          {
            id: 'group_sort',
            label: 'Agrupar por chave com dict e ordenar por timestamp para comparar só vizinhos.',
            trustDelta: 5,
            responseSpeaker: 'camila',
            responseMood: 'happy',
            responseText: 'Isso derruba de segundos para poucos milissegundos! O QA vai amar o benchmark.',
          },
          {
            id: 'bigger_server',
            label: 'Pedir uma máquina 10x maior e deixar o loop duplo quieto.',
            trustDelta: -3,
            responseSpeaker: 'diego',
            responseMood: 'alert',
            responseText: 'Dinheiro de cloud não vence O(n²)! Otimiza o algoritmo antes da meia-noite.',
          },
        ],
      },
    ],
    outroLines: [
      {
        speaker: 'diego',
        mood: 'happy',
        text: 'A CPU do cluster despencou de 100% para 8%! Que diferença brutal.',
      },
    ],
  },
  'NP-404': {
    ticketId: 'NP-404',
    giver: 'diego',
    station: 'server_terminal',
    objectiveBeforeAccept: 'CRISE FINAL P0! Fale com Diego (!!)',
    objectiveAfterAccept: 'Corra ao Terminal de Servidores (NP-404)',
    acceptedReminder: 'Combine `OrderedDict` (eviction LRU) com `deque` (janela deslizante em O(1)).',
    introLines: [
      {
        speaker: 'diego',
        mood: 'alert',
        text: 'MEIA-NOITE EM PONTO! É a prova de fogo: o `RateLimiterLRU` vazou memória (98%!) sem eviction e está bloqueando clientes antigos!',
      },
      {
        speaker: 'helena',
        mood: 'happy',
        text: 'A empresa inteira está olhando o telão da War Room. Como você quer encerrar essa Black Friday?',
        choiceKey: 'ch4_finale',
        choices: [
          {
            id: 'lead_calm',
            label: 'Manter a calma, aplicar OrderedDict + deque em O(1) e validar sob carga.',
            trustDelta: 5,
            responseSpeaker: 'helena',
            responseMood: 'happy',
            responseText: 'Postura de Tech Lead! Vai lá no Terminal da Sala de Servidores e salva a noite.',
          },
          {
            id: 'rush_patch',
            label: 'Apagar o cache inteiro na mão e torcer para aguentar a rajada.',
            trustDelta: -2,
            responseSpeaker: 'diego',
            responseMood: 'alert',
            responseText: 'Zerar tudo abre brecha pra abuso! Faz o LRU direito em O(1) que o tempo dá.',
          },
        ],
      },
    ],
    outroLines: [
      {
        speaker: 'diego',
        mood: 'happy',
        text: 'MEMÓRIA ESTABILIZADA! 0% de erro no pico da Black Friday! O telão está todo verde!',
      },
      {
        speaker: 'rafael',
        mood: 'happy',
        text: 'Recorde histórico de vendas da NovaPag sem um único segundo fora do ar!',
      },
      {
        speaker: 'helena',
        mood: 'happy',
        text: 'Parabéns, Dev Sênior! Você zerou a trilha de Engenharia Python. Em breve as alas de Cibersegurança e System Design abrem suas portas!',
      },
    ],
  },
};

export const AMBIENT_NPC_LINES: Record<PersonaId, Record<1 | 2 | 3 | 4, string>> = {
  helena: {
    1: 'Se travar em qualquer função, lembra: o terminal tem 3 dicas graduadas sem estragar seu aprendizado.',
    2: 'Cada código limpo reforça seu hábito de engenharia real — não só fazer passar.',
    3: 'Bons nomes e funções curtas valem mais do que truques obscuros em Python.',
    4: 'Na noite da Black Friday, simplicidade e complexidade O(n)/O(1) são nossas melhores armas.',
  },
  rafael: {
    1: 'O checkout é o coração da receita da NovaPag. Cada centavo importa!',
    2: 'Clientes nem sempre mandam dados bonitos — valide sempre na entrada.',
    3: 'A carteira digital já está chamando atenção até de investidores.',
    4: 'Os pedidos por segundo estão batendo recorde atrás de recorde!',
  },
  camila: {
    1: 'Pode mandar o PR quando quiser — prometo pegar só os casos de borda que realmente importam.',
    2: 'Já achei três bugs de mutabilidade só hoje. Fica esperto!',
    3: 'Regressão verde primeiro, refatoração elegante logo depois.',
    4: 'Meus testes de carga estão prontos para o pico da meia-noite.',
  },
  diego: {
    1: 'Tudo verde nos servidores... por enquanto. Se a luz ficar vermelha, corre pra cá.',
    2: 'Logs limpos salvam vidas na madrugada.',
    3: 'A Sala de Servidores está sempre de olho na ordem dos deploys.',
    4: 'Telões em alerta máximo! Bora manter 99.99% de uptime.',
  },
};

export const STATION_DIALOGUES: Record<
  Exclude<StationId, 'player_pc' | 'server_terminal'>,
  DialogueLine[]
> = {
  coffee_machine: [
    {
      speaker: 'narrator',
      mood: 'happy',
      text: 'Você toma um gole de café recém-passado da copa da NovaPag. Moral +100% (imaginário), foco total para o próximo PR!',
    },
  ],
  sprint_board: [
    {
      speaker: 'narrator',
      mood: 'neutral',
      text: 'Quadro físico da Sprint. Pressione [Tab] ou clique em "Tablet" no topo para ver todos os tickets, histórico e conquistar estrelas Código Limpo.',
    },
  ],
  door_security: [
    {
      speaker: 'narrator',
      mood: 'thinking',
      text: 'Ala Cibersegurança & AppSec — Fase 2 (Em breve). Em breve esta porta abrirá missões de SQL Injection, hash de senhas, vazamento de segredos e defesa contra brute force.',
    },
  ],
  door_system_design: [
    {
      speaker: 'narrator',
      mood: 'thinking',
      text: 'Ala System Design & Arquitetura — Fase 3 (Em breve). Em breve aqui você projetará caches, filas, idempotência, circuit breakers e sistemas distribuídos em escala.',
    },
  ],
};
