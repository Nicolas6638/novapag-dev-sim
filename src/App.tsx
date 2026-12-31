import { useCallback, useEffect, useMemo, useReducer, useRef, useState } from 'react';
import { pythonTrack } from './data/tracks/python';
import { TRACK_ROADMAP } from './data/tracks/catalog';
import { LOGIC_CHAPTER_CONFIG, LOGIC_PHASES } from './data/logic/logicPhases';
import {
  AMBIENT_NPC_LINES,
  CHAPTER_CONFIGS,
  STATION_DIALOGUES,
} from './data/rpg/storyData';
import { createGameReducer } from './core/stateReducer';
import {
  exportStateJson,
  importStateJson,
  loadGameState,
  saveGameState,
} from './core/persistence';
import {
  getLogicStats,
  getNextLogicPhase,
  isInternshipUnlocked,
} from './core/logicSelectors';
import {
  computeTrackStats,
  getActiveIncident,
  getDailyKey,
  isTicketUnlocked,
} from './core/progressSelectors';
import {
  getActiveStoryStep,
  getProductionHealth,
} from './core/storySelectors';
import { buildChannelMessages } from './core/squadMessages';
import { adaptEvaluation } from './runtime/evaluationAdapter';
import {
  createPythonRunner,
  type EngineStatus,
  type PythonRunnerClient,
} from './runtime/pythonRunner';
import type {
  PersonaId,
  PipelineStageStatus,
  RawEvaluationResponse,
} from './types/domain';
import type { DialogueChoice, DialogueLine, StationId } from './types/rpg';
import type { NearbyInteractable } from './rpg/officeMap';
import type { OfficeWorldSignals } from './rpg/pixelSprites';
import { playSfx } from './rpg/soundEngine';
import { TitleScreen } from './components/rpg/TitleScreen';
import { GameHud } from './components/rpg/GameHud';
import {
  OfficeCanvas,
  type FastTravelRequest,
} from './components/rpg/OfficeCanvas';
import { DialogueBox } from './components/rpg/DialogueBox';
import { ChapterIntroOverlay } from './components/rpg/ChapterIntroOverlay';
import { MissionTerminalModal } from './components/rpg/MissionTerminalModal';
import { LogicAcademyModal } from './components/rpg/LogicAcademyModal';
import { TabletOverlay } from './components/rpg/TabletOverlay';
import { SprintReviewModal } from './components/SprintReviewModal';
import { BackupModal } from './components/BackupModal';

const gameReducer = createGameReducer(pythonTrack);

type PipelinePreview = {
  lint: PipelineStageStatus;
  unit: PipelineStageStatus;
  qa: PipelineStageStatus;
  review: PipelineStageStatus;
};

type ActiveDialogue = {
  key: string;
  lines: DialogueLine[];
  finishLabel: string;
  onComplete: () => void;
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
  const [tabletOpen, setTabletOpen] = useState(false);
  const [logicModalOpen, setLogicModalOpen] = useState(false);
  const [activeLogicPhaseId, setActiveLogicPhaseId] = useState<string>(
    () => getNextLogicPhase(initialLoad.state.logic).id,
  );
  const [logicEvaluation, setLogicEvaluation] =
    useState<RawEvaluationResponse | null>(null);
  const [logicRunning, setLogicRunning] = useState(false);
  const [activeDialogue, setActiveDialogue] = useState<ActiveDialogue | null>(null);
  const [fastTravelRequest, setFastTravelRequest] = useState<FastTravelRequest | null>(null);
  const [floatingToast, setFloatingToast] = useState<string | null>(null);
  const [deployCelebration, setDeployCelebration] = useState<{
    untilMs: number;
    station: 'player_pc' | 'server_terminal';
  }>({ untilMs: 0, station: 'player_pc' });
  const [engineStatus, setEngineStatus] = useState<EngineStatus>('loading');
  const [engineError, setEngineError] = useState<string | undefined>(undefined);
  const [isRunning, setIsRunning] = useState(false);
  const [pipelinePreview, setPipelinePreview] = useState<PipelinePreview | null>(null);

  const runnerRef = useRef<PythonRunnerClient | null>(null);
  const runEpochRef = useRef(0);
  const canPersistRef = useRef(!initialLoad.warning);
  const fastTravelSeqRef = useRef(0);
  const lastAlertIncidentRef = useRef<string | null>(null);
  const lastPromoteSprintRef = useRef<number | null>(null);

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

  useEffect(() => {
    if (!floatingToast) return;
    const timer = window.setTimeout(() => setFloatingToast(null), 2800);
    return () => window.clearTimeout(timer);
  }, [floatingToast]);

  const progress = state.tracks.python;
  const stats = useMemo(
    () => computeTrackStats(pythonTrack, progress),
    [progress],
  );
  const logicStats = useMemo(
    () => getLogicStats(state.logic),
    [state.logic],
  );
  const inLogicChapter = useMemo(
    () => !isInternshipUnlocked(state.logic),
    [state.logic],
  );
  const maxXp = useMemo(
    () =>
      pythonTrack.tickets.reduce((acc, t) => acc + t.xp + t.cleanCodeBonusXp, 0) +
      logicStats.maxLogicXp,
    [logicStats.maxLogicXp],
  );
  const combinedXp = stats.totalXp + logicStats.logicXp;
  const activeIncident = useMemo(
    () => getActiveIncident(pythonTrack, progress),
    [progress],
  );
  const chatMessages = useMemo(
    () => buildChannelMessages(pythonTrack, progress),
    [progress],
  );
  const showDailyBanner = progress.dailyDismissedKey !== getDailyKey(progress);

  const storyStep = useMemo(
    () =>
      getActiveStoryStep(
        pythonTrack,
        progress,
        state.rpg,
        state.pendingSprintReview,
        state.logic,
      ),
    [progress, state.rpg, state.pendingSprintReview, state.logic],
  );
  const productionHealth = useMemo(
    () => getProductionHealth(pythonTrack, progress),
    [progress],
  );

  const chapterConfig = CHAPTER_CONFIGS[progress.currentSprint];

  const hasSavedProgress = useMemo(() => {
    if (progress.currentSprint > 1) return true;
    if (state.rpg.acceptedTicketIds.length > 0) return true;
    if (state.rpg.seenChapterIntros.length > 0) return true;
    if (
      state.logic.introSeen ||
      state.logic.completedPhaseIds.length > 0 ||
      state.logic.reasoningSolvedIds.length > 0 ||
      state.logic.skippedToInternship
    ) {
      return true;
    }
    return Object.values(progress.ticketProgress).some(
      (tp) => tp.status !== 'todo' && tp.status !== 'backlog',
    );
  }, [
    progress.currentSprint,
    progress.ticketProgress,
    state.rpg.acceptedTicketIds.length,
    state.rpg.seenChapterIntros.length,
    state.logic.introSeen,
    state.logic.completedPhaseIds.length,
    state.logic.reasoningSolvedIds.length,
    state.logic.skippedToInternship,
  ]);

  const selectedTicket = useMemo(
    () =>
      pythonTrack.tickets.find((t) => t.id === state.selectedTicketId) ?? null,
    [state.selectedTicketId],
  );
  const selectedTicketProgress = selectedTicket
    ? progress.ticketProgress[selectedTicket.id]
    : null;

  const terminalOpen =
    state.rpg.started &&
    state.activeView === 'workspace' &&
    selectedTicket !== null &&
    selectedTicketProgress !== null;

  const pendingSprintDef = state.pendingSprintReview
    ? pythonTrack.sprints.find((s) => s.number === state.pendingSprintReview) ?? null
    : null;

  const showLogicIntro =
    state.rpg.started &&
    storyStep.kind === 'logic_intro' &&
    activeDialogue === null &&
    !logicModalOpen;
  const showChapterIntro =
    state.rpg.started &&
    storyStep.kind === 'chapter_intro' &&
    activeDialogue === null &&
    !logicModalOpen;
  const showPromotion =
    state.rpg.started &&
    storyStep.kind === 'chapter_promotion' &&
    pendingSprintDef !== null &&
    activeDialogue === null &&
    !logicModalOpen;

  // Play P0 incident alarm once when a new active incident appears.
  useEffect(() => {
    if (!state.rpg.started) return;
    const nextId = activeIncident?.id ?? null;
    if (nextId && nextId !== lastAlertIncidentRef.current) {
      playSfx('alert', state.rpg.muted);
    }
    lastAlertIncidentRef.current = nextId;
  }, [activeIncident?.id, state.rpg.started, state.rpg.muted]);

  // Auto-open post-mission outro dialogue back in the 2D office.
  useEffect(() => {
    if (
      !state.rpg.started ||
      state.activeView !== 'rpg' ||
      storyStep.kind !== 'mission_outro' ||
      activeDialogue !== null ||
      tabletOpen ||
      backupOpen
    ) {
      return;
    }
    const ticketId = storyStep.ticket.id;
    setActiveDialogue({
      key: `outro:${ticketId}`,
      lines: storyStep.story.outroLines,
      finishLabel: 'Continuar',
      onComplete: () => {
        setActiveDialogue(null);
        dispatch({ type: 'MARK_MISSION_OUTRO_SEEN', ticketId });
      },
    });
  }, [
    state.rpg.started,
    state.activeView,
    storyStep,
    activeDialogue,
    tabletOpen,
    backupOpen,
    dispatch,
  ]);

  // Play promotion fanfare once when promotion modal is shown.
  useEffect(() => {
    if (showPromotion && storyStep.kind === 'chapter_promotion') {
      if (lastPromoteSprintRef.current !== storyStep.sprintNumber) {
        playSfx('promote', state.rpg.muted);
        lastPromoteSprintRef.current = storyStep.sprintNumber;
      }
    } else {
      lastPromoteSprintRef.current = null;
    }
  }, [showPromotion, storyStep, state.rpg.muted]);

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

  const closeLogicAcademy = useCallback(() => {
    runEpochRef.current += 1;
    setLogicRunning(false);
    setLogicEvaluation(null);
    setLogicModalOpen(false);
  }, []);

  const openLogicAcademy = useCallback(
    (phaseId?: string) => {
      runEpochRef.current += 1;
      setPipelinePreview(null);
      setIsRunning(false);
      setLogicRunning(false);
      setLogicEvaluation(null);
      setTabletOpen(false);
      setActiveDialogue(null);
      setActiveLogicPhaseId(phaseId ?? getNextLogicPhase(state.logic).id);
      setLogicModalOpen(true);
    },
    [state.logic],
  );

  const handleSelectLogicPhase = useCallback((phaseId: string) => {
    runEpochRef.current += 1;
    setLogicRunning(false);
    setLogicEvaluation(null);
    setActiveLogicPhaseId(phaseId);
  }, []);

  const handleSkipLogicAcademy = useCallback(() => {
    runEpochRef.current += 1;
    setLogicRunning(false);
    setLogicEvaluation(null);
    setLogicModalOpen(false);
    setTabletOpen(false);
    setActiveDialogue(null);
    playSfx('accept', state.rpg.muted);
    dispatch({ type: 'SKIP_LOGIC_ACADEMY' });
  }, [dispatch, state.rpg.muted]);

  const executeLogicPhase = useCallback(
    async (phaseId: string) => {
      const phase = LOGIC_PHASES.find((p) => p.id === phaseId);
      if (!phase || !runnerRef.current) return;
      const code = state.logic.drafts[phase.id] ?? phase.codeChallenge.starterCode;
      const epoch = ++runEpochRef.current;

      setLogicRunning(true);
      try {
        const raw = await runnerRef.current.run({
          code,
          tests: phase.codeChallenge.tests,
          mode: 'local',
          reviewRules: [],
          timeoutMs: 4000,
        });
        if (epoch !== runEpochRef.current) return;
        setLogicEvaluation(raw);

        const allPassed =
          raw.status === 'ok' &&
          raw.tests.length > 0 &&
          raw.tests.every((t) => t.passed);

        if (allPassed && state.logic.reasoningSolvedIds.includes(phase.id)) {
          const alreadyDone = state.logic.completedPhaseIds.includes(phase.id);
          dispatch({ type: 'COMPLETE_LOGIC_PHASE', phaseId: phase.id });
          if (!alreadyDone) {
            const willFinishAll =
              state.logic.completedPhaseIds.length + 1 >= LOGIC_PHASES.length;
            playSfx(willFinishAll ? 'promote' : 'deploy', state.rpg.muted);
            setFloatingToast(
              willFinishAll
                ? `+${phase.xp} XP • Academia de Lógica concluída! Cap. 1 liberado.`
                : `+${phase.xp} XP • Fase ${phase.id} concluída!`,
            );
          }
        }
      } catch (err) {
        if (epoch !== runEpochRef.current) return;
        const message =
          err instanceof Error
            ? err.message
            : 'Erro inesperado ao executar o motor Python.';
        setLogicEvaluation({
          requestId: `logic-err-${epoch}`,
          status: 'runtime_error',
          stdout: '',
          stderr: '',
          traceback: message,
          tests: [],
          findings: [],
          totalDurationMs: 0,
        });
      } finally {
        if (epoch === runEpochRef.current) {
          setLogicRunning(false);
        }
      }
    },
    [
      state.logic.drafts,
      state.logic.reasoningSolvedIds,
      state.logic.completedPhaseIds,
      state.rpg.muted,
      dispatch,
    ],
  );

  const handleOpenTicket = useCallback(
    (ticketId: string) => {
      runEpochRef.current += 1;
      setPipelinePreview(null);
      setIsRunning(false);
      setLogicRunning(false);
      setLogicEvaluation(null);
      setLogicModalOpen(false);
      setTabletOpen(false);
      setActiveDialogue(null);
      dispatch({ type: 'OPEN_TICKET', ticketId });
    },
    [dispatch],
  );

  const handleImport = useCallback(
    (raw: string) => {
      const res = importStateJson(raw, pythonTrack);
      if (!res.ok) return res;
      runEpochRef.current += 1;
      setPipelinePreview(null);
      setIsRunning(false);
      setLogicRunning(false);
      setLogicEvaluation(null);
      setLogicModalOpen(false);
      setTabletOpen(false);
      setActiveDialogue(null);
      setActiveLogicPhaseId(getNextLogicPhase(res.state.logic).id);
      dispatch({ type: 'IMPORT_STATE', state: res.state });
      return { ok: true as const };
    },
    [dispatch],
  );

  const handleResetCareer = useCallback(() => {
    runEpochRef.current += 1;
    setPipelinePreview(null);
    setIsRunning(false);
    setLogicRunning(false);
    setLogicEvaluation(null);
    setLogicModalOpen(false);
    setTabletOpen(false);
    setActiveDialogue(null);
    setBackupOpen(false);
    setActiveLogicPhaseId(LOGIC_PHASES[0].id);
    dispatch({ type: 'RESET_CAREER' });
  }, [dispatch]);

  const handleDialogueChoice = useCallback(
    (choiceKey: string, choice: DialogueChoice) => {
      dispatch({
        type: 'RECORD_STORY_CHOICE',
        choiceKey,
        choiceId: choice.id,
        trustDelta: choice.trustDelta,
      });
    },
    [dispatch],
  );

  const handleOfficeInteract = useCallback(
    (target: NearbyInteractable) => {
      if (target.kind === 'npc') {
        if (storyStep.kind === 'logic_training' && target.id === 'helena') {
          openLogicAcademy(storyStep.nextPhaseId);
          return;
        }

        if (
          storyStep.kind === 'talk_to_npc' &&
          storyStep.npcId === target.id
        ) {
          const ticketId = storyStep.ticket.id;
          setActiveDialogue({
            key: `mission:${ticketId}`,
            lines: storyStep.story.introLines,
            finishLabel: 'Aceitar Missão',
            onComplete: () => {
              setActiveDialogue(null);
              dispatch({ type: 'ACCEPT_STORY_MISSION', ticketId });
              playSfx('accept', state.rpg.muted);
            },
          });
          return;
        }

        if (
          storyStep.kind === 'use_station' &&
          storyStep.story.giver === target.id
        ) {
          setActiveDialogue({
            key: `reminder:${storyStep.ticket.id}:${target.id}`,
            lines: [
              {
                speaker: target.id,
                mood: 'neutral',
                text: storyStep.story.acceptedReminder,
              },
            ],
            finishLabel: 'Entendi',
            onComplete: () => setActiveDialogue(null),
          });
          return;
        }

        setActiveDialogue({
          key: `ambient:${target.id}:${progress.currentSprint}`,
          lines: [
            {
              speaker: target.id,
              mood: 'neutral',
              text: AMBIENT_NPC_LINES[target.id][progress.currentSprint],
            },
          ],
          finishLabel: 'Fechar',
          onComplete: () => setActiveDialogue(null),
        });
        return;
      }

      // Station interactions
      if (target.id === 'player_pc') {
        if (storyStep.kind === 'logic_training') {
          openLogicAcademy(storyStep.nextPhaseId);
          return;
        }

        if (
          storyStep.kind === 'use_station' &&
          storyStep.stationId === 'player_pc'
        ) {
          handleOpenTicket(storyStep.ticket.id);
          return;
        }

        const sprintTickets = pythonTrack.tickets.filter(
          (t) => t.sprintNumber === progress.currentSprint,
        );
        const nextRegular = sprintTickets.find(
          (t) =>
            t.type !== 'incident' &&
            progress.ticketProgress[t.id]?.status !== 'production' &&
            isTicketUnlocked(t, progress, sprintTickets),
        );
        if (nextRegular) {
          handleOpenTicket(nextRegular.id);
        } else {
          setTabletOpen(true);
        }
        return;
      }

      if (target.id === 'server_terminal') {
        if (activeIncident) {
          if (state.rpg.acceptedTicketIds.includes(activeIncident.id)) {
            handleOpenTicket(activeIncident.id);
          } else {
            setActiveDialogue({
              key: `server-lock:${activeIncident.id}`,
              lines: [
                {
                  speaker: 'diego',
                  mood: 'alert',
                  text: `Alerta P0 ativo (${activeIncident.id})! Fala comigo aqui do lado antes de abrir o terminal pra gente alinhar o hotfix.`,
                },
              ],
              finishLabel: 'Ok',
              onComplete: () => setActiveDialogue(null),
            });
          }
          return;
        }

        setActiveDialogue({
          key: 'server-ok',
          lines: [
            {
              speaker: 'diego',
              mood: 'happy',
              text: 'Tudo verde nos servidores! Nenhum incidente P0 ativo agora.',
            },
          ],
          finishLabel: 'Fechar',
          onComplete: () => setActiveDialogue(null),
        });
        return;
      }

      if (target.id === 'sprint_board') {
        setTabletOpen(true);
        return;
      }

      const lines = STATION_DIALOGUES[target.id];
      setActiveDialogue({
        key: `station:${target.id}`,
        lines,
        finishLabel: 'Fechar',
        onComplete: () => setActiveDialogue(null),
      });
    },
    [
      storyStep,
      progress,
      activeIncident,
      state.rpg.acceptedTicketIds,
      state.rpg.muted,
      dispatch,
      handleOpenTicket,
      openLogicAcademy,
    ],
  );

  const handleMergeAndDeploy = useCallback(() => {
    if (!selectedTicket || !selectedTicketProgress) return;
    const alreadyShipped = selectedTicketProgress.status === 'production';
    const earnedCleanNow =
      !selectedTicketProgress.cleanCodeEarned &&
      Boolean(selectedTicketProgress.lastEvaluation?.cleanCodeEligible);
    const xpDelta =
      selectedTicket.xp + (earnedCleanNow ? selectedTicket.cleanCodeBonusXp : 0);

    dispatch({ type: 'MERGE_AND_DEPLOY', ticketId: selectedTicket.id });
    playSfx('deploy', state.rpg.muted);
    setDeployCelebration({
      untilMs: performance.now() + 2600,
      station: selectedTicket.type === 'incident' ? 'server_terminal' : 'player_pc',
    });
    setFloatingToast(
      alreadyShipped
        ? `${selectedTicket.id} atualizado em produção!`
        : `+${xpDelta} XP • ${selectedTicket.id} em produção!`,
    );
    dispatch({ type: 'SET_VIEW', view: 'rpg' });
  }, [selectedTicket, selectedTicketProgress, state.rpg.muted, dispatch]);

  const worldSignals = useMemo<OfficeWorldSignals>(() => {
    const sprintTickets = pythonTrack.tickets.filter(
      (t) => t.sprintNumber === progress.currentSprint,
    );
    return {
      completedCount: stats.completedCount,
      cleanCodeCount: stats.cleanCodeCount,
      incidentsResolved: stats.incidentsResolved,
      squadTrust: state.rpg.squadTrust,
      choicesMade: state.rpg.choicesMade,
      sprintTicketStatuses: sprintTickets.map(
        (t) => progress.ticketProgress[t.id]?.status ?? 'backlog',
      ),
      sprintCleanFlags: sprintTickets.map((t) =>
        Boolean(progress.ticketProgress[t.id]?.cleanCodeEarned),
      ),
      deployCelebrationUntilMs: deployCelebration.untilMs,
      deployTargetStation: deployCelebration.station,
    };
  }, [
    progress.currentSprint,
    progress.ticketProgress,
    stats.completedCount,
    stats.cleanCodeCount,
    stats.incidentsResolved,
    state.rpg.squadTrust,
    state.rpg.choicesMade,
    deployCelebration,
  ]);

  let objectiveLabel = 'Acompanhe a história';
  let objectiveTargetId: PersonaId | StationId | null = null;
  let objectiveTargetKind: 'npc' | 'station' | null = null;
  let objectiveUrgent = false;

  if (storyStep.kind === 'logic_training') {
    objectiveLabel = `Academia de Lógica (${storyStep.completedCount}/${storyStep.totalCount})`;
    objectiveTargetId = 'helena';
    objectiveTargetKind = 'npc';
    objectiveUrgent = false;
  } else if (storyStep.kind === 'talk_to_npc') {
    objectiveLabel = storyStep.story.objectiveBeforeAccept;
    objectiveTargetId = storyStep.npcId;
    objectiveTargetKind = 'npc';
    objectiveUrgent = storyStep.urgent;
  } else if (storyStep.kind === 'use_station') {
    objectiveLabel = storyStep.story.objectiveAfterAccept;
    objectiveTargetId = storyStep.stationId;
    objectiveTargetKind = 'station';
    objectiveUrgent = storyStep.urgent;
  } else if (storyStep.kind === 'campaign_complete') {
    objectiveLabel = 'Campanha Python concluída!';
  }

  const canFastTravel =
    storyStep.kind === 'logic_training' ||
    (objectiveTargetId !== null && objectiveTargetKind !== null);

  const handleFastTravel = useCallback(() => {
    if (storyStep.kind === 'logic_training') {
      openLogicAcademy(storyStep.nextPhaseId);
      return;
    }
    if (!objectiveTargetId || !objectiveTargetKind) return;
    setFastTravelRequest({
      seq: ++fastTravelSeqRef.current,
      targetId: objectiveTargetId,
      kind: objectiveTargetKind,
    });
  }, [storyStep, openLogicAcademy, objectiveTargetId, objectiveTargetKind]);

  const officeDisabled = Boolean(
    activeDialogue ||
      terminalOpen ||
      logicModalOpen ||
      tabletOpen ||
      backupOpen ||
      showLogicIntro ||
      showChapterIntro ||
      showPromotion,
  );

  const warningBanner = storageWarning ? (
    <div className="flex items-center justify-between gap-2 border-b-2 border-[#38243a] bg-[#f6c580] px-4 py-2 text-xs font-bold text-[#38243a]">
      <span>{storageWarning}</span>
      <button
        type="button"
        onClick={() => setStorageWarning(null)}
        className="cp-btn cursor-pointer px-2 py-0.5 font-mono text-[11px] font-bold"
      >
        Fechar
      </button>
    </div>
  ) : null;

  if (!state.rpg.started) {
    return (
      <div className="flex min-h-dvh flex-col bg-[#302033] text-[#38243a]">
        {warningBanner}
        <TitleScreen
          hasSavedProgress={hasSavedProgress}
          savedPlayerName={state.rpg.playerName}
          savedRank={inLogicChapter ? 'Trainee' : stats.rank}
          savedCompleted={stats.completedCount}
          savedTotal={stats.totalCount}
          onContinue={() => {
            playSfx('accept', state.rpg.muted);
            dispatch({ type: 'CONTINUE_CAMPAIGN' });
          }}
          onStartNew={(playerName, avatarId) => {
            runEpochRef.current += 1;
            setPipelinePreview(null);
            setIsRunning(false);
            setLogicRunning(false);
            setLogicEvaluation(null);
            setLogicModalOpen(false);
            setActiveLogicPhaseId(LOGIC_PHASES[0].id);
            setTabletOpen(false);
            setActiveDialogue(null);
            playSfx('accept', state.rpg.muted);
            dispatch({ type: 'START_NEW_CAMPAIGN', playerName, avatarId });
          }}
          onOpenBackup={() => setBackupOpen(true)}
        />
        <BackupModal
          open={backupOpen}
          onClose={() => setBackupOpen(false)}
          onExport={() => exportStateJson(state)}
          onImport={handleImport}
          onResetCareer={handleResetCareer}
        />
      </div>
    );
  }

  return (
    <div className="flex h-dvh min-h-dvh flex-col overflow-hidden bg-[#302033] text-[#38243a]">
      <GameHud
        chapterNumber={inLogicChapter ? 0 : progress.currentSprint}
        chapterTitle={inLogicChapter ? LOGIC_CHAPTER_CONFIG.title : chapterConfig.title}
        playerName={state.rpg.playerName}
        rank={inLogicChapter ? 'Trainee' : stats.rank}
        totalXp={combinedXp}
        maxXp={maxXp}
        logicCompleted={logicStats.completedCount}
        logicTotal={logicStats.totalCount}
        productionHealth={productionHealth}
        squadTrust={state.rpg.squadTrust}
        objectiveLabel={objectiveLabel}
        objectiveUrgent={objectiveUrgent}
        canFastTravel={canFastTravel}
        muted={state.rpg.muted}
        engineStatus={engineStatus}
        engineErrorMessage={engineError}
        onFastTravel={handleFastTravel}
        onOpenLogicAcademy={() => openLogicAcademy()}
        onToggleMute={() => dispatch({ type: 'TOGGLE_MUTE' })}
        onOpenTablet={() => setTabletOpen(true)}
        onReturnTitle={() => {
          closeLogicAcademy();
          setTabletOpen(false);
          setActiveDialogue(null);
          setBackupOpen(false);
          dispatch({ type: 'RETURN_TO_TITLE' });
        }}
        onRetryEngine={initRunner}
      />

      {warningBanner}

      <OfficeCanvas
        currentSprint={progress.currentSprint}
        themeMode={inLogicChapter ? LOGIC_CHAPTER_CONFIG.themeMode : chapterConfig.themeMode}
        incidentActive={activeIncident !== null}
        avatarId={state.rpg.avatarId}
        muted={state.rpg.muted}
        disabled={officeDisabled}
        objectiveTargetId={objectiveTargetId}
        objectiveUrgent={objectiveUrgent}
        worldSignals={worldSignals}
        fastTravelRequest={fastTravelRequest}
        floatingToast={floatingToast}
        onInteract={handleOfficeInteract}
        onOpenTablet={() => setTabletOpen(true)}
      />

      {showLogicIntro && storyStep.kind === 'logic_intro' && (
        <ChapterIntroOverlay
          chapter={storyStep.chapter}
          onStart={() => {
            const chapter = storyStep.chapter;
            dispatch({ type: 'MARK_LOGIC_INTRO_SEEN' });
            playSfx('accept', state.rpg.muted);
            setActiveDialogue({
              key: 'chapter:0',
              lines: chapter.openingLines,
              finishLabel: 'Abrir Academia de Lógica',
              onComplete: () => {
                setActiveDialogue(null);
                openLogicAcademy();
              },
            });
          }}
        />
      )}

      {showChapterIntro && storyStep.kind === 'chapter_intro' && (
        <ChapterIntroOverlay
          chapter={storyStep.chapter}
          onStart={() => {
            const chapter = storyStep.chapter;
            if (chapter.number === 0) return;
            dispatch({ type: 'MARK_CHAPTER_INTRO_SEEN', chapter: chapter.number });
            playSfx('accept', state.rpg.muted);
            setActiveDialogue({
              key: `chapter:${chapter.number}`,
              lines: chapter.openingLines,
              finishLabel: 'Vamos lá!',
              onComplete: () => setActiveDialogue(null),
            });
          }}
        />
      )}

      {activeDialogue && !terminalOpen && !logicModalOpen && (
        <DialogueBox
          key={activeDialogue.key}
          lines={activeDialogue.lines}
          personas={pythonTrack.personas}
          avatarId={state.rpg.avatarId}
          playerName={state.rpg.playerName}
          choicesMade={state.rpg.choicesMade}
          finishLabel={activeDialogue.finishLabel}
          muted={state.rpg.muted}
          onChoice={handleDialogueChoice}
          onFinish={activeDialogue.onComplete}
        />
      )}

      <LogicAcademyModal
        open={logicModalOpen}
        logic={state.logic}
        engineStatus={engineStatus}
        isRunning={logicRunning}
        activePhaseId={activeLogicPhaseId}
        evaluation={logicEvaluation}
        onSelectPhase={handleSelectLogicPhase}
        onSolveReasoning={(phaseId) => {
          playSfx('accept', state.rpg.muted);
          dispatch({ type: 'SOLVE_LOGIC_REASONING', phaseId });
        }}
        onChangeCode={(phaseId, code) =>
          dispatch({ type: 'UPDATE_LOGIC_DRAFT', phaseId, code })
        }
        onResetCode={(phaseId) => {
          setLogicEvaluation(null);
          dispatch({ type: 'RESET_LOGIC_DRAFT', phaseId });
        }}
        onRequestHint={(phaseId) =>
          dispatch({ type: 'REQUEST_LOGIC_HINT', phaseId })
        }
        onVerifyCode={(phaseId) => void executeLogicPhase(phaseId)}
        onSkipToInternship={handleSkipLogicAcademy}
        onClose={closeLogicAcademy}
      />

      {terminalOpen && selectedTicket && selectedTicketProgress && (
        <MissionTerminalModal
          ticket={selectedTicket}
          ticketProgress={selectedTicketProgress}
          engineStatus={engineStatus}
          isRunning={isRunning}
          pipelinePreview={pipelinePreview}
          onClose={() => dispatch({ type: 'SET_VIEW', view: 'rpg' })}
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
          onMergeAndDeploy={handleMergeAndDeploy}
        />
      )}

      <TabletOverlay
        open={tabletOpen}
        track={pythonTrack}
        progress={progress}
        logic={state.logic}
        roadmap={TRACK_ROADMAP}
        messages={chatMessages}
        activeChannelId={state.activeChannelId}
        showDailyBanner={showDailyBanner}
        onClose={() => setTabletOpen(false)}
        onSelectChannel={(channelId) =>
          dispatch({ type: 'SET_CHANNEL', channelId })
        }
        onDismissDaily={() => dispatch({ type: 'DISMISS_DAILY' })}
        onOpenTicket={handleOpenTicket}
        onOpenLogicAcademy={() => openLogicAcademy()}
        onOpenBackup={() => setBackupOpen(true)}
      />

      <SprintReviewModal
        sprint={showPromotion ? pendingSprintDef : null}
        track={pythonTrack}
        progress={progress}
        onClose={() => dispatch({ type: 'CLOSE_SPRINT_REVIEW' })}
      />

      <BackupModal
        open={backupOpen}
        onClose={() => setBackupOpen(false)}
        onExport={() => exportStateJson(state)}
        onImport={handleImport}
        onResetCareer={handleResetCareer}
      />
    </div>
  );
}
