import { useState } from 'react';
import {
  Award,
  DatabaseBackup,
  KanbanSquare,
  MessageSquare,
  X,
} from 'lucide-react';
import type {
  TrackDefinition,
  TrackProgressState,
  TrackRoadmapItem,
} from '../../types/domain';
import type { ChatMessage } from '../../core/squadMessages';
import { KanbanBoard } from '../KanbanBoard';
import { SquadChat } from '../SquadChat';
import { CareerAndTracks } from '../CareerAndTracks';

export type TabletTab = 'board' | 'chat' | 'career';

export interface TabletOverlayProps {
  open: boolean;
  track: TrackDefinition;
  progress: TrackProgressState;
  roadmap: TrackRoadmapItem[];
  messages: ChatMessage[];
  activeChannelId: string;
  showDailyBanner: boolean;
  onClose: () => void;
  onSelectChannel: (channelId: string) => void;
  onDismissDaily: () => void;
  onOpenTicket: (ticketId: string) => void;
  onOpenBackup: () => void;
}

export function TabletOverlay({
  open,
  track,
  progress,
  roadmap,
  messages,
  activeChannelId,
  showDailyBanner,
  onClose,
  onSelectChannel,
  onDismissDaily,
  onOpenTicket,
  onOpenBackup,
}: TabletOverlayProps) {
  const [tab, setTab] = useState<TabletTab>('board');

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-40 flex items-center justify-center bg-[#18100c]/75 p-3 backdrop-blur-[2px] sm:p-5"
      role="dialog"
      aria-modal="true"
      aria-label="Tablet da NovaPag"
    >
      <div className="paper-sheet paper-sheet-enter flex h-[88vh] w-full max-w-6xl flex-col overflow-hidden">
        <header
          className="flex flex-wrap items-center justify-between gap-2 border-b-2 border-[#3e2618]/70 px-4 py-2.5"
          style={{
            backgroundColor: '#e7d6b5',
            backgroundImage: 'var(--paper-fibre)',
          }}
        >
          <div className="flex flex-wrap items-center gap-2">
            <span className="paper-label mr-2 text-xs text-[#9e4b32]">
              Tablet NovaPag
            </span>
            <button
              type="button"
              onClick={() => setTab('board')}
              className={`inline-flex cursor-pointer items-center gap-1.5 px-3 py-1.5 font-paper text-xs font-bold ${
                tab === 'board' ? 'paper-btn-slate' : 'paper-btn'
              }`}
            >
              <KanbanSquare className="h-3.5 w-3.5" />
              Quadro de Missões
            </button>
            <button
              type="button"
              onClick={() => setTab('chat')}
              className={`inline-flex cursor-pointer items-center gap-1.5 px-3 py-1.5 font-paper text-xs font-bold ${
                tab === 'chat' ? 'paper-btn-slate' : 'paper-btn'
              }`}
            >
              <MessageSquare className="h-3.5 w-3.5" />
              Diário da Squad
            </button>
            <button
              type="button"
              onClick={() => setTab('career')}
              className={`inline-flex cursor-pointer items-center gap-1.5 px-3 py-1.5 font-paper text-xs font-bold ${
                tab === 'career' ? 'paper-btn-slate' : 'paper-btn'
              }`}
            >
              <Award className="h-3.5 w-3.5" />
              Carreira & Alas
            </button>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onOpenBackup}
              className="paper-btn inline-flex cursor-pointer items-center gap-1.5 px-2.5 py-1.5 font-paper text-xs font-bold"
            >
              <DatabaseBackup className="h-3.5 w-3.5 text-[#445570]" />
              Backup JSON
            </button>
            <button
              type="button"
              onClick={onClose}
              aria-label="Fechar tablet"
              className="paper-btn inline-flex cursor-pointer items-center gap-1 px-2.5 py-1.5 font-paper text-xs font-bold"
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
              roadmap={roadmap}
            />
          )}
        </div>
      </div>
    </div>
  );
}
