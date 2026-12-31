import {
  AlertCircle,
  CheckCircle2,
  GitMerge,
  Lightbulb,
  Loader2,
  Sparkles,
  Star,
  Terminal,
  XCircle,
} from 'lucide-react';
import type {
  AdaptedEvaluation,
  PipelineStageStatus,
  TicketDefinition,
  TicketProgress,
} from '../types/domain';

export type ConsoleTab = 'local' | 'pr' | 'hints';

export interface ConsolePanelProps {
  ticket: TicketDefinition;
  ticketProgress: TicketProgress;
  activeTab: ConsoleTab;
  onSelectTab: (tab: ConsoleTab) => void;
  isRunning: boolean;
  pipelinePreview: {
    lint: PipelineStageStatus;
    unit: PipelineStageStatus;
    qa: PipelineStageStatus;
    review: PipelineStageStatus;
  } | null;
  onMergeAndDeploy: () => void;
  onRequestHint: () => void;
}

function StageBadge({ label, status }: { label: string; status: PipelineStageStatus }) {
  const styles: Record<PipelineStageStatus, string> = {
    idle: 'border-[#28303b] bg-[#0d1117] text-[#6e7b88]',
    running: 'border-indigo-500/50 bg-indigo-500/15 text-indigo-200',
    passed: 'border-emerald-500/40 bg-emerald-500/10 text-emerald-300',
    warning: 'border-amber-500/40 bg-amber-500/10 text-amber-200',
    failed: 'border-rose-500/40 bg-rose-500/10 text-rose-300',
  };

  return (
    <div className={`flex items-center gap-2 rounded-md border px-2.5 py-2 text-[11px] font-medium ${styles[status]}`}>
      {status === 'running' ? (
        <Loader2 className="h-3.5 w-3.5 animate-spin" />
      ) : status === 'passed' ? (
        <CheckCircle2 className="h-3.5 w-3.5" />
      ) : status === 'warning' ? (
        <AlertCircle className="h-3.5 w-3.5" />
      ) : status === 'failed' ? (
        <XCircle className="h-3.5 w-3.5" />
      ) : (
        <span className="h-2 w-2 rounded-full bg-[#374151]" />
      )}
      <span className="truncate">{label}</span>
    </div>
  );
}

function renderEvaluationError(ev: AdaptedEvaluation) {
  if (ev.status === 'ok') return null;
  return (
    <div className="rounded-lg border border-rose-500/40 bg-rose-500/10 p-3 text-xs text-rose-200">
      <div className="font-semibold">
        {ev.status === 'timeout'
          ? 'Tempo limite excedido'
          : ev.status === 'syntax_error'
            ? 'Erro de sintaxe'
            : 'Erro em tempo de execução'}
      </div>
      {ev.traceback && (
        <pre className="mt-2 overflow-x-auto rounded bg-[#090d12] p-2.5 font-mono text-[11px] text-rose-200/90">
          {ev.traceback}
        </pre>
      )}
    </div>
  );
}

export function ConsolePanel({
  ticket,
  ticketProgress,
  activeTab,
  onSelectTab,
  isRunning,
  pipelinePreview,
  onMergeAndDeploy,
  onRequestHint,
}: ConsolePanelProps) {
  const ev = ticketProgress.lastEvaluation;
  const pipeline = pipelinePreview ?? ev?.pipeline ?? {
    lint: 'idle',
    unit: 'idle',
    qa: 'idle',
    review: 'idle',
  };

  const canMerge =
    !isRunning &&
    !pipelinePreview &&
    ev?.mode === 'pr' &&
    ev.approved &&
    (ticketProgress.status !== 'production' ||
      (!ticketProgress.cleanCodeEarned && ev.cleanCodeEligible));

  const isCleanUpgrade =
    ticketProgress.status === 'production' &&
    !ticketProgress.cleanCodeEarned &&
    ev?.mode === 'pr' &&
    ev.approved &&
    ev.cleanCodeEligible;

  return (
    <section className="flex min-h-[260px] flex-1 flex-col rounded-lg border border-[#28303b] bg-[#161b22] lg:h-64 lg:min-h-[210px] lg:flex-none">
      <header className="cp-no-scrollbar flex items-center justify-between gap-2 overflow-x-auto border-b border-[#28303b] px-2 sm:px-3">
        <div className="flex shrink-0 items-center gap-1">
          <button
            type="button"
            onClick={() => onSelectTab('local')}
            className={`flex shrink-0 items-center gap-1.5 whitespace-nowrap border-b-2 px-2.5 py-2 text-xs font-medium transition sm:px-3 ${
              activeTab === 'local'
                ? 'border-indigo-400 text-[#e6edf3]'
                : 'border-transparent text-[#9aa6b2] hover:text-[#e6edf3]'
            }`}
          >
            <Terminal className="h-3.5 w-3.5" />
            Testes Locais
          </button>
          <button
            type="button"
            onClick={() => onSelectTab('pr')}
            className={`flex shrink-0 items-center gap-1.5 whitespace-nowrap border-b-2 px-2.5 py-2 text-xs font-medium transition sm:px-3 ${
              activeTab === 'pr'
                ? 'border-indigo-400 text-[#e6edf3]'
                : 'border-transparent text-[#9aa6b2] hover:text-[#e6edf3]'
            }`}
          >
            <GitMerge className="h-3.5 w-3.5" />
            Pull Request / Review
          </button>
          <button
            type="button"
            onClick={() => onSelectTab('hints')}
            className={`flex shrink-0 items-center gap-1.5 whitespace-nowrap border-b-2 px-2.5 py-2 text-xs font-medium transition sm:px-3 ${
              activeTab === 'hints'
                ? 'border-indigo-400 text-[#e6edf3]'
                : 'border-transparent text-[#9aa6b2] hover:text-[#e6edf3]'
            }`}
          >
            <Lightbulb className="h-3.5 w-3.5" />
            Dicas ({ticketProgress.hintsUsed}/3)
          </button>
        </div>

        {ev && !isRunning && !pipelinePreview && (
          <span className="shrink-0 py-1 font-mono text-[10px] text-[#6e7b88]">
            {ev.totalDurationMs.toFixed(0)} ms
          </span>
        )}
      </header>

      <div className="flex-1 space-y-3 overflow-y-auto p-3 text-xs">
        {activeTab === 'local' && (
          <>
            {!ev ? (
              <div className="text-[#6e7b88]">
                Clique em <span className="font-semibold text-[#9aa6b2]">Rodar Testes</span> (ou
                pressione <span className="font-mono text-[#9aa6b2]">Ctrl+Enter</span>) para testar
                sua função nos exemplos públicos.
              </div>
            ) : (
              <>
                {renderEvaluationError(ev)}
                {ev.localTests.length > 0 && (
                  <div className="space-y-1.5">
                    {ev.localTests.map((t) => (
                      <div
                        key={t.id}
                        className={`rounded-md border p-2.5 ${
                          t.passed
                            ? 'border-emerald-500/30 bg-emerald-500/10 text-emerald-200'
                            : 'border-rose-500/35 bg-rose-500/10 text-rose-200'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="flex items-center gap-1.5 font-medium">
                            {t.passed ? (
                              <CheckCircle2 className="h-3.5 w-3.5 text-emerald-400" />
                            ) : (
                              <XCircle className="h-3.5 w-3.5 text-rose-400" />
                            )}
                            {t.label}
                          </span>
                          <span className="font-mono text-[10px] opacity-75">
                            {t.durationMs.toFixed(1)} ms
                          </span>
                        </div>
                        {!t.passed && t.message && (
                          <pre className="mt-1.5 whitespace-pre-wrap font-mono text-[11px] text-rose-100/90">
                            {t.message}
                          </pre>
                        )}
                      </div>
                    ))}
                  </div>
                )}

                {ev.stdout && (
                  <div>
                    <div className="mb-1 text-[10px] font-semibold uppercase tracking-wider text-[#6e7b88]">
                      Saída (stdout)
                    </div>
                    <pre className="overflow-x-auto rounded-md border border-[#28303b] bg-[#090d12] p-2 font-mono text-[11px] text-slate-300">
                      {ev.stdout}
                    </pre>
                  </div>
                )}

                {ev.stderr && (
                  <div>
                    <div className="mb-1 text-[10px] font-semibold uppercase tracking-wider text-rose-400">
                      stderr
                    </div>
                    <pre className="overflow-x-auto rounded-md border border-rose-500/30 bg-[#090d12] p-2 font-mono text-[11px] text-rose-300">
                      {ev.stderr}
                    </pre>
                  </div>
                )}
              </>
            )}
          </>
        )}

        {activeTab === 'pr' && (
          <>
            <div className="grid grid-cols-2 gap-2 lg:grid-cols-4">
              <StageBadge label="1. Lint / AST" status={pipeline.lint} />
              <StageBadge label="2. Testes CI" status={pipeline.unit} />
              <StageBadge label="3. QA (Camila)" status={pipeline.qa} />
              <StageBadge label="4. Review (Helena)" status={pipeline.review} />
            </div>

            {pipelinePreview ? (
              <div className="rounded-md border border-indigo-500/30 bg-indigo-500/10 p-3 text-indigo-200">
                Executando pipeline de CI/CD, bateria de homologação da Camila e Code Review da Helena...
              </div>
            ) : !ev || ev.mode !== 'pr' ? (
              <div className="text-[#6e7b88]">
                Quando os exemplos locais estiverem passando, clique em{' '}
                <span className="font-semibold text-[#9aa6b2]">Abrir PR</span> para acionar o
                pipeline CI, QA oculto e revisão da Helena.
              </div>
            ) : (
              <div className="space-y-3">
                {renderEvaluationError(ev)}

                {ev.blockingComments.length > 0 && (
                  <div className="space-y-1.5">
                    <div className="text-[11px] font-semibold text-rose-300">
                      Alterações solicitadas (bloqueantes)
                    </div>
                    {ev.blockingComments.map((comment) => (
                      <div
                        key={comment.id}
                        className="rounded-md border border-rose-500/35 bg-rose-500/10 px-3 py-2 text-rose-100"
                      >
                        {comment.line ? `[linha ${comment.line}] ` : ''}
                        {comment.message}
                      </div>
                    ))}
                  </div>
                )}

                {ev.qaTests.length > 0 && (
                  <div className="space-y-1.5">
                    <div className="text-[11px] font-semibold text-[#9aa6b2]">
                      Homologação QA — Camila
                    </div>
                    {ev.qaTests.map((t) => (
                      <div
                        key={t.id}
                        className={`rounded-md border px-3 py-2 ${
                          t.passed
                            ? 'border-emerald-500/30 bg-emerald-500/10 text-emerald-200'
                            : 'border-rose-500/35 bg-rose-500/10 text-rose-100'
                        }`}
                      >
                        <div className="flex items-center gap-1.5 font-medium">
                          {t.passed ? (
                            <CheckCircle2 className="h-3.5 w-3.5 text-emerald-400" />
                          ) : (
                            <XCircle className="h-3.5 w-3.5 text-rose-400" />
                          )}
                          <span>{t.label}</span>
                        </div>
                        {!t.passed && (
                          <div className="mt-1 space-y-1 text-[11px] text-rose-100/90">
                            {t.message && <div>{t.message}</div>}
                            {t.expected && (
                              <div className="font-mono">
                                Esperado: {t.expected} | Recebido: {t.actual}
                              </div>
                            )}
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                )}

                {ev.suggestionComments.length > 0 && (
                  <div className="space-y-1.5">
                    <div className="flex items-center gap-1.5 text-[11px] font-semibold text-amber-300">
                      <Sparkles className="h-3.5 w-3.5" />
                      Sugestões não-bloqueantes (Código Limpo +{ticket.cleanCodeBonusXp} XP)
                    </div>
                    {ev.suggestionComments.map((s) => (
                      <div
                        key={s.id}
                        className="rounded-md border border-amber-500/30 bg-amber-500/10 px-3 py-2 text-amber-100"
                      >
                        {s.line ? `[linha ${s.line}] ` : ''}
                        {s.message}
                      </div>
                    ))}
                  </div>
                )}

                {ev.approved && (
                  <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-emerald-500/40 bg-emerald-500/10 p-3">
                    <div className="space-y-0.5 text-emerald-100">
                      <div className="flex items-center gap-1.5 font-semibold">
                        <Star
                          className={`h-4 w-4 ${
                            ev.cleanCodeEligible
                              ? 'fill-emerald-400 text-emerald-400'
                              : 'text-amber-300'
                          }`}
                        />
                        <span>
                          {ev.cleanCodeEligible
                            ? 'PR aprovado com ⭐ Código Limpo!'
                            : 'PR aprovado com comentários'}
                        </span>
                      </div>
                      <p className="text-[11px] text-emerald-100/80">
                        {ticketProgress.status === 'production' && !isCleanUpgrade
                          ? 'Este ticket já está em produção.'
                          : isCleanUpgrade
                            ? `Atualize produção para conquistar +${ticket.cleanCodeBonusXp} XP de Código Limpo.`
                            : 'Pronto para simular deploy Staging → Produção.'}
                      </p>
                    </div>

                    {canMerge && (
                      <button
                        type="button"
                        onClick={onMergeAndDeploy}
                        className="inline-flex items-center gap-1.5 rounded-md bg-emerald-600 px-3.5 py-2 text-xs font-semibold text-white transition hover:bg-emerald-500"
                      >
                        <GitMerge className="h-3.5 w-3.5" />
                        {isCleanUpgrade ? 'Atualizar Produção (Código Limpo)' : 'Merge & Deploy'}
                      </button>
                    )}
                  </div>
                )}
              </div>
            )}
          </>
        )}

        {activeTab === 'hints' && (
          <div className="space-y-2.5">
            {ticketProgress.hintsUsed === 0 ? (
              <p className="text-[#9aa6b2]">
                A Helena liberou até 3 dicas progressivas (direção → estrutura → pseudocódigo),
                sem entregar o código pronto.
              </p>
            ) : (
              ticket.hints.slice(0, ticketProgress.hintsUsed).map((hint, idx) => (
                <div
                  key={idx}
                  className="rounded-md border border-indigo-500/30 bg-indigo-500/10 p-3 text-indigo-100"
                >
                  <div className="mb-1 text-[10px] font-semibold uppercase tracking-wider text-indigo-300">
                    Dica {idx + 1}/3 — Helena (Tech Lead)
                  </div>
                  <p className="whitespace-pre-line leading-relaxed">{hint}</p>
                </div>
              ))
            )}

            {ticketProgress.hintsUsed < 3 ? (
              <button
                type="button"
                onClick={onRequestHint}
                className="inline-flex items-center gap-1.5 rounded-md border border-indigo-500/40 bg-indigo-500/15 px-3 py-1.5 text-xs font-medium text-indigo-200 hover:bg-indigo-500/25"
              >
                <Lightbulb className="h-3.5 w-3.5" />
                Pedir dica ({ticketProgress.hintsUsed}/3)
              </button>
            ) : (
              <p className="text-[11px] text-[#6e7b88]">
                Você já abriu todas as 3 dicas disponíveis para este ticket.
              </p>
            )}
          </div>
        )}
      </div>
    </section>
  );
}
