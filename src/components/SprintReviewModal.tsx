import { ArrowRight, Award, CheckCircle2, Star, Trophy } from 'lucide-react';
import type { SprintDefinition, TrackDefinition, TrackProgressState } from '../types/domain';

export interface SprintReviewModalProps {
  sprint: SprintDefinition | null;
  track: TrackDefinition;
  progress: TrackProgressState;
  onClose: () => void;
}

export function SprintReviewModal({
  sprint,
  track,
  progress,
  onClose,
}: SprintReviewModalProps) {
  if (!sprint) return null;

  const sprintTickets = track.tickets.filter((t) => t.sprintNumber === sprint.number);
  const cleanCount = sprintTickets.filter(
    (t) => progress.ticketProgress[t.id]?.cleanCodeEarned,
  ).length;
  const firstTryCount = sprintTickets.filter(
    (t) => progress.ticketProgress[t.id]?.firstTryApproved,
  ).length;
  const nextSprint = track.sprints.find((s) => s.number === sprint.number + 1);

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4"
      role="dialog"
      aria-modal="true"
      aria-label={`Sprint Review ${sprint.number}`}
    >
      <div className="w-full max-w-lg rounded-xl border border-emerald-500/40 bg-[#161b22] shadow-2xl">
        <div className="border-b border-[#28303b] p-5 text-center">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-emerald-500/20 text-emerald-300 ring-1 ring-emerald-500/40">
            {nextSprint ? <Award className="h-6 w-6" /> : <Trophy className="h-6 w-6" />}
          </div>
          <h2 className="mt-3 text-lg font-semibold text-[#e6edf3]">
            Sprint {sprint.number} concluída!
          </h2>
          <p className="mt-1 text-xs text-emerald-300">
            {nextSprint
              ? `Promoção desbloqueada: ${nextSprint.tier}`
              : 'Você concluiu toda a trilha Engenharia Python (Sênior)!'}
          </p>
        </div>

        <div className="space-y-4 p-5 text-xs">
          <div className="grid grid-cols-3 gap-2 text-center">
            <div className="rounded-md border border-[#28303b] bg-[#0d1117] p-2.5">
              <div className="flex items-center justify-center gap-1 text-[#9aa6b2]">
                <CheckCircle2 className="h-3.5 w-3.5 text-emerald-400" />
                Entregas
              </div>
              <div className="mt-1 text-base font-semibold text-[#e6edf3]">
                {sprintTickets.length}/{sprintTickets.length}
              </div>
            </div>
            <div className="rounded-md border border-[#28303b] bg-[#0d1117] p-2.5">
              <div className="flex items-center justify-center gap-1 text-[#9aa6b2]">
                <Star className="h-3.5 w-3.5 text-amber-400" />
                Limpo
              </div>
              <div className="mt-1 text-base font-semibold text-[#e6edf3]">
                {cleanCount}/{sprintTickets.length}
              </div>
            </div>
            <div className="rounded-md border border-[#28303b] bg-[#0d1117] p-2.5">
              <div className="text-[#9aa6b2]">De 1ª</div>
              <div className="mt-1 text-base font-semibold text-[#e6edf3]">
                {firstTryCount}
              </div>
            </div>
          </div>

          <div className="rounded-md border border-[#28303b] bg-[#0d1117] p-3">
            <div className="mb-1 text-[10px] font-semibold uppercase tracking-wider text-emerald-400">
              Rafael (PM / PO)
            </div>
            <p className="leading-relaxed text-[#e6edf3]/90">{sprint.reviewMessage}</p>
          </div>

          <div className="rounded-md border border-indigo-500/30 bg-indigo-500/10 p-3">
            <div className="mb-1 text-[10px] font-semibold uppercase tracking-wider text-indigo-300">
              Helena (Tech Lead)
            </div>
            <p className="leading-relaxed text-indigo-100">{sprint.promotionMessage}</p>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="flex w-full items-center justify-center gap-2 rounded-md bg-emerald-600 px-4 py-2.5 text-xs font-semibold text-white transition hover:bg-emerald-500"
          >
            <span>
              {nextSprint ? `Avançar para ${nextSprint.tier}` : 'Voltar para o Quadro'}
            </span>
            <ArrowRight className="h-4 w-4" />
          </button>
        </div>
      </div>
    </div>
  );
}
