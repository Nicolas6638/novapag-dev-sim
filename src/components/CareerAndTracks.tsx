import {
  AlertTriangle,
  Award,
  Brain,
  CheckCircle2,
  Lock,
  Shield,
  Star,
  Target,
} from 'lucide-react';
import type {
  LogicProgressState,
  TrackDefinition,
  TrackProgressState,
  TrackRoadmapItem,
} from '../types/domain';
import { computeTrackStats, isSprintComplete } from '../core/progressSelectors';
import {
  getLogicStats,
  isInternshipUnlocked,
  isLogicAcademyComplete,
} from '../core/logicSelectors';

export interface CareerAndTracksProps {
  track: TrackDefinition;
  progress: TrackProgressState;
  logic: LogicProgressState;
  roadmap: TrackRoadmapItem[];
  onOpenLogicAcademy: () => void;
}

export function CareerAndTracks({
  track,
  progress,
  logic,
  roadmap,
  onOpenLogicAcademy,
}: CareerAndTracksProps) {
  const stats = computeTrackStats(track, progress);
  const logicStats = getLogicStats(logic);
  const logicDone = isLogicAcademyComplete(logic);
  const internshipUnlocked = isInternshipUnlocked(logic);

  return (
    <div className="h-full space-y-6 overflow-y-auto bg-[#f9ce9e] p-4 lg:p-6">
      <header>
        <h1 className="cp-title text-xl text-[#38243a]">
          Carreira & Trilhas da NovaPag
        </h1>
        <p className="mt-1 text-xs font-semibold text-[#5c3a56]">
          Acompanhe sua evolução na trilha ativa e o roadmap das próximas frentes de tecnologia.
        </p>
      </header>

      <section className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <div className="cp-card p-4">
          <div className="flex items-center gap-2 font-mono text-[11px] font-bold text-[#5c3a56]">
            <Target className="h-4 w-4 text-[#6b3e5c]" />
            Tickets entregues
          </div>
          <div className="cp-title mt-2 text-2xl text-[#38243a]">
            {stats.completedCount}/{stats.totalCount}
          </div>
        </div>
        <div className="cp-card p-4">
          <div className="flex items-center gap-2 font-mono text-[11px] font-bold text-[#5c3a56]">
            <Award className="h-4 w-4 text-[#35614e]" />
            Aprovações de 1ª
          </div>
          <div className="cp-title mt-2 text-2xl text-[#38243a]">
            {stats.firstTryCount}
          </div>
        </div>
        <div className="cp-card p-4">
          <div className="flex items-center gap-2 font-mono text-[11px] font-bold text-[#5c3a56]">
            <AlertTriangle className="h-4 w-4 text-[#9b3546]" />
            Incidentes resolvidos
          </div>
          <div className="cp-title mt-2 text-2xl text-[#38243a]">
            {stats.incidentsResolved}
          </div>
        </div>
        <div className="cp-card p-4">
          <div className="flex items-center gap-2 font-mono text-[11px] font-bold text-[#5c3a56]">
            <Star className="h-4 w-4 text-[#ae4f43]" />
            Estrelas Código Limpo
          </div>
          <div className="cp-title mt-2 text-2xl text-[#38243a]">
            {stats.cleanCodeCount}/{stats.totalCount}
          </div>
        </div>
      </section>

      <section className="space-y-3">
        <h2 className="cp-title text-sm text-[#38243a]">
          Linha de carreira — {track.title}
        </h2>

        {/* Capítulo 0: Academia de Lógica (Pré-estágio) */}
        <div
          className={`flex flex-wrap items-center justify-between gap-4 p-4 ${
            logicDone
              ? 'cp-card border-l-[6px] border-l-[#35614e] bg-[#cfe3d4]'
              : 'cp-card border-l-[6px] border-l-[#ae4f43]'
          }`}
        >
          <div className="min-w-0 flex-1 space-y-1.5">
            <div className="flex flex-wrap items-center gap-2">
              <span className="border-2 border-[#38243a] bg-[#4c2b44] px-1.5 py-0.5 font-mono text-[10px] font-bold text-[#f6c580]">
                CAP. 0
              </span>
              <span className="inline-flex items-center gap-1.5 font-mono text-xs font-bold text-[#38243a]">
                <Brain className="h-4 w-4 text-[#ae4f43]" />
                Trainee · Academia de Lógica de Programação
              </span>
              {logicDone ? (
                <span className="inline-flex items-center gap-1 border border-[#38243a] bg-[#35614e] px-1.5 py-0.5 font-mono text-[10px] font-bold text-[#fff3cc]">
                  <CheckCircle2 className="h-3 w-3" />
                  Concluída
                </span>
              ) : !internshipUnlocked ? (
                <span className="whitespace-nowrap border border-[#38243a] bg-[#ae4f43] px-1.5 py-0.5 font-mono text-[10px] font-bold text-[#fff3cc]">
                  Atual
                </span>
              ) : null}
            </div>
            <p className="text-[11px] font-medium text-[#5c3a56]">
              6 fases rápidas com desafio de raciocínio + mini-exercício em Python para aquecer antes dos PRs.
            </p>
            <div className="flex items-center gap-2 pt-0.5">
              <div className="h-2.5 w-36 border-2 border-[#38243a] bg-[#302033]">
                <div
                  className={`h-full transition-all duration-300 ${
                    logicDone ? 'bg-[#35614e]' : 'bg-[#f6c580]'
                  }`}
                  style={{ width: `${logicStats.percent}%` }}
                />
              </div>
              <span className="font-mono text-[11px] font-bold text-[#38243a]">
                {logicStats.completedCount}/{logicStats.totalCount} fases · {logicStats.logicXp}/{logicStats.maxLogicXp} XP
              </span>
            </div>
          </div>

          <button
            type="button"
            onClick={onOpenLogicAcademy}
            className={`inline-flex cursor-pointer items-center gap-1.5 px-3.5 py-2 font-mono text-xs font-bold ${
              logicDone ? 'cp-btn-success' : 'cp-btn-primary'
            }`}
          >
            <Brain className="h-3.5 w-3.5" />
            {logicDone ? 'Revisar Lógica' : 'Abrir Academia de Lógica'}
          </button>
        </div>

        <div className="grid grid-cols-1 gap-3 md:grid-cols-2 xl:grid-cols-4">
          {track.sprints.map((sprint) => {
            const done = isSprintComplete(sprint.number, track, progress);
            const current =
              internshipUnlocked && progress.currentSprint === sprint.number && !done;
            const locked =
              !internshipUnlocked || sprint.number > progress.currentSprint;

            return (
              <div
                key={sprint.number}
                className={`p-4 ${
                  done
                    ? 'cp-card border-l-[6px] border-l-[#35614e] bg-[#cfe3d4]'
                    : current
                      ? 'cp-card border-l-[6px] border-l-[#ae4f43]'
                      : 'cp-inset opacity-85'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="font-mono text-xs font-bold text-[#38243a]">
                    {sprint.tier}
                  </span>
                  {done ? (
                    <CheckCircle2 className="h-4 w-4 text-[#35614e]" />
                  ) : locked ? (
                    <Lock className="h-4 w-4 text-[#764c67]" />
                  ) : (
                    <span className="whitespace-nowrap border border-[#38243a] bg-[#ae4f43] px-1.5 py-0.5 font-mono text-[10px] font-bold text-[#fff3cc]">
                      Atual
                    </span>
                  )}
                </div>
                <div className="mt-1 text-[11px] font-semibold text-[#5c3a56]">
                  {sprint.title}
                </div>
                <div className="mt-3 font-mono text-[11px] font-bold text-[#764c67]">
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
        <h2 className="cp-title text-sm text-[#38243a]">
          Tópicos dominados em Python
        </h2>
        {stats.topicsMastered.length === 0 ? (
          <p className="font-mono text-xs text-[#764c67]">
            Publique seu primeiro ticket em produção para começar seu mapa de domínio.
          </p>
        ) : (
          <div className="flex flex-wrap gap-2">
            {stats.topicsMastered.map((topic) => (
              <span
                key={topic}
                className="border-2 border-[#38243a] bg-[#cfe3d4] px-3 py-1 font-mono text-xs font-bold text-[#244537]"
              >
                {topic}
              </span>
            ))}
          </div>
        )}
      </section>

      <section className="space-y-3 border-t-2 border-dashed border-[#38243a]/30 pt-5">
        <div className="flex items-center gap-2">
          <Shield className="h-4 w-4 text-[#6b3e5c]" />
          <h2 className="cp-title text-sm text-[#38243a]">
            Outras Trilhas da NovaPag (Em breve)
          </h2>
        </div>
        <div className="grid grid-cols-1 gap-3 md:grid-cols-2 xl:grid-cols-3">
          {roadmap.map((item) => (
            <div
              key={item.id}
              className={`p-4 ${
                item.status === 'active'
                  ? 'cp-card border-l-[6px] border-l-[#35614e]'
                  : 'cp-card border-l-[6px] border-l-[#8b4860] opacity-90'
              }`}
            >
              <div className="flex items-start justify-between gap-2">
                <h3 className="cp-title text-sm text-[#38243a]">
                  {item.title}
                </h3>
                <span
                  className={`shrink-0 whitespace-nowrap border border-[#38243a] px-2 py-0.5 font-mono text-[10px] font-bold ${
                    item.status === 'active'
                      ? 'bg-[#35614e] text-[#fff3cc]'
                      : 'bg-[#e8bc8f] text-[#38243a]'
                  }`}
                >
                  {item.phaseLabel}
                </span>
              </div>
              <div className="mt-0.5 font-mono text-[11px] font-bold text-[#764c67]">
                {item.squadName}
              </div>
              <p className="mt-2 text-xs font-medium leading-relaxed text-[#5c3a56]">
                {item.description}
              </p>
              <div className="mt-3 flex flex-wrap gap-1.5">
                {item.plannedTopics.map((topic) => (
                  <span
                    key={topic}
                    className="border border-[#38243a]/50 bg-[#fff3cc] px-2 py-0.5 font-mono text-[10px] font-bold text-[#38243a]"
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
