import type { PersonaDefinition, TrackDefinition } from '../../../types/domain';
import { SPRINT_1_DEFINITION, SPRINT_1_TICKETS } from './sprint1';
import { SPRINT_2_DEFINITION, SPRINT_2_TICKETS } from './sprint2';
import { SPRINT_3_DEFINITION, SPRINT_3_TICKETS } from './sprint3';
import { SPRINT_4_DEFINITION, SPRINT_4_TICKETS } from './sprint4';

export const PYTHON_PERSONAS: PersonaDefinition[] = [
  {
    id: 'helena',
    name: 'Helena',
    role: 'Tech Lead',
    initials: 'HL',
    accent: '#6366f1',
  },
  {
    id: 'rafael',
    name: 'Rafael',
    role: 'PM / PO',
    initials: 'RF',
    accent: '#10b981',
  },
  {
    id: 'camila',
    name: 'Camila',
    role: 'QA',
    initials: 'CM',
    accent: '#f59e0b',
  },
  {
    id: 'diego',
    name: 'Diego',
    role: 'DevOps / SRE',
    initials: 'DG',
    accent: '#f43f5e',
  },
];

export const pythonTrack: TrackDefinition = {
  id: 'python',
  title: 'Engenharia Python',
  squadName: 'Squad Pagamentos & Core',
  status: 'active',
  channels: [
    {
      id: 'geral',
      label: '#geral',
      topic: 'Sprint planning, dailies, deploys e promoções da squad',
    },
    {
      id: 'dev-python',
      label: '#dev-python',
      topic: 'Briefings técnicos da Helena e dicas progressivas',
    },
    {
      id: 'incidentes',
      label: '#incidentes',
      topic: 'Alertas P0 de produção e hotfixes urgentes',
    },
  ],
  personas: PYTHON_PERSONAS,
  sprints: [
    SPRINT_1_DEFINITION,
    SPRINT_2_DEFINITION,
    SPRINT_3_DEFINITION,
    SPRINT_4_DEFINITION,
  ],
  tickets: [
    ...SPRINT_1_TICKETS,
    ...SPRINT_2_TICKETS,
    ...SPRINT_3_TICKETS,
    ...SPRINT_4_TICKETS,
  ],
};
