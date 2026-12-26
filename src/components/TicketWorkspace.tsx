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
          'radial-gradient(circle at 50% 45%, #4c2b44 0%, #302033 75%, #211524 100%)',
      }}
    >
      {/* Task bar */}
      <header
        className="flex flex-wrap items-center justify-between gap-2 border-b-[3px] border-[#38243a] bg-[#e8bc8f] px-4 py-2"
        style={{
          boxShadow: 'inset 0 2px 0 #fff3cc, inset 0 -2px 0 #bd775e',
        }}
      >
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={onBackToBoard}
            className="cp-btn inline-flex cursor-pointer items-center gap-1 px-2.5 py-1 font-mono text-xs font-bold"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Quadro
          </button>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <span className="font-mono text-xs font-bold text-[#ae4f43]">
                {ticket.id}
              </span>
              <h1 className="cp-title text-sm text-[#38243a]">
                {ticket.title}
              </h1>
              {ticketProgress.status === 'production' && (
                <span className="inline-flex items-center gap-1 border border-[#38243a] bg-[#35614e] px-1.5 py-0.5 font-mono text-[10px] font-bold text-[#fff3cc]">
                  <CheckCircle2 className="h-3 w-3" />
                  Em produção
                </span>
              )}
              {ticketProgress.cleanCodeEarned && (
                <span className="inline-flex items-center gap-1 border border-[#38243a] bg-[#f6c580] px-1.5 py-0.5 font-mono text-[10px] font-bold text-[#38243a]">
                  <Star className="h-3 w-3 fill-[#ae4f43] text-[#ae4f43]" />
                  Código Limpo
                </span>
              )}
            </div>
            <div className="font-mono text-[11px] font-bold text-[#5c3a56]">
              Sprint {ticket.sprintNumber} · {ticket.tier} · {ticket.topic} · Rascunho salvo automaticamente
            </div>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={handleRequestHint}
            disabled={ticketProgress.hintsUsed >= 3}
            className="cp-btn inline-flex cursor-pointer items-center gap-1.5 px-2.5 py-1.5 font-mono text-xs font-bold disabled:opacity-50"
          >
            <Lightbulb className="h-3.5 w-3.5 text-[#ae4f43]" />
            Pedir dica ({ticketProgress.hintsUsed}/3)
          </button>

          <button
            type="button"
            onClick={onResetCode}
            title="Restaurar código inicial"
            className="cp-btn inline-flex cursor-pointer items-center gap-1 px-2.5 py-1.5 font-mono text-xs font-bold"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            Restaurar
          </button>

          <button
            type="button"
            onClick={handleRunLocal}
            disabled={!engineReady || isRunning}
            className="cp-btn-success inline-flex cursor-pointer items-center gap-1.5 px-3 py-1.5 font-mono text-xs font-bold disabled:opacity-50"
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
            className="cp-btn-primary inline-flex cursor-pointer items-center gap-1.5 px-3 py-1.5 font-mono text-xs font-bold disabled:opacity-50"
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
        {/* Left pane: Cozy Pixel specification sheet */}
        <aside className="cp-panel flex min-h-0 flex-col gap-3 overflow-y-auto p-4 lg:col-span-5">
          {ticketProgress.status === 'production' && !ticketProgress.cleanCodeEarned && (
            <div className="border-2 border-[#38243a] bg-[#e2d4e8] px-3 py-2 text-xs font-medium text-[#38243a]">
              Você já entregou este ticket! Refatore seguindo as sugestões da Helena e abra novo PR
              para conquistar a estrela <strong>Código Limpo</strong> (+{ticket.cleanCodeBonusXp} XP).
            </div>
          )}

          {ticket.type === 'incident' && ticket.incidentAlert && (
            <div className="border-2 border-[#38243a] bg-[#e3a3ab] p-3 text-xs text-[#38243a]">
              <div className="flex items-center gap-1.5 font-mono font-bold text-[#611d29]">
                <AlertTriangle className="h-4 w-4 text-[#9b3546]" />
                Alerta P0 — Produção
              </div>
              <p className="mt-1 font-medium leading-relaxed">{ticket.incidentAlert}</p>
              {ticket.stackTrace && (
                <pre className="monitor-scroll mt-2 overflow-x-auto whitespace-pre-wrap break-words border-2 border-[#38243a] bg-[#181421] p-2.5 font-mono text-[11px] text-[#f0a5b0]">
                  {ticket.stackTrace}
                </pre>
              )}
            </div>
          )}

          <section className="space-y-1">
            <h2 className="cp-label text-[10px] text-[#35614e]">
              Contexto de negócio
            </h2>
            <p className="text-xs font-medium leading-relaxed text-[#38243a]">
              {ticket.businessContext}
            </p>
          </section>

          <section className="space-y-1">
            <h2 className="cp-label text-[10px] text-[#ae4f43]">
              Especificação técnica (Helena — Tech Lead)
            </h2>
            <p className="text-xs font-medium leading-relaxed text-[#38243a]">
              {ticket.techBrief
                .split(/(`[^`]+`)/g)
                .map((part, i) =>
                  part.startsWith('`') && part.endsWith('`') && part.length > 2 ? (
                    <code
                      key={i}
                      className="border border-[#38243a] bg-[#302033] px-1 py-0.5 font-mono text-[11px] font-semibold text-[#f6c580]"
                    >
                      {part.slice(1, -1)}
                    </code>
                  ) : (
                    part
                  ),
                )}
            </p>
            <pre className="mt-2 whitespace-pre-wrap break-words border-2 border-[#38243a] bg-[#181421] px-3 py-2 font-mono text-[11px] leading-relaxed text-[#f6c580]">
              {ticket.signature}
            </pre>
          </section>

          <section className="space-y-1.5">
            <h2 className="cp-label text-[10px] text-[#5c3a56]">
              Critérios de aceite
            </h2>
            <ul className="space-y-1 text-xs font-medium text-[#38243a]">
              {ticket.acceptanceCriteria.map((item, i) => (
                <li key={i} className="flex items-start gap-2">
                  <span className="mt-1.5 h-2 w-2 shrink-0 bg-[#ae4f43]" />
                  <span>{item}</span>
                </li>
              ))}
            </ul>
          </section>

          <section className="space-y-1.5">
            <h2 className="cp-label text-[10px] text-[#5c3a56]">
              Testes públicos de exemplo
            </h2>
            <div className="space-y-2">
              {ticket.publicTests.map((t) => (
                <div key={t.id} className="cp-inset p-2.5">
                  <div className="font-mono text-[11px] font-bold text-[#38243a]">
                    {t.label}
                  </div>
                  <pre className="mt-1 overflow-x-auto whitespace-pre-wrap break-words border border-[#38243a] bg-[#181421] px-2 py-1.5 font-mono text-[11px] text-[#fff3cc]">
                    {t.code}
                  </pre>
                </div>
              ))}
            </div>
          </section>

          <div className="mt-auto border-2 border-dashed border-[#38243a]/40 bg-[#e8bc8f] px-3 py-2 font-mono text-[11px] font-bold text-[#5c3a56]">
            Trava rígida ativa: use os testes locais e as 3 dicas da Helena para avançar no seu próprio ritmo.
          </div>
        </aside>

        {/* Right pane: backlit developer monitor in plum-berry pixel bezel */}
        <div className="flex min-h-0 flex-col gap-3 lg:col-span-7">
          {!engineReady && (
            <div className="border-2 border-[#38243a] bg-[#f6c580] px-3 py-2 text-xs font-bold text-[#38243a] shadow-[3px_3px_0_#211524]">
              {engineStatus === 'error'
                ? 'O motor Python não pôde ser carregado. Use "Tentar novamente" no topo para executar os testes.'
                : 'Aguardando carregamento inicial do motor Python (Pyodide)... Você já pode ler e editar seu código.'}
            </div>
          )}

          <div className="monitor-scroll min-h-[260px] flex-1 overflow-hidden border-[3px] border-[#38243a] bg-[#181421] shadow-[inset_0_2px_0_#694555,4px_4px_0_#211524]">
            <CodeEditor
              value={ticketProgress.draftCode}
              onChange={onChangeCode}
              onRunLocal={handleRunLocal}
            />
          </div>

          <div className="monitor-scroll overflow-hidden border-[3px] border-[#38243a] bg-[#181421] shadow-[4px_4px_0_#211524]">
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
