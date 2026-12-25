import type {
  RawEvaluationResponse,
  ReviewRuleSpec,
  TestCaseSpec,
} from '../types/domain';
import { buildTimeoutResponse } from './evaluationAdapter';

export type EngineStatus = 'idle' | 'loading' | 'ready' | 'error';

export interface RunSubmissionRequest {
  code: string;
  tests: TestCaseSpec[];
  mode: 'local' | 'pr';
  reviewRules: ReviewRuleSpec[];
  timeoutMs?: number;
}

export interface PythonRunnerClient {
  init(): Promise<void>;
  run(req: RunSubmissionRequest): Promise<RawEvaluationResponse>;
  dispose(): void;
}

interface WorkerOutboundMessage {
  type: 'ready' | 'error' | 'result';
  message?: string;
  requestId?: string;
  payload?: RawEvaluationResponse;
}

interface PendingRequest {
  resolve: (value: RawEvaluationResponse) => void;
  timer: ReturnType<typeof setTimeout>;
}

const DEFAULT_TIMEOUT_MS = 4000;

function resolveEvaluatorUrl(): string {
  const base = import.meta.env?.BASE_URL ?? '/';
  if (typeof window !== 'undefined' && window.location?.origin) {
    return new URL(`${base}runner/py_evaluator.py`, window.location.origin).href;
  }
  return '/runner/py_evaluator.py';
}

function defaultWorkerFactory(): Worker {
  return new Worker(new URL('./pyodide.worker.ts', import.meta.url), {
    type: 'module',
  });
}

export function createPythonRunner(options: {
  timeoutMs?: number;
  onStatusChange?: (status: EngineStatus, message?: string) => void;
  workerFactory?: () => Worker;
} = {}): PythonRunnerClient {
  const defaultTimeout = options.timeoutMs ?? DEFAULT_TIMEOUT_MS;
  const workerFactory = options.workerFactory ?? defaultWorkerFactory;
  const onStatusChange = options.onStatusChange;

  let worker: Worker | null = null;
  let initPromise: Promise<void> | null = null;
  let disposed = false;
  let reqSeq = 0;
  const pending = new Map<string, PendingRequest>();

  const setStatus = (status: EngineStatus, message?: string) => {
    if (!disposed) {
      onStatusChange?.(status, message);
    }
  };

  const clearPendingWithError = (message: string) => {
    for (const [id, entry] of pending.entries()) {
      clearTimeout(entry.timer);
      entry.resolve({
        requestId: id,
        status: 'runtime_error',
        stdout: '',
        stderr: '',
        traceback: message,
        tests: [],
        findings: [
          {
            id: 'worker-reset',
            severity: 'blocking',
            message,
          },
        ],
        totalDurationMs: 0,
      });
    }
    pending.clear();
  };

  const spawnWorker = (): Promise<void> => {
    if (disposed) return Promise.resolve();
    setStatus('loading', 'Carregando motor Python (Pyodide)...');

    const w = workerFactory();
    worker = w;

    initPromise = new Promise<void>((resolve, reject) => {
      let settled = false;

      const handleMessage = (ev: MessageEvent<WorkerOutboundMessage>) => {
        const data = ev.data;
        if (!data) return;

        if (data.type === 'ready') {
          if (!settled) {
            settled = true;
            setStatus('ready');
            resolve();
          }
          return;
        }

        if (data.type === 'error') {
          const msg =
            data.message ??
            'Falha ao carregar o motor Python. Verifique sua conexão e tente novamente.';
          if (!settled) {
            settled = true;
            w.onmessage = null;
            w.onerror = null;
            w.terminate();
            if (worker === w) {
              worker = null;
              initPromise = null;
            }
            setStatus('error', msg);
            reject(new Error(msg));
            return;
          }
          if (data.requestId && pending.has(data.requestId)) {
            const entry = pending.get(data.requestId)!;
            clearTimeout(entry.timer);
            pending.delete(data.requestId);
            entry.resolve({
              requestId: data.requestId,
              status: 'runtime_error',
              stdout: '',
              stderr: '',
              traceback: msg,
              tests: [],
              findings: [{ id: 'worker-error', severity: 'blocking', message: msg }],
              totalDurationMs: 0,
            });
          }
          return;
        }

        if (data.type === 'result' && data.requestId && data.payload) {
          const entry = pending.get(data.requestId);
          if (entry) {
            clearTimeout(entry.timer);
            pending.delete(data.requestId);
            entry.resolve(data.payload);
          }
        }
      };

      const handleError = (ev: ErrorEvent) => {
        const msg = ev.message || 'Erro inesperado no Web Worker do Python.';
        if (!settled) {
          settled = true;
          w.onmessage = null;
          w.onerror = null;
          w.terminate();
          if (worker === w) {
            worker = null;
            initPromise = null;
          }
          setStatus('error', msg);
          reject(new Error(msg));
        } else {
          clearPendingWithError(msg);
          setStatus('error', msg);
        }
      };

      w.onmessage = handleMessage;
      w.onerror = handleError;
      w.postMessage({
        type: 'init',
        evaluatorUrl: resolveEvaluatorUrl(),
      });
    });

    // Prevent unhandled rejections on background respawn.
    initPromise.catch(() => {});
    return initPromise;
  };

  const terminateAndRespawn = () => {
    clearPendingWithError(
      'Execução cancelada: outra tarefa excedeu o tempo limite e o motor Python foi reiniciado.',
    );
    if (worker) {
      worker.onmessage = null;
      worker.onerror = null;
      worker.terminate();
      worker = null;
    }
    initPromise = null;
    if (!disposed) {
      void spawnWorker();
    }
  };

  return {
    async init() {
      if (initPromise) return initPromise;
      return spawnWorker();
    },

    async run(req: RunSubmissionRequest): Promise<RawEvaluationResponse> {
      if (!worker || !initPromise) {
        await spawnWorker();
      } else {
        await initPromise;
      }

      if (disposed || !worker) {
        return buildTimeoutResponse('disposed', req.timeoutMs ?? defaultTimeout);
      }

      reqSeq += 1;
      const requestId = `py-${reqSeq}-${Date.now()}`;
      const timeoutMs = req.timeoutMs ?? defaultTimeout;

      return new Promise<RawEvaluationResponse>((resolve) => {
        const timer = setTimeout(() => {
          pending.delete(requestId);
          terminateAndRespawn();
          resolve(buildTimeoutResponse(requestId, timeoutMs));
        }, timeoutMs);

        pending.set(requestId, { resolve, timer });
        worker!.postMessage({
          type: 'run',
          requestId,
          payload: {
            requestId,
            code: req.code,
            tests: req.tests,
            mode: req.mode,
            reviewRules: req.reviewRules,
          },
        });
      });
    },

    dispose() {
      disposed = true;
      for (const entry of pending.values()) {
        clearTimeout(entry.timer);
      }
      pending.clear();
      if (worker) {
        worker.onmessage = null;
        worker.onerror = null;
        worker.terminate();
        worker = null;
      }
      initPromise = null;
    },
  };
}
