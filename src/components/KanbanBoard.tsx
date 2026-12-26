import { useEffect, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Lock,
  Sparkles,
  Star,
  Zap,
} from 'lucide-react';
import type {
  ColumnStatus,
  TicketType,
  TrackDefinition,
  TrackProgressState,
} from '../types/domain';
import {
  getActiveIncident,
  isSprintUnlocked,
  isTicketUnlocked,
} from '../core/progressSelectors';

export interface KanbanBoardProps {
  track: TrackDefinition;
  progress: TrackProgressState;
  onOpenTicket: (ticketId: string) => void;
}

const COLUMNS: { id: ColumnStatus; label: string; accent: string; pin: string }[] = [
  { id: 'backlog', label: 'Backlog', accent: 'text-[#664935]', pin: '#8b7a68' },
  { id: 'todo', label: 'A Fazer', accent: 'text-[#31556b]', pin: '#48768f' },
  { id: 'in_progress', label: 'Em Progresso', accent: 'text-[#8c5a18]', pin: '#c98838' },
  { id: 'in_review', label: 'Em Review / CI', accent: 'text-[#4f3b68]', pin: '#6d5787' },
  { id: 'production', label: 'Em Produção', accent: 'text-[#3b5c38]', pin: '#557252' },
];

const TYPE_META: Record<TicketType, { label: string; classes: string }> = {
  feature: {
    label: 'Feature',
    classes: 'bg-[#dbe7ee] text-[#284a5e] border-[#48768f]/40',
  },
  bugfix: {
    label: 'Bugfix',
    classes: 'bg-[#f2e2c4] text-[#7a4b12] border-[#c98838]/45',
  },
  refactor: {
    label: 'Refatoração',
    classes: 'bg-[#e6dfee] text-[#49375f] border-[#6d5787]/40',
  },
  performance: {
    label: 'Performance',
    classes: 'bg-[#d8e6e5] text-[#295452] border-[#3f7371]/40',
  },
  incident: {
    label: 'Incidente P0',
    classes: 'bg-[#efd1cd] text-[#7c232c] border-[#a53c48]/50',
  },
};

export function KanbanBoard({ track, progress, onOpenTicket }: KanbanBoardProps) {
  const [viewedSprint, setViewedSprint] = useState<1 | 2 | 3 | 4>(progress.currentSprint);
  useEffect(() => {
    setViewedSprint(progress.currentSprint);
  }, [progress.currentSprint]);
  const sprintTickets = track.tickets.filter((t) => t.sprintNumber === viewedSprint);
  const sprintDef = track.sprints.find((s) => s.number === viewedSprint);
  const sprintUnlocked = isSprintUnlocked(viewedSprint, progress);
  const activeIncident = getActiveIncident(track, progress);

  const completedInSprint = sprintTickets.filter(
    (t) => progress.ticketProgress[t.id]?.status === 'production',
  ).length;

  return (
    <div
      className="flex h-full flex-col gap-4 overflow-y-auto p-4 lg:p-5"
      style={{
        backgroundColor: '#efe0c2',
        backgroundImage: 'var(--paper-fibre)',
      }}
    >
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-paper text-lg font-bold tracking-tight text-[#3e2618]">
            {sprintDef?.title ?? `Sprint ${viewedSprint}`}
          </h1>
          <p className="mt-0.5 text-xs font-medium text-[#664935]">
            {completedInSprint}/{sprintTickets.length} tickets em produção
            {!sprintUnlocked && ' • Sprint bloqueada (trava rígida)'}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          {track.sprints.map((sprint) => {
            const unlocked = isSprintUnlocked(sprint.number, progress);
            const isActive = viewedSprint === sprint.number;
            const done = track.tickets
              .filter((t) => t.sprintNumber === sprint.number)
              .every((t) => progress.ticketProgress[t.id]?.status === 'production');

            return (
              <button
                key={sprint.number}
                type="button"
                onClick={() => setViewedSprint(sprint.number)}
                className={`flex cursor-pointer items-center gap-1.5 px-2.5 py-1.5 font-paper text-xs font-bold ${
                  isActive ? 'paper-btn-primary' : 'paper-btn'
                }`}
              >
                {!unlocked ? (
                  <Lock className={`h-3 w-3 ${isActive ? 'text-[#fbf6ea]' : 'text-[#7d614b]'}`} />
                ) : done ? (
                  <CheckCircle2 className={`h-3 w-3 ${isActive ? 'text-[#ffc45a]' : 'text-[#557252]'}`} />
                ) : null}
                <span>
                  S{sprint.number} · {sprint.tier}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {!sprintUnlocked && (
        <div className="flex items-start gap-2.5 rounded-[5px] border border-[#b37421]/60 bg-[#f2e2c4] px-3.5 py-2.5 text-xs text-[#5d3c11] shadow-[1px_2px_0_rgba(62,38,24,0.18)]">
          <Lock className="mt-0.5 h-4 w-4 shrink-0 text-[#9a6318]" />
          <div>
            <span className="font-paper font-bold">Sprint {viewedSprint} bloqueada (trava rígida):</span>{' '}
            conclua 100% dos tickets obrigatórios da Sprint {progress.currentSprint} — incluindo o
            Incidente P0 — para receber a promoção e desbloquear estes desafios.
          </div>
        </div>
      )}

      {activeIncident && viewedSprint === progress.currentSprint && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-[5px] border border-[#8f2d36]/60 bg-[#efd1cd] px-4 py-3 shadow-[2px_3px_0_rgba(110,34,42,0.28)]">
          <div className="flex items-start gap-3">
            <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-[#9e313d]" />
            <div>
              <div className="font-paper text-xs font-bold text-[#6d1f26]">
                Incidente P0 em Produção — {activeIncident.id}: {activeIncident.title}
              </div>
              <p className="mt-0.5 text-xs text-[#7c2b33]">
                {activeIncident.incidentAlert}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => onOpenTicket(activeIncident.id)}
            className="cursor-pointer rounded-[4px] border border-[#5f1c23] bg-[#a53c48] px-3 py-1.5 font-paper text-xs font-bold text-[#fbf6ea] shadow-[1px_2px_0_#5f1c23] hover:bg-[#91313c]"
          >
            Resolver Hotfix
          </button>
        </div>
      )}

      <div className="grid min-h-0 flex-1 grid-cols-1 gap-3 md:grid-cols-2 xl:grid-cols-5">
        {COLUMNS.map((col) => {
          const cards = sprintTickets.filter((t) => {
            const tp = progress.ticketProgress[t.id];
            return (tp?.status ?? 'backlog') === col.id;
          });

          return (
            <section
              key={col.id}
              className="paper-card-inset flex min-h-[180px] flex-col"
            >
              <header className="flex items-center justify-between border-b border-dashed border-[#3e2618]/25 px-3 py-2">
                <span className={`flex items-center gap-1.5 font-paper text-xs font-bold ${col.accent}`}>
                  <span
                    className="h-2.5 w-2.5 rounded-full border border-[#3e2618]/50"
                    style={{ backgroundColor: col.pin }}
                  />
                  {col.label}
                </span>
                <span className="rounded-[3px] border border-[#3e2618]/25 bg-[#f4ead6] px-1.5 py-0.5 font-paper text-[11px] font-bold text-[#664935]">
                  {cards.length}
                </span>
              </header>

              <div className="flex flex-1 flex-col gap-2.5 overflow-y-auto p-2.5">
                {cards.length === 0 ? (
                  <div className="rounded-[4px] border border-dashed border-[#3e2618]/25 px-2.5 py-4 text-center font-paper text-[11px] italic text-[#7d614b]">
                    Nenhum ticket
                  </div>
                ) : (
                  cards.map((ticket) => {
                    const tp = progress.ticketProgress[ticket.id];
                    const unlocked = isTicketUnlocked(ticket, progress, sprintTickets);
                    const typeInfo = TYPE_META[ticket.type];

                    return (
                      <button
                        key={ticket.id}
                        type="button"
                        disabled={!unlocked}
                        onClick={() => onOpenTicket(ticket.id)}
                        className={`group flex flex-col gap-2 rounded-[4px] p-3 text-left transition ${
                          !unlocked
                            ? 'cursor-not-allowed border border-[#3e2618]/25 bg-[#e7d6b5]/70 opacity-65'
                            : ticket.type === 'incident' && tp?.status !== 'production'
                              ? 'paper-card cursor-pointer border-l-4 border-l-[#a53c48] hover:-translate-y-0.5'
                              : 'paper-card cursor-pointer border-l-4 border-l-[#445570] hover:-translate-y-0.5'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-1.5">
                          <span className="font-mono text-[11px] font-bold text-[#664935]">
                            {ticket.id}
                          </span>
                          <span
                            className={`whitespace-nowrap rounded-[3px] border px-1.5 py-0.5 text-[10px] font-semibold ${typeInfo.classes}`}
                          >
                            {typeInfo.label}
                          </span>
                        </div>

                        <div className="font-paper text-xs font-bold leading-snug text-[#3e2618]">
                          {ticket.title}
                        </div>

                        <div className="flex items-center justify-between gap-2 text-[11px] text-[#664935]">
                          <span className="truncate">{ticket.topic}</span>
                          {!unlocked && (
                            <Lock className="h-3 w-3 shrink-0 text-[#7d614b]" />
                          )}
                        </div>

                        <div className="flex items-center justify-between border-t border-dashed border-[#3e2618]/20 pt-2 text-[11px]">
                          <span className="flex items-center gap-1 font-bold text-[#9a6318]">
                            <Zap className="h-3 w-3" />
                            {ticket.xp} XP
                          </span>

                          {tp?.cleanCodeEarned ? (
                            <span className="flex items-center gap-1 font-bold text-[#3f613b]">
                              <Star className="h-3 w-3 fill-[#557252] text-[#557252]" />
                              Limpo
                            </span>
                          ) : tp?.status === 'production' ? (
                            <span className="flex items-center gap-1 font-bold text-[#31556b]">
                              <Sparkles className="h-3 w-3" />
                              +{ticket.cleanCodeBonusXp} XP
                            </span>
                          ) : ticket.unlockAfterCompletedCount && !unlocked ? (
                            <span className="text-[10px] text-[#7d614b]">
                              Após {ticket.unlockAfterCompletedCount} entregas
                            </span>
                          ) : null}
                        </div>
                      </button>
                    );
                  })
                )}
              </div>
            </section>
          );
        })}
      </div>
    </div>
  );
}
