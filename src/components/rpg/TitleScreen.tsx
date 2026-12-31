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
      className="cp-safe-top cp-safe-bottom relative flex min-h-dvh w-full flex-col items-center justify-center overflow-y-auto p-3 sm:p-8"
      style={{
        background:
          'radial-gradient(circle at 50% 35%, #5e3852 0%, #4c2b44 45%, #302033 100%)',
      }}
    >
      {/* Subtle crisp pixel grid backdrop */}
      <div
        className="pointer-events-none absolute inset-0 opacity-20"
        style={{
          backgroundImage:
            'linear-gradient(to right, #8b4860 1px, transparent 1px), linear-gradient(to bottom, #8b4860 1px, transparent 1px)',
          backgroundSize: '32px 32px',
        }}
      />

      {/* Cozy Pixel frame card */}
      <div className="cp-panel cp-enter relative z-10 flex w-full max-w-2xl flex-col items-center overflow-hidden">
        {/* Deep berry copper-trimmed header banner */}
        <div
          className="flex w-full items-center justify-center gap-2 border-b-[3px] border-[#38243a] bg-[#4c2b44] px-4 py-2.5 text-[#fff3cc] sm:px-6 sm:py-3"
          style={{
            boxShadow: 'inset 0 2px 0 #8b4860, inset 0 -2px 0 #302033',
          }}
        >
          <TerminalSquare className="h-4 w-4 shrink-0 text-[#f6c580]" />
          <span className="cp-label text-[10px] sm:text-[11px]">
            Cozy Pixel RPG • Engenharia Python
          </span>
        </div>

        <div className="flex w-full flex-col items-center gap-3.5 px-4 py-4 sm:px-9 sm:py-5">
          <div className="flex flex-col items-center gap-1.5 text-center">
            <h1 className="cp-title text-xl text-[#38243a] sm:text-3xl">
              NovaPag: <span className="text-[#ae4f43]">Código em Produção</span>
            </h1>
            <p className="max-w-lg text-xs leading-relaxed text-[#5c3a56] sm:text-sm">
              Explore um escritório vivo em pixel art, converse com a squad autônoma, resolva incidentes P0 na Sala de Servidores e evolua de{' '}
              <strong className="text-[#38243a]">Trainee (Lógica)</strong> a{' '}
              <strong className="text-[#38243a]">Sênior</strong> escrevendo Python real no navegador.
            </p>
          </div>

          {/* Squad crisp 24x24 pixel portrait lineup */}
          <div className="cp-inset flex max-w-full flex-wrap items-center justify-center gap-2.5 px-3 py-2 sm:gap-4 sm:px-5 sm:py-2.5">
            {(['helena', 'rafael', 'camila', 'diego'] as const).map((p) => (
              <div key={p} className="flex flex-col items-center gap-1">
                <PixelPortrait speaker={p} mood="happy" size={40} />
                <span className="font-mono text-[10px] font-bold capitalize text-[#38243a]">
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
                className="cp-btn-success flex w-full cursor-pointer items-center justify-center gap-2 px-5 py-3 font-mono text-xs font-bold tracking-wide"
              >
                <Play className="h-4 w-4 fill-current" />
                Continuar Campanha ({savedPlayerName} · {savedRank} · {savedCompleted}/{savedTotal})
              </button>
              <button
                type="button"
                onClick={() => setCreating(true)}
                className="cp-btn w-full cursor-pointer px-5 py-2.5 font-mono text-xs font-bold tracking-wide"
              >
                Novo Jogo
              </button>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="flex w-full max-w-md flex-col gap-4">
              <div className="space-y-1.5">
                <label
                  htmlFor="rpg-player-name"
                  className="cp-label block text-[11px] text-[#5c3a56]"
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
                  className="cp-inset w-full px-3.5 py-2.5 text-sm font-bold text-[#38243a] placeholder:text-[#764c67]/80 focus:outline-2 focus:outline-dashed focus:outline-[#ae4f43]"
                />
              </div>

              <div className="space-y-2">
                <span className="cp-label block text-[11px] text-[#5c3a56]">
                  Escolha seu avatar em pixel art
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
                        className={`flex cursor-pointer flex-col items-center gap-1.5 p-2 transition ${
                          selected
                            ? 'border-2 border-[#38243a] bg-[#f6c580] shadow-[inset_0_2px_0_#fff3cc,3px_3px_0_#ae4f43]'
                            : 'cp-btn'
                        }`}
                      >
                        <PixelPortrait speaker="player" mood="happy" avatarId={id} size={48} />
                        <span className="font-mono text-[10px] font-bold text-[#38243a]">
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
                  className="cp-btn-primary flex w-full cursor-pointer items-center justify-center gap-2 px-5 py-3 font-mono text-xs font-bold tracking-wider uppercase"
                >
                  <Sparkles className="h-4 w-4 text-[#f6c580]" />
                  Começar Jornada
                </button>
                {hasSavedProgress && (
                  <button
                    type="button"
                    onClick={() => setCreating(false)}
                    className="cursor-pointer font-mono text-xs font-bold text-[#5c3a56] underline decoration-dashed underline-offset-4 hover:text-[#38243a]"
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
              className="cp-btn inline-flex cursor-pointer items-center gap-1.5 px-3 py-1.5 font-mono text-[11px] font-bold"
            >
              <DatabaseBackup className="h-3.5 w-3.5 text-[#6b3e5c]" />
              Backup JSON
            </button>
            <span className="font-mono text-[11px] text-[#5c3a56]">
              6 fases de Lógica + 18 missões Python • Pyodide real no navegador
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}
