import {
  Activity,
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
  chapterNumber: 1 | 2 | 3 | 4;
  chapterTitle: string;
  playerName: string;
  rank: RankTier;
  totalXp: number;
  maxXp: number;
  productionHealth: number;
  squadTrust: number;
  objectiveLabel: string;
  objectiveUrgent: boolean;
  canFastTravel: boolean;
  muted: boolean;
  engineStatus: EngineStatus;
  engineErrorMessage?: string;
  onFastTravel: () => void;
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
  productionHealth,
  squadTrust,
  objectiveLabel,
  objectiveUrgent,
  canFastTravel,
  muted,
  engineStatus,
  engineErrorMessage,
  onFastTravel,
  onToggleMute,
  onOpenTablet,
  onReturnTitle,
  onRetryEngine,
}: GameHudProps) {
  const xpPercent = Math.min(100, Math.round((totalXp / Math.max(1, maxXp)) * 100));
  const isAlert = productionHealth < 100;

  return (
    <header className="flex flex-wrap items-center justify-between gap-2 border-b border-[#28303b] bg-[#161b22] px-3 py-2 text-xs">
      {/* Chapter & Player */}
      <div className="flex items-center gap-3">
        <div className="flex flex-col">
          <div className="flex items-center gap-1.5">
            <span className="rounded bg-indigo-500/20 px-1.5 py-0.5 text-[10px] font-bold tracking-wider text-indigo-300">
              CAP. {chapterNumber}
            </span>
            <span className="font-semibold text-[#e6edf3]">{chapterTitle}</span>
          </div>
          <div className="text-[11px] text-[#9aa6b2]">
            {playerName} • <span className="text-emerald-300">{rank}</span>
          </div>
        </div>

        <div className="hidden items-center gap-1.5 rounded-md border border-[#28303b] bg-[#0d1117] px-2 py-1 sm:flex">
          <Zap className="h-3.5 w-3.5 text-amber-400" />
          <div className="flex flex-col">
            <span className="text-[10px] font-semibold text-[#e6edf3]">{totalXp} XP</span>
            <div className="h-1 w-16 overflow-hidden rounded-full bg-[#28303b]">
              <div
                className="h-full bg-gradient-to-r from-indigo-500 to-emerald-400"
                style={{ width: `${xpPercent}%` }}
              />
            </div>
          </div>
        </div>
      </div>

      {/* Objective + Fast Travel */}
      <div
        className={`flex items-center gap-2 rounded-lg border px-2.5 py-1 ${
          objectiveUrgent
            ? 'border-rose-500/60 bg-rose-500/15 text-rose-200'
            : 'border-amber-500/40 bg-amber-500/10 text-amber-100'
        }`}
      >
        <span className="max-w-[230px] truncate text-[11px] font-medium">
          Objetivo: {objectiveLabel}
        </span>
        {canFastTravel && (
          <button
            type="button"
            onClick={onFastTravel}
            className={`inline-flex items-center gap-1 rounded px-2 py-0.5 text-[11px] font-bold transition ${
              objectiveUrgent
                ? 'bg-rose-500 text-white hover:bg-rose-400'
                : 'bg-amber-400 text-slate-950 hover:bg-amber-300'
            }`}
          >
            <Navigation className="h-3 w-3" />
            Ir ⚡
          </button>
        )}
      </div>

      {/* Meters + Controls */}
      <div className="flex flex-wrap items-center gap-2">
        <div
          className={`flex items-center gap-1 rounded-md border px-2 py-1 text-[11px] font-medium ${
            isAlert
              ? 'border-rose-500/50 bg-rose-500/15 text-rose-200'
              : 'border-[#28303b] bg-[#0d1117] text-emerald-300'
          }`}
          title="Saúde de Produção"
        >
          <Activity className="h-3.5 w-3.5" />
          <span>Prod: {productionHealth}%</span>
        </div>

        <div
          className="flex items-center gap-1 rounded-md border border-[#28303b] bg-[#0d1117] px-2 py-1 text-[11px] font-medium text-sky-300"
          title="Confiança da Squad"
        >
          <HeartHandshake className="h-3.5 w-3.5" />
          <span>{squadTrust}</span>
        </div>

        <div
          className="hidden items-center gap-1.5 rounded-md border border-[#28303b] bg-[#0d1117] px-2 py-1 text-[11px] xl:flex"
          title={engineErrorMessage}
        >
          {engineStatus === 'loading' || engineStatus === 'idle' ? (
            <>
              <Loader2 className="h-3 w-3 animate-spin text-amber-400" />
              <span className="text-[#9aa6b2]">Carregando...</span>
            </>
          ) : engineStatus === 'ready' ? (
            <>
              <span className="h-2 w-2 rounded-full bg-emerald-400" />
              <span className="text-emerald-300">Python pronto</span>
            </>
          ) : (
            <button
              type="button"
              onClick={onRetryEngine}
              className="flex items-center gap-1 text-rose-300 hover:text-rose-200"
            >
              <RefreshCw className="h-3 w-3" />
              Tentar novamente
            </button>
          )}
        </div>

        <button
          type="button"
          onClick={onToggleMute}
          aria-label={muted ? 'Ativar som' : 'Silenciar som'}
          className="rounded-md border border-[#28303b] bg-[#0d1117] p-1.5 text-[#9aa6b2] hover:text-[#e6edf3]"
        >
          {muted ? <VolumeX className="h-3.5 w-3.5" /> : <Volume2 className="h-3.5 w-3.5" />}
        </button>

        <button
          type="button"
          onClick={onOpenTablet}
          className="inline-flex items-center gap-1.5 rounded-md border border-[#28303b] bg-[#0d1117] px-2.5 py-1 text-[11px] font-medium text-[#e6edf3] hover:border-indigo-500/50"
        >
          <Tablet className="h-3.5 w-3.5 text-indigo-400" />
          Tablet
        </button>

        <button
          type="button"
          onClick={onReturnTitle}
          aria-label="Voltar ao início"
          className="rounded-md border border-[#28303b] bg-[#0d1117] p-1.5 text-[#9aa6b2] hover:text-[#e6edf3]"
        >
          <Home className="h-3.5 w-3.5" />
        </button>
      </div>
    </header>
  );
}
