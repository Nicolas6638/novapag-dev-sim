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
      className="fixed inset-0 z-40 flex flex-col bg-[#0d1117]/98"
      role="dialog"
      aria-modal="true"
      aria-label={`Terminal de missão ${ticket.id}`}
    >
      {/* Squad live reaction strip */}
      <div className="flex items-center justify-between gap-3 border-b border-[#28303b] bg-[#10151d] px-4 py-2">
        <div className="flex items-center gap-3">
          <PixelPortrait speaker={reactionSpeaker} mood={reactionMood} size={36} />
          <div className="text-xs">
            <span className="font-semibold capitalize text-indigo-300">
              {reactionSpeaker}
            </span>
            <span className="mx-1.5 text-[#475569]">•</span>
            <span className="text-[#e6edf3]">{reactionText}</span>
          </div>
        </div>
        <button
          type="button"
          onClick={onClose}
          className="inline-flex shrink-0 items-center gap-1 rounded-md border border-[#28303b] bg-[#161b22] px-2.5 py-1.5 text-xs text-[#9aa6b2] hover:text-white"
        >
          <X className="h-3.5 w-3.5" />
          Voltar ao Escritório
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
