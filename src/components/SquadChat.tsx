import { ArrowRight, Hash, X } from 'lucide-react';
import type { TrackDefinition } from '../types/domain';
import type { ChatMessage } from '../core/squadMessages';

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
    <div className="flex h-full min-h-0 flex-col md:flex-row">
      <aside className="flex shrink-0 flex-row gap-1 overflow-x-auto border-b border-[#28303b] bg-[#161b22]/80 p-2 md:w-52 md:flex-col md:border-r md:border-b-0">
        <div className="hidden px-2 py-1.5 text-[11px] font-semibold uppercase tracking-wider text-[#6e7b88] md:block">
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
              className={`flex items-center justify-between gap-2 whitespace-nowrap rounded-md px-2.5 py-1.5 text-xs font-medium transition ${
                isActive
                  ? 'bg-[#1f2630] text-[#e6edf3]'
                  : 'text-[#9aa6b2] hover:bg-[#1f2630]/60 hover:text-[#e6edf3]'
              }`}
            >
              <span className="flex items-center gap-1.5">
                <Hash className="h-3.5 w-3.5 text-[#6e7b88]" />
                {ch.label.replace(/^#/, '')}
              </span>
              <span className="text-[10px] text-[#6e7b88]">{count}</span>
            </button>
          );
        })}
      </aside>

      <div className="flex min-h-0 flex-1 flex-col bg-[#0d1117]">
        <header className="border-b border-[#28303b] px-4 py-3">
          <div className="flex items-center gap-2 text-sm font-semibold text-[#e6edf3]">
            <Hash className="h-4 w-4 text-[#6e7b88]" />
            <span>{activeChannel?.label.replace(/^#/, '')}</span>
          </div>
          <p className="mt-0.5 text-xs text-[#6e7b88]">{activeChannel?.topic}</p>
        </header>

        {showDailyBanner && (
          <div className="mx-4 mt-3 flex items-start justify-between gap-3 rounded-lg border border-indigo-500/30 bg-indigo-500/10 px-3.5 py-2.5 text-xs text-indigo-100">
            <div>
              <span className="font-semibold text-indigo-200">Daily rápida da squad:</span>{' '}
              puxe o próximo ticket no Quadro, rode os testes locais antes de abrir PR e cheque o
              canal <span className="font-mono text-indigo-300">#incidentes</span> caso apareça alerta P0.
            </div>
            <button
              type="button"
              onClick={onDismissDaily}
              aria-label="Dispensar daily"
              className="rounded p-0.5 text-indigo-300 hover:bg-indigo-500/20"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
        )}

        <div className="flex-1 space-y-3 overflow-y-auto p-4">
          {channelMessages.length === 0 ? (
            <div className="rounded-lg border border-dashed border-[#28303b] p-6 text-center text-xs text-[#6e7b88]">
              Nenhuma mensagem neste canal ainda. Conforme você avança nos tickets, a squad publica atualizações aqui.
            </div>
          ) : (
            channelMessages.map((msg) => {
              const persona = track.personas.find((p) => p.id === msg.personaId);
              return (
                <article
                  key={msg.id}
                  className={`flex gap-3 rounded-lg border p-3.5 ${
                    msg.kind === 'incident'
                      ? 'border-rose-500/40 bg-rose-500/10'
                      : 'border-[#28303b] bg-[#161b22]'
                  }`}
                >
                  <div
                    className="flex h-8 w-8 shrink-0 items-center justify-center rounded-md text-xs font-bold text-white"
                    style={{ backgroundColor: persona?.accent ?? '#4b5563' }}
                  >
                    {persona?.initials ?? 'NP'}
                  </div>
                  <div className="min-w-0 flex-1 space-y-1.5">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-xs font-semibold text-[#e6edf3]">
                        {persona?.name ?? msg.personaId}
                      </span>
                      <span className="rounded bg-[#0d1117] px-1.5 py-0.5 text-[10px] font-medium text-[#9aa6b2]">
                        {persona?.role ?? 'Squad'}
                      </span>
                      <span className="text-[10px] text-[#6e7b88]">{msg.timestampLabel}</span>
                    </div>

                    <p className="whitespace-pre-line text-xs leading-relaxed text-[#e6edf3]/90">
                      {msg.text}
                    </p>

                    {msg.codeBlock && (
                      <pre className="overflow-x-auto rounded-md border border-[#28303b] bg-[#090d12] p-2.5 font-mono text-[11px] leading-relaxed text-slate-300">
                        {msg.codeBlock}
                      </pre>
                    )}

                    {msg.ticketId && (
                      <button
                        type="button"
                        onClick={() => onOpenTicket(msg.ticketId!)}
                        className="inline-flex items-center gap-1 rounded border border-indigo-500/40 bg-indigo-500/15 px-2 py-1 text-[11px] font-medium text-indigo-200 transition hover:bg-indigo-500/25"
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
