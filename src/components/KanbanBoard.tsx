import { useEffect, useState } from 'react';
import {
  AlertTriangle,
  Brain,
  CheckCircle2,
  Lock,
  Sparkles,
  Star,
  Zap,
} from 'lucide-react';
import type {
  ColumnStatus,
  LogicProgressState,
  TicketType,
  TrackDefinition,
  TrackProgressState,
} from '../types/domain';
import {
  getActiveIncident,
  isSprintUnlocked,
  isTicketUnlocked,
} from '../core/progressSelectors';
import { getLogicStats, isInternshipUnlocked } from '../core/logicSelectors';

export interface KanbanBoardProps {
  track: TrackDefinition;
  progress: TrackProgressState;
  logic: LogicProgressState;
  onOpenTicket: (ticketId: string) => void;
  onOpenLogicAcademy: () => void;
}

const COLUMNS: { id: ColumnStatus; label: string; accent: string; pin: string }[] = [
  { id: 'backlog', label: 'Backlog', accent: 'text-[#5c3a56]', pin: '#8b4860' },
  { id: 'todo', label: 'A Fazer', accent: 'text-[#2c546e]', pin: '#4b8fa6' },
  { id: 'in_progress', label: 'Em Progresso', accent: 'text-[#7c4514]', pin: '#d99345' },
  { id: 'in_review', label: 'Em Review / CI', accent: 'text-[#4c2b5e]', pin: '#7f5b8f' },
  { id: 'production', label: 'Em Produção', accent: 'text-[#244537]', pin: '#35614e' },
];

const TYPE_META: Record<TicketType, { label: string; classes: string }> = {
  feature: {
    label: 'Feature',
    classes: 'bg-[#cde2e8] text-[#1f4454] border-[#38243a]/50',
  },
  bugfix: {
    label: 'Bugfix',
    classes: 'bg-[#f6d9a8] text-[#5e340e] border-[#38243a]/50',
  },
  refactor: {
    label: 'Refatoração',
    classes: 'bg-[#e3d2eb] text-[#432752] border-[#38243a]/50',
  },
  performance: {
    label: 'Performance',
    classes: 'bg-[#c9e3dc] text-[#1d453f] border-[#38243a]/50',
  },
  incident: {
    label: 'Incidente P0',
    classes: 'bg-[#9b3546] text-[#fff3cc] border-[#38243a]',
  },
};

export function KanbanBoard({
  track,
  progress,
  logic,
  onOpenTicket,
  onOpenLogicAcademy,
}: KanbanBoardProps) {
  const [viewedSprint, setViewedSprint] = useState<1 | 2 | 3 | 4>(progress.currentSprint);
  useEffect(() => {
    setViewedSprint(progress.currentSprint);
  }, [progress.currentSprint]);
  const sprintTickets = track.tickets.filter((t) => t.sprintNumber === viewedSprint);
  const sprintDef = track.sprints.find((s) => s.number === viewedSprint);
  const sprintUnlocked = isSprintUnlocked(viewedSprint, progress);
  const internshipUnlocked = isInternshipUnlocked(logic);
  const logicStats = getLogicStats(logic);
  const activeIncident = getActiveIncident(track, progress);

  const completedInSprint = sprintTickets.filter(
    (t) => progress.ticketProgress[t.id]?.status === 'production',
  ).length;

  return (
    <div className="flex h-full flex-col gap-4 overflow-y-auto bg-[#f9ce9e] p-4 lg:p-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="cp-title text-lg text-[#38243a]">
            {sprintDef?.title ?? `Sprint ${viewedSprint}`}
          </h1>
          <p className="mt-0.5 font-mono text-xs font-bold text-[#5c3a56]">
            {completedInSprint}/{sprintTickets.length} tickets em produção
            {!internshipUnlocked
              ? ` • Aguardando Cap. 0 (${logicStats.completedCount}/${logicStats.totalCount})`
              : !sprintUnlocked
                ? ' • Sprint bloqueada (trava rígida)'
                : ''}
          </p>
        </div>

        <div className="cp-no-scrollbar flex w-full flex-nowrap items-center gap-1.5 overflow-x-auto pb-0.5 sm:w-auto sm:flex-wrap sm:overflow-visible sm:pb-0">
          {track.sprints.map((sprint) => {
            const unlocked = internshipUnlocked && isSprintUnlocked(sprint.number, progress);
            const isActive = viewedSprint === sprint.number;
            const done = track.tickets
              .filter((t) => t.sprintNumber === sprint.number)
              .every((t) => progress.ticketProgress[t.id]?.status === 'production');

            return (
              <button
                key={sprint.number}
                type="button"
                onClick={() => setViewedSprint(sprint.number)}
                className={`flex shrink-0 cursor-pointer items-center gap-1.5 whitespace-nowrap px-2.5 py-1.5 font-mono text-xs font-bold ${
                  isActive ? 'cp-btn-primary' : 'cp-btn'
                }`}
              >
                {!unlocked ? (
                  <Lock className={`h-3 w-3 ${isActive ? 'text-[#fff3cc]' : 'text-[#764c67]'}`} />
                ) : done ? (
                  <CheckCircle2 className={`h-3 w-3 ${isActive ? 'text-[#f6c580]' : 'text-[#35614e]'}`} />
                ) : null}
                <span>
                  S{sprint.number} · {sprint.tier}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {!internshipUnlocked && (
        <div className="flex flex-wrap items-center justify-between gap-3 border-2 border-[#38243a] bg-[#f6c580] px-4 py-3 text-xs font-medium text-[#38243a] shadow-[3px_3px_0_#38243a]">
          <div className="flex items-start gap-2.5">
            <Brain className="mt-0.5 h-4 w-4 shrink-0 text-[#ae4f43]" />
            <div>
              <span className="font-mono font-bold">
                Capítulo 0 em andamento ({logicStats.completedCount}/{logicStats.totalCount}):
              </span>{' '}
              conclua a Academia de Lógica para liberar os PRs da Sprint 1 (ou clique em Pular para Estagiário dentro dela).
            </div>
          </div>
          <button
            type="button"
            onClick={onOpenLogicAcademy}
            className="cp-btn-primary inline-flex cursor-pointer items-center gap-1.5 px-3 py-1.5 font-mono text-xs font-bold"
          >
            <Brain className="h-3.5 w-3.5" />
            Ir para Academia de Lógica
          </button>
        </div>
      )}

      {internshipUnlocked && !sprintUnlocked && (
        <div className="flex items-start gap-2.5 border-2 border-[#38243a] bg-[#f6c580] px-3.5 py-2.5 text-xs font-medium text-[#38243a] shadow-[3px_3px_0_#38243a]">
          <Lock className="mt-0.5 h-4 w-4 shrink-0 text-[#ae4f43]" />
          <div>
            <span className="font-mono font-bold">Sprint {viewedSprint} bloqueada (trava rígida):</span>{' '}
            conclua 100% dos tickets obrigatórios da Sprint {progress.currentSprint} — incluindo o
            Incidente P0 — para receber a promoção e desbloquear estes desafios.
          </div>
        </div>
      )}

      {internshipUnlocked && activeIncident && viewedSprint === progress.currentSprint && (
        <div className="flex flex-wrap items-center justify-between gap-3 border-2 border-[#38243a] bg-[#e3a3ab] px-4 py-3 shadow-[3px_3px_0_#38243a]">
          <div className="flex items-start gap-3">
            <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-[#9b3546]" />
            <div>
              <div className="font-mono text-xs font-bold text-[#38243a]">
                Incidente P0 em Produção — {activeIncident.id}: {activeIncident.title}
              </div>
              <p className="mt-0.5 text-xs font-medium text-[#4a1c26]">
                {activeIncident.incidentAlert}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => onOpenTicket(activeIncident.id)}
            className="cp-btn-danger cursor-pointer px-3 py-1.5 font-mono text-xs font-bold"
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
              className="cp-inset flex min-h-[84px] flex-col md:min-h-[180px]"
            >
              <header className="flex items-center justify-between border-b-2 border-[#38243a]/30 px-3 py-2">
                <span className={`flex items-center gap-1.5 font-mono text-xs font-bold ${col.accent}`}>
                  <span
                    className="h-2.5 w-2.5 border border-[#38243a]"
                    style={{ backgroundColor: col.pin }}
                  />
                  {col.label}
                </span>
                <span className="border border-[#38243a] bg-[#fff3cc] px-1.5 py-0.5 font-mono text-[11px] font-bold text-[#38243a]">
                  {cards.length}
                </span>
              </header>

              <div className="flex flex-1 flex-col gap-2.5 overflow-y-auto p-2.5">
                {cards.length === 0 ? (
                  <div className="border-2 border-dashed border-[#38243a]/25 px-2.5 py-4 text-center font-mono text-[11px] text-[#764c67]">
                    Nenhum ticket
                  </div>
                ) : (
                  cards.map((ticket) => {
                    const tp = progress.ticketProgress[ticket.id];
                    const unlocked =
                      internshipUnlocked &&
                      isTicketUnlocked(ticket, progress, sprintTickets);
                    const typeInfo = TYPE_META[ticket.type];

                    return (
                      <button
                        key={ticket.id}
                        type="button"
                        disabled={!unlocked}
                        onClick={() => onOpenTicket(ticket.id)}
                        className={`flex flex-col gap-2 p-3 text-left transition ${
                          !unlocked
                            ? 'cursor-not-allowed border-2 border-[#38243a]/35 bg-[#e8bc8f]/70 opacity-65'
                            : ticket.type === 'incident' && tp?.status !== 'production'
                              ? 'cp-card cursor-pointer border-l-[6px] border-l-[#9b3546] hover:-translate-y-0.5'
                              : 'cp-card cursor-pointer border-l-[6px] border-l-[#8b4860] hover:-translate-y-0.5'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-1.5">
                          <span className="font-mono text-[11px] font-bold text-[#5c3a56]">
                            {ticket.id}
                          </span>
                          <span
                            className={`whitespace-nowrap border px-1.5 py-0.5 font-mono text-[10px] font-bold ${typeInfo.classes}`}
                          >
                            {typeInfo.label}
                          </span>
                        </div>

                        <div className="text-xs font-extrabold leading-snug text-[#38243a]">
                          {ticket.title}
                        </div>

                        <div className="flex items-center justify-between gap-2 text-[11px] font-medium text-[#5c3a56]">
                          <span className="truncate">{ticket.topic}</span>
                          {!unlocked && (
                            <Lock className="h-3 w-3 shrink-0 text-[#764c67]" />
                          )}
                        </div>

                        <div className="flex items-center justify-between border-t-2 border-[#38243a]/15 pt-2 font-mono text-[11px] font-bold">
                          <span className="flex items-center gap-1 text-[#ae4f43]">
                            <Zap className="h-3 w-3" />
                            {ticket.xp} XP
                          </span>

                          {tp?.cleanCodeEarned ? (
                            <span className="flex items-center gap-1 text-[#244537]">
                              <Star className="h-3 w-3 fill-[#35614e] text-[#35614e]" />
                              Limpo
                            </span>
                          ) : tp?.status === 'production' ? (
                            <span className="flex items-center gap-1 text-[#2c546e]">
                              <Sparkles className="h-3 w-3" />
                              +{ticket.cleanCodeBonusXp} XP
                            </span>
                          ) : ticket.unlockAfterCompletedCount && !unlocked ? (
                            <span className="text-[10px] text-[#764c67]">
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
