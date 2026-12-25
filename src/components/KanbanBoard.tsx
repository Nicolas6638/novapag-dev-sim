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

const COLUMNS: { id: ColumnStatus; label: string; accent: string }[] = [
  { id: 'backlog', label: 'Backlog', accent: 'text-[#6e7b88]' },
  { id: 'todo', label: 'A Fazer', accent: 'text-sky-400' },
  { id: 'in_progress', label: 'Em Progresso', accent: 'text-amber-400' },
  { id: 'in_review', label: 'Em Review / CI', accent: 'text-indigo-400' },
  { id: 'production', label: 'Em Produção', accent: 'text-emerald-400' },
];

const TYPE_META: Record<TicketType, { label: string; classes: string }> = {
  feature: { label: 'Feature', classes: 'bg-sky-500/15 text-sky-300 border-sky-500/30' },
  bugfix: { label: 'Bugfix', classes: 'bg-amber-500/15 text-amber-300 border-amber-500/30' },
  refactor: { label: 'Refatoração', classes: 'bg-violet-500/15 text-violet-300 border-violet-500/30' },
  performance: { label: 'Performance', classes: 'bg-cyan-500/15 text-cyan-300 border-cyan-500/30' },
  incident: { label: 'Incidente P0', classes: 'bg-rose-500/20 text-rose-300 border-rose-500/40' },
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
    <div className="flex h-full flex-col gap-4 overflow-y-auto p-4 lg:p-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-lg font-semibold tracking-tight text-[#e6edf3]">
            {sprintDef?.title ?? `Sprint ${viewedSprint}`}
          </h1>
          <p className="mt-0.5 text-xs text-[#9aa6b2]">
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
                className={`flex items-center gap-1.5 rounded-md border px-2.5 py-1.5 text-xs font-medium transition ${
                  isActive
                    ? 'border-indigo-500/60 bg-indigo-500/20 text-indigo-200'
                    : 'border-[#28303b] bg-[#161b22] text-[#9aa6b2] hover:border-[#374151] hover:text-[#e6edf3]'
                }`}
              >
                {!unlocked ? (
                  <Lock className="h-3 w-3 text-[#6e7b88]" />
                ) : done ? (
                  <CheckCircle2 className="h-3 w-3 text-emerald-400" />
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
        <div className="flex items-start gap-2.5 rounded-lg border border-amber-500/30 bg-amber-500/10 px-3.5 py-2.5 text-xs text-amber-200">
          <Lock className="mt-0.5 h-4 w-4 shrink-0 text-amber-400" />
          <div>
            <span className="font-semibold">Sprint {viewedSprint} bloqueada (trava rígida):</span>{' '}
            conclua 100% dos tickets obrigatórios da Sprint {progress.currentSprint} — incluindo o
            Incidente P0 — para receber a promoção e desbloquear estes desafios.
          </div>
        </div>
      )}

      {activeIncident && viewedSprint === progress.currentSprint && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-rose-500/40 bg-rose-500/10 px-4 py-3">
          <div className="flex items-start gap-3">
            <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-rose-400" />
            <div>
              <div className="text-xs font-semibold text-rose-200">
                Incidente P0 em Produção — {activeIncident.id}: {activeIncident.title}
              </div>
              <p className="mt-0.5 text-xs text-rose-100/80">
                {activeIncident.incidentAlert}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => onOpenTicket(activeIncident.id)}
            className="rounded-md bg-rose-500 px-3 py-1.5 text-xs font-semibold text-white transition hover:bg-rose-400"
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
              className="flex min-h-[180px] flex-col rounded-lg border border-[#28303b] bg-[#161b22]/70"
            >
              <header className="flex items-center justify-between border-b border-[#28303b] px-3 py-2">
                <span className={`text-xs font-semibold ${col.accent}`}>{col.label}</span>
                <span className="rounded bg-[#0d1117] px-1.5 py-0.5 text-[11px] text-[#6e7b88]">
                  {cards.length}
                </span>
              </header>

              <div className="flex flex-1 flex-col gap-2.5 overflow-y-auto p-2.5">
                {cards.length === 0 ? (
                  <div className="rounded border border-dashed border-[#28303b] px-2.5 py-4 text-center text-[11px] text-[#6e7b88]">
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
                        className={`group flex flex-col gap-2 rounded-lg border p-3 text-left transition ${
                          !unlocked
                            ? 'cursor-not-allowed border-[#28303b] bg-[#0d1117]/60 opacity-65'
                            : ticket.type === 'incident' && tp?.status !== 'production'
                              ? 'border-rose-500/40 bg-[#0d1117] hover:border-rose-400 hover:bg-[#1f2630]'
                              : 'border-[#28303b] bg-[#0d1117] hover:border-indigo-500/50 hover:bg-[#1f2630]'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-1.5">
                          <span className="font-mono text-[11px] font-semibold text-[#9aa6b2]">
                            {ticket.id}
                          </span>
                          <span
                            className={`rounded border px-1.5 py-0.5 text-[10px] font-medium ${typeInfo.classes}`}
                          >
                            {typeInfo.label}
                          </span>
                        </div>

                        <div className="text-xs font-medium leading-snug text-[#e6edf3]">
                          {ticket.title}
                        </div>

                        <div className="flex items-center justify-between gap-2 text-[11px] text-[#6e7b88]">
                          <span className="truncate">{ticket.topic}</span>
                          {!unlocked && (
                            <Lock className="h-3 w-3 shrink-0" />
                          )}
                        </div>

                        <div className="flex items-center justify-between border-t border-[#28303b] pt-2 text-[11px]">
                          <span className="flex items-center gap-1 text-amber-300/90">
                            <Zap className="h-3 w-3" />
                            {ticket.xp} XP
                          </span>

                          {tp?.cleanCodeEarned ? (
                            <span className="flex items-center gap-1 text-emerald-300">
                              <Star className="h-3 w-3 fill-emerald-400 text-emerald-400" />
                              Limpo
                            </span>
                          ) : tp?.status === 'production' ? (
                            <span className="flex items-center gap-1 text-sky-300/80">
                              <Sparkles className="h-3 w-3" />
                              +{ticket.cleanCodeBonusXp} XP
                            </span>
                          ) : ticket.unlockAfterCompletedCount && !unlocked ? (
                            <span className="text-[10px] text-[#6e7b88]">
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
