import { useState, type ChangeEvent } from 'react';
import { AlertTriangle, Download, RotateCcw, Upload, X } from 'lucide-react';

export interface BackupModalProps {
  open: boolean;
  onClose: () => void;
  onExport: () => string;
  onImport: (raw: string) => { ok: true } | { ok: false; error: string };
  onResetCareer: () => void;
}

export function BackupModal({
  open,
  onClose,
  onExport,
  onImport,
  onResetCareer,
}: BackupModalProps) {
  const [importText, setImportText] = useState('');
  const [feedback, setFeedback] = useState<{ kind: 'ok' | 'error'; text: string } | null>(null);
  const [confirmReset, setConfirmReset] = useState(false);

  if (!open) return null;

  const handleDownload = () => {
    const json = onExport();
    const blob = new Blob([json], { type: 'application/json;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `novapag-backup-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
    setFeedback({ kind: 'ok', text: 'Backup JSON baixado com sucesso.' });
  };

  const handleFileUpload = (ev: ChangeEvent<HTMLInputElement>) => {
    const file = ev.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const content = String(reader.result ?? '');
      setImportText(content);
      const res = onImport(content);
      if (res.ok) {
        setFeedback({ kind: 'ok', text: 'Progresso restaurado do arquivo de backup!' });
      } else {
        setFeedback({ kind: 'error', text: res.error });
      }
    };
    reader.readAsText(file);
  };

  const handlePasteImport = () => {
    if (!importText.trim()) {
      setFeedback({ kind: 'error', text: 'Cole um JSON de backup válido antes de importar.' });
      return;
    }
    const res = onImport(importText);
    if (res.ok) {
      setFeedback({ kind: 'ok', text: 'Progresso restaurado com sucesso!' });
      setImportText('');
    } else {
      setFeedback({ kind: 'error', text: res.error });
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4"
      role="dialog"
      aria-modal="true"
      aria-label="Backup e reinício de carreira"
    >
      <div className="w-full max-w-lg rounded-xl border border-[#28303b] bg-[#161b22] shadow-2xl">
        <header className="flex items-center justify-between border-b border-[#28303b] px-5 py-3.5">
          <h2 className="text-sm font-semibold text-[#e6edf3]">Backup & Dados Locais</h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Fechar backup"
            className="rounded p-1 text-[#9aa6b2] hover:bg-[#1f2630] hover:text-[#e6edf3]"
          >
            <X className="h-4 w-4" />
          </button>
        </header>

        <div className="space-y-5 p-5">
          <section className="space-y-2">
            <h3 className="text-xs font-semibold text-[#e6edf3]">Exportar progresso</h3>
            <p className="text-xs text-[#9aa6b2]">
              Salve um arquivo JSON com todos os rascunhos, sprints e estrelas Código Limpo.
            </p>
            <button
              type="button"
              onClick={handleDownload}
              className="inline-flex items-center gap-2 rounded-md bg-indigo-600 px-3 py-1.5 text-xs font-medium text-white transition hover:bg-indigo-500"
            >
              <Download className="h-3.5 w-3.5" />
              Baixar backup JSON
            </button>
          </section>

          <section className="space-y-2 border-t border-[#28303b] pt-4">
            <h3 className="text-xs font-semibold text-[#e6edf3]">Importar progresso</h3>
            <label className="inline-flex cursor-pointer items-center gap-2 rounded-md border border-[#28303b] bg-[#0d1117] px-3 py-1.5 text-xs font-medium text-[#e6edf3] hover:border-[#374151]">
              <Upload className="h-3.5 w-3.5" />
              <span>Selecionar arquivo .json</span>
              <input
                type="file"
                accept=".json,application/json"
                className="hidden"
                onChange={handleFileUpload}
              />
            </label>
            <textarea
              value={importText}
              onChange={(e) => setImportText(e.target.value)}
              rows={4}
              placeholder='Ou cole aqui o JSON do backup (schemaVersion: 1)...'
              className="w-full rounded-md border border-[#28303b] bg-[#0d1117] p-2.5 font-mono text-[11px] text-[#e6edf3] placeholder:text-[#6e7b88] focus:border-indigo-500 focus:outline-none"
            />
            <button
              type="button"
              onClick={handlePasteImport}
              className="rounded-md border border-indigo-500/40 bg-indigo-500/15 px-3 py-1.5 text-xs font-medium text-indigo-200 hover:bg-indigo-500/25"
            >
              Restaurar JSON colado
            </button>
          </section>

          {feedback && (
            <div
              className={`rounded-md border px-3 py-2 text-xs ${
                feedback.kind === 'ok'
                  ? 'border-emerald-500/30 bg-emerald-500/10 text-emerald-200'
                  : 'border-rose-500/40 bg-rose-500/10 text-rose-200'
              }`}
            >
              {feedback.text}
            </div>
          )}

          <section className="space-y-2 border-t border-[#28303b] pt-4">
            <h3 className="flex items-center gap-1.5 text-xs font-semibold text-rose-300">
              <AlertTriangle className="h-3.5 w-3.5" />
              Reiniciar carreira
            </h3>
            {!confirmReset ? (
              <button
                type="button"
                onClick={() => setConfirmReset(true)}
                className="inline-flex items-center gap-1.5 rounded-md border border-rose-500/40 bg-rose-500/10 px-3 py-1.5 text-xs font-medium text-rose-200 hover:bg-rose-500/20"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                Zerar todo o progresso
              </button>
            ) : (
              <div className="flex flex-wrap items-center gap-2 rounded-md border border-rose-500/40 bg-rose-500/10 p-3 text-xs text-rose-100">
                <span>Tem certeza? Todos os tickets e rascunhos serão apagados.</span>
                <button
                  type="button"
                  onClick={() => {
                    onResetCareer();
                    setConfirmReset(false);
                    onClose();
                  }}
                  className="rounded bg-rose-600 px-2.5 py-1 font-semibold text-white hover:bg-rose-500"
                >
                  Confirmar reset
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmReset(false)}
                  className="rounded border border-[#374151] px-2.5 py-1 text-[#9aa6b2] hover:text-[#e6edf3]"
                >
                  Cancelar
                </button>
              </div>
            )}
          </section>
        </div>
      </div>
    </div>
  );
}
