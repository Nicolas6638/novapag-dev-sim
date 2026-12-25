import type { TrackRoadmapItem } from '../../types/domain';

export const TRACK_ROADMAP: TrackRoadmapItem[] = [
  {
    id: 'python',
    title: 'Engenharia Python',
    squadName: 'Squad Pagamentos & Core',
    description:
      'Do básico ao avançado em Python real no navegador: lógica, strings, estruturas de dados, POO, refatoração, decorators, generators, performance e incidentes P0.',
    status: 'active',
    phaseLabel: 'Fase 1 • Ativa',
    plannedTopics: [
      'Fundamentos e bugs clássicos',
      'Parsing, conjuntos e erros',
      'POO, refatoração e heapq/grafos',
      'Decorators, generators, O(n) e LRU',
    ],
  },
  {
    id: 'security',
    title: 'Cibersegurança & AppSec',
    squadName: 'Squad Segurança Ofensiva & Blue Team',
    description:
      'Auditoria e correção de código vulnerável em fluxos de pagamento, autenticação e APIs, com testes de exploração no QA.',
    status: 'coming-soon',
    phaseLabel: 'Fase 2 • Em breve',
    plannedTopics: [
      'SQL Injection e validação de entrada',
      'Hash de senhas e timing attacks',
      'Vazamento de segredos em logs',
      'Brute force, rate limit e JWT',
    ],
  },
  {
    id: 'system-design',
    title: 'System Design & Arquitetura',
    squadName: 'Squad Plataforma & Escala',
    description:
      'Decisões de arquitetura e trade-offs de sistemas distribuídos combinadas com implementação dos mecanismos centrais.',
    status: 'coming-soon',
    phaseLabel: 'Fase 3 • Em breve',
    plannedTopics: [
      'Cache, filas e backpressure',
      'Idempotência em pagamentos',
      'Circuit breaker e retries',
      'Load balancing e sharding',
    ],
  },
  {
    id: 'sql-data',
    title: 'Bancos de Dados & SQL',
    squadName: 'Squad Dados & Ledger',
    description:
      'Modelagem relacional, consultas analíticas, índices e consistência transacional usando SQLite real no navegador.',
    status: 'coming-soon',
    phaseLabel: 'Fase 4 • Em breve',
    plannedTopics: [
      'Joins, CTEs e window functions',
      'Índices e plano de execução',
      'Transações e isolamento',
    ],
  },
  {
    id: 'networking-apis',
    title: 'Redes & APIs',
    squadName: 'Squad Integrações',
    description:
      'Contratos HTTP/REST, códigos de status, paginação, webhooks, timeouts e resiliência entre serviços.',
    status: 'coming-soon',
    phaseLabel: 'Fase 4 • Em breve',
    plannedTopics: [
      'Semântica HTTP e REST',
      'Assinatura de webhooks',
      'Paginação por cursor e retries',
    ],
  },
  {
    id: 'devops-cloud',
    title: 'DevOps & Observabilidade',
    squadName: 'Squad SRE & Infra',
    description:
      'Pipelines CI/CD, leitura de logs estruturados, métricas SLO/SLI, alertas e resposta a incidentes em produção.',
    status: 'coming-soon',
    phaseLabel: 'Fase 4 • Em breve',
    plannedTopics: [
      'Pipelines CI/CD e rollback',
      'Logs estruturados e tracing',
      'Alertas, SLIs e post-mortem',
    ],
  },
];
