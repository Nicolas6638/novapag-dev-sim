import { ArrowRight, Hash, X } from 'lucide-react';
import type { TrackDefinition } from '../types/domain';
import type { ChatMessage } from '../core/squadMessages';
import { PixelPortrait } from '../rpg/pixelSprites';

export interface SquadChatProps {
  track: TrackDefinition;
  messages: ChatMessage[];
  activeChannelId: string;
  showDailyBanner: boolean;
  onSelectChannel: (channelId: string) => void;
  onDismissDaily: () => void;
  onOpenTicket: (ticketId: string) => void;
}

export function SquadChat({
  track,
  messages,
  activeChannelId,
  showDailyBanner,
  onSelectChannel,
  onDismissDaily,
  onOpenTicket,
}: SquadChatProps) {
  const activeChannel =
    track.channels.find((c) => c.id === activeChannelId) ?? track.channels[0];
  const channelMessages = messages.filter((m) => m.channelId === activeChannel?.id);

  return (
    <div className="flex h-full min-h-0 flex-col bg-[#f9ce9e] md:flex-row">
      <aside className="flex shrink-0 flex-row gap-1.5 overflow-x-auto border-b-2 border-[#38243a] bg-[#e8bc8f] p-2.5 md:w-52 md:flex-col md:border-r-2 md:border-b-0">
        <div className="cp-label hidden px-2 py-1 text-[10px] text-[#5c3a56] md:block">
          Canais
        </div>
        {track.channels.map((ch) => {
          const isActive = ch.id === activeChannel?.id;
          const count = messages.filter((m) => m.channelId === ch.id).length;
          return (
            <button
              key={ch.id}
              type="button"
              onClick={() => onSelectChannel(ch.id)}
              className={`flex cursor-pointer items-center justify-between gap-2 whitespace-nowrap px-2.5 py-1.5 font-mono text-xs font-bold ${
                isActive ? 'cp-btn-plum' : 'cp-btn'
              }`}
            >
              <span className="flex items-center gap-1.5">
                <Hash className="h-3.5 w-3.5 opacity-80" />
                {ch.label.replace(/^#/, '')}
              </span>
              <span className="text-[10px] opacity-85">{count}</span>
            </button>
          );
        })}
      </aside>

      <div className="flex min-h-0 flex-1 flex-col">
        <header className="border-b-2 border-dashed border-[#38243a]/30 px-4 py-3">
          <div className="cp-title flex items-center gap-2 text-sm text-[#38243a]">
            <Hash className="h-4 w-4 text-[#ae4f43]" />
            <span>{activeChannel?.label.replace(/^#/, '')}</span>
          </div>
          <p className="mt-0.5 text-xs font-semibold text-[#5c3a56]">
            {activeChannel?.topic}
          </p>
        </header>

        {showDailyBanner && (
          <div className="mx-4 mt-3 flex items-start justify-between gap-3 border-2 border-[#38243a] bg-[#e2d4e8] px-3.5 py-2.5 text-xs font-medium text-[#38243a] shadow-[3px_3px_0_#38243a]">
            <div>
              <span className="font-mono font-bold">Daily rápida da squad:</span>{' '}
              puxe o próximo ticket no Quadro, rode os testes locais antes de abrir PR e cheque o
              canal <span className="font-mono font-bold text-[#9b3546]">#incidentes</span> caso apareça alerta P0.
            </div>
            <button
              type="button"
              onClick={onDismissDaily}
              aria-label="Dispensar daily"
              className="cursor-pointer p-0.5 text-[#38243a] hover:bg-[#cbb6d4]"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
        )}

        <div className="flex-1 space-y-3 overflow-y-auto p-4">
          {channelMessages.length === 0 ? (
            <div className="cp-inset p-6 text-center font-mono text-xs text-[#5c3a56]">
              Nenhuma mensagem neste canal ainda. Conforme você avança nos tickets, a squad publica atualizações aqui.
            </div>
          ) : (
            channelMessages.map((msg) => {
              const persona = track.personas.find((p) => p.id === msg.personaId);
              return (
                <article
                  key={msg.id}
                  className={`flex gap-3 p-3.5 ${
                    msg.kind === 'incident'
                      ? 'cp-card border-l-[6px] border-l-[#9b3546] bg-[#ebb5bc]'
                      : 'cp-card border-l-[6px] border-l-[#8b4860]'
                  }`}
                >
                  <PixelPortrait
                    speaker={msg.personaId}
                    mood={msg.kind === 'incident' ? 'alert' : 'neutral'}
                    size={42}
                  />
                  <div className="min-w-0 flex-1 space-y-1.5">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="cp-title text-xs text-[#38243a]">
                        {persona?.name ?? msg.personaId}
                      </span>
                      <span className="border border-[#38243a] bg-[#4c2b44] px-1.5 py-0.5 font-mono text-[10px] font-bold text-[#f6c580]">
                        {persona?.role ?? 'Squad'}
                      </span>
                      <span className="font-mono text-[10px] font-bold text-[#764c67]">
                        {msg.timestampLabel}
                      </span>
                    </div>

                    <p className="whitespace-pre-line text-xs font-medium leading-relaxed text-[#38243a]">
                      {msg.text}
                    </p>

                    {msg.codeBlock && (
                      <pre className="monitor-scroll overflow-x-auto border-2 border-[#38243a] bg-[#181421] p-2.5 font-mono text-[11px] leading-relaxed text-[#fff3cc]">
                        {msg.codeBlock}
                      </pre>
                    )}

                    {msg.ticketId && (
                      <button
                        type="button"
                        onClick={() => onOpenTicket(msg.ticketId!)}
                        className="cp-btn-primary inline-flex cursor-pointer items-center gap-1 px-2.5 py-1 font-mono text-[11px] font-bold"
                      >
                        Abrir {msg.ticketId}
                        <ArrowRight className="h-3 w-3" />
                      </button>
                    )}
                  </div>
                </article>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
}
