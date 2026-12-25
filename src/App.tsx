import { useCallback, useEffect, useMemo, useReducer, useRef, useState } from 'react';
import { pythonTrack } from './data/tracks/python';
import { TRACK_ROADMAP } from './data/tracks/catalog';
import { createGameReducer } from './core/stateReducer';
import {
  importStateJson,
  exportStateJson,
  loadGameState,
  saveGameState,
} from './core/persistence';
import {
  computeTrackStats,
  getActiveIncident,
  getDailyKey,
} from './core/progressSelectors';
import { buildChannelMessages } from './core/squadMessages';
import { adaptEvaluation } from './runtime/evaluationAdapter';
import {
  createPythonRunner,
  type EngineStatus,
  type PythonRunnerClient,
} from './runtime/pythonRunner';
import type { PipelineStageStatus } from './types/domain';
import { TopBar } from './components/TopBar';
import { SidebarNav } from './components/SidebarNav';
import { KanbanBoard } from './components/KanbanBoard';
import { SquadChat } from './components/SquadChat';
import { TicketWorkspace } from './components/TicketWorkspace';
import { CareerAndTracks } from './components/CareerAndTracks';
import { SprintReviewModal } from './components/SprintReviewModal';
import { BackupModal } from './components/BackupModal';

const gameReducer = createGameReducer(pythonTrack);

type PipelinePreview = {
  lint: PipelineStageStatus;
  unit: PipelineStageStatus;
  qa: PipelineStageStatus;
  review: PipelineStageStatus;
};

function delay(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

export default function App() {
  const initialLoad = useMemo(() => loadGameState(pythonTrack), []);
  const [state, rawDispatch] = useReducer(gameReducer, initialLoad.state);
  const [storageWarning, setStorageWarning] = useState<string | null>(
    initialLoad.warning ?? null,
  );
  const [backupOpen, setBackupOpen] = useState(false);
  const [engineStatus, setEngineStatus] = useState<EngineStatus>('loading');
  const [engineError, setEngineError] = useState<string | undefined>(undefined);
  const [isRunning, setIsRunning] = useState(false);
  const [pipelinePreview, setPipelinePreview] = useState<PipelinePreview | null>(null);

  const runnerRef = useRef<PythonRunnerClient | null>(null);
  const runEpochRef = useRef(0);
  const canPersistRef = useRef(!initialLoad.warning);

  const dispatch = useCallback((action: Parameters<typeof rawDispatch>[0]) => {
    canPersistRef.current = true;
    rawDispatch(action);
  }, []);

  const initRunner = useCallback(() => {
    runnerRef.current?.dispose();
    const runner = createPythonRunner({
      timeoutMs: 4000,
      onStatusChange: (status, message) => {
        setEngineStatus(status);
        setEngineError(status === 'error' ? message : undefined);
      },
    });
    runnerRef.current = runner;
    runner.init().catch(() => {
      // Status callback already captures error state for retry UI.
    });
  }, []);

  useEffect(() => {
    initRunner();
    return () => {
      runEpochRef.current += 1;
      runnerRef.current?.dispose();
      runnerRef.current = null;
    };
  }, [initRunner]);

  useEffect(() => {
    if (!canPersistRef.current) return;
    saveGameState(state);
  }, [state]);

  const progress = state.tracks.python;
  const stats = useMemo(
    () => computeTrackStats(pythonTrack, progress),
    [progress],
  );
  const maxXp = useMemo(
    () => pythonTrack.tickets.reduce((acc, t) => acc + t.xp + t.cleanCodeBonusXp, 0),
    [],
  );
  const activeIncident = useMemo(
    () => getActiveIncident(pythonTrack, progress),
    [progress],
  );
  const chatMessages = useMemo(
    () => buildChannelMessages(pythonTrack, progress),
    [progress],
  );
  const showDailyBanner = progress.dailyDismissedKey !== getDailyKey(progress);

  const selectedTicket = useMemo(
    () =>
      pythonTrack.tickets.find((t) => t.id === state.selectedTicketId) ?? null,
    [state.selectedTicketId],
  );
  const selectedTicketProgress = selectedTicket
    ? progress.ticketProgress[selectedTicket.id]
    : null;

  const pendingSprintDef = state.pendingSprintReview
    ? pythonTrack.sprints.find((s) => s.number === state.pendingSprintReview) ?? null
    : null;

  const executeTicket = useCallback(
    async (mode: 'local' | 'pr') => {
      if (!selectedTicket || !selectedTicketProgress || !runnerRef.current) return;
      const ticket = selectedTicket;
      const code = selectedTicketProgress.draftCode;
      const epoch = ++runEpochRef.current;

      setIsRunning(true);
      if (mode === 'pr') {
        setPipelinePreview({
          lint: 'running',
          unit: 'idle',
          qa: 'idle',
          review: 'idle',
        });
      }

      try {
        const tests =
          mode === 'local'
            ? ticket.publicTests
            : [...ticket.publicTests, ...ticket.hiddenTests];

        const raw = await runnerRef.current.run({
          code,
          tests,
          mode,
          reviewRules: ticket.reviewRules,
          timeoutMs: 4000,
        });

        if (epoch !== runEpochRef.current) return;
        const adapted = adaptEvaluation(raw, mode, ticket.tier);

        if (mode === 'pr') {
          // Brief staged visual feedback (~900ms total) for realistic CI/CD feel.
          setPipelinePreview({
            lint: adapted.pipeline.lint,
            unit: 'running',
            qa: 'idle',
            review: 'idle',
          });
          await delay(250);
          if (epoch !== runEpochRef.current) return;

          setPipelinePreview({
            lint: adapted.pipeline.lint,
            unit: adapted.pipeline.unit,
            qa: 'running',
            review: 'idle',
          });
          await delay(280);
          if (epoch !== runEpochRef.current) return;

          setPipelinePreview({
            lint: adapted.pipeline.lint,
            unit: adapted.pipeline.unit,
            qa: adapted.pipeline.qa,
            review: 'running',
          });
          await delay(280);
          if (epoch !== runEpochRef.current) return;
        }

        dispatch({
          type: 'RECORD_EVALUATION',
          ticketId: ticket.id,
          evaluation: adapted,
        });
      } catch (err) {
        if (epoch !== runEpochRef.current) return;
        const message =
          err instanceof Error
            ? err.message
            : 'Erro inesperado ao executar o motor Python.';
        const failedAdapted = adaptEvaluation(
          {
            requestId: `err-${epoch}`,
            status: 'runtime_error',
            stdout: '',
            stderr: '',
            traceback: message,
            tests: [],
            findings: [
              {
                id: 'runner-rejection',
                severity: 'blocking',
                message,
              },
            ],
            totalDurationMs: 0,
          },
          mode,
          ticket.tier,
        );
        dispatch({
          type: 'RECORD_EVALUATION',
          ticketId: ticket.id,
          evaluation: failedAdapted,
        });
      } finally {
        if (epoch === runEpochRef.current) {
          setPipelinePreview(null);
          setIsRunning(false);
        }
      }
    },
    [selectedTicket, selectedTicketProgress, dispatch],
  );

  const handleOpenTicket = useCallback((ticketId: string) => {
    runEpochRef.current += 1;
    setPipelinePreview(null);
    setIsRunning(false);
    dispatch({ type: 'OPEN_TICKET', ticketId });
  }, [dispatch]);

  const handleImport = useCallback((raw: string) => {
    const res = importStateJson(raw, pythonTrack);
    if (!res.ok) return res;
    runEpochRef.current += 1;
    setPipelinePreview(null);
    setIsRunning(false);
    dispatch({ type: 'IMPORT_STATE', state: res.state });
    return { ok: true as const };
  }, [dispatch]);

  return (
    <div className="flex h-full min-h-screen flex-col bg-[#0d1117] text-[#e6edf3]">
      <TopBar
        trackTitle={pythonTrack.title}
        sprintNumber={progress.currentSprint}
        rank={stats.rank}
        totalXp={stats.totalXp}
        maxXp={maxXp}
        activeIncident={activeIncident}
        engineStatus={engineStatus}
        engineErrorMessage={engineError}
        onRetryEngine={initRunner}
        onOpenBackup={() => setBackupOpen(true)}
        onOpenIncident={handleOpenTicket}
      />

      {storageWarning && (
        <div className="flex items-center justify-between gap-2 border-b border-amber-500/30 bg-amber-500/10 px-4 py-2 text-xs text-amber-200">
          <span>{storageWarning}</span>
          <button
            type="button"
            onClick={() => setStorageWarning(null)}
            className="rounded px-2 py-0.5 text-[11px] font-medium hover:bg-amber-500/20"
          >
            Fechar
          </button>
        </div>
      )}

      <div className="flex min-h-0 flex-1 flex-col lg:flex-row">
        <SidebarNav
          activeView={state.activeView}
          activeIncident={activeIncident}
          hasSelectedTicket={selectedTicket !== null}
          onSelectView={(view) => dispatch({ type: 'SET_VIEW', view })}
        />

        <main className="min-h-0 flex-1 overflow-hidden">
          {state.activeView === 'board' && (
            <KanbanBoard
              track={pythonTrack}
              progress={progress}
              onOpenTicket={handleOpenTicket}
            />
          )}

          {state.activeView === 'chat' && (
            <SquadChat
              track={pythonTrack}
              messages={chatMessages}
              activeChannelId={state.activeChannelId}
              showDailyBanner={showDailyBanner}
              onSelectChannel={(channelId) =>
                dispatch({ type: 'SET_CHANNEL', channelId })
              }
              onDismissDaily={() => dispatch({ type: 'DISMISS_DAILY' })}
              onOpenTicket={handleOpenTicket}
            />
          )}

          {state.activeView === 'workspace' &&
            (selectedTicket && selectedTicketProgress ? (
              <TicketWorkspace
                ticket={selectedTicket}
                ticketProgress={selectedTicketProgress}
                engineStatus={engineStatus}
                isRunning={isRunning}
                pipelinePreview={pipelinePreview}
                onBackToBoard={() => dispatch({ type: 'SET_VIEW', view: 'board' })}
                onChangeCode={(code) =>
                  dispatch({
                    type: 'UPDATE_DRAFT',
                    ticketId: selectedTicket.id,
                    code,
                  })
                }
                onResetCode={() =>
                  dispatch({ type: 'RESET_DRAFT', ticketId: selectedTicket.id })
                }
                onRequestHint={() =>
                  dispatch({ type: 'REQUEST_HINT', ticketId: selectedTicket.id })
                }
                onRunLocal={() => void executeTicket('local')}
                onOpenPr={() => void executeTicket('pr')}
                onMergeAndDeploy={() =>
                  dispatch({
                    type: 'MERGE_AND_DEPLOY',
                    ticketId: selectedTicket.id,
                  })
                }
              />
            ) : (
              <div className="flex h-full flex-col items-center justify-center gap-3 p-6 text-center">
                <p className="text-sm text-[#9aa6b2]">
                  Nenhum ticket aberto no momento. Puxe uma tarefa no Quadro da Sprint.
                </p>
                <button
                  type="button"
                  onClick={() => dispatch({ type: 'SET_VIEW', view: 'board' })}
                  className="rounded-md bg-indigo-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-indigo-500"
                >
                  Ir para o Quadro
                </button>
              </div>
            ))}

          {state.activeView === 'career' && (
            <CareerAndTracks
              track={pythonTrack}
              progress={progress}
              roadmap={TRACK_ROADMAP}
            />
          )}
        </main>
      </div>

      <SprintReviewModal
        sprint={pendingSprintDef}
        track={pythonTrack}
        progress={progress}
        onClose={() => dispatch({ type: 'CLOSE_SPRINT_REVIEW' })}
      />

      <BackupModal
        open={backupOpen}
        onClose={() => setBackupOpen(false)}
        onExport={() => exportStateJson(state)}
        onImport={handleImport}
        onResetCareer={() => {
          runEpochRef.current += 1;
          setPipelinePreview(null);
          setIsRunning(false);
          dispatch({ type: 'RESET_CAREER' });
        }}
      />
    </div>
  );
}
