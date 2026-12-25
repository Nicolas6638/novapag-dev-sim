import { describe, expect, it, vi } from 'vitest';
import { adaptEvaluation, buildTimeoutResponse } from '../src/runtime/evaluationAdapter';
import { createPythonRunner } from '../src/runtime/pythonRunner';
import type { RawEvaluationResponse } from '../src/types/domain';

function baseRaw(overrides: Partial<RawEvaluationResponse> = {}): RawEvaluationResponse {
  return {
    requestId: 'r1',
    status: 'ok',
    stdout: 'log ok',
    stderr: '',
    tests: [],
    findings: [],
    totalDurationMs: 14,
    ...overrides,
  };
}

class FakeWorker {
  onmessage: ((ev: MessageEvent) => void) | null = null;
  onerror: ((ev: ErrorEvent) => void) | null = null;
  terminated = false;
  posted: unknown[] = [];

  constructor(
    private handler: (msg: { type: string; requestId?: string }, self: FakeWorker) => void,
  ) {}

  postMessage(msg: { type: string; requestId?: string }) {
    this.posted.push(msg);
    this.handler(msg, this);
  }

  terminate() {
    this.terminated = true;
  }

  emit(data: unknown) {
    this.onmessage?.({ data } as MessageEvent);
  }
}

describe('evaluationAdapter', () => {
  it('maps local mode without approving PR or running pipeline', () => {
    const raw = baseRaw({
      tests: [{ id: 't1', label: 'ex', scenario: 'ex', hidden: false, passed: true, durationMs: 2 }],
    });
    const adapted = adaptEvaluation(raw, 'local', 'Estagiário');
    expect(adapted.localTests).toHaveLength(1);
    expect(adapted.qaTests).toHaveLength(0);
    expect(adapted.approved).toBe(false);
    expect(adapted.pipeline.lint).toBe('idle');
    expect(adapted.pipeline.qa).toBe('idle');
  });

  it('approves PR and grants cleanCodeEligible when all pass with zero findings', () => {
    const raw = baseRaw({
      tests: [
        { id: 't1', label: 'pub', scenario: 'pub', hidden: false, passed: true, durationMs: 1 },
        { id: 'q1', label: 'qa', scenario: 'edge', hidden: true, passed: true, durationMs: 2 },
      ],
    });
    const adapted = adaptEvaluation(raw, 'pr', 'Júnior');
    expect(adapted.approved).toBe(true);
    expect(adapted.cleanCodeEligible).toBe(true);
    expect(adapted.pipeline).toEqual({
      lint: 'passed',
      unit: 'passed',
      qa: 'passed',
      review: 'passed',
    });
  });

  it('approves PR with warning when only suggestions exist', () => {
    const raw = baseRaw({
      findings: [{ id: 'ds', severity: 'suggestion', message: 'Adicione docstring.' }],
    });
    const adapted = adaptEvaluation(raw, 'pr', 'Pleno');
    expect(adapted.approved).toBe(true);
    expect(adapted.cleanCodeEligible).toBe(false);
    expect(adapted.pipeline.review).toBe('warning');
  });

  it('keeps expected/actual for Estagiário and redacts raw dumps for Sênior on hidden QA failures', () => {
    const raw = baseRaw({
      tests: [
        {
          id: 'q1',
          label: 'limite',
          scenario: 'Entrada vazia em produção',
          hidden: true,
          passed: false,
          expected: '[0, 0]',
          actual: 'None',
          message: 'Esperado [0, 0], mas retornou None.',
          durationMs: 3,
        },
      ],
    });

    const intern = adaptEvaluation(raw, 'pr', 'Estagiário');
    expect(intern.approved).toBe(false);
    expect(intern.qaTests[0].expected).toBe('[0, 0]');
    expect(intern.qaTests[0].actual).toBe('None');

    const senior = adaptEvaluation(raw, 'pr', 'Sênior');
    expect(senior.approved).toBe(false);
    expect(senior.qaTests[0].scenario).toBe('Entrada vazia em produção');
    expect(senior.qaTests[0].expected).toBeUndefined();
    expect(senior.qaTests[0].actual).toBeUndefined();
    expect(senior.qaTests[0].message).toContain('Entrada vazia em produção');
  });

  it('maps timeout response to blocking CI error', () => {
    const raw = buildTimeoutResponse('r-timeout', 4000);
    const adapted = adaptEvaluation(raw, 'pr', 'Estagiário');
    expect(adapted.approved).toBe(false);
    expect(adapted.status).toBe('timeout');
    expect(adapted.blockingComments[0].message.toLowerCase()).toContain('loop infinito');
    expect(adapted.pipeline.unit).toBe('failed');
  });
});

describe('createPythonRunner timeout & respawn', () => {
  it('terminates hanging worker on timeout, respawns cleanly, and succeeds on next request', async () => {
    const workers: FakeWorker[] = [];
    const onStatusChange = vi.fn();

    const runner = createPythonRunner({
      timeoutMs: 40,
      onStatusChange,
      workerFactory: () => {
        const index = workers.length;
        const w = new FakeWorker((msg, self) => {
          if (msg.type === 'init') {
            queueMicrotask(() => self.emit({ type: 'ready' }));
          } else if (msg.type === 'run') {
            if (index === 0) {
              // Simulate infinite loop (never replies).
              return;
            }
            queueMicrotask(() =>
              self.emit({
                type: 'result',
                requestId: msg.requestId,
                payload: baseRaw({ requestId: msg.requestId ?? '' }),
              }),
            );
          }
        });
        workers.push(w);
        return w as unknown as Worker;
      },
    });

    await runner.init();
    const timedOut = await runner.run({
      code: 'while True: pass',
      tests: [],
      mode: 'local',
      reviewRules: [],
    });

    expect(timedOut.status).toBe('timeout');
    expect(workers[0].terminated).toBe(true);
    expect(workers.length).toBe(2);

    const recovered = await runner.run({
      code: 'x = 1',
      tests: [],
      mode: 'local',
      reviewRules: [],
    });
    expect(recovered.status).toBe('ok');
    runner.dispose();
  });

  it('clears rejected initPromise so retry init() succeeds', async () => {
    let attempt = 0;
    const workers: FakeWorker[] = [];
    const runner = createPythonRunner({
      workerFactory: () => {
        attempt += 1;
        const currentAttempt = attempt;
        const w = new FakeWorker((msg, self) => {
          if (msg.type === 'init') {
            queueMicrotask(() => {
              if (currentAttempt === 1) {
                self.emit({ type: 'error', message: 'Offline' });
              } else {
                self.emit({ type: 'ready' });
              }
            });
          }
        });
        workers.push(w);
        return w as unknown as Worker;
      },
    });

    await expect(runner.init()).rejects.toThrow('Offline');
    expect(workers[0].terminated).toBe(true);
    await expect(runner.init()).resolves.toBeUndefined();
    expect(workers.length).toBe(2);
    runner.dispose();
  });

  it('resolves concurrent pending requests cleanly on timeout without cascading respawns', async () => {
    const workers: FakeWorker[] = [];
    const runner = createPythonRunner({
      timeoutMs: 40,
      workerFactory: () => {
        const w = new FakeWorker((msg, self) => {
          if (msg.type === 'init') {
            queueMicrotask(() => self.emit({ type: 'ready' }));
          }
        });
        workers.push(w);
        return w as unknown as Worker;
      },
    });

    await runner.init();
    const p1 = runner.run({ code: 'while True: pass', tests: [], mode: 'local', reviewRules: [] });
    const p2 = runner.run({ code: 'x = 1', tests: [], mode: 'local', reviewRules: [] });

    const [r1, r2] = await Promise.all([p1, p2]);
    expect(r1.status).toBe('timeout');
    expect(r2.status).toBe('runtime_error');
    expect(workers.length).toBe(2);
    runner.dispose();
  });
});

describe('evaluationAdapter timeout diagnostics for Senior', () => {
  it('preserves performance budget message when QA fails due to Tempo excedido', () => {
    const raw = baseRaw({
      tests: [
        {
          id: 'qa-2',
          label: 'Alta carga',
          scenario: '15.000 requisições com capacidade 100',
          hidden: true,
          passed: false,
          expected: '<= 400 ms',
          actual: '920.5 ms',
          message: 'Tempo excedido: levou 920.5 ms (limite de 400 ms). Otimize a complexidade do algoritmo.',
          durationMs: 920.5,
        },
      ],
    });
    const adapted = adaptEvaluation(raw, 'pr', 'Sênior');
    expect(adapted.qaTests[0].message).toContain('Tempo excedido');
    expect(adapted.qaTests[0].expected).toBe('<= 400 ms');
    expect(adapted.qaTests[0].actual).toBe('920.5 ms');
  });
});
