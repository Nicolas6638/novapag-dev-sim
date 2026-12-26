import { useState } from 'react';
import { DatabaseBackup, Play, Sparkles, TerminalSquare } from 'lucide-react';
import type { AvatarId } from '../../types/rpg';
import { AVATAR_PALETTES, PixelPortrait } from '../../rpg/pixelSprites';

export interface TitleScreenProps {
  hasSavedProgress: boolean;
  savedPlayerName: string;
  savedRank: string;
  savedCompleted: number;
  savedTotal: number;
  onContinue: () => void;
  onStartNew: (playerName: string, avatarId: AvatarId) => void;
  onOpenBackup: () => void;
}

const AVATAR_IDS: AvatarId[] = ['dev_cyan', 'dev_amber', 'dev_violet', 'dev_emerald'];

export function TitleScreen({
  hasSavedProgress,
  savedPlayerName,
  savedRank,
  savedCompleted,
  savedTotal,
  onContinue,
  onStartNew,
  onOpenBackup,
}: TitleScreenProps) {
  const [creating, setCreating] = useState(!hasSavedProgress);
  const [playerName, setPlayerName] = useState(savedPlayerName || 'Dev');
  const [avatarId, setAvatarId] = useState<AvatarId>('dev_cyan');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onStartNew(playerName.trim() || 'Dev', avatarId);
  };

  return (
    <div
      className="relative flex h-full min-h-screen w-full flex-col items-center justify-center overflow-hidden p-5 sm:p-8"
      style={{
        background:
          'radial-gradient(circle at 50% 38%, #3c2b21 0%, #241914 68%, #18100c 100%)',
      }}
    >
      {/* Subtle architectural cutting-mat grid lines on the desk surround */}
      <div
        className="pointer-events-none absolute inset-0 opacity-15"
        style={{
          backgroundImage:
            'linear-gradient(to right, #c8ab82 1px, transparent 1px), linear-gradient(to bottom, #c8ab82 1px, transparent 1px)',
          backgroundSize: '36px 36px',
        }}
      />

      {/* Pop-up album cover card */}
      <div className="paper-sheet paper-atlas-frame paper-sheet-enter relative z-10 flex w-full max-w-2xl flex-col items-center overflow-hidden">
        {/* Torn colored paper header band (like paper-ui.jpg) */}
        <div
          className="paper-torn-strip flex w-full items-center justify-center gap-2 px-6 pt-4 pb-6 text-[#fbf6ea]"
          style={{
            backgroundColor: '#3f7371',
            backgroundImage: 'var(--paper-fibre)',
          }}
        >
          <TerminalSquare className="h-3.5 w-3.5 text-[#ffc45a]" />
          <span className="paper-label text-[11px]">
            RPG 2D em Papel • Programação Python
          </span>
        </div>

        <div className="flex w-full flex-col items-center gap-5 px-7 pt-2 pb-8 sm:px-10">
          <div className="flex flex-col items-center gap-2 text-center">
            <h1 className="font-paper text-3xl font-bold tracking-tight text-[#3e2618] sm:text-4xl">
              NovaPag: <span className="text-[#9e4b32]">Código em Produção</span>
            </h1>
            <p className="max-w-lg text-sm leading-relaxed text-[#664935]">
              Explore o escritório em diorama de papel, converse com a squad, enfrente incidentes P0 na Sala de Servidores e evolua de{' '}
              <strong className="text-[#3e2618]">Estagiário</strong> a{' '}
              <strong className="text-[#3e2618]">Sênior</strong> escrevendo Python de verdade no navegador.
            </p>
          </div>

          {/* Squad paper puppet lineup */}
          <div className="paper-card-inset flex items-center gap-4 px-5 py-3">
            {(['helena', 'rafael', 'camila', 'diego'] as const).map((p) => (
              <div key={p} className="flex flex-col items-center gap-1">
                <PixelPortrait speaker={p} mood="happy" size={48} />
                <span className="font-paper text-[10px] font-bold capitalize tracking-wide text-[#3e2618]">
                  {p}
                </span>
              </div>
            ))}
          </div>

          {!creating && hasSavedProgress ? (
            <div className="flex w-full max-w-md flex-col gap-3">
              <button
                type="button"
                onClick={onContinue}
                className="paper-btn-sage flex w-full cursor-pointer items-center justify-center gap-2 px-5 py-3 font-paper text-sm font-bold tracking-wide"
              >
                <Play className="h-4 w-4 fill-current" />
                Continuar Campanha ({savedPlayerName} · {savedRank} · {savedCompleted}/{savedTotal})
              </button>
              <button
                type="button"
                onClick={() => setCreating(true)}
                className="paper-btn w-full cursor-pointer px-5 py-2.5 font-paper text-sm font-bold tracking-wide"
              >
                Novo Jogo
              </button>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="flex w-full max-w-md flex-col gap-4">
              <div className="space-y-1.5">
                <label
                  htmlFor="rpg-player-name"
                  className="paper-label block text-[11px] text-[#664935]"
                >
                  Nome do seu personagem
                </label>
                <input
                  id="rpg-player-name"
                  type="text"
                  maxLength={24}
                  value={playerName}
                  onChange={(e) => setPlayerName(e.target.value)}
                  placeholder="Ex.: Lucas, Mariana, Dev..."
                  className="paper-card-inset w-full px-3.5 py-2.5 text-sm font-medium text-[#3e2618] placeholder:text-[#7d614b]/70 focus:outline-2 focus:outline-dashed focus:outline-[#9e4b32]"
                />
              </div>

              <div className="space-y-2">
                <span className="paper-label block text-[11px] text-[#664935]">
                  Escolha seu boneco de papel
                </span>
                <div className="grid grid-cols-4 gap-2.5">
                  {AVATAR_IDS.map((id) => {
                    const selected = avatarId === id;
                    const meta = AVATAR_PALETTES[id];
                    return (
                      <button
                        key={id}
                        type="button"
                        onClick={() => setAvatarId(id)}
                        className={`flex cursor-pointer flex-col items-center gap-1.5 rounded-[5px] p-2 transition ${
                          selected
                            ? 'bg-[#e7d6b5] ring-2 ring-[#9e4b32] shadow-[inset_1px_1px_0_rgba(251,246,234,0.8),2px_3px_0_rgba(158,75,50,0.45)]'
                            : 'paper-btn'
                        }`}
                      >
                        <PixelPortrait speaker="player" mood="happy" avatarId={id} size={48} />
                        <span className="font-paper text-[11px] font-bold text-[#3e2618]">
                          {meta.label}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="flex flex-col gap-2 pt-1">
                <button
                  type="submit"
                  className="paper-btn-primary flex w-full cursor-pointer items-center justify-center gap-2 px-5 py-3 font-paper text-sm font-bold tracking-wider uppercase"
                >
                  <Sparkles className="h-4 w-4 text-[#ffc45a]" />
                  Começar Jornada
                </button>
                {hasSavedProgress && (
                  <button
                    type="button"
                    onClick={() => setCreating(false)}
                    className="cursor-pointer font-paper text-xs font-semibold text-[#664935] underline decoration-dashed underline-offset-4 hover:text-[#3e2618]"
                  >
                    Voltar para Continuar Campanha
                  </button>
                )}
              </div>
            </form>
          )}

          <div className="flex flex-wrap items-center justify-center gap-3 pt-1">
            <button
              type="button"
              onClick={onOpenBackup}
              className="paper-btn inline-flex cursor-pointer items-center gap-1.5 px-3 py-1.5 font-paper text-xs font-bold"
            >
              <DatabaseBackup className="h-3.5 w-3.5 text-[#445570]" />
              Backup JSON
            </button>
            <span className="font-paper text-[11px] italic text-[#7d614b]">
              18 missões Python • Pyodide real no navegador
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}
