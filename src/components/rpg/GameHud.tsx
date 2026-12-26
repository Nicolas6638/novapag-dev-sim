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
    <header className="paper-ribbon-top relative z-20 flex flex-wrap items-center justify-between gap-2 px-3 py-2 text-xs">
      {/* Chapter & Player stamp */}
      <div className="flex items-center gap-3">
        <div className="flex flex-col">
          <div className="flex items-center gap-1.5">
            <span className="rounded-[3px] border border-[#3e2618]/70 bg-[#445570] px-1.5 py-0.5 font-paper text-[10px] font-bold tracking-widest text-[#fbf6ea] shadow-[1px_1px_0_rgba(62,38,24,0.4)]">
              CAP. {chapterNumber}
            </span>
            <span className="font-paper text-[13px] font-bold text-[#3e2618]">
              {chapterTitle}
            </span>
          </div>
          <div className="text-[11px] font-medium text-[#664935]">
            {playerName} •{' '}
            <span className="font-paper font-bold text-[#557252]">{rank}</span>
          </div>
        </div>

        <div className="paper-card-inset hidden items-center gap-1.5 px-2.5 py-1 sm:flex">
          <Zap className="h-3.5 w-3.5 text-[#b37421]" />
          <div className="flex flex-col">
            <span className="font-paper text-[10px] font-bold text-[#3e2618]">
              {totalXp} XP
            </span>
            <div className="h-1.5 w-16 overflow-hidden rounded-[2px] border border-[#3e2618]/35 bg-[#efe0c2]">
              <div
                className="h-full bg-[#557252] transition-all duration-300"
                style={{ width: `${xpPercent}%` }}
              />
            </div>
          </div>
        </div>
      </div>

      {/* Objective ticket + terracotta stamp button */}
      <div
        className={`flex items-center gap-2 rounded-[5px] border px-2.5 py-1 shadow-[1px_2px_0_rgba(62,38,24,0.28)] ${
          objectiveUrgent
            ? 'border-[#8f2d36] bg-[#edd1cd] text-[#6d1f26]'
            : 'border-[#3e2618]/65 bg-[#f4ead6] text-[#3e2618]'
        }`}
        style={{ backgroundImage: 'var(--paper-fibre)' }}
      >
        <span className="max-w-[240px] truncate font-paper text-[11px] font-bold">
          Objetivo: {objectiveLabel}
        </span>
        {canFastTravel && (
          <button
            type="button"
            onClick={onFastTravel}
            className={`inline-flex cursor-pointer items-center gap-1 px-2.5 py-0.5 font-paper text-[11px] font-bold ${
              objectiveUrgent
                ? 'rounded-[3px] border border-[#5f1c23] bg-[#a53c48] text-[#fbf6ea] shadow-[1px_2px_0_#5f1c23] hover:bg-[#91313c]'
                : 'paper-btn-primary'
            }`}
          >
            <Navigation className="h-3 w-3" />
            Ir ⚡
          </button>
        )}
      </div>

      {/* Meters + Paper Controls */}
      <div className="flex flex-wrap items-center gap-2">
        <div
          className={`flex items-center gap-1 rounded-[4px] border px-2 py-1 text-[11px] font-bold ${
            isAlert
              ? 'border-[#8f2d36] bg-[#edd1cd] text-[#7c232c]'
              : 'border-[#3e2618]/45 bg-[#dfe6d8] text-[#3b5638]'
          }`}
          title="Saúde de Produção"
        >
          <Activity className="h-3.5 w-3.5" />
          <span>Prod: {productionHealth}%</span>
        </div>

        <div
          className="flex items-center gap-1 rounded-[4px] border border-[#3e2618]/45 bg-[#dde4ec] px-2 py-1 text-[11px] font-bold text-[#334663]"
          title="Confiança da Squad"
        >
          <HeartHandshake className="h-3.5 w-3.5" />
          <span>{squadTrust}</span>
        </div>

        <div
          className="paper-card-inset hidden items-center gap-1.5 px-2.5 py-1 text-[11px] font-semibold xl:flex"
          title={engineErrorMessage}
        >
          {engineStatus === 'loading' || engineStatus === 'idle' ? (
            <>
              <Loader2 className="h-3 w-3 animate-spin text-[#b37421]" />
              <span className="text-[#664935]">Carregando...</span>
            </>
          ) : engineStatus === 'ready' ? (
            <>
              <span className="h-2 w-2 rounded-full bg-[#557252] ring-1 ring-[#3e2618]/40" />
              <span className="text-[#3b5638]">Python pronto</span>
            </>
          ) : (
            <button
              type="button"
              onClick={onRetryEngine}
              className="flex cursor-pointer items-center gap-1 text-[#8f2d36] hover:underline"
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
          className="paper-btn cursor-pointer p-1.5"
        >
          {muted ? <VolumeX className="h-3.5 w-3.5" /> : <Volume2 className="h-3.5 w-3.5" />}
        </button>

        <button
          type="button"
          onClick={onOpenTablet}
          className="paper-btn inline-flex cursor-pointer items-center gap-1.5 px-2.5 py-1 font-paper text-[11px] font-bold"
        >
          <Tablet className="h-3.5 w-3.5 text-[#445570]" />
          Tablet
        </button>

        <button
          type="button"
          onClick={onReturnTitle}
          aria-label="Voltar ao início"
          className="paper-btn cursor-pointer p-1.5"
        >
          <Home className="h-3.5 w-3.5" />
        </button>
      </div>
    </header>
  );
}
