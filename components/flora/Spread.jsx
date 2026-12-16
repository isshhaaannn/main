/** Splits a title into two halves of similar length (or the title and `right`). */
export function halve(text, right) {
  const words = String(text || '').trim().split(/\s+/);
  if (right !== undefined) return [words.join(' '), String(right)];
  if (words.length < 2) return [words.join(' ')];
  const bracket = words.findIndex((w, i) => i > 0 && w.startsWith('(')); // "Tool Kit | (3 pieces)"
  let best = bracket > 0 ? bracket : 1;
  const len = (a) => a.join(' ').length;
  for (let i = 1; bracket < 1 && i < words.length; i++) {
    const gap = (k) => Math.abs(len(words.slice(0, k)) - len(words.slice(k)));
    if (gap(i) < gap(best)) best = i;
  }
  return [words.slice(0, best).join(' '), words.slice(best).join(' ')];
}

/** A title set across the full width, in two halves. */
export default function Spread({ as: Tag = 'h1', text, right, className = '', ...rest }) {
  const halves = halve(text, right);
  const style = { '--len': Math.max(7, halves.join('  ').length), '--longest': Math.max(5, ...halves.map((h) => h.length)) };
  return (
    <Tag className={`spread ${className}`} style={style} {...rest}>
      {halves.map((h, i) => <span key={i}>{h}{i < halves.length - 1 ? ' ' : ''}</span>)}
    </Tag>
  );
}
