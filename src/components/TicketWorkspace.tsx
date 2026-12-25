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
    <div className="flex h-full min-h-0 flex-col overflow-hidden bg-[#0d1117]">
      <header className="flex flex-wrap items-center justify-between gap-2 border-b border-[#28303b] bg-[#161b22] px-4 py-2">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={onBackToBoard}
            className="inline-flex items-center gap-1 rounded-md border border-[#28303b] bg-[#0d1117] px-2 py-1 text-xs text-[#9aa6b2] hover:text-[#e6edf3]"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Quadro
          </button>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <span className="font-mono text-xs font-semibold text-indigo-300">
                {ticket.id}
              </span>
              <h1 className="text-sm font-semibold text-[#e6edf3]">{ticket.title}</h1>
              {ticketProgress.status === 'production' && (
                <span className="inline-flex items-center gap-1 rounded bg-emerald-500/15 px-1.5 py-0.5 text-[10px] font-medium text-emerald-300">
                  <CheckCircle2 className="h-3 w-3" />
                  Em produção
                </span>
              )}
              {ticketProgress.cleanCodeEarned && (
                <span className="inline-flex items-center gap-1 rounded bg-emerald-500/15 px-1.5 py-0.5 text-[10px] font-medium text-emerald-300">
                  <Star className="h-3 w-3 fill-emerald-400 text-emerald-400" />
                  Código Limpo
                </span>
              )}
            </div>
            <div className="text-[11px] text-[#6e7b88]">
              Sprint {ticket.sprintNumber} · {ticket.tier} · {ticket.topic} · Rascunho salvo automaticamente
            </div>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={handleRequestHint}
            disabled={ticketProgress.hintsUsed >= 3}
            className="inline-flex items-center gap-1.5 rounded-md border border-[#28303b] bg-[#0d1117] px-2.5 py-1.5 text-xs font-medium text-[#9aa6b2] transition hover:border-indigo-500/40 hover:text-indigo-200 disabled:cursor-not-allowed disabled:opacity-50"
          >
            <Lightbulb className="h-3.5 w-3.5" />
            Pedir dica ({ticketProgress.hintsUsed}/3)
          </button>

          <button
            type="button"
            onClick={onResetCode}
            title="Restaurar código inicial"
            className="inline-flex items-center gap-1 rounded-md border border-[#28303b] bg-[#0d1117] px-2.5 py-1.5 text-xs text-[#9aa6b2] hover:text-[#e6edf3]"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            Restaurar
          </button>

          <button
            type="button"
            onClick={handleRunLocal}
            disabled={!engineReady || isRunning}
            className="inline-flex items-center gap-1.5 rounded-md border border-[#374151] bg-[#1f2630] px-3 py-1.5 text-xs font-medium text-[#e6edf3] transition hover:bg-[#2a3340] disabled:cursor-not-allowed disabled:opacity-50"
          >
            {isRunning && !pipelinePreview ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
            ) : (
              <Play className="h-3.5 w-3.5 text-emerald-400" />
            )}
            Rodar Testes
          </button>

          <button
            type="button"
            onClick={handleOpenPr}
            disabled={!engineReady || isRunning}
            className="inline-flex items-center gap-1.5 rounded-md bg-indigo-600 px-3 py-1.5 text-xs font-semibold text-white transition hover:bg-indigo-500 disabled:cursor-not-allowed disabled:opacity-50"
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
        {/* Left pane: specification */}
        <aside className="flex min-h-0 flex-col gap-3 overflow-y-auto rounded-lg border border-[#28303b] bg-[#161b22] p-4 lg:col-span-5">
          {ticketProgress.status === 'production' && !ticketProgress.cleanCodeEarned && (
            <div className="rounded-md border border-sky-500/30 bg-sky-500/10 px-3 py-2 text-xs text-sky-200">
              Você já entregou este ticket! Refatore seguindo as sugestões da Helena e abra novo PR
              para conquistar a estrela <strong>Código Limpo</strong> (+{ticket.cleanCodeBonusXp} XP).
            </div>
          )}

          {ticket.type === 'incident' && ticket.incidentAlert && (
            <div className="rounded-lg border border-rose-500/40 bg-rose-500/10 p-3 text-xs text-rose-100">
              <div className="flex items-center gap-1.5 font-semibold text-rose-200">
                <AlertTriangle className="h-4 w-4 text-rose-400" />
                Alerta P0 — Produção
              </div>
              <p className="mt-1 leading-relaxed">{ticket.incidentAlert}</p>
              {ticket.stackTrace && (
                <pre className="mt-2 overflow-x-auto rounded bg-[#090d12] p-2.5 font-mono text-[11px] text-rose-200/90">
                  {ticket.stackTrace}
                </pre>
              )}
            </div>
          )}

          <section className="space-y-1">
            <h2 className="text-[11px] font-semibold uppercase tracking-wider text-emerald-400">
              Contexto de negócio
            </h2>
            <p className="text-xs leading-relaxed text-[#e6edf3]/90">{ticket.businessContext}</p>
          </section>

          <section className="space-y-1">
            <h2 className="text-[11px] font-semibold uppercase tracking-wider text-indigo-400">
              Especificação técnica (Helena — Tech Lead)
            </h2>
            <p className="text-xs leading-relaxed text-[#e6edf3]/90">{ticket.techBrief}</p>
            <pre className="mt-2 overflow-x-auto rounded-md border border-[#28303b] bg-[#090d12] px-3 py-2 font-mono text-[11px] text-indigo-200">
              {ticket.signature}
            </pre>
          </section>

          <section className="space-y-1.5">
            <h2 className="text-[11px] font-semibold uppercase tracking-wider text-[#9aa6b2]">
              Critérios de aceite
            </h2>
            <ul className="space-y-1 text-xs text-[#e6edf3]/85">
              {ticket.acceptanceCriteria.map((item, i) => (
                <li key={i} className="flex items-start gap-2">
                  <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-indigo-400" />
                  <span>{item}</span>
                </li>
              ))}
            </ul>
          </section>

          <section className="space-y-1.5">
            <h2 className="text-[11px] font-semibold uppercase tracking-wider text-[#9aa6b2]">
              Testes públicos de exemplo
            </h2>
            <div className="space-y-2">
              {ticket.publicTests.map((t) => (
                <div
                  key={t.id}
                  className="rounded-md border border-[#28303b] bg-[#0d1117] p-2.5"
                >
                  <div className="text-[11px] font-medium text-[#e6edf3]">{t.label}</div>
                  <pre className="mt-1 overflow-x-auto font-mono text-[11px] text-slate-300">
                    {t.code}
                  </pre>
                </div>
              ))}
            </div>
          </section>

          <div className="mt-auto rounded-md border border-[#28303b] bg-[#0d1117] px-3 py-2 text-[11px] text-[#6e7b88]">
            Trava rígida ativa: use os testes locais e as 3 dicas da Helena para avançar no seu próprio ritmo.
          </div>
        </aside>

        {/* Right pane: editor + console */}
        <div className="flex min-h-0 flex-col gap-3 lg:col-span-7">
          {!engineReady && (
            <div className="rounded-md border border-amber-500/30 bg-amber-500/10 px-3 py-2 text-xs text-amber-200">
              {engineStatus === 'error'
                ? 'O motor Python não pôde ser carregado. Use "Tentar novamente" no topo para executar os testes.'
                : 'Aguardando carregamento inicial do motor Python (Pyodide)... Você já pode ler e editar seu código.'}
            </div>
          )}

          <div className="min-h-[260px] flex-1">
            <CodeEditor
              value={ticketProgress.draftCode}
              onChange={onChangeCode}
              onRunLocal={handleRunLocal}
            />
          </div>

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
  );
}
