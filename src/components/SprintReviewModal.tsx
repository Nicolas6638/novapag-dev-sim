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
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#211524]/80 p-4"
      role="dialog"
      aria-modal="true"
      aria-label={`Sprint Review ${sprint.number}`}
    >
      <div className="cp-panel cp-enter max-h-[90dvh] w-full max-w-lg overflow-y-auto">
        <div
          className="border-b-[3px] border-[#38243a] bg-[#35614e] p-6 text-center text-[#fff3cc]"
          style={{
            boxShadow: 'inset 0 2px 0 #5b937a, inset 0 -2px 0 #1f3c2f',
          }}
        >
          <div className="mx-auto flex h-12 w-12 items-center justify-center border-2 border-[#38243a] bg-[#f9ce9e] text-[#ae4f43] shadow-[3px_3px_0_#1f3c2f]">
            {nextSprint ? <Award className="h-6 w-6" /> : <Trophy className="h-6 w-6" />}
          </div>
          <h2 className="cp-title mt-3 text-xl">
            Sprint {sprint.number} concluída!
          </h2>
          <p className="mt-1 font-mono text-xs font-bold text-[#f6c580]">
            {nextSprint
              ? `Promoção desbloqueada: ${nextSprint.tier}`
              : 'Você concluiu toda a trilha Engenharia Python (Sênior)!'}
          </p>
        </div>

        <div className="space-y-4 p-6 text-xs">
          <div className="grid grid-cols-3 gap-2 text-center">
            <div className="cp-inset p-2.5">
              <div className="flex items-center justify-center gap-1 font-mono font-bold text-[#5c3a56]">
                <CheckCircle2 className="h-3.5 w-3.5 text-[#35614e]" />
                Entregas
              </div>
              <div className="cp-title mt-1 text-base text-[#38243a]">
                {sprintTickets.length}/{sprintTickets.length}
              </div>
            </div>
            <div className="cp-inset p-2.5">
              <div className="flex items-center justify-center gap-1 font-mono font-bold text-[#5c3a56]">
                <Star className="h-3.5 w-3.5 text-[#ae4f43]" />
                Limpo
              </div>
              <div className="cp-title mt-1 text-base text-[#38243a]">
                {cleanCount}/{sprintTickets.length}
              </div>
            </div>
            <div className="cp-inset p-2.5">
              <div className="font-mono font-bold text-[#5c3a56]">De 1ª</div>
              <div className="cp-title mt-1 text-base text-[#38243a]">
                {firstTryCount}
              </div>
            </div>
          </div>

          <div className="cp-card flex items-start gap-3 border-l-[6px] border-l-[#35614e] p-3">
            <PixelPortrait speaker="rafael" mood="happy" size={40} />
            <div>
              <div className="cp-label mb-1 text-[10px] text-[#35614e]">
                Rafael (PM / PO)
              </div>
              <p className="font-medium leading-relaxed text-[#38243a]">{sprint.reviewMessage}</p>
            </div>
          </div>

          <div className="cp-card flex items-start gap-3 border-l-[6px] border-l-[#6b3e5c] p-3">
            <PixelPortrait speaker="helena" mood="happy" size={40} />
            <div>
              <div className="cp-label mb-1 text-[10px] text-[#6b3e5c]">
                Helena (Tech Lead)
              </div>
              <p className="font-medium leading-relaxed text-[#38243a]">{sprint.promotionMessage}</p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="cp-btn-success flex w-full cursor-pointer items-center justify-center gap-2 px-4 py-2.5 font-mono text-xs font-bold tracking-wider uppercase"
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
