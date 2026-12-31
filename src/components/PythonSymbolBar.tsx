export interface PythonSymbolItem {
  label: string;
  insert: string;
  title: string;
}

export const PYTHON_SYMBOLS: PythonSymbolItem[] = [
  { label: '⇥ 4 esp', insert: '    ', title: 'Inserir 4 espaços de indentação' },
  { label: ':', insert: ':', title: 'Dois-pontos' },
  { label: '(', insert: '(', title: 'Abrir parêntese' },
  { label: ')', insert: ')', title: 'Fechar parêntese' },
  { label: '"', insert: '"', title: 'Aspas duplas' },
  { label: "'", insert: "'", title: 'Aspas simples' },
  { label: '=', insert: '=', title: 'Atribuição' },
  { label: '==', insert: '==', title: 'Igualdade' },
  { label: '>=', insert: '>=', title: 'Maior ou igual' },
  { label: '<=', insert: '<=', title: 'Menor ou igual' },
  { label: '!=', insert: '!=', title: 'Diferente' },
  { label: '->', insert: '->', title: 'Tipo de retorno' },
  { label: '[', insert: '[', title: 'Abrir colchete' },
  { label: ']', insert: ']', title: 'Fechar colchete' },
  { label: '{', insert: '{', title: 'Abrir chaves' },
  { label: '}', insert: '}', title: 'Fechar chaves' },
  { label: '_', insert: '_', title: 'Underline' },
  { label: '#', insert: '#', title: 'Comentário' },
];

export interface PythonSymbolBarProps {
  onInsert: (snippet: string) => void;
  disabled?: boolean;
  className?: string;
}

export function PythonSymbolBar({
  onInsert,
  disabled = false,
  className = '',
}: PythonSymbolBarProps) {
  return (
    <div
      role="toolbar"
      aria-label="Atalhos de símbolos Python"
      className={`cp-no-scrollbar items-center gap-1 overflow-x-auto border-b-2 border-[#38243a] bg-[#211524] px-2 py-1.5 ${className}`}
    >
      {PYTHON_SYMBOLS.map((sym) => (
        <button
          key={sym.label}
          type="button"
          disabled={disabled}
          title={sym.title}
          aria-label={`Inserir ${sym.title}`}
          onMouseDown={(e) => e.preventDefault()}
          onClick={() => onInsert(sym.insert)}
          className="inline-flex min-h-[32px] shrink-0 cursor-pointer items-center justify-center border border-[#694555] bg-[#302033] px-2 font-mono text-xs font-bold text-[#f6c580] active:translate-y-px active:bg-[#4c2b44] disabled:cursor-not-allowed disabled:opacity-45"
        >
          {sym.label}
        </button>
      ))}
    </div>
  );
}
