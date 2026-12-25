import { useMemo } from 'react';
import CodeMirror, { keymap, Prec } from '@uiw/react-codemirror';
import { python } from '@codemirror/lang-python';
import { oneDark } from '@codemirror/theme-one-dark';
import { indentUnit } from '@codemirror/language';

export interface CodeEditorProps {
  value: string;
  onChange: (code: string) => void;
  onRunLocal: () => void;
  readOnly?: boolean;
}

export function CodeEditor({
  value,
  onChange,
  onRunLocal,
  readOnly = false,
}: CodeEditorProps) {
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

  return (
    <div className="h-full min-h-[240px] w-full overflow-hidden rounded-lg border border-[#28303b] bg-[#282c34]">
      <CodeMirror
        value={value}
        height="100%"
        theme={oneDark}
        extensions={extensions}
        onChange={onChange}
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
        className="h-full text-[13px]"
      />
    </div>
  );
}
