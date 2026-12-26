import { useState } from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  CheckCircle2,
  GitPullRequest,
  Lightbulb,
  Loader2,
  Play,
  RotateCcw,
  Star,
} from 'lucide-react';
import type {
  PipelineStageStatus,
  TicketDefinition,
  TicketProgress,
} from '../types/domain';
import type { EngineStatus } from '../runtime/pythonRunner';
import { CodeEditor } from './CodeEditor';
import { ConsolePanel, type ConsoleTab } from './ConsolePanel';

export interface TicketWorkspaceProps {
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
  onBackToBoard: () => void;
  onChangeCode: (code: string) => void;
  onResetCode: () => void;
  onRequestHint: () => void;
  onRunLocal: () => void;
  onOpenPr: () => void;
  onMergeAndDeploy: () => void;
}

export function TicketWorkspace({
  ticket,
  ticketProgress,
  engineStatus,
  isRunning,
  pipelinePreview,
  onBackToBoard,
  onChangeCode,
  onResetCode,
  onRequestHint,
  onRunLocal,
  onOpenPr,
  onMergeAndDeploy,
}: TicketWorkspaceProps) {
  const [activeTab, setActiveTab] = useState<ConsoleTab>('local');
  const engineReady = engineStatus === 'ready';

  const handleRunLocal = () => {
    setActiveTab('local');
    if (engineReady && !isRunning) {
      onRunLocal();
    }
  };

  const handleOpenPr = () => {
    setActiveTab('pr');
    if (engineReady && !isRunning) {
      onOpenPr();
    }
  };

  const handleRequestHint = () => {
    onRequestHint();
    setActiveTab('hints');
  };

  return (
    <div
      className="flex h-full min-h-0 flex-col overflow-hidden"
      style={{
        background:
          'radial-gradient(circle at 50% 45%, #372820 0%, #231812 75%, #1a110d 100%)',
      }}
    >
      {/* Cardstock task bar */}
      <header
        className="flex flex-wrap items-center justify-between gap-2 border-b-2 border-[#3e2618]/75 px-4 py-2"
        style={{
          backgroundColor: '#e7d6b5',
          backgroundImage: 'var(--paper-fibre)',
        }}
      >
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={onBackToBoard}
            className="paper-btn inline-flex cursor-pointer items-center gap-1 px-2.5 py-1 font-paper text-xs font-bold"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Quadro
          </button>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <span className="font-mono text-xs font-bold text-[#9e4b32]">
                {ticket.id}
              </span>
              <h1 className="font-paper text-sm font-bold text-[#3e2618]">
                {ticket.title}
              </h1>
              {ticketProgress.status === 'production' && (
                <span className="inline-flex items-center gap-1 rounded-[3px] border border-[#557252]/50 bg-[#dfe6d8] px-1.5 py-0.5 text-[10px] font-bold text-[#355332]">
                  <CheckCircle2 className="h-3 w-3" />
                  Em produção
                </span>
              )}
              {ticketProgress.cleanCodeEarned && (
                <span className="inline-flex items-center gap-1 rounded-[3px] border border-[#c89138]/55 bg-[#f2e2c4] px-1.5 py-0.5 text-[10px] font-bold text-[#7c5115]">
                  <Star className="h-3 w-3 fill-[#c89138] text-[#c89138]" />
                  Código Limpo
                </span>
              )}
            </div>
            <div className="text-[11px] font-medium text-[#664935]">
              Sprint {ticket.sprintNumber} · {ticket.tier} · {ticket.topic} · Rascunho salvo automaticamente
            </div>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={handleRequestHint}
            disabled={ticketProgress.hintsUsed >= 3}
            className="paper-btn inline-flex cursor-pointer items-center gap-1.5 px-2.5 py-1.5 font-paper text-xs font-bold disabled:opacity-50"
          >
            <Lightbulb className="h-3.5 w-3.5 text-[#b37421]" />
            Pedir dica ({ticketProgress.hintsUsed}/3)
          </button>

          <button
            type="button"
            onClick={onResetCode}
            title="Restaurar código inicial"
            className="paper-btn inline-flex cursor-pointer items-center gap-1 px-2.5 py-1.5 font-paper text-xs font-bold"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            Restaurar
          </button>

          <button
            type="button"
            onClick={handleRunLocal}
            disabled={!engineReady || isRunning}
            className="paper-btn-sage inline-flex cursor-pointer items-center gap-1.5 px-3 py-1.5 font-paper text-xs font-bold disabled:opacity-50"
          >
            {isRunning && !pipelinePreview ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
            ) : (
              <Play className="h-3.5 w-3.5 fill-current" />
            )}
            Rodar Testes
          </button>

          <button
            type="button"
            onClick={handleOpenPr}
            disabled={!engineReady || isRunning}
            className="paper-btn-primary inline-flex cursor-pointer items-center gap-1.5 px-3 py-1.5 font-paper text-xs font-bold disabled:opacity-50"
          >
            {isRunning && pipelinePreview ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
            ) : (
              <GitPullRequest className="h-3.5 w-3.5" />
            )}
            Abrir PR
          </button>
        </div>
      </header>

      <div className="grid min-h-0 flex-1 grid-cols-1 gap-3 overflow-y-auto p-3 lg:grid-cols-12 lg:overflow-hidden">
        {/* Left pane: printed cardstock specification dossier */}
        <aside className="paper-sheet flex min-h-0 flex-col gap-3 overflow-y-auto p-4 lg:col-span-5">
          {ticketProgress.status === 'production' && !ticketProgress.cleanCodeEarned && (
            <div className="rounded-[4px] border border-[#445570]/45 bg-[#dde4ec] px-3 py-2 text-xs text-[#2b3b54]">
              Você já entregou este ticket! Refatore seguindo as sugestões da Helena e abra novo PR
              para conquistar a estrela <strong>Código Limpo</strong> (+{ticket.cleanCodeBonusXp} XP).
            </div>
          )}

          {ticket.type === 'incident' && ticket.incidentAlert && (
            <div className="rounded-[4px] border border-[#8f2d36]/55 bg-[#efd1cd] p-3 text-xs text-[#6d1f26]">
              <div className="flex items-center gap-1.5 font-paper font-bold">
                <AlertTriangle className="h-4 w-4 text-[#9e313d]" />
                Alerta P0 — Produção
              </div>
              <p className="mt-1 leading-relaxed">{ticket.incidentAlert}</p>
              {ticket.stackTrace && (
                <pre className="monitor-scroll mt-2 overflow-x-auto whitespace-pre-wrap break-words rounded-[3px] border border-[#3e2618]/40 bg-[#141a24] p-2.5 font-mono text-[11px] text-[#f4b3b8]">
                  {ticket.stackTrace}
                </pre>
              )}
            </div>
          )}

          <section className="space-y-1">
            <h2 className="paper-label text-[10px] text-[#557252]">
              Contexto de negócio
            </h2>
            <p className="text-xs leading-relaxed text-[#3e2618]">
              {ticket.businessContext}
            </p>
          </section>

          <section className="space-y-1">
            <h2 className="paper-label text-[10px] text-[#9e4b32]">
              Especificação técnica (Helena — Tech Lead)
            </h2>
            <p className="text-xs leading-relaxed text-[#3e2618]">
              {ticket.techBrief}
            </p>
            <pre className="mt-2 whitespace-pre-wrap break-words rounded-[4px] border border-[#3e2618]/55 bg-[#141a24] px-3 py-2 font-mono text-[11px] leading-relaxed text-[#ffc45a]">
              {ticket.signature}
            </pre>
          </section>

          <section className="space-y-1.5">
            <h2 className="paper-label text-[10px] text-[#664935]">
              Critérios de aceite
            </h2>
            <ul className="space-y-1 text-xs text-[#3e2618]">
              {ticket.acceptanceCriteria.map((item, i) => (
                <li key={i} className="flex items-start gap-2">
                  <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-[#9e4b32]" />
                  <span>{item}</span>
                </li>
              ))}
            </ul>
          </section>

          <section className="space-y-1.5">
            <h2 className="paper-label text-[10px] text-[#664935]">
              Testes públicos de exemplo
            </h2>
            <div className="space-y-2">
              {ticket.publicTests.map((t) => (
                <div key={t.id} className="paper-card-inset p-2.5">
                  <div className="font-paper text-[11px] font-bold text-[#3e2618]">
                    {t.label}
                  </div>
                  <pre className="mt-1 overflow-x-auto whitespace-pre-wrap break-words rounded-[3px] bg-[#141a24] px-2 py-1.5 font-mono text-[11px] text-[#d6e0ec]">
                    {t.code}
                  </pre>
                </div>
              ))}
            </div>
          </section>

          <div className="mt-auto rounded-[4px] border border-dashed border-[#3e2618]/35 bg-[#e7d6b5] px-3 py-2 text-[11px] font-medium text-[#664935]">
            Trava rígida ativa: use os testes locais e as 3 dicas da Helena para avançar no seu próprio ritmo.
          </div>
        </aside>

        {/* Right pane: backlit dark developer monitor inside warm desk frame */}
        <div className="flex min-h-0 flex-col gap-3 lg:col-span-7">
          {!engineReady && (
            <div className="rounded-[4px] border border-[#b37421]/60 bg-[#f2e2c4] px-3 py-2 text-xs font-medium text-[#5d3c11]">
              {engineStatus === 'error'
                ? 'O motor Python não pôde ser carregado. Use "Tentar novamente" no topo para executar os testes.'
                : 'Aguardando carregamento inicial do motor Python (Pyodide)... Você já pode ler e editar seu código.'}
            </div>
          )}

          <div className="monitor-scroll min-h-[260px] flex-1 overflow-hidden rounded-[6px] border-2 border-[#3e2618] bg-[#141a24] shadow-[0_0_0_3px_#c8ab82,0_6px_16px_rgba(12,7,4,0.45)]">
            <CodeEditor
              value={ticketProgress.draftCode}
              onChange={onChangeCode}
              onRunLocal={handleRunLocal}
            />
          </div>

          <div className="monitor-scroll overflow-hidden rounded-[6px] border-2 border-[#3e2618] bg-[#141a24] shadow-[0_0_0_2px_#c8ab82,0_6px_14px_rgba(12,7,4,0.4)]">
            <ConsolePanel
              ticket={ticket}
              ticketProgress={ticketProgress}
              activeTab={activeTab}
              onSelectTab={setActiveTab}
              isRunning={isRunning}
              pipelinePreview={pipelinePreview}
              onMergeAndDeploy={onMergeAndDeploy}
              onRequestHint={handleRequestHint}
            />
          </div>
        </div>
      </div>
    </div>
  );
}
