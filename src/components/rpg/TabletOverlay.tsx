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
      className="fixed inset-0 z-40 flex items-center justify-center bg-black/75 p-3 backdrop-blur-sm sm:p-5"
      role="dialog"
      aria-modal="true"
      aria-label="Tablet da NovaPag"
    >
      <div className="flex h-[88vh] w-full max-w-6xl flex-col overflow-hidden rounded-2xl border-2 border-[#374151] bg-[#0d1117] shadow-2xl">
        <header className="flex flex-wrap items-center justify-between gap-2 border-b border-[#28303b] bg-[#161b22] px-4 py-2.5">
          <div className="flex items-center gap-1.5">
            <span className="mr-2 font-mono text-xs font-bold uppercase tracking-wider text-indigo-300">
              Tablet NovaPag
            </span>
            <button
              type="button"
              onClick={() => setTab('board')}
              className={`inline-flex items-center gap-1.5 rounded-md px-2.5 py-1.5 text-xs font-medium transition ${
                tab === 'board'
                  ? 'bg-indigo-500/20 text-indigo-200 ring-1 ring-indigo-500/40'
                  : 'text-[#9aa6b2] hover:text-white'
              }`}
            >
              <KanbanSquare className="h-3.5 w-3.5" />
              Quadro de Missões
            </button>
            <button
              type="button"
              onClick={() => setTab('chat')}
              className={`inline-flex items-center gap-1.5 rounded-md px-2.5 py-1.5 text-xs font-medium transition ${
                tab === 'chat'
                  ? 'bg-indigo-500/20 text-indigo-200 ring-1 ring-indigo-500/40'
                  : 'text-[#9aa6b2] hover:text-white'
              }`}
            >
              <MessageSquare className="h-3.5 w-3.5" />
              Diário da Squad
            </button>
            <button
              type="button"
              onClick={() => setTab('career')}
              className={`inline-flex items-center gap-1.5 rounded-md px-2.5 py-1.5 text-xs font-medium transition ${
                tab === 'career'
                  ? 'bg-indigo-500/20 text-indigo-200 ring-1 ring-indigo-500/40'
                  : 'text-[#9aa6b2] hover:text-white'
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
              className="inline-flex items-center gap-1.5 rounded-md border border-[#28303b] bg-[#0d1117] px-2.5 py-1.5 text-xs text-[#9aa6b2] hover:text-white"
            >
              <DatabaseBackup className="h-3.5 w-3.5" />
              Backup JSON
            </button>
            <button
              type="button"
              onClick={onClose}
              aria-label="Fechar tablet"
              className="inline-flex items-center gap-1 rounded-md border border-[#28303b] bg-[#0d1117] px-2.5 py-1.5 text-xs text-[#9aa6b2] hover:text-white"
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
