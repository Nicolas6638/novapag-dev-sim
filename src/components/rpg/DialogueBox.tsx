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
      className="cp-safe-bottom fixed inset-x-0 bottom-0 z-40 flex justify-center p-2.5 sm:p-5"
      role="dialog"
      aria-label={`Diálogo com ${speakerName}`}
    >
      <div className="cp-dialogue cp-enter relative max-h-[58dvh] w-full max-w-4xl overflow-y-auto p-3 sm:p-5">
        <div className="flex items-start gap-2.5 sm:gap-4">
          <div className="cp-inset shrink-0 p-1">
            <div className="hidden sm:block">
              <PixelPortrait
                speaker={current.speaker}
                mood={current.mood}
                avatarId={avatarId}
                size={72}
              />
            </div>
            <div className="sm:hidden">
              <PixelPortrait
                speaker={current.speaker}
                mood={current.mood}
                avatarId={avatarId}
                size={46}
              />
            </div>
          </div>

          <div className="min-w-0 flex-1 space-y-2 sm:space-y-2.5">
            <div className="flex flex-wrap items-center gap-1.5 border-b-2 border-[#38243a]/30 pb-1.5 sm:gap-2">
              <span className="cp-title text-sm text-[#38243a] sm:text-base">
                {speakerName}
              </span>
              <span className="border-2 border-[#38243a] bg-[#4c2b44] px-1.5 py-0.5 font-mono text-[10px] font-bold uppercase tracking-wider text-[#f6c580] sm:px-2">
                {speakerRole}
              </span>
              <span className="ml-auto font-mono text-xs font-bold text-[#5c3a56]">
                {index + 1}/{lines.length}
              </span>
            </div>

            <p
              onClick={handleAdvance}
              className="min-h-[40px] cursor-pointer text-[13px] font-medium leading-relaxed text-[#38243a] sm:min-h-[44px] sm:text-[14px]"
            >
              {fullText
                .slice(0, revealed)
                .split(/(`[^`]+`)/g)
                .map((part, i) =>
                  part.startsWith('`') && part.endsWith('`') && part.length > 2 ? (
                    <code
                      key={i}
                      className="border border-[#38243a] bg-[#302033] px-1.5 py-0.5 font-mono text-[12px] font-semibold text-[#f6c580]"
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
                    className="cp-btn cursor-pointer px-3.5 py-2.5 text-left text-xs font-bold leading-snug text-[#38243a]"
                  >
                    <span className="mr-1.5 text-[#ae4f43]">▶</span>
                    {choice.label}
                  </button>
                ))}
              </div>
            ) : (
              <div className="flex justify-end">
                <button
                  type="button"
                  onClick={handleAdvance}
                  className="cp-btn-primary inline-flex cursor-pointer items-center gap-1 px-4 py-1.5 font-mono text-xs font-bold tracking-wider uppercase"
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
