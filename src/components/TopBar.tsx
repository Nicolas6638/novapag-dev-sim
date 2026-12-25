import {
  AlertTriangle,
  DatabaseBackup,
  Loader2,
  RefreshCw,
  TerminalSquare,
  Zap,
} from 'lucide-react';
import type { RankTier, TicketDefinition } from '../types/domain';
import type { EngineStatus } from '../runtime/pythonRunner';

export interface TopBarProps {
  trackTitle: string;
  sprintNumber: 1 | 2 | 3 | 4;
  rank: RankTier;
  totalXp: number;
  maxXp: number;
  activeIncident: TicketDefinition | null;
  engineStatus: EngineStatus;
  engineErrorMessage?: string;
  onRetryEngine: () => void;
  onOpenBackup: () => void;
  onOpenIncident: (ticketId: string) => void;
}

export function TopBar({
  trackTitle,
  sprintNumber,
  rank,
  totalXp,
  maxXp,
  activeIncident,
  engineStatus,
  engineErrorMessage,
  onRetryEngine,
  onOpenBackup,
  onOpenIncident,
}: TopBarProps) {
  const xpPercent = Math.min(100, Math.round((totalXp / Math.max(1, maxXp)) * 100));

  return (
    <header className="flex flex-wrap items-center justify-between gap-3 border-b border-[#28303b] bg-[#161b22] px-4 py-2.5">
      <div className="flex items-center gap-3">
        <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-indigo-500/20 text-indigo-400 ring-1 ring-indigo-500/40">
          <TerminalSquare className="h-4 w-4" />
        </div>
        <div>
          <div className="flex items-center gap-2">
            <span className="text-sm font-semibold tracking-tight text-[#e6edf3]">
              NovaPag
            </span>
            <span className="rounded bg-[#28303b] px-1.5 py-0.5 text-[11px] font-medium text-[#9aa6b2]">
              {trackTitle}
            </span>
          </div>
          <div className="text-[11px] text-[#6e7b88]">
            Sprint {sprintNumber} de 4 • Cargo: <span className="text-[#9aa6b2]">{rank}</span>
          </div>
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-3">
        {activeIncident && (
          <button
            type="button"
            onClick={() => onOpenIncident(activeIncident.id)}
            className="flex items-center gap-1.5 rounded-md border border-rose-500/50 bg-rose-500/15 px-2.5 py-1 text-xs font-medium text-rose-300 transition hover:bg-rose-500/25"
          >
            <AlertTriangle className="h-3.5 w-3.5" />
            <span>Incidente P0: {activeIncident.id}</span>
          </button>
        )}

        <div className="flex items-center gap-2 rounded-md border border-[#28303b] bg-[#0d1117] px-2.5 py-1">
          <Zap className="h-3.5 w-3.5 text-amber-400" />
          <div className="flex flex-col">
            <div className="flex items-center justify-between gap-2 text-[11px]">
              <span className="font-medium text-[#e6edf3]">{totalXp} XP</span>
              <span className="text-[#6e7b88]">{xpPercent}%</span>
            </div>
            <div className="h-1 w-24 overflow-hidden rounded-full bg-[#28303b]">
              <div
                className="h-full bg-gradient-to-r from-indigo-500 to-emerald-400 transition-all duration-300"
                style={{ width: `${xpPercent}%` }}
              />
            </div>
          </div>
        </div>

        <div
          className="flex items-center gap-2 rounded-md border border-[#28303b] bg-[#0d1117] px-2.5 py-1.5 text-xs"
          title={engineErrorMessage}
        >
          {engineStatus === 'loading' || engineStatus === 'idle' ? (
            <>
              <Loader2 className="h-3.5 w-3.5 animate-spin text-amber-400" />
              <span className="text-[#9aa6b2]">Carregando Python...</span>
            </>
          ) : engineStatus === 'ready' ? (
            <>
              <span className="h-2 w-2 rounded-full bg-emerald-400" />
              <span className="text-emerald-300">Python pronto</span>
            </>
          ) : (
            <div className="flex items-center gap-2">
              <span className="h-2 w-2 rounded-full bg-rose-500" />
              <span className="text-rose-300">Erro no motor Python</span>
              <button
                type="button"
                onClick={onRetryEngine}
                className="flex items-center gap-1 rounded bg-rose-500/20 px-1.5 py-0.5 text-[11px] font-medium text-rose-200 hover:bg-rose-500/30"
              >
                <RefreshCw className="h-3 w-3" />
                Tentar novamente
              </button>
            </div>
          )}
        </div>

        <button
          type="button"
          onClick={onOpenBackup}
          className="flex items-center gap-1.5 rounded-md border border-[#28303b] bg-[#0d1117] px-2.5 py-1.5 text-xs font-medium text-[#9aa6b2] transition hover:border-[#374151] hover:text-[#e6edf3]"
        >
          <DatabaseBackup className="h-3.5 w-3.5" />
          <span>Backup</span>
        </button>
      </div>
    </header>
  );
}
