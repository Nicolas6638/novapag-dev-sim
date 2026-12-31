import { useCallback, useMemo, useRef } from 'react';
import CodeMirror, { keymap, Prec, type EditorView } from '@uiw/react-codemirror';
import { python } from '@codemirror/lang-python';
import { oneDark } from '@codemirror/theme-one-dark';
import { indentUnit } from '@codemirror/language';
import { useCoarsePointer } from '../hooks/useCoarsePointer';
import { PythonSymbolBar } from './PythonSymbolBar';

export interface CodeEditorProps {
  value: string;
  onChange: (code: string) => void;
  onRunLocal: () => void;
  readOnly?: boolean;
  showTouchToolbar?: boolean;
}

export function CodeEditor({
  value,
  onChange,
  onRunLocal,
  readOnly = false,
  showTouchToolbar = true,
}: CodeEditorProps) {
  const viewRef = useRef<EditorView | null>(null);
  const isCoarsePointer = useCoarsePointer();

  const extensions = useMemo(
    () => [
      python(),
      indentUnit.of('    '),
      Prec.highest(
        keymap.of([
          {
            key: 'Mod-Enter',
            run: () => {
              onRunLocal();
              return true;
            },
          },
        ]),
      ),
    ],
    [onRunLocal],
  );

  const handleInsertSymbol = useCallback(
    (snippet: string) => {
      if (readOnly) return;
      const view = viewRef.current;
      if (view) {
        const { from, to } = view.state.selection.main;
        view.dispatch({
          changes: { from, to, insert: snippet },
          selection: { anchor: from + snippet.length },
        });
        view.focus();
      } else {
        onChange(value + snippet);
      }
    },
    [readOnly, onChange, value],
  );

  return (
    <div className="flex h-full min-h-[180px] w-full flex-col overflow-hidden rounded-lg border border-[#28303b] bg-[#282c34]">
      {showTouchToolbar && !readOnly && (
        <PythonSymbolBar
          onInsert={handleInsertSymbol}
          className={isCoarsePointer ? 'flex' : 'flex lg:hidden'}
        />
      )}
      <div className="min-h-0 flex-1 overflow-hidden">
        <CodeMirror
          value={value}
          height="100%"
          theme={oneDark}
          extensions={extensions}
          onChange={onChange}
          onCreateEditor={(view) => {
            viewRef.current = view;
          }}
          editable={!readOnly}
          basicSetup={{
            lineNumbers: true,
            highlightActiveLineGutter: true,
            highlightActiveLine: true,
            foldGutter: false,
            autocompletion: true,
            indentOnInput: true,
            bracketMatching: true,
            closeBrackets: true,
            tabSize: 4,
          }}
          className="h-full text-[14px] sm:text-[13px]"
        />
      </div>
    </div>
  );
}
