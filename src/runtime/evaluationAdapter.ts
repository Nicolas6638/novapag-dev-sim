import type {
  AdaptedEvaluation,
  PipelineStageStatus,
  RankTier,
  RawEvaluationResponse,
  RawReviewFinding,
  RawTestOutcome,
} from '../types/domain';

export function buildTimeoutResponse(
  requestId: string,
  timeoutMs: number,
): RawEvaluationResponse {
  const seconds = (timeoutMs / 1000).toFixed(1).replace('.0', '');
  return {
    requestId,
    status: 'timeout',
    stdout: '',
    stderr: '',
    traceback: `Execução interrompida após ${seconds}s (possível loop infinito ou complexidade muito alta).`,
    tests: [],
    findings: [
      {
        id: 'timeout-error',
        severity: 'blocking',
        message: `Tempo limite de ${seconds}s excedido. Verifique se há loop infinito ou algoritmo lento demais.`,
      },
    ],
    totalDurationMs: timeoutMs,
    timedOut: true,
  };
}

function redactQaOutcome(outcome: RawTestOutcome, tier: RankTier): RawTestOutcome {
  if (outcome.passed) return outcome;
  if (tier === 'Trainee' || tier === 'Estagiário' || tier === 'Júnior') {
    return outcome;
  }
  if (outcome.message?.startsWith('Tempo excedido:')) {
    return outcome;
  }
  // Pleno/Sênior receive scenario diagnostics instead of full raw expected/actual dumps.
  const sanitizedMessage = outcome.scenario
    ? `Cenário que falhou no QA: ${outcome.scenario}. Revise os casos de borda e invariantes.`
    : 'Um caso de borda oculto falhou na homologação do QA.';
  return {
    id: outcome.id,
    label: outcome.label,
    scenario: outcome.scenario,
    hidden: outcome.hidden,
    passed: false,
    message: sanitizedMessage,
    durationMs: outcome.durationMs,
  };
}

export function adaptEvaluation(
  raw: RawEvaluationResponse,
  mode: 'local' | 'pr',
  tier: RankTier,
): AdaptedEvaluation {
  const localTests = raw.tests.filter((t) => !t.hidden);
  const rawQaTests = raw.tests.filter((t) => t.hidden);
  const qaTests = rawQaTests.map((t) => redactQaOutcome(t, tier));

  const blockingFromFindings: RawReviewFinding[] = raw.findings.filter(
    (f) => f.severity === 'blocking',
  );
  const suggestionComments: RawReviewFinding[] = raw.findings.filter(
    (f) => f.severity === 'suggestion',
  );

  if (mode === 'local') {
    return {
      mode,
      status: raw.status,
      stdout: raw.stdout,
      stderr: raw.stderr,
      traceback: raw.traceback,
      localTests,
      qaTests: [],
      blockingComments: blockingFromFindings,
      suggestionComments: [],
      cleanCodeEligible: false,
      approved: false,
      pipeline: {
        lint: 'idle',
        unit: 'idle',
        qa: 'idle',
        review: 'idle',
      },
      totalDurationMs: raw.totalDurationMs,
    };
  }

  const failedLocal = localTests.some((t) => !t.passed);
  const failedQa = rawQaTests.some((t) => !t.passed);
  const hasLoadFailure = raw.status !== 'ok';

  const blockingComments: RawReviewFinding[] = [...blockingFromFindings];
  if (!hasLoadFailure && failedLocal) {
    blockingComments.push({
      id: 'ci-unit-failed',
      severity: 'blocking',
      message: 'Um ou mais testes unitários públicos falharam no CI.',
    });
  }
  if (!hasLoadFailure && failedQa) {
    blockingComments.push({
      id: 'qa-failed',
      severity: 'blocking',
      message: 'Camila (QA) encontrou falhas em cenários de homologação. Corrija os casos apontados antes do merge.',
    });
  }

  const lint: PipelineStageStatus = hasLoadFailure || blockingFromFindings.length > 0
    ? 'failed'
    : 'passed';
  const unit: PipelineStageStatus = hasLoadFailure || failedLocal ? 'failed' : 'passed';
  const qa: PipelineStageStatus = hasLoadFailure
    ? 'failed'
    : failedQa
      ? 'failed'
      : 'passed';

  const approved = !hasLoadFailure && !failedLocal && !failedQa && blockingFromFindings.length === 0;
  const cleanCodeEligible = approved && suggestionComments.length === 0;

  const review: PipelineStageStatus = !approved
    ? 'failed'
    : cleanCodeEligible
      ? 'passed'
      : 'warning';

  return {
    mode,
    status: raw.status,
    stdout: raw.stdout,
    stderr: raw.stderr,
    traceback: raw.traceback,
    localTests,
    qaTests,
    blockingComments,
    suggestionComments,
    cleanCodeEligible,
    approved,
    pipeline: { lint, unit, qa, review },
    totalDurationMs: raw.totalDurationMs,
  };
}
