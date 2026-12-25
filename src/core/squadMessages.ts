import type {
  PersonaId,
  TrackDefinition,
  TrackProgressState,
} from '../types/domain';
import { getActiveIncident } from './progressSelectors';

export interface ChatMessage {
  id: string;
  channelId: string;
  personaId: PersonaId;
  timestampLabel: string;
  kind:
    | 'onboarding'
    | 'planning'
    | 'daily'
    | 'brief'
    | 'hint'
    | 'incident'
    | 'review'
    | 'deploy'
    | 'promotion';
  text: string;
  ticketId?: string;
  codeBlock?: string;
}

export function buildChannelMessages(
  track: TrackDefinition,
  progress: TrackProgressState,
): ChatMessage[] {
  const messages: ChatMessage[] = [
    {
      id: 'onboarding-helena',
      channelId: 'geral',
      personaId: 'helena',
      timestampLabel: 'Dia 1 • 09:00',
      kind: 'onboarding',
      text: 'Boas-vindas à NovaPag! Você vai atuar na Squad Pagamentos & Core em Python. Puxe um ticket no Quadro, rode os testes locais, abra PR para revisão e mantenha produção saudável.',
    },
  ];

  // Planning messages for unlocked sprints.
  for (const sprint of track.sprints) {
    if (sprint.number > progress.currentSprint) continue;
    messages.push({
      id: `planning-s${sprint.number}`,
      channelId: 'geral',
      personaId: 'rafael',
      timestampLabel: `Sprint ${sprint.number} • Planning`,
      kind: 'planning',
      text: `${sprint.title} (${sprint.tier}): ${sprint.planningMessage}`,
    });

    if (progress.sprintReviewsSeen.includes(sprint.number)) {
      messages.push({
        id: `review-s${sprint.number}`,
        channelId: 'geral',
        personaId: 'rafael',
        timestampLabel: `Sprint ${sprint.number} • Review`,
        kind: 'review',
        text: sprint.reviewMessage,
      });
      messages.push({
        id: `promo-s${sprint.number}`,
        channelId: 'geral',
        personaId: 'helena',
        timestampLabel: `Sprint ${sprint.number} • Promoção`,
        kind: 'promotion',
        text: sprint.promotionMessage,
      });
    }
  }

  // Ticket briefs, hints, reviews, deploys, and incidents.
  for (const ticket of track.tickets) {
    const tp = progress.ticketProgress[ticket.id];
    if (!tp) continue;

    if (ticket.type === 'incident' && progress.incidentAlertedSprints.includes(ticket.sprintNumber)) {
      messages.push({
        id: `incident-${ticket.id}`,
        channelId: 'incidentes',
        personaId: 'diego',
        timestampLabel: `P0 • Sprint ${ticket.sprintNumber}`,
        kind: 'incident',
        ticketId: ticket.id,
        text: ticket.incidentAlert ?? `Alerta P0 aberto para ${ticket.id}: ${ticket.title}.`,
        codeBlock: ticket.stackTrace,
      });
    }

    if (tp.status === 'in_progress' || tp.status === 'in_review' || tp.status === 'production') {
      messages.push({
        id: `brief-${ticket.id}`,
        channelId: 'dev-python',
        personaId: 'helena',
        timestampLabel: `${ticket.id} • Briefing`,
        kind: 'brief',
        ticketId: ticket.id,
        text: ticket.techBrief,
        codeBlock: ticket.signature,
      });
    }

    for (let i = 0; i < tp.hintsUsed; i += 1) {
      messages.push({
        id: `hint-${ticket.id}-${i + 1}`,
        channelId: 'dev-python',
        personaId: 'helena',
        timestampLabel: `${ticket.id} • Dica ${i + 1}/3`,
        kind: 'hint',
        ticketId: ticket.id,
        text: ticket.hints[i],
      });
    }

    if (tp.status === 'production') {
      messages.push({
        id: `deploy-${ticket.id}`,
        channelId: ticket.type === 'incident' ? 'incidentes' : 'geral',
        personaId: 'diego',
        timestampLabel: `${ticket.id} • Em produção`,
        kind: 'deploy',
        ticketId: ticket.id,
        text: tp.cleanCodeEarned
          ? `${ticket.id} (${ticket.title}) publicado em produção com ⭐ Código Limpo!`
          : `${ticket.id} (${ticket.title}) publicado em produção. Você ainda pode refatorar para conquistar ⭐ Código Limpo.`,
      });
    }
  }

  const activeIncident = getActiveIncident(track, progress);
  if (activeIncident) {
    messages.push({
      id: `daily-incident-${activeIncident.id}`,
      channelId: 'geral',
      personaId: 'diego',
      timestampLabel: 'Agora • Prioridade P0',
      kind: 'daily',
      ticketId: activeIncident.id,
      text: `Atenção time: incidente ativo em #incidentes (${activeIncident.id}). Priorize o hotfix para liberar o fechamento da sprint.`,
    });
  }

  return messages;
}
