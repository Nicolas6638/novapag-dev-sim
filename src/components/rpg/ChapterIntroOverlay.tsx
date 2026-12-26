import { Play } from 'lucide-react';
import type { ChapterConfig } from '../../types/rpg';

export interface ChapterIntroOverlayProps {
  chapter: ChapterConfig;
  onStart: () => void;
}

export function ChapterIntroOverlay({ chapter, onStart }: ChapterIntroOverlayProps) {
  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-label={`${chapter.codeName}: ${chapter.title}`}
    >
      <div className="w-full max-w-md rounded-2xl border border-indigo-500/50 bg-[#161b22] p-8 text-center shadow-2xl">
        <div className="text-xs font-bold uppercase tracking-[0.25em] text-indigo-400">
          {chapter.codeName}
        </div>
        <h2 className="mt-2 text-2xl font-extrabold text-white">{chapter.title}</h2>
        <p className="mt-1.5 text-xs font-medium text-emerald-300">{chapter.subtitle}</p>
        <button
          type="button"
          onClick={onStart}
          className="mt-6 inline-flex items-center gap-2 rounded-lg bg-indigo-600 px-6 py-2.5 text-sm font-semibold text-white transition hover:bg-indigo-500"
        >
          <Play className="h-4 w-4 fill-current" />
          Iniciar Capítulo
        </button>
      </div>
    </div>
  );
}
