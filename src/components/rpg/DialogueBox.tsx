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
      <div className="paper-sheet paper-fold-enter relative w-full max-w-4xl border-t-4 border-[#9e4b32] p-4 sm:p-5">
        <div className="flex items-start gap-4">
          <div className="shrink-0 rounded-[8px] bg-[#e7d6b5] p-1 shadow-[inset_1px_1px_2px_rgba(62,38,24,0.2)]">
            <PixelPortrait
              speaker={current.speaker}
              mood={current.mood}
              avatarId={avatarId}
              size={72}
            />
          </div>

          <div className="min-w-0 flex-1 space-y-2.5">
            <div className="flex flex-wrap items-center gap-2 border-b border-dashed border-[#3e2618]/25 pb-1.5">
              <span className="font-paper text-base font-bold text-[#3e2618]">
                {speakerName}
              </span>
              <span className="rounded-[3px] border border-[#3e2618]/45 bg-[#445570] px-2 py-0.5 font-paper text-[10px] font-bold uppercase tracking-widest text-[#fbf6ea]">
                {speakerRole}
              </span>
              <span className="ml-auto font-paper text-xs italic text-[#7d614b]">
                {index + 1}/{lines.length}
              </span>
            </div>

            <p
              onClick={handleAdvance}
              className="min-h-[44px] cursor-pointer text-[14px] leading-relaxed text-[#3e2618]"
            >
              {fullText
                .slice(0, revealed)
                .split(/(`[^`]+`)/g)
                .map((part, i) =>
                  part.startsWith('`') && part.endsWith('`') && part.length > 2 ? (
                    <code
                      key={i}
                      className="rounded-[3px] border border-[#3e2618]/25 bg-[#e7d6b5] px-1 py-0.5 font-mono text-[12px] font-semibold text-[#6e311f]"
                    >
                      {part.slice(1, -1)}
                    </code>
                  ) : (
                    part
                  ),
                )}
            </p>

            {pendingChoices && !isTyping ? (
              <div className="grid grid-cols-1 gap-2 pt-1 sm:grid-cols-2">
                {pendingChoices.map((choice) => (
                  <button
                    key={choice.id}
                    type="button"
                    onClick={() => handleSelectChoice(choice)}
                    className="paper-btn cursor-pointer px-3.5 py-2.5 text-left text-xs font-semibold leading-snug text-[#3e2618] hover:bg-[#efe0c2]"
                  >
                    <span className="mr-1.5 text-[#9e4b32]">▶</span>
                    {choice.label}
                  </button>
                ))}
              </div>
            ) : (
              <div className="flex justify-end">
                <button
                  type="button"
                  onClick={handleAdvance}
                  className="paper-btn-primary inline-flex cursor-pointer items-center gap-1 px-4 py-1.5 font-paper text-xs font-bold tracking-wider uppercase"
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
