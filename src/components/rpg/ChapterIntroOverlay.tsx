import { Play } from 'lucide-react';
import type { ChapterConfig } from '../../types/rpg';

export interface ChapterIntroOverlayProps {
  chapter: ChapterConfig;
  onStart: () => void;
}

export function ChapterIntroOverlay({ chapter, onStart }: ChapterIntroOverlayProps) {
  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#211524]/80 p-4"
      role="dialog"
      aria-modal="true"
      aria-label={`${chapter.codeName}: ${chapter.title}`}
    >
      <div className="cp-panel cp-enter max-h-[90dvh] w-full max-w-md overflow-y-auto text-center">
        <div
          className="border-b-[3px] border-[#38243a] bg-[#4c2b44] px-6 py-3"
          style={{
            boxShadow: 'inset 0 2px 0 #8b4860, inset 0 -2px 0 #302033',
          }}
        >
          <div className="cp-label text-xs text-[#f6c580]">
            {chapter.codeName}
          </div>
        </div>
        <div className="px-8 py-7">
          <h2 className="cp-title text-2xl text-[#38243a]">
            {chapter.title}
          </h2>
          <p className="mt-1.5 font-mono text-xs font-bold text-[#35614e]">
            {chapter.subtitle}
          </p>
          <button
            type="button"
            onClick={onStart}
            className="cp-btn-primary mt-6 inline-flex cursor-pointer items-center gap-2 px-6 py-2.5 font-mono text-xs font-bold tracking-wider uppercase"
          >
            <Play className="h-4 w-4 fill-current" />
            Iniciar Capítulo
          </button>
        </div>
      </div>
    </div>
  );
}
