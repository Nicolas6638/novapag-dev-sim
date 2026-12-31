import { useEffect, useState } from 'react';
import {
  ArrowRight,
  Brain,
  CheckCircle2,
  Code2,
  Lightbulb,
  Loader2,
  Lock,
  Play,
  RotateCcw,
  SkipForward,
  Sparkles,
  X,
  XCircle,
} from 'lucide-react';
import { LOGIC_PHASES } from '../../data/logic/logicPhases';
import {
  getLogicStats,
  isInternshipUnlocked,
  isLogicAcademyComplete,
  isLogicPhaseUnlocked,
} from '../../core/logicSelectors';
import type { LogicProgressState } from '../../types/logic';
import type { RawEvaluationResponse } from '../../types/domain';
import type { EngineStatus } from '../../runtime/pythonRunner';
import { PixelPortrait } from '../../rpg/pixelSprites';
import { CodeEditor } from '../CodeEditor';
import { InlineCodeText } from '../InlineCodeText';

export interface LogicAcademyModalProps {
  open: boolean;
  logic: LogicProgressState;
  engineStatus: EngineStatus;
  isRunning: boolean;
  activePhaseId: string;
  evaluation: RawEvaluationResponse | null;
  onSelectPhase: (phaseId: string) => void;
  onSolveReasoning: (phaseId: string) => void;
  onChangeCode: (phaseId: string, code: string) => void;
  onResetCode: (phaseId: string) => void;
  onRequestHint: (phaseId: string) => void;
  onVerifyCode: (phaseId: string) => void;
  onSkipToInternship: () => void;
  onClose: () => void;
}

const OPTION_LETTERS = ['A', 'B', 'C', 'D'];

export function LogicAcademyModal({
  open,
  logic,
  engineStatus,
  isRunning,
  activePhaseId,
  evaluation,
  onSelectPhase,
  onSolveReasoning,
  onChangeCode,
  onResetCode,
  onRequestHint,
  onVerifyCode,
  onSkipToInternship,
  onClose,
}: LogicAcademyModalProps) {
  const [selectedOptionId, setSelectedOptionId] = useState<string | null>(null);
  const [mobileTab, setMobileTab] = useState<'reasoning' | 'code'>('reasoning');

  useEffect(() => {
    setSelectedOptionId(null);
    setMobileTab('reasoning');
  }, [activePhaseId, open]);

  if (!open) return null;

  const phaseIndex = Math.max(
    0,
    LOGIC_PHASES.findIndex((p) => p.id === activePhaseId),
  );
  const phase = LOGIC_PHASES[phaseIndex] ?? LOGIC_PHASES[0];
  const nextPhase = LOGIC_PHASES[phaseIndex + 1] ?? null;

  const stats = getLogicStats(logic);
  const internshipUnlocked = isInternshipUnlocked(logic);
  const academyComplete = isLogicAcademyComplete(logic);
  const reasoningSolved = logic.reasoningSolvedIds.includes(phase.id);
  const phaseCompleted = logic.completedPhaseIds.includes(phase.id);
  const draftCode = logic.drafts[phase.id] ?? phase.codeChallenge.starterCode;
  const hintsUsed = logic.hintsUsed[phase.id] ?? 0;
  const engineReady = engineStatus === 'ready';

  const selectedOption =
    phase.reasoning.options.find((opt) => opt.id === selectedOptionId) ?? null;
  const correctOption =
    phase.reasoning.options.find((opt) => opt.id === phase.reasoning.correctOptionId) ??
    null;

  // Dynamic Helena reaction
  let helenaMood: 'neutral' | 'happy' | 'alert' | 'thinking' = 'neutral';
  let helenaText = `Fase ${phase.order}/6 (${phase.title}): resolva primeiro o desafio de raciocínio para liberar o mini-código!`;

  if (phaseCompleted) {
    helenaMood = 'happy';
    helenaText = academyComplete
      ? 'Parabéns! Você zerou a Academia de Lógica! O Capítulo 1 (Estagiário) está liberado.'
      : `Mandou bem na fase ${phase.order}! Pode avançar para a próxima ou revisar seu código.`;
  } else if (isRunning) {
    helenaMood = 'thinking';
    helenaText = 'Executando seu código Python no navegador e conferindo os testes...';
  } else if (evaluation && (evaluation.status !== 'ok' || evaluation.tests.some((t) => !t.passed))) {
    helenaMood = 'alert';
    helenaText = 'Quase lá! Confira o retorno dos testes aqui embaixo — se precisar, peça uma dica.';
  } else if (reasoningSolved) {
    helenaMood = 'happy';
    helenaText = 'Raciocínio destravado! Agora complete a função curta em Python e clique em Verificar Código.';
  } else if (selectedOption && selectedOption.id !== phase.reasoning.correctOptionId) {
    helenaMood = 'thinking';
    helenaText = 'Boa tentativa! Leia a explicação da alternativa e tente outra opção.';
  }

  const handleOptionClick = (optionId: string) => {
    setSelectedOptionId(optionId);
    if (optionId === phase.reasoning.correctOptionId) {
      onSolveReasoning(phase.id);
    }
  };

  return (
    <div
      className="fixed inset-0 z-40 flex h-dvh flex-col bg-[#302033]"
      role="dialog"
      aria-modal="true"
      aria-label="Academia de Lógica de Programação"
    >
      {/* Top Barra de Lógica Header */}
      <header className="cp-hud-bar cp-safe-top shrink-0 px-3 py-2 sm:px-4 sm:py-2.5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex min-w-0 flex-wrap items-center gap-2 sm:gap-3">
            <div className="flex items-center gap-1.5 sm:gap-2">
              <span className="shrink-0 border-2 border-[#38243a] bg-[#4c2b44] px-1.5 py-0.5 font-mono text-[10px] font-bold tracking-wider text-[#f6c580] sm:px-2">
                CAP. 0
              </span>
              <h1 className="cp-title flex items-center gap-1.5 text-sm text-[#38243a] sm:text-base">
                <Brain className="h-4 w-4 shrink-0 text-[#ae4f43]" />
                <span>Academia de Lógica</span>
              </h1>
            </div>

            {/* Progress bar */}
            <div className="cp-inset flex items-center gap-1.5 px-2 py-1 sm:gap-2 sm:px-2.5">
              <span className="whitespace-nowrap font-mono text-[10px] font-bold text-[#38243a] sm:text-[11px]">
                Lógica {stats.completedCount}/{stats.totalCount}
              </span>
              <div className="h-2 w-16 border-2 border-[#38243a] bg-[#302033] sm:h-2.5 sm:w-32">
                <div
                  className={`h-full transition-all duration-300 ${
                    academyComplete ? 'bg-[#35614e]' : 'bg-[#f6c580]'
                  }`}
                  style={{ width: `${stats.percent}%` }}
                />
              </div>
              <span className="whitespace-nowrap font-mono text-[10px] font-bold text-[#35614e]">
                {stats.logicXp}/{stats.maxLogicXp} XP
              </span>
            </div>
          </div>

          <div className="flex items-center gap-1.5 sm:gap-2">
            {!internshipUnlocked && (
              <button
                type="button"
                onClick={onSkipToInternship}
                aria-label="Pular para Estagiário"
                className="cp-btn inline-flex min-h-[34px] cursor-pointer items-center gap-1 px-2 py-1 font-mono text-[11px] font-bold text-[#5c3a56] sm:gap-1.5 sm:px-2.5 sm:py-1.5"
              >
                <SkipForward className="h-3.5 w-3.5 shrink-0" />
                <span>
                  Pular<span className="hidden sm:inline"> para Estagiário</span>
                </span>
              </button>
            )}
            <button
              type="button"
              onClick={onClose}
              aria-label="Voltar ao Escritório"
              className="cp-btn inline-flex min-h-[34px] cursor-pointer items-center gap-1 px-2.5 py-1 font-mono text-[11px] font-bold sm:gap-1.5 sm:px-3 sm:py-1.5 sm:text-xs"
            >
              <X className="h-3.5 w-3.5 shrink-0" />
              <span>
                Voltar<span className="hidden sm:inline"> ao Escritório</span>
              </span>
            </button>
          </div>
        </div>

        {/* 6 Phase Step Pills (horizontal rail on mobile/tablet, wrapped on desktop) */}
        <nav
          aria-label="Fases de lógica"
          className="cp-no-scrollbar mt-2 flex flex-nowrap items-center gap-1.5 overflow-x-auto pb-0.5 lg:mt-2.5 lg:flex-wrap lg:overflow-visible lg:pb-0"
        >
          {LOGIC_PHASES.map((item) => {
            const unlocked = isLogicPhaseUnlocked(item.id, logic);
            const done = logic.completedPhaseIds.includes(item.id);
            const isCurrent = item.id === phase.id;

            return (
              <button
                key={item.id}
                type="button"
                disabled={!unlocked}
                onClick={() => onSelectPhase(item.id)}
                className={`inline-flex min-h-[32px] shrink-0 items-center gap-1.5 px-2.5 py-1 font-mono text-[11px] font-bold ${
                  !unlocked
                    ? 'cursor-not-allowed border-2 border-[#38243a]/35 bg-[#e8bc8f]/70 text-[#764c67] opacity-65'
                    : isCurrent
                      ? 'cp-btn-primary cursor-pointer'
                      : done
                        ? 'cp-btn-success cursor-pointer'
                        : 'cp-btn cursor-pointer'
                }`}
              >
                {!unlocked ? (
                  <Lock className="h-3 w-3 shrink-0" />
                ) : done ? (
                  <CheckCircle2 className="h-3 w-3 shrink-0" />
                ) : (
                  <span className="text-[10px] opacity-80">{item.order}.</span>
                )}
                <span className="whitespace-nowrap">{item.title}</span>
              </button>
            );
          })}
        </nav>
      </header>

      {/* Helena feedback strip */}
      <div className="flex shrink-0 items-center gap-2.5 border-b-2 border-[#38243a] bg-[#f5d7b0] px-3 py-1.5 sm:gap-3 sm:px-4">
        <div className="shrink-0">
          <PixelPortrait speaker="helena" mood={helenaMood} size={32} />
        </div>
        <p className="min-w-0 text-[11px] font-semibold leading-snug text-[#38243a] sm:text-xs">
          <span className="font-mono font-bold text-[#ae4f43]">Helena</span>
          <span className="mx-1.5 text-[#8b4860]">•</span>
          {helenaText}
        </p>
      </div>

      {/* Mobile / Tablet 2-tab switcher (hidden on desktop PC) */}
      <div
        role="tablist"
        aria-label="Etapas da fase de lógica"
        className="flex shrink-0 gap-2 border-b-2 border-[#38243a] bg-[#e8bc8f] px-3 py-2 lg:hidden"
      >
        <button
          type="button"
          role="tab"
          aria-selected={mobileTab === 'reasoning'}
          onClick={() => setMobileTab('reasoning')}
          className={`flex min-h-[36px] flex-1 cursor-pointer items-center justify-center gap-1.5 px-2.5 py-1.5 font-mono text-[11px] font-bold ${
            mobileTab === 'reasoning' ? 'cp-btn-plum' : 'cp-btn'
          }`}
        >
          <Brain className="h-3.5 w-3.5 shrink-0" />
          <span className="truncate">1. Conceito &amp; Raciocínio</span>
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={mobileTab === 'code'}
          onClick={() => setMobileTab('code')}
          className={`flex min-h-[36px] flex-1 cursor-pointer items-center justify-center gap-1.5 px-2.5 py-1.5 font-mono text-[11px] font-bold ${
            mobileTab === 'code' ? 'cp-btn-plum' : 'cp-btn'
          }`}
        >
          {!reasoningSolved ? (
            <Lock className="h-3.5 w-3.5 shrink-0" />
          ) : phaseCompleted ? (
            <CheckCircle2 className="h-3.5 w-3.5 shrink-0" />
          ) : (
            <Code2 className="h-3.5 w-3.5 shrink-0" />
          )}
          <span className="truncate">2. Código Python</span>
        </button>
      </div>

      {/* Main 2-column body (CSS-switched on < lg, side-by-side on >= lg) */}
      <div className="cp-safe-bottom grid min-h-0 flex-1 grid-cols-1 gap-3 overflow-y-auto p-3 lg:grid-cols-2 lg:overflow-hidden lg:p-4">
        {/* Left Column: Concept + Etapa 1 Reasoning Puzzle */}
        <section
          className={`${
            mobileTab === 'reasoning' ? 'flex' : 'hidden lg:flex'
          } min-h-0 flex-col gap-3 lg:overflow-y-auto lg:pr-1`}
        >
          {/* Concept Card */}
          <div className="cp-card shrink-0 p-3.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="font-mono text-[10px] font-bold uppercase tracking-wider text-[#6b3e5c]">
                {phase.id} • {phase.topic}
              </span>
              <span className="border border-[#38243a] bg-[#f6c580] px-1.5 py-0.5 font-mono text-[10px] font-bold text-[#38243a]">
                +{phase.xp} XP
              </span>
            </div>
            <h2 className="cp-title mt-1 text-base text-[#38243a]">
              {phase.conceptTitle}
            </h2>
            <p className="mt-1.5 text-xs font-medium leading-relaxed text-[#5c3a56]">
              <InlineCodeText text={phase.conceptSummary} />
            </p>
            <pre className="monitor-scroll mt-2.5 overflow-x-auto border-2 border-[#38243a] bg-[#181421] px-3 py-2 font-mono text-[11px] leading-relaxed text-[#f6c580]">
              <code>{phase.conceptExample}</code>
            </pre>
          </div>

          {/* Etapa 1: Desafio de Raciocínio */}
          <div className="cp-panel shrink-0 p-3.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="inline-flex items-center gap-1.5 font-mono text-xs font-bold text-[#38243a]">
                <Brain className="h-4 w-4 text-[#ae4f43]" />
                Etapa 1 · Desafio de Raciocínio
              </span>
              <span
                className={`border border-[#38243a] px-2 py-0.5 font-mono text-[10px] font-bold ${
                  reasoningSolved
                    ? 'bg-[#35614e] text-[#fff3cc]'
                    : 'bg-[#e2d4e8] text-[#38243a]'
                }`}
              >
                {reasoningSolved
                  ? 'Concluída'
                  : phase.reasoning.kind === 'predict_output'
                    ? 'Prever Saída'
                    : 'Achar o Bug'}
              </span>
            </div>

            <p className="mt-2 text-xs font-semibold leading-relaxed text-[#38243a]">
              <InlineCodeText text={phase.reasoning.prompt} />
            </p>

            <pre className="monitor-scroll mt-2 overflow-x-auto border-2 border-[#38243a] bg-[#181421] px-3 py-2.5 font-mono text-xs leading-relaxed text-[#fff3cc]">
              <code>{phase.reasoning.codeSnippet}</code>
            </pre>

            <div className="mt-3 flex flex-col gap-2">
              {phase.reasoning.options.map((opt, idx) => {
                const isCorrect = opt.id === phase.reasoning.correctOptionId;
                const isSelected = selectedOptionId === opt.id;
                const showAsCorrect = reasoningSolved && isCorrect;
                const showAsWrong = isSelected && !isCorrect;

                return (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => handleOptionClick(opt.id)}
                    className={`flex min-h-[40px] cursor-pointer items-start gap-2.5 border-2 border-[#38243a] px-3 py-2 text-left text-xs font-bold transition ${
                      showAsCorrect
                        ? 'bg-[#cfe3d4] text-[#244537] shadow-[2px_2px_0_#244537]'
                        : showAsWrong
                          ? 'bg-[#e3a3ab] text-[#4a1c26] shadow-[2px_2px_0_#9b3546]'
                          : 'bg-[#fff3cc] text-[#38243a] shadow-[2px_2px_0_#38243a] hover:bg-[#ffd1ad]'
                    }`}
                  >
                    <span
                      className={`mt-0.5 inline-flex h-5 w-5 shrink-0 items-center justify-center border border-[#38243a] font-mono text-[10px] font-bold ${
                        showAsCorrect
                          ? 'bg-[#35614e] text-[#fff3cc]'
                          : showAsWrong
                            ? 'bg-[#9b3546] text-[#fff3cc]'
                            : 'bg-[#e8bc8f] text-[#38243a]'
                      }`}
                    >
                      {OPTION_LETTERS[idx] ?? opt.id.toUpperCase()}
                    </span>
                    <span className="flex-1 leading-snug">
                      <InlineCodeText text={opt.label} />
                    </span>
                    {showAsCorrect && (
                      <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#35614e]" />
                    )}
                    {showAsWrong && (
                      <XCircle className="mt-0.5 h-4 w-4 shrink-0 text-[#9b3546]" />
                    )}
                  </button>
                );
              })}
            </div>

            {selectedOption && !reasoningSolved && (
              <div className="mt-3 border-2 border-[#9b3546] bg-[#f8d7dc] px-3 py-2 text-xs font-medium leading-relaxed text-[#4a1c26]">
                <strong className="font-mono text-[11px] uppercase">Por que não? </strong>
                <InlineCodeText text={selectedOption.feedback} />
              </div>
            )}

            {reasoningSolved && correctOption && (
              <div className="mt-3 border-2 border-[#35614e] bg-[#cfe3d4] px-3 py-2.5 text-xs font-medium leading-relaxed text-[#244537]">
                <div className="flex items-center gap-1.5 font-mono text-[11px] font-bold uppercase">
                  <CheckCircle2 className="h-3.5 w-3.5" />
                  Raciocínio confirmado!
                </div>
                <p className="mt-1">
                  <InlineCodeText text={correctOption.feedback} />
                </p>
                <p className="mt-1 border-t border-[#35614e]/30 pt-1 text-[11px]">
                  <strong>Guarde esta ideia:</strong>{' '}
                  <InlineCodeText text={phase.reasoning.takeaway} />
                </p>
                <button
                  type="button"
                  onClick={() => setMobileTab('code')}
                  className="cp-btn-primary mt-2.5 inline-flex min-h-[38px] w-full cursor-pointer items-center justify-center gap-1.5 px-3 py-2 font-mono text-xs font-bold lg:hidden"
                >
                  Ir para Etapa 2 · Código →
                </button>
              </div>
            )}
          </div>
        </section>

        {/* Right Column: Etapa 2 Mini-Código Python */}
        <section
          className={`${
            mobileTab === 'code' ? 'flex' : 'hidden lg:flex'
          } min-h-0 flex-col gap-3 lg:overflow-y-auto lg:pl-1`}
        >
          {!reasoningSolved ? (
            <div className="cp-panel flex h-full min-h-[260px] flex-col items-center justify-center gap-3 p-6 text-center">
              <div className="flex h-12 w-12 items-center justify-center border-2 border-[#38243a] bg-[#e8bc8f] shadow-[3px_3px_0_#38243a]">
                <Lock className="h-6 w-6 text-[#6b3e5c]" />
              </div>
              <h2 className="cp-title text-lg text-[#38243a]">
                Etapa 2 · Mini-Código Python
              </h2>
              <p className="max-w-sm text-xs font-medium leading-relaxed text-[#5c3a56]">
                Resolva primeiro o <strong>Desafio de Raciocínio</strong> na Etapa 1 para destravar o editor. Assim seu cérebro já chega aquecido na hora de digitar!
              </p>
              <button
                type="button"
                onClick={() => setMobileTab('reasoning')}
                className="cp-btn-plum mt-1 inline-flex cursor-pointer items-center gap-1.5 px-3.5 py-2 font-mono text-xs font-bold lg:hidden"
              >
                Voltar para Etapa 1
              </button>
            </div>
          ) : (
            <div className="cp-panel flex shrink-0 flex-col gap-3 p-3.5">
              <div className="flex shrink-0 flex-wrap items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 font-mono text-xs font-bold text-[#38243a]">
                  <Code2 className="h-4 w-4 text-[#35614e]" />
                  Etapa 2 · Mini-Código Python
                </span>
                <span className="border border-[#38243a] bg-[#cfe3d4] px-2 py-0.5 font-mono text-[10px] font-bold text-[#244537]">
                  Sem PR • Feedback imediato
                </span>
              </div>

              <p className="shrink-0 text-xs font-semibold leading-relaxed text-[#38243a]">
                <InlineCodeText text={phase.codeChallenge.prompt} />
              </p>

              <div className="cp-inset shrink-0 overflow-x-auto px-2.5 py-1.5 font-mono text-[11px] font-bold text-[#4c2b44]">
                {phase.codeChallenge.signature}
              </div>

              {/* Editor controls */}
              <div className="flex shrink-0 flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap items-center gap-1.5">
                  <button
                    type="button"
                    disabled={hintsUsed >= 2}
                    onClick={() => onRequestHint(phase.id)}
                    className="cp-btn inline-flex min-h-[34px] cursor-pointer items-center gap-1 px-2.5 py-1 font-mono text-[11px] font-bold disabled:opacity-50"
                  >
                    <Lightbulb className="h-3.5 w-3.5 text-[#ae4f43]" />
                    Ver dica ({hintsUsed}/2)
                  </button>
                  <button
                    type="button"
                    onClick={() => onResetCode(phase.id)}
                    className="cp-btn inline-flex min-h-[34px] cursor-pointer items-center gap-1 px-2.5 py-1 font-mono text-[11px] font-bold"
                  >
                    <RotateCcw className="h-3 w-3" />
                    Resetar
                  </button>
                </div>

                <button
                  type="button"
                  disabled={!engineReady || isRunning}
                  onClick={() => onVerifyCode(phase.id)}
                  className="cp-btn-success inline-flex min-h-[36px] cursor-pointer items-center gap-1.5 px-3.5 py-1.5 font-mono text-xs font-bold"
                >
                  {isRunning ? (
                    <>
                      <Loader2 className="h-3.5 w-3.5 animate-spin" />
                      Verificando...
                    </>
                  ) : !engineReady ? (
                    <>
                      <Loader2 className="h-3.5 w-3.5 animate-spin" />
                      Carregando Python...
                    </>
                  ) : (
                    <>
                      <Play className="h-3.5 w-3.5 fill-current" />
                      Verificar Código
                    </>
                  )}
                </button>
              </div>

              {hintsUsed > 0 && (
                <div className="shrink-0 space-y-1.5 border-2 border-[#38243a] bg-[#fff3cc] p-2.5 text-xs text-[#38243a]">
                  {phase.codeChallenge.hints.slice(0, hintsUsed).map((hint, idx) => (
                    <div key={hint} className="leading-snug">
                      <span className="font-mono text-[10px] font-bold text-[#ae4f43]">
                        Dica {idx + 1}/2:
                      </span>{' '}
                      <InlineCodeText text={hint} />
                    </div>
                  ))}
                </div>
              )}

              {/* CodeMirror Editor */}
              <div className="h-[220px] shrink-0 overflow-hidden sm:h-[240px]">
                <CodeEditor
                  value={draftCode}
                  onChange={(code) => onChangeCode(phase.id, code)}
                  onRunLocal={() => {
                    if (engineReady && !isRunning) {
                      onVerifyCode(phase.id);
                    }
                  }}
                />
              </div>

              {/* Phase Completed Celebration Banner */}
              {phaseCompleted && (
                <div className="flex flex-wrap items-center justify-between gap-2 border-2 border-[#38243a] bg-[#cfe3d4] p-3 shadow-[3px_3px_0_#35614e]">
                  <div className="flex items-center gap-2 text-xs font-bold text-[#244537]">
                    <Sparkles className="h-4 w-4 shrink-0 text-[#ae4f43]" />
                    <span>
                      +{phase.xp} XP • Fase {phase.id} concluída!
                    </span>
                  </div>
                  {academyComplete ? (
                    <button
                      type="button"
                      onClick={onClose}
                      className="cp-btn-primary inline-flex cursor-pointer items-center gap-1.5 px-3 py-1.5 font-mono text-xs font-bold"
                    >
                      Concluir Cap. 0 &amp; Entrar no Estágio
                      <ArrowRight className="h-3.5 w-3.5" />
                    </button>
                  ) : nextPhase ? (
                    <button
                      type="button"
                      onClick={() => onSelectPhase(nextPhase.id)}
                      className="cp-btn-primary inline-flex cursor-pointer items-center gap-1.5 px-3 py-1.5 font-mono text-xs font-bold"
                    >
                      Próxima Fase →
                    </button>
                  ) : null}
                </div>
              )}

              {/* Evaluation Output / Tests */}
              <div className="cp-inset p-2.5">
                <div className="font-mono text-[10px] font-bold uppercase tracking-wider text-[#5c3a56]">
                  Testes de Verificação ({phase.codeChallenge.tests.length})
                </div>

                {evaluation && evaluation.status !== 'ok' && evaluation.traceback && (
                  <pre className="monitor-scroll mt-2 max-h-28 overflow-auto border-2 border-[#9b3546] bg-[#181421] p-2 font-mono text-[11px] text-[#f8a5b1]">
                    {evaluation.traceback}
                  </pre>
                )}

                {evaluation && evaluation.stdout.trim() && (
                  <pre className="monitor-scroll mt-2 max-h-20 overflow-auto border border-[#38243a] bg-[#181421] p-2 font-mono text-[11px] text-[#cfe3d4]">
                    {evaluation.stdout}
                  </pre>
                )}

                <div className="mt-2 flex flex-col gap-1.5">
                  {phase.codeChallenge.tests.map((testSpec) => {
                    const outcome = evaluation?.tests.find((t) => t.id === testSpec.id);
                    const passed = outcome?.passed === true;
                    const failed = outcome?.passed === false;

                    return (
                      <div
                        key={testSpec.id}
                        className={`flex flex-col gap-0.5 border-2 px-2.5 py-1.5 text-[11px] ${
                          passed
                            ? 'border-[#35614e] bg-[#cfe3d4] text-[#244537]'
                            : failed
                              ? 'border-[#9b3546] bg-[#f8d7dc] text-[#4a1c26]'
                              : 'border-[#38243a]/30 bg-[#f5d7b0] text-[#5c3a56]'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2 font-bold">
                          <span className="flex items-center gap-1.5">
                            {passed ? (
                              <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-[#35614e]" />
                            ) : failed ? (
                              <XCircle className="h-3.5 w-3.5 shrink-0 text-[#9b3546]" />
                            ) : (
                              <span className="h-2 w-2 shrink-0 border border-[#38243a] bg-[#fff3cc]" />
                            )}
                            {testSpec.label}
                          </span>
                          <span className="font-mono text-[10px] opacity-80">
                            {testSpec.scenario}
                          </span>
                        </div>
                        {failed && (
                          <div className="pl-5 font-mono text-[10px]">
                            {outcome?.message ||
                              `Esperado: ${outcome?.expected ?? '?'} | Retornou: ${outcome?.actual ?? '?'}`}
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
