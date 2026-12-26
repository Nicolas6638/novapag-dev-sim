import { Play } from 'lucide-react';
import type { ChapterConfig } from '../../types/rpg';

export interface ChapterIntroOverlayProps {
  chapter: ChapterConfig;
  onStart: () => void;
}

export function ChapterIntroOverlay({ chapter, onStart }: ChapterIntroOverlayProps) {
  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#18100c]/75 p-4 backdrop-blur-[2px]"
      role="dialog"
      aria-modal="true"
      aria-label={`${chapter.codeName}: ${chapter.title}`}
    >
      <div className="paper-sheet paper-atlas-frame paper-sheet-enter w-full max-w-md overflow-hidden text-center">
        <div
          className="paper-torn-strip px-6 pt-4 pb-5 text-[#fbf6ea]"
          style={{
            backgroundColor: '#445570',
            backgroundImage: 'var(--paper-fibre)',
          }}
        >
          <div className="paper-label text-[11px] text-[#ffc45a]">
            {chapter.codeName}
          </div>
        </div>
        <div className="px-8 pt-3 pb-8">
          <h2 className="font-paper text-2xl font-bold text-[#3e2618]">
            {chapter.title}
          </h2>
          <p className="mt-1.5 font-paper text-xs font-semibold italic text-[#557252]">
            {chapter.subtitle}
          </p>
          <button
            type="button"
            onClick={onStart}
            className="paper-btn-primary mt-6 inline-flex cursor-pointer items-center gap-2 px-6 py-2.5 font-paper text-sm font-bold tracking-wider uppercase"
          >
            <Play className="h-4 w-4 fill-current" />
            Iniciar Capítulo
          </button>
        </div>
      </div>
    </div>
  );
}
