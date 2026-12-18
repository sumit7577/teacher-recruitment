/**
 * A heading whose last word is set in the italic accent — "before the
 * <em>session</em> starts". The text stays data (the panel edits the home
 * headline), so the accent is placed by position, not written into the copy.
 *
 * Trailing punctuation stays outside the accent, so "starts." accents "starts"
 * and leaves the full stop in the heading's own colour.
 */
export function splitLast(text: string): { head: string; word: string; tail: string } {
  const trimmed = text.trim();
  const match = /^([\s\S]*?)(\S+?)([.,!?:;…]*)$/.exec(trimmed);
  if (!match) return { head: "", word: trimmed, tail: "" };
  return { head: match[1], word: match[2], tail: match[3] };
}

export default function Accent({ text, underline = false }: { text: string; underline?: boolean }) {
  const { head, word, tail } = splitLast(text);
  return (
    <>
      {head}
      {underline ? (
        <span className="s-u">
          <em className="hl">{word}</em>
          <svg viewBox="0 0 200 14" preserveAspectRatio="none" aria-hidden focusable="false">
            <path d="M3 10 C 50 3, 120 2, 197 8" />
          </svg>
        </span>
      ) : (
        <em className="hl">{word}</em>
      )}
      {tail}
    </>
  );
}
