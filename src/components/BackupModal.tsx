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
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#211524]/80 p-4"
      role="dialog"
      aria-modal="true"
      aria-label="Backup e reinício de carreira"
    >
      <div className="cp-panel cp-enter max-h-[90dvh] w-full max-w-lg overflow-y-auto">
        <header
          className="flex items-center justify-between border-b-[3px] border-[#38243a] bg-[#e8bc8f] px-5 py-3.5"
          style={{
            boxShadow: 'inset 0 2px 0 #fff3cc, inset 0 -2px 0 #bd775e',
          }}
        >
          <h2 className="cp-title text-sm text-[#38243a]">
            Backup & Dados Locais
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Fechar backup"
            className="cp-btn cursor-pointer p-1"
          >
            <X className="h-4 w-4" />
          </button>
        </header>

        <div className="space-y-5 p-5">
          <section className="space-y-2">
            <h3 className="cp-title text-xs text-[#38243a]">
              Exportar progresso
            </h3>
            <p className="text-xs font-medium text-[#5c3a56]">
              Salve um arquivo JSON com todos os rascunhos, sprints e estrelas Código Limpo.
            </p>
            <button
              type="button"
              onClick={handleDownload}
              className="cp-btn-plum inline-flex cursor-pointer items-center gap-2 px-3 py-1.5 font-mono text-xs font-bold"
            >
              <Download className="h-3.5 w-3.5" />
              Baixar backup JSON
            </button>
          </section>

          <section className="space-y-2 border-t-2 border-dashed border-[#38243a]/25 pt-4">
            <h3 className="cp-title text-xs text-[#38243a]">
              Importar progresso
            </h3>
            <label className="cp-btn inline-flex cursor-pointer items-center gap-2 px-3 py-1.5 font-mono text-xs font-bold">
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
              className="cp-inset w-full p-2.5 font-mono text-[11px] font-medium text-[#38243a] placeholder:text-[#764c67]/75 focus:outline-2 focus:outline-dashed focus:outline-[#ae4f43]"
            />
            <button
              type="button"
              onClick={handlePasteImport}
              className="cp-btn-primary cursor-pointer px-3 py-1.5 font-mono text-xs font-bold"
            >
              Restaurar JSON colado
            </button>
          </section>

          {feedback && (
            <div
              className={`border-2 border-[#38243a] px-3 py-2 font-mono text-xs font-bold ${
                feedback.kind === 'ok'
                  ? 'bg-[#cfe3d4] text-[#244537]'
                  : 'bg-[#e3a3ab] text-[#611d29]'
              }`}
            >
              {feedback.text}
            </div>
          )}

          <section className="space-y-2 border-t-2 border-dashed border-[#38243a]/25 pt-4">
            <h3 className="cp-title flex items-center gap-1.5 text-xs text-[#9b3546]">
              <AlertTriangle className="h-3.5 w-3.5" />
              Reiniciar carreira
            </h3>
            {!confirmReset ? (
              <button
                type="button"
                onClick={() => setConfirmReset(true)}
                className="cp-btn inline-flex cursor-pointer items-center gap-1.5 px-3 py-1.5 font-mono text-xs font-bold text-[#9b3546]"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                Zerar todo o progresso
              </button>
            ) : (
              <div className="flex flex-wrap items-center gap-2 border-2 border-[#38243a] bg-[#e3a3ab] p-3 text-xs font-medium text-[#38243a]">
                <span>Tem certeza? Todos os tickets e rascunhos serão apagados.</span>
                <button
                  type="button"
                  onClick={() => {
                    onResetCareer();
                    setConfirmReset(false);
                    onClose();
                  }}
                  className="cp-btn-danger cursor-pointer px-2.5 py-1 font-mono font-bold"
                >
                  Confirmar reset
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmReset(false)}
                  className="cp-btn cursor-pointer px-2.5 py-1 font-mono font-bold"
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
