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
    <div
      className="h-full space-y-6 overflow-y-auto p-4 lg:p-6"
      style={{
        backgroundColor: '#efe0c2',
        backgroundImage: 'var(--paper-fibre)',
      }}
    >
      <header>
        <h1 className="font-paper text-xl font-bold tracking-tight text-[#3e2618]">
          Carreira & Trilhas da NovaPag
        </h1>
        <p className="mt-1 text-xs font-medium text-[#664935]">
          Acompanhe sua evolução na trilha ativa e o roadmap das próximas frentes de tecnologia.
        </p>
      </header>

      <section className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <div className="paper-card p-4">
          <div className="flex items-center gap-2 text-xs font-semibold text-[#664935]">
            <Target className="h-4 w-4 text-[#445570]" />
            Tickets entregues
          </div>
          <div className="mt-2 font-paper text-2xl font-bold text-[#3e2618]">
            {stats.completedCount}/{stats.totalCount}
          </div>
        </div>
        <div className="paper-card p-4">
          <div className="flex items-center gap-2 text-xs font-semibold text-[#664935]">
            <Award className="h-4 w-4 text-[#557252]" />
            Aprovações de 1ª
          </div>
          <div className="mt-2 font-paper text-2xl font-bold text-[#3e2618]">
            {stats.firstTryCount}
          </div>
        </div>
        <div className="paper-card p-4">
          <div className="flex items-center gap-2 text-xs font-semibold text-[#664935]">
            <AlertTriangle className="h-4 w-4 text-[#a53c48]" />
            Incidentes resolvidos
          </div>
          <div className="mt-2 font-paper text-2xl font-bold text-[#3e2618]">
            {stats.incidentsResolved}
          </div>
        </div>
        <div className="paper-card p-4">
          <div className="flex items-center gap-2 text-xs font-semibold text-[#664935]">
            <Star className="h-4 w-4 text-[#c89138]" />
            Estrelas Código Limpo
          </div>
          <div className="mt-2 font-paper text-2xl font-bold text-[#3e2618]">
            {stats.cleanCodeCount}/{stats.totalCount}
          </div>
        </div>
      </section>

      <section className="space-y-3">
        <h2 className="font-paper text-sm font-bold text-[#3e2618]">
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
                className={`rounded-[5px] p-4 ${
                  done
                    ? 'paper-card border-l-4 border-l-[#557252] bg-[#e2ebd9]'
                    : current
                      ? 'paper-card border-l-4 border-l-[#9e4b32]'
                      : 'paper-card-inset opacity-80'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="font-paper text-xs font-bold text-[#3e2618]">
                    {sprint.tier}
                  </span>
                  {done ? (
                    <CheckCircle2 className="h-4 w-4 text-[#557252]" />
                  ) : locked ? (
                    <Lock className="h-4 w-4 text-[#7d614b]" />
                  ) : (
                    <span className="whitespace-nowrap rounded-[3px] border border-[#3e2618]/40 bg-[#9e4b32] px-1.5 py-0.5 font-paper text-[10px] font-bold text-[#fbf6ea]">
                      Atual
                    </span>
                  )}
                </div>
                <div className="mt-1 text-[11px] font-medium text-[#664935]">
                  {sprint.title}
                </div>
                <div className="mt-3 text-[11px] font-semibold text-[#7d614b]">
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
        <h2 className="font-paper text-sm font-bold text-[#3e2618]">
          Tópicos dominados em Python
        </h2>
        {stats.topicsMastered.length === 0 ? (
          <p className="font-paper text-xs italic text-[#7d614b]">
            Publique seu primeiro ticket em produção para começar seu mapa de domínio.
          </p>
        ) : (
          <div className="flex flex-wrap gap-2">
            {stats.topicsMastered.map((topic) => (
              <span
                key={topic}
                className="rounded-full border border-[#557252]/50 bg-[#dfe6d8] px-3 py-1 text-xs font-semibold text-[#334f30]"
              >
                {topic}
              </span>
            ))}
          </div>
        )}
      </section>

      <section className="space-y-3 border-t border-dashed border-[#3e2618]/25 pt-5">
        <div className="flex items-center gap-2">
          <Shield className="h-4 w-4 text-[#445570]" />
          <h2 className="font-paper text-sm font-bold text-[#3e2618]">
            Outras Trilhas da NovaPag (Em breve)
          </h2>
        </div>
        <div className="grid grid-cols-1 gap-3 md:grid-cols-2 xl:grid-cols-3">
          {roadmap.map((item) => (
            <div
              key={item.id}
              className={`rounded-[5px] p-4 ${
                item.status === 'active'
                  ? 'paper-card border-t-4 border-t-[#557252]'
                  : 'paper-card opacity-90'
              }`}
            >
              <div className="flex items-start justify-between gap-2">
                <h3 className="font-paper text-sm font-bold text-[#3e2618]">
                  {item.title}
                </h3>
                <span
                  className={`shrink-0 whitespace-nowrap rounded-[3px] border px-2 py-0.5 font-paper text-[10px] font-bold ${
                    item.status === 'active'
                      ? 'border-[#557252]/45 bg-[#dfe6d8] text-[#355332]'
                      : 'border-[#3e2618]/25 bg-[#e7d6b5] text-[#664935]'
                  }`}
                >
                  {item.phaseLabel}
                </span>
              </div>
              <div className="mt-0.5 text-[11px] font-medium text-[#7d614b]">
                {item.squadName}
              </div>
              <p className="mt-2 text-xs leading-relaxed text-[#664935]">
                {item.description}
              </p>
              <div className="mt-3 flex flex-wrap gap-1.5">
                {item.plannedTopics.map((topic) => (
                  <span
                    key={topic}
                    className="rounded-[3px] border border-[#3e2618]/25 bg-[#efe0c2] px-2 py-0.5 text-[10px] font-semibold text-[#664935]"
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
