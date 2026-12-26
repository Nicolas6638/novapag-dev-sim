import { ArrowRight, Award, CheckCircle2, Star, Trophy } from 'lucide-react';
import type { SprintDefinition, TrackDefinition, TrackProgressState } from '../types/domain';
import { PixelPortrait } from '../rpg/pixelSprites';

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
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#18100c]/75 p-4 backdrop-blur-[2px]"
      role="dialog"
      aria-modal="true"
      aria-label={`Sprint Review ${sprint.number}`}
    >
      <div className="paper-sheet paper-atlas-frame paper-sheet-enter w-full max-w-lg overflow-hidden">
        <div
          className="paper-torn-strip p-6 text-center text-[#fbf6ea]"
          style={{
            backgroundColor: '#557252',
            backgroundImage: 'var(--paper-fibre)',
          }}
        >
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full border-2 border-[#3e2618] bg-[#f4ead6] text-[#9e4b32] shadow-[2px_2px_0_rgba(62,38,24,0.4)]">
            {nextSprint ? <Award className="h-6 w-6" /> : <Trophy className="h-6 w-6" />}
          </div>
          <h2 className="mt-3 font-paper text-xl font-bold">
            Sprint {sprint.number} concluída!
          </h2>
          <p className="mt-1 font-paper text-xs font-semibold text-[#ffc45a]">
            {nextSprint
              ? `Promoção desbloqueada: ${nextSprint.tier}`
              : 'Você concluiu toda a trilha Engenharia Python (Sênior)!'}
          </p>
        </div>

        <div className="space-y-4 px-6 pt-3 pb-6 text-xs">
          <div className="grid grid-cols-3 gap-2 text-center">
            <div className="paper-card-inset p-2.5">
              <div className="flex items-center justify-center gap-1 font-semibold text-[#664935]">
                <CheckCircle2 className="h-3.5 w-3.5 text-[#557252]" />
                Entregas
              </div>
              <div className="mt-1 font-paper text-base font-bold text-[#3e2618]">
                {sprintTickets.length}/{sprintTickets.length}
              </div>
            </div>
            <div className="paper-card-inset p-2.5">
              <div className="flex items-center justify-center gap-1 font-semibold text-[#664935]">
                <Star className="h-3.5 w-3.5 text-[#c89138]" />
                Limpo
              </div>
              <div className="mt-1 font-paper text-base font-bold text-[#3e2618]">
                {cleanCount}/{sprintTickets.length}
              </div>
            </div>
            <div className="paper-card-inset p-2.5">
              <div className="font-semibold text-[#664935]">De 1ª</div>
              <div className="mt-1 font-paper text-base font-bold text-[#3e2618]">
                {firstTryCount}
              </div>
            </div>
          </div>

          <div className="paper-card flex items-start gap-3 p-3">
            <PixelPortrait speaker="rafael" mood="happy" size={40} />
            <div>
              <div className="paper-label mb-1 text-[10px] text-[#557252]">
                Rafael (PM / PO)
              </div>
              <p className="leading-relaxed text-[#3e2618]">{sprint.reviewMessage}</p>
            </div>
          </div>

          <div className="paper-card flex items-start gap-3 border-l-4 border-l-[#445570] p-3">
            <PixelPortrait speaker="helena" mood="happy" size={40} />
            <div>
              <div className="paper-label mb-1 text-[10px] text-[#445570]">
                Helena (Tech Lead)
              </div>
              <p className="leading-relaxed text-[#3e2618]">{sprint.promotionMessage}</p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="paper-btn-sage flex w-full cursor-pointer items-center justify-center gap-2 px-4 py-2.5 font-paper text-xs font-bold tracking-wider uppercase"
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
