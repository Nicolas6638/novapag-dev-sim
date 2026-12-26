import { useEffect, useState } from 'react';
import { ChevronRight } from 'lucide-react';
import type { PersonaDefinition } from '../../types/domain';
import type { AvatarId, DialogueChoice, DialogueLine } from '../../types/rpg';
import { PixelPortrait } from '../../rpg/pixelSprites';
import { playSfx } from '../../rpg/soundEngine';

export interface DialogueBoxProps {
  lines: DialogueLine[];
  personas: PersonaDefinition[];
  avatarId: AvatarId;
  playerName: string;
  choicesMade: Record<string, string>;
  finishLabel?: string;
  muted: boolean;
  onChoice: (choiceKey: string, choice: DialogueChoice) => void;
  onFinish: () => void;
}

export function DialogueBox({
  lines,
  personas,
  avatarId,
  playerName,
  choicesMade,
  finishLabel = 'Continuar',
  muted,
  onChoice,
  onFinish,
}: DialogueBoxProps) {
  const [index, setIndex] = useState(0);
  const [responseLine, setResponseLine] = useState<DialogueLine | null>(null);
  const [revealed, setRevealed] = useState(0);

  const current = responseLine ?? lines[index];
  const fullText = current?.text ?? '';
  const isTyping = revealed < fullText.length;

  useEffect(() => {
    setIndex(0);
    setResponseLine(null);
    setRevealed(0);
  }, [lines]);

  useEffect(() => {
    setRevealed(0);
  }, [index, responseLine]);

  useEffect(() => {
    if (!current || revealed >= fullText.length) return;
    const timer = window.setTimeout(() => {
      setRevealed((r) => Math.min(fullText.length, r + 3));
    }, 18);
    return () => window.clearTimeout(timer);
  }, [current, fullText.length, revealed]);

  if (!current) return null;

  const isLastLine = !responseLine && index >= lines.length - 1;
  const pendingChoices =
    !responseLine &&
    current.choices &&
    current.choices.length > 0 &&
    !(current.choiceKey && current.choiceKey in choicesMade)
      ? current.choices
      : null;

  const handleAdvance = () => {
    if (isTyping) {
      setRevealed(fullText.length);
      return;
    }
    if (pendingChoices) return;

    playSfx('blip', muted);
    if (responseLine) {
      setResponseLine(null);
      if (index >= lines.length - 1) {
        onFinish();
      } else {
        setIndex((i) => i + 1);
      }
      return;
    }

    if (isLastLine) {
      onFinish();
    } else {
      setIndex((i) => i + 1);
    }
  };

  const handleSelectChoice = (choice: DialogueChoice) => {
    playSfx('accept', muted);
    if (current.choiceKey) {
      onChoice(current.choiceKey, choice);
    }
    setResponseLine({
      speaker: choice.responseSpeaker,
      mood: choice.responseMood,
      text: choice.responseText,
    });
  };

  const speakerPersona =
    current.speaker !== 'narrator' && current.speaker !== 'player'
      ? personas.find((p) => p.id === current.speaker)
      : null;

  const speakerName =
    current.speaker === 'narrator'
      ? 'NovaPag'
      : current.speaker === 'player'
        ? playerName
        : speakerPersona?.name ?? current.speaker;

  const speakerRole =
    current.speaker === 'narrator'
      ? 'Narrador'
      : current.speaker === 'player'
        ? 'Você'
        : speakerPersona?.role ?? 'Squad';

  return (
    <div
      className="fixed inset-x-0 bottom-0 z-40 flex justify-center p-3 sm:p-5"
      role="dialog"
      aria-label={`Diálogo com ${speakerName}`}
    >
      <div className="w-full max-w-4xl rounded-xl border-2 border-indigo-500/60 bg-[#0d1117]/95 p-4 shadow-2xl backdrop-blur">
        <div className="flex items-start gap-4">
          <PixelPortrait
            speaker={current.speaker}
            mood={current.mood}
            avatarId={avatarId}
            size={68}
          />

          <div className="min-w-0 flex-1 space-y-2.5">
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-sm font-bold text-white">{speakerName}</span>
              <span className="rounded bg-[#1f2630] px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-indigo-300">
                {speakerRole}
              </span>
              <span className="ml-auto font-mono text-[10px] text-[#6e7b88]">
                {index + 1}/{lines.length}
              </span>
            </div>

            <p
              onClick={handleAdvance}
              className="min-h-[44px] cursor-pointer text-sm leading-relaxed text-[#e6edf3]"
            >
              {fullText.slice(0, revealed)}
            </p>

            {pendingChoices && !isTyping ? (
              <div className="grid grid-cols-1 gap-2 pt-1 sm:grid-cols-2">
                {pendingChoices.map((choice) => (
                  <button
                    key={choice.id}
                    type="button"
                    onClick={() => handleSelectChoice(choice)}
                    className="rounded-lg border border-indigo-500/50 bg-indigo-500/15 px-3 py-2 text-left text-xs font-medium text-indigo-100 transition hover:border-indigo-400 hover:bg-indigo-500/25"
                  >
                    ▶ {choice.label}
                  </button>
                ))}
              </div>
            ) : (
              <div className="flex justify-end">
                <button
                  type="button"
                  onClick={handleAdvance}
                  className="inline-flex items-center gap-1 rounded-md bg-indigo-600 px-3.5 py-1.5 text-xs font-semibold text-white transition hover:bg-indigo-500"
                >
                  <span>
                    {isTyping
                      ? 'Mostrar tudo'
                      : isLastLine || (responseLine && index >= lines.length - 1)
                        ? finishLabel
                        : 'Próximo'}
                  </span>
                  <ChevronRight className="h-3.5 w-3.5" />
                </button>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
