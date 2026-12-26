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
    <div className="relative flex h-full min-h-screen w-full flex-col items-center justify-center overflow-hidden bg-[#090d16] p-6 text-[#e6edf3]">
      {/* Subtle retro grid backdrop */}
      <div
        className="pointer-events-none absolute inset-0 opacity-20"
        style={{
          backgroundImage:
            'linear-gradient(to right, #1e293b 1px, transparent 1px), linear-gradient(to bottom, #1e293b 1px, transparent 1px)',
          backgroundSize: '32px 32px',
        }}
      />

      <div className="relative z-10 flex w-full max-w-2xl flex-col items-center gap-6 rounded-2xl border border-[#28303b] bg-[#161b22]/95 p-8 shadow-2xl backdrop-blur">
        <div className="flex flex-col items-center gap-2 text-center">
          <div className="inline-flex items-center gap-2 rounded-full border border-indigo-500/40 bg-indigo-500/15 px-3 py-1 text-[11px] font-semibold uppercase tracking-widest text-indigo-300">
            <TerminalSquare className="h-3.5 w-3.5" />
            RPG 2D de Programação Python
          </div>
          <h1 className="mt-1 text-3xl font-extrabold tracking-tight text-white sm:text-4xl">
            NovaPag: <span className="text-indigo-400">Código em Produção</span>
          </h1>
          <p className="max-w-lg text-sm text-[#9aa6b2]">
            Explore o escritório, converse com a equipe, enfrente incidentes P0 na Sala de Servidores e evolua de <strong>Estagiário</strong> a <strong>Sênior</strong> escrevendo Python de verdade no navegador.
          </p>
        </div>

        {/* Squad mini lineup */}
        <div className="flex items-center gap-3 rounded-xl border border-[#28303b] bg-[#0d1117] px-4 py-2.5">
          {(['helena', 'rafael', 'camila', 'diego'] as const).map((p) => (
            <div key={p} className="flex flex-col items-center gap-1">
              <PixelPortrait speaker={p} mood="happy" size={40} />
              <span className="text-[10px] font-medium capitalize text-[#9aa6b2]">{p}</span>
            </div>
          ))}
        </div>

        {!creating && hasSavedProgress ? (
          <div className="flex w-full max-w-md flex-col gap-3">
            <button
              type="button"
              onClick={onContinue}
              className="flex w-full items-center justify-center gap-2 rounded-lg bg-emerald-600 px-5 py-3 text-sm font-semibold text-white transition hover:bg-emerald-500"
            >
              <Play className="h-4 w-4 fill-current" />
              Continuar Campanha ({savedPlayerName} · {savedRank} · {savedCompleted}/{savedTotal})
            </button>
            <button
              type="button"
              onClick={() => setCreating(true)}
              className="w-full rounded-lg border border-[#374151] bg-[#0d1117] px-5 py-2.5 text-sm font-medium text-[#e6edf3] transition hover:bg-[#1f2630]"
            >
              Novo Jogo
            </button>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="flex w-full max-w-md flex-col gap-4">
            <div className="space-y-1.5">
              <label
                htmlFor="rpg-player-name"
                className="block text-xs font-semibold uppercase tracking-wider text-[#9aa6b2]"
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
                className="w-full rounded-lg border border-[#374151] bg-[#0d1117] px-3.5 py-2.5 text-sm text-white placeholder:text-[#6e7b88] focus:border-indigo-500 focus:outline-none"
              />
            </div>

            <div className="space-y-2">
              <span className="block text-xs font-semibold uppercase tracking-wider text-[#9aa6b2]">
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
                      className={`flex flex-col items-center gap-1.5 rounded-lg border p-2.5 transition ${
                        selected
                          ? 'border-indigo-400 bg-indigo-500/20 ring-1 ring-indigo-400'
                          : 'border-[#28303b] bg-[#0d1117] hover:border-[#4b5563]'
                      }`}
                    >
                      <PixelPortrait speaker="player" mood="happy" avatarId={id} size={48} />
                      <span className="text-[11px] font-medium text-[#e6edf3]">{meta.label}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="flex flex-col gap-2 pt-1">
              <button
                type="submit"
                className="flex w-full items-center justify-center gap-2 rounded-lg bg-indigo-600 px-5 py-3 text-sm font-semibold text-white transition hover:bg-indigo-500"
              >
                <Sparkles className="h-4 w-4" />
                Começar Jornada
              </button>
              {hasSavedProgress && (
                <button
                  type="button"
                  onClick={() => setCreating(false)}
                  className="text-xs text-[#9aa6b2] hover:text-[#e6edf3]"
                >
                  Voltar para Continuar Campanha
                </button>
              )}
            </div>
          </form>
        )}

        <div className="flex items-center gap-3 pt-1">
          <button
            type="button"
            onClick={onOpenBackup}
            className="inline-flex items-center gap-1.5 rounded-md border border-[#28303b] bg-[#0d1117] px-3 py-1.5 text-xs text-[#9aa6b2] transition hover:text-[#e6edf3]"
          >
            <DatabaseBackup className="h-3.5 w-3.5" />
            Backup JSON
          </button>
          <span className="text-[11px] text-[#6e7b88]">
            18 missões Python • Pyodide real no navegador
          </span>
        </div>
      </div>
    </div>
  );
}
