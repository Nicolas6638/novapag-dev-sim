import { X } from 'lucide-react';
import type {
  PipelineStageStatus,
  TicketDefinition,
  TicketProgress,
} from '../../types/domain';
import type { EngineStatus } from '../../runtime/pythonRunner';
import { TicketWorkspace } from '../TicketWorkspace';
import { PixelPortrait } from '../../rpg/pixelSprites';

export interface MissionTerminalModalProps {
  ticket: TicketDefinition;
  ticketProgress: TicketProgress;
  engineStatus: EngineStatus;
  isRunning: boolean;
  pipelinePreview: {
    lint: PipelineStageStatus;
    unit: PipelineStageStatus;
    qa: PipelineStageStatus;
    review: PipelineStageStatus;
  } | null;
  onClose: () => void;
  onChangeCode: (code: string) => void;
  onResetCode: () => void;
  onRequestHint: () => void;
  onRunLocal: () => void;
  onOpenPr: () => void;
  onMergeAndDeploy: () => void;
}

export function MissionTerminalModal({
  ticket,
  ticketProgress,
  engineStatus,
  isRunning,
  pipelinePreview,
  onClose,
  onChangeCode,
  onResetCode,
  onRequestHint,
  onRunLocal,
  onOpenPr,
  onMergeAndDeploy,
}: MissionTerminalModalProps) {
  const ev = ticketProgress.lastEvaluation;

  let reactionSpeaker: 'helena' | 'camila' | 'diego' = 'helena';
  let reactionMood: 'neutral' | 'happy' | 'alert' | 'thinking' = 'neutral';
  let reactionText = `Foco em ${ticket.id}: implemente a função, teste nos exemplos e abra PR quando estiver pronto!`;

  if (isRunning) {
    reactionSpeaker = 'camila';
    reactionMood = 'thinking';
    reactionText = 'Rodando testes e checando casos de borda agora...';
  } else if (ev?.mode === 'pr' && ev.approved) {
    reactionSpeaker = 'helena';
    reactionMood = 'happy';
    reactionText = ev.cleanCodeEligible
      ? 'PR aprovado com ⭐ Código Limpo! Pode clicar em Merge & Deploy.'
      : 'PR aprovado! Pode fazer Merge & Deploy (ou seguir as sugestões para ganhar ⭐ Código Limpo).';
  } else if (ev?.mode === 'pr' && !ev.approved) {
    reactionSpeaker = ev.qaTests.some((t) => !t.passed) ? 'camila' : 'helena';
    reactionMood = 'alert';
    reactionText =
      ev.status === 'timeout'
        ? 'Execução estourou o tempo limite! Dá uma olhada se há loop infinito ou algoritmo lento.'
        : 'Encontramos pontos bloqueantes no PR. Veja os detalhes no console abaixo e ajuste.';
  } else if (ev?.mode === 'local') {
    const failed = ev.localTests.some((t) => !t.passed) || ev.status !== 'ok';
    reactionSpeaker = failed ? 'helena' : 'camila';
    reactionMood = failed ? 'thinking' : 'happy';
    reactionText = failed
      ? 'Algum exemplo local ainda está falhando — confira o console ou peça uma dica.'
      : 'Exemplos locais verdes! Quando quiser validar o QA oculto, clique em Abrir PR.';
  } else if (ticket.type === 'incident') {
    reactionSpeaker = 'diego';
    reactionMood = 'alert';
    reactionText = 'Terminal da Sala de Servidores conectado. Corrija o bug e valide no PR para desligar o alarme!';
  }

  return (
    <div
      className="fixed inset-0 z-40 flex h-dvh flex-col bg-[#302033]"
      role="dialog"
      aria-modal="true"
      aria-label={`Terminal de missão ${ticket.id}`}
    >
      {/* Squad live reaction strip */}
      <div className="cp-hud-bar cp-safe-top flex shrink-0 items-center justify-between gap-2 px-3 py-1.5 sm:gap-3 sm:px-4 sm:py-2">
        <div className="flex min-w-0 items-center gap-2 sm:gap-3">
          <div className="shrink-0">
            <PixelPortrait speaker={reactionSpeaker} mood={reactionMood} size={34} />
          </div>
          <div className="min-w-0 text-[11px] font-medium leading-snug sm:text-xs">
            <span className="font-mono font-bold capitalize text-[#ae4f43]">
              {reactionSpeaker}
            </span>
            <span className="mx-1.5 text-[#8b4860]">•</span>
            <span className="line-clamp-2 text-[#38243a] sm:line-clamp-none">
              {reactionText}
            </span>
          </div>
        </div>
        <button
          type="button"
          onClick={onClose}
          aria-label="Voltar ao Escritório"
          className="cp-btn inline-flex min-h-[34px] shrink-0 cursor-pointer items-center gap-1 px-2.5 py-1.5 font-mono text-[11px] font-bold sm:px-3 sm:text-xs"
        >
          <X className="h-3.5 w-3.5" />
          <span>
            Voltar<span className="hidden sm:inline"> ao Escritório</span>
          </span>
        </button>
      </div>

      <div className="min-h-0 flex-1">
        <TicketWorkspace
          key={ticket.id}
          ticket={ticket}
          ticketProgress={ticketProgress}
          engineStatus={engineStatus}
          isRunning={isRunning}
          pipelinePreview={pipelinePreview}
          onBackToBoard={onClose}
          onChangeCode={onChangeCode}
          onResetCode={onResetCode}
          onRequestHint={onRequestHint}
          onRunLocal={onRunLocal}
          onOpenPr={onOpenPr}
          onMergeAndDeploy={onMergeAndDeploy}
        />
      </div>
    </div>
  );
}
