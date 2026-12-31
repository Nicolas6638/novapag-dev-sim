import {
  Activity,
  Brain,
  HeartHandshake,
  Home,
  Loader2,
  Navigation,
  RefreshCw,
  Tablet,
  Volume2,
  VolumeX,
  Zap,
} from 'lucide-react';
import type { RankTier } from '../../types/domain';
import type { EngineStatus } from '../../runtime/pythonRunner';

export interface GameHudProps {
  chapterNumber: 0 | 1 | 2 | 3 | 4;
  chapterTitle: string;
  playerName: string;
  rank: RankTier;
  totalXp: number;
  maxXp: number;
  logicCompleted: number;
  logicTotal: number;
  productionHealth: number;
  squadTrust: number;
  objectiveLabel: string;
  objectiveUrgent: boolean;
  canFastTravel: boolean;
  muted: boolean;
  engineStatus: EngineStatus;
  engineErrorMessage?: string;
  onFastTravel: () => void;
  onOpenLogicAcademy: () => void;
  onToggleMute: () => void;
  onOpenTablet: () => void;
  onReturnTitle: () => void;
  onRetryEngine: () => void;
}

export function GameHud({
  chapterNumber,
  chapterTitle,
  playerName,
  rank,
  totalXp,
  maxXp,
  logicCompleted,
  logicTotal,
  productionHealth,
  squadTrust,
  objectiveLabel,
  objectiveUrgent,
  canFastTravel,
  muted,
  engineStatus,
  engineErrorMessage,
  onFastTravel,
  onOpenLogicAcademy,
  onToggleMute,
  onOpenTablet,
  onReturnTitle,
  onRetryEngine,
}: GameHudProps) {
  const xpPercent = Math.min(100, Math.round((totalXp / Math.max(1, maxXp)) * 100));
  const logicPercent = Math.min(
    100,
    Math.round((logicCompleted / Math.max(1, logicTotal)) * 100),
  );
  const logicDone = logicCompleted >= logicTotal && logicTotal > 0;
  const isAlert = productionHealth < 100;

  return (
    <header className="cp-hud-bar cp-safe-top relative z-20 flex flex-wrap items-center justify-between gap-2 px-2.5 py-2 text-xs sm:px-3">
      {/* Chapter & Player */}
      <div className="flex min-w-0 flex-wrap items-center gap-1.5 sm:gap-2.5">
        <div className="flex min-w-0 flex-col">
          <div className="flex items-center gap-1.5">
            <span className="shrink-0 border-2 border-[#38243a] bg-[#4c2b44] px-1.5 py-0.5 font-mono text-[10px] font-bold tracking-wider text-[#f6c580]">
              CAP. {chapterNumber}
            </span>
            <span className="cp-title truncate text-[12px] text-[#38243a] sm:text-[13px]">
              {chapterTitle}
            </span>
          </div>
          <div className="truncate text-[10px] font-semibold text-[#5c3a56] sm:text-[11px]">
            {playerName} •{' '}
            <span className="font-mono font-bold text-[#35614e]">{rank}</span>
          </div>
        </div>

        <div className="cp-inset flex items-center gap-1 px-2 py-1 sm:gap-1.5 sm:px-2.5">
          <Zap className="h-3 w-3 shrink-0 text-[#ae4f43] sm:h-3.5 sm:w-3.5" />
          <div className="flex flex-col">
            <span className="whitespace-nowrap font-mono text-[10px] font-bold text-[#38243a]">
              {totalXp} XP
            </span>
            <div className="hidden h-2 w-16 border border-[#38243a] bg-[#302033] sm:block">
              <div
                className="h-full bg-[#f6c580] transition-all duration-300"
                style={{ width: `${xpPercent}%` }}
              />
            </div>
          </div>
        </div>

        {/* Persistent Barra de Lógica */}
        <button
          type="button"
          onClick={onOpenLogicAcademy}
          title="Abrir Academia de Lógica de Programação"
          className={`flex min-h-[34px] cursor-pointer items-center gap-1.5 px-2 py-1 font-mono text-[10px] font-bold sm:px-2.5 ${
            logicDone
              ? 'cp-btn-success'
              : chapterNumber === 0
                ? 'cp-btn-primary'
                : 'cp-btn'
          }`}
        >
          <Brain className="h-3.5 w-3.5 shrink-0" />
          <div className="flex flex-col items-start">
            <span className="whitespace-nowrap leading-none">
              Lógica {logicCompleted}/{logicTotal}
            </span>
            <div className="mt-1 h-1.5 w-12 border border-[#38243a] bg-[#302033] sm:w-14">
              <div
                className={`h-full transition-all duration-300 ${
                  logicDone ? 'bg-[#cfe3d4]' : 'bg-[#f6c580]'
                }`}
                style={{ width: `${logicPercent}%` }}
              />
            </div>
          </div>
        </button>
      </div>

      {/* Objective + Fast Travel */}
      <div
        className={`order-last flex w-full items-center justify-between gap-2 border-2 border-[#38243a] px-2.5 py-1 shadow-[3px_3px_0_#38243a] md:order-none md:w-auto md:justify-start ${
          objectiveUrgent
            ? 'bg-[#e3a3ab] text-[#38243a]'
            : 'bg-[#fff3cc] text-[#38243a]'
        }`}
      >
        <span className="min-w-0 flex-1 truncate font-mono text-[11px] font-bold md:max-w-[240px]">
          Objetivo: {objectiveLabel}
        </span>
        {canFastTravel && (
          <button
            type="button"
            onClick={onFastTravel}
            className={`inline-flex min-h-[30px] shrink-0 cursor-pointer items-center gap-1 px-2.5 py-0.5 font-mono text-[11px] font-bold ${
              objectiveUrgent ? 'cp-btn-danger' : 'cp-btn-primary'
            }`}
          >
            <Navigation className="h-3 w-3" />
            Ir ⚡
          </button>
        )}
      </div>

      {/* Meters + Controls */}
      <div className="flex items-center gap-1.5 sm:gap-2">
        <div
          className={`hidden items-center gap-1 border-2 border-[#38243a] px-2 py-1 font-mono text-[11px] font-bold sm:flex ${
            isAlert
              ? 'bg-[#9b3546] text-[#fff3cc]'
              : 'bg-[#cfe3d4] text-[#244537]'
          }`}
          title="Saúde de Produção"
        >
          <Activity className="h-3.5 w-3.5" />
          <span>Prod: {productionHealth}%</span>
        </div>

        <div
          className="hidden items-center gap-1 border-2 border-[#38243a] bg-[#e2d4e8] px-2 py-1 font-mono text-[11px] font-bold text-[#38243a] sm:flex"
          title="Confiança da Squad"
        >
          <HeartHandshake className="h-3.5 w-3.5 text-[#6b3e5c]" />
          <span>{squadTrust}</span>
        </div>

        <div
          className={`cp-inset items-center gap-1.5 px-2 py-1 font-mono text-[11px] font-bold ${
            engineStatus === 'error' ? 'flex' : 'hidden xl:flex'
          }`}
          title={engineErrorMessage}
        >
          {engineStatus === 'loading' || engineStatus === 'idle' ? (
            <>
              <Loader2 className="h-3 w-3 animate-spin text-[#ae4f43]" />
              <span className="text-[#5c3a56]">Carregando...</span>
            </>
          ) : engineStatus === 'ready' ? (
            <>
              <span className="h-2 w-2 border border-[#38243a] bg-[#35614e]" />
              <span className="text-[#244537]">Python pronto</span>
            </>
          ) : (
            <button
              type="button"
              onClick={onRetryEngine}
              className="flex cursor-pointer items-center gap-1 text-[#9b3546] hover:underline"
            >
              <RefreshCw className="h-3 w-3" />
              <span className="hidden sm:inline">Tentar novamente</span>
              <span className="sm:hidden">Recarregar</span>
            </button>
          )}
        </div>

        <button
          type="button"
          onClick={onToggleMute}
          aria-label={muted ? 'Ativar som' : 'Silenciar som'}
          className="cp-btn inline-flex min-h-[34px] min-w-[34px] cursor-pointer items-center justify-center p-1.5"
        >
          {muted ? <VolumeX className="h-3.5 w-3.5" /> : <Volume2 className="h-3.5 w-3.5" />}
        </button>

        <button
          type="button"
          onClick={onOpenTablet}
          aria-label="Tablet"
          className="cp-btn inline-flex min-h-[34px] cursor-pointer items-center gap-1.5 px-2 py-1 font-mono text-[11px] font-bold sm:px-2.5"
        >
          <Tablet className="h-3.5 w-3.5 text-[#6b3e5c]" />
          <span className="hidden sm:inline">Tablet</span>
        </button>

        <button
          type="button"
          onClick={onReturnTitle}
          aria-label="Voltar ao início"
          className="cp-btn inline-flex min-h-[34px] min-w-[34px] cursor-pointer items-center justify-center p-1.5"
        >
          <Home className="h-3.5 w-3.5" />
        </button>
      </div>
    </header>
  );
}
