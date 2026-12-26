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
    <div
      className="flex h-full min-h-0 flex-col md:flex-row"
      style={{
        backgroundColor: '#efe0c2',
        backgroundImage: 'var(--paper-fibre)',
      }}
    >
      <aside
        className="flex shrink-0 flex-row gap-1.5 overflow-x-auto border-b border-[#3e2618]/25 p-2.5 md:w-52 md:flex-col md:border-r md:border-b-0"
        style={{
          backgroundColor: '#e7d6b5',
          backgroundImage: 'var(--paper-fibre)',
        }}
      >
        <div className="paper-label hidden px-2 py-1 text-[10px] text-[#7d614b] md:block">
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
              className={`flex cursor-pointer items-center justify-between gap-2 whitespace-nowrap px-2.5 py-1.5 text-xs font-bold ${
                isActive ? 'paper-btn-slate' : 'paper-btn'
              }`}
            >
              <span className="flex items-center gap-1.5">
                <Hash className="h-3.5 w-3.5 opacity-75" />
                {ch.label.replace(/^#/, '')}
              </span>
              <span className="text-[10px] opacity-80">{count}</span>
            </button>
          );
        })}
      </aside>

      <div className="flex min-h-0 flex-1 flex-col">
        <header className="border-b border-dashed border-[#3e2618]/25 px-4 py-3">
          <div className="flex items-center gap-2 font-paper text-sm font-bold text-[#3e2618]">
            <Hash className="h-4 w-4 text-[#9e4b32]" />
            <span>{activeChannel?.label.replace(/^#/, '')}</span>
          </div>
          <p className="mt-0.5 text-xs text-[#664935]">{activeChannel?.topic}</p>
        </header>

        {showDailyBanner && (
          <div className="mx-4 mt-3 flex items-start justify-between gap-3 rounded-[5px] border border-[#445570]/45 bg-[#dde4ec] px-3.5 py-2.5 text-xs text-[#2b3b54]">
            <div>
              <span className="font-paper font-bold">Daily rápida da squad:</span>{' '}
              puxe o próximo ticket no Quadro, rode os testes locais antes de abrir PR e cheque o
              canal <span className="font-mono font-semibold text-[#9e4b32]">#incidentes</span> caso apareça alerta P0.
            </div>
            <button
              type="button"
              onClick={onDismissDaily}
              aria-label="Dispensar daily"
              className="cursor-pointer rounded p-0.5 text-[#3e2618] hover:bg-[#c8d3df]"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
        )}

        <div className="flex-1 space-y-3 overflow-y-auto p-4">
          {channelMessages.length === 0 ? (
            <div className="paper-card-inset p-6 text-center font-paper text-xs italic text-[#7d614b]">
              Nenhuma mensagem neste canal ainda. Conforme você avança nos tickets, a squad publica atualizações aqui.
            </div>
          ) : (
            channelMessages.map((msg) => {
              const persona = track.personas.find((p) => p.id === msg.personaId);
              return (
                <article
                  key={msg.id}
                  className={`flex gap-3 rounded-[5px] p-3.5 ${
                    msg.kind === 'incident'
                      ? 'paper-card border-l-4 border-l-[#a53c48] bg-[#f4dad6]'
                      : 'paper-card'
                  }`}
                >
                  <PixelPortrait speaker={msg.personaId} mood={msg.kind === 'incident' ? 'alert' : 'neutral'} size={42} />
                  <div className="min-w-0 flex-1 space-y-1.5">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-paper text-xs font-bold text-[#3e2618]">
                        {persona?.name ?? msg.personaId}
                      </span>
                      <span className="rounded-[3px] border border-[#3e2618]/25 bg-[#e7d6b5] px-1.5 py-0.5 text-[10px] font-semibold text-[#664935]">
                        {persona?.role ?? 'Squad'}
                      </span>
                      <span className="text-[10px] text-[#7d614b]">{msg.timestampLabel}</span>
                    </div>

                    <p className="whitespace-pre-line text-xs leading-relaxed text-[#3e2618]">
                      {msg.text}
                    </p>

                    {msg.codeBlock && (
                      <pre className="monitor-scroll overflow-x-auto rounded-[4px] border border-[#3e2618]/50 bg-[#141a24] p-2.5 font-mono text-[11px] leading-relaxed text-[#e6edf3]">
                        {msg.codeBlock}
                      </pre>
                    )}

                    {msg.ticketId && (
                      <button
                        type="button"
                        onClick={() => onOpenTicket(msg.ticketId!)}
                        className="paper-btn-primary inline-flex cursor-pointer items-center gap-1 px-2.5 py-1 font-paper text-[11px] font-bold"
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
