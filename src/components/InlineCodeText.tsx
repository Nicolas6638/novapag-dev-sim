export interface InlineCodeTextProps {
  text: string;
}

export function InlineCodeText({ text }: InlineCodeTextProps) {
  return (
    <>
      {text.split(/(`[^`]+`)/g).map((part, i) =>
        part.startsWith('`') && part.endsWith('`') && part.length > 2 ? (
          <code
            key={i}
            className="border border-[#38243a] bg-[#302033] px-1 py-0.5 font-mono text-[11px] font-semibold text-[#f6c580]"
          >
            {part.slice(1, -1)}
          </code>
        ) : (
          part
        ),
      )}
    </>
  );
}
