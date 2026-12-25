import {
  AlertTriangle,
  Award,
  CheckCircle2,
  Lock,
  Shield,
  Star,
  Target,
} from 'lucide-react';
import type {
  TrackDefinition,
  TrackProgressState,
  TrackRoadmapItem,
} from '../types/domain';
import { computeTrackStats, isSprintComplete } from '../core/progressSelectors';

export interface CareerAndTracksProps {
  track: TrackDefinition;
  progress: TrackProgressState;
  roadmap: TrackRoadmapItem[];
}

export function CareerAndTracks({ track, progress, roadmap }: CareerAndTracksProps) {
  const stats = computeTrackStats(track, progress);

  return (
    <div className="h-full space-y-6 overflow-y-auto p-4 lg:p-6">
      <header>
        <h1 className="text-lg font-semibold tracking-tight text-[#e6edf3]">
          Carreira & Trilhas da NovaPag
        </h1>
        <p className="mt-1 text-xs text-[#9aa6b2]">
          Acompanhe sua evolução na trilha ativa e o roadmap das próximas frentes de tecnologia.
        </p>
      </header>

      <section className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <div className="rounded-lg border border-[#28303b] bg-[#161b22] p-4">
          <div className="flex items-center gap-2 text-xs text-[#9aa6b2]">
            <Target className="h-4 w-4 text-indigo-400" />
            Tickets entregues
          </div>
          <div className="mt-2 text-2xl font-semibold text-[#e6edf3]">
            {stats.completedCount}/{stats.totalCount}
          </div>
        </div>
        <div className="rounded-lg border border-[#28303b] bg-[#161b22] p-4">
          <div className="flex items-center gap-2 text-xs text-[#9aa6b2]">
            <Award className="h-4 w-4 text-emerald-400" />
            Aprovações de 1ª
          </div>
          <div className="mt-2 text-2xl font-semibold text-[#e6edf3]">
            {stats.firstTryCount}
          </div>
        </div>
        <div className="rounded-lg border border-[#28303b] bg-[#161b22] p-4">
          <div className="flex items-center gap-2 text-xs text-[#9aa6b2]">
            <AlertTriangle className="h-4 w-4 text-rose-400" />
            Incidentes resolvidos
          </div>
          <div className="mt-2 text-2xl font-semibold text-[#e6edf3]">
            {stats.incidentsResolved}
          </div>
        </div>
        <div className="rounded-lg border border-[#28303b] bg-[#161b22] p-4">
          <div className="flex items-center gap-2 text-xs text-[#9aa6b2]">
            <Star className="h-4 w-4 text-amber-400" />
            Estrelas Código Limpo
          </div>
          <div className="mt-2 text-2xl font-semibold text-[#e6edf3]">
            {stats.cleanCodeCount}/{stats.totalCount}
          </div>
        </div>
      </section>

      <section className="space-y-3">
        <h2 className="text-sm font-semibold text-[#e6edf3]">
          Linha de carreira — {track.title}
        </h2>
        <div className="grid grid-cols-1 gap-3 md:grid-cols-2 xl:grid-cols-4">
          {track.sprints.map((sprint) => {
            const done = isSprintComplete(sprint.number, track, progress);
            const current = progress.currentSprint === sprint.number && !done;
            const locked = sprint.number > progress.currentSprint;

            return (
              <div
                key={sprint.number}
                className={`rounded-lg border p-4 ${
                  done
                    ? 'border-emerald-500/40 bg-emerald-500/10'
                    : current
                      ? 'border-indigo-500/50 bg-indigo-500/10'
                      : 'border-[#28303b] bg-[#161b22] opacity-75'
                }`}
              >
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold text-[#e6edf3]">{sprint.tier}</span>
                  {done ? (
                    <CheckCircle2 className="h-4 w-4 text-emerald-400" />
                  ) : locked ? (
                    <Lock className="h-4 w-4 text-[#6e7b88]" />
                  ) : (
                    <span className="rounded bg-indigo-500/20 px-1.5 py-0.5 text-[10px] font-medium text-indigo-200">
                      Atual
                    </span>
                  )}
                </div>
                <div className="mt-1 text-[11px] text-[#9aa6b2]">{sprint.title}</div>
                <div className="mt-3 text-[11px] text-[#6e7b88]">
                  {track.tickets
                    .filter(
                      (t) =>
                        t.sprintNumber === sprint.number &&
                        progress.ticketProgress[t.id]?.status === 'production',
                    )
                    .length}
                  /{track.tickets.filter((t) => t.sprintNumber === sprint.number).length} tickets concluídos
                </div>
              </div>
            );
          })}
        </div>
      </section>

      <section className="space-y-2.5">
        <h2 className="text-sm font-semibold text-[#e6edf3]">Tópicos dominados em Python</h2>
        {stats.topicsMastered.length === 0 ? (
          <p className="text-xs text-[#6e7b88]">
            Publique seu primeiro ticket em produção para começar seu mapa de domínio.
          </p>
        ) : (
          <div className="flex flex-wrap gap-2">
            {stats.topicsMastered.map((topic) => (
              <span
                key={topic}
                className="rounded-full border border-emerald-500/30 bg-emerald-500/10 px-3 py-1 text-xs text-emerald-200"
              >
                {topic}
              </span>
            ))}
          </div>
        )}
      </section>

      <section className="space-y-3 border-t border-[#28303b] pt-5">
        <div className="flex items-center gap-2">
          <Shield className="h-4 w-4 text-indigo-400" />
          <h2 className="text-sm font-semibold text-[#e6edf3]">
            Outras Trilhas da NovaPag (Em breve)
          </h2>
        </div>
        <div className="grid grid-cols-1 gap-3 md:grid-cols-2 xl:grid-cols-3">
          {roadmap.map((item) => (
            <div
              key={item.id}
              className={`rounded-lg border p-4 ${
                item.status === 'active'
                  ? 'border-emerald-500/40 bg-[#161b22]'
                  : 'border-[#28303b] bg-[#161b22]/60'
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <h3 className="text-sm font-semibold text-[#e6edf3]">{item.title}</h3>
                <span
                  className={`rounded px-1.5 py-0.5 text-[10px] font-medium ${
                    item.status === 'active'
                      ? 'bg-emerald-500/15 text-emerald-300'
                      : 'bg-[#28303b] text-[#9aa6b2]'
                  }`}
                >
                  {item.phaseLabel}
                </span>
              </div>
              <div className="mt-0.5 text-[11px] text-[#6e7b88]">{item.squadName}</div>
              <p className="mt-2 text-xs leading-relaxed text-[#9aa6b2]">{item.description}</p>
              <div className="mt-3 flex flex-wrap gap-1.5">
                {item.plannedTopics.map((topic) => (
                  <span
                    key={topic}
                    className="rounded border border-[#28303b] bg-[#0d1117] px-2 py-0.5 text-[10px] text-[#9aa6b2]"
                  >
                    {topic}
                  </span>
                ))}
              </div>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
