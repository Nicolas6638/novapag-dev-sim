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
    ev.target.value = '';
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
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#18100c]/75 p-4 backdrop-blur-[2px]"
      role="dialog"
      aria-modal="true"
      aria-label="Backup e reinício de carreira"
    >
      <div className="paper-sheet paper-sheet-enter w-full max-w-lg overflow-hidden">
        <header
          className="flex items-center justify-between border-b-2 border-[#3e2618]/65 px-5 py-3.5"
          style={{
            backgroundColor: '#e7d6b5',
            backgroundImage: 'var(--paper-fibre)',
          }}
        >
          <h2 className="font-paper text-sm font-bold text-[#3e2618]">
            Backup & Dados Locais
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Fechar backup"
            className="paper-btn cursor-pointer p-1"
          >
            <X className="h-4 w-4" />
          </button>
        </header>

        <div className="space-y-5 p-5">
          <section className="space-y-2">
            <h3 className="font-paper text-xs font-bold text-[#3e2618]">
              Exportar progresso
            </h3>
            <p className="text-xs text-[#664935]">
              Salve um arquivo JSON com todos os rascunhos, sprints e estrelas Código Limpo.
            </p>
            <button
              type="button"
              onClick={handleDownload}
              className="paper-btn-slate inline-flex cursor-pointer items-center gap-2 px-3 py-1.5 font-paper text-xs font-bold"
            >
              <Download className="h-3.5 w-3.5" />
              Baixar backup JSON
            </button>
          </section>

          <section className="space-y-2 border-t border-dashed border-[#3e2618]/25 pt-4">
            <h3 className="font-paper text-xs font-bold text-[#3e2618]">
              Importar progresso
            </h3>
            <label className="paper-btn inline-flex cursor-pointer items-center gap-2 px-3 py-1.5 font-paper text-xs font-bold">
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
              placeholder="Ou cole aqui o JSON do backup (schemaVersion: 2)..."
              className="paper-card-inset w-full p-2.5 font-mono text-[11px] text-[#3e2618] placeholder:text-[#7d614b]/75 focus:outline-2 focus:outline-dashed focus:outline-[#9e4b32]"
            />
            <button
              type="button"
              onClick={handlePasteImport}
              className="paper-btn-primary cursor-pointer px-3 py-1.5 font-paper text-xs font-bold"
            >
              Restaurar JSON colado
            </button>
          </section>

          {feedback && (
            <div
              className={`rounded-[4px] border px-3 py-2 text-xs font-medium ${
                feedback.kind === 'ok'
                  ? 'border-[#557252]/50 bg-[#dfe6d8] text-[#355332]'
                  : 'border-[#8f2d36]/50 bg-[#efd1cd] text-[#6d1f26]'
              }`}
            >
              {feedback.text}
            </div>
          )}

          <section className="space-y-2 border-t border-dashed border-[#3e2618]/25 pt-4">
            <h3 className="flex items-center gap-1.5 font-paper text-xs font-bold text-[#8f2d36]">
              <AlertTriangle className="h-3.5 w-3.5" />
              Reiniciar carreira
            </h3>
            {!confirmReset ? (
              <button
                type="button"
                onClick={() => setConfirmReset(true)}
                className="paper-btn inline-flex cursor-pointer items-center gap-1.5 px-3 py-1.5 font-paper text-xs font-bold text-[#8f2d36]"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                Zerar todo o progresso
              </button>
            ) : (
              <div className="flex flex-wrap items-center gap-2 rounded-[4px] border border-[#8f2d36]/50 bg-[#efd1cd] p-3 text-xs text-[#6d1f26]">
                <span>Tem certeza? Todos os tickets e rascunhos serão apagados.</span>
                <button
                  type="button"
                  onClick={() => {
                    onResetCareer();
                    setConfirmReset(false);
                    onClose();
                  }}
                  className="cursor-pointer rounded-[3px] border border-[#5f1c23] bg-[#a53c48] px-2.5 py-1 font-paper font-bold text-[#fbf6ea] hover:bg-[#91313c]"
                >
                  Confirmar reset
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmReset(false)}
                  className="paper-btn cursor-pointer px-2.5 py-1 font-paper font-bold"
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
