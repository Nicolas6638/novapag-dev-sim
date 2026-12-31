import { useState } from 'react';
import {
  Award,
  Brain,
  DatabaseBackup,
  KanbanSquare,
  MessageSquare,
  X,
} from 'lucide-react';
import type {
  LogicProgressState,
  TrackDefinition,
  TrackProgressState,
  TrackRoadmapItem,
} from '../../types/domain';
import type { ChatMessage } from '../../core/squadMessages';
import { getLogicStats } from '../../core/logicSelectors';
import { KanbanBoard } from '../KanbanBoard';
import { SquadChat } from '../SquadChat';
import { CareerAndTracks } from '../CareerAndTracks';

export type TabletTab = 'board' | 'chat' | 'career';

export interface TabletOverlayProps {
  open: boolean;
  track: TrackDefinition;
  progress: TrackProgressState;
  logic: LogicProgressState;
  roadmap: TrackRoadmapItem[];
  messages: ChatMessage[];
  activeChannelId: string;
  showDailyBanner: boolean;
  onClose: () => void;
  onSelectChannel: (channelId: string) => void;
  onDismissDaily: () => void;
  onOpenTicket: (ticketId: string) => void;
  onOpenLogicAcademy: () => void;
  onOpenBackup: () => void;
}

export function TabletOverlay({
  open,
  track,
  progress,
  logic,
  roadmap,
  messages,
  activeChannelId,
  showDailyBanner,
  onClose,
  onSelectChannel,
  onDismissDaily,
  onOpenTicket,
  onOpenLogicAcademy,
  onOpenBackup,
}: TabletOverlayProps) {
  const [tab, setTab] = useState<TabletTab>('board');

  if (!open) return null;

  const logicStats = getLogicStats(logic);
  const openLogic = () => {
    onClose();
    onOpenLogicAcademy();
  };

  return (
    <div
      className="fixed inset-0 z-40 flex items-center justify-center bg-[#211524]/80 p-3 sm:p-5"
      role="dialog"
      aria-modal="true"
      aria-label="Tablet da NovaPag"
    >
      <div className="cp-panel cp-enter flex h-[88vh] w-full max-w-6xl flex-col overflow-hidden">
        <header
          className="flex flex-wrap items-center justify-between gap-2 border-b-[3px] border-[#38243a] bg-[#e8bc8f] px-4 py-2.5"
          style={{
            boxShadow: 'inset 0 2px 0 #fff3cc, inset 0 -2px 0 #bd775e',
          }}
        >
          <div className="flex flex-wrap items-center gap-2">
            <span className="cp-label mr-2 border-2 border-[#38243a] bg-[#4c2b44] px-2 py-1 text-[11px] text-[#f6c580]">
              Tablet NovaPag
            </span>
            <button
              type="button"
              onClick={() => setTab('board')}
              className={`inline-flex cursor-pointer items-center gap-1.5 px-3 py-1.5 font-mono text-xs font-bold ${
                tab === 'board' ? 'cp-btn-plum' : 'cp-btn'
              }`}
            >
              <KanbanSquare className="h-3.5 w-3.5" />
              Quadro de Missões
            </button>
            <button
              type="button"
              onClick={() => setTab('chat')}
              className={`inline-flex cursor-pointer items-center gap-1.5 px-3 py-1.5 font-mono text-xs font-bold ${
                tab === 'chat' ? 'cp-btn-plum' : 'cp-btn'
              }`}
            >
              <MessageSquare className="h-3.5 w-3.5" />
              Diário da Squad
            </button>
            <button
              type="button"
              onClick={() => setTab('career')}
              className={`inline-flex cursor-pointer items-center gap-1.5 px-3 py-1.5 font-mono text-xs font-bold ${
                tab === 'career' ? 'cp-btn-plum' : 'cp-btn'
              }`}
            >
              <Award className="h-3.5 w-3.5" />
              Carreira & Alas
            </button>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={openLogic}
              className="cp-btn inline-flex cursor-pointer items-center gap-1.5 px-2.5 py-1.5 font-mono text-xs font-bold"
            >
              <Brain className="h-3.5 w-3.5 text-[#ae4f43]" />
              Lógica {logicStats.completedCount}/{logicStats.totalCount}
            </button>
            <button
              type="button"
              onClick={onOpenBackup}
              className="cp-btn inline-flex cursor-pointer items-center gap-1.5 px-2.5 py-1.5 font-mono text-xs font-bold"
            >
              <DatabaseBackup className="h-3.5 w-3.5 text-[#6b3e5c]" />
              Backup JSON
            </button>
            <button
              type="button"
              onClick={onClose}
              aria-label="Fechar tablet"
              className="cp-btn inline-flex cursor-pointer items-center gap-1 px-2.5 py-1.5 font-mono text-xs font-bold"
            >
              <X className="h-3.5 w-3.5" />
              Fechar
            </button>
          </div>
        </header>

        <div className="min-h-0 flex-1 overflow-hidden">
          {tab === 'board' && (
            <KanbanBoard
              track={track}
              progress={progress}
              logic={logic}
              onOpenLogicAcademy={openLogic}
              onOpenTicket={(id) => {
                onClose();
                onOpenTicket(id);
              }}
            />
          )}
          {tab === 'chat' && (
            <SquadChat
              track={track}
              messages={messages}
              activeChannelId={activeChannelId}
              showDailyBanner={showDailyBanner}
              onSelectChannel={onSelectChannel}
              onDismissDaily={onDismissDaily}
              onOpenTicket={(id) => {
                onClose();
                onOpenTicket(id);
              }}
            />
          )}
          {tab === 'career' && (
            <CareerAndTracks
              track={track}
              progress={progress}
              logic={logic}
              roadmap={roadmap}
              onOpenLogicAcademy={openLogic}
            />
          )}
        </div>
      </div>
    </div>
  );
}
