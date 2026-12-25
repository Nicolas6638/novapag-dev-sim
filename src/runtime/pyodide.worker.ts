const PYODIDE_INDEX_URL = 'https://cdn.jsdelivr.net/pyodide/v314.0.7/full/';
const PYODIDE_MODULE_URL = `${PYODIDE_INDEX_URL}pyodide.mjs`;

interface PyodideLike {
  runPythonAsync(code: string): Promise<unknown>;
  globals: {
    get(name: string): unknown;
  };
}

interface WorkerInboundMessage {
  type: 'init' | 'run';
  evaluatorUrl?: string;
  requestId?: string;
  payload?: unknown;
}

let pyodideInstance: PyodideLike | null = null;
let runJsonFn: ((payloadJson: string) => string) | null = null;

async function initialize(evaluatorUrl: string): Promise<void> {
  const mod = (await import(/* @vite-ignore */ PYODIDE_MODULE_URL)) as {
    loadPyodide: (config: { indexURL: string }) => Promise<PyodideLike>;
  };

  const [pyodide, evalSource] = await Promise.all([
    mod.loadPyodide({ indexURL: PYODIDE_INDEX_URL }),
    fetch(evaluatorUrl).then((res) => {
      if (!res.ok) {
        throw new Error(`Não foi possível carregar o avaliador Python (HTTP ${res.status}).`);
      }
      return res.text();
    }),
  ]);

  await pyodide.runPythonAsync(evalSource);
  const fn = pyodide.globals.get('run_json') as ((payloadJson: string) => string) | undefined;
  if (typeof fn !== 'function') {
    throw new Error('Avaliador Python inválido: função run_json não encontrada.');
  }
  pyodideInstance = pyodide;
  runJsonFn = fn;
}

self.onmessage = async (event: MessageEvent<WorkerInboundMessage>) => {
  const data = event.data;
  if (!data) return;

  if (data.type === 'init') {
    try {
      await initialize(data.evaluatorUrl ?? '/runner/py_evaluator.py');
      self.postMessage({ type: 'ready' });
    } catch (err) {
      const message =
        err instanceof Error
          ? err.message
          : 'Erro desconhecido ao inicializar o Pyodide.';
      self.postMessage({ type: 'error', message });
    }
    return;
  }

  if (data.type === 'run' && data.requestId) {
    if (!pyodideInstance || !runJsonFn) {
      self.postMessage({
        type: 'error',
        requestId: data.requestId,
        message: 'Motor Python ainda não está pronto.',
      });
      return;
    }

    try {
      const rawJson = runJsonFn(JSON.stringify(data.payload));
      const payload = JSON.parse(rawJson);
      self.postMessage({
        type: 'result',
        requestId: data.requestId,
        payload,
      });
    } catch (err) {
      const message =
        err instanceof Error
          ? err.message
          : 'Erro ao executar o avaliador Python.';
      self.postMessage({
        type: 'error',
        requestId: data.requestId,
        message,
      });
    }
  }
};
